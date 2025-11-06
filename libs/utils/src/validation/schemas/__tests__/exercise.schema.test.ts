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
});

describe('MovementTypeEnum', () => {
  it('should accept SINGLE_JOINT type', () => {
    expect(() => MovementTypeEnum.parse('SINGLE_JOINT')).not.toThrow();
  });

  it('should accept COMPOUND type', () => {
    expect(() => MovementTypeEnum.parse('COMPOUND')).not.toThrow();
  });

  it('should accept FUNCTIONAL type', () => {
    expect(() => MovementTypeEnum.parse('FUNCTIONAL')).not.toThrow();
  });

  it('should reject invalid movement type', () => {
    expect(() => MovementTypeEnum.parse('INVALID')).toThrow();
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
});

describe('CreateExerciseSchema', () => {
  const validInput = {
    name: 'Shoulder Press',
    category: 'STRENGTH' as const,
    bodyPart: 'shoulders',
    difficultyLevel: 'INTERMEDIATE' as const,
    instructions: ['Stand with feet shoulder-width apart', 'Press weights overhead'],
  };

  it('should accept valid exercise with all fields', () => {
    const fullInput = {
      ...validInput,
      description: 'A compound upper body exercise',
      joint: 'shoulder',
      movement: 'pressing',
      movementType: 'COMPOUND' as const,
      equipmentNeeded: ['dumbbells', 'bench'],
      precautions: ['Avoid if shoulder pain'],
      contraindications: ['Rotator cuff injury'],
      durationMinutes: 15,
      isShared: true,
    };
    expect(() => CreateExerciseSchema.parse(fullInput)).not.toThrow();
  });

  it('should accept valid exercise with required fields only', () => {
    expect(() => CreateExerciseSchema.parse(validInput)).not.toThrow();
  });

  it('should reject missing name', () => {
    const { name, ...input } = validInput;
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject missing category', () => {
    const { category, ...input } = validInput;
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject missing bodyPart', () => {
    const { bodyPart, ...input } = validInput;
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject missing difficultyLevel', () => {
    const { difficultyLevel, ...input } = validInput;
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject missing instructions', () => {
    const { instructions, ...input } = validInput;
    expect(() => CreateExerciseSchema.parse(input)).toThrow();
  });

  it('should reject empty instructions array', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, instructions: [] })
    ).toThrow('At least one instruction is required');
  });

  it('should reject invalid category enum value', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, category: 'INVALID' })
    ).toThrow();
  });

  it('should reject invalid movementType enum value', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, movementType: 'INVALID' })
    ).toThrow();
  });

  it('should reject invalid difficultyLevel enum value', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, difficultyLevel: 'EXPERT' })
    ).toThrow();
  });

  it('should reject empty name after trim', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, name: '   ' })
    ).toThrow('Exercise name is required');
  });

  it('should reject name exceeding 200 characters', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, name: 'a'.repeat(201) })
    ).toThrow('Exercise name must be 200 characters or less');
  });

  it('should reject description exceeding 1000 characters', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, description: 'a'.repeat(1001) })
    ).toThrow();
  });

  it('should reject equipmentNeeded item exceeding 100 characters', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, equipmentNeeded: ['a'.repeat(101)] })
    ).toThrow();
  });

  it('should reject instruction item exceeding 500 characters', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, instructions: ['a'.repeat(501)] })
    ).toThrow();
  });

  it('should reject precaution item exceeding 500 characters', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, precautions: ['a'.repeat(501)] })
    ).toThrow();
  });

  it('should reject contraindication item exceeding 500 characters', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, contraindications: ['a'.repeat(501)] })
    ).toThrow();
  });

  it('should reject durationMinutes zero or negative', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, durationMinutes: 0 })
    ).toThrow('Duration must be a positive integer');
  });

  it('should accept isShared as boolean', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, isShared: false })
    ).not.toThrow();
  });

  it('should reject isShared non-boolean', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, isShared: 'yes' })
    ).toThrow();
  });

  it('should reject empty bodyPart after trim', () => {
    expect(() =>
      CreateExerciseSchema.parse({ ...validInput, bodyPart: '   ' })
    ).toThrow('Body part is required');
  });
});

describe('UpdateExerciseSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdateExerciseSchema.parse({})).not.toThrow();
  });

  it('should accept partial update with only name', () => {
    expect(() =>
      UpdateExerciseSchema.parse({ name: 'Updated Exercise' })
    ).not.toThrow();
  });

  it('should apply enum validation when fields provided', () => {
    expect(() =>
      UpdateExerciseSchema.parse({ category: 'INVALID' })
    ).toThrow();
  });

  it('should apply array validation when fields provided', () => {
    expect(() =>
      UpdateExerciseSchema.parse({ instructions: [] })
    ).toThrow('At least one instruction is required');
  });

  it('should apply length validation when fields provided', () => {
    expect(() =>
      UpdateExerciseSchema.parse({ name: 'a'.repeat(201) })
    ).toThrow('Exercise name must be 200 characters or less');
  });
});
