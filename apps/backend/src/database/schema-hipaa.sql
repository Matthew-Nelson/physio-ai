-- HIPAA Compliance Database Schema Updates
-- This file adds the necessary tables and columns for HIPAA-compliant authentication

-- Enable UUID extension (for generating unique IDs)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Add organization support for multi-tenancy
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  hipaa_compliant BOOLEAN DEFAULT false,
  encryption_key_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Update users table for HIPAA compliance
ALTER TABLE users ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_secret VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_locked_until TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Update role enum to include new roles
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
        CREATE TYPE user_role_enum AS ENUM ('CLINICIAN', 'ADMIN', 'PATIENT');
    END IF;
END $$;

-- Update users table role column if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'role') THEN
        ALTER TABLE users ALTER COLUMN role TYPE user_role_enum USING role::user_role_enum;
    END IF;
END $$;

-- Create user sessions table for session management
CREATE TABLE IF NOT EXISTS user_sessions (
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

-- Create audit logs table for HIPAA compliance
CREATE TABLE IF NOT EXISTS audit_logs (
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

-- Create security events table for security monitoring
CREATE TABLE IF NOT EXISTS security_events (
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

-- Create roles table for RBAC
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  organization_id UUID REFERENCES organizations(id),
  is_system_role BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(name, organization_id)
);

-- Create permissions table for RBAC
CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  resource VARCHAR(100) NOT NULL,
  actions TEXT[] NOT NULL,
  conditions JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create user role assignments table
CREATE TABLE IF NOT EXISTS user_role_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  assigned_by UUID REFERENCES users(id),
  expires_at TIMESTAMP,
  UNIQUE(user_id, role_id, organization_id)
);

-- Create encryption keys table for data protection
CREATE TABLE IF NOT EXISTS encryption_keys (
  id VARCHAR(100) PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  key_data TEXT NOT NULL, -- Encrypted key data
  algorithm VARCHAR(50) DEFAULT 'AES-256-GCM',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

-- Create data retention policies table
CREATE TABLE IF NOT EXISTS data_retention_policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id),
  resource_type VARCHAR(100) NOT NULL,
  retention_days INTEGER NOT NULL,
  auto_delete BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_mfa_enabled ON users(mfa_enabled);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_refresh_token ON user_sessions(refresh_token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

CREATE INDEX IF NOT EXISTS idx_security_events_type ON security_events(type);
CREATE INDEX IF NOT EXISTS idx_security_events_timestamp ON security_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON security_events(user_id);

CREATE INDEX IF NOT EXISTS idx_roles_organization_id ON roles(organization_id);
CREATE INDEX IF NOT EXISTS idx_permissions_role_id ON permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_user_role_assignments_user_id ON user_role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_user_role_assignments_role_id ON user_role_assignments(role_id);

-- Insert default system roles
INSERT INTO roles (id, name, description, organization_id, is_system_role) VALUES
  ('role_clinician', 'CLINICIAN', 'Licensed healthcare provider with full patient access', 'system', true),
  ('role_admin', 'ADMIN', 'System administrator with full access', 'system', true),
  ('role_patient', 'PATIENT', 'Patient with limited access to own data', 'system', true)
ON CONFLICT (name, organization_id) DO NOTHING;

-- Insert default permissions for CLINICIAN role
INSERT INTO permissions (role_id, resource, actions, conditions) VALUES
  ('role_clinician', 'PATIENT_DATA', ARRAY['READ', 'WRITE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb),
  ('role_clinician', 'CLINICAL_NOTES', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb),
  ('role_clinician', 'ROM_MEASUREMENTS', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb),
  ('role_clinician', 'EXERCISE_SESSIONS', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'],
   '[{"field": "organizationId", "operator": "EQUALS", "value": "{{user.organizationId}}"}]'::jsonb)
ON CONFLICT DO NOTHING;

-- Insert default permissions for ADMIN role
INSERT INTO permissions (role_id, resource, actions, conditions) VALUES
  ('role_admin', 'PATIENT_DATA', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT', 'SHARE'], NULL),
  ('role_admin', 'CLINICAL_NOTES', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT', 'SHARE'], NULL),
  ('role_admin', 'BILLING', ARRAY['READ', 'WRITE', 'DELETE', 'EXPORT'], NULL),
  ('role_admin', 'AUDIT_LOGS', ARRAY['READ', 'EXPORT'], NULL),
  ('role_admin', 'USER_MANAGEMENT', ARRAY['READ', 'WRITE', 'DELETE'], NULL),
  ('role_admin', 'ORGANIZATION_DATA', ARRAY['READ', 'WRITE', 'DELETE'], NULL)
ON CONFLICT DO NOTHING;

-- Insert default permissions for PATIENT role
INSERT INTO permissions (role_id, resource, actions, conditions) VALUES
  ('role_patient', 'PATIENT_DATA', ARRAY['READ'],
   '[{"field": "patientId", "operator": "EQUALS", "value": "{{user.id}}"}]'::jsonb),
  ('role_patient', 'ROM_MEASUREMENTS', ARRAY['READ'],
   '[{"field": "patientId", "operator": "EQUALS", "value": "{{user.id}}"}]'::jsonb),
  ('role_patient', 'EXERCISE_SESSIONS', ARRAY['READ'],
   '[{"field": "patientId", "operator": "EQUALS", "value": "{{user.id}}"}]'::jsonb)
ON CONFLICT DO NOTHING;

-- Create default organization for existing users
INSERT INTO organizations (id, name, description, hipaa_compliant) VALUES
  ('default-org', 'Default Organization', 'Default organization for existing users', true)
ON CONFLICT (id) DO NOTHING;

-- Update existing users to belong to default organization
UPDATE users SET organization_id = 'default-org' WHERE organization_id IS NULL;

-- Create default data retention policies
INSERT INTO data_retention_policies (organization_id, resource_type, retention_days, auto_delete) VALUES
  ('default-org', 'AUDIT_LOGS', 2555, true), -- 7 years
  ('default-org', 'SECURITY_EVENTS', 2555, true), -- 7 years
  ('default-org', 'USER_SESSIONS', 30, true), -- 30 days
  ('default-org', 'PATIENT_DATA', 0, false), -- Keep indefinitely
  ('default-org', 'CLINICAL_NOTES', 0, false) -- Keep indefinitely
ON CONFLICT DO NOTHING;

-- Create function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM user_sessions WHERE expires_at < CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- Create function to clean up old audit logs based on retention policy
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

-- Create function to clean up old security events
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

-- Create function to update user last login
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

-- Create function to increment failed login attempts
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

-- Create function to check if account is locked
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

-- Add comments for documentation
COMMENT ON TABLE organizations IS 'Organizations for multi-tenancy and HIPAA compliance';
COMMENT ON TABLE user_sessions IS 'User session management for secure authentication';
COMMENT ON TABLE audit_logs IS 'Immutable audit logs for HIPAA compliance';
COMMENT ON TABLE security_events IS 'Security event logging for monitoring and compliance';
COMMENT ON TABLE roles IS 'Role-based access control roles';
COMMENT ON TABLE permissions IS 'Permissions associated with roles';
COMMENT ON TABLE user_role_assignments IS 'User role assignments for RBAC';
COMMENT ON TABLE encryption_keys IS 'Encryption keys for data protection';
COMMENT ON TABLE data_retention_policies IS 'Data retention policies for compliance';
