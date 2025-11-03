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
  CANCELLED = 'cancelled',
}

/**
 * Exercise Intensity Level
 */
export enum ExerciseIntensity {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
}

/**
 * Exercise Prescription Entity (Domain Model)
 */
export interface ExercisePrescription {
  id: string;
  organizationId: string;
  patientId: string;
  clinicianId: string;
  caseId?: string;

  // Prescription details
  prescriptionName: string;
  startDate: string;
  endDate?: string;
  status: PrescriptionStatus;
  frequencyPerWeek: number;
  notes?: string;

  // Audit
  createdAt: string;
  updatedAt: string;
}

/**
 * Database Row (snake_case)
 */
export interface DbExercisePrescription {
  id: string;
  organization_id: string;
  patient_id: string;
  clinician_id: string;
  case_id: string | null;

  prescription_name: string;
  start_date: Date | string;
  end_date: Date | string | null;
  status: string;
  frequency_per_week: number;
  notes: string | null;

  created_at: Date;
  updated_at: Date;
}

/**
 * Prescribed Exercise Entity (Domain Model)
 */
export interface PrescribedExercise {
  id: string;
  prescriptionId: string;
  exerciseId?: string;

  // Free-form exercise details (when exerciseId is null)
  customExerciseName?: string;
  customExerciseDescription?: string;
  customExerciseInstructions?: string[];

  // Prescription parameters
  sets?: number;
  reps?: number;
  durationSeconds?: number;
  restSeconds?: number;
  intensity?: ExerciseIntensity;

  // Clinician notes
  clinicianNotes?: string;
  progressionNotes?: string;

  // Order
  orderIndex: number;

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
}

/**
 * Database Row for Prescribed Exercise (snake_case)
 */
export interface DbPrescribedExercise {
  id: string;
  prescription_id: string;
  exercise_id: string | null;

  custom_exercise_name: string | null;
  custom_exercise_description: string | null;
  custom_exercise_instructions: string[] | null;

  sets: number | null;
  reps: number | null;
  duration_seconds: number | null;
  rest_seconds: number | null;
  intensity: string | null;

  clinician_notes: string | null;
  progression_notes: string | null;

  order_index: number;

  created_at: Date;
  updated_at: Date;
  created_by: string;
  updated_by: string | null;
}

/**
 * Input Types
 */

export interface CreateExercisePrescriptionInput {
  patientId: string;
  caseId?: string;
  prescriptionName: string;
  startDate: string;
  endDate?: string;
  frequencyPerWeek: number;
  notes?: string;
}

export interface UpdateExercisePrescriptionInput {
  prescriptionName?: string;
  endDate?: string;
  frequencyPerWeek?: number;
  notes?: string;
  status?: PrescriptionStatus;
}

export interface AddPrescribedExerciseInput {
  prescriptionId: string;
  exerciseId?: string;

  // Free-form exercise
  customExerciseName?: string;
  customExerciseDescription?: string;
  customExerciseInstructions?: string[];

  // Parameters
  sets?: number;
  reps?: number;
  durationSeconds?: number;
  restSeconds?: number;
  intensity?: ExerciseIntensity;

  // Notes
  clinicianNotes?: string;
  progressionNotes?: string;

  // Order
  orderIndex: number;
}

export interface UpdatePrescribedExerciseInput {
  exerciseId?: string;

  // Free-form exercise
  customExerciseName?: string;
  customExerciseDescription?: string;
  customExerciseInstructions?: string[];

  // Parameters
  sets?: number;
  reps?: number;
  durationSeconds?: number;
  restSeconds?: number;
  intensity?: ExerciseIntensity;

  // Notes
  clinicianNotes?: string;
  progressionNotes?: string;

  // Order
  orderIndex?: number;
}
