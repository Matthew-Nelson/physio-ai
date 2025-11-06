/**
 * Exercise Prescription Schema Tests
 */

import { describe, it, expect } from '@jest/globals';
import {
  IntensityEnum,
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

  it('should enforce case sensitivity', () => {
    expect(() => IntensityEnum.parse('low')).toThrow();
  });
});

describe('PrescriptionStatusEnum', () => {
  it('should accept ACTIVE status', () => {
    expect(() => PrescriptionStatusEnum.parse('ACTIVE')).not.toThrow();
  });

  it('should accept COMPLETED status', () => {
    expect(() => PrescriptionStatusEnum.parse('COMPLETED')).not.toThrow();
  });

  it('should accept CANCELLED status', () => {
    expect(() => PrescriptionStatusEnum.parse('CANCELLED')).not.toThrow();
  });

  it('should reject invalid status value', () => {
    expect(() => PrescriptionStatusEnum.parse('PENDING')).toThrow();
  });
});

describe('CreateExercisePrescriptionSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    prescriptionName: 'Post-Op Knee Rehab',
    startDate: '2024-01-15',
    frequencyPerWeek: 3,
  };

  it('should accept valid prescription creation with required fields', () => {
    expect(() => CreateExercisePrescriptionSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid prescription with all optional fields', () => {
    const fullInput = {
      ...validInput,
      caseId: '223e4567-e89b-12d3-a456-426614174001',
      endDate: '2024-03-15',
      notes: 'Focus on range of motion',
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

  it('should reject missing frequencyPerWeek', () => {
    const { frequencyPerWeek, ...input } = validInput;
    expect(() => CreateExercisePrescriptionSchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for patientId', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({ ...validInput, patientId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject invalid UUID for caseId', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({
        ...validInput,
        caseId: 'invalid-uuid',
      })
    ).toThrow('Invalid ID format');
  });

  it('should reject frequencyPerWeek less than 1', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({ ...validInput, frequencyPerWeek: 0 })
    ).toThrow('Frequency per week must be at least 1');
  });

  it('should reject frequencyPerWeek greater than 7', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({ ...validInput, frequencyPerWeek: 8 })
    ).toThrow('Frequency per week cannot exceed 7');
  });

  it('should reject endDate before startDate', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({
        ...validInput,
        startDate: '2024-03-15',
        endDate: '2024-01-15',
      })
    ).toThrow('End date must be on or after start date');
  });

  it('should accept endDate same as startDate', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({
        ...validInput,
        startDate: '2024-01-15',
        endDate: '2024-01-15',
      })
    ).not.toThrow();
  });

  it('should reject empty prescriptionName after trim', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({ ...validInput, prescriptionName: '   ' })
    ).toThrow('Prescription name is required');
  });

  it('should reject prescriptionName exceeding max length', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({
        ...validInput,
        prescriptionName: 'a'.repeat(201),
      })
    ).toThrow('Prescription name must be 200 characters or less');
  });

  it('should reject notes exceeding max length', () => {
    expect(() =>
      CreateExercisePrescriptionSchema.parse({
        ...validInput,
        notes: 'a'.repeat(2001),
      })
    ).toThrow();
  });
});

describe('UpdateExercisePrescriptionSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdateExercisePrescriptionSchema.parse({})).not.toThrow();
  });

  it('should accept valid status update', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ status: 'COMPLETED' })
    ).not.toThrow();
  });

  it('should reject invalid status value', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ status: 'INVALID' })
    ).toThrow();
  });

  it('should accept partial update with only prescriptionName', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ prescriptionName: 'Updated Name' })
    ).not.toThrow();
  });

  it('should apply frequencyPerWeek validation when provided', () => {
    expect(() =>
      UpdateExercisePrescriptionSchema.parse({ frequencyPerWeek: 8 })
    ).toThrow('Frequency per week cannot exceed 7');
  });
});

describe('AddPrescribedExerciseSchema', () => {
  const validInputWithExerciseId = {
    prescriptionId: '123e4567-e89b-12d3-a456-426614174000',
    exerciseId: '223e4567-e89b-12d3-a456-426614174001',
    orderIndex: 0,
  };

  const validInputWithCustomExercise = {
    prescriptionId: '123e4567-e89b-12d3-a456-426614174000',
    customExerciseName: 'Custom Stretch',
    customExerciseInstructions: ['Step 1', 'Step 2'],
    orderIndex: 0,
  };

  it('should accept valid input with exerciseId', () => {
    expect(() => AddPrescribedExerciseSchema.parse(validInputWithExerciseId)).not.toThrow();
  });

  it('should accept valid input with customExerciseName', () => {
    expect(() => AddPrescribedExerciseSchema.parse(validInputWithCustomExercise)).not.toThrow();
  });

  it('should reject missing both exerciseId and customExerciseName', () => {
    const input = {
      prescriptionId: '123e4567-e89b-12d3-a456-426614174000',
      orderIndex: 0,
    };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow(
      'Either exerciseId or customExerciseName must be provided'
    );
  });

  it('should reject customExerciseName without customExerciseInstructions', () => {
    const input = {
      prescriptionId: '123e4567-e89b-12d3-a456-426614174000',
      customExerciseName: 'Custom Exercise',
      orderIndex: 0,
    };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow(
      'Custom exercise instructions are required when using a custom exercise'
    );
  });

  it('should reject customExerciseName with empty instructions array', () => {
    const input = {
      prescriptionId: '123e4567-e89b-12d3-a456-426614174000',
      customExerciseName: 'Custom Exercise',
      customExerciseInstructions: [],
      orderIndex: 0,
    };
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow(
      'Custom exercise instructions are required when using a custom exercise'
    );
  });

  it('should reject missing prescriptionId', () => {
    const { prescriptionId, ...input } = validInputWithExerciseId;
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject missing orderIndex', () => {
    const { orderIndex, ...input } = validInputWithExerciseId;
    expect(() => AddPrescribedExerciseSchema.parse(input)).toThrow();
  });

  it('should reject negative orderIndex', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, orderIndex: -1 })
    ).toThrow('Order index must be 0 or greater');
  });

  it('should reject negative sets', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, sets: -1 })
    ).toThrow('Sets must be a positive integer');
  });

  it('should reject zero sets', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, sets: 0 })
    ).toThrow('Sets must be a positive integer');
  });

  it('should reject negative reps', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, reps: -1 })
    ).toThrow('Reps must be a positive integer');
  });

  it('should reject negative durationSeconds', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, durationSeconds: -1 })
    ).toThrow('Duration must be a positive integer');
  });

  it('should reject negative restSeconds', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, restSeconds: -1 })
    ).toThrow('Rest must be a positive integer');
  });

  it('should reject invalid intensity enum', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, intensity: 'INVALID' })
    ).toThrow();
  });

  it('should accept valid intensity LOW', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, intensity: 'LOW' })
    ).not.toThrow();
  });

  it('should accept valid intensity MODERATE', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, intensity: 'MODERATE' })
    ).not.toThrow();
  });

  it('should accept valid intensity HIGH', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({ ...validInputWithExerciseId, intensity: 'HIGH' })
    ).not.toThrow();
  });

  it('should accept valid input with all optional fields', () => {
    const fullInput = {
      ...validInputWithExerciseId,
      sets: 3,
      reps: 10,
      durationSeconds: 60,
      restSeconds: 30,
      intensity: 'MODERATE' as const,
      clinicianNotes: 'Focus on form',
      progressionNotes: 'Increase reps next week',
    };
    expect(() => AddPrescribedExerciseSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject customExerciseName exceeding max length', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({
        ...validInputWithCustomExercise,
        customExerciseName: 'a'.repeat(201),
      })
    ).toThrow();
  });

  it('should reject customExerciseDescription exceeding max length', () => {
    expect(() =>
      AddPrescribedExerciseSchema.parse({
        ...validInputWithCustomExercise,
        customExerciseDescription: 'a'.repeat(1001),
      })
    ).toThrow();
  });
});

describe('UpdatePrescribedExerciseSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdatePrescribedExerciseSchema.parse({})).not.toThrow();
  });

  it('should accept partial update with only sets', () => {
    expect(() => UpdatePrescribedExerciseSchema.parse({ sets: 4 })).not.toThrow();
  });

  it('should apply validation rules when fields provided', () => {
    expect(() => UpdatePrescribedExerciseSchema.parse({ sets: -1 })).toThrow(
      'Sets must be a positive integer'
    );
  });

  it('should accept optional orderIndex', () => {
    expect(() => UpdatePrescribedExerciseSchema.parse({ orderIndex: 5 })).not.toThrow();
  });

  it('should reject negative orderIndex when provided', () => {
    expect(() => UpdatePrescribedExerciseSchema.parse({ orderIndex: -1 })).toThrow(
      'Order index must be 0 or greater'
    );
  });
});
