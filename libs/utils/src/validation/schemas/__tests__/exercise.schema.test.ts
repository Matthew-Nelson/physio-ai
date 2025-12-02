/**
 * Exercise Schema Tests
 *
 * Aligned with GraphQL schema which uses UPPERCASE enums.
 */

import { describe, it, expect } from '@jest/globals';
import {
  ExerciseCategoryEnum,
  DifficultyLevelEnum,
  CreateExerciseSchema,
  UpdateExerciseSchema,
} from '../exercise.schema';

describe('ExerciseCategoryEnum', () => {
  it('should accept STRENGTH category', () => {
    expect(() => ExerciseCategoryEnum.parse('STRENGTH')).not.toThrow();
  });

  it('should accept FLEXIBILITY category', () => {
    expect(() => ExerciseCategoryEnum.parse('FLEXIBILITY')).not.toThrow();
  });

  it('should accept BALANCE category', () => {
    expect(() => ExerciseCategoryEnum.parse('BALANCE')).not.toThrow();
  });

  it('should accept CARDIO category', () => {
    expect(() => ExerciseCategoryEnum.parse('CARDIO')).not.toThrow();
  });

  it('should accept OTHER category', () => {
    expect(() => ExerciseCategoryEnum.parse('OTHER')).not.toThrow();
  });

  it('should reject invalid category', () => {
    expect(() => ExerciseCategoryEnum.parse('INVALID')).toThrow();
  });

  it('should reject lowercase category', () => {
    expect(() => ExerciseCategoryEnum.parse('strength')).toThrow();
  });
});

describe('DifficultyLevelEnum', () => {
  it('should accept BEGINNER level', () => {
    expect(() => DifficultyLevelEnum.parse('BEGINNER')).not.toThrow();
  });

  it('should accept INTERMEDIATE level', () => {
    expect(() => DifficultyLevelEnum.parse('INTERMEDIATE')).not.toThrow();
  });

  it('should accept ADVANCED level', () => {
    expect(() => DifficultyLevelEnum.parse('ADVANCED')).not.toThrow();
  });

  it('should reject invalid difficulty level', () => {
    expect(() => DifficultyLevelEnum.parse('EXPERT')).toThrow();
  });

  it('should reject lowercase difficulty level', () => {
    expect(() => DifficultyLevelEnum.parse('beginner')).toThrow();
  });
});

describe('CreateExerciseSchema', () => {
  const validInput = {
    name: 'Shoulder Press',
    category: 'STRENGTH' as const,  // category is required
  };

  it('should accept minimal valid exercise', () => {
    expect(() => CreateExerciseSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid exercise with all fields', () => {
    const fullInput = {
      ...validInput,
      description: 'A compound upper body exercise',
      bodyPart: 'shoulders',
      muscleGroups: ['deltoids', 'triceps'],
      difficultyLevel: 'INTERMEDIATE' as const,
      instructions: 'Stand with feet shoulder-width apart. Press weights overhead. Lower with control.',
      precautions: 'Avoid if shoulder pain present',
      contraindications: 'Rotator cuff injury',
      videoUrl: 'https://example.com/video.mp4',
      imageUrl: 'https://example.com/image.jpg',
      demonstrationMediaId: '123e4567-e89b-12d3-a456-426614174000',
      isShared: true,
    };
    expect(() => CreateExerciseSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing name', () => {
    expect(() => CreateExerciseSchema.parse({ category: 'STRENGTH' })).toThrow();
  });

  it('should reject missing category', () => {
    expect(() => CreateExerciseSchema.parse({ name: 'Test Exercise' })).toThrow();
  });

  it('should reject name that is too long', () => {
    const input = { ...validInput, name: 'a'.repeat(256) };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid category', () => {
    const input = { name: 'Test', category: 'INVALID' };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid difficulty level', () => {
    const input = { ...validInput, difficultyLevel: 'EXPERT' };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject description that is too long', () => {
    const input = { ...validInput, description: 'a'.repeat(5001) };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject instructions that are too long', () => {
    const input = { ...validInput, instructions: 'a'.repeat(10001) };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid videoUrl format', () => {
    const input = { ...validInput, videoUrl: 'not-a-url' };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid imageUrl format', () => {
    const input = { ...validInput, imageUrl: 'not-a-url' };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should accept empty string for videoUrl', () => {
    const input = { ...validInput, videoUrl: '' };
    expect(() => CreateExerciseSchema.parse(input)).not.toThrow();
  });

  it('should accept empty string for imageUrl', () => {
    const input = { ...validInput, imageUrl: '' };
    expect(() => CreateExerciseSchema.parse(input)).not.toThrow();
  });

  it('should reject invalid demonstrationMediaId format', () => {
    const input = { ...validInput, demonstrationMediaId: 'not-a-uuid' };
    expect(() => CreateExerciseSchema.parse(input)).toThrow('Invalid ID format');
  });

  it('should accept muscleGroups as array of strings', () => {
    const input = { ...validInput, muscleGroups: ['deltoids', 'triceps', 'core'] };
    expect(() => CreateExerciseSchema.parse(input)).not.toThrow();
  });
});

describe('UpdateExerciseSchema', () => {
  it('should accept partial updates', () => {
    expect(() => UpdateExerciseSchema.parse({ name: 'Updated Name' })).not.toThrow();
  });

  it('should accept category update', () => {
    expect(() => UpdateExerciseSchema.parse({ category: 'FLEXIBILITY' })).not.toThrow();
  });

  it('should accept difficultyLevel update', () => {
    expect(() => UpdateExerciseSchema.parse({ difficultyLevel: 'ADVANCED' })).not.toThrow();
  });

  it('should accept instructions update', () => {
    expect(() =>
      UpdateExerciseSchema.parse({ instructions: 'Updated step-by-step instructions' })
    ).not.toThrow();
  });

  it('should accept empty object (no updates)', () => {
    expect(() => UpdateExerciseSchema.parse({})).not.toThrow();
  });

  it('should reject invalid category in update', () => {
    expect(() => UpdateExerciseSchema.parse({ category: 'INVALID' })).toThrow();
  });

  it('should reject invalid difficulty level in update', () => {
    expect(() => UpdateExerciseSchema.parse({ difficultyLevel: 'EXPERT' })).toThrow();
  });
});
