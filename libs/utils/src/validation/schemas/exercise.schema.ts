/**
 * Exercise Validation Schemas
 *
 * Zod schemas for exercise library-related inputs.
 * Aligned with Migration 001 database schema and GraphQL exercise schema.
 * These provide runtime validation for exercise creation and management.
 */

import { z } from 'zod';
import { nonEmptyString, uuid } from '../validators/common.js';

/**
 * Enum for exercise categories
 * Matches GraphQL ExerciseCategory enum (UPPERCASE)
 */
export const ExerciseCategoryEnum = z.enum(['STRENGTH', 'FLEXIBILITY', 'BALANCE', 'CARDIO', 'OTHER']);

/**
 * Enum for exercise difficulty levels
 * Matches GraphQL DifficultyLevel enum (UPPERCASE)
 */
export const DifficultyLevelEnum = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

/**
 * Schema for createExercise mutation
 * Aligned with GraphQL CreateExerciseInput
 * Note: category is REQUIRED in GraphQL schema
 */
export const CreateExerciseSchema = z.object({
  name: nonEmptyString('Exercise name', 255),
  description: z.string().max(5000).optional(),
  category: ExerciseCategoryEnum, // Required in GraphQL
  bodyPart: z.string().max(100).optional(),
  muscleGroups: z.array(z.string().max(100)).optional(),
  difficultyLevel: DifficultyLevelEnum.optional(),
  instructions: z.string().max(10000).optional(),
  precautions: z.string().max(5000).optional(),
  contraindications: z.string().max(5000).optional(),
  videoUrl: z.string().url().optional().or(z.literal('')),
  imageUrl: z.string().url().optional().or(z.literal('')),
  demonstrationMediaId: uuid.optional(),
  isShared: z.boolean().optional(),
});

/**
 * Schema for updateExercise mutation
 * Aligned with GraphQL UpdateExerciseInput
 * All fields optional for partial updates
 */
export const UpdateExerciseSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  description: z.string().max(5000).optional(),
  category: ExerciseCategoryEnum.optional(),
  bodyPart: z.string().max(100).optional(),
  muscleGroups: z.array(z.string().max(100)).optional(),
  difficultyLevel: DifficultyLevelEnum.optional(),
  instructions: z.string().max(10000).optional(),
  precautions: z.string().max(5000).optional(),
  contraindications: z.string().max(5000).optional(),
  videoUrl: z.string().url().optional().or(z.literal('')),
  imageUrl: z.string().url().optional().or(z.literal('')),
  demonstrationMediaId: uuid.optional(),
  isActive: z.boolean().optional(),
});

/**
 * Schema for deleteExercise mutation
 * Validates exercise deletion by ID
 */
export const DeleteExerciseSchema = z.object({
  id: uuid,
});

// Export inferred types
export type CreateExerciseInput = z.infer<typeof CreateExerciseSchema>;
export type UpdateExerciseInput = z.infer<typeof UpdateExerciseSchema>;
export type DeleteExerciseInput = z.infer<typeof DeleteExerciseSchema>;
