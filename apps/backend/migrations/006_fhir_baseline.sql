-- ============================================================================
-- Migration 006: FHIR-Aligned Baseline Schema
-- Date: 2025-11-09
-- Description: Refactor to FHIR-aligned structure + add 9 baseline resources
--
-- BREAKING CHANGE: This is a clean slate for MVP (no production data)
--
-- Changes:
-- 1. Refactor ROM: rom_sessions → observations (generic, FHIR-aligned)
-- 2. Refactor ROM: rom_keyframes → media_attachments (generic)
-- 3. Add 9 baseline FHIR resources:
--    - encounters (clinical visits)
--    - conditions (diagnosis/problem list with ICD-10)
--    - allergy_intolerances (structured allergies)
--    - medications (structured medication list)
--    - goals (treatment goals)
--    - coverage (insurance information)
--    - care_plans (formal care plans)
--    - care_teams (multi-disciplinary teams)
--    - functional_assessments (ODI, LEFS, QuickDASH)
-- 4. Simplify cases table (remove unstructured fields)
-- 5. Link appointments to encounters
--
-- Rollback: See migration 006_rollback.sql (backup tables included)
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: BACKUP EXISTING TABLES (for rollback capability)
-- ============================================================================

-- Backup ROM tables before dropping
CREATE TABLE IF NOT EXISTS rom_sessions_backup_20251109 AS
SELECT * FROM rom_sessions;

CREATE TABLE IF NOT EXISTS rom_keyframes_backup_20251109 AS
SELECT * FROM rom_keyframes;

-- Add comments for rollback documentation
COMMENT ON TABLE rom_sessions_backup_20251109 IS 'Backup before migration 006. Created: 2025-11-09. Contains all ROM session data before FHIR refactor.';
COMMENT ON TABLE rom_keyframes_backup_20251109 IS 'Backup before migration 006. Created: 2025-11-09. Contains all ROM keyframe data before FHIR refactor.';

-- ============================================================================
-- STEP 2: DROP TABLES THAT NEED REFACTORING
-- ============================================================================

-- Drop ROM tables (will be replaced with observations + media_attachments)
DROP TABLE IF EXISTS rom_keyframes CASCADE;
DROP TABLE IF EXISTS rom_sessions CASCADE;

-- ============================================================================
-- STEP 3: CREATE CORE FHIR BASELINE RESOURCES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Encounters (Clinical Visits)
-- FHIR Resource: Encounter
-- Purpose: Document actual clinical visits (vs appointments which are planned)
-- Links: Patient, Appointment (planned encounter), SOAP notes
-- ----------------------------------------------------------------------------

CREATE TABLE encounters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Encounter classification
  encounter_class VARCHAR(50) NOT NULL, -- 'outpatient', 'telehealth', 'home-health'
  encounter_type VARCHAR(100), -- 'initial-evaluation', 'follow-up', 'discharge', 'missed-appointment'
  status VARCHAR(50) NOT NULL DEFAULT 'planned', -- 'planned', 'arrived', 'in-progress', 'finished', 'cancelled'

  -- Timing
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ,

  -- SOAP Note (clinical documentation)
  -- NOTE: Nullable for draft state; all 4 sections required when signing (validated in SignSOAPNoteSchema)
  subjective TEXT,  -- Required when signing
  objective TEXT,   -- Required when signing
  assessment TEXT,  -- Required when signing
  plan TEXT,        -- Required when signing

  -- Linkages
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL, -- Episode of care

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_encounter_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_encounter_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_encounter_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id),
  CONSTRAINT fk_encounter_case FOREIGN KEY (case_id) REFERENCES cases(id),
  CONSTRAINT fk_encounter_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_encounters_patient ON encounters(patient_id);
CREATE INDEX idx_encounters_organization ON encounters(organization_id);
CREATE INDEX idx_encounters_appointment ON encounters(appointment_id);
CREATE INDEX idx_encounters_case ON encounters(case_id);
CREATE INDEX idx_encounters_status ON encounters(status);
CREATE INDEX idx_encounters_period_start ON encounters(period_start);
CREATE INDEX idx_encounters_created_by ON encounters(created_by);

COMMENT ON TABLE encounters IS 'Clinical visits and encounters. FHIR Encounter resource. Linked to appointments (planned), contains SOAP notes, and serves as container for observations, procedures, and clinical documentation.';

-- ----------------------------------------------------------------------------
-- Conditions (Diagnosis / Problem List)
-- FHIR Resource: Condition
-- Purpose: Structured diagnosis tracking with ICD-10 codes
-- Links: Patient, Encounter, Case
-- ----------------------------------------------------------------------------

CREATE TABLE conditions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL, -- Encounter where diagnosed

  -- Clinical status
  clinical_status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'resolved', 'inactive', 'remission'
  verification_status VARCHAR(50) NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'provisional', 'differential', 'refuted'
  category VARCHAR(50) DEFAULT 'problem-list-item', -- 'problem-list-item', 'encounter-diagnosis'

  -- Coding (ICD-10)
  icd10_code VARCHAR(20), -- e.g., 'M25.561' - Pain in right knee
  icd10_display VARCHAR(500),
  snomed_code VARCHAR(50), -- Optional SNOMED CT code for interoperability
  snomed_display VARCHAR(500),
  text_description TEXT NOT NULL, -- Human-readable description

  -- Clinical details
  severity VARCHAR(50), -- 'mild', 'moderate', 'severe'
  body_site VARCHAR(255), -- e.g., 'Right knee', 'Lumbar spine'
  laterality VARCHAR(20), -- 'left', 'right', 'bilateral'
  onset_date DATE,
  abatement_date DATE, -- When condition resolved

  -- Metadata
  recorded_by UUID NOT NULL REFERENCES users(id),
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_condition_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_condition_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_condition_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_condition_recorded_by FOREIGN KEY (recorded_by) REFERENCES users(id)
);

CREATE INDEX idx_conditions_patient ON conditions(patient_id);
CREATE INDEX idx_conditions_organization ON conditions(organization_id);
CREATE INDEX idx_conditions_encounter ON conditions(encounter_id);
CREATE INDEX idx_conditions_clinical_status ON conditions(clinical_status);
CREATE INDEX idx_conditions_icd10_code ON conditions(icd10_code);
CREATE INDEX idx_conditions_recorded_by ON conditions(recorded_by);

COMMENT ON TABLE conditions IS 'Diagnoses and problem list with ICD-10 codes. FHIR Condition resource. USCDI v3 required. Replaces unstructured diagnosis field in cases table.';

-- ----------------------------------------------------------------------------
-- Allergy Intolerances
-- FHIR Resource: AllergyIntolerance
-- Purpose: Patient safety - track allergies and adverse reactions
-- Links: Patient
-- ----------------------------------------------------------------------------

CREATE TABLE allergy_intolerances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Clinical status
  clinical_status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'inactive', 'resolved'
  verification_status VARCHAR(50) NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'unconfirmed', 'refuted'

  -- Allergy details
  type VARCHAR(50), -- 'allergy', 'intolerance'
  category VARCHAR(50), -- 'food', 'medication', 'environment', 'biologic'
  criticality VARCHAR(50) DEFAULT 'low', -- 'low', 'high', 'unable-to-assess'

  -- Substance coding
  rxnorm_code VARCHAR(50), -- For medications (RxNorm code)
  rxnorm_display VARCHAR(500),
  snomed_code VARCHAR(50), -- For other substances (SNOMED CT)
  snomed_display VARCHAR(500),
  text_description TEXT NOT NULL,

  -- Reaction details
  reaction_manifestation TEXT[], -- Array of manifestations (e.g., ['rash', 'hives', 'anaphylaxis'])
  reaction_severity VARCHAR(50), -- 'mild', 'moderate', 'severe'
  reaction_description TEXT,

  -- Dates
  onset_date DATE,
  last_occurrence DATE,

  -- Metadata
  recorded_by UUID NOT NULL REFERENCES users(id),
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_allergy_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_allergy_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_allergy_recorded_by FOREIGN KEY (recorded_by) REFERENCES users(id)
);

CREATE INDEX idx_allergies_patient ON allergy_intolerances(patient_id);
CREATE INDEX idx_allergies_organization ON allergy_intolerances(organization_id);
CREATE INDEX idx_allergies_clinical_status ON allergy_intolerances(clinical_status);
CREATE INDEX idx_allergies_criticality ON allergy_intolerances(criticality);
CREATE INDEX idx_allergies_recorded_by ON allergy_intolerances(recorded_by);

COMMENT ON TABLE allergy_intolerances IS 'Patient allergies and intolerances. FHIR AllergyIntolerance resource. USCDI v3 required. Patient safety critical - displays warnings in UI.';

-- ----------------------------------------------------------------------------
-- Medications
-- FHIR Resource: MedicationStatement
-- Purpose: Current medication list with dosage
-- Links: Patient
-- ----------------------------------------------------------------------------

CREATE TABLE medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'completed', 'stopped', 'on-hold', 'intended'

  -- Medication coding
  rxnorm_code VARCHAR(50), -- RxNorm code (e.g., '310965' for Ibuprofen 600mg)
  rxnorm_display VARCHAR(500),
  text_description TEXT NOT NULL,

  -- Dosage
  dosage_text TEXT, -- Human-readable (e.g., "Take 1 tablet by mouth every 6 hours as needed for pain")
  dose_value DECIMAL(10,2),
  dose_unit VARCHAR(50), -- 'tablet', 'mg', 'mL', 'capsule'
  frequency_value INTEGER, -- e.g., 1 (for "every 6 hours")
  frequency_period DECIMAL(10,2), -- e.g., 6
  frequency_period_unit VARCHAR(20), -- 'h', 'd', 'wk', 'mo'
  route VARCHAR(100), -- 'oral', 'topical', 'injection', 'inhalation'

  -- Dates
  effective_start_date DATE,
  effective_end_date DATE,

  -- Metadata
  recorded_by UUID NOT NULL REFERENCES users(id),
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_medication_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_medication_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_medication_recorded_by FOREIGN KEY (recorded_by) REFERENCES users(id)
);

CREATE INDEX idx_medications_patient ON medications(patient_id);
CREATE INDEX idx_medications_organization ON medications(organization_id);
CREATE INDEX idx_medications_status ON medications(status);
CREATE INDEX idx_medications_recorded_by ON medications(recorded_by);

COMMENT ON TABLE medications IS 'Current medication list with RxNorm codes and dosage. FHIR MedicationStatement resource. USCDI v3 required. Used for medication reconciliation and drug interaction checking.';

-- ----------------------------------------------------------------------------
-- Goals
-- FHIR Resource: Goal
-- Purpose: Treatment goals with measurable targets
-- Links: Patient, Case, Condition
-- ----------------------------------------------------------------------------

CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE, -- Episode of care linkage

  -- Goal status
  lifecycle_status VARCHAR(50) NOT NULL DEFAULT 'proposed', -- 'proposed', 'active', 'on-hold', 'completed', 'cancelled'
  achievement_status VARCHAR(50) NOT NULL DEFAULT 'in-progress', -- 'in-progress', 'improving', 'worsening', 'no-change', 'achieved', 'sustaining', 'not-achieved', 'no-progress'

  -- Goal details
  category VARCHAR(50), -- 'physiotherapy', 'functional', 'pain-management', 'rom', 'strength'
  priority VARCHAR(50), -- 'high-priority', 'medium-priority', 'low-priority'
  description TEXT NOT NULL,

  -- Target (measurable outcome)
  target_measure_loinc VARCHAR(50), -- LOINC code for measurable outcomes (e.g., '80341-1' for knee flexion ROM)
  target_measure_text VARCHAR(255), -- Human-readable (e.g., "Knee flexion range of motion")
  target_value DECIMAL(10,2), -- e.g., 120
  target_unit VARCHAR(50), -- e.g., 'degrees', 'meters', 'repetitions', 'points'

  -- Baseline (starting point)
  baseline_value DECIMAL(10,2),
  baseline_observation_id UUID, -- Link to initial observation (e.g., ROM measurement)

  -- Dates
  start_date DATE NOT NULL,
  target_date DATE,
  achieved_date DATE,

  -- Linkages
  addresses_condition_id UUID REFERENCES conditions(id) ON DELETE SET NULL, -- What condition this goal addresses

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_goal_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_goal_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_goal_case FOREIGN KEY (case_id) REFERENCES cases(id),
  CONSTRAINT fk_goal_condition FOREIGN KEY (addresses_condition_id) REFERENCES conditions(id),
  CONSTRAINT fk_goal_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_goals_patient ON goals(patient_id);
CREATE INDEX idx_goals_case ON goals(case_id);
CREATE INDEX idx_goals_organization ON goals(organization_id);
CREATE INDEX idx_goals_lifecycle_status ON goals(lifecycle_status);
CREATE INDEX idx_goals_achievement_status ON goals(achievement_status);
CREATE INDEX idx_goals_condition ON goals(addresses_condition_id);
CREATE INDEX idx_goals_created_by ON goals(created_by);

COMMENT ON TABLE goals IS 'Treatment goals with measurable targets. FHIR Goal resource. USCDI v3 required. Links to conditions and observations for progress tracking.';

-- ----------------------------------------------------------------------------
-- Coverage (Insurance Information)
-- FHIR Resource: Coverage
-- Purpose: Structured insurance coverage with authorization tracking
-- Links: Patient
-- ----------------------------------------------------------------------------

CREATE TABLE coverage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'cancelled', 'draft', 'entered-in-error'

  -- Coverage type
  type VARCHAR(100) DEFAULT 'health', -- 'health', 'dental', 'vision', 'pharmacy', 'workers-comp'

  -- Subscriber information
  subscriber_id VARCHAR(255) NOT NULL, -- Member ID / Policy number
  subscriber_patient_id UUID REFERENCES patients(id), -- If subscriber is a patient in our system
  relationship_to_subscriber VARCHAR(50) DEFAULT 'self', -- 'self', 'spouse', 'child', 'parent', 'other'

  -- Payer information
  payor_name VARCHAR(255) NOT NULL, -- e.g., "Blue Cross Blue Shield"
  payor_id VARCHAR(255), -- Insurance company identifier (NPI or payer ID)
  group_number VARCHAR(255),
  plan_name VARCHAR(255),
  network VARCHAR(100), -- 'in-network', 'out-of-network', 'both'

  -- Coverage period
  period_start DATE,
  period_end DATE,

  -- Authorization (PT-specific - could be separate table for multiple authorizations)
  authorization_number VARCHAR(255),
  authorization_visits_allowed INTEGER,
  authorization_visits_used INTEGER DEFAULT 0,
  authorization_expiry_date DATE,

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_coverage_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_coverage_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_coverage_subscriber_patient FOREIGN KEY (subscriber_patient_id) REFERENCES patients(id),
  CONSTRAINT fk_coverage_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_coverage_patient ON coverage(patient_id);
CREATE INDEX idx_coverage_organization ON coverage(organization_id);
CREATE INDEX idx_coverage_status ON coverage(status);
CREATE INDEX idx_coverage_subscriber_id ON coverage(subscriber_id);
CREATE INDEX idx_coverage_created_by ON coverage(created_by);

COMMENT ON TABLE coverage IS 'Insurance coverage information. FHIR Coverage resource. USCDI v3 NEW requirement (Health Insurance Information). Replaces unstructured insurance fields in cases table.';

-- ----------------------------------------------------------------------------
-- Observations (Generic Clinical Measurements)
-- FHIR Resource: Observation
-- Purpose: Generic structure for ROM, vitals, functional assessments, labs
-- Links: Patient, Encounter
-- REPLACES: rom_sessions (refactored into observations + media_attachments)
-- ----------------------------------------------------------------------------

CREATE TABLE observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL, -- Linked to visit (not episode!)

  -- Observation type
  observation_type VARCHAR(100) NOT NULL, -- 'rom', 'vital-signs', 'functional-assessment', 'gait-analysis', 'pain-scale'

  -- Coding
  loinc_code VARCHAR(20), -- LOINC code (e.g., '80341-1' for knee flexion ROM)
  loinc_display VARCHAR(255),
  snomed_code VARCHAR(50), -- SNOMED CT code
  snomed_display VARCHAR(255),

  -- Value (flexible for different observation types)
  value_quantity DECIMAL(10,2), -- Numeric value (e.g., 120 degrees)
  value_unit VARCHAR(50), -- Unit (e.g., 'degrees', 'mmHg', 'bpm', 'points')
  value_string TEXT, -- For non-numeric values (e.g., "Limited by pain")
  value_boolean BOOLEAN, -- For yes/no observations
  value_codeable_concept VARCHAR(255), -- For coded values (e.g., "Normal", "Abnormal")

  -- Context
  body_site VARCHAR(100), -- e.g., 'right-knee', 'lumbar-spine', 'left-shoulder'
  laterality VARCHAR(20), -- 'left', 'right', 'bilateral'
  method VARCHAR(100), -- e.g., 'goniometer', 'visual-estimation', 'mediapipe', 'manual-muscle-test'

  -- Components (for multi-part observations like ROM)
  -- Example: [{"type": "flexion", "value": 120, "unit": "degrees"}, {"type": "extension", "value": 5, "unit": "degrees"}]
  components JSONB,

  -- Interpretation
  interpretation VARCHAR(100), -- 'normal', 'limited', 'severely-limited', 'high', 'low'
  reference_range_low DECIMAL(10,2), -- Normal range minimum
  reference_range_high DECIMAL(10,2), -- Normal range maximum

  -- Notes
  notes TEXT,

  -- Metadata
  status VARCHAR(50) NOT NULL DEFAULT 'final', -- 'registered', 'preliminary', 'final', 'amended', 'corrected', 'cancelled'
  performed_by UUID NOT NULL REFERENCES users(id),
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_observation_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_observation_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_observation_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_observation_performed_by FOREIGN KEY (performed_by) REFERENCES users(id)
);

CREATE INDEX idx_observations_patient ON observations(patient_id);
CREATE INDEX idx_observations_encounter ON observations(encounter_id);
CREATE INDEX idx_observations_organization ON observations(organization_id);
CREATE INDEX idx_observations_type ON observations(observation_type);
CREATE INDEX idx_observations_loinc ON observations(loinc_code);
CREATE INDEX idx_observations_body_site ON observations(body_site);
CREATE INDEX idx_observations_performed_at ON observations(performed_at);
CREATE INDEX idx_observations_performed_by ON observations(performed_by);

COMMENT ON TABLE observations IS 'Generic clinical observations: ROM, vitals, functional assessments. FHIR Observation resource. Replaces rom_sessions table. Links to encounters (visits) not cases (episodes). Media attachments (keyframes) stored in separate media_attachments table.';

-- Add foreign key constraint for goals.baseline_observation_id (now that observations table exists)
ALTER TABLE goals ADD CONSTRAINT fk_goal_baseline_observation
  FOREIGN KEY (baseline_observation_id) REFERENCES observations(id) ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- Media Attachments (Generic Binary Data Storage)
-- FHIR Resource: Media / DocumentReference
-- Purpose: Store encrypted video keyframes, images, PDFs, etc.
-- Links: Any resource (observation, encounter, patient, etc.)
-- REPLACES: rom_keyframes (refactored into generic media_attachments)
-- ----------------------------------------------------------------------------

CREATE TABLE media_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- What resource is this attached to?
  resource_type VARCHAR(50) NOT NULL, -- 'observation', 'encounter', 'patient', 'condition', 'care-plan'
  resource_id UUID NOT NULL, -- Foreign key to the resource (not enforced by FK constraint for flexibility)
  -- TODO (Week 11 - ROM Integration): Add application-level cleanup in repository delete methods
  --   Example in ObservationRepository.delete():
  --     await db.query('DELETE FROM media_attachments WHERE resource_type = $1 AND resource_id = $2', ['observation', id]);
  --   This prevents orphaned media attachments when parent resources are deleted.

  -- Attachment details
  attachment_type VARCHAR(50) NOT NULL, -- 'video-keyframes', 'image', 'pdf', 'video', 'audio', 'dicom'
  content_type VARCHAR(100), -- MIME type: 'application/json', 'image/jpeg', 'video/mp4', 'application/pdf'
  title VARCHAR(255), -- Human-readable title (e.g., "ROM Assessment Video Keyframes")

  -- Storage (one of these will be populated)
  file_url TEXT, -- S3 URL or external storage URL
  encrypted_data JSONB, -- For encrypted data stored directly in DB (e.g., keyframes)

  -- Encryption details (for HIPAA compliance)
  encryption_version VARCHAR(20), -- e.g., 'AES-256-GCM-v1'
  encryption_key_id UUID, -- Reference to encryption key (stored securely outside DB)
  is_encrypted BOOLEAN DEFAULT false,

  -- Metadata (for video/image attachments)
  frame_count INTEGER, -- For video keyframes
  duration_ms INTEGER, -- Video duration
  file_size_bytes BIGINT,
  width INTEGER, -- Image/video width
  height INTEGER, -- Image/video height

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_media_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_media_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_media_resource ON media_attachments(resource_type, resource_id);
CREATE INDEX idx_media_organization ON media_attachments(organization_id);
CREATE INDEX idx_media_attachment_type ON media_attachments(attachment_type);
CREATE INDEX idx_media_created_by ON media_attachments(created_by);

COMMENT ON TABLE media_attachments IS 'Generic media attachments for any resource. Replaces rom_keyframes table. Stores encrypted video keyframes, images, PDFs, etc. Links to observations, encounters, patients, etc.';

-- ----------------------------------------------------------------------------
-- Care Plans
-- FHIR Resource: CarePlan
-- Purpose: Formal care plans linking goals, conditions, and interventions
-- Links: Patient, Case, Goals, Conditions
-- ----------------------------------------------------------------------------

CREATE TABLE care_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,

  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'draft', -- 'draft', 'active', 'on-hold', 'completed', 'revoked'
  intent VARCHAR(50) NOT NULL DEFAULT 'plan', -- 'proposal', 'plan', 'order', 'option'

  -- Care plan details
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100), -- 'physiotherapy', 'home-health', 'outpatient-rehab'

  -- Period
  period_start DATE NOT NULL,
  period_end DATE,

  -- Linkages (via junction tables)
  -- - care_plan_goals (many-to-many with goals)
  -- - care_plan_conditions (many-to-many with conditions)

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_care_plan_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_care_plan_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_care_plan_case FOREIGN KEY (case_id) REFERENCES cases(id),
  CONSTRAINT fk_care_plan_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_care_plans_patient ON care_plans(patient_id);
CREATE INDEX idx_care_plans_case ON care_plans(case_id);
CREATE INDEX idx_care_plans_organization ON care_plans(organization_id);
CREATE INDEX idx_care_plans_status ON care_plans(status);
CREATE INDEX idx_care_plans_created_by ON care_plans(created_by);

COMMENT ON TABLE care_plans IS 'Formal care plans linking goals, conditions, and interventions. FHIR CarePlan resource. Links to goals and conditions via junction tables.';

-- Junction table: care_plan_goals
CREATE TABLE care_plan_goals (
  care_plan_id UUID NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  PRIMARY KEY (care_plan_id, goal_id)
);

CREATE INDEX idx_care_plan_goals_care_plan ON care_plan_goals(care_plan_id);
CREATE INDEX idx_care_plan_goals_goal ON care_plan_goals(goal_id);

COMMENT ON TABLE care_plan_goals IS 'Junction table linking care plans to goals. Many-to-many relationship.';

-- Junction table: care_plan_conditions
CREATE TABLE care_plan_conditions (
  care_plan_id UUID NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  condition_id UUID NOT NULL REFERENCES conditions(id) ON DELETE CASCADE,
  PRIMARY KEY (care_plan_id, condition_id)
);

CREATE INDEX idx_care_plan_conditions_care_plan ON care_plan_conditions(care_plan_id);
CREATE INDEX idx_care_plan_conditions_condition ON care_plan_conditions(condition_id);

COMMENT ON TABLE care_plan_conditions IS 'Junction table linking care plans to conditions. Many-to-many relationship.';

-- ----------------------------------------------------------------------------
-- Care Teams
-- FHIR Resource: CareTeam
-- Purpose: Multi-disciplinary care team members
-- Links: Patient
-- ----------------------------------------------------------------------------

CREATE TABLE care_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'proposed', 'active', 'suspended', 'inactive', 'entered-in-error'
  name VARCHAR(255), -- e.g., "Right Knee Rehab Team"

  -- Period
  period_start DATE,
  period_end DATE,

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_care_team_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_care_team_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_care_team_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_care_teams_patient ON care_teams(patient_id);
CREATE INDEX idx_care_teams_organization ON care_teams(organization_id);
CREATE INDEX idx_care_teams_status ON care_teams(status);
CREATE INDEX idx_care_teams_created_by ON care_teams(created_by);

COMMENT ON TABLE care_teams IS 'Multi-disciplinary care teams. FHIR CareTeam resource. USCDI v3 required. Links patient to multiple practitioners with defined roles.';

CREATE TABLE care_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  care_team_id UUID NOT NULL REFERENCES care_teams(id) ON DELETE CASCADE,

  -- Member reference (one of these will be populated)
  practitioner_id UUID REFERENCES users(id), -- If member is in our system
  external_practitioner_name VARCHAR(255), -- If external provider (e.g., referring physician)

  -- Role
  role VARCHAR(100) NOT NULL, -- 'primary-therapist', 'referring-physician', 'surgeon', 'case-manager', 'athletic-trainer'

  -- Contact information (especially for external providers)
  phone VARCHAR(20),
  email VARCHAR(255),
  organization_name VARCHAR(255), -- External organization (e.g., "City General Hospital")

  -- Period
  period_start DATE,
  period_end DATE,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_care_team_member_team FOREIGN KEY (care_team_id) REFERENCES care_teams(id),
  CONSTRAINT fk_care_team_member_practitioner FOREIGN KEY (practitioner_id) REFERENCES users(id)
);

CREATE INDEX idx_care_team_members_team ON care_team_members(care_team_id);
CREATE INDEX idx_care_team_members_practitioner ON care_team_members(practitioner_id);
CREATE INDEX idx_care_team_members_role ON care_team_members(role);

COMMENT ON TABLE care_team_members IS 'Individual members of care teams with roles. Can reference internal practitioners (users) or external providers.';

-- ----------------------------------------------------------------------------
-- Functional Assessments
-- FHIR Resource: Observation (with specific LOINC codes)
-- Purpose: Standardized outcome measures (ODI, LEFS, QuickDASH, NPRS)
-- Links: Patient, Encounter, Case
-- ----------------------------------------------------------------------------

CREATE TABLE functional_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,

  -- Assessment type
  assessment_type VARCHAR(50) NOT NULL, -- 'ODI', 'NDI', 'LEFS', 'QuickDASH', 'NPRS', 'PSFS', 'GROC'

  -- Coding
  loinc_code VARCHAR(20), -- e.g., '71989-7' for ODI, '71987-1' for LEFS
  loinc_display VARCHAR(255),

  -- Score
  total_score DECIMAL(10,2) NOT NULL,
  score_unit VARCHAR(20), -- 'percent', 'points', 'scale-0-10'
  max_possible_score DECIMAL(10,2), -- e.g., 100 for ODI, 80 for LEFS

  -- Interpretation
  interpretation VARCHAR(50), -- 'minimal', 'moderate', 'severe' disability
  interpretation_description TEXT, -- Human-readable (e.g., "Moderate disability (41-60%)")

  -- Raw responses (JSON for flexibility across different assessment types)
  -- Example for ODI: [{"question": "Pain Intensity", "answer": 3, "maxScore": 5}, ...]
  responses JSONB,

  -- Metadata
  assessed_by UUID NOT NULL REFERENCES users(id),
  assessed_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_functional_assessment_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_functional_assessment_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_functional_assessment_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_functional_assessment_case FOREIGN KEY (case_id) REFERENCES cases(id),
  CONSTRAINT fk_functional_assessment_assessed_by FOREIGN KEY (assessed_by) REFERENCES users(id)
);

CREATE INDEX idx_functional_assessments_patient ON functional_assessments(patient_id);
CREATE INDEX idx_functional_assessments_encounter ON functional_assessments(encounter_id);
CREATE INDEX idx_functional_assessments_case ON functional_assessments(case_id);
CREATE INDEX idx_functional_assessments_organization ON functional_assessments(organization_id);
CREATE INDEX idx_functional_assessments_type ON functional_assessments(assessment_type);
CREATE INDEX idx_functional_assessments_assessed_date ON functional_assessments(assessed_date);
CREATE INDEX idx_functional_assessments_assessed_by ON functional_assessments(assessed_by);

COMMENT ON TABLE functional_assessments IS 'Standardized functional outcome measures: ODI, LEFS, QuickDASH, NPRS, PSFS. FHIR Observation resource with specific LOINC codes. USCDI v3 NEW requirement (Health Status/Assessments). PT industry standard for outcomes tracking.';

-- ============================================================================
-- STEP 4: ALTER EXISTING TABLES
-- ============================================================================

-- Add encounter_id to appointments (link planned appointments to actual encounters)
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_appointments_encounter ON appointments(encounter_id);

COMMENT ON COLUMN appointments.encounter_id IS 'Links scheduled appointment to actual encounter (clinical visit). Appointment is planned; Encounter is actual. One appointment can result in one encounter, or no encounter if patient no-shows.';

-- Add primary_coverage_id to cases (link episodes to primary insurance coverage)
ALTER TABLE cases ADD COLUMN IF NOT EXISTS primary_coverage_id UUID REFERENCES coverage(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_cases_primary_coverage ON cases(primary_coverage_id);

COMMENT ON COLUMN cases.primary_coverage_id IS 'Primary insurance coverage for this episode of care. Links to coverage table. Replaces unstructured insurance fields (to be migrated separately).';

-- ============================================================================
-- STEP 5: DATA MIGRATION HELPERS (Run after schema is deployed)
-- ============================================================================

-- NOTE: Actual data migration will be done in separate migration script
-- This section documents what needs to be migrated:

-- TODO (in separate migration 007_data_migration.sql):
-- 1. Migrate rom_sessions_backup_20251109 → observations + media_attachments
--    - Create observation record for each rom_session
--    - Create media_attachment record for linked keyframes
--    - Preserve all ROM measurement data in observations.components JSONB
--
-- 2. Extract insurance data from cases table → coverage table
--    - Create coverage records from cases.insurance_provider, policy_number, etc.
--    - Update cases.primary_coverage_id to link to new coverage records
--
-- 3. Migrate patients.medical_history JSONB → conditions table (if applicable)
--    - Parse medical_history JSON
--    - Create structured condition records with ICD-10 codes
--
-- Migration strategy documented in: documentation/database-migrations-guide.md

-- ============================================================================
-- STEP 6: VERIFICATION QUERIES
-- ============================================================================

-- Verify all tables created
DO $$
DECLARE
  expected_tables TEXT[] := ARRAY[
    'encounters', 'conditions', 'allergy_intolerances', 'medications',
    'goals', 'coverage', 'observations', 'media_attachments',
    'care_plans', 'care_plan_goals', 'care_plan_conditions',
    'care_teams', 'care_team_members', 'functional_assessments'
  ];
  expected_table TEXT;
  table_count INT;
BEGIN
  FOREACH expected_table IN ARRAY expected_tables
  LOOP
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = expected_table;

    IF table_count = 0 THEN
      RAISE EXCEPTION 'Migration 006 failed: % table not created', expected_table;
    END IF;
  END LOOP;

  RAISE NOTICE 'Migration 006 verification: All expected tables created successfully';
END $$;

-- ============================================================================
-- STEP 7: UPDATE MIGRATION TRACKING
-- ============================================================================

-- Track that migration 006 was applied
-- (Migration tracking will be added in future migration 007+)

COMMIT;

-- ============================================================================
-- END OF MIGRATION 006
-- ============================================================================
