-- ============================================================================
-- Migration 013: Clinical Tests & Diagnostic Imaging
-- Date: 2025-11-09
-- Description: Add USCDI v3 Clinical Tests and Diagnostic Imaging structures
--
-- USCDI v3 Data Class #3: Clinical Tests
-- Elements: Test Report, Test Result, Test Date, Performing Organization
--
-- USCDI v3 Data Class #4: Diagnostic Imaging
-- Elements: Imaging Report, Image, Study Date, Modality, Performing Organization
--
-- US Core Profiles:
--   - US Core DiagnosticReport Profile for Laboratory Results Reporting
--   - US Core DiagnosticReport Profile for Report and Note exchange
--
-- FHIR Resources: DiagnosticReport, ImagingStudy
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: CREATE DIAGNOSTIC REPORTS TABLE
-- ============================================================================
-- Stores clinical test reports and diagnostic imaging reports
-- FHIR Resource: DiagnosticReport

CREATE TABLE IF NOT EXISTS diagnostic_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,

  -- Report identification
  report_type VARCHAR(100) NOT NULL, -- 'imaging', 'pathology', 'cardiology', 'radiology', 'lab-panel', 'pulmonary', 'other'
  category VARCHAR(100) NOT NULL, -- 'LAB', 'RAD', 'CARD', 'PATH', 'MB' (microbiology), etc.

  -- Report status (USCDI Required)
  status VARCHAR(50) NOT NULL DEFAULT 'final', -- 'registered', 'partial', 'preliminary', 'final', 'amended', 'corrected', 'appended', 'cancelled', 'entered-in-error'

  -- Report coding (LOINC codes for report types)
  loinc_code VARCHAR(20), -- LOINC code for report type
  loinc_display VARCHAR(255), -- Human-readable LOINC description

  -- Clinical context
  clinical_question TEXT, -- Reason for test (e.g., "Evaluate shoulder pain")
  diagnostic_codes TEXT[], -- ICD-10 codes for diagnoses found in report

  -- Report date/time (USCDI Required)
  effective_date_time TIMESTAMPTZ NOT NULL, -- When test was performed
  issued_date_time TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When report was issued

  -- Performing organization (USCDI Required)
  performing_org_name VARCHAR(255), -- Organization that performed test
  performing_org_id VARCHAR(100), -- NPI or other identifier
  performing_org_address TEXT,

  -- Report content
  report_title VARCHAR(255) NOT NULL, -- Title of report (e.g., "MRI Right Shoulder")
  findings TEXT, -- Clinical findings / impressions
  conclusion TEXT, -- Radiologist/pathologist conclusion
  recommendations TEXT, -- Clinical recommendations
  full_report_text TEXT, -- Complete report narrative

  -- Results (link to observations)
  -- Individual test results stored in observations table
  -- This table links to those observations
  result_observation_ids UUID[], -- Array of observation IDs

  -- Images/Media (link to media_attachments)
  media_attachment_ids UUID[], -- Array of media attachment IDs (PDFs, DICOM images, etc.)

  -- Ordering provider
  ordered_by UUID REFERENCES users(id), -- Internal clinician who ordered
  ordered_by_external VARCHAR(255), -- External provider name if ordered externally

  -- Interpreting provider
  interpreted_by VARCHAR(255), -- Radiologist, pathologist, etc.
  interpreted_by_npi VARCHAR(20), -- NPI of interpreter

  -- Notes
  notes TEXT,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  CONSTRAINT fk_diagnostic_report_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_diagnostic_report_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_diagnostic_report_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT check_diagnostic_report_status CHECK (status IN ('registered', 'partial', 'preliminary', 'final', 'amended', 'corrected', 'appended', 'cancelled', 'entered-in-error')),
  CONSTRAINT check_diagnostic_report_type CHECK (report_type IN ('imaging', 'pathology', 'cardiology', 'radiology', 'lab-panel', 'pulmonary', 'other'))
);

CREATE INDEX idx_diagnostic_reports_patient ON diagnostic_reports(patient_id);
CREATE INDEX idx_diagnostic_reports_organization ON diagnostic_reports(organization_id);
CREATE INDEX idx_diagnostic_reports_encounter ON diagnostic_reports(encounter_id);
CREATE INDEX idx_diagnostic_reports_status ON diagnostic_reports(status);
CREATE INDEX idx_diagnostic_reports_category ON diagnostic_reports(category);
CREATE INDEX idx_diagnostic_reports_report_type ON diagnostic_reports(report_type);
CREATE INDEX idx_diagnostic_reports_effective_date ON diagnostic_reports(effective_date_time);

COMMENT ON TABLE diagnostic_reports IS 'Clinical test and diagnostic imaging reports. USCDI v3 Data Class #3 (Clinical Tests) and #4 (Diagnostic Imaging). US Core DiagnosticReport Profile. Stores radiology reports, pathology reports, cardiology reports, and other diagnostic test results.';
COMMENT ON COLUMN diagnostic_reports.status IS 'Report status. USCDI v3 required. FHIR: DiagnosticReport.status';
COMMENT ON COLUMN diagnostic_reports.category IS 'Report category. FHIR: DiagnosticReport.category (ValueSet: Diagnostic Service Section Codes)';
COMMENT ON COLUMN diagnostic_reports.loinc_code IS 'LOINC code for report type. FHIR: DiagnosticReport.code';
COMMENT ON COLUMN diagnostic_reports.effective_date_time IS 'When test was performed. USCDI v3 required. FHIR: DiagnosticReport.effectiveDateTime';
COMMENT ON COLUMN diagnostic_reports.performing_org_name IS 'Organization that performed test. USCDI v3 required. FHIR: DiagnosticReport.performer';
COMMENT ON COLUMN diagnostic_reports.full_report_text IS 'Complete narrative report. FHIR: DiagnosticReport.presentedForm (base64 encoded) or DiagnosticReport.conclusion';

-- ============================================================================
-- STEP 2: CREATE IMAGING STUDIES TABLE
-- ============================================================================
-- Stores DICOM imaging study metadata
-- FHIR Resource: ImagingStudy

CREATE TABLE IF NOT EXISTS imaging_studies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,
  diagnostic_report_id UUID REFERENCES diagnostic_reports(id) ON DELETE SET NULL,

  -- Study identification
  study_instance_uid VARCHAR(255) UNIQUE, -- DICOM Study Instance UID
  accession_number VARCHAR(100), -- Radiology accession number

  -- Modality (USCDI Required)
  modality VARCHAR(50) NOT NULL, -- 'MR', 'CT', 'XR', 'US', 'DX', 'CR', 'NM', 'PT', 'MG', etc.
  modality_display VARCHAR(100), -- Human-readable modality (e.g., "MRI", "CT Scan", "X-Ray")

  -- Study date/time (USCDI Required)
  study_date_time TIMESTAMPTZ NOT NULL,

  -- Body part examined
  body_site VARCHAR(100), -- Body part (e.g., 'shoulder', 'knee', 'lumbar-spine')
  body_site_code VARCHAR(50), -- SNOMED CT body site code
  laterality VARCHAR(20), -- 'left', 'right', 'bilateral'

  -- Study description
  study_description VARCHAR(255), -- Description of study (e.g., "MRI Right Shoulder without contrast")

  -- Number of series and instances
  number_of_series INTEGER, -- Number of series in study
  number_of_instances INTEGER, -- Total number of images

  -- Referring physician
  referring_physician VARCHAR(255),
  referring_physician_npi VARCHAR(20),

  -- Performing organization
  performing_org_name VARCHAR(255),
  performing_org_id VARCHAR(100),

  -- PACS/Image storage
  pacs_url TEXT, -- URL to PACS viewer (if available)
  dicom_files_location TEXT, -- S3 bucket or file path

  -- Notes
  notes TEXT,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_imaging_study_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_imaging_study_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_imaging_study_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_imaging_study_diagnostic_report FOREIGN KEY (diagnostic_report_id) REFERENCES diagnostic_reports(id)
);

CREATE INDEX idx_imaging_studies_patient ON imaging_studies(patient_id);
CREATE INDEX idx_imaging_studies_organization ON imaging_studies(organization_id);
CREATE INDEX idx_imaging_studies_encounter ON imaging_studies(encounter_id);
CREATE INDEX idx_imaging_studies_diagnostic_report ON imaging_studies(diagnostic_report_id);
CREATE INDEX idx_imaging_studies_modality ON imaging_studies(modality);
CREATE INDEX idx_imaging_studies_study_date ON imaging_studies(study_date_time);
CREATE INDEX idx_imaging_studies_body_site ON imaging_studies(body_site);

COMMENT ON TABLE imaging_studies IS 'DICOM imaging study metadata. USCDI v3 Data Class #4 (Diagnostic Imaging). FHIR ImagingStudy resource. Links to PACS systems and stores imaging study details (modality, body site, accession number).';
COMMENT ON COLUMN imaging_studies.study_instance_uid IS 'DICOM Study Instance UID. Unique identifier for imaging study. FHIR: ImagingStudy.identifier';
COMMENT ON COLUMN imaging_studies.modality IS 'Imaging modality. USCDI v3 required. FHIR: ImagingStudy.modality (ValueSet: DICOM Modality Codes)';
COMMENT ON COLUMN imaging_studies.study_date_time IS 'When imaging was performed. USCDI v3 required. FHIR: ImagingStudy.started';
COMMENT ON COLUMN imaging_studies.pacs_url IS 'URL to view images in PACS system (if available)';

-- ============================================================================
-- STEP 3: CREATE IMAGING SERIES TABLE
-- ============================================================================
-- DICOM series within an imaging study

CREATE TABLE IF NOT EXISTS imaging_series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imaging_study_id UUID NOT NULL REFERENCES imaging_studies(id) ON DELETE CASCADE,

  -- Series identification
  series_instance_uid VARCHAR(255) UNIQUE, -- DICOM Series Instance UID
  series_number INTEGER, -- Series number within study

  -- Modality
  modality VARCHAR(50) NOT NULL,

  -- Series description
  series_description VARCHAR(255),

  -- Body part
  body_site VARCHAR(100),
  laterality VARCHAR(20),

  -- Number of instances (images)
  number_of_instances INTEGER,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_imaging_series_study FOREIGN KEY (imaging_study_id) REFERENCES imaging_studies(id)
);

CREATE INDEX idx_imaging_series_study ON imaging_series(imaging_study_id);

COMMENT ON TABLE imaging_series IS 'DICOM imaging series within a study. FHIR: ImagingStudy.series. One study can have multiple series (e.g., T1, T2, STIR sequences in an MRI).';

-- ============================================================================
-- STEP 4: COMMON LOINC CODES FOR DIAGNOSTIC REPORTS (REFERENCE)
-- ============================================================================
-- Reference for common report LOINC codes

-- Radiology Reports:
--   Chest X-Ray: 36643-5 (Chest X-ray Report)
--   MRI Brain: 24590-2 (MRI Brain Report)
--   CT Chest: 30752-7 (CT Chest Report)

-- Cardiology:
--   EKG: 11524-6 (EKG Report)
--   Echocardiogram: 18752-6 (Echocardiography study)
--   Stress Test: 18108-1 (Exercise stress test study)

-- Pulmonary:
--   Pulmonary Function Tests: 11700-2 (Pulmonary function study)

-- Pathology:
--   Surgical Pathology: 11526-1 (Pathology Study)

-- Lab Panels:
--   Comprehensive Metabolic Panel: 24323-8 (CMP panel)
--   Complete Blood Count: 58410-2 (CBC panel)

-- ============================================================================
-- STEP 5: COMMON DICOM MODALITY CODES (REFERENCE)
-- ============================================================================
-- Reference for common DICOM modality codes

-- Modality Codes (ValueSet: DICOM Modality):
--   CR - Computed Radiography (X-Ray)
--   CT - Computed Tomography
--   DX - Digital Radiography (X-Ray)
--   MG - Mammography
--   MR - Magnetic Resonance (MRI)
--   NM - Nuclear Medicine
--   PT - Positron Emission Tomography (PET)
--   US - Ultrasound
--   XA - X-Ray Angiography

-- ============================================================================
-- STEP 6: VERIFICATION
-- ============================================================================

DO $$
BEGIN
  -- Check that diagnostic_reports table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'diagnostic_reports') THEN
    RAISE EXCEPTION 'Migration 013 failed: diagnostic_reports table not created';
  END IF;

  -- Check that imaging_studies table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'imaging_studies') THEN
    RAISE EXCEPTION 'Migration 013 failed: imaging_studies table not created';
  END IF;

  -- Check that imaging_series table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'imaging_series') THEN
    RAISE EXCEPTION 'Migration 013 failed: imaging_series table not created';
  END IF;

  RAISE NOTICE 'Migration 013 verification: Clinical tests and diagnostic imaging structures created successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 013
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Create DiagnosticReportTypes and DiagnosticReportRepository
--    - Methods: create(), findByPatient(), findByType(), findRecent()
-- 2. Create ImagingStudyTypes and ImagingStudyRepository
--    - Methods: create(), findByPatient(), findByModality(), linkToPACS()
-- 3. Create ImagingSeriesTypes and ImagingSeriesRepository
-- 4. Update GraphQL schema:
--    - Add DiagnosticReport type
--    - Add ImagingStudy type
--    - Add queries: diagnosticReport(id), diagnosticReports(patientId), imagingStudy(id)
--    - Add mutations: createDiagnosticReport, createImagingStudy
-- 5. Create Zod validation schemas for diagnostic reports and imaging studies
-- 6. Update frontend:
--    - DiagnosticReportsPage to view all patient reports
--    - CreateDiagnosticReportModal for entering external reports
--    - ImagingStudyViewer for DICOM image viewing (integrate with PACS or use Cornerstone.js)
--    - Upload PDF reports to media_attachments
--    - Timeline view showing all clinical tests and imaging chronologically
-- 7. Integration considerations:
--    - HL7 v2 ORU (Observation Result) messages for lab reports
--    - HL7 v2 ORF (Observation Result - Radiology) for imaging reports
--    - FHIR DiagnosticReport resources
--    - DICOMweb for PACS integration (WADO-RS, QIDO-RS, STOW-RS)
--    - IHE profiles: XDS-I (Cross-Enterprise Document Sharing for Imaging)
