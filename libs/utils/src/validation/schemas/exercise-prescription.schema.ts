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
export const IntensityEnum = z.enum(['low', 'moderate', 'high', 'max']);

/**
 * Enum for resistance units
 * Values match database storage (lowercase)
 */
export const ResistanceUnitEnum = z.enum(['lbs', 'kg', 'band-color', 'body-weight']);

/**
 * Enum for prescription status
 * Values match database storage (lowercase)
 */
export const PrescriptionStatusEnum = z.enum(['active', 'completed', 'discontinued', 'on-hold']);

/**
 * Schema for createExercisePrescription mutation
 * Validates prescription creation with date range validation
 */
export const CreateExercisePrescriptionSchema = z
  .object({
    patientId: uuid,
    caseId: uuid.optional(),
    encounterId: uuid.optional(),
    name: nonEmptyString('Prescription name', 255),
    description: z.string().max(2000).optional(),
    startDate: date,
    endDate: date.optional(),
    frequency: z.string().max(100).optional(),
    durationWeeks: z.number().int().min(1).max(52).optional(),
    generalInstructions: z.string().max(5000).optional(),
    totalSessionsTarget: z.number().int().min(1).optional(),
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
 * Validates exercise addition to a prescription
 */
export const AddPrescribedExerciseSchema = z.object({
  prescriptionId: uuid,
  exerciseId: uuid,
  sets: optionalPositiveInt('Sets'),
  repetitions: optionalPositiveInt('Repetitions'),
  holdDurationSeconds: optionalPositiveInt('Hold duration'),
  restDurationSeconds: optionalPositiveInt('Rest duration'),
  resistanceAmount: z.number().min(0).optional(),
  resistanceUnit: ResistanceUnitEnum.optional(),
  intensityLevel: IntensityEnum.optional(),
  progressionNotes: z.string().max(2000).optional(),
  exerciseOrder: nonNegativeInt('Exercise order').optional(),
});

/**
 * Schema for updatePrescribedExercise mutation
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
