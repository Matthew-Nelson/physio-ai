-- ============================================
-- Add Cases/Episodes of Care
-- Date: 2025-10-19
-- Description: Track distinct episodes of care per diagnosis
-- ============================================

-- ============================================
-- TABLE: Cases (Episodes of Care)
-- ============================================
CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Links
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  assigned_clinician_id UUID REFERENCES users(id),
  
  -- Case Identification
  case_number VARCHAR(50) UNIQUE,  -- e.g., "ACL-2024-001", "THR-2024-002"
  
  -- Clinical
  diagnosis TEXT NOT NULL,          -- Primary diagnosis (e.g., "Post-op ACL repair", "Frozen shoulder")
  icd_10_code VARCHAR(20),         -- ICD-10 code for insurance (e.g., "S83.511A")
  chief_complaint TEXT,             -- Patient's main complaint
  injury_date DATE,                 -- When injury/condition started
  
  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CLOSED', 'ON_HOLD')),
  
  -- Timeline
  start_date DATE NOT NULL,         -- Case opened date
  end_date DATE,                    -- Case closed date
  expected_duration_weeks INT,      -- Expected treatment duration
  
  -- Goals & Outcomes
  patient_goals TEXT,               -- What patient wants to achieve
  functional_goals TEXT,            -- Clinical functional goals
  discharge_summary TEXT,           -- Summary when case closed
  outcome_status VARCHAR(50),       -- 'GOALS_MET', 'PARTIAL', 'REFERRED', etc.
  
  -- Insurance & Authorization
  insurance_authorization VARCHAR(100),
  authorized_visits INT,
  visits_used INT DEFAULT 0,
  insurance_case_id VARCHAR(100),  -- External insurance system ID
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  closed_by UUID REFERENCES users(id),
  closed_at TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_cases_patient ON cases(patient_id);
CREATE INDEX idx_cases_organization ON cases(organization_id);
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_clinician ON cases(assigned_clinician_id);
CREATE INDEX idx_cases_number ON cases(case_number);
CREATE INDEX idx_cases_active ON cases(patient_id, status) WHERE status = 'ACTIVE';

-- ============================================
-- Add case_id to Related Tables
-- ============================================

-- Appointments linked to cases
ALTER TABLE appointments ADD COLUMN case_id UUID REFERENCES cases(id);
CREATE INDEX idx_appointments_case ON appointments(case_id);

-- ROM Sessions linked to cases (specific measurements for diagnosis)
ALTER TABLE rom_sessions ADD COLUMN case_id UUID REFERENCES cases(id);
CREATE INDEX idx_rom_sessions_case ON rom_sessions(case_id);

-- Exercise Prescriptions linked to cases (treatment plans for diagnosis)
ALTER TABLE exercise_prescriptions ADD COLUMN case_id UUID REFERENCES cases(id);
CREATE INDEX idx_prescriptions_case ON exercise_prescriptions(case_id);

-- ============================================
-- Success Message
-- ============================================
DO $$
BEGIN
  RAISE NOTICE '✅ Cases table added successfully!';
  RAISE NOTICE '   - cases table created';
  RAISE NOTICE '   - case_id added to appointments, rom_sessions, exercise_prescriptions';
  RAISE NOTICE '   - Indexes created for performance';
  RAISE NOTICE '   - Ready for episode-of-care tracking!';
END $$;

