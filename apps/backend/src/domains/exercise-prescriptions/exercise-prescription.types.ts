/**
 * Exercise Prescription Domain Types
 *
 * Handles exercise prescriptions and prescribed exercises.
 * A prescription is a treatment plan containing multiple exercises.
 */

/**
 * Prescription Status
 */
export enum PrescriptionStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  DISCONTINUED = 'discontinued',
  ON_HOLD = 'on-hold',
}

/**
 * Exercise Intensity Level
 */
export enum ExerciseIntensity {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  MAX = 'max',
}

/**
 * Resistance Unit
 */
export enum ResistanceUnit {
  LBS = 'lbs',
  KG = 'kg',
  BAND_COLOR = 'band-color',
  BODY_WEIGHT = 'body-weight',
}

/**
 * Exercise Prescription Entity (Domain Model)
 */
export interface ExercisePrescription {
  id: string;
  organizationId: string;
  patientId: string;
  prescribedBy: string;
  caseId?: string;
  encounterId?: string;

  // Prescription details
  prescriptionName: string;
  description?: string;
  startDate: string;
  endDate?: string;
  status: PrescriptionStatus;

  // Schedule
  frequency?: string;
  durationWeeks?: number;

  // Instructions
  generalInstructions?: string;

  // Progress
  completedSessions: number;
  totalSessionsTarget?: number;

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

/**
 * Database Row (snake_case)
 */
export interface DbExercisePrescription {
  id: string;
  organization_id: string;
  patient_id: string;
  prescribed_by: string;
  case_id: string | null;
  encounter_id: string | null;

  name: string;
  description: string | null;
  start_date: Date | string;
  end_date: Date | string | null;
  status: string;

  frequency: string | null;
  duration_weeks: number | null;

  general_instructions: string | null;

  completed_sessions: number;
  total_sessions_target: number | null;

  created_at: Date;
  updated_at: Date;
  created_by: string | null;
}

/**
 * Prescribed Exercise Entity (Domain Model)
 */
export interface PrescribedExercise {
  id: string;
  prescriptionId: string;
  exerciseId: string;

  // Exercise dosage
  sets?: number;
  repetitions?: number;
  holdDurationSeconds?: number;
  restDurationSeconds?: number;

  // Resistance/intensity
  resistanceAmount?: number;
  resistanceUnit?: ResistanceUnit;
  intensityLevel?: ExerciseIntensity;

  // Progression
  progressionNotes?: string;

  // Order
  exerciseOrder?: number;

  // Audit
  createdAt: string;
  updatedAt: string;
}

/**
 * Database Row for Prescribed Exercise (snake_case)
 */
export interface DbPrescribedExercise {
  id: string;
  prescription_id: string;
  exercise_id: string;

  sets: number | null;
  repetitions: number | null;
  hold_duration_seconds: number | null;
  rest_duration_seconds: number | null;

  resistance_amount: number | null;
  resistance_unit: string | null;
  intensity_level: string | null;

  progression_notes: string | null;

  exercise_order: number | null;

  created_at: Date;
  updated_at: Date;
}

/**
 * Input Types
 */

export interface CreateExercisePrescriptionInput {
  patientId: string;
  caseId?: string;
  encounterId?: string;
  prescriptionName: string;
  description?: string;
  startDate: string;
  endDate?: string;
  frequency?: string;
  durationWeeks?: number;
  frequencyPerWeek?: number;
  generalInstructions?: string;
  notes?: string;
  totalSessionsTarget?: number;
}

export interface UpdateExercisePrescriptionInput {
  prescriptionName?: string;
  description?: string;
  endDate?: string;
  frequency?: string;
  durationWeeks?: number;
  frequencyPerWeek?: number;
  generalInstructions?: string;
  notes?: string;
  status?: PrescriptionStatus;
  completedSessions?: number;
  totalSessionsTarget?: number;
}

export interface AddPrescribedExerciseInput {
  prescriptionId: string;
  exerciseId: string;
  sets?: number;
  repetitions?: number;
  holdDurationSeconds?: number;
  restDurationSeconds?: number;
  resistanceAmount?: number;
  resistanceUnit?: ResistanceUnit;
  intensityLevel?: ExerciseIntensity;
  progressionNotes?: string;
  exerciseOrder?: number;
}

export interface UpdatePrescribedExerciseInput {
  exerciseId?: string;
  sets?: number;
  repetitions?: number;
  holdDurationSeconds?: number;
  restDurationSeconds?: number;
  resistanceAmount?: number;
  resistanceUnit?: ResistanceUnit;
  intensityLevel?: ExerciseIntensity;
  progressionNotes?: string;
  exerciseOrder?: number;
}
