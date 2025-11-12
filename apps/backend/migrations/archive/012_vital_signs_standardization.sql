-- ============================================================================
-- Migration 012: Vital Signs Standardization
-- Date: 2025-11-09
-- Description: Standardize vital signs storage in observations table
--
-- USCDI v3 Data Class #11: Vital Signs
-- Elements: Blood Pressure (systolic/diastolic), Heart Rate, Respiratory Rate,
--           Body Temperature, Weight, Height, BMI, Pulse Oximetry
--
-- US Core Profiles:
--   - US Core Vital Signs Profile
--   - US Core Blood Pressure Profile
--   - US Core BMI Profile
--   - US Core Body Height Profile
--   - US Core Body Weight Profile
--   - US Core Body Temperature Profile
--   - US Core Heart Rate Profile
--   - US Core Respiratory Rate Profile
--   - US Core Pulse Oximetry Profile
--
-- Note: observations table already exists (Migration 006)
-- This migration standardizes LOINC codes and adds helper views
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: DOCUMENT STANDARD LOINC CODES FOR VITAL SIGNS
-- ============================================================================
-- USCDI v3 requires specific LOINC codes for vital signs

-- Blood Pressure:
--   Panel: 85354-9 (Blood pressure panel with all children optional)
--   Systolic: 8480-6 (Systolic blood pressure)
--   Diastolic: 8462-4 (Diastolic blood pressure)

-- Heart Rate:
--   LOINC: 8867-4 (Heart rate)

-- Respiratory Rate:
--   LOINC: 9279-1 (Respiratory rate)

-- Body Temperature:
--   LOINC: 8310-5 (Body temperature)

-- Oxygen Saturation:
--   LOINC: 2708-6 (Oxygen saturation in Arterial blood)
--   Or: 59408-5 (Oxygen saturation in Arterial blood by Pulse oximetry)

-- Weight:
--   LOINC: 29463-7 (Body weight)

-- Height:
--   LOINC: 8302-2 (Body height)

-- BMI:
--   LOINC: 39156-5 (Body mass index (BMI) [Ratio])

-- Pain Scale (PT-specific):
--   NPRS: 38208-5 (Pain severity - 0-10 verbal numeric rating [Score] - Reported)
--   VAS: 38214-3 (Pain severity [Score] - Reported)

-- ============================================================================
-- STEP 2: CREATE VITAL SIGNS PANEL TABLE
-- ============================================================================
-- Vital signs are often collected together as a "panel"
-- This table groups related vital signs measurements

CREATE TABLE IF NOT EXISTS vital_signs_panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,

  -- Panel metadata
  panel_date_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  measured_by UUID REFERENCES users(id),

  -- Position during measurement
  position VARCHAR(50), -- 'sitting', 'standing', 'supine', 'prone', 'left-lateral', 'right-lateral'

  -- Individual vital sign observations (reference to observations table)
  blood_pressure_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  heart_rate_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  respiratory_rate_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  temperature_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  oxygen_saturation_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  weight_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  height_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  bmi_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  pain_scale_observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,

  -- Notes
  notes TEXT,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_vital_signs_panel_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_vital_signs_panel_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_vital_signs_panel_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_vital_signs_panel_measured_by FOREIGN KEY (measured_by) REFERENCES users(id),
  CONSTRAINT check_vital_signs_position CHECK (position IN ('sitting', 'standing', 'supine', 'prone', 'left-lateral', 'right-lateral', NULL))
);

CREATE INDEX idx_vital_signs_panels_patient ON vital_signs_panels(patient_id);
CREATE INDEX idx_vital_signs_panels_encounter ON vital_signs_panels(encounter_id);
CREATE INDEX idx_vital_signs_panels_panel_date ON vital_signs_panels(panel_date_time);

COMMENT ON TABLE vital_signs_panels IS 'Vital signs panels (grouped measurements). USCDI v3 Data Class #11 (Vital Signs). US Core Vital Signs Profile. Groups related vital sign observations taken at the same time for easier querying and clinical context.';
COMMENT ON COLUMN vital_signs_panels.panel_date_time IS 'When vital signs were measured. FHIR: Observation.effectiveDateTime (for panel)';
COMMENT ON COLUMN vital_signs_panels.position IS 'Patient position during measurement. Important for blood pressure interpretation.';

-- ============================================================================
-- STEP 3: CREATE VIEW FOR LATEST VITAL SIGNS
-- ============================================================================
-- Convenient view to get most recent vital signs for each patient

CREATE OR REPLACE VIEW latest_vital_signs AS
WITH ranked_panels AS (
  SELECT
    vsp.*,
    ROW_NUMBER() OVER (PARTITION BY vsp.patient_id ORDER BY vsp.panel_date_time DESC) AS rn
  FROM vital_signs_panels vsp
)
SELECT
  rp.id AS panel_id,
  rp.organization_id,
  rp.patient_id,
  rp.encounter_id,
  rp.panel_date_time,
  rp.measured_by,
  rp.position,

  -- Blood Pressure
  bp.value_quantity AS systolic_bp,
  bp.components->0->>'value' AS diastolic_bp,
  'mmHg' AS bp_unit,

  -- Heart Rate
  hr.value_quantity AS heart_rate,
  hr.value_unit AS heart_rate_unit,

  -- Respiratory Rate
  rr.value_quantity AS respiratory_rate,
  rr.value_unit AS respiratory_rate_unit,

  -- Temperature
  temp.value_quantity AS temperature,
  temp.value_unit AS temperature_unit,

  -- Oxygen Saturation
  o2.value_quantity AS oxygen_saturation,
  '%' AS o2_unit,

  -- Weight
  wt.value_quantity AS weight,
  wt.value_unit AS weight_unit,

  -- Height
  ht.value_quantity AS height,
  ht.value_unit AS height_unit,

  -- BMI
  bmi.value_quantity AS bmi,
  'kg/m2' AS bmi_unit,

  -- Pain Scale
  pain.value_quantity AS pain_score,
  '0-10' AS pain_scale

FROM ranked_panels rp
LEFT JOIN observations bp ON rp.blood_pressure_observation_id = bp.id
LEFT JOIN observations hr ON rp.heart_rate_observation_id = hr.id
LEFT JOIN observations rr ON rp.respiratory_rate_observation_id = rr.id
LEFT JOIN observations temp ON rp.temperature_observation_id = temp.id
LEFT JOIN observations o2 ON rp.oxygen_saturation_observation_id = o2.id
LEFT JOIN observations wt ON rp.weight_observation_id = wt.id
LEFT JOIN observations ht ON rp.height_observation_id = ht.id
LEFT JOIN observations bmi ON rp.bmi_observation_id = bmi.id
LEFT JOIN observations pain ON rp.pain_scale_observation_id = pain.id
WHERE rp.rn = 1;

COMMENT ON VIEW latest_vital_signs IS 'Most recent vital signs for each patient. Convenient for displaying current vitals in patient summary views.';

-- ============================================================================
-- STEP 4: CREATE FUNCTION TO CALCULATE BMI
-- ============================================================================
-- Helper function to calculate BMI from weight and height

CREATE OR REPLACE FUNCTION calculate_bmi(
  weight_kg DECIMAL,
  height_m DECIMAL
)
RETURNS DECIMAL
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF height_m IS NULL OR height_m = 0 OR weight_kg IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN ROUND(weight_kg / (height_m * height_m), 2);
END;
$$;

COMMENT ON FUNCTION calculate_bmi IS 'Calculate BMI from weight (kg) and height (m). Returns BMI rounded to 2 decimal places. Used for automatic BMI calculation when height/weight are entered.';

-- ============================================================================
-- STEP 5: CREATE FUNCTION TO CONVERT UNITS
-- ============================================================================
-- Helper functions for unit conversions (lbs to kg, inches to cm, etc.)

CREATE OR REPLACE FUNCTION convert_weight_to_kg(
  weight DECIMAL,
  unit VARCHAR
)
RETURNS DECIMAL
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  CASE unit
    WHEN 'kg' THEN
      RETURN weight;
    WHEN 'lb', 'lbs', 'pounds' THEN
      RETURN ROUND(weight * 0.453592, 2);
    WHEN 'g', 'grams' THEN
      RETURN ROUND(weight / 1000, 2);
    ELSE
      RETURN NULL; -- Unknown unit
  END CASE;
END;
$$;

CREATE OR REPLACE FUNCTION convert_height_to_m(
  height DECIMAL,
  unit VARCHAR
)
RETURNS DECIMAL
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  CASE unit
    WHEN 'm', 'meters' THEN
      RETURN height;
    WHEN 'cm', 'centimeters' THEN
      RETURN ROUND(height / 100, 4);
    WHEN 'in', 'inches' THEN
      RETURN ROUND(height * 0.0254, 4);
    WHEN 'ft', 'feet' THEN
      RETURN ROUND(height * 0.3048, 4);
    ELSE
      RETURN NULL; -- Unknown unit
  END CASE;
END;
$$;

COMMENT ON FUNCTION convert_weight_to_kg IS 'Convert weight from various units (lbs, g) to kg. Used for standardizing weight measurements before BMI calculation.';
COMMENT ON FUNCTION convert_height_to_m IS 'Convert height from various units (cm, in, ft) to meters. Used for standardizing height measurements before BMI calculation.';

-- ============================================================================
-- STEP 6: CREATE INDEXES FOR VITAL SIGNS QUERIES
-- ============================================================================
-- Optimize queries for vital signs observations

-- Index for vital signs observations by category and type
CREATE INDEX IF NOT EXISTS idx_observations_vital_signs ON observations(patient_id, observation_type, performed_at)
  WHERE category = 'vital-signs';

-- Index for specific vital sign types by LOINC code
CREATE INDEX IF NOT EXISTS idx_observations_vital_loinc ON observations(patient_id, loinc_code, performed_at)
  WHERE category = 'vital-signs';

-- ============================================================================
-- STEP 7: INSERT REFERENCE DATA FOR VITAL SIGNS LOINC CODES
-- ============================================================================
-- This is for documentation/reference only
-- Actual observations will be created by application code

-- Common vital sign LOINC codes are documented above in STEP 1
-- No data insertion needed in this migration

-- ============================================================================
-- STEP 8: UPDATE TABLE COMMENTS
-- ============================================================================

COMMENT ON TABLE observations IS 'Generic clinical observations. USCDI v3 Data Classes: #11 (Vital Signs - blood pressure, heart rate, respiratory rate, temperature, O2 sat, weight, height, BMI), #21 (Health Status Assessments), #10 (Laboratory), #3 (Clinical Tests). US Core Observation Profile. Supports vital signs (with standard LOINC codes), ROM measurements, lab results, health status assessments.';

-- ============================================================================
-- STEP 9: VERIFICATION
-- ============================================================================

DO $$
BEGIN
  -- Check that vital_signs_panels table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'vital_signs_panels') THEN
    RAISE EXCEPTION 'Migration 012 failed: vital_signs_panels table not created';
  END IF;

  -- Check that latest_vital_signs view was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'latest_vital_signs') THEN
    RAISE EXCEPTION 'Migration 012 failed: latest_vital_signs view not created';
  END IF;

  -- Check that helper functions were created
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'calculate_bmi') THEN
    RAISE EXCEPTION 'Migration 012 failed: calculate_bmi function not created';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'convert_weight_to_kg') THEN
    RAISE EXCEPTION 'Migration 012 failed: convert_weight_to_kg function not created';
  END IF;

  RAISE NOTICE 'Migration 012 verification: Vital signs standardization complete';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 012
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Create VitalSignsPanelTypes and VitalSignsPanelRepository
--    - Methods: createPanel(), getMostRecent(), getHistory(), calculateBMI()
-- 2. Update ObservationTypes to include standard vital signs LOINC codes
-- 3. Update GraphQL schema:
--    - Add VitalSignsPanel type
--    - Add latestVitalSigns query (uses view)
--    - Add createVitalSignsPanel mutation
-- 4. Create Zod validation schemas for vital signs
--    - Validate blood pressure ranges (systolic 70-200, diastolic 40-130)
--    - Validate heart rate (40-200 bpm)
--    - Validate respiratory rate (8-40 breaths/min)
--    - Validate temperature (95-106°F or 35-41°C)
--    - Validate O2 saturation (70-100%)
--    - Validate pain scale (0-10)
-- 5. Update frontend:
--    - VitalSignsModal for quick entry of all vitals at once
--    - VitalSignsTrendChart for visualizing changes over time
--    - VitalSignsWidget for dashboard (shows latest vitals)
--    - Auto-calculate BMI when height/weight entered
--    - Unit conversion UI (allow entry in lbs/kg, cm/in)
--    - Critical vitals alerts (abnormal BP, HR, temp, O2 sat)
-- 6. Clinical decision support:
--    - Flag orthostatic hypotension (BP drop when standing)
--    - Flag tachycardia/bradycardia
--    - Flag fever
--    - Flag hypoxia (low O2 sat)
--    - Consider exercise clearance based on vitals
