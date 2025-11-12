/**
 * Encounter Types
 *
 * USCDI v3 Data Class #5 (Encounter Information)
 * US Core Encounter Profile
 *
 * Clinical encounters/visits with SOAP notes, timing, location, and discharge disposition.
 */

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
  status: 'planned' | 'arrived' | 'in-progress' | 'finished' | 'cancelled';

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
  status?: 'planned' | 'arrived' | 'in-progress' | 'finished' | 'cancelled';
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
  status?: 'planned' | 'arrived' | 'in-progress' | 'finished' | 'cancelled';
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
  appointmentId?: string;
  caseId?: string;
}

/**
 * Filter options for encounter queries
 */
export interface EncounterFilters {
  patientId?: string;
  status?: 'planned' | 'arrived' | 'in-progress' | 'finished' | 'cancelled';
  encounterClass?: 'outpatient' | 'telehealth' | 'homeHealth';
  locationId?: string;
  caseId?: string;
  startDate?: string; // ISO 8601 date
  endDate?: string; // ISO 8601 date
  limit?: number;
}
