-- ============================================================================
-- Migration 011: Laboratory Results Enhancement
-- Date: 2025-11-09
-- Description: Extend observations table for USCDI v3 Laboratory data
--
-- USCDI v3 Data Class #10: Laboratory
-- Elements: Test Result, Test Date, Specimen Type, Laboratory Name, Result Value,
--           Result Unit, Reference Range, Result Interpretation
--
-- US Core Profile: US Core Laboratory Result Observation Profile
-- FHIR Resource: Observation (category: laboratory)
--
-- Note: observations table already exists (Migration 006)
-- This migration extends it with lab-specific fields
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: ADD CATEGORY FIELD TO OBSERVATIONS TABLE
-- ============================================================================
-- Category helps distinguish observation types (vital-signs, laboratory, etc.)
-- FHIR: Observation.category

ALTER TABLE observations
  ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'exam'; -- 'vital-signs', 'laboratory', 'imaging', 'social-history', 'survey', 'exam', 'therapy', 'activity'

CREATE INDEX IF NOT EXISTS idx_observations_category ON observations(category);

COMMENT ON COLUMN observations.category IS 'High-level observation category. FHIR: Observation.category. Values: vital-signs, laboratory, imaging, social-history (smoking/alcohol/substance), survey (SDOH/mental health), exam, therapy (ROM), activity (physical activity)';

-- ============================================================================
-- STEP 2: ADD LABORATORY-SPECIFIC FIELDS TO OBSERVATIONS TABLE
-- ============================================================================

ALTER TABLE observations
  -- Result date/time (may differ from performed_at if batch processing)
  ADD COLUMN IF NOT EXISTS result_date_time TIMESTAMPTZ,

  -- Critical/abnormal flag (for alerts)
  ADD COLUMN IF NOT EXISTS is_critical BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS abnormal_flag VARCHAR(20), -- 'L' (low), 'H' (high), 'LL' (critically low), 'HH' (critically high), 'A' (abnormal), 'N' (normal)

  -- Specimen information
  ADD COLUMN IF NOT EXISTS specimen_type VARCHAR(100), -- 'blood', 'urine', 'serum', 'plasma', 'saliva', etc.
  ADD COLUMN IF NOT EXISTS specimen_type_code VARCHAR(50), -- SNOMED CT specimen type code
  ADD COLUMN IF NOT EXISTS specimen_collection_date_time TIMESTAMPTZ, -- When specimen was collected
  ADD COLUMN IF NOT EXISTS specimen_received_date_time TIMESTAMPTZ, -- When lab received specimen

  -- Performing laboratory
  ADD COLUMN IF NOT EXISTS performing_lab_name VARCHAR(255), -- Laboratory name (e.g., "Quest Diagnostics")
  ADD COLUMN IF NOT EXISTS performing_lab_id VARCHAR(100), -- CLIA number or NPI
  ADD COLUMN IF NOT EXISTS performing_lab_address TEXT; -- Lab address (for reference)

CREATE INDEX IF NOT EXISTS idx_observations_result_date ON observations(result_date_time) WHERE result_date_time IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_observations_is_critical ON observations(is_critical) WHERE is_critical = true;
CREATE INDEX IF NOT EXISTS idx_observations_specimen_type ON observations(specimen_type) WHERE specimen_type IS NOT NULL;

COMMENT ON COLUMN observations.category IS 'High-level observation category. USCDI v3. FHIR: Observation.category';
COMMENT ON COLUMN observations.result_date_time IS 'When result was produced. USCDI v3 (Laboratory - Test Date). FHIR: Observation.effectiveDateTime';
COMMENT ON COLUMN observations.is_critical IS 'Whether result is critically abnormal. For clinical alerts.';
COMMENT ON COLUMN observations.abnormal_flag IS 'Abnormal result flag. FHIR: Observation.interpretation (ValueSet: Observation Interpretation Codes)';
COMMENT ON COLUMN observations.specimen_type IS 'Specimen type. USCDI v3 required (Laboratory - Specimen Type). FHIR: Observation.specimen (Specimen.type)';
COMMENT ON COLUMN observations.specimen_type_code IS 'SNOMED CT code for specimen type. FHIR: Specimen.type.coding.code';
COMMENT ON COLUMN observations.specimen_collection_date_time IS 'When specimen was collected. FHIR: Specimen.collection.collectedDateTime';
COMMENT ON COLUMN observations.specimen_received_date_time IS 'When lab received specimen. FHIR: Specimen.receivedTime';
COMMENT ON COLUMN observations.performing_lab_name IS 'Laboratory name. USCDI v3 required (Laboratory - Laboratory Name). FHIR: Observation.performer (Organization)';
COMMENT ON COLUMN observations.performing_lab_id IS 'Laboratory identifier (CLIA, NPI). FHIR: Organization.identifier';

-- ============================================================================
-- STEP 3: UPDATE OBSERVATION TYPE CHECK CONSTRAINT
-- ============================================================================
-- Add 'laboratory' to allowed observation types

ALTER TABLE observations DROP CONSTRAINT IF EXISTS check_observation_type;
ALTER TABLE observations ADD CONSTRAINT check_observation_type
  CHECK (observation_type IN (
    -- Existing types
    'rom-measurement',
    'vital-signs',
    'lab-result',
    'imaging-result',
    'functional-assessment',

    -- Health status assessment types (Migration 009)
    'smoking-status',
    'alcohol-use',
    'substance-use',
    'mental-cognitive-status',
    'physical-activity',
    'sdoh-assessment',

    -- New laboratory-specific types
    'laboratory',              -- Generic lab result
    'chemistry',               -- Chemistry panel (CMP, BMP, liver panel)
    'hematology',              -- CBC, coagulation studies
    'urinalysis',              -- Urine tests
    'microbiology',            -- Cultures, sensitivity
    'serology',                -- Antibody tests, immunology
    'toxicology'               -- Drug screens, therapeutic monitoring
  ));

-- ============================================================================
-- STEP 4: CREATE LAB REFERENCE RANGES TABLE
-- ============================================================================
-- Different reference ranges by age, sex, etc.
-- This allows for more sophisticated interpretation

CREATE TABLE IF NOT EXISTS lab_reference_ranges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Test identification
  loinc_code VARCHAR(20) NOT NULL, -- LOINC code for test
  test_name VARCHAR(255) NOT NULL, -- Human-readable test name

  -- Reference range
  low_value DECIMAL(10, 3),
  high_value DECIMAL(10, 3),
  unit VARCHAR(50) NOT NULL,

  -- Applicability (when this range applies)
  age_min INTEGER, -- Minimum age (years)
  age_max INTEGER, -- Maximum age (years)
  sex VARCHAR(20), -- 'male', 'female', 'all'

  -- Critical values (for alerts)
  critical_low DECIMAL(10, 3),
  critical_high DECIMAL(10, 3),

  -- Notes
  notes TEXT,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_lab_ref_range_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT check_lab_ref_sex CHECK (sex IN ('male', 'female', 'all', NULL))
);

CREATE INDEX idx_lab_ref_ranges_loinc ON lab_reference_ranges(loinc_code);
CREATE INDEX idx_lab_ref_ranges_organization ON lab_reference_ranges(organization_id);

COMMENT ON TABLE lab_reference_ranges IS 'Laboratory test reference ranges. Allows age/sex-specific normal ranges for accurate result interpretation. Used for clinical decision support and result flagging.';
COMMENT ON COLUMN lab_reference_ranges.loinc_code IS 'LOINC code for test. Example: 2339-0 (Glucose)';
COMMENT ON COLUMN lab_reference_ranges.critical_low IS 'Critically low value requiring immediate attention';
COMMENT ON COLUMN lab_reference_ranges.critical_high IS 'Critically high value requiring immediate attention';

-- ============================================================================
-- STEP 5: INSERT COMMON LAB REFERENCE RANGES
-- ============================================================================
-- Insert reference ranges for common tests ordered in physical therapy
-- (e.g., for post-surgical patients, workers comp cases, pre-exercise screening)

-- Note: These are example values. Actual reference ranges should be customized
-- per organization and validated by medical staff.

INSERT INTO lab_reference_ranges (
  organization_id,
  loinc_code,
  test_name,
  low_value,
  high_value,
  unit,
  sex,
  critical_low,
  critical_high
)
SELECT
  o.id,
  '2339-0',
  'Glucose',
  70,
  100,
  'mg/dL',
  'all',
  40,
  400
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM lab_reference_ranges
  WHERE loinc_code = '2339-0'
)
LIMIT 1; -- Only insert for first organization as example

-- Hemoglobin (for anemia screening)
INSERT INTO lab_reference_ranges (
  organization_id,
  loinc_code,
  test_name,
  low_value,
  high_value,
  unit,
  sex,
  critical_low,
  critical_high
)
SELECT
  o.id,
  '718-7',
  'Hemoglobin',
  13.5,
  17.5,
  'g/dL',
  'male',
  7.0,
  20.0
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM lab_reference_ranges
  WHERE loinc_code = '718-7' AND sex = 'male'
)
LIMIT 1;

INSERT INTO lab_reference_ranges (
  organization_id,
  loinc_code,
  test_name,
  low_value,
  high_value,
  unit,
  sex,
  critical_low,
  critical_high
)
SELECT
  o.id,
  '718-7',
  'Hemoglobin',
  12.0,
  15.5,
  'g/dL',
  'female',
  7.0,
  20.0
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM lab_reference_ranges
  WHERE loinc_code = '718-7' AND sex = 'female'
)
LIMIT 1;

-- INR (for patients on anticoagulants - important for fall risk assessment)
INSERT INTO lab_reference_ranges (
  organization_id,
  loinc_code,
  test_name,
  low_value,
  high_value,
  unit,
  sex,
  critical_high
)
SELECT
  o.id,
  '6301-6',
  'INR',
  0.8,
  1.2,
  'ratio',
  'all',
  5.0
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM lab_reference_ranges
  WHERE loinc_code = '6301-6'
)
LIMIT 1;

-- ============================================================================
-- STEP 6: UPDATE TABLE COMMENTS
-- ============================================================================

COMMENT ON TABLE observations IS 'Generic clinical observations. USCDI v3 Data Classes: #21 (Health Status Assessments), #10 (Laboratory), #11 (Vital Signs), #3 (Clinical Tests). US Core Observation Profile. Supports ROM measurements, vital signs, lab results (with specimen and performing lab info), health status assessments (smoking, alcohol, substance use, mental health, physical activity, SDOH).';

-- ============================================================================
-- STEP 7: VERIFICATION
-- ============================================================================

DO $$
DECLARE
  missing_columns TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Check that category column was added
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'observations' AND column_name = 'category') THEN
    missing_columns := array_append(missing_columns, 'observations.category');
  END IF;

  -- Check that specimen_type column was added
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'observations' AND column_name = 'specimen_type') THEN
    missing_columns := array_append(missing_columns, 'observations.specimen_type');
  END IF;

  -- Check that performing_lab_name column was added
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'observations' AND column_name = 'performing_lab_name') THEN
    missing_columns := array_append(missing_columns, 'observations.performing_lab_name');
  END IF;

  -- Check that lab_reference_ranges table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'lab_reference_ranges') THEN
    RAISE EXCEPTION 'Migration 011 failed: lab_reference_ranges table not created';
  END IF;

  IF array_length(missing_columns, 1) > 0 THEN
    RAISE EXCEPTION 'Migration 011 failed: Missing columns: %', array_to_string(missing_columns, ', ');
  END IF;

  RAISE NOTICE 'Migration 011 verification: Laboratory results enhancement complete';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 011
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Update ObservationTypes to include lab-specific fields
--    - specimen_type, performing_lab_name, is_critical, abnormal_flag
-- 2. Create LabReferenceRangeTypes and LabReferenceRangeRepository
-- 3. Update ObservationRepository:
--    - Add interpretResult() method to check against reference ranges
--    - Add flagCritical() method to set is_critical flag
-- 4. Update GraphQL schema:
--    - Add lab-specific fields to Observation type
--    - Add LabReferenceRange type
-- 5. Create Zod validation schemas for laboratory observations
-- 6. Update frontend:
--    - CreateLabResultModal for entering lab results
--    - LabResultsPage to view patient lab history
--    - LabResultsChart for trending over time
--    - Critical result alerts (red badge for abnormal values)
--    - Integration with lab result imports (HL7 ORU messages)
-- 7. Consider integration with external lab systems:
--    - Epic, Cerner, Quest, LabCorp interfaces
--    - HL7 v2 ORU (Observation Result) message parsing
--    - FHIR DiagnosticReport resources
