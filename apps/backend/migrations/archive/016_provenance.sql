-- ============================================================================
-- Migration 016: Provenance (Data Lineage Tracking)
-- Date: 2025-11-09
-- Description: Add USCDI v3 Provenance data elements
--
-- USCDI v3 Data Class #14: Provenance
-- Elements: Author, Author Time Stamp, Author Organization
--
-- US Core Profile: US Core Provenance Profile
-- FHIR Resource: Provenance
--
-- Note: Basic provenance is already captured via created_by, created_at,
-- and organization_id on all tables. This migration adds formal FHIR
-- Provenance tracking for:
-- - External data (imported from other systems)
-- - Data transformations (calculations, derivations)
-- - Multi-agent activities (e.g., student + supervisor)
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: CREATE PROVENANCE TABLE
-- ============================================================================
-- Tracks the "who, what, when, where, why" of data creation and modification
-- FHIR Resource: Provenance

CREATE TABLE IF NOT EXISTS provenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- What resource does this provenance record describe?
  target_resource_type VARCHAR(50) NOT NULL, -- 'patient', 'observation', 'encounter', 'condition', etc.
  target_resource_id UUID NOT NULL, -- ID of the resource

  -- When did the activity occur? (USCDI Required)
  recorded_date_time TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When provenance was recorded
  occurred_period_start TIMESTAMPTZ, -- When activity started
  occurred_period_end TIMESTAMPTZ, -- When activity ended

  -- What activity occurred?
  activity_code VARCHAR(50), -- 'CREATE', 'UPDATE', 'DELETE', 'TRANSFORM', 'DERIVE', 'IMPORT', 'EXPORT'
  activity_display VARCHAR(255),

  -- Who was involved? (USCDI Required - Author)
  -- An agent is any person, organization, or software that participated
  agents JSONB NOT NULL, -- Array of agents with roles
  -- Example: [
  --   {"type": "author", "who_id": "user-uuid", "who_name": "Dr. Smith", "role": "primary-author"},
  --   {"type": "transmitter", "who_id": null, "who_name": "WebPT Export", "role": "source-system"}
  -- ]

  -- Author organization (USCDI Required)
  author_organization_id UUID REFERENCES organizations(id),
  author_organization_name VARCHAR(255), -- External organization if not in our system

  -- What entity was responsible? (device, system, organization)
  on_behalf_of_organization_id UUID REFERENCES organizations(id),
  on_behalf_of_organization_name VARCHAR(255),

  -- Why did the activity occur?
  reason_code VARCHAR(50), -- 'TREAT' (treatment), 'HPAYMT' (payment), 'HOPERAT' (operations), 'PUBHLTH' (public health)
  reason_display VARCHAR(255),

  -- Where did the data come from?
  source_system VARCHAR(255), -- e.g., 'WebPT', 'Epic', 'Clinicient', 'Manual Entry'
  source_reference TEXT, -- URL or reference to source (e.g., FHIR server URL)

  -- Data transformation details (if applicable)
  transformation_type VARCHAR(100), -- 'calculation', 'aggregation', 'import', 'manual-entry'
  transformation_description TEXT, -- Description of transformation

  -- Digital signature (for legal/audit purposes)
  signature JSONB, -- Digital signature if electronically signed
  -- Example: {"type": "author", "when": "2025-11-09T...", "who": "user-uuid", "signature": "base64..."}

  -- Policy/Consent reference
  policy_references TEXT[], -- Array of policy URLs or consent IDs

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_provenance_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_provenance_author_org FOREIGN KEY (author_organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_provenance_on_behalf_of FOREIGN KEY (on_behalf_of_organization_id) REFERENCES organizations(id),
  CONSTRAINT check_provenance_target_type CHECK (target_resource_type IN (
    'patient', 'encounter', 'observation', 'condition', 'allergy-intolerance',
    'medication', 'immunization', 'diagnostic-report', 'clinical-document',
    'service-request', 'care-plan', 'goal', 'coverage', 'functional-assessment'
  ))
);

CREATE INDEX idx_provenance_organization ON provenance(organization_id);
CREATE INDEX idx_provenance_target ON provenance(target_resource_type, target_resource_id);
CREATE INDEX idx_provenance_recorded_date ON provenance(recorded_date_time);
CREATE INDEX idx_provenance_activity ON provenance(activity_code);
CREATE INDEX idx_provenance_source_system ON provenance(source_system);
CREATE INDEX idx_provenance_author_org ON provenance(author_organization_id);

COMMENT ON TABLE provenance IS 'Data provenance and lineage tracking. USCDI v3 Data Class #14 (Provenance). US Core Provenance Profile. Tracks who created/modified data, when, why, and from what source. Critical for imported data, calculated values, and audit compliance.';
COMMENT ON COLUMN provenance.target_resource_type IS 'Type of resource this provenance describes. FHIR: Provenance.target (reference)';
COMMENT ON COLUMN provenance.target_resource_id IS 'ID of resource this provenance describes. FHIR: Provenance.target (reference)';
COMMENT ON COLUMN provenance.recorded_date_time IS 'When provenance was recorded. USCDI v3 required. FHIR: Provenance.recorded';
COMMENT ON COLUMN provenance.agents IS 'Who was involved in the activity. USCDI v3 required (Author). FHIR: Provenance.agent. JSON array with type, who, role.';
COMMENT ON COLUMN provenance.author_organization_id IS 'Author organization. USCDI v3 required. FHIR: Provenance.agent.onBehalfOf (Organization)';
COMMENT ON COLUMN provenance.source_system IS 'Source system where data originated (e.g., WebPT, Epic). Important for data migration audit.';
COMMENT ON COLUMN provenance.transformation_type IS 'Type of data transformation if applicable (calculation, import, etc.)';
COMMENT ON COLUMN provenance.signature IS 'Digital signature for legally signed documents. FHIR: Provenance.signature';

-- ============================================================================
-- STEP 2: CREATE HELPER FUNCTION TO LOG PROVENANCE
-- ============================================================================
-- Convenience function for application code to log provenance

CREATE OR REPLACE FUNCTION log_provenance(
  p_organization_id UUID,
  p_target_resource_type VARCHAR,
  p_target_resource_id UUID,
  p_activity_code VARCHAR,
  p_agent_user_id UUID,
  p_agent_name VARCHAR DEFAULT NULL,
  p_source_system VARCHAR DEFAULT 'Physio AI',
  p_transformation_type VARCHAR DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  v_provenance_id UUID;
  v_agent_name VARCHAR;
BEGIN
  -- Get agent name from users table if not provided
  IF p_agent_name IS NULL AND p_agent_user_id IS NOT NULL THEN
    SELECT first_name || ' ' || last_name INTO v_agent_name
    FROM users
    WHERE id = p_agent_user_id;
  ELSE
    v_agent_name := p_agent_name;
  END IF;

  -- Insert provenance record
  INSERT INTO provenance (
    organization_id,
    target_resource_type,
    target_resource_id,
    activity_code,
    activity_display,
    agents,
    author_organization_id,
    source_system,
    transformation_type
  )
  VALUES (
    p_organization_id,
    p_target_resource_type,
    p_target_resource_id,
    p_activity_code,
    CASE p_activity_code
      WHEN 'CREATE' THEN 'Created'
      WHEN 'UPDATE' THEN 'Updated'
      WHEN 'DELETE' THEN 'Deleted'
      WHEN 'IMPORT' THEN 'Imported from external system'
      WHEN 'TRANSFORM' THEN 'Data transformation applied'
      WHEN 'DERIVE' THEN 'Derived/calculated value'
      ELSE 'Activity'
    END,
    jsonb_build_array(
      jsonb_build_object(
        'type', 'author',
        'who_id', p_agent_user_id,
        'who_name', v_agent_name,
        'role', 'primary-author'
      )
    ),
    p_organization_id,
    p_source_system,
    p_transformation_type
  )
  RETURNING id INTO v_provenance_id;

  RETURN v_provenance_id;
END;
$$;

COMMENT ON FUNCTION log_provenance IS 'Helper function to log provenance for data creation/modification. Automatically captures author, timestamp, and organization. Used by application code for audit compliance.';

-- ============================================================================
-- STEP 3: CREATE VIEW FOR RECENT PROVENANCE ACTIVITY
-- ============================================================================

CREATE OR REPLACE VIEW recent_provenance_activity AS
SELECT
  p.id,
  p.organization_id,
  p.target_resource_type,
  p.target_resource_id,
  p.recorded_date_time,
  p.activity_code,
  p.activity_display,
  p.agents->0->>'who_name' AS primary_author_name,
  p.author_organization_id,
  o.name AS author_organization_name,
  p.source_system,
  p.transformation_type
FROM provenance p
LEFT JOIN organizations o ON p.author_organization_id = o.id
ORDER BY p.recorded_date_time DESC;

COMMENT ON VIEW recent_provenance_activity IS 'Recent provenance activity for audit dashboards. Shows who did what, when, and from which system.';

-- ============================================================================
-- STEP 4: COMMON USE CASES (DOCUMENTATION)
-- ============================================================================

-- Use Case 1: Track data imported from WebPT
-- SELECT log_provenance(
--   p_organization_id := 'org-uuid',
--   p_target_resource_type := 'patient',
--   p_target_resource_id := 'patient-uuid',
--   p_activity_code := 'IMPORT',
--   p_agent_user_id := NULL,
--   p_agent_name := 'WebPT Migration Script',
--   p_source_system := 'WebPT',
--   p_transformation_type := 'import'
-- );

-- Use Case 2: Track calculated BMI value
-- SELECT log_provenance(
--   p_organization_id := 'org-uuid',
--   p_target_resource_type := 'observation',
--   p_target_resource_id := 'bmi-observation-uuid',
--   p_activity_code := 'DERIVE',
--   p_agent_user_id := 'user-uuid',
--   p_source_system := 'Physio AI',
--   p_transformation_type := 'calculation'
-- );

-- Use Case 3: Track manual data entry
-- SELECT log_provenance(
--   p_organization_id := 'org-uuid',
--   p_target_resource_type := 'observation',
--   p_target_resource_id := 'rom-observation-uuid',
--   p_activity_code := 'CREATE',
--   p_agent_user_id := 'clinician-uuid',
--   p_source_system := 'Physio AI',
--   p_transformation_type := 'manual-entry'
-- );

-- ============================================================================
-- STEP 5: VERIFICATION
-- ============================================================================

DO $$
BEGIN
  -- Check that provenance table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'provenance') THEN
    RAISE EXCEPTION 'Migration 016 failed: provenance table not created';
  END IF;

  -- Check that log_provenance function was created
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'log_provenance') THEN
    RAISE EXCEPTION 'Migration 016 failed: log_provenance function not created';
  END IF;

  -- Check that recent_provenance_activity view was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'recent_provenance_activity') THEN
    RAISE EXCEPTION 'Migration 016 failed: recent_provenance_activity view not created';
  END IF;

  RAISE NOTICE 'Migration 016 verification: Provenance tracking structures created successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 016
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Update repositories to call log_provenance() for:
--    - Data imports (clinic onboarding)
--    - Calculated values (BMI, derived observations)
--    - External data sources (HL7 messages, FHIR bundles)
-- 2. Create ProvenanceTypes and ProvenanceRepository
-- 3. Update GraphQL schema:
--    - Add Provenance type
--    - Add query: provenance(resourceType, resourceId)
-- 4. Create Zod validation schemas for provenance logging
-- 5. Update frontend:
--    - Data lineage viewer (show provenance chain)
--    - Import audit dashboard (show all imported data)
--    - Data source indicators (badge showing "Imported from WebPT")
-- 6. Compliance features:
--    - Provenance required for all imported data
--    - Audit reports showing data sources
--    - Data transformation tracking for validation
