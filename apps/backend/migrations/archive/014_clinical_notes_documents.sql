-- ============================================================================
-- Migration 014: Clinical Notes & Documents
-- Date: 2025-11-09
-- Description: Add USCDI v3 Clinical Notes and Documentation structures
--
-- USCDI v3 Data Class #2: Clinical Notes
-- Elements: Consultation Note, Discharge Summary, History & Physical, Progress Note,
--           Imaging Narrative, Laboratory Report Narrative, Pathology Report Narrative,
--           Procedure Note
--
-- US Core Profiles:
--   - US Core DocumentReference Profile
--   - US Core Clinical Notes Profiles (various note types)
--
-- FHIR Resource: DocumentReference
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: CREATE CLINICAL DOCUMENTS TABLE
-- ============================================================================
-- Stores clinical notes and documents
-- FHIR Resource: DocumentReference

CREATE TABLE IF NOT EXISTS clinical_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,

  -- Document identification
  document_type VARCHAR(100) NOT NULL, -- Type of clinical note/document
  category VARCHAR(100) NOT NULL, -- 'clinical-note', 'summary', 'report', 'consent', 'order', 'other'

  -- Document status (USCDI Required)
  status VARCHAR(50) NOT NULL DEFAULT 'current', -- 'current', 'superseded', 'entered-in-error'

  -- Document coding (LOINC codes for document types)
  loinc_code VARCHAR(20) NOT NULL, -- LOINC code for document type
  loinc_display VARCHAR(255), -- Human-readable LOINC description

  -- Document title and description
  title VARCHAR(255) NOT NULL, -- Title of document (e.g., "Physical Therapy Initial Evaluation")
  description TEXT, -- Brief description

  -- Document date/time (USCDI Required)
  document_date_time TIMESTAMPTZ NOT NULL, -- When document was created/signed
  service_date_time TIMESTAMPTZ, -- Date/time of service documented (may differ from document creation)

  -- Author (USCDI Required)
  author_id UUID REFERENCES users(id), -- Internal clinician author
  author_name VARCHAR(255), -- External author name if applicable
  author_npi VARCHAR(20), -- NPI of external author

  -- Authenticator (who verified/signed the document)
  authenticator_id UUID REFERENCES users(id),
  authenticated_date_time TIMESTAMPTZ,

  -- Document content
  content_type VARCHAR(100) NOT NULL, -- 'text/plain', 'text/html', 'application/pdf', 'text/xml'
  content_text TEXT, -- Plain text or HTML content
  content_base64 TEXT, -- Base64 encoded content for PDFs, images, etc.

  -- Media attachment (link to media_attachments for large files)
  media_attachment_id UUID, -- Reference to media_attachments table

  -- Related resources
  related_document_ids UUID[], -- Array of related document IDs
  related_encounter_ids UUID[], -- Array of related encounter IDs

  -- Security and confidentiality
  confidentiality VARCHAR(50) DEFAULT 'N', -- 'N' (normal), 'R' (restricted), 'V' (very restricted)

  -- Notes and comments
  notes TEXT,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  CONSTRAINT fk_clinical_document_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_clinical_document_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_clinical_document_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_clinical_document_author FOREIGN KEY (author_id) REFERENCES users(id),
  CONSTRAINT fk_clinical_document_authenticator FOREIGN KEY (authenticator_id) REFERENCES users(id),
  CONSTRAINT check_clinical_document_status CHECK (status IN ('current', 'superseded', 'entered-in-error')),
  CONSTRAINT check_clinical_document_category CHECK (category IN ('clinical-note', 'summary', 'report', 'consent', 'order', 'other')),
  CONSTRAINT check_clinical_document_confidentiality CHECK (confidentiality IN ('N', 'R', 'V'))
);

CREATE INDEX idx_clinical_documents_patient ON clinical_documents(patient_id);
CREATE INDEX idx_clinical_documents_organization ON clinical_documents(organization_id);
CREATE INDEX idx_clinical_documents_encounter ON clinical_documents(encounter_id);
CREATE INDEX idx_clinical_documents_document_type ON clinical_documents(document_type);
CREATE INDEX idx_clinical_documents_category ON clinical_documents(category);
CREATE INDEX idx_clinical_documents_status ON clinical_documents(status);
CREATE INDEX idx_clinical_documents_document_date ON clinical_documents(document_date_time);
CREATE INDEX idx_clinical_documents_author ON clinical_documents(author_id);
CREATE INDEX idx_clinical_documents_loinc ON clinical_documents(loinc_code);

COMMENT ON TABLE clinical_documents IS 'Clinical notes and documents. USCDI v3 Data Class #2 (Clinical Notes). US Core DocumentReference Profile. Stores progress notes, consultation notes, discharge summaries, H&P, procedure notes, imaging narratives, lab narratives, pathology narratives.';
COMMENT ON COLUMN clinical_documents.status IS 'Document status. USCDI v3 required. FHIR: DocumentReference.docStatus';
COMMENT ON COLUMN clinical_documents.loinc_code IS 'LOINC code for document type. USCDI v3 required. FHIR: DocumentReference.type';
COMMENT ON COLUMN clinical_documents.document_date_time IS 'When document was created. USCDI v3 required. FHIR: DocumentReference.date';
COMMENT ON COLUMN clinical_documents.author_id IS 'Document author. USCDI v3 required. FHIR: DocumentReference.author';
COMMENT ON COLUMN clinical_documents.content_type IS 'MIME type of content. FHIR: DocumentReference.content.attachment.contentType';
COMMENT ON COLUMN clinical_documents.content_text IS 'Document text content. FHIR: DocumentReference.content.attachment.data (for text)';
COMMENT ON COLUMN clinical_documents.confidentiality IS 'Document confidentiality level. FHIR: DocumentReference.securityLabel';

-- ============================================================================
-- STEP 2: COMMON LOINC CODES FOR CLINICAL NOTES (REFERENCE)
-- ============================================================================
-- USCDI v3 Data Class #2: Clinical Notes

-- REQUIRED Clinical Notes (USCDI v3):
--   Consultation Note: 11488-4 (Consultation note)
--   Discharge Summary: 18842-5 (Discharge summary)
--   History & Physical: 34117-2 (History and physical note)
--   Imaging Narrative: 18748-4 (Diagnostic imaging study)
--   Laboratory Report Narrative: 11502-2 (Laboratory report)
--   Pathology Report Narrative: 11526-1 (Pathology study)
--   Procedure Note: 28570-0 (Procedure note)
--   Progress Note: 11506-3 (Progress note)

-- Additional common notes for Physical Therapy:
--   PT Initial Evaluation: 64297-5 (Physical therapy Initial evaluation note)
--   PT Progress Note: 11505-5 (Physical therapy Progress note)
--   PT Discharge Summary: 28615-3 (Physical therapy Discharge summary)
--   OT Initial Evaluation: 64285-0 (Occupational therapy Initial evaluation note)
--   Plan of Care: 18776-5 (Plan of care note)

-- ============================================================================
-- STEP 3: CREATE DOCUMENT TEMPLATES TABLE (OPTIONAL)
-- ============================================================================
-- Templates for common document types (helps standardize clinical documentation)

CREATE TABLE IF NOT EXISTS document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Template identification
  template_name VARCHAR(255) NOT NULL,
  document_type VARCHAR(100) NOT NULL, -- Matches document_type in clinical_documents
  loinc_code VARCHAR(20), -- Suggested LOINC code for this template

  -- Template content
  template_html TEXT, -- HTML template with placeholders (e.g., {{patient_name}}, {{date}})
  template_sections JSONB, -- Structured sections (e.g., {"subjective": "", "objective": "", "assessment": "", "plan": ""})

  -- Template metadata
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_document_template_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_document_template_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_document_templates_organization ON document_templates(organization_id);
CREATE INDEX idx_document_templates_document_type ON document_templates(document_type);
CREATE INDEX idx_document_templates_is_active ON document_templates(is_active);

COMMENT ON TABLE document_templates IS 'Templates for clinical documentation. Helps standardize note-taking and ensures completeness. Can include SOAP note templates, evaluation templates, etc.';
COMMENT ON COLUMN document_templates.template_html IS 'HTML template with placeholders for dynamic content (patient name, date, etc.)';
COMMENT ON COLUMN document_templates.template_sections IS 'Structured template sections (e.g., SOAP format, H&P format)';

-- ============================================================================
-- STEP 4: INSERT DEFAULT TEMPLATES FOR PHYSICAL THERAPY
-- ============================================================================
-- Create default PT evaluation and progress note templates

INSERT INTO document_templates (
  organization_id,
  template_name,
  document_type,
  loinc_code,
  template_sections
)
SELECT
  o.id,
  'Physical Therapy Initial Evaluation',
  'pt-initial-eval',
  '64297-5',
  jsonb_build_object(
    'patient_history', jsonb_build_object('label', 'Patient History', 'placeholder', 'Chief complaint, history of present illness, past medical/surgical history, medications, allergies'),
    'subjective', jsonb_build_object('label', 'Subjective', 'placeholder', 'Patient reported symptoms, functional limitations, goals'),
    'objective', jsonb_build_object('label', 'Objective', 'placeholder', 'Observation, palpation, ROM, strength, special tests, gait analysis, functional mobility'),
    'assessment', jsonb_build_object('label', 'Assessment', 'placeholder', 'Diagnosis, impairments, functional limitations, prognosis, rehab potential'),
    'plan', jsonb_build_object('label', 'Plan', 'placeholder', 'Treatment plan, frequency, duration, goals, patient education')
  )
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM document_templates
  WHERE document_type = 'pt-initial-eval'
)
LIMIT 1;

INSERT INTO document_templates (
  organization_id,
  template_name,
  document_type,
  loinc_code,
  template_sections
)
SELECT
  o.id,
  'Physical Therapy Progress Note (SOAP)',
  'pt-progress-note',
  '11505-5',
  jsonb_build_object(
    'subjective', jsonb_build_object('label', 'Subjective', 'placeholder', 'Patient reported changes, symptoms, functional status'),
    'objective', jsonb_build_object('label', 'Objective', 'placeholder', 'Interventions provided, response to treatment, measurements, observations'),
    'assessment', jsonb_build_object('label', 'Assessment', 'placeholder', 'Progress toward goals, response to treatment, barriers to progress'),
    'plan', jsonb_build_object('label', 'Plan', 'placeholder', 'Continue current plan, modifications, patient education, discharge planning')
  )
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM document_templates
  WHERE document_type = 'pt-progress-note'
)
LIMIT 1;

-- ============================================================================
-- STEP 5: CREATE VIEW FOR RECENT CLINICAL NOTES
-- ============================================================================
-- Convenient view for recent notes by patient

CREATE OR REPLACE VIEW recent_clinical_notes AS
SELECT
  cd.id,
  cd.patient_id,
  cd.encounter_id,
  cd.document_type,
  cd.title,
  cd.loinc_code,
  cd.loinc_display,
  cd.document_date_time,
  cd.author_id,
  u.first_name || ' ' || u.last_name AS author_name,
  cd.status,
  cd.content_type,
  LENGTH(cd.content_text) AS content_length_chars,
  cd.created_at
FROM clinical_documents cd
LEFT JOIN users u ON cd.author_id = u.id
WHERE cd.status = 'current'
ORDER BY cd.document_date_time DESC;

COMMENT ON VIEW recent_clinical_notes IS 'Recent clinical notes for quick access. Shows current (non-superseded) notes with author information.';

-- ============================================================================
-- STEP 6: UPDATE ENCOUNTERS TABLE COMMENT
-- ============================================================================
-- Reference that encounter SOAP notes can now be formalized as clinical_documents

COMMENT ON TABLE encounters IS 'Clinical encounters/visits. USCDI v3 Data Class #5 (Encounter Information). US Core Encounter Profile. Includes quick SOAP notes (subjective, objective, assessment, plan fields), encounter type, service type, location, discharge disposition, and timing information. For formal clinical documentation, use clinical_documents table with LOINC-coded note types.';

-- ============================================================================
-- STEP 7: VERIFICATION
-- ============================================================================

DO $$
BEGIN
  -- Check that clinical_documents table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'clinical_documents') THEN
    RAISE EXCEPTION 'Migration 014 failed: clinical_documents table not created';
  END IF;

  -- Check that document_templates table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'document_templates') THEN
    RAISE EXCEPTION 'Migration 014 failed: document_templates table not created';
  END IF;

  -- Check that recent_clinical_notes view was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'recent_clinical_notes') THEN
    RAISE EXCEPTION 'Migration 014 failed: recent_clinical_notes view not created';
  END IF;

  RAISE NOTICE 'Migration 014 verification: Clinical notes and documents structures created successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 014
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Create ClinicalDocumentTypes and ClinicalDocumentRepository
--    - Methods: create(), findByPatient(), findByType(), findRecent(), supersede()
-- 2. Create DocumentTemplateTypes and DocumentTemplateRepository
--    - Methods: findByType(), findByOrganization(), renderTemplate()
-- 3. Update GraphQL schema:
--    - Add ClinicalDocument type
--    - Add DocumentTemplate type
--    - Add queries: clinicalDocument(id), clinicalDocuments(patientId), documentTemplates(organizationId)
--    - Add mutations: createClinicalDocument, updateClinicalDocument, supersedeClinicalDocument
-- 4. Create Zod validation schemas for clinical documents
-- 5. Update frontend:
--    - ClinicalNotesPage to view all patient notes
--    - CreateNoteModal with template selection
--    - Rich text editor for note composition (TipTap, Quill, or similar)
--    - Note signing workflow (authenticator flow)
--    - Print/export to PDF functionality
--    - Search notes by keyword
--    - Filter by note type (evaluation, progress, discharge)
-- 6. Clinical documentation features:
--    - Auto-save drafts
--    - Copy-forward from previous notes
--    - Macros/shortcuts for common phrases
--    - Voice-to-text integration
--    - E-signature integration
-- 7. Compliance features:
--    - Audit trail for note changes
--    - Addendum functionality (don't edit, add addendum)
--    - Late entry documentation
--    - Cosignature workflow (for students/residents)
