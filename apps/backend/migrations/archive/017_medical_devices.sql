-- ============================================================================
-- Migration 017: Medical Devices (UDI Tracking)
-- Date: 2025-11-09
-- Description: Add USCDI v3 Unique Device Identifier (UDI) tracking
--
-- USCDI v3 Data Class #20: Unique Device Identifier
-- Elements: Unique Device Identifier (UDI), Device Code, Device Description
--
-- US Core Profile: US Core Implantable Device Profile
-- FHIR Resource: Device
--
-- Relevance to Physical Therapy:
-- - High: Post-surgical patients with joint replacements (knee, hip, shoulder)
-- - Medium: DME (durable medical equipment) - braces, TENS units, walkers
-- - Low: Non-implanted devices (goniometers, therapy equipment)
--
-- UDI Format: Compliant with FDA UDI requirements (21 CFR Part 801, Subpart B)
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: CREATE MEDICAL DEVICES TABLE
-- ============================================================================
-- Tracks implanted devices and DME associated with patients
-- FHIR Resource: Device

CREATE TABLE IF NOT EXISTS medical_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL, -- Encounter where device was implanted/issued

  -- Device identification (USCDI Required)
  udi_di VARCHAR(255), -- UDI Device Identifier (DI) - identifies device model
  udi_carrier_hrf TEXT, -- UDI in Human Readable Form (barcode text)
  udi_carrier_aidc TEXT, -- UDI in Automatic Identification and Data Capture (barcode image/data)
  udi_issuer VARCHAR(100), -- 'GS1', 'HIBCC', 'ICCBBA' (issuing organization)
  udi_jurisdiction VARCHAR(50), -- 'FDA', 'EUDAMED', etc.

  -- Device type/code (USCDI Required)
  device_code VARCHAR(50), -- SNOMED CT, GMDN, or manufacturer code
  device_code_system VARCHAR(100), -- 'SNOMED-CT', 'GMDN', 'http://manufacturer.com'
  device_display VARCHAR(255) NOT NULL, -- Human-readable device name

  -- Device description (USCDI Required)
  device_type VARCHAR(100) NOT NULL, -- 'implant', 'dme', 'prosthetic', 'orthotic'
  description TEXT, -- Detailed description
  model_number VARCHAR(100),
  serial_number VARCHAR(100),
  lot_number VARCHAR(100),

  -- Manufacturer information
  manufacturer VARCHAR(255), -- Manufacturer name
  manufacture_date DATE, -- When device was manufactured
  expiration_date DATE, -- Expiration date (if applicable)

  -- Clinical context
  body_site VARCHAR(100), -- Where device is implanted/used (e.g., 'right-knee', 'left-shoulder')
  body_site_code VARCHAR(50), -- SNOMED CT body site code
  laterality VARCHAR(20), -- 'left', 'right', 'bilateral'

  -- Device status
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'inactive', 'entered-in-error', 'removed', 'explanted'
  status_reason VARCHAR(255), -- Reason for status (e.g., 'device malfunction', 'upgrade', 'patient request')

  -- Implantation/Issue details
  implant_date DATE, -- When device was implanted or issued
  implanted_by UUID REFERENCES users(id), -- Surgeon or clinician who implanted
  implanted_by_external VARCHAR(255), -- External surgeon name
  implanted_by_npi VARCHAR(20), -- NPI of external surgeon

  -- Removal/Explant details
  explant_date DATE, -- When device was removed
  explant_reason VARCHAR(255),
  explanted_by UUID REFERENCES users(id),

  -- Safety and recalls
  safety_issue BOOLEAN DEFAULT false, -- Flag for FDA safety alerts
  recall_notice TEXT, -- Recall information if applicable
  adverse_event_reported BOOLEAN DEFAULT false,

  -- Clinical notes
  notes TEXT,

  -- Link to service request (if ordered)
  service_request_id UUID REFERENCES service_requests(id),

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  CONSTRAINT fk_medical_device_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_medical_device_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_medical_device_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_medical_device_implanted_by FOREIGN KEY (implanted_by) REFERENCES users(id),
  CONSTRAINT fk_medical_device_explanted_by FOREIGN KEY (explanted_by) REFERENCES users(id),
  CONSTRAINT fk_medical_device_service_request FOREIGN KEY (service_request_id) REFERENCES service_requests(id),
  CONSTRAINT check_medical_device_status CHECK (status IN ('active', 'inactive', 'entered-in-error', 'removed', 'explanted')),
  CONSTRAINT check_medical_device_type CHECK (device_type IN ('implant', 'dme', 'prosthetic', 'orthotic', 'other'))
);

CREATE INDEX idx_medical_devices_patient ON medical_devices(patient_id);
CREATE INDEX idx_medical_devices_organization ON medical_devices(organization_id);
CREATE INDEX idx_medical_devices_encounter ON medical_devices(encounter_id);
CREATE INDEX idx_medical_devices_udi_di ON medical_devices(udi_di);
CREATE INDEX idx_medical_devices_status ON medical_devices(status);
CREATE INDEX idx_medical_devices_device_type ON medical_devices(device_type);
CREATE INDEX idx_medical_devices_implant_date ON medical_devices(implant_date);
CREATE INDEX idx_medical_devices_body_site ON medical_devices(body_site);
CREATE INDEX idx_medical_devices_safety_issue ON medical_devices(safety_issue) WHERE safety_issue = true;

COMMENT ON TABLE medical_devices IS 'Implanted medical devices and DME tracking. USCDI v3 Data Class #20 (Unique Device Identifier). US Core Implantable Device Profile. Tracks joint replacements, implants, braces, TENS units, and other medical devices. Critical for post-surgical PT patients and FDA recall compliance.';
COMMENT ON COLUMN medical_devices.udi_di IS 'UDI Device Identifier. USCDI v3 required. FHIR: Device.udiCarrier.deviceIdentifier. Identifies device model (not specific unit).';
COMMENT ON COLUMN medical_devices.udi_carrier_hrf IS 'UDI in human-readable form. USCDI v3 required. FHIR: Device.udiCarrier.carrierHRF. Barcode text.';
COMMENT ON COLUMN medical_devices.device_code IS 'Device type code. USCDI v3 required. FHIR: Device.type (SNOMED CT or GMDN code).';
COMMENT ON COLUMN medical_devices.device_display IS 'Device name. USCDI v3 required. FHIR: Device.type.text';
COMMENT ON COLUMN medical_devices.device_type IS 'Category of device: implant (joint replacement), dme (knee brace), prosthetic, orthotic';
COMMENT ON COLUMN medical_devices.body_site IS 'Where device is implanted/used. Important for PT treatment planning.';
COMMENT ON COLUMN medical_devices.implant_date IS 'When device was implanted or issued. Important for tracking post-surgical timeline.';
COMMENT ON COLUMN medical_devices.safety_issue IS 'Flag for FDA safety alerts or recalls. Critical for patient safety.';

-- ============================================================================
-- STEP 2: COMMON DEVICE CODES (REFERENCE)
-- ============================================================================

-- Common SNOMED CT codes for devices relevant to PT:

-- Joint Replacements (Implants):
--   Total Knee Replacement: 397956004 (Prosthetic knee joint)
--   Total Hip Replacement: 397827003 (Prosthetic hip joint)
--   Total Shoulder Replacement: 397947004 (Prosthetic shoulder joint)
--   Spinal Fusion Hardware: 360062008 (Spinal fixation device)

-- DME (Durable Medical Equipment):
--   Knee Brace: 6097006 (Knee orthosis)
--   Ankle Brace: 53350007 (Ankle orthosis)
--   Back Brace: 79925009 (Trunk orthosis)
--   Wrist Splint: 33894003 (Wrist orthosis)
--   TENS Unit: 469821001 (Transcutaneous electrical nerve stimulator)
--   Crutches: 257268009 (Axillary crutches)
--   Walker: 183135000 (Walking frame)
--   Cane: 86184003 (Walking stick)
--   Wheelchair: 58938008 (Wheelchair device)

-- UDI Issuers:
--   GS1 - Global Standards One (most common in US)
--   HIBCC - Health Industry Business Communications Council
--   ICCBBA - International Council for Commonality in Blood Banking Automation

-- ============================================================================
-- STEP 3: CREATE VIEW FOR ACTIVE DEVICES BY PATIENT
-- ============================================================================

CREATE OR REPLACE VIEW active_patient_devices AS
SELECT
  md.id,
  md.patient_id,
  p.first_name || ' ' || p.last_name AS patient_name,
  md.device_type,
  md.device_display,
  md.body_site,
  md.laterality,
  md.implant_date,
  md.model_number,
  md.serial_number,
  md.manufacturer,
  md.safety_issue,
  md.recall_notice,
  COALESCE(u.first_name || ' ' || u.last_name, md.implanted_by_external) AS implanted_by_name,
  md.notes
FROM medical_devices md
INNER JOIN patients p ON md.patient_id = p.id
LEFT JOIN users u ON md.implanted_by = u.id
WHERE md.status = 'active'
ORDER BY md.implant_date DESC;

COMMENT ON VIEW active_patient_devices IS 'Active medical devices by patient. Shows implants and DME currently in use. Important for treatment planning and safety alerts.';

-- ============================================================================
-- STEP 4: CREATE VIEW FOR DEVICES WITH SAFETY ISSUES
-- ============================================================================

CREATE OR REPLACE VIEW devices_with_safety_issues AS
SELECT
  md.id,
  md.organization_id,
  md.patient_id,
  p.first_name || ' ' || p.last_name AS patient_name,
  p.phone AS patient_phone,
  p.email AS patient_email,
  md.device_display,
  md.manufacturer,
  md.model_number,
  md.lot_number,
  md.udi_di,
  md.body_site,
  md.implant_date,
  md.recall_notice,
  md.adverse_event_reported,
  md.notes
FROM medical_devices md
INNER JOIN patients p ON md.patient_id = p.id
WHERE md.safety_issue = true
  AND md.status = 'active'
ORDER BY md.implant_date DESC;

COMMENT ON VIEW devices_with_safety_issues IS 'Medical devices with active safety alerts or recalls. Critical for patient safety - must notify patients and coordinate with surgeons.';

-- ============================================================================
-- STEP 5: VERIFICATION
-- ============================================================================

DO $$
BEGIN
  -- Check that medical_devices table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'medical_devices') THEN
    RAISE EXCEPTION 'Migration 017 failed: medical_devices table not created';
  END IF;

  -- Check that active_patient_devices view was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'active_patient_devices') THEN
    RAISE EXCEPTION 'Migration 017 failed: active_patient_devices view not created';
  END IF;

  -- Check that devices_with_safety_issues view was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'devices_with_safety_issues') THEN
    RAISE EXCEPTION 'Migration 017 failed: devices_with_safety_issues view not created';
  END IF;

  RAISE NOTICE 'Migration 017 verification: Medical devices (UDI) tracking structures created successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 017
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Create MedicalDeviceTypes and MedicalDeviceRepository
--    - Methods: create(), findByPatient(), findByUDI(), flagSafetyIssue(), explantDevice()
-- 2. Update GraphQL schema:
--    - Add MedicalDevice type
--    - Add queries: medicalDevice(id), medicalDevices(patientId), devicesWithSafetyIssues(organizationId)
--    - Add mutations: createMedicalDevice, updateMedicalDevice, explantDevice, flagSafetyIssue
-- 3. Create Zod validation schemas for medical device operations
-- 4. Update frontend:
--    - MedicalDevicesPage to view patient devices
--    - CreateDeviceModal for recording implants/DME
--    - DeviceSafetyAlertWidget for dashboard (shows recall notices)
--    - Patient device summary on patient detail page
--    - UDI barcode scanner integration (mobile app)
-- 5. Safety features:
--    - FDA recall monitoring integration (automated)
--    - Patient notification workflow for recalls
--    - Adverse event reporting (to FDA MedWatch)
--    - Contraindication checking (device + therapy modality conflicts)
-- 6. Clinical decision support:
--    - Post-surgical protocol selection based on implant type
--    - ROM precautions for joint replacement patients
--    - Weight-bearing restrictions
--    - MRI compatibility warnings
-- 7. Integration considerations:
--    - FDA GUDID (Global Unique Device Identification Database) lookup
--    - AccessGUDID API for UDI validation
--    - Barcode/RFID scanning for UDI capture
--    - Orthopedic EMR integration (surgeon notes, operative reports)
