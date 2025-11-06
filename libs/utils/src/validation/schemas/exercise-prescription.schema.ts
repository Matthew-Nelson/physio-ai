/**
 * Exercise Prescription Validation Schemas
 *
 * Zod schemas for exercise prescription-related inputs.
 * These provide runtime validation for treatment plan and exercise assignment data.
 */

import { z } from 'zod';
import { date, uuid, nonEmptyString, nonNegativeInt, optionalPositiveInt } from '../validators/common.js';

/**
 * Enum for exercise intensity levels
 * Values match database storage (lowercase)
 */
export const IntensityEnum = z.enum(['low', 'moderate', 'high']);

/**
 * Enum for prescription status
 * Values match database storage (lowercase)
 */
export const PrescriptionStatusEnum = z.enum(['active', 'completed', 'cancelled']);

/**
 * Schema for createExercisePrescription mutation
 * Validates prescription creation with date range validation
 */
export const CreateExercisePrescriptionSchema = z
  .object({
    patientId: uuid,
    caseId: uuid.optional(),
    prescriptionName: nonEmptyString('Prescription name', 200),
    startDate: date,
    endDate: date.optional(),
    frequencyPerWeek: z
      .number()
      .int()
      .min(1, 'Frequency per week must be at least 1')
      .max(7, 'Frequency per week cannot exceed 7'),
    notes: z.string().max(2000).optional(),
  })
  .refine(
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
 * Validates partial updates with status enum
 */
export const UpdateExercisePrescriptionSchema = CreateExercisePrescriptionSchema.partial()
  .omit({ patientId: true })
  .extend({
    status: PrescriptionStatusEnum.optional(),
  });

/**
 * Schema for addPrescribedExercise mutation
 * Validates exercise addition with conditional custom exercise validation
 */
export const AddPrescribedExerciseSchema = z
  .object({
    prescriptionId: uuid,
    exerciseId: uuid.optional(),
    customExerciseName: z.string().trim().max(200).optional(),
    customExerciseDescription: z.string().max(1000).optional(),
    customExerciseInstructions: z.array(z.string().max(500)).optional(),
    sets: optionalPositiveInt('Sets'),
    reps: optionalPositiveInt('Reps'),
    durationSeconds: optionalPositiveInt('Duration'),
    restSeconds: optionalPositiveInt('Rest'),
    intensity: IntensityEnum.optional(),
    clinicianNotes: z.string().max(1000).optional(),
    progressionNotes: z.string().max(1000).optional(),
    orderIndex: nonNegativeInt('Order index'),
  })
  .refine(
    (data: { exerciseId?: string; customExerciseName?: string }) => {
      // Must have either exerciseId OR customExerciseName
      return data.exerciseId || data.customExerciseName;
    },
    {
      message: 'Either exerciseId or customExerciseName must be provided',
      path: ['exerciseId'],
    }
  )
  .refine(
    (data: { customExerciseName?: string; customExerciseInstructions?: string[] }) => {
      // If customExerciseName provided, customExerciseInstructions is required
      if (data.customExerciseName) {
        return data.customExerciseInstructions && data.customExerciseInstructions.length > 0;
      }
      return true;
    },
    {
      message: 'Custom exercise instructions are required when using a custom exercise',
      path: ['customExerciseInstructions'],
    }
  );

/**
 * Schema for updatePrescribedExercise mutation
 * Validates partial updates to prescribed exercises
 */
export const UpdatePrescribedExerciseSchema = AddPrescribedExerciseSchema.partial().omit({
  prescriptionId: true,
  orderIndex: true,
}).extend({
  orderIndex: nonNegativeInt('Order index').optional(),
});

// Export inferred types
export type CreateExercisePrescriptionInput = z.infer<typeof CreateExercisePrescriptionSchema>;
export type UpdateExercisePrescriptionInput = z.infer<typeof UpdateExercisePrescriptionSchema>;
export type AddPrescribedExerciseInput = z.infer<typeof AddPrescribedExerciseSchema>;
export type UpdatePrescribedExerciseInput = z.infer<typeof UpdatePrescribedExerciseSchema>;
