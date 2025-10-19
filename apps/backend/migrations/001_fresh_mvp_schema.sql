-- ============================================
-- Fresh MVP Schema for Simplified RBAC/HIPAA
-- Date: 2025-10-19
-- Description: Clean slate with 5 core tables
-- ============================================

-- Drop existing tables (if any)
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS rom_sessions CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: Organizations
-- ============================================
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  
  -- Simple type classification
  type VARCHAR(50) NOT NULL CHECK (type IN ('SOLO', 'SMALL_CLINIC', 'LARGE_CLINIC')),
  
  -- Contact info
  email VARCHAR(255),
  phone VARCHAR(20),
  
  -- HIPAA basics
  hipaa_agreed BOOLEAN DEFAULT false,
  hipaa_agreed_date TIMESTAMP,
  hipaa_agreed_by UUID,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_organizations_type ON organizations(type);

-- ============================================
-- TABLE: Users
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  
  -- ONE role field (3 roles only!)
  role VARCHAR(50) NOT NULL CHECK (role IN ('CLINICIAN', 'CLINIC_ADMIN', 'PATIENT')),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Professional info (for clinicians only, NULL for patients)
  license_number VARCHAR(100),
  license_state VARCHAR(2),
  license_expiry DATE,
  
  -- Security (basic)
  mfa_enabled BOOLEAN DEFAULT false,
  mfa_secret VARCHAR(255),
  password_last_changed TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  last_login TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  
  -- HIPAA training (simple checkbox)
  hipaa_training_completed BOOLEAN DEFAULT false,
  hipaa_training_date DATE,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_users_org ON users(organization_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ============================================
-- TABLE: Patients
-- ============================================
CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Organization isolation
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Basic demographics
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(20),
  
  -- Contact (can be encrypted at application layer if needed)
  email VARCHAR(255),
  phone VARCHAR(20),
  
  -- Clinical
  medical_record_number VARCHAR(50),
  assigned_clinician_id UUID REFERENCES users(id),
  
  -- Simple medical history (JSON for flexibility)
  medical_history JSONB DEFAULT '{}',
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id)
);

CREATE INDEX idx_patients_org ON patients(organization_id);
CREATE INDEX idx_patients_clinician ON patients(assigned_clinician_id);
CREATE INDEX idx_patients_mrn ON patients(medical_record_number);
CREATE INDEX idx_patients_name ON patients(last_name, first_name);

-- ============================================
-- TABLE: ROM Sessions
-- ============================================
CREATE TABLE rom_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Organization & patient
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id),
  
  -- Session data
  session_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  joint_type VARCHAR(50) NOT NULL,
  
  -- ROM measurements (in degrees)
  flexion_degrees DECIMAL(5,2),
  extension_degrees DECIMAL(5,2),
  abduction_degrees DECIMAL(5,2),
  adduction_degrees DECIMAL(5,2),
  internal_rotation_degrees DECIMAL(5,2),
  external_rotation_degrees DECIMAL(5,2),
  
  -- ML analysis results (JSON for flexibility)
  keypoints JSONB,
  ml_analysis JSONB,
  
  -- Clinical notes (SOAP format)
  subjective TEXT,
  objective TEXT,
  assessment TEXT,
  plan TEXT,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id)
);

CREATE INDEX idx_rom_org ON rom_sessions(organization_id);
CREATE INDEX idx_rom_patient ON rom_sessions(patient_id);
CREATE INDEX idx_rom_date ON rom_sessions(session_date);
CREATE INDEX idx_rom_joint ON rom_sessions(joint_type);

-- ============================================
-- TABLE: Audit Logs (CRITICAL for HIPAA)
-- ============================================
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  
  -- Who (denormalized for audit integrity)
  user_id UUID NOT NULL REFERENCES users(id),
  user_role VARCHAR(50) NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  
  -- What
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50) NOT NULL,
  resource_id UUID,
  
  -- Context
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- PHI flag (CRITICAL for HIPAA)
  contains_phi BOOLEAN DEFAULT false NOT NULL,
  
  -- Success/failure
  status VARCHAR(20) NOT NULL CHECK (status IN ('SUCCESS', 'FAILURE', 'DENIED')),
  error_message TEXT,
  
  -- Technical context
  ip_address INET,
  user_agent TEXT,
  request_id VARCHAR(100),
  
  -- Immutability (blockchain-style chain of trust)
  hash VARCHAR(64) NOT NULL,
  previous_hash VARCHAR(64),
  
  -- Simple risk assessment
  risk_level VARCHAR(20) CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
);

-- Indexes for compliance queries (MUST be able to query quickly)
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_user ON audit_logs(user_id, timestamp DESC);
CREATE INDEX idx_audit_phi ON audit_logs(contains_phi, timestamp DESC) WHERE contains_phi = true;
CREATE INDEX idx_audit_org ON audit_logs(organization_id, timestamp DESC);
CREATE INDEX idx_audit_risk ON audit_logs(risk_level, timestamp DESC) WHERE risk_level IN ('HIGH', 'CRITICAL');
CREATE INDEX idx_audit_action ON audit_logs(action, timestamp DESC);

-- Prevent deletion (immutability - HIPAA requirement)
CREATE RULE audit_logs_immutable AS ON DELETE TO audit_logs DO INSTEAD NOTHING;
CREATE RULE audit_logs_no_update AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;

-- ============================================
-- Initial System Audit Log
-- ============================================
INSERT INTO audit_logs (
  user_id,
  user_role,
  user_email,
  action,
  resource_type,
  organization_id,
  contains_phi,
  status,
  hash,
  previous_hash,
  risk_level
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  'SYSTEM',
  'system@physioai.com',
  'database:initialize',
  'schema',
  '00000000-0000-0000-0000-000000000000',
  false,
  'SUCCESS',
  'GENESIS',
  'GENESIS',
  'LOW'
);

-- ============================================
-- Success Message
-- ============================================
DO $$
BEGIN
  RAISE NOTICE '✅ Fresh MVP schema created successfully!';
  RAISE NOTICE '   - 5 core tables created';
  RAISE NOTICE '   - HIPAA audit logging enabled';
  RAISE NOTICE '   - Ready for mock data generation';
END $$;

