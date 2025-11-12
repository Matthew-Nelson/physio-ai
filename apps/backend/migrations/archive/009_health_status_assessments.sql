-- ============================================================================
-- Migration 009: Health Status Assessments Baseline
-- Date: 2025-11-09
-- Description: Add USCDI v3 Health Status Assessment data elements
--
-- USCDI v3 Data Class #21: Health Status Assessments
-- Elements: Disability Status, Pregnancy Status, Smoking Status, Alcohol Use,
--           Substance Use, Mental/Cognitive Status, Physical Activity, SDOH
--
-- US Core Profiles:
--   - US Core Simple Observation Profile (disability, pregnancy)
--   - US Core Smoking Status Observation Profile
--   - US Core Observation Screening Assessment Profile (SDOH)
--
-- Reference: apps/backend/migrations/006_fhir_baseline.sql (observations table)
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: ADD HEALTH STATUS FIELDS TO PATIENTS TABLE
-- ============================================================================
-- Some health status assessments are patient-level attributes

ALTER TABLE patients
  -- Disability Status (USCDI Required)
  ADD COLUMN IF NOT EXISTS disability_status VARCHAR(100), -- 'none', 'mild', 'moderate', 'severe', 'profound'
  ADD COLUMN IF NOT EXISTS disability_description TEXT, -- Free text description of disability

  -- Pregnancy Status (USCDI Required)
  ADD COLUMN IF NOT EXISTS is_pregnant BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS estimated_due_date DATE, -- EDD if pregnant
  ADD COLUMN IF NOT EXISTS pregnancy_status_last_updated DATE; -- When pregnancy status was last assessed

COMMENT ON COLUMN patients.disability_status IS 'Disability status. USCDI v3 required (Data Class #21). FHIR: Observation with code=disability-status';
COMMENT ON COLUMN patients.disability_description IS 'Description of disability. FHIR: Observation.valueString';
COMMENT ON COLUMN patients.is_pregnant IS 'Current pregnancy status. USCDI v3 required (Data Class #21). FHIR: Observation with code=82810-3 (Pregnancy status)';
COMMENT ON COLUMN patients.estimated_due_date IS 'Estimated due date if pregnant. FHIR: Observation.valueDateTime';
COMMENT ON COLUMN patients.pregnancy_status_last_updated IS 'When pregnancy status was last assessed. Important for clinical decision support.';

-- ============================================================================
-- STEP 2: EXTEND OBSERVATIONS TABLE WITH HEALTH STATUS OBSERVATION TYPES
-- ============================================================================
-- The observations table (created in Migration 006) is generic and can handle
-- multiple observation types. We'll use it for:
-- - Smoking Status
-- - Alcohol Use
-- - Substance Use
-- - Mental/Cognitive Status
-- - Physical Activity
-- - SDOH Assessments

-- Add category column first (high-level observation category)
ALTER TABLE observations
  ADD COLUMN IF NOT EXISTS category VARCHAR(50);

-- Add check constraint to allow new observation types
ALTER TABLE observations DROP CONSTRAINT IF EXISTS check_observation_category;
ALTER TABLE observations ADD CONSTRAINT check_observation_category
  CHECK (category IN (
    'vital-signs',
    'laboratory',
    'imaging',
    'social-history',     -- Smoking, alcohol, substance use
    'survey',             -- SDOH assessments, mental health screenings
    'exam',               -- Physical exam findings
    'therapy',            -- ROM measurements, functional assessments
    'activity'            -- Physical activity tracking
  ));

-- Add check constraint for observation_type to include health status types
-- Note: observation_type is more granular than category
ALTER TABLE observations DROP CONSTRAINT IF EXISTS check_observation_type;
ALTER TABLE observations ADD CONSTRAINT check_observation_type
  CHECK (observation_type IN (
    -- Existing types from Migration 006
    'rom-measurement',
    'vital-signs',
    'lab-result',
    'imaging-result',
    'functional-assessment',

    -- New health status assessment types (USCDI v3)
    'smoking-status',           -- LOINC: 72166-2
    'alcohol-use',              -- LOINC: 74013-4 (Alcoholic drinks per day)
    'substance-use',            -- LOINC: 74204-9 (Drug use [TAPS])
    'mental-cognitive-status',  -- Various LOINC codes (PHQ-9, GAD-7, MMSE, etc.)
    'physical-activity',        -- LOINC: 82290-8 (Frequency of physical activity)
    'sdoh-assessment'           -- LOINC: 96777-8 (SDOH screening)
  ));

COMMENT ON COLUMN observations.category IS 'High-level observation category. FHIR: Observation.category. Values: vital-signs, laboratory, imaging, social-history (smoking/alcohol/substance), survey (SDOH/mental health), exam, therapy (ROM), activity (physical activity)';
COMMENT ON COLUMN observations.observation_type IS 'Specific observation type. More granular than category. Maps to LOINC codes for interoperability.';

-- ============================================================================
-- STEP 3: CREATE SDOH SCREENING RESPONSES TABLE
-- ============================================================================
-- SDOH (Social Determinants of Health) assessments are standardized questionnaires
-- with multiple questions. We need a structured way to store question-answer pairs.
-- Examples: PRAPARE, AHC-HRSN, Hunger Vital Sign

CREATE TABLE IF NOT EXISTS sdoh_screening_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,
  observation_id UUID REFERENCES observations(id) ON DELETE CASCADE, -- Link to parent observation

  -- Screening instrument identification
  screening_tool VARCHAR(100) NOT NULL, -- 'PRAPARE', 'AHC-HRSN', 'Hunger-Vital-Sign', etc.
  screening_tool_code VARCHAR(50), -- LOINC code for screening tool

  -- Question and answer
  question_code VARCHAR(50) NOT NULL, -- LOINC code for specific question
  question_text TEXT NOT NULL,
  answer_code VARCHAR(50), -- Coded answer (SNOMED, LOINC, local codes)
  answer_value TEXT, -- Free text or numeric answer
  answer_type VARCHAR(50), -- 'coded', 'text', 'numeric', 'boolean'

  -- Metadata
  assessed_date DATE NOT NULL,
  assessed_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_sdoh_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_sdoh_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_sdoh_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_sdoh_observation FOREIGN KEY (observation_id) REFERENCES observations(id),
  CONSTRAINT check_sdoh_answer_type CHECK (answer_type IN ('coded', 'text', 'numeric', 'boolean'))
);

CREATE INDEX idx_sdoh_responses_patient ON sdoh_screening_responses(patient_id);
CREATE INDEX idx_sdoh_responses_encounter ON sdoh_screening_responses(encounter_id);
CREATE INDEX idx_sdoh_responses_observation ON sdoh_screening_responses(observation_id);
CREATE INDEX idx_sdoh_responses_screening_tool ON sdoh_screening_responses(screening_tool);
CREATE INDEX idx_sdoh_responses_assessed_date ON sdoh_screening_responses(assessed_date);

COMMENT ON TABLE sdoh_screening_responses IS 'Social Determinants of Health screening responses. USCDI v3 Data Class #21 (Health Status Assessments - SDOH). US Core Observation Screening Assessment Profile. Stores individual question-answer pairs from standardized SDOH screening tools (PRAPARE, AHC-HRSN, Hunger Vital Sign).';
COMMENT ON COLUMN sdoh_screening_responses.screening_tool IS 'Screening instrument name. Examples: PRAPARE, AHC-HRSN, Hunger-Vital-Sign, Housing-Instability';
COMMENT ON COLUMN sdoh_screening_responses.screening_tool_code IS 'LOINC code for screening tool. Example: 96777-8 (Accountable health communities (AHC) health-related social needs screening (HRSN) tool)';
COMMENT ON COLUMN sdoh_screening_responses.question_code IS 'LOINC code for specific question. Example: 71802-3 (Housing status)';
COMMENT ON COLUMN sdoh_screening_responses.answer_code IS 'Coded answer value. Example: LA30190-5 (I do not have housing)';

-- ============================================================================
-- STEP 4: CREATE INDEXES FOR HEALTH STATUS QUERIES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_patients_disability_status ON patients(disability_status) WHERE disability_status IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_patients_is_pregnant ON patients(is_pregnant) WHERE is_pregnant = true;
CREATE INDEX IF NOT EXISTS idx_patients_estimated_due_date ON patients(estimated_due_date) WHERE estimated_due_date IS NOT NULL;

-- Index for health status observations by type
CREATE INDEX IF NOT EXISTS idx_observations_health_status ON observations(patient_id, observation_type, observation_date)
  WHERE observation_type IN ('smoking-status', 'alcohol-use', 'substance-use', 'mental-cognitive-status', 'physical-activity', 'sdoh-assessment');

-- ============================================================================
-- STEP 5: CREATE REFERENCE DATA FOR COMMON OBSERVATION CODES
-- ============================================================================
-- Common LOINC codes for Health Status Assessments (for reference)

-- SMOKING STATUS (LOINC: 72166-2)
--   Answers: 'Current every day smoker', 'Current some day smoker', 'Former smoker', 'Never smoker', 'Unknown'

-- ALCOHOL USE (LOINC: 74013-4 - Alcoholic drinks per day)
--   Value: Numeric (drinks per day)

-- SUBSTANCE USE (LOINC: 74204-9 - Drug use [TAPS])
--   Screening tool with multiple questions

-- MENTAL/COGNITIVE STATUS:
--   PHQ-9 (Depression): LOINC 44249-1
--   GAD-7 (Anxiety): LOINC 69737-5
--   MMSE (Cognitive function): LOINC 72106-8

-- PHYSICAL ACTIVITY (LOINC: 82290-8 - Frequency of moderate to vigorous physical activity)
--   Value: Numeric (minutes per week) or coded frequency

-- SDOH ASSESSMENTS:
--   PRAPARE: LOINC 93025-5
--   AHC-HRSN: LOINC 96777-8
--   Hunger Vital Sign: LOINC 88122-7

-- No default reference data inserted; values will be managed by application

-- ============================================================================
-- STEP 6: UPDATE TABLE COMMENTS
-- ============================================================================

COMMENT ON TABLE patients IS 'Patient demographics and health status. USCDI v3 Data Class #17 (Patient Demographics) and Data Class #21 (Health Status Assessments - Disability, Pregnancy). US Core Patient Profile. Includes demographic elements, contact info, health status, and clinical metadata.';

COMMENT ON TABLE observations IS 'Generic clinical observations. USCDI v3 Data Classes: #21 (Health Status Assessments), #10 (Vital Signs), #11 (Laboratory Results), #3 (Clinical Tests). US Core Observation Profile. Supports ROM measurements, vital signs, lab results, health status assessments (smoking, alcohol, substance use, mental health, physical activity, SDOH).';

-- ============================================================================
-- STEP 7: VERIFICATION
-- ============================================================================

DO $$
DECLARE
  missing_columns TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Check that health status columns were added to patients
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'disability_status') THEN
    missing_columns := array_append(missing_columns, 'patients.disability_status');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'is_pregnant') THEN
    missing_columns := array_append(missing_columns, 'patients.is_pregnant');
  END IF;

  -- Check that sdoh_screening_responses table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sdoh_screening_responses') THEN
    RAISE EXCEPTION 'Migration 009 failed: sdoh_screening_responses table not created';
  END IF;

  IF array_length(missing_columns, 1) > 0 THEN
    RAISE EXCEPTION 'Migration 009 failed: Missing columns: %', array_to_string(missing_columns, ', ');
  END IF;

  RAISE NOTICE 'Migration 009 verification: Health Status Assessments baseline implemented successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 009
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Update PatientTypes to include health status fields (disability_status, is_pregnant, etc.)
-- 2. Update PatientRepository mapToEntity() to include new health status fields
-- 3. Create ObservationTypes for health status observations (smoking, alcohol, etc.)
-- 4. Create SdohScreeningTypes for SDOH questionnaire responses
-- 5. Create SdohScreeningRepository for managing SDOH data
-- 6. Update GraphQL schema:
--    - Add health status fields to Patient type
--    - Add SdohScreeningResponse type
--    - Add queries/mutations for health status observations
-- 7. Create Zod validation schemas for health status data
-- 8. Update frontend:
--    - Add health status fields to patient forms (EditPatientModal)
--    - Create SmokingStatusModal for recording smoking status
--    - Create SdohScreeningModal for PRAPARE/AHC-HRSN screenings
--    - Create PhysicalActivityModal for activity tracking
--    - Add health status summary to patient detail page
-- 9. Consider integration with CDS Hooks for clinical decision support based on health status
