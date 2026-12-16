/**
 * Exercise Prescription Validation Schemas
 *
 * Zod schemas for exercise prescription-related inputs.
 * Aligned with GraphQL exercise-prescription.schema.ts and database schema.
 * These provide runtime validation for treatment plan and exercise assignment data.
 */

import { z } from 'zod';
import { date, uuid, nonEmptyString, nonNegativeInt, optionalPositiveInt } from '../validators/common.js';

/**
 * Enum for exercise intensity levels
 * Values match GraphQL ExerciseIntensity enum (UPPERCASE)
 */
export const IntensityEnum = z.enum(['LOW', 'MODERATE', 'HIGH']);

/**
 * Enum for resistance units
 * Values match database storage (lowercase)
 */
export const ResistanceUnitEnum = z.enum(['lbs', 'kg', 'band-color', 'body-weight']);

/**
 * Enum for prescription status
 * Values match GraphQL PrescriptionStatus enum (UPPERCASE)
 */
export const PrescriptionStatusEnum = z.enum(['ACTIVE', 'COMPLETED', 'DISCONTINUED', 'ON_HOLD']);

// Kept separate from CreateExercisePrescriptionSchema because zod refuses .partial() on a schema that has refinements.
const ExercisePrescriptionFields = z.object({
  patientId: uuid,
  caseId: uuid.optional(),
  encounterId: uuid.optional(),
  prescriptionName: nonEmptyString('Prescription name', 255),
  description: z.string().max(2000).optional(),
  startDate: date,
  endDate: date.optional(),
  frequency: z.string().max(100).optional(),
  durationWeeks: z.number().int().min(1).max(52).optional(),
  frequencyPerWeek: z.number().int().min(1).max(21).optional(),
  generalInstructions: z.string().max(5000).optional(),
  notes: z.string().max(5000).optional(),
  totalSessionsTarget: z.number().int().min(1).optional(),
});

/**
 * Schema for createExercisePrescription mutation
 * Aligned with GraphQL CreateExercisePrescriptionInput
 * Validates prescription creation with date range validation
 */
export const CreateExercisePrescriptionSchema = ExercisePrescriptionFields.refine(
  (data: { startDate: string; endDate?: string }) => {
    if (data.endDate) {
      return new Date(data.endDate) >= new Date(data.startDate);
    }
    return true;
  },
  {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  }
);

/**
 * Schema for updateExercisePrescription mutation
 * Aligned with GraphQL UpdateExercisePrescriptionInput
 * Validates partial updates with status enum
 */
export const UpdateExercisePrescriptionSchema = ExercisePrescriptionFields.partial()
  .omit({ patientId: true })
  .extend({
    status: PrescriptionStatusEnum.optional(),
  });

/**
 * Schema for addPrescribedExercise mutation
 * Aligned with GraphQL AddPrescribedExerciseInput
 * Validates exercise addition to a prescription
 * Note: exerciseId is optional to support custom exercises
 */
export const AddPrescribedExerciseSchema = z.object({
  prescriptionId: uuid,
  exerciseId: uuid.optional(), // Optional for custom exercises
  // Custom exercise fields (used when exerciseId is not provided)
  customExerciseName: z.string().max(255).optional(),
  customExerciseDescription: z.string().max(2000).optional(),
  customExerciseInstructions: z.array(z.string().max(1000)).optional(),
  // Prescription parameters
  sets: optionalPositiveInt('Sets'),
  reps: optionalPositiveInt('Reps'),
  durationSeconds: optionalPositiveInt('Duration'),
  restSeconds: optionalPositiveInt('Rest'),
  intensity: IntensityEnum.optional(),
  // Notes
  clinicianNotes: z.string().max(2000).optional(),
  progressionNotes: z.string().max(2000).optional(),
  // Order
  orderIndex: nonNegativeInt('Order index'),
});

/**
 * Schema for updatePrescribedExercise mutation
 * Aligned with GraphQL UpdatePrescribedExerciseInput
 * Validates partial updates to prescribed exercises
 */
export const UpdatePrescribedExerciseSchema = AddPrescribedExerciseSchema.partial().omit({
  prescriptionId: true,
});

// Export inferred types
export type CreateExercisePrescriptionInput = z.infer<typeof CreateExercisePrescriptionSchema>;
export type UpdateExercisePrescriptionInput = z.infer<typeof UpdateExercisePrescriptionSchema>;
export type AddPrescribedExerciseInput = z.infer<typeof AddPrescribedExerciseSchema>;
export type UpdatePrescribedExerciseInput = z.infer<typeof UpdatePrescribedExerciseSchema>;
