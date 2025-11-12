/**
 * Case Domain Types
 *
 * Types for episodes of care (cases) domain.
 * Handles case tracking, status management, and insurance authorization.
 */

/**
 * Case status enum (lowercase to match DB CHECK constraint)
 */
export enum CaseStatus {
  ACTIVE = 'active',
  ON_HOLD = 'on-hold',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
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
  organizationId: string;
  patientId: string;

  // Case details
  caseName: string;
  chiefComplaint?: string;
  diagnosis?: string;

  // Status
  status: CaseStatus;

  // Dates
  startDate: string; // ISO string
  endDate?: string; // ISO string

  // Insurance (links to coverage table)
  primaryCoverageId?: string;
  authorizationNumber?: string;
  authorizedVisits?: number;
  visitsUsed: number;
  authorizationExpiryDate?: string; // ISO string

  // Clinical goals
  treatmentGoals?: string;

  // Metadata
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  createdBy: string;
  updatedBy?: string;
}

/**
 * Database representation (snake_case) - matches actual cases table schema
 */
export interface DbCase {
  id: string;
  organization_id: string;
  patient_id: string;

  // Case details
  case_name: string;
  chief_complaint: string | null;
  diagnosis: string | null;

  // Status
  status: string;

  // Dates
  start_date: Date;
  end_date: Date | null;

  // Insurance (links to coverage table)
  primary_coverage_id: string | null;
  authorization_number: string | null;
  authorized_visits: number | null;
  visits_used: number;
  authorization_expiry_date: Date | null;

  // Clinical goals
  treatment_goals: string | null;

  // Metadata
  created_at: Date;
  updated_at: Date;
  created_by: string;
  updated_by: string | null;
}

/**
 * Input for creating a new case
 */
export interface CreateCaseInput {
  patientId: string;
  caseName: string; // Required field
  chiefComplaint?: string;
  diagnosis?: string;
  startDate: string; // ISO string for DATE field
  primaryCoverageId?: string;
  authorizationNumber?: string;
  authorizedVisits?: number;
  authorizationExpiryDate?: string; // ISO string for DATE field
  treatmentGoals?: string;
}

/**
 * Input for updating an existing case
 */
export interface UpdateCaseInput {
  caseName?: string;
  chiefComplaint?: string;
  diagnosis?: string;
  status?: CaseStatus;
  endDate?: string; // ISO string for DATE field
  primaryCoverageId?: string;
  authorizationNumber?: string;
  authorizedVisits?: number;
  visitsUsed?: number;
  authorizationExpiryDate?: string; // ISO string for DATE field
  treatmentGoals?: string;
}
