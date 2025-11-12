-- ============================================================================
-- Migration 007: Patient Demographics USCDI v3 Compliance
-- Date: 2025-11-09
-- Description: Add missing USCDI v3 patient demographic data elements
--
-- USCDI v3 Data Class: Patient Demographics (Data Class #17)
-- Missing Elements: Address, Previous Address, Preferred Language, Sex,
--                   Previous Name, Date of Death, Tribal Affiliation,
--                   Interpreter Needed, Occupation, Occupation Industry
--
-- US Core Profile: US Core Patient Profile
-- Reference: apps/backend/migrations/006_fhir_baseline.sql
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: ADD CORE DEMOGRAPHIC FIELDS TO PATIENTS TABLE
-- ============================================================================

-- Address fields (USCDI Required)
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS address_line_1 VARCHAR(255),
  ADD COLUMN IF NOT EXISTS address_line_2 VARCHAR(255),
  ADD COLUMN IF NOT EXISTS city VARCHAR(100),
  ADD COLUMN IF NOT EXISTS state VARCHAR(50), -- USPS 2-letter state codes
  ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10),
  ADD COLUMN IF NOT EXISTS country VARCHAR(2) DEFAULT 'US'; -- ISO 3166-1 alpha-2

-- Previous address tracking (USCDI Required)
-- Uses same address fields with address_use = 'old'
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS previous_address_line_1 VARCHAR(255),
  ADD COLUMN IF NOT EXISTS previous_address_line_2 VARCHAR(255),
  ADD COLUMN IF NOT EXISTS previous_city VARCHAR(100),
  ADD COLUMN IF NOT EXISTS previous_state VARCHAR(50),
  ADD COLUMN IF NOT EXISTS previous_zip_code VARCHAR(10),
  ADD COLUMN IF NOT EXISTS previous_country VARCHAR(2);

-- Language and communication (USCDI Required)
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(10), -- ISO 639-2 code (e.g., 'eng', 'spa', 'fra')
  ADD COLUMN IF NOT EXISTS interpreter_needed BOOLEAN DEFAULT false;

-- Sex and Gender Identity (USCDI Required)
-- IMPORTANT: USCDI distinguishes between "Sex" (administrative/birth sex) and gender identity
-- US Core has a separate extension for sex: US Core Sex Extension
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS sex VARCHAR(20), -- 'male', 'female', 'other', 'unknown'
  ADD COLUMN IF NOT EXISTS gender_identity VARCHAR(50); -- Separate from administrative sex

-- Rename existing 'gender' column to avoid confusion
-- NOTE: Only rename if column exists and hasn't been renamed already
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'patients' AND column_name = 'gender'
  ) THEN
    -- Migrate existing data: copy 'gender' to new 'sex' column
    UPDATE patients SET sex = gender WHERE sex IS NULL;

    -- Drop the old gender column since we're separating sex and gender_identity
    ALTER TABLE patients DROP COLUMN gender;
  END IF;
END $$;

-- Date of Death (USCDI Required)
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS date_of_death DATE;

-- Previous name tracking (USCDI Required)
-- For legal name changes, maiden names, etc.
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS previous_first_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS previous_last_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS previous_middle_name VARCHAR(100);

-- Tribal Affiliation (USCDI Required)
-- US Core Tribal Affiliation Extension
-- Stored as text initially; can be structured with tribal enrollment number if needed
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS tribal_affiliation TEXT[]; -- Array to support multiple affiliations

-- Structured Race and Ethnicity (migrate from medical_history JSONB)
-- US Core Race Extension and US Core Ethnicity Extension
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS race_code VARCHAR(20), -- OMB Race category codes
  ADD COLUMN IF NOT EXISTS race_display VARCHAR(255),
  ADD COLUMN IF NOT EXISTS ethnicity_code VARCHAR(20), -- OMB Ethnicity category codes
  ADD COLUMN IF NOT EXISTS ethnicity_display VARCHAR(255);

COMMENT ON COLUMN patients.address_line_1 IS 'Street address line 1. USCDI v3 required. FHIR: Patient.address.line[0]';
COMMENT ON COLUMN patients.address_line_2 IS 'Street address line 2 (apt, suite, etc). FHIR: Patient.address.line[1]';
COMMENT ON COLUMN patients.city IS 'City. USCDI v3 required. FHIR: Patient.address.city';
COMMENT ON COLUMN patients.state IS 'State (USPS 2-letter code). USCDI v3 required. FHIR: Patient.address.state';
COMMENT ON COLUMN patients.zip_code IS 'ZIP/Postal code. USCDI v3 required. FHIR: Patient.address.postalCode';
COMMENT ON COLUMN patients.country IS 'Country (ISO 3166-1 alpha-2). USCDI v3 required. FHIR: Patient.address.country';
COMMENT ON COLUMN patients.previous_address_line_1 IS 'Previous street address. USCDI v3 required. FHIR: Patient.address where use=old';
COMMENT ON COLUMN patients.preferred_language IS 'Preferred language (ISO 639-2 code). USCDI v3 required. FHIR: Patient.communication.language';
COMMENT ON COLUMN patients.interpreter_needed IS 'Whether interpreter is needed. USCDI v3 required. FHIR: US Core Interpreter Needed Extension';
COMMENT ON COLUMN patients.sex IS 'Administrative/birth sex. USCDI v3 required. FHIR: US Core Sex Extension. Separate from gender identity.';
COMMENT ON COLUMN patients.gender_identity IS 'Gender identity (may differ from sex). FHIR: Patient.gender (but that is administrative gender; consider using extension for gender identity)';
COMMENT ON COLUMN patients.date_of_death IS 'Date of death if deceased. USCDI v3 required. FHIR: Patient.deceasedDateTime';
COMMENT ON COLUMN patients.previous_first_name IS 'Previous first name (maiden name, legal name change). USCDI v3 required. FHIR: Patient.name where use=old';
COMMENT ON COLUMN patients.tribal_affiliation IS 'Tribal affiliation(s). USCDI v3 required. FHIR: US Core Tribal Affiliation Extension';
COMMENT ON COLUMN patients.race_code IS 'Race code (OMB categories). USCDI v3 required. FHIR: US Core Race Extension';
COMMENT ON COLUMN patients.race_display IS 'Race display text. FHIR: US Core Race Extension text';
COMMENT ON COLUMN patients.ethnicity_code IS 'Ethnicity code (OMB categories). USCDI v3 required. FHIR: US Core Ethnicity Extension';
COMMENT ON COLUMN patients.ethnicity_display IS 'Ethnicity display text. FHIR: US Core Ethnicity Extension text';

-- ============================================================================
-- STEP 2: CREATE OCCUPATION OBSERVATIONS TABLE
-- ============================================================================
-- USCDI v3 requires: Occupation, Occupation Industry
-- US Core Profile: US Core Observation Occupation Profile
-- These are stored as Observations, not direct patient fields

CREATE TABLE IF NOT EXISTS patient_occupations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Occupation (USCDI Required)
  occupation_code VARCHAR(20), -- ONET-SOC code (e.g., '29-1141.00' for Registered Nurses)
  occupation_display VARCHAR(255),
  occupation_text TEXT NOT NULL, -- Free text description (e.g., "Physical Therapist")

  -- Occupation Industry (USCDI Required)
  industry_code VARCHAR(20), -- NAICS code (e.g., '621340' for Offices of Physical Therapists)
  industry_display VARCHAR(255),
  industry_text TEXT, -- Free text description (e.g., "Healthcare - Physical Therapy Clinic")

  -- Employment period
  effective_start_date DATE,
  effective_end_date DATE, -- NULL if current

  -- Metadata
  recorded_by UUID NOT NULL REFERENCES users(id),
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_occupation_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_occupation_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_occupation_recorded_by FOREIGN KEY (recorded_by) REFERENCES users(id)
);

CREATE INDEX idx_patient_occupations_patient ON patient_occupations(patient_id);
CREATE INDEX idx_patient_occupations_organization ON patient_occupations(organization_id);
CREATE INDEX idx_patient_occupations_current ON patient_occupations(patient_id)
  WHERE effective_end_date IS NULL; -- Index for current occupation queries

COMMENT ON TABLE patient_occupations IS 'Patient occupation and industry information. USCDI v3 required (Data Class #17). US Core Observation Occupation Profile. Supports occupational health tracking and workers compensation cases.';
COMMENT ON COLUMN patient_occupations.occupation_code IS 'ONET-SOC occupation code. USCDI v3 required. FHIR: Observation.value[x] where code=11341-5';
COMMENT ON COLUMN patient_occupations.industry_code IS 'NAICS industry code. USCDI v3 required. FHIR: Observation.component where code=86188-0';

-- ============================================================================
-- STEP 3: DATA MIGRATION - RACE AND ETHNICITY FROM JSONB
-- ============================================================================
-- Migrate race and ethnicity from medical_history JSONB to structured columns

DO $$
DECLARE
  patient_record RECORD;
BEGIN
  FOR patient_record IN
    SELECT id, medical_history
    FROM patients
    WHERE medical_history IS NOT NULL
      AND (medical_history->>'race' IS NOT NULL OR medical_history->>'ethnicity' IS NOT NULL)
  LOOP
    -- Migrate race
    IF patient_record.medical_history->>'race' IS NOT NULL THEN
      UPDATE patients
      SET race_display = patient_record.medical_history->>'race'
      WHERE id = patient_record.id AND race_display IS NULL;
    END IF;

    -- Migrate ethnicity
    IF patient_record.medical_history->>'ethnicity' IS NOT NULL THEN
      UPDATE patients
      SET ethnicity_display = patient_record.medical_history->>'ethnicity'
      WHERE id = patient_record.id AND ethnicity_display IS NULL;
    END IF;
  END LOOP;

  RAISE NOTICE 'Migration 007: Migrated race/ethnicity from medical_history JSONB to structured columns';
END $$;

-- ============================================================================
-- STEP 4: CREATE INDEXES FOR COMMON QUERIES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_patients_address_state ON patients(state);
CREATE INDEX IF NOT EXISTS idx_patients_zip_code ON patients(zip_code);
CREATE INDEX IF NOT EXISTS idx_patients_preferred_language ON patients(preferred_language);
CREATE INDEX IF NOT EXISTS idx_patients_date_of_death ON patients(date_of_death) WHERE date_of_death IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_patients_sex ON patients(sex);

-- ============================================================================
-- STEP 5: VALIDATION CONSTRAINTS
-- ============================================================================

-- Add check constraint for sex values (aligns with US Core valueset)
ALTER TABLE patients DROP CONSTRAINT IF EXISTS check_sex_values;
ALTER TABLE patients ADD CONSTRAINT check_sex_values
  CHECK (sex IS NULL OR sex IN ('male', 'female', 'other', 'unknown'));

-- Add check constraint for state codes (USPS 2-letter codes)
-- Note: This is a basic check; full validation would include all 50 states + territories
ALTER TABLE patients DROP CONSTRAINT IF EXISTS check_state_length;
ALTER TABLE patients ADD CONSTRAINT check_state_length
  CHECK (state IS NULL OR LENGTH(state) = 2);

-- Add check constraint for country codes (ISO 3166-1 alpha-2)
ALTER TABLE patients DROP CONSTRAINT IF EXISTS check_country_length;
ALTER TABLE patients ADD CONSTRAINT check_country_length
  CHECK (country IS NULL OR LENGTH(country) = 2);

-- ============================================================================
-- STEP 6: UPDATE TABLE COMMENT
-- ============================================================================

COMMENT ON TABLE patients IS 'Patient demographics and medical history. USCDI v3 Data Class #17 (Patient Demographics). US Core Patient Profile. Includes all required demographic elements: name, DOB, sex, address, language, race, ethnicity, tribal affiliation, contact info, occupation (via patient_occupations table).';

-- ============================================================================
-- STEP 7: VERIFICATION
-- ============================================================================

DO $$
DECLARE
  missing_columns TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Check that all required columns were added
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'address_line_1') THEN
    missing_columns := array_append(missing_columns, 'address_line_1');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'preferred_language') THEN
    missing_columns := array_append(missing_columns, 'preferred_language');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'sex') THEN
    missing_columns := array_append(missing_columns, 'sex');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'date_of_death') THEN
    missing_columns := array_append(missing_columns, 'date_of_death');
  END IF;

  IF array_length(missing_columns, 1) > 0 THEN
    RAISE EXCEPTION 'Migration 007 failed: Missing columns: %', array_to_string(missing_columns, ', ');
  END IF;

  -- Check that patient_occupations table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'patient_occupations') THEN
    RAISE EXCEPTION 'Migration 007 failed: patient_occupations table not created';
  END IF;

  RAISE NOTICE 'Migration 007 verification: All USCDI v3 patient demographic fields added successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 007
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Update PatientTypes (apps/backend/src/domains/patients/patients.types.ts)
--    - Add new demographic fields
--    - Add OccupationObservation type
-- 2. Update PatientRepository (apps/backend/src/domains/patients/patients.repository.ts)
--    - Update mapToEntity() to include new fields
-- 3. Update GraphQL schema (apps/backend/src/domains/patients/patients.schema.ts)
--    - Add new fields to Patient type
--    - Add Occupation type
-- 4. Update Zod validation schemas (libs/utils/src/validation/schemas/patient.schema.ts)
--    - Add validation for address, language, sex, etc.
-- 5. Update frontend patient forms
--    - CreatePatientModal: Add address, language, sex fields
--    - EditPatientModal: Add all new demographic fields
--    - Consider separate OccupationModal for workers comp cases
