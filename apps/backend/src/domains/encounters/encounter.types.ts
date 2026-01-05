/**
 * Encounter Types
 *
 * USCDI v3 Data Class #5 (Encounter Information)
 * US Core Encounter Profile
 *
 * Clinical encounters/visits with SOAP notes, timing, location, and discharge disposition.
 *
 * Status Flow (enc2-001):
 *   planned → arrived → in_progress → needs_documentation → completed
 *                                   ↘ completed (if documented during visit)
 *   Any non-completed → cancelled
 */

/**
 * Encounter status values
 * - planned: Scheduled but not yet started
 * - arrived: Patient checked in, waiting
 * - in_progress: Clinician actively seeing patient
 * - needs_documentation: Patient left, notes not yet complete
 * - completed: Fully documented and signed
 * - cancelled: Cancelled with reason
 */
export type EncounterStatus =
  | 'planned'
  | 'arrived'
  | 'in_progress'
  | 'needs_documentation'
  | 'completed'
  | 'cancelled';

/**
 * Documentation status for SOAP notes
 * - draft: Notes being written
 * - complete: All sections filled but not signed
 * - signed: Legally signed, SOAP becomes read-only
 */
export type DocumentationStatus = 'draft' | 'complete' | 'signed';

/**
 * Cancellation reason codes
 */
export type CancellationReason =
  | 'no_show'
  | 'patient_cancelled'
  | 'clinic_cancelled'
  | 'patient_left'
  | 'other';

/**
 * Note type for documentation classification (enc3-001)
 * - initial_evaluation: First visit, comprehensive baseline
 * - daily_note: Standard treatment session (default)
 * - progress_note: Periodic re-evaluation (Medicare: every 10 visits)
 * - re_evaluation: Formal re-assessment
 * - discharge_summary: Final note when closing a case
 */
export type NoteType =
  | 'initial_evaluation'
  | 'daily_note'
  | 'progress_note'
  | 're_evaluation'
  | 'discharge_summary';

/**
 * Amendment record for post-signature corrections
 * HIPAA requirement: Amendments are additive only, never modify original
 */
export interface EncounterAmendment {
  id: string;
  timestamp: string; // ISO 8601
  authorId: string;
  reason: string;
  content: string;
}

/**
 * Domain entity (camelCase)
 */
export interface Encounter {
  id: string;
  organizationId: string;
  patientId: string;

  // Encounter classification
  encounterClass: 'outpatient' | 'telehealth' | 'homeHealth';
  encounterType?: string; // 'initial-evaluation', 'follow-up', 'discharge', 'missed-appointment'
  noteType: NoteType; // Documentation type (enc3-001)
  status: EncounterStatus;

  // Timing
  periodStart: string; // ISO 8601 timestamp
  periodEnd?: string; // ISO 8601 timestamp

  // Location (USCDI Required)
  locationId?: string;
  serviceType?: string; // 'PT', 'OT', etc.

  // Discharge Disposition (USCDI Required)
  dischargeDisposition?: string;
  dischargeDispositionCode?: string; // ValueSet: NUBC Discharge Disposition

  // SOAP Note (clinical documentation)
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;

  // Documentation tracking (enc2-001)
  documentationStatus: DocumentationStatus;
  signedAt?: string; // ISO 8601 timestamp
  signedBy?: string;

  // Cancellation tracking (enc2-001)
  cancellationReason?: CancellationReason;
  cancellationNotes?: string;
  cancelledAt?: string; // ISO 8601 timestamp
  cancelledBy?: string;

  // Amendments (enc2-001) - HIPAA: additive only
  amendments: EncounterAmendment[];

  // Linkages
  appointmentId?: string;
  caseId?: string;

  // Metadata
  createdBy: string;
  createdAt: string; // ISO 8601 timestamp
  updatedAt: string; // ISO 8601 timestamp
}

/**
 * Database row (snake_case)
 */
export interface DbEncounter {
  id: string;
  organization_id: string;
  patient_id: string;

  // Encounter classification
  encounter_class: string;
  encounter_type: string | null;
  note_type: string; // Documentation type (enc3-001)
  status: string;

  // Timing
  period_start: Date;
  period_end: Date | null;

  // Location
  location_id: string | null;
  service_type: string | null;

  // Discharge Disposition
  discharge_disposition: string | null;
  discharge_disposition_code: string | null;

  // SOAP Note
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;

  // Documentation tracking (enc2-001)
  documentation_status: string;
  signed_at: Date | null;
  signed_by: string | null;

  // Cancellation tracking (enc2-001)
  cancellation_reason: string | null;
  cancellation_notes: string | null;
  cancelled_at: Date | null;
  cancelled_by: string | null;

  // Amendments (enc2-001)
  amendments: EncounterAmendment[] | null;

  // Linkages
  appointment_id: string | null;
  case_id: string | null;

  // Metadata
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Input for creating encounter
 */
export interface CreateEncounterInput {
  patientId: string;
  encounterClass: 'outpatient' | 'telehealth' | 'homeHealth';
  encounterType?: string;
  noteType?: NoteType; // Defaults to 'daily_note' (enc3-001)
  status?: EncounterStatus;
  periodStart: string; // ISO 8601 timestamp
  periodEnd?: string;
  locationId?: string;
  serviceType?: string;
  dischargeDisposition?: string;
  dischargeDispositionCode?: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  appointmentId?: string;
  caseId?: string;
}

/**
 * Input for updating encounter
 */
export interface UpdateEncounterInput {
  encounterClass?: 'outpatient' | 'telehealth' | 'homeHealth';
  encounterType?: string;
  noteType?: NoteType; // (enc3-001)
  status?: EncounterStatus;
  periodStart?: string;
  periodEnd?: string;
  locationId?: string;
  serviceType?: string;
  dischargeDisposition?: string;
  dischargeDispositionCode?: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  documentationStatus?: DocumentationStatus;
  appointmentId?: string;
  caseId?: string;
}

/**
 * Input for cancelling encounter
 */
export interface CancelEncounterInput {
  reason: CancellationReason;
  notes?: string;
}

/**
 * Input for adding amendment
 */
export interface AddAmendmentInput {
  reason: string;
  content: string;
}

/**
 * Filter options for encounter queries
 */
export interface EncounterFilters {
  patientId?: string;
  status?: EncounterStatus;
  encounterClass?: 'outpatient' | 'telehealth' | 'homeHealth';
  noteType?: NoteType; // (enc3-001)
  locationId?: string;
  caseId?: string;
  clinicianId?: string;
  documentationStatus?: DocumentationStatus;
  startDate?: string; // ISO 8601 date
  endDate?: string; // ISO 8601 date
  limit?: number;
}
