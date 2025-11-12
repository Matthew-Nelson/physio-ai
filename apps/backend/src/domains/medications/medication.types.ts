/**
 * Medication Domain Types
 *
 * Types for medication management domain (FHIR-aligned).
 * Handles medication lists, prescriptions, and medication reconciliation.
 */

/**
 * Medication status enum
 */
export enum MedicationStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  STOPPED = 'stopped',
  ON_HOLD = 'on-hold',
  INTENDED = 'intended',
}

/**
 * Medication route enum
 */
export enum MedicationRoute {
  ORAL = 'oral',
  TOPICAL = 'topical',
  TRANSDERMAL = 'transdermal',
  INJECTION = 'injection',
  INHALATION = 'inhalation',
  OTHER = 'other',
}

/**
 * Medication domain entity (camelCase for application layer)
 */
export interface Medication {
  id: string;
  organizationId: string;
  patientId: string;

  // Status
  status: MedicationStatus;

  // Medication coding
  rxnormCode?: string;
  rxnormDisplay?: string;
  textDescription: string;

  // Dosage
  dosageText?: string; // Human-readable (e.g., "Take 1 tablet by mouth every 6 hours as needed for pain")
  doseValue?: number;
  doseUnit?: string; // 'tablet', 'mg', 'mL', 'capsule'
  frequencyValue?: number; // e.g., 1 (for "every 6 hours")
  frequencyPeriod?: number; // e.g., 6
  frequencyPeriodUnit?: string; // 'h', 'd', 'wk', 'mo'
  route?: string; // 'oral', 'topical', 'injection', 'inhalation'

  // Dates
  effectiveStartDate?: string;
  effectiveEndDate?: string;

  // Indication (USCDI Required)
  indicationCode?: string;
  indicationText?: string;
  indicationConditionId?: string;

  // Medication Adherence (USCDI Required)
  adherenceStatus?: string;

  // Metadata
  recordedBy: string;
  recordedDate: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Database representation (snake_case)
 */
export interface DbMedication {
  id: string;
  organization_id: string;
  patient_id: string;

  // Status
  status: MedicationStatus;

  // Medication coding
  rxnorm_code?: string;
  rxnorm_display?: string;
  text_description: string;

  // Dosage
  dosage_text?: string;
  dose_value?: number;
  dose_unit?: string;
  frequency_value?: number;
  frequency_period?: number;
  frequency_period_unit?: string;
  route?: string;

  // Dates
  effective_start_date?: Date;
  effective_end_date?: Date;

  // Indication (USCDI Required)
  indication_code?: string;
  indication_text?: string;
  indication_condition_id?: string;

  // Medication Adherence (USCDI Required)
  adherence_status?: string;

  // Metadata
  recorded_by: string;
  recorded_date: Date;
  created_at: Date;
  updated_at: Date;
}

/**
 * Input for creating a new medication
 */
export interface CreateMedicationInput {
  patientId: string;
  textDescription: string;
  rxnormCode?: string;
  rxnormDisplay?: string;
  dosageText?: string;
  doseValue?: number;
  doseUnit?: string;
  frequencyValue?: number;
  frequencyPeriod?: number;
  frequencyPeriodUnit?: string;
  route?: string;
  status?: MedicationStatus;
  effectiveStartDate?: string;
  effectiveEndDate?: string;
  indicationCode?: string;
  indicationText?: string;
  indicationConditionId?: string;
  adherenceStatus?: string;
}

/**
 * Input for updating an existing medication
 */
export interface UpdateMedicationInput {
  textDescription?: string;
  rxnormCode?: string;
  rxnormDisplay?: string;
  dosageText?: string;
  doseValue?: number;
  doseUnit?: string;
  frequencyValue?: number;
  frequencyPeriod?: number;
  frequencyPeriodUnit?: string;
  route?: string;
  status?: MedicationStatus;
  effectiveStartDate?: string;
  effectiveEndDate?: string;
  indicationCode?: string;
  indicationText?: string;
  indicationConditionId?: string;
  adherenceStatus?: string;
}

/**
 * Input for stopping a medication
 */
export interface StopMedicationInput {
  effectiveEndDate?: string; // If not provided, uses today
}
