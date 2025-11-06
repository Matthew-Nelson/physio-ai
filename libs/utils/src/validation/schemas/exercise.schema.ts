/**
 * Exercise Validation Schemas
 *
 * Zod schemas for exercise library-related inputs.
 * These provide runtime validation for exercise creation and management.
 */

import { z } from 'zod';
import { nonEmptyString, optionalPositiveInt } from '../validators/common.js';

/**
 * Enum for exercise categories
 */
export const ExerciseCategoryEnum = z.enum(['STRENGTH', 'FLEXIBILITY', 'BALANCE', 'CARDIO', 'OTHER']);

/**
 * Enum for movement complexity types
 */
export const MovementTypeEnum = z.enum(['SINGLE_JOINT', 'COMPOUND', 'FUNCTIONAL']);

/**
 * Enum for exercise difficulty levels
 */
export const DifficultyLevelEnum = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

/**
 * Schema for createExercise mutation
 * Validates exercise creation with enums and instruction arrays
 */
export const CreateExerciseSchema = z.object({
  name: nonEmptyString('Exercise name', 200),
  description: z.string().max(1000).optional(),
  category: ExerciseCategoryEnum,
  joint: z.string().max(100).optional(),
  movement: z.string().max(200).optional(),
  movementType: MovementTypeEnum.optional(),
  bodyPart: nonEmptyString('Body part', 100),
  difficultyLevel: DifficultyLevelEnum,
  equipmentNeeded: z.array(z.string().max(100)).optional(),
  instructions: z.array(z.string().trim().min(1).max(500)).min(1, 'At least one instruction is required'),
  precautions: z.array(z.string().max(500)).optional(),
  contraindications: z.array(z.string().max(500)).optional(),
  durationMinutes: optionalPositiveInt('Duration'),
  isShared: z.boolean().optional(),
});

/**
 * Schema for updateExercise mutation
 * Validates partial exercise updates
 */
export const UpdateExerciseSchema = CreateExerciseSchema.partial();

// Export inferred types
export type CreateExerciseInput = z.infer<typeof CreateExerciseSchema>;
export type UpdateExerciseInput = z.infer<typeof UpdateExerciseSchema>;
