/**
 * Exercise Prescription Schema Tests
 *
 * Tests for exercise prescription validation schemas.
 * Aligned with GraphQL schema definitions.
 */

import { describe, it, expect } from '@jest/globals';
import {
  IntensityEnum,
  ResistanceUnitEnum,
  PrescriptionStatusEnum,
  CreateExercisePrescriptionSchema,
  UpdateExercisePrescriptionSchema,
  AddPrescribedExerciseSchema,
  UpdatePrescribedExerciseSchema,
} from '../exercise-prescription.schema';

describe('IntensityEnum', () => {
  it('should accept LOW intensity', () => {
    expect(() => IntensityEnum.parse('LOW')).not.toThrow();
  });

  it('should accept MODERATE intensity', () => {
    expect(() => IntensityEnum.parse('MODERATE')).not.toThrow();
  });

  it('should accept HIGH intensity', () => {
    expect(() => IntensityEnum.parse('HIGH')).not.toThrow();
  });

  it('should reject invalid intensity value', () => {
    expect(() => IntensityEnum.parse('EXTREME')).toThrow();
  });

  it('should reject lowercase values', () => {
    expect(() => IntensityEnum.parse('low')).toThrow();
  });
});

describe('ResistanceUnitEnum', () => {
  it('should accept lbs unit', () => {
    expect(() => ResistanceUnitEnum.parse('lbs')).not.toThrow();
  });

  it('should accept kg unit', () => {
    expect(() => ResistanceUnitEnum.parse('kg')).not.toThrow();
  });

  it('should accept band-color unit', () => {
    expect(() => ResistanceUnitEnum.parse('band-color')).not.toThrow();
  });

  it('should accept body-weight unit', () => {
    expect(() => ResistanceUnitEnum.parse('body-weight')).not.toThrow();
  });

  it('should reject invalid resistance unit', () => {
    expect(() => ResistanceUnitEnum.parse('INVALID')).toThrow();
  });
});

describe('PrescriptionStatusEnum', () => {
  it('should accept ACTIVE status', () => {
    expect(() => PrescriptionStatusEnum.parse('ACTIVE')).not.toThrow();
  });

  it('should accept COMPLETED status', () => {
    expect(() => PrescriptionStatusEnum.parse('COMPLETED')).not.toThrow();
  });

  it('should accept DISCONTINUED status', () => {
    expect(() => PrescriptionStatusEnum.parse('DISCONTINUED')).not.toThrow();
  });

  it('should accept ON_HOLD status', () => {
    expect(() => PrescriptionStatusEnum.parse('ON_HOLD')).not.toThrow();
  });

  it('should reject invalid status value', () => {
    expect(() => PrescriptionStatusEnum.parse('PENDING')).toThrow();
  });

  it('should reject lowercase status', () => {
    expect(() => PrescriptionStatusEnum.parse('active')).toThrow();
  });
});

describe('CreateExercisePrescriptionSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    prescriptionName: 'Post-Op Knee Rehab',
    startDate: '2024-01-15',
  };

  it('should accept valid prescription creation', () => {
    expect(() => CreateExercisePrescriptionSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid prescription with all optional fields', () => {
    const fullInput = {
      ...validInput,
      caseId: '223e4567-e89b-12d3-a456-426614174001',
      encounterId: '323e4567-e89b-12d3-a456-426614174002',
      description: 'Progressive strength training program',
      endDate: '2024-03-15',
      frequency: '3x per week',
      durationWeeks: 8,
      frequencyPerWeek: 3,
      generalInstructions: 'Perform all exercises slowly with good form',
      notes: 'Patient prefers morning sessions',
      totalSessionsTarget: 24,
    };
    expect(() => CreateExercisePrescriptionSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject missing prescriptionName', () => {
    const { prescriptionName, ...input } = validInput;
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject missing startDate', () => {
    const { startDate, ...input } = validInput;
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject invalid patientId format', () => {
    const input = { ...validInput, patientId: 'not-a-uuid' };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow('Invalid ID format');
  });

  it('should reject invalid startDate format', () => {
    const input = { ...validInput, startDate: 'not-a-date' };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject endDate before startDate', () => {
    const input = {
      ...validInput,
      startDate: '2024-03-15',
      endDate: '2024-01-15',
    };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow(
      'End date must be on or after start date'
    );
  });

  it('should accept endDate equal to startDate', () => {
    const input = {
      ...validInput,
      startDate: '2024-01-15',
      endDate: '2024-01-15',
    };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).not.toThrow();
  });

  it('should reject durationWeeks less than 1', () => {
    const input = { ...validInput, durationWeeks: 0 };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject durationWeeks greater than 52', () => {
    const input = { ...validInput, durationWeeks: 53 };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject frequencyPerWeek less than 1', () => {
    const input = { ...validInput, frequencyPerWeek: 0 };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject frequencyPerWeek greater than 21', () => {
    const input = { ...validInput, frequencyPerWeek: 22 };
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });
});

describe('UpdateExercisePrescriptionSchema', () => {
  it('should accept partial updates', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ description: 'Updated description' })
    ).not.toThrow();
  });

  it('should accept valid status update', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ status: 'COMPLETED' })
    ).not.toThrow();
  });

  it('should accept prescriptionName update', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ prescriptionName: 'Updated Prescription Name' })
    ).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => UpdateExercisePrescriptionSchema.parse({ status: 'INVALID' })).toThrow();
  });

  it('should not allow patientId update', () => {
    const input = { patientId: '123e4567-e89b-12d3-a456-426614174000' };
    const result = UpdateExercisePrescriptionSchema.safeParse(input);
    expect(result.success && result.data.patientId).toBeUndefined();
  });
});

describe('AddPrescribedExerciseSchema', () => {
  const validInput = {
    prescriptionId: '123e4567-e89b-12d3-a456-426614174000',
    exerciseId: '223e4567-e89b-12d3-a456-426614174001',
    orderIndex: 1,
  };

  it('should accept valid prescribed exercise', () => {
    expect(() => AddPrescribedExerciseSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid prescribed exercise with all fields', () => {
    const fullInput = {
      ...validInput,
      sets: 3,
      reps: 12,
      durationSeconds: 30,
      restSeconds: 60,
      intensity: 'MODERATE' as const,
      clinicianNotes: 'Focus on proper form',
      progressionNotes: 'Increase weight when patient can complete 15 reps',
    };
    expect(() => AddPrescribedExerciseSchema.parse(fullInput)).not.toThrow();
  });

  it('should accept custom exercise without exerciseId', () => {
    const customInput = {
      prescriptionId: '123e4567-e89b-12d3-a456-426614174000',
      customExerciseName: 'Custom Stretch',
      customExerciseDescription: 'A custom stretching exercise',
      customExerciseInstructions: ['Step 1', 'Step 2'],
      orderIndex: 1,
    };
    expect(() => AddPrescribedExerciseSchema.parse(customInput)).not.toThrow();
  });

  it('should reject missing prescriptionId', () => {
    const { prescriptionId, ...input } = validInput;
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject missing orderIndex', () => {
    const { orderIndex, ...input } = validInput;
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid prescriptionId format', () => {
    const input = { ...validInput, prescriptionId: 'not-a-uuid' };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow('Invalid ID format');
  });

  it('should reject invalid exerciseId format', () => {
    const input = { ...validInput, exerciseId: 'not-a-uuid' };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow('Invalid ID format');
  });

  it('should reject sets less than 1', () => {
    const input = { ...validInput, sets: 0 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject reps less than 1', () => {
    const input = { ...validInput, reps: 0 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid intensity', () => {
    const input = { ...validInput, intensity: 'EXTREME' };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject negative orderIndex', () => {
    const input = { ...validInput, orderIndex: -1 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should accept zero orderIndex', () => {
    const input = { ...validInput, orderIndex: 0 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).not.toThrow();
  });
});

describe('UpdatePrescribedExerciseSchema', () => {
  it('should accept partial updates', () => {
    expect(() =>
      UpdatePrescribedExerciseSchema.parse({ sets: 4, reps: 15 })
    ).not.toThrow();
  });

  it('should accept intensity update', () => {
    expect(() =>
      UpdatePrescribedExerciseSchema.parse({ intensity: 'HIGH' })
    ).not.toThrow();
  });

  it('should accept clinicianNotes update', () => {
    expect(() =>
      UpdatePrescribedExerciseSchema.parse({ clinicianNotes: 'Updated notes' })
    ).not.toThrow();
  });

  it('should not allow prescriptionId update', () => {
    const input = { prescriptionId: '123e4567-e89b-12d3-a456-426614174000' };
    const result = UpdatePrescribedExerciseSchema.safeParse(input);
    expect(result.success && result.data.prescriptionId).toBeUndefined();
  });

  it('should accept empty object (no updates)', () => {
    expect(() => UpdatePrescribedExerciseSchema.parse({})).not.toThrow();
  });
});
