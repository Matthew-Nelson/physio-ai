-- ============================================
-- FRESH HIPAA-COMPLIANT DATABASE SETUP
-- ============================================
-- This script creates a brand new HIPAA-compliant database
-- from scratch for local development and testing
--
-- Usage: psql -d your_new_database -f fresh-hipaa-setup.sql
-- ============================================

-- Start transaction
BEGIN;

-- ============================================
-- STEP 1: CREATE EXTENSIONS
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- STEP 2: CREATE ORGANIZATIONS TABLE
-- ============================================

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  hipaa_compliant BOOLEAN DEFAULT false,
  encryption_key_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- STEP 3: CREATE USERS TABLE (HIPAA-COMPLIANT)
-- ============================================

-- Create user role enum
CREATE TYPE user_role_enum AS ENUM ('CLINICIAN', 'ADMIN', 'PATIENT');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role user_role_enum NOT NULL,
  organization_id UUID REFERENCES organizations(id),
  mfa_secret VARCHAR(255),
  mfa_enabled BOOLEAN DEFAULT false,
  last_login TIMESTAMP,
  failed_login_attempts INTEGER DEFAULT 0,
  account_locked_until TIMESTAMP,
  password_changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- STEP 4: CREATE SESSION MANAGEMENT TABLES
-- ============================================

CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  refresh_token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- STEP 5: CREATE AUDIT AND SECURITY TABLES
-- ============================================

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  resource VARCHAR(100) NOT NULL,
  resource_id UUID,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ip_address INET,
  user_agent TEXT,
  success BOOLEAN NOT NULL,
  details JSONB,
  hash VARCHAR(64) NOT NULL -- SHA-256 hash for integrity
);

CREATE TABLE security_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type VARCHAR(50) NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  email VARCHAR(255),
  ip_address INET,
  user_agent TEXT,
  details JSONB,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  hash VARCHAR(64) NOT NULL -- SHA-256 hash for integrity
);

-- ============================================
-- STEP 6: CREATE RBAC TABLES
-- ============================================

CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  organization_id UUID REFERENCES organizations(id),
  is_system_role BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(name, organization_id)
);

CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  resource VARCHAR(100) NOT NULL,
  actions TEXT[] NOT NULL,
  conditions JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_role_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  assigned_by UUID REFERENCES users(id),
  expires_at TIMESTAMP,
  UNIQUE(user_id, role_id, organization_id)
);

-- ============================================
-- STEP 7: CREATE EXERCISE TABLES (EXISTING FUNCTIONALITY)
-- ============================================

CREATE TABLE exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  instructions TEXT[], -- Array of instruction steps
  camera_angle VARCHAR(50) CHECK (camera_angle IN ('SIDE_VIEW', 'FRONT_VIEW', 'ANGLED_VIEW')),
  setup_instructions TEXT, -- Instructions for camera placement
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE exercise_angles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  joint VARCHAR(100) NOT NULL,
  min_angle DECIMAL(5,2) NOT NULL,
  max_angle DECIMAL(5,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE exercise_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  rep_count INTEGER NOT NULL,
  average_form_score DECIMAL(5,2) NOT NULL,
  duration INTEGER, -- in seconds
  feedback TEXT[], -- Array of feedback strings
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE joint_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES exercise_sessions(id) ON DELETE CASCADE,
  joint VARCHAR(100) NOT NULL,
  angle DECIMAL(5,2) NOT NULL,
  timestamp BIGINT NOT NULL, -- milliseconds since session start
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- STEP 8: CREATE ADDITIONAL HIPAA TABLES
-- ============================================

CREATE TABLE encryption_keys (
  id VARCHAR(100) PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  key_data TEXT NOT NULL, -- Encrypted key data
  algorithm VARCHAR(50) DEFAULT 'AES-256-GCM',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

CREATE TABLE data_retention_policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id),
  resource_type VARCHAR(100) NOT NULL,
  retention_days INTEGER NOT NULL,
  auto_delete BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- STEP 9: CREATE INDEXES FOR PERFORMANCE
-- ============================================

-- Users indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_organization_id ON users(organization_id);
CREATE INDEX idx_users_mfa_enabled ON users(mfa_enabled);
CREATE INDEX idx_users_last_login ON users(last_login);

-- Session indexes
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(token);
CREATE INDEX idx_user_sessions_refresh_token ON user_sessions(refresh_token);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);

-- Audit indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);

-- Security event indexes
CREATE INDEX idx_security_events_type ON security_events(type);
CREATE INDEX idx_security_events_timestamp ON security_events(timestamp);
CREATE INDEX idx_security_events_user_id ON security_events(user_id);

-- RBAC indexes
CREATE INDEX idx_roles_organization_id ON roles(organization_id);
CREATE INDEX idx_permissions_role_id ON permissions(role_id);
CREATE INDEX idx_user_role_assignments_user_id ON user_role_assignments(user_id);
CREATE INDEX idx_user_role_assignments_role_id ON user_role_assignments(role_id);

-- Exercise indexes
CREATE INDEX idx_sessions_user ON exercise_sessions(user_id);
CREATE INDEX idx_sessions_exercise ON exercise_sessions(exercise_id);
CREATE INDEX idx_sessions_performed_at ON exercise_sessions(performed_at DESC);
CREATE INDEX idx_joint_metrics_session ON joint_metrics(session_id);

-- ============================================
-- STEP 10: INSERT DEFAULT DATA
-- ============================================

-- Create default organization
INSERT INTO organizations (id, name, description, hipaa_compliant) VALUES
  ('550e8400-e29b-41d4-a716-446655440000', 'PhysioAI Development', 'Default organization for development and testing', true);

-- Insert default system roles
INSERT INTO roles (id, name, description, organization_id, is_system_role) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', 'CLINICIAN', 'Licensed healthcare provider with full patient access', '550e8400-e29b-41d4-a716-446655440000', true),
  ('550e8400-e29b-41d4-a716-446655440002', 'ADMIN', 'System administrator with full access', '550e8400-e29b-41d4-a716-446655440000', true),
  ('550e8400-e29b-41d4-a716-446655440003', 'PATIENT', 'Patient with limited access to own data', '550e8400-e29b-41d4-a716-446655440000', true);

-- Insert default permissions for CLINICIAN role
INSERT INTO permissions (role_id, resource, actions, conditions) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', 'PATIENT_DATA', ARRAY['READ', 'WRITE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb),
  ('550e8400-e29b-41d4-a716-446655440001', 'CLINICAL_NOTES', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb),
  ('550e8400-e29b-41d4-a716-446655440001', 'ROM_MEASUREMENTS', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb),
  ('550e8400-e29b-41d4-a716-446655440001', 'EXERCISE_SESSIONS', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb);

-- Insert default permissions for ADMIN role
INSERT INTO permissions (role_id, resource, actions, conditions) VALUES
  ('550e8400-e29b-41d4-a716-446655440002', 'PATIENT_DATA', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT', 'SHARE'], NULL),
  ('550e8400-e29b-41d4-a716-446655440002', 'CLINICAL_NOTES', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT', 'SHARE'], NULL),
  ('550e8400-e29b-41d4-a716-446655440002', 'BILLING', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'], NULL),
  ('550e8400-e29b-41d4-a716-446655440002', 'AUDIT_LOGS', ARRAY['READ', 'EXPORT'], NULL),
  ('550e8400-e29b-41d4-a716-446655440002', 'USER_MANAGEMENT', ARRAY['READ', 'WRITE', 'DELETE'], NULL),
  ('550e8400-e29b-41d4-a716-446655440002', 'ORGANIZATION_DATA', ARRAY['READ', 'WRITE', 'DELETE'], NULL);

-- Insert default permissions for PATIENT role
INSERT INTO permissions (role_id, resource, actions, conditions) VALUES
  ('550e8400-e29b-41d4-a716-446655440003', 'PATIENT_DATA', ARRAY['READ'],
   '[{"field": "patientId", "operator": "EQUALS", "value": "{{user.id}}"}]'::jsonb),
  ('550e8400-e29b-41d4-a716-446655440003', 'ROM_MEASUREMENTS', ARRAY['READ'],
   '[{"field": "patientId", "operator": "EQUALS", "value": "{{user.id}}"}]'::jsonb),
  ('550e8400-e29b-41d4-a716-446655440003', 'EXERCISE_SESSIONS', ARRAY['READ'],
   '[{"field": "patientId", "operator": "EQUALS", "value": "{{user.id}}"}]'::jsonb);

-- Create test users (password: "password")
INSERT INTO users (id, email, password_hash, name, role, organization_id) VALUES
  ('550e8400-e29b-41d4-a716-446655440010', 'clinician@physioai.dev', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Dr. Sarah Johnson', 'CLINICIAN', '550e8400-e29b-41d4-a716-446655440000'),
  ('550e8400-e29b-41d4-a716-446655440011', 'admin@physioai.dev', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin User', 'ADMIN', '550e8400-e29b-41d4-a716-446655440000'),
  ('550e8400-e29b-41d4-a716-446655440012', 'patient@physioai.dev', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'John Doe', 'PATIENT', '550e8400-e29b-41d4-a716-446655440000');

-- Assign roles to test users
INSERT INTO user_role_assignments (user_id, role_id, organization_id, assigned_at) VALUES
  ('550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', CURRENT_TIMESTAMP),
  ('550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', CURRENT_TIMESTAMP),
  ('550e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440000', CURRENT_TIMESTAMP);

-- Create sample exercise
INSERT INTO exercises (id, name, description, instructions, camera_angle, setup_instructions) VALUES
  ('550e8400-e29b-41d4-a716-446655440004', 'Squat', 'Basic bodyweight squat exercise',
   ARRAY[
     'Stand with feet shoulder-width apart',
     'Lower your body by bending at the knees and hips',
     'Keep your back straight and chest up',
     'Go down until your thighs are parallel to the floor',
     'Push through your heels to return to starting position'
   ],
   'SIDE_VIEW',
   'Place your phone to your side at hip height, about 6-8 feet away. Make sure your full body is visible from head to toe. Face perpendicular to the camera.');

-- Create sample exercise angles
INSERT INTO exercise_angles (exercise_id, joint, min_angle, max_angle, description) VALUES
  ('550e8400-e29b-41d4-a716-446655440004', 'knee', 80.00, 100.00, 'Knee angle at bottom of squat'),
  ('550e8400-e29b-41d4-a716-446655440004', 'hip', 70.00, 110.00, 'Hip angle for proper form');

-- Create data retention policies
INSERT INTO data_retention_policies (organization_id, resource_type, retention_days, auto_delete) VALUES
  ('550e8400-e29b-41d4-a716-446655440000', 'AUDIT_LOGS', 2555, true), -- 7 years
  ('550e8400-e29b-41d4-a716-446655440000', 'SECURITY_EVENTS', 2555, true), -- 7 years
  ('550e8400-e29b-41d4-a716-446655440000', 'USER_SESSIONS', 30, true), -- 30 days
  ('550e8400-e29b-41d4-a716-446655440000', 'PATIENT_DATA', 0, false), -- Keep indefinitely
  ('550e8400-e29b-41d4-a716-446655440000', 'CLINICAL_NOTES', 0, false); -- Keep indefinitely

-- ============================================
-- STEP 11: CREATE SECURITY FUNCTIONS
-- ============================================

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM user_sessions WHERE expires_at < CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- Function to clean up old audit logs
CREATE OR REPLACE FUNCTION cleanup_audit_logs()
RETURNS void AS $$
DECLARE
  retention_days INTEGER;
BEGIN
  SELECT retention_days INTO retention_days
  FROM data_retention_policies
  WHERE resource_type = 'AUDIT_LOGS' AND auto_delete = true
  LIMIT 1;

  IF retention_days IS NOT NULL THEN
    DELETE FROM audit_logs
    WHERE timestamp < CURRENT_TIMESTAMP - INTERVAL '1 day' * retention_days;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to clean up old security events
CREATE OR REPLACE FUNCTION cleanup_security_events()
RETURNS void AS $$
DECLARE
  retention_days INTEGER;
BEGIN
  SELECT retention_days INTO retention_days
  FROM data_retention_policies
  WHERE resource_type = 'SECURITY_EVENTS' AND auto_delete = true
  LIMIT 1;

  IF retention_days IS NOT NULL THEN
    DELETE FROM security_events
    WHERE timestamp < CURRENT_TIMESTAMP - INTERVAL '1 day' * retention_days;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update user last login
CREATE OR REPLACE FUNCTION update_user_last_login(user_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE users
  SET last_login = CURRENT_TIMESTAMP,
      failed_login_attempts = 0,
      account_locked_until = NULL
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;

-- Function to increment failed login attempts
CREATE OR REPLACE FUNCTION increment_failed_login_attempts(user_id UUID)
RETURNS void AS $$
DECLARE
  attempts INTEGER;
BEGIN
  UPDATE users
  SET failed_login_attempts = failed_login_attempts + 1
  WHERE id = user_id
  RETURNING failed_login_attempts INTO attempts;

  -- Lock account after 5 failed attempts for 30 minutes
  IF attempts >= 5 THEN
    UPDATE users
    SET account_locked_until = CURRENT_TIMESTAMP + INTERVAL '30 minutes'
    WHERE id = user_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to check if account is locked
CREATE OR REPLACE FUNCTION is_account_locked(user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  locked_until TIMESTAMP;
BEGIN
  SELECT account_locked_until INTO locked_until
  FROM users
  WHERE id = user_id;

  IF locked_until IS NULL THEN
    RETURN FALSE;
  END IF;

  IF locked_until > CURRENT_TIMESTAMP THEN
    RETURN TRUE;
  ELSE
    -- Unlock account if lock period has expired
    UPDATE users
    SET account_locked_until = NULL, failed_login_attempts = 0
    WHERE id = user_id;
    RETURN FALSE;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- STEP 12: ADD TABLE COMMENTS
-- ============================================

COMMENT ON TABLE organizations IS 'Organizations for multi-tenancy and HIPAA compliance';
COMMENT ON TABLE users IS 'Users with HIPAA-compliant authentication and authorization';
COMMENT ON TABLE user_sessions IS 'User session management for secure authentication';
COMMENT ON TABLE audit_logs IS 'Immutable audit logs for HIPAA compliance';
COMMENT ON TABLE security_events IS 'Security event logging for monitoring and compliance';
COMMENT ON TABLE roles IS 'Role-based access control roles';
COMMENT ON TABLE permissions IS 'Permissions associated with roles';
COMMENT ON TABLE user_role_assignments IS 'User role assignments for RBAC';
COMMENT ON TABLE exercises IS 'Exercise definitions and instructions';
COMMENT ON TABLE exercise_sessions IS 'Exercise performance sessions';
COMMENT ON TABLE joint_metrics IS 'Joint angle measurements during exercises';
COMMENT ON TABLE encryption_keys IS 'Encryption keys for data protection';
COMMENT ON TABLE data_retention_policies IS 'Data retention policies for compliance';

-- ============================================
-- VERIFICATION
-- ============================================

-- Verify setup
DO $$
DECLARE
  table_count INTEGER;
  user_count INTEGER;
  role_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables
  WHERE table_schema = 'public';

  SELECT COUNT(*) INTO user_count FROM users;
  SELECT COUNT(*) INTO role_count FROM roles;

  RAISE NOTICE '============================================';
  RAISE NOTICE 'FRESH HIPAA DATABASE SETUP COMPLETE!';
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Tables created: %', table_count;
  RAISE NOTICE 'Test users created: %', user_count;
  RAISE NOTICE 'Roles created: %', role_count;
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Test Credentials:';
  RAISE NOTICE 'Clinician: clinician@physioai.dev / password';
  RAISE NOTICE 'Admin: admin@physioai.dev / password';
  RAISE NOTICE 'Patient: patient@physioai.dev / password';
  RAISE NOTICE '============================================';
END $$;

-- Commit transaction
COMMIT;
