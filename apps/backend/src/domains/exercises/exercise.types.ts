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
  bodyPart?: string;
  muscleGroups?: string[];
  difficultyLevel?: DifficultyLevel;
  instructions?: string;
  precautions?: string;
  contraindications?: string;
  videoUrl?: string;
  imageUrl?: string;
  demonstrationMediaId?: string;
  isShared: boolean;
  isActive: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Database representation (snake_case)
 */
export interface DbExercise {
  id: string;
  organization_id: string | null;
  name: string;
  description: string | null;
  category: string | null;
  body_part: string | null;
  muscle_groups: string[] | null;
  difficulty_level: string | null;
  instructions: string | null;
  precautions: string | null;
  contraindications: string | null;
  video_url: string | null;
  image_url: string | null;
  demonstration_media_id: string | null;
  is_shared: boolean;
  is_active: boolean;
  created_by: string | null;
  updated_by: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Input for creating a new exercise
 * Uses UPPERCASE string literals to match GraphQL schema
 */
export interface CreateExerciseInput {
  name: string;
  description?: string;
  category: 'STRENGTH' | 'FLEXIBILITY' | 'BALANCE' | 'CARDIO' | 'OTHER';
  bodyPart?: string;
  muscleGroups?: string[];
  difficultyLevel?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  instructions?: string;
  precautions?: string;
  contraindications?: string;
  videoUrl?: string;
  imageUrl?: string;
  demonstrationMediaId?: string;
  isShared?: boolean;
}

/**
 * Input for updating an existing exercise
 * Uses UPPERCASE string literals to match GraphQL schema
 */
export interface UpdateExerciseInput {
  name?: string;
  description?: string;
  category?: 'STRENGTH' | 'FLEXIBILITY' | 'BALANCE' | 'CARDIO' | 'OTHER';
  bodyPart?: string;
  muscleGroups?: string[];
  difficultyLevel?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  instructions?: string;
  precautions?: string;
  contraindications?: string;
  videoUrl?: string;
  imageUrl?: string;
  demonstrationMediaId?: string;
  isActive?: boolean;
}
