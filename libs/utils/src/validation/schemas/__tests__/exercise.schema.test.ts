/**
 * Exercise Schema Tests
 */

import { describe, it, expect } from '@jest/globals';
import {
  ExerciseCategoryEnum,
  MovementTypeEnum,
  DifficultyLevelEnum,
  CreateExerciseSchema,
  UpdateExerciseSchema,
} from '../exercise.schema';

describe('ExerciseCategoryEnum', () => {
  it('should accept strength category', () => {
    expect(() => ExerciseCategoryEnum.parse('strength')).not.toThrow();
  });

  it('should accept flexibility category', () => {
    expect(() => ExerciseCategoryEnum.parse('flexibility')).not.toThrow();
  });

  it('should accept balance category', () => {
    expect(() => ExerciseCategoryEnum.parse('balance')).not.toThrow();
  });

  it('should accept cardio category', () => {
    expect(() => ExerciseCategoryEnum.parse('cardio')).not.toThrow();
  });

  it('should accept other category', () => {
    expect(() => ExerciseCategoryEnum.parse('other')).not.toThrow();
  });

  it('should reject invalid category', () => {
    expect(() => ExerciseCategoryEnum.parse('INVALID')).toThrow();
  });
});

describe('MovementTypeEnum', () => {
  it('should accept single_joint type', () => {
    expect(() => MovementTypeEnum.parse('single_joint')).not.toThrow();
  });

  it('should accept compound type', () => {
    expect(() => MovementTypeEnum.parse('compound')).not.toThrow();
  });

  it('should accept functional type', () => {
    expect(() => MovementTypeEnum.parse('functional')).not.toThrow();
  });

  it('should reject invalid movement type', () => {
    expect(() => MovementTypeEnum.parse('INVALID')).toThrow();
  });
});

describe('DifficultyLevelEnum', () => {
  it('should accept beginner level', () => {
    expect(() => DifficultyLevelEnum.parse('beginner')).not.toThrow();
  });

  it('should accept intermediate level', () => {
    expect(() => DifficultyLevelEnum.parse('intermediate')).not.toThrow();
  });

  it('should accept advanced level', () => {
    expect(() => DifficultyLevelEnum.parse('advanced')).not.toThrow();
  });

  it('should reject invalid difficulty level', () => {
    expect(() => DifficultyLevelEnum.parse('EXPERT')).toThrow();
  });
});

describe('CreateExerciseSchema', () => {
  const validInput = {
    name: 'Shoulder Press',
  };

  it('should accept minimal valid exercise', () => {
    expect(() => CreateExerciseSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid exercise with all fields', () => {
    const fullInput = {
      ...validInput,
      description: 'A compound upper body exercise',
      category: 'strength' as const,
      bodyPart: 'shoulders',
      muscleGroups: ['deltoids', 'triceps'],
      difficultyLevel: 'intermediate' as const,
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
    expect(() => CreateExerciseSchema.parse({})).toThrow();
  });

  it('should reject name that is too long', () => {
    const input = { name: 'a'.repeat(256) };
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid category', () => {
    const input = { ...validInput, category: 'INVALID' };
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
    expect(() => UpdateExerciseSchema.parse({ category: 'flexibility' })).not.toThrow();
  });

  it('should accept difficultyLevel update', () => {
    expect(() => UpdateExerciseSchema.parse({ difficultyLevel: 'advanced' })).not.toThrow();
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
