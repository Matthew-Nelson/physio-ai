-- ============================================================================
-- Migration 015: Orders and Service Requests
-- Date: 2025-11-09
-- Description: Add USCDI v3 Orders and Procedures structures
--
-- USCDI v3 Data Class #13: Procedures
-- Elements: Procedure Code, Procedure Date, Procedure Status, Ordering Provider
--
-- USCDI v3 Data Class #18: Care Team and Preferences (includes referrals)
--
-- US Core Profile: US Core ServiceRequest Profile
-- FHIR Resource: ServiceRequest
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: CREATE SERVICE REQUESTS (ORDERS) TABLE
-- ============================================================================
-- Stores orders for services, procedures, tests, referrals
-- FHIR Resource: ServiceRequest

CREATE TABLE IF NOT EXISTS service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,

  -- Request status (USCDI Required)
  status VARCHAR(50) NOT NULL DEFAULT 'draft', -- 'draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown'

  -- Intent
  intent VARCHAR(50) NOT NULL DEFAULT 'order', -- 'proposal', 'plan', 'directive', 'order', 'original-order', 'reflex-order', 'filler-order', 'instance-order', 'option'

  -- Priority
  priority VARCHAR(50) DEFAULT 'routine', -- 'routine', 'urgent', 'asap', 'stat'

  -- Request category
  category VARCHAR(100) NOT NULL, -- 'laboratory', 'imaging', 'procedure', 'physical-therapy', 'referral', 'medication', 'dme'

  -- Service/Procedure code (USCDI Required)
  code VARCHAR(50) NOT NULL, -- CPT, HCPCS, SNOMED CT, or LOINC code
  code_system VARCHAR(100) NOT NULL, -- 'CPT', 'HCPCS', 'SNOMED-CT', 'LOINC'
  display VARCHAR(255) NOT NULL, -- Human-readable service/procedure name
  description TEXT, -- Detailed description

  -- Body site (if applicable)
  body_site VARCHAR(100),
  body_site_code VARCHAR(50), -- SNOMED CT body site code
  laterality VARCHAR(20), -- 'left', 'right', 'bilateral'

  -- Timing
  occurrence_date_time TIMESTAMPTZ, -- When service should occur (single occurrence)
  occurrence_period_start TIMESTAMPTZ, -- Service period start
  occurrence_period_end TIMESTAMPTZ, -- Service period end
  authored_on TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When order was created

  -- Ordering provider (USCDI Required)
  requester_id UUID REFERENCES users(id), -- Internal clinician who ordered
  requester_name VARCHAR(255), -- External provider name
  requester_npi VARCHAR(20), -- NPI of ordering provider

  -- Performing provider/organization
  performer_type VARCHAR(100), -- Type of performer (e.g., 'radiologist', 'physical-therapist', 'laboratory')
  performer_id UUID REFERENCES users(id), -- Internal performer
  performer_name VARCHAR(255), -- External performer name
  performer_organization VARCHAR(255), -- External organization

  -- Clinical context
  reason_code VARCHAR(50), -- ICD-10 code for reason
  reason_display VARCHAR(255), -- Human-readable reason
  reason_reference_condition_id UUID REFERENCES conditions(id), -- Reference to condition

  -- Supporting documentation
  supporting_info TEXT[], -- Array of additional information
  notes TEXT,

  -- Insurance authorization
  insurance_authorization_number VARCHAR(100),
  insurance_authorization_required BOOLEAN DEFAULT false,

  -- For physical therapy orders specifically
  pt_frequency VARCHAR(50), -- 'daily', '3x/week', '2x/week', etc.
  pt_duration VARCHAR(50), -- '4 weeks', '6 weeks', '8 weeks', etc.
  pt_total_visits_authorized INTEGER, -- Number of visits authorized
  pt_visits_completed INTEGER DEFAULT 0, -- Visits used so far

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id),
  updated_by UUID REFERENCES users(id),

  CONSTRAINT fk_service_request_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_service_request_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_service_request_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  CONSTRAINT fk_service_request_requester FOREIGN KEY (requester_id) REFERENCES users(id),
  CONSTRAINT fk_service_request_performer FOREIGN KEY (performer_id) REFERENCES users(id),
  CONSTRAINT fk_service_request_reason_condition FOREIGN KEY (reason_reference_condition_id) REFERENCES conditions(id),
  CONSTRAINT check_service_request_status CHECK (status IN ('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown')),
  CONSTRAINT check_service_request_intent CHECK (intent IN ('proposal', 'plan', 'directive', 'order', 'original-order', 'reflex-order', 'filler-order', 'instance-order', 'option')),
  CONSTRAINT check_service_request_priority CHECK (priority IN ('routine', 'urgent', 'asap', 'stat')),
  CONSTRAINT check_service_request_category CHECK (category IN ('laboratory', 'imaging', 'procedure', 'physical-therapy', 'referral', 'medication', 'dme', 'other'))
);

CREATE INDEX idx_service_requests_patient ON service_requests(patient_id);
CREATE INDEX idx_service_requests_organization ON service_requests(organization_id);
CREATE INDEX idx_service_requests_encounter ON service_requests(encounter_id);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_service_requests_category ON service_requests(category);
CREATE INDEX idx_service_requests_requester ON service_requests(requester_id);
CREATE INDEX idx_service_requests_performer ON service_requests(performer_id);
CREATE INDEX idx_service_requests_authored_on ON service_requests(authored_on);
CREATE INDEX idx_service_requests_occurrence ON service_requests(occurrence_date_time) WHERE occurrence_date_time IS NOT NULL;

COMMENT ON TABLE service_requests IS 'Service requests and orders. USCDI v3 Data Class #13 (Procedures). US Core ServiceRequest Profile. Includes laboratory orders, imaging orders, procedure orders, physical therapy referrals, specialist referrals, DME orders, medication orders.';
COMMENT ON COLUMN service_requests.status IS 'Order status. USCDI v3 required. FHIR: ServiceRequest.status';
COMMENT ON COLUMN service_requests.code IS 'Service/procedure code. USCDI v3 required. FHIR: ServiceRequest.code (CPT, HCPCS, SNOMED CT, LOINC)';
COMMENT ON COLUMN service_requests.requester_id IS 'Ordering provider. USCDI v3 required. FHIR: ServiceRequest.requester';
COMMENT ON COLUMN service_requests.occurrence_date_time IS 'When service should occur. FHIR: ServiceRequest.occurrenceDateTime';
COMMENT ON COLUMN service_requests.pt_frequency IS 'PT frequency (e.g., 3x/week). Physical therapy specific field.';
COMMENT ON COLUMN service_requests.pt_total_visits_authorized IS 'Total PT visits authorized. Important for insurance compliance.';
COMMENT ON COLUMN service_requests.insurance_authorization_number IS 'Insurance authorization number. Required for many procedures and PT visits.';

-- ============================================================================
-- STEP 2: CREATE PROCEDURE RESULTS TABLE
-- ============================================================================
-- Links procedures to their results (observations, reports)
-- When a ServiceRequest is fulfilled, the results are documented here

CREATE TABLE IF NOT EXISTS procedure_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,

  -- Result type
  result_type VARCHAR(50) NOT NULL, -- 'observation', 'diagnostic-report', 'document', 'medication-administration'

  -- References to result resources
  observation_id UUID REFERENCES observations(id) ON DELETE SET NULL,
  diagnostic_report_id UUID REFERENCES diagnostic_reports(id) ON DELETE SET NULL,
  clinical_document_id UUID REFERENCES clinical_documents(id) ON DELETE SET NULL,

  -- Result summary
  result_summary TEXT, -- Brief summary of result

  -- Performed date
  performed_date_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_procedure_result_service_request FOREIGN KEY (service_request_id) REFERENCES service_requests(id),
  CONSTRAINT fk_procedure_result_observation FOREIGN KEY (observation_id) REFERENCES observations(id),
  CONSTRAINT fk_procedure_result_diagnostic_report FOREIGN KEY (diagnostic_report_id) REFERENCES diagnostic_reports(id),
  CONSTRAINT fk_procedure_result_clinical_document FOREIGN KEY (clinical_document_id) REFERENCES clinical_documents(id),
  CONSTRAINT check_procedure_result_type CHECK (result_type IN ('observation', 'diagnostic-report', 'document', 'medication-administration'))
);

CREATE INDEX idx_procedure_results_service_request ON procedure_results(service_request_id);

COMMENT ON TABLE procedure_results IS 'Links service requests to their results. When an order is fulfilled (lab drawn, imaging performed, procedure completed), the results are linked here. Enables tracking order-to-result workflow.';
COMMENT ON COLUMN procedure_results.result_type IS 'Type of result. Determines which ID column is populated.';

-- ============================================================================
-- STEP 3: COMMON PROCEDURE CODES (REFERENCE)
-- ============================================================================
-- Reference for common procedure codes in physical therapy

-- CPT Codes (Physical Therapy):
--   97110 - Therapeutic exercises
--   97112 - Neuromuscular reeducation
--   97116 - Gait training
--   97140 - Manual therapy
--   97161-97163 - PT Evaluation (low/moderate/high complexity)
--   97164 - PT Re-evaluation
--   97530 - Therapeutic activities
--   97535 - Self-care management training

-- HCPCS Codes (DME):
--   E0730 - TENS unit
--   E0855 - Cervical traction device
--   E0860 - Traction equipment, overdoor
--   L1832 - Knee orthosis
--   L3650 - Shoulder orthosis

-- LOINC Codes (Laboratory Orders):
--   2951-2 - Sodium
--   2823-3 - Potassium
--   2345-7 - Glucose
--   718-7 - Hemoglobin
--   6690-2 - White blood cell count

-- LOINC Codes (Imaging Orders):
--   36643-5 - Chest X-ray
--   30752-7 - CT Chest
--   24590-2 - MRI Brain

-- ============================================================================
-- STEP 4: CREATE VIEW FOR ACTIVE ORDERS
-- ============================================================================
-- Convenient view for active (unfulfilled) orders

CREATE OR REPLACE VIEW active_service_requests AS
SELECT
  sr.id,
  sr.organization_id,
  sr.patient_id,
  sr.encounter_id,
  sr.status,
  sr.priority,
  sr.category,
  sr.code,
  sr.display AS service_description,
  sr.occurrence_date_time,
  sr.authored_on,
  sr.requester_id,
  COALESCE(u.first_name || ' ' || u.last_name, sr.requester_name) AS requester_name,
  sr.pt_frequency,
  sr.pt_total_visits_authorized,
  sr.pt_visits_completed,
  sr.pt_total_visits_authorized - sr.pt_visits_completed AS pt_visits_remaining,
  sr.insurance_authorization_number,
  sr.notes
FROM service_requests sr
LEFT JOIN users u ON sr.requester_id = u.id
WHERE sr.status IN ('draft', 'active')
ORDER BY sr.priority DESC, sr.authored_on DESC;

COMMENT ON VIEW active_service_requests IS 'Active service requests that are draft or active status. Useful for pending orders lists, order tracking dashboards.';

-- ============================================================================
-- STEP 5: CREATE FUNCTION TO UPDATE PT VISIT COUNT
-- ============================================================================
-- Helper function to increment PT visits when encounter is created

CREATE OR REPLACE FUNCTION increment_pt_visits(
  p_service_request_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE service_requests
  SET
    pt_visits_completed = pt_visits_completed + 1,
    updated_at = NOW()
  WHERE id = p_service_request_id
    AND category = 'physical-therapy';
END;
$$;

COMMENT ON FUNCTION increment_pt_visits IS 'Increment PT visits completed counter. Call this when a PT encounter is documented to track visit utilization against authorization.';

-- ============================================================================
-- STEP 6: VERIFICATION
-- ============================================================================

DO $$
BEGIN
  -- Check that service_requests table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'service_requests') THEN
    RAISE EXCEPTION 'Migration 015 failed: service_requests table not created';
  END IF;

  -- Check that procedure_results table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'procedure_results') THEN
    RAISE EXCEPTION 'Migration 015 failed: procedure_results table not created';
  END IF;

  -- Check that active_service_requests view was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'active_service_requests') THEN
    RAISE EXCEPTION 'Migration 015 failed: active_service_requests view not created';
  END IF;

  -- Check that increment_pt_visits function was created
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'increment_pt_visits') THEN
    RAISE EXCEPTION 'Migration 015 failed: increment_pt_visits function not created';
  END IF;

  RAISE NOTICE 'Migration 015 verification: Orders and service requests structures created successfully';
END $$;

COMMIT;

-- ============================================================================
-- END OF MIGRATION 015
-- ============================================================================

-- NEXT STEPS FOR APPLICATION LAYER:
-- 1. Create ServiceRequestTypes and ServiceRequestRepository
--    - Methods: create(), findByPatient(), findActive(), complete(), cancel(), incrementPTVisits()
-- 2. Create ProcedureResultTypes and ProcedureResultRepository
-- 3. Update GraphQL schema:
--    - Add ServiceRequest type
--    - Add ProcedureResult type
--    - Add queries: serviceRequest(id), serviceRequests(patientId), activeOrders(patientId)
--    - Add mutations: createServiceRequest, updateServiceRequest, completeServiceRequest, cancelServiceRequest, incrementPTVisits
-- 4. Create Zod validation schemas for service requests
-- 5. Update frontend:
--    - OrdersPage to view all patient orders
--    - CreateOrderModal for entering new orders
--    - ActiveOrdersWidget for dashboard (shows pending orders)
--    - PT Authorization Tracker (shows visits used vs. authorized)
--    - Order status timeline
--    - Link orders to results (click on imaging order → view imaging report)
-- 6. Integration considerations:
--    - CPOE (Computerized Provider Order Entry) workflow
--    - E-prescribing integration (for medication orders)
--    - Lab/imaging order interfaces (HL7 ORM - Order Message)
--    - Result acknowledgment (HL7 ORU - Observation Result)
--    - Insurance authorization verification
-- 7. Clinical workflow automation:
--    - Auto-create PT service request when patient is admitted
--    - Alert when PT visits are running low (e.g., 2 visits remaining)
--    - Auto-send authorization renewal request to physician
--    - Track orders that don't have results yet (incomplete orders report)
