-- HIPAA-Compliant Database Schema
-- This schema implements comprehensive HIPAA compliance requirements

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- For encryption functions

-- ============================================
-- ORGANIZATION & TENANT MANAGEMENT
-- ============================================

-- Organizations (Hospitals, Clinics, Practices)
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('CLINIC', 'HOSPITAL', 'PRIVATE_PRACTICE', 'ENTERPRISE')),
  address JSONB NOT NULL, -- Encrypted address information
  phone VARCHAR(20),
  email VARCHAR(255),
  website VARCHAR(255),
  hipaa_compliant BOOLEAN DEFAULT false,
  hipaa_certification_date DATE,
  business_associate_agreement BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  updated_by UUID
);

-- Departments within organizations
CREATE TABLE IF NOT EXISTS departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  manager_id UUID, -- References users table
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- USER MANAGEMENT WITH RBAC
-- ============================================

-- Enhanced users table with HIPAA compliance
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,

  -- Role and organization context
  primary_role VARCHAR(50) NOT NULL CHECK (primary_role IN (
    'SYSTEM_ADMIN', 'COMPLIANCE_OFFICER', 'AUDITOR', 'ORGANIZATION_ADMIN',
    'CLINIC_DIRECTOR', 'QUALITY_MANAGER', 'PHYSICAL_THERAPIST',
    'PHYSICAL_THERAPIST_ASSISTANT', 'OCCUPATIONAL_THERAPIST', 'PHYSICIAN',
    'STUDENT_CLINICIAN', 'HIPAA_OFFICER', 'EXTERNAL_AUDITOR',
    'LEGAL_COUNSEL', 'PATIENT', 'PATIENT_GUARDIAN'
  )),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,

  -- Professional information
  license_number VARCHAR(100),
  license_state VARCHAR(2),
  license_expiry DATE,
  specialties TEXT[],

  -- Security settings
  mfa_enabled BOOLEAN DEFAULT false,
  mfa_secret VARCHAR(255),
  mfa_backup_codes TEXT[],
  password_last_changed TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP,
  login_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMP,

  -- HIPAA compliance
  hipaa_training_completed BOOLEAN DEFAULT false,
  hipaa_training_date DATE,
  business_associate_agreement_signed BOOLEAN DEFAULT false,
  baa_signed_date DATE,

  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  updated_by UUID,
  is_active BOOLEAN DEFAULT true,

  -- Encryption metadata
  encrypted_at TIMESTAMP,
  encryption_key_id VARCHAR(100)
);

-- User role assignments (many-to-many)
CREATE TABLE IF NOT EXISTS user_role_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_type VARCHAR(50) NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
  supervisor_id UUID REFERENCES users(id) ON DELETE SET NULL,

  -- Assignment metadata
  assigned_by UUID NOT NULL REFERENCES users(id),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true,

  -- Restrictions
  restrictions JSONB,

  UNIQUE(user_id, role_type, organization_id, department_id)
);

-- User sessions for JWT token management
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL, -- JWT tokens can be quite long
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Index for performance
  INDEX idx_user_sessions_token (token),
  INDEX idx_user_sessions_user_id (user_id),
  INDEX idx_user_sessions_expires_at (expires_at)
);

-- ============================================
-- PATIENT MANAGEMENT
-- ============================================

-- Patients with HIPAA-compliant data handling
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Demographics (encrypted)
  first_name_encrypted BYTEA NOT NULL, -- Encrypted with AES-256
  last_name_encrypted BYTEA NOT NULL,
  date_of_birth_encrypted BYTEA NOT NULL,
  ssn_encrypted BYTEA, -- Optional, encrypted
  medical_record_number VARCHAR(100) UNIQUE NOT NULL,

  -- Contact information (encrypted)
  email_encrypted BYTEA,
  phone_encrypted BYTEA,
  address_encrypted BYTEA,
  emergency_contact_encrypted BYTEA,

  -- Medical information
  primary_diagnosis TEXT,
  secondary_diagnoses TEXT[],
  allergies TEXT[],
  medications TEXT[],
  medical_history TEXT,

  -- Insurance information (encrypted)
  insurance_provider_encrypted BYTEA,
  insurance_policy_number_encrypted BYTEA,

  -- HIPAA compliance
  consent_given BOOLEAN DEFAULT false,
  consent_date DATE,
  hipaa_acknowledgment BOOLEAN DEFAULT false,
  hipaa_acknowledgment_date DATE,

  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id),
  is_active BOOLEAN DEFAULT true,

  -- Encryption metadata
  encrypted_at TIMESTAMP,
  encryption_key_id VARCHAR(100)
);

-- Patient-clinician relationships
CREATE TABLE IF NOT EXISTS patient_clinician_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  relationship_type VARCHAR(50) NOT NULL CHECK (relationship_type IN (
    'PRIMARY_THERAPIST', 'SECONDARY_THERAPIST', 'REFERRING_PHYSICIAN',
    'SUPERVISING_CLINICIAN', 'STUDENT_SUPERVISION'
  )),

  assigned_by UUID NOT NULL REFERENCES users(id),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true,

  UNIQUE(patient_id, clinician_id, relationship_type)
);

-- ============================================
-- CLINICAL DATA
-- ============================================

-- Appointments
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  scheduled_at TIMESTAMP NOT NULL,
  duration INTEGER NOT NULL, -- minutes
  status VARCHAR(50) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN (
    'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'
  )),
  type VARCHAR(50) NOT NULL CHECK (type IN (
    'INITIAL_CONSULTATION', 'FOLLOW_UP', 'ROM_ASSESSMENT', 'TREATMENT', 'EVALUATION'
  )),

  -- Appointment details
  notes TEXT,
  location VARCHAR(255),
  room_number VARCHAR(50),

  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id)
);

-- ROM Assessments (client-side processed data only)
CREATE TABLE IF NOT EXISTS rom_assessments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Assessment metadata
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  status VARCHAR(50) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN (
    'IN_PROGRESS', 'COMPLETED', 'CANCELLED'
  )),

  -- Client-side processed data (encrypted)
  keypoints_encrypted BYTEA, -- Encrypted keypoint data
  joint_measurements_encrypted BYTEA, -- Encrypted joint measurements
  rom_results_encrypted BYTEA, -- Encrypted ROM results

  -- AI analysis (if applicable)
  ai_analysis JSONB,
  ai_confidence DECIMAL(3,2),

  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  -- Encryption metadata
  encrypted_at TIMESTAMP,
  encryption_key_id VARCHAR(100)
);

-- Joint measurements (individual data points)
CREATE TABLE IF NOT EXISTS joint_measurements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_assessment_id UUID NOT NULL REFERENCES rom_assessments(id) ON DELETE CASCADE,
  joint VARCHAR(100) NOT NULL,
  angle DECIMAL(5,2) NOT NULL,
  timestamp BIGINT NOT NULL, -- milliseconds from session start
  quality DECIMAL(3,2) NOT NULL, -- confidence score 0-1

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ROM results (calculated ranges and grades)
CREATE TABLE IF NOT EXISTS rom_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_assessment_id UUID NOT NULL REFERENCES rom_assessments(id) ON DELETE CASCADE,
  joint VARCHAR(100) NOT NULL,
  flexion DECIMAL(5,2),
  extension DECIMAL(5,2),
  range_of_motion DECIMAL(5,2) NOT NULL,
  normal_range_min DECIMAL(5,2) NOT NULL,
  normal_range_max DECIMAL(5,2) NOT NULL,
  deviation DECIMAL(5,2),
  grade VARCHAR(50) NOT NULL CHECK (grade IN (
    'NORMAL', 'MILD_RESTRICTION', 'MODERATE_RESTRICTION', 'SEVERE_RESTRICTION'
  )),

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SOAP Notes
CREATE TABLE IF NOT EXISTS soap_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  rom_assessment_id UUID REFERENCES rom_assessments(id) ON DELETE SET NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- SOAP components (encrypted)
  subjective_encrypted BYTEA NOT NULL,
  objective_encrypted BYTEA NOT NULL,
  assessment_encrypted BYTEA NOT NULL,
  plan_encrypted BYTEA NOT NULL,

  -- AI enhancement
  ai_generated BOOLEAN DEFAULT false,
  ai_suggestions TEXT[],
  ai_confidence DECIMAL(3,2),

  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  -- Encryption metadata
  encrypted_at TIMESTAMP,
  encryption_key_id VARCHAR(100)
);

-- ============================================
-- AUDIT LOGGING
-- ============================================

-- Comprehensive audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Timestamp and sequencing
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sequence_number BIGSERIAL,

  -- User information
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_role VARCHAR(50),
  user_email VARCHAR(255),
  user_name VARCHAR(255),

  -- Organization context
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  organization_name VARCHAR(255),
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  department_name VARCHAR(255),

  -- Action details
  action VARCHAR(100) NOT NULL,
  resource VARCHAR(100) NOT NULL,
  resource_id UUID,
  resource_type VARCHAR(100) NOT NULL,

  -- Request context
  ip_address INET,
  user_agent TEXT,
  session_id VARCHAR(255),
  request_id VARCHAR(255),

  -- Geographic context
  country VARCHAR(2),
  region VARCHAR(100),
  city VARCHAR(100),
  timezone VARCHAR(50),

  -- Outcome
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  error_code VARCHAR(50),

  -- Data impact
  data_accessed TEXT[],
  data_modified TEXT[],
  data_exported TEXT[],
  phi_oriented BOOLEAN DEFAULT false,

  -- Risk assessment
  risk_level VARCHAR(20) NOT NULL CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  compliance_flags TEXT[],
  risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),

  -- Audit trail integrity
  hash VARCHAR(64) NOT NULL, -- SHA-256 hash
  previous_hash VARCHAR(64),
  signature TEXT, -- Digital signature

  -- Additional context
  context JSONB,
  metadata JSONB
);

-- ============================================
-- ENCRYPTION & KEY MANAGEMENT
-- ============================================

-- Encryption key management
CREATE TABLE IF NOT EXISTS encryption_keys (
  id VARCHAR(100) PRIMARY KEY,
  key_data BYTEA NOT NULL, -- Encrypted key data
  algorithm VARCHAR(50) NOT NULL DEFAULT 'AES-256-GCM',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  created_by UUID NOT NULL REFERENCES users(id),

  -- Key metadata
  key_type VARCHAR(50) NOT NULL CHECK (key_type IN ('DATA_ENCRYPTION', 'AUDIT_SIGNING', 'BACKUP_ENCRYPTION')),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1
);

-- Data retention policies
CREATE TABLE IF NOT EXISTS retention_policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  table_name VARCHAR(100) NOT NULL,
  retention_period INTEGER NOT NULL, -- days
  archive_before_delete BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- User indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_organization ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(primary_role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active) WHERE is_active = true;

-- Patient indexes
CREATE INDEX IF NOT EXISTS idx_patients_organization ON patients(organization_id);
CREATE INDEX IF NOT EXISTS idx_patients_mrn ON patients(medical_record_number);
CREATE INDEX IF NOT EXISTS idx_patients_active ON patients(is_active) WHERE is_active = true;

-- Clinical data indexes
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_clinician ON appointments(clinician_id);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled ON appointments(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_appointments_organization ON appointments(organization_id);

CREATE INDEX IF NOT EXISTS idx_rom_assessments_patient ON rom_assessments(patient_id);
CREATE INDEX IF NOT EXISTS idx_rom_assessments_clinician ON rom_assessments(clinician_id);
CREATE INDEX IF NOT EXISTS idx_rom_assessments_organization ON rom_assessments(organization_id);
CREATE INDEX IF NOT EXISTS idx_rom_assessments_started ON rom_assessments(started_at);

CREATE INDEX IF NOT EXISTS idx_soap_notes_patient ON soap_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_soap_notes_clinician ON soap_notes(clinician_id);
CREATE INDEX IF NOT EXISTS idx_soap_notes_organization ON soap_notes(organization_id);

-- Audit log indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_organization ON audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_risk ON audit_logs(risk_level, risk_score);
CREATE INDEX IF NOT EXISTS idx_audit_logs_phi ON audit_logs(phi_oriented) WHERE phi_oriented = true;

-- Role assignment indexes
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_organization ON user_role_assignments(organization_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_active ON user_role_assignments(is_active) WHERE is_active = true;

-- ============================================
-- TRIGGERS FOR AUDIT TRAIL
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON patients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rom_assessments_updated_at BEFORE UPDATE ON rom_assessments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_soap_notes_updated_at BEFORE UPDATE ON soap_notes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on sensitive tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE rom_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE soap_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Note: RLS policies will be created when we implement the authentication system
-- For now, we'll rely on application-level access controls

-- ============================================
-- VIEWS FOR COMMON QUERIES
-- ============================================

-- View for user roles with organization context
CREATE VIEW user_roles_view AS
SELECT
    u.id as user_id,
    u.email,
    u.name,
    u.primary_role,
    u.organization_id,
    o.name as organization_name,
    d.name as department_name,
    ura.role_type,
    ura.assigned_at,
    ura.expires_at,
    ura.is_active
FROM users u
JOIN organizations o ON u.organization_id = o.id
LEFT JOIN departments d ON u.department_id = d.id
LEFT JOIN user_role_assignments ura ON u.id = ura.user_id
WHERE u.is_active = true;

-- View for audit logs with user context
CREATE VIEW audit_logs_view AS
SELECT
    al.id,
    al.timestamp,
    al.sequence_number,
    al.user_id,
    al.user_role,
    al.user_email,
    al.user_name,
    al.organization_id,
    al.organization_name,
    al.department_id,
    al.department_name,
    al.action,
    al.resource,
    al.resource_id,
    al.resource_type,
    al.ip_address,
    al.user_agent,
    al.session_id,
    al.request_id,
    al.country,
    al.region,
    al.city,
    al.timezone,
    al.success,
    al.failure_reason,
    al.error_code,
    al.data_accessed,
    al.data_modified,
    al.data_exported,
    al.phi_oriented,
    al.risk_level,
    al.compliance_flags,
    al.risk_score,
    al.hash,
    al.previous_hash,
    al.signature,
    al.context,
    al.metadata,
    o.name as org_name,
    d.name as dept_name
FROM audit_logs al
LEFT JOIN organizations o ON al.organization_id = o.id
LEFT JOIN departments d ON al.department_id = d.id;

-- ============================================
-- SAMPLE DATA (DEVELOPMENT ONLY)
-- ============================================

-- Insert sample organization for development
INSERT INTO organizations (id, name, type, address, hipaa_compliant, business_associate_agreement) VALUES
  ('550e8400-e29b-41d4-a716-446655440000', 'PhysioAI Demo Clinic', 'CLINIC',
   '{"street": "123 Main St", "city": "Demo City", "state": "DC", "zip": "12345", "country": "US"}',
   true, true)
ON CONFLICT (id) DO NOTHING;

-- Insert sample department
INSERT INTO departments (id, organization_id, name, description) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000',
   'Physical Therapy', 'Main physical therapy department')
ON CONFLICT (id) DO NOTHING;
