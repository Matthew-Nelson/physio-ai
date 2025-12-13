/**
 * Observation Domain Types
 *
 * Type definitions for clinical observations following FHIR Observation resource.
 * Used for ROM measurements, vitals, labs, and other clinical data.
 */

/**
 * Observation status (FHIR-aligned)
 */
export type ObservationStatus =
  | 'registered'
  | 'preliminary'
  | 'final'
  | 'amended'
  | 'corrected'
  | 'cancelled';

/**
 * Interpretation codes (FHIR-aligned)
 */
export type ObservationInterpretation =
  | 'normal'
  | 'abnormal'
  | 'critical'
  | 'high'
  | 'low'
  | 'limited'
  | 'functional'
  | 'severe';

/**
 * Observation entity (domain model)
 */
export interface Observation {
  id: string;
  organizationId: string;
  patientId: string;
  encounterId?: string;

  // Classification
  category: string; // High-level: 'therapy' (ROM), 'vital-signs', 'laboratory'
  observationType: string; // Specific: 'shoulder-flexion', 'blood-pressure', etc.

  // Status
  status: ObservationStatus;

  // Coding (LOINC/SNOMED for interoperability)
  loincCode?: string;
  loincDisplay?: string;
  snomedCode?: string;
  snomedDisplay?: string;
  textDescription?: string;

  // Value (polymorphic - one of these will be populated)
  valueQuantity?: number;
  valueUnit?: string;
  valueString?: string;
  valueBoolean?: boolean;
  valueCode?: string;
  valueCodeDisplay?: string;

  // Reference range (for lab values)
  referenceRangeLow?: number;
  referenceRangeHigh?: number;
  referenceRangeText?: string;

  // Interpretation
  interpretation?: ObservationInterpretation;
  interpretationCode?: string;

  // Body site (for ROM, imaging)
  bodySite?: string;
  bodySiteCode?: string;
  laterality?: 'left' | 'right' | 'bilateral';

  // Timing
  observationDate: string;
  issuedDate?: string;

  // Performer
  performerId?: string;
  performerExternal?: string;

  // Notes
  notes?: string;

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

/**
 * Database observation row (snake_case)
 */
export interface DbObservation {
  id: string;
  organization_id: string;
  patient_id: string;
  encounter_id?: string;

  // Classification
  category: string;
  observation_type: string;

  // Status
  status: ObservationStatus;

  // Coding
  loinc_code?: string;
  loinc_display?: string;
  snomed_code?: string;
  snomed_display?: string;
  text_description?: string;

  // Value (polymorphic)
  value_quantity?: number;
  value_unit?: string;
  value_string?: string;
  value_boolean?: boolean;
  value_code?: string;
  value_code_display?: string;

  // Reference range
  reference_range_low?: number;
  reference_range_high?: number;
  reference_range_text?: string;

  // Interpretation
  interpretation?: ObservationInterpretation;
  interpretation_code?: string;

  // Body site
  body_site?: string;
  body_site_code?: string;
  laterality?: 'left' | 'right' | 'bilateral';

  // Timing
  observation_date: Date;
  issued_date?: Date;

  // Performer
  performer_id?: string;
  performer_external?: string;

  // Notes
  notes?: string;

  // Audit
  created_at: Date;
  updated_at: Date;
  created_by?: string;
}

/**
 * Input for creating an observation
 */
export interface CreateObservationInput {
  patientId: string;
  encounterId?: string;

  // Classification (required)
  category: string;
  observationType: string;

  // Status (defaults to 'final')
  status?: ObservationStatus;

  // Coding
  loincCode?: string;
  loincDisplay?: string;
  snomedCode?: string;
  snomedDisplay?: string;
  textDescription?: string;

  // Value (at least one required for meaningful observation)
  valueQuantity?: number;
  valueUnit?: string;
  valueString?: string;
  valueBoolean?: boolean;
  valueCode?: string;
  valueCodeDisplay?: string;

  // Reference range
  referenceRangeLow?: number;
  referenceRangeHigh?: number;
  referenceRangeText?: string;

  // Interpretation
  interpretation?: ObservationInterpretation;
  interpretationCode?: string;

  // Body site
  bodySite?: string;
  bodySiteCode?: string;
  laterality?: 'left' | 'right' | 'bilateral';

  // Timing
  observationDate: string;

  // Performer
  performerId?: string;
  performerExternal?: string;

  // Notes
  notes?: string;
}

/**
 * Input for updating an observation
 */
export interface UpdateObservationInput {
  status?: ObservationStatus;

  // Value updates
  valueQuantity?: number;
  valueUnit?: string;
  valueString?: string;
  valueBoolean?: boolean;
  valueCode?: string;
  valueCodeDisplay?: string;

  // Interpretation
  interpretation?: ObservationInterpretation;
  interpretationCode?: string;

  // Notes
  notes?: string;
}

/**
 * Input for creating a ROM measurement (convenience type)
 */
export interface CreateROMObservationInput {
  patientId: string;
  encounterId?: string;
  movementType: string; // e.g., 'shoulder-flexion', 'knee-extension'
  angle: number;
  interpretation?: ObservationInterpretation;
  bodySite?: string;
  laterality?: 'left' | 'right' | 'bilateral';
  observationDate: string;
  notes?: string;
}

/**
 * Input for batch creating ROM observations
 */
export interface CreateROMAssessmentInput {
  patientId: string;
  encounterId?: string;
  measurements: CreateROMObservationInput[];
}
