-- ============================================================================
-- Migration 010: Immunizations
-- Date: 2025-11-09
-- Description: Add USCDI v3 Immunization data
--
-- USCDI v3 Data Class #9: Immunizations
-- Elements: Immunization Date, Status, Product, Lot Number, Expiration Date,
--           Route, Site, Dose
--
-- US Core Profile: US Core Immunization Profile
-- FHIR Resource: Immunization
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: CREATE IMMUNIZATIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS immunizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,

  -- Immunization status (USCDI Required)
  status VARCHAR(50) NOT NULL DEFAULT 'completed', -- 'completed', 'entered-in-error', 'not-done'
  status_reason VARCHAR(255), -- Reason if not-done (e.g., 'patient-refusal', 'medical-precaution')

  -- Vaccine product (USCDI Required)
  vaccine_code VARCHAR(50) NOT NULL, -- CVX code (CDC vaccine codes)
  vaccine_display VARCHAR(255) NOT NULL, -- Human-readable vaccine name (e.g., "Influenza vaccine")
  vaccine_text TEXT, -- Additional vaccine description

  -- Administration details (USCDI Required)
  occurrence_date_time TIMESTAMPTZ NOT NULL, -- When vaccine was administered
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When record was created

  -- Route of administration (USCDI Required)
  route_code VARCHAR(50), -- SNOMED CT code (e.g., 'IM' = intramuscular)
  route_display VARCHAR(100), -- Human-readable (e.g., "Intramuscular")

  -- Site of administration (USCDI Required)
  site_code VARCHAR(50), -- SNOMED CT body site code
  site_display VARCHAR(100), -- Human-readable (e.g., "Left deltoid")

  -- Dose information (USCDI Required)
  dose_quantity DECIMAL(10, 3), -- Amount administered (e.g., 0.5)
  dose_unit VARCHAR(50), -- Unit of measure (e.g., 'mL', 'units')

  -- Lot number and expiration (USCDI Required)
  lot_number VARCHAR(100), -- Vaccine lot number for tracking/recalls
  expiration_date DATE, -- Vaccine expiration date

  -- Manufacturer (USCDI Required)
  manufacturer VARCHAR(255), -- Manufacturer name (e.g., "Moderna", "Pfizer")

  -- Who administered
  performer_id UUID REFERENCES users(id), -- Clinician who gave the vaccine
  performer_name VARCHAR(255), -- Name if external provider

  -- Clinical context
  is_primary_source BOOLEAN DEFAULT true, -- True if directly administered, false if reported by patient
  reported_by UUID REFERENCES users(id), -- Who entered the record

  -- Funding source (for public health reporting)
  funding_source VARCHAR(100), -- 'private', 'public', etc.

  -- Notes
  notes TEXT,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  CONSTRAINT fk_immunization_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_immunization_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_immunization_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_immunization_performer FOREIGN KEY (performer_id) REFERENCES users(id),
  CONSTRAINT check_immunization_status CHECK (status IN ('completed', 'entered-in-error', 'not-done'))
);

CREATE INDEX idx_immunizations_patient ON immunizations(patient_id);
CREATE INDEX idx_immunizations_organization ON immunizations(organization_id);
CREATE INDEX idx_immunizations_encounter ON immunizations(encounter_id);
CREATE INDEX idx_immunizations_vaccine_code ON immunizations(vaccine_code);
CREATE INDEX idx_immunizations_occurrence_date ON immunizations(occurrence_date_time);
CREATE INDEX idx_immunizations_status ON immunizations(status);

COMMENT ON TABLE immunizations IS 'Patient immunization records. USCDI v3 Data Class #9 (Immunizations). US Core Immunization Profile. Tracks vaccines administered, lot numbers, expiration dates, and administration details for patient safety and public health reporting.';
COMMENT ON COLUMN immunizations.status IS 'Immunization status. USCDI v3 required. FHIR: Immunization.status';
COMMENT ON COLUMN immunizations.vaccine_code IS 'CVX vaccine code. USCDI v3 required. FHIR: Immunization.vaccineCode (ValueSet: CVX Vaccines Administered)';
COMMENT ON COLUMN immunizations.occurrence_date_time IS 'When vaccine was administered. USCDI v3 required. FHIR: Immunization.occurrenceDateTime';
COMMENT ON COLUMN immunizations.route_code IS 'Route of administration (e.g., IM, PO, IN). FHIR: Immunization.route (ValueSet: Immunization Route Codes)';
COMMENT ON COLUMN immunizations.site_code IS 'Body site where vaccine was administered. FHIR: Immunization.site (ValueSet: Immunization Site Codes)';
COMMENT ON COLUMN immunizations.lot_number IS 'Vaccine lot number. USCDI v3 required. FHIR: Immunization.lotNumber. Critical for recalls.';
COMMENT ON COLUMN immunizations.expiration_date IS 'Vaccine expiration date. USCDI v3 required. FHIR: Immunization.expirationDate';
COMMENT ON COLUMN immunizations.manufacturer IS 'Vaccine manufacturer. USCDI v3 required. FHIR: Immunization.manufacturer';
COMMENT ON COLUMN immunizations.is_primary_source IS 'True if administered by this provider, false if patient-reported. FHIR: Immunization.primarySource';

-- ============================================================================
-- STEP 2: CREATE IMMUNIZATION REACTIONS TABLE
-- ============================================================================
-- Track adverse reactions to immunizations (patient safety)

CREATE TABLE IF NOT EXISTS immunization_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  immunization_id UUID NOT NULL REFERENCES immunizations(id) ON DELETE CASCADE,

  -- Reaction details
  reaction_date TIMESTAMPTZ, -- When reaction occurred
  reaction_code VARCHAR(50), -- SNOMED CT code for reaction
  reaction_display VARCHAR(255), -- Human-readable reaction
  reaction_detail TEXT, -- Detailed description

  -- Severity
  severity VARCHAR(50), -- 'mild', 'moderate', 'severe'

  -- Reported by
  reported_by UUID REFERENCES users(id),
  reported_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_reaction_immunization FOREIGN KEY (immunization_id) REFERENCES immunizations(id),
  CONSTRAINT check_reaction_severity CHECK (severity IN ('mild', 'moderate', 'severe'))
);

CREATE INDEX idx_immunization_reactions_immunization ON immunization_reactions(immunization_id);

COMMENT ON TABLE immunization_reactions IS 'Adverse reactions to immunizations. FHIR: Immunization.reaction. Critical for patient safety and clinical decision support.';
COMMENT ON COLUMN immunization_reactions.reaction_code IS 'SNOMED CT code for reaction. FHIR: Immunization.reaction.detail';
COMMENT ON COLUMN immunization_reactions.severity IS 'Reaction severity. Important for future immunization decisions.';

-- ============================================================================
-- STEP 3: COMMON CVX VACCINE CODES (REFERENCE)
-- ============================================================================
-- Reference for common vaccine codes (CVX - CDC Vaccine Codes)
-- Full list: https://www2a.cdc.gov/vaccines/iis/iisstandards/vaccines.asp?rpt=cvx

-- Common vaccines for adult physical therapy patients:
--   CVX 141 - Influenza, seasonal, injectable
--   CVX 115 - Tetanus toxoid (for injury patients)
--   CVX 113 - Td (Tetanus, diphtheria)
--   CVX 20  - DTaP (Diphtheria, tetanus, acellular pertussis)
--   CVX 208 - COVID-19, mRNA, spike protein (Moderna)
--   CVX 210 - COVID-19, mRNA, spike protein (Pfizer-BioNTech)
--   CVX 212 - COVID-19, vector (Janssen/J&J)
--   CVX 187 - Zoster vaccine (Shingrix)
--   CVX 133 - Pneumococcal conjugate (PCV13)

-- No default reference data inserted; values will be managed by application

-- ============================================================================
-- STEP 4: VERIFICATION
-- ============================================================================

DO $$
BEGIN
  -- Check that immunizations table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'immunizations') THEN
    RAISE EXCEPTION 'Migration 010 failed: immunizations table not created';
  END IF;

  -- Check that immunization_reactions table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'immunization_reactions') THEN
    RAISE EXCEPTION 'Migration 010 failed: immunization_reactions table not created';
  END IF;

  RAISE NOTICE 'Migration 010 verification: Immunizations tables created successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 010
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Create ImmunizationTypes (apps/backend/src/domains/immunizations/immunizations.types.ts)
--    - ImmunizationEntity, ImmunizationDbRow, CreateImmunizationInput, UpdateImmunizationInput
--    - ImmunizationReactionEntity
-- 2. Create ImmunizationRepository (apps/backend/src/domains/immunizations/immunizations.repository.ts)
--    - Extends BaseRepository
--    - Methods: findByPatient(), findByVaccineCode(), findByDateRange(), recordReaction()
-- 3. Create ImmunizationSchema (apps/backend/src/domains/immunizations/immunizations.schema.ts)
--    - GraphQL types for Immunization and ImmunizationReaction
-- 4. Create ImmunizationResolvers (apps/backend/src/domains/immunizations/immunizations.resolvers.ts)
--    - Queries: immunization(id), immunizations(patientId), immunizationHistory(patientId)
--    - Mutations: createImmunization, updateImmunization, deleteImmunization, recordReaction
-- 5. Create Zod validation schemas for immunization operations
-- 6. Update frontend:
--    - ImmunizationsPage to view patient immunization history
--    - CreateImmunizationModal for recording vaccines (esp. tetanus for injury patients)
--    - ImmunizationTimelineComponent for visual history
--    - Add immunization alerts for patients with incomplete records
--    - Integration with CDC vaccine schedules for recommended vaccines
