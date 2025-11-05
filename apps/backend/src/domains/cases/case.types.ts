/**
 * Case Domain Types
 *
 * Types for episodes of care (cases) domain.
 * Handles case tracking, status management, and insurance authorization.
 */

/**
 * Case status enum
 */
export enum CaseStatus {
  ACTIVE = 'ACTIVE',
  CLOSED = 'CLOSED',
  ON_HOLD = 'ON_HOLD',
}

/**
 * Case outcome status enum
 */
export enum CaseOutcomeStatus {
  GOALS_MET = 'GOALS_MET',
  PARTIAL = 'PARTIAL',
  REFERRED = 'REFERRED',
  DISCHARGED = 'DISCHARGED',
  PATIENT_DISCONTINUED = 'PATIENT_DISCONTINUED',
}

/**
 * Case domain entity (camelCase for application layer)
 */
export interface Case {
  id: string;
  patientId: string;
  organizationId: string;
  assignedClinicianId?: string;

  // Case identification
  caseNumber?: string;

  // Clinical
  diagnosis: string;
  icd10Code?: string;
  chiefComplaint?: string;
  injuryDate?: string;

  // Status
  status: CaseStatus;

  // Timeline
  startDate: string;
  endDate?: string;
  expectedDurationWeeks?: number;

  // Goals & Outcomes
  patientGoals?: string;
  functionalGoals?: string;
  dischargeSummary?: string;
  outcomeStatus?: CaseOutcomeStatus;

  // Insurance & Authorization
  insuranceAuthorization?: string;
  authorizedVisits?: number;
  visitsUsed: number;
  insuranceCaseId?: string;

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  closedBy?: string;
  closedAt?: string;
}

/**
 * Database representation (snake_case)
 */
export interface DbCase {
  id: string;
  patient_id: string;
  organization_id: string;
  assigned_clinician_id?: string;

  // Case identification
  case_number?: string;

  // Clinical
  diagnosis: string;
  icd_10_code?: string;
  chief_complaint?: string;
  injury_date?: string;

  // Status
  status: CaseStatus;

  // Timeline
  start_date: string;
  end_date?: string;
  expected_duration_weeks?: number;

  // Goals & Outcomes
  patient_goals?: string;
  functional_goals?: string;
  discharge_summary?: string;
  outcome_status?: CaseOutcomeStatus;

  // Insurance & Authorization
  insurance_authorization?: string;
  authorized_visits?: number;
  visits_used: number;
  insurance_case_id?: string;

  // Audit
  created_at: Date;
  updated_at: Date;
  created_by: string;
  closed_by?: string;
  closed_at?: Date;
}

/**
 * Input for creating a new case
 */
export interface CreateCaseInput {
  patientId: string;
  assignedClinicianId?: string;
  caseNumber?: string;
  diagnosis: string;
  icd10Code?: string;
  chiefComplaint?: string;
  injuryDate?: string;
  startDate: string;
  expectedDurationWeeks?: number;
  patientGoals?: string;
  functionalGoals?: string;
  insuranceAuthorization?: string;
  authorizedVisits?: number;
  insuranceCaseId?: string;
}

/**
 * Input for updating an existing case
 */
export interface UpdateCaseInput {
  assignedClinicianId?: string;
  caseNumber?: string;
  diagnosis?: string;
  icd10Code?: string;
  chiefComplaint?: string;
  injuryDate?: string;
  status?: CaseStatus;
  endDate?: string;
  expectedDurationWeeks?: number;
  patientGoals?: string;
  functionalGoals?: string;
  dischargeSummary?: string;
  outcomeStatus?: CaseOutcomeStatus;
  insuranceAuthorization?: string;
  authorizedVisits?: number;
  visitsUsed?: number;
  insuranceCaseId?: string;
}
