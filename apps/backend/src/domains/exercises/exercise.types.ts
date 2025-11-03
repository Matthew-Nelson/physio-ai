/**
 * Exercise Domain Types
 *
 * Types for therapeutic exercise library domain.
 * Handles exercise library with shared and organization-specific exercises.
 */

/**
 * Exercise category enum
 */
export enum ExerciseCategory {
  STRENGTH = 'strength',
  FLEXIBILITY = 'flexibility',
  BALANCE = 'balance',
  CARDIO = 'cardio',
  OTHER = 'other',
}

/**
 * Exercise difficulty level enum
 */
export enum DifficultyLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
}

/**
 * Movement type enum
 */
export enum MovementType {
  SINGLE_JOINT = 'single_joint',
  COMPOUND = 'compound',
  FUNCTIONAL = 'functional',
}

/**
 * Exercise domain entity (camelCase for application layer)
 */
export interface Exercise {
  id: string;
  organizationId?: string; // null = shared library
  name: string;
  description?: string;
  category: ExerciseCategory;
  joint?: string;
  movement?: string;
  movementType?: MovementType;
  bodyPart: string;
  difficultyLevel: DifficultyLevel;
  equipmentNeeded?: string[];
  instructions: string[];
  precautions?: string[];
  contraindications?: string[];
  durationMinutes?: number;
  isShared: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Database representation (snake_case)
 */
export interface DbExercise {
  id: string;
  organization_id?: string;
  name: string;
  description?: string;
  category: ExerciseCategory;
  joint?: string;
  movement?: string;
  movement_type?: MovementType;
  body_part: string;
  difficulty_level: DifficultyLevel;
  equipment_needed?: string[];
  instructions: string[];
  precautions?: string[];
  contraindications?: string[];
  duration_minutes?: number;
  is_shared: boolean;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Input for creating a new exercise
 */
export interface CreateExerciseInput {
  name: string;
  description?: string;
  category: ExerciseCategory;
  joint?: string;
  movement?: string;
  movementType?: MovementType;
  bodyPart: string;
  difficultyLevel: DifficultyLevel;
  equipmentNeeded?: string[];
  instructions: string[];
  precautions?: string[];
  contraindications?: string[];
  durationMinutes?: number;
  isShared?: boolean;
}

/**
 * Input for updating an existing exercise
 */
export interface UpdateExerciseInput {
  name?: string;
  description?: string;
  category?: ExerciseCategory;
  joint?: string;
  movement?: string;
  movementType?: MovementType;
  bodyPart?: string;
  difficultyLevel?: DifficultyLevel;
  equipmentNeeded?: string[];
  instructions?: string[];
  precautions?: string[];
  contraindications?: string[];
  durationMinutes?: number;
}
