-- ============================================
-- Fresh MVP Schema for Simplified RBAC/HIPAA
-- Date: 2025-10-19
-- Description: Clean slate with 5 core tables
-- ============================================

-- Drop ALL existing tables (old schema + new schema)
-- Order matters for foreign key constraints
DROP TABLE IF EXISTS exercise_logs CASCADE;
DROP TABLE IF EXISTS exercise_prescriptions CASCADE;
DROP TABLE IF EXISTS exercises CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS rom_sessions CASCADE;
DROP TABLE IF EXISTS rom_results CASCADE;
DROP TABLE IF EXISTS rom_assessments CASCADE;
DROP TABLE IF EXISTS joint_measurements CASCADE;
DROP TABLE IF EXISTS soap_notes CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS patient_clinician_assignments CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS user_feature_overrides CASCADE;
DROP TABLE IF EXISTS role_feature_permissions CASCADE;
DROP TABLE IF EXISTS user_role_assignments CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS organization_subscriptions CASCADE;
DROP TABLE IF EXISTS organization_onboarding CASCADE;
DROP TABLE IF EXISTS retention_policies CASCADE;
DROP TABLE IF EXISTS encryption_keys CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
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

  -- User account link (for patient portal access)
  user_id UUID UNIQUE REFERENCES users(id), -- NULL = no portal access yet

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
CREATE INDEX idx_patients_user ON patients(user_id);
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
-- TABLE: User Sessions (for authentication)
-- ============================================
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Session tokens
  token TEXT NOT NULL UNIQUE,
  refresh_token TEXT UNIQUE,

  -- Expiration
  expires_at TIMESTAMP NOT NULL,
  refresh_expires_at TIMESTAMP,

  -- Security
  ip_address INET,
  user_agent TEXT,

  -- Status
  is_active BOOLEAN DEFAULT true,
  revoked_at TIMESTAMP,
  revoked_reason TEXT,

  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_sessions_token ON user_sessions(token);
CREATE INDEX idx_sessions_active ON user_sessions(user_id, is_active) WHERE is_active = true;
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);

-- ============================================
-- TABLE: Exercises Library
-- ============================================
CREATE TABLE exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Exercise details
  name VARCHAR(255) NOT NULL,
  description TEXT,

  -- Media
  video_url TEXT,
  thumbnail_url TEXT,
  demo_image_urls TEXT[],

  -- Instructions
  instructions TEXT NOT NULL,

  -- Categorization
  body_part VARCHAR(50) NOT NULL,
  exercise_type VARCHAR(50),
  difficulty_level VARCHAR(20),

  -- Equipment
  equipment_needed TEXT[],

  -- Defaults
  default_sets INTEGER,
  default_reps INTEGER,
  default_duration_seconds INTEGER,
  default_frequency VARCHAR(100),

  -- Search/filtering
  tags TEXT[],

  -- Ownership
  organization_id UUID REFERENCES organizations(id),
  is_public BOOLEAN DEFAULT false,

  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id)
);

CREATE INDEX idx_exercises_body_part ON exercises(body_part);
CREATE INDEX idx_exercises_org ON exercises(organization_id);
CREATE INDEX idx_exercises_public ON exercises(is_public) WHERE is_public = true;
CREATE INDEX idx_exercises_tags ON exercises USING GIN(tags);

-- ============================================
-- TABLE: Exercise Prescriptions
-- ============================================
CREATE TABLE exercise_prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Who and what
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id),
  clinician_id UUID NOT NULL REFERENCES users(id),

  -- Prescription details
  sets INTEGER NOT NULL,
  reps INTEGER,
  duration_seconds INTEGER,
  frequency VARCHAR(100) NOT NULL,

  -- Schedule
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,

  -- Instructions
  special_instructions TEXT,
  precautions TEXT,

  -- Status
  is_active BOOLEAN DEFAULT true,
  discontinued_reason TEXT,
  discontinued_at TIMESTAMP,
  discontinued_by UUID REFERENCES users(id),

  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id),
  organization_id UUID NOT NULL REFERENCES organizations(id)
);

CREATE INDEX idx_prescriptions_patient ON exercise_prescriptions(patient_id);
CREATE INDEX idx_prescriptions_active ON exercise_prescriptions(patient_id, is_active) WHERE is_active = true;
CREATE INDEX idx_prescriptions_clinician ON exercise_prescriptions(clinician_id);
CREATE INDEX idx_prescriptions_org ON exercise_prescriptions(organization_id);
CREATE INDEX idx_prescriptions_dates ON exercise_prescriptions(start_date, end_date);

-- ============================================
-- TABLE: Exercise Logs (Phase 2 - Patient Compliance)
-- ============================================
CREATE TABLE exercise_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- What was done
  prescription_id UUID NOT NULL REFERENCES exercise_prescriptions(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- When
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  scheduled_date DATE,

  -- How much
  sets_completed INTEGER,
  reps_completed INTEGER,
  duration_seconds INTEGER,

  -- Feedback
  pain_level INTEGER CHECK (pain_level BETWEEN 0 AND 10),
  difficulty_level INTEGER CHECK (difficulty_level BETWEEN 1 AND 5),
  notes TEXT,

  -- Video upload (Phase 3)
  video_url TEXT,
  video_analysis JSONB,

  -- Logged by
  logged_by UUID NOT NULL REFERENCES users(id),

  -- Audit
  organization_id UUID NOT NULL REFERENCES organizations(id)
);

CREATE INDEX idx_logs_prescription ON exercise_logs(prescription_id);
CREATE INDEX idx_logs_patient ON exercise_logs(patient_id, completed_at DESC);
CREATE INDEX idx_logs_date ON exercise_logs(scheduled_date);
CREATE INDEX idx_logs_org ON exercise_logs(organization_id);

-- ============================================
-- TABLE: Appointments (Basic Scheduling)
-- ============================================
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Who
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),

  -- When
  scheduled_start TIMESTAMP NOT NULL,
  scheduled_end TIMESTAMP NOT NULL,
  actual_start TIMESTAMP,
  actual_end TIMESTAMP,

  -- What
  appointment_type VARCHAR(50) NOT NULL, -- 'initial_eval', 'follow_up', 'rom_assessment'
  status VARCHAR(50) NOT NULL DEFAULT 'scheduled', -- 'scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'

  -- Notes
  notes TEXT,
  cancellation_reason TEXT,

  -- Link to ROM session if completed
  rom_session_id UUID REFERENCES rom_sessions(id),

  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id)
);

CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_clinician ON appointments(clinician_id);
CREATE INDEX idx_appointments_org ON appointments(organization_id);
CREATE INDEX idx_appointments_start ON appointments(scheduled_start);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_upcoming ON appointments(scheduled_start, status) WHERE status IN ('scheduled', 'confirmed');

-- ============================================
-- Create System User for Audit Logs
-- ============================================
-- System organization (for system-level operations)
INSERT INTO organizations (
  id, name, type, hipaa_agreed, created_at, updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  'System',
  'SOLO',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);

-- System user (for audit logs when no user context exists)
INSERT INTO users (
  id, email, password_hash, name, role, organization_id,
  is_active, hipaa_training_completed, created_at, updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  'system@physioai.com',
  '$2b$12$DUMMY_HASH_SYSTEM_USER_NO_LOGIN',  -- Invalid hash, cannot be used to log in
  'System User',
  'CLINIC_ADMIN',
  '00000000-0000-0000-0000-000000000000',
  false,  -- Inactive - cannot log in
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);

-- ============================================
-- Success Message
-- ============================================
DO $$
BEGIN
  RAISE NOTICE '✅ Fresh MVP schema created successfully!';
  RAISE NOTICE '   - 10 core tables created';
  RAISE NOTICE '   - System user created for audit logging';
  RAISE NOTICE '   - HIPAA audit logging enabled';
  RAISE NOTICE '   - Exercise prescription ready';
  RAISE NOTICE '   - Scheduling ready';
  RAISE NOTICE '   - Ready for mock data generation';
END $$;

