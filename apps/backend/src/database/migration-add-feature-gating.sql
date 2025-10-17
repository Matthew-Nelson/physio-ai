-- Migration to add feature gating system
-- This migration creates the necessary tables for organization-level and role-based feature access control

-- Organization feature subscriptions
CREATE TABLE IF NOT EXISTS organization_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  subscription_tier VARCHAR(50) NOT NULL DEFAULT 'custom', -- 'basic', 'professional', 'enterprise', 'custom'
  features JSONB NOT NULL DEFAULT '{}', -- Enabled features for this organization
  billing_cycle VARCHAR(20) DEFAULT 'monthly', -- 'monthly', 'yearly'
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'suspended', 'cancelled'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(organization_id)
);

-- Role-based feature permissions
CREATE TABLE IF NOT EXISTS role_feature_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role VARCHAR(50) NOT NULL,
  feature VARCHAR(100) NOT NULL,
  can_view BOOLEAN DEFAULT FALSE,
  can_create BOOLEAN DEFAULT FALSE,
  can_edit BOOLEAN DEFAULT FALSE,
  can_delete BOOLEAN DEFAULT FALSE,
  can_export BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(role, feature)
);

-- User-specific feature overrides
CREATE TABLE IF NOT EXISTS user_feature_overrides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feature VARCHAR(100) NOT NULL,
  is_enabled BOOLEAN NOT NULL,
  reason TEXT, -- Why this override was granted
  expires_at TIMESTAMP, -- Optional expiration
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, feature)
);

-- Onboarding progress tracking
CREATE TABLE IF NOT EXISTS organization_onboarding (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  current_step INTEGER DEFAULT 1,
  completed_steps INTEGER[] DEFAULT '{}',
  onboarding_data JSONB DEFAULT '{}', -- Store onboarding form data
  is_completed BOOLEAN DEFAULT FALSE,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  UNIQUE(organization_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_organization_subscriptions_org_id ON organization_subscriptions(organization_id);
CREATE INDEX IF NOT EXISTS idx_role_feature_permissions_role ON role_feature_permissions(role);
CREATE INDEX IF NOT EXISTS idx_role_feature_permissions_feature ON role_feature_permissions(feature);
CREATE INDEX IF NOT EXISTS idx_user_feature_overrides_user_id ON user_feature_overrides(user_id);
CREATE INDEX IF NOT EXISTS idx_user_feature_overrides_expires_at ON user_feature_overrides(expires_at);
CREATE INDEX IF NOT EXISTS idx_organization_onboarding_org_id ON organization_onboarding(organization_id);

-- Insert default role permissions for core features
INSERT INTO role_feature_permissions (role, feature, can_view, can_create, can_edit, can_delete) VALUES
-- Physical Therapists get access to core clinical features
('PHYSICAL_THERAPIST', 'patient_records_emr', TRUE, TRUE, TRUE, FALSE),
('PHYSICAL_THERAPIST', 'exercise_prescription', TRUE, TRUE, TRUE, FALSE),
('PHYSICAL_THERAPIST', 'clinician_dashboard', TRUE, FALSE, FALSE, FALSE),
('PHYSICAL_THERAPIST', 'scheduling', TRUE, TRUE, TRUE, FALSE),
('PHYSICAL_THERAPIST', 'patient_calendar_dashboard', TRUE, FALSE, FALSE, FALSE),
('PHYSICAL_THERAPIST', 'rom_analysis', TRUE, TRUE, TRUE, FALSE),
('PHYSICAL_THERAPIST', 'soap_notes', TRUE, TRUE, TRUE, FALSE),
('PHYSICAL_THERAPIST', 'session_summaries', TRUE, TRUE, TRUE, FALSE),

-- Administrators get full access to all features
('ADMIN', 'patient_records_emr', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'exercise_prescription', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'clinician_dashboard', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'scheduling', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'patient_calendar_dashboard', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'billing', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'insurance_interfacing', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'rom_analysis', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'soap_notes', TRUE, TRUE, TRUE, TRUE),
('ADMIN', 'session_summaries', TRUE, TRUE, TRUE, TRUE),

-- Billing Coordinators get access to billing features
('BILLING_COORDINATOR', 'billing', TRUE, TRUE, TRUE, FALSE),
('BILLING_COORDINATOR', 'insurance_interfacing', TRUE, TRUE, TRUE, FALSE),
('BILLING_COORDINATOR', 'clinician_dashboard', TRUE, FALSE, FALSE, FALSE),

-- Reception Staff get access to scheduling and basic patient info
('RECEPTION_STAFF', 'scheduling', TRUE, TRUE, TRUE, FALSE),
('RECEPTION_STAFF', 'patient_calendar_dashboard', TRUE, FALSE, FALSE, FALSE),
('RECEPTION_STAFF', 'clinician_dashboard', TRUE, FALSE, FALSE, FALSE),

-- Clinical Directors get management features
('CLINICAL_DIRECTOR', 'patient_records_emr', TRUE, TRUE, TRUE, FALSE),
('CLINICAL_DIRECTOR', 'exercise_prescription', TRUE, TRUE, TRUE, FALSE),
('CLINICAL_DIRECTOR', 'clinician_dashboard', TRUE, TRUE, TRUE, FALSE),
('CLINICAL_DIRECTOR', 'scheduling', TRUE, TRUE, TRUE, FALSE),
('CLINICAL_DIRECTOR', 'patient_calendar_dashboard', TRUE, TRUE, TRUE, FALSE),
('CLINICAL_DIRECTOR', 'rom_analysis', TRUE, TRUE, TRUE, FALSE),
('CLINICAL_DIRECTOR', 'soap_notes', TRUE, TRUE, TRUE, FALSE),
('CLINICAL_DIRECTOR', 'session_summaries', TRUE, TRUE, TRUE, FALSE),

-- Additional roles with basic access
('PHYSICAL_THERAPIST_ASSISTANT', 'patient_records_emr', TRUE, FALSE, TRUE, FALSE),
('PHYSICAL_THERAPIST_ASSISTANT', 'exercise_prescription', TRUE, TRUE, TRUE, FALSE),
('PHYSICAL_THERAPIST_ASSISTANT', 'clinician_dashboard', TRUE, FALSE, FALSE, FALSE),
('PHYSICAL_THERAPIST_ASSISTANT', 'scheduling', TRUE, FALSE, FALSE, FALSE),

('OCCUPATIONAL_THERAPIST', 'patient_records_emr', TRUE, TRUE, TRUE, FALSE),
('OCCUPATIONAL_THERAPIST', 'exercise_prescription', TRUE, TRUE, TRUE, FALSE),
('OCCUPATIONAL_THERAPIST', 'clinician_dashboard', TRUE, FALSE, FALSE, FALSE),
('OCCUPATIONAL_THERAPIST', 'scheduling', TRUE, TRUE, TRUE, FALSE),

('PHYSICIAN', 'patient_records_emr', TRUE, TRUE, TRUE, FALSE),
('PHYSICIAN', 'clinician_dashboard', TRUE, FALSE, FALSE, FALSE),
('PHYSICIAN', 'scheduling', TRUE, FALSE, FALSE, FALSE),

('STUDENT_CLINICIAN', 'patient_records_emr', TRUE, FALSE, FALSE, FALSE),
('STUDENT_CLINICIAN', 'clinician_dashboard', TRUE, FALSE, FALSE, FALSE),

('PATIENT', 'patient_calendar_dashboard', TRUE, FALSE, FALSE, FALSE),

('PATIENT_GUARDIAN', 'patient_calendar_dashboard', TRUE, FALSE, FALSE, FALSE)
ON CONFLICT (role, feature) DO NOTHING;
