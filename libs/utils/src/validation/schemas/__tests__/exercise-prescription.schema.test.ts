/**
 * Exercise Prescription Schema Tests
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
  it('should accept low intensity', () => {
    expect(() => IntensityEnum.parse('low')).not.toThrow();
  });

  it('should accept moderate intensity', () => {
    expect(() => IntensityEnum.parse('moderate')).not.toThrow();
  });

  it('should accept high intensity', () => {
    expect(() => IntensityEnum.parse('high')).not.toThrow();
  });

  it('should accept max intensity', () => {
    expect(() => IntensityEnum.parse('max')).not.toThrow();
  });

  it('should reject invalid intensity value', () => {
    expect(() => IntensityEnum.parse('EXTREME')).toThrow();
  });

  it('should reject uppercase values', () => {
    expect(() => IntensityEnum.parse('LOW')).toThrow();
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
  it('should accept active status', () => {
    expect(() => PrescriptionStatusEnum.parse('active')).not.toThrow();
  });

  it('should accept completed status', () => {
    expect(() => PrescriptionStatusEnum.parse('completed')).not.toThrow();
  });

  it('should accept discontinued status', () => {
    expect(() => PrescriptionStatusEnum.parse('discontinued')).not.toThrow();
  });

  it('should accept on-hold status', () => {
    expect(() => PrescriptionStatusEnum.parse('on-hold')).not.toThrow();
  });

  it('should reject invalid status value', () => {
    expect(() => PrescriptionStatusEnum.parse('PENDING')).toThrow();
  });
});

describe('CreateExercisePrescriptionSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    name: 'Post-Op Knee Rehab',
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
      generalInstructions: 'Perform all exercises slowly with good form',
      totalSessionsTarget: 24,
    };
    expect(() => CreateExercisePrescriptionSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject missing name', () => {
    const { name, ...input } = validInput;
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
});

describe('UpdateExercisePrescriptionSchema', () => {
  it('should accept partial updates', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ description: 'Updated description' })
    ).not.toThrow();
  });

  it('should accept valid status update', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ status: 'completed' })
    ).not.toThrow();
  });

  it('should accept name update', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ name: 'Updated Prescription Name' })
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
    exerciseOrder: 1,
  };

  it('should accept valid prescribed exercise', () => {
    expect(() => AddPrescribedExerciseSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid prescribed exercise with all fields', () => {
    const fullInput = {
      ...validInput,
      sets: 3,
      repetitions: 12,
      holdDurationSeconds: 30,
      restDurationSeconds: 60,
      resistanceAmount: 10.5,
      resistanceUnit: 'lbs' as const,
      intensityLevel: 'moderate' as const,
      progressionNotes: 'Increase weight when patient can complete 15 reps',
    };
    expect(() => AddPrescribedExerciseSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing prescriptionId', () => {
    const { prescriptionId, ...input } = validInput;
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject missing exerciseId', () => {
    const { exerciseId, ...input } = validInput;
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

  it('should reject negative sets', () => {
    const input = { ...validInput, sets: 0 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject negative repetitions', () => {
    const input = { ...validInput, repetitions: 0 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject negative resistanceAmount', () => {
    const input = { ...validInput, resistanceAmount: -5 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should accept zero resistanceAmount', () => {
    const input = { ...validInput, resistanceAmount: 0 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).not.toThrow();
  });

  it('should reject invalid resistanceUnit', () => {
    const input = { ...validInput, resistanceUnit: 'INVALID' };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject invalid intensityLevel', () => {
    const input = { ...validInput, intensityLevel: 'EXTREME' };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject negative exerciseOrder', () => {
    const input = { ...validInput, exerciseOrder: -1 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should accept zero exerciseOrder', () => {
    const input = { ...validInput, exerciseOrder: 0 };
    expect(() => AddPrescribedExerciseSchema.parse(input)).not.toThrow();
  });
});

describe('UpdatePrescribedExerciseSchema', () => {
  it('should accept partial updates', () => {
    expect(() =>
      UpdatePrescribedExerciseSchema.parse({ sets: 4, repetitions: 15 })
    ).not.toThrow();
  });

  it('should accept resistanceAmount update', () => {
    expect(() =>
      UpdatePrescribedExerciseSchema.parse({ resistanceAmount: 15.5, resistanceUnit: 'lbs' })
    ).not.toThrow();
  });

  it('should accept intensityLevel update', () => {
    expect(() =>
      UpdatePrescribedExerciseSchema.parse({ intensityLevel: 'high' })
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
