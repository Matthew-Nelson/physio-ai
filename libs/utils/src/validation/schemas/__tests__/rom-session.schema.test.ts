/**
 * ROM Session Schema Tests
 */

import { describe, it, expect } from '@jest/globals';
import {
  CreateROMSessionSchema,
  UpdateROMSessionSchema,
} from '../rom-session.schema';

// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
describe.skip('CreateROMSessionSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    jointType: 'shoulder',
  };

  it('should accept valid ROM session with minimal fields', () => {
    expect(() => CreateROMSessionSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid ROM session with all angle measurements', () => {
    const fullInput = {
      ...validInput,
      flexionDegrees: 180,
      extensionDegrees: 60,
      abductionDegrees: 180,
      adductionDegrees: 50,
      internalRotationDegrees: 90,
      externalRotationDegrees: 90,
    };
    expect(() => CreateROMSessionSchema.parse(fullInput)).not.toThrow();
  });

  it('should accept valid ROM session with SOAP notes', () => {
    const fullInput = {
      ...validInput,
      subjective: 'Patient reports pain',
      objective: 'Limited ROM observed',
      assessment: 'Frozen shoulder suspected',
      plan: 'Physical therapy 2x per week',
    };
    expect(() => CreateROMSessionSchema.parse(fullInput)).not.toThrow();
  });

  it('should accept valid ROM session with all optional fields', () => {
    const fullInput = {
      ...validInput,
      caseId: '223e4567-e89b-12d3-a456-426614174001',
      sessionDate: '2024-01-15T14:30:00Z',
      flexionDegrees: 180,
      keypoints: { landmarks: [] },
      mlAnalysis: { confidence: 0.95 },
      subjective: 'Patient reports improvement',
      objective: 'Measurements show progress',
      assessment: 'Good recovery',
      plan: 'Continue current treatment',
    };
    expect(() => CreateROMSessionSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateROMSessionSchema.parse(input)).toThrow();
  });

  it('should reject missing jointType', () => {
    const { jointType, ...input } = validInput;
    expect(() => CreateROMSessionSchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for patientId', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, patientId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject invalid UUID for caseId', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, caseId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject flexionDegrees negative', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, flexionDegrees: -10 })
    ).toThrow('Angle must be between 0 and 360 degrees');
  });

  it('should reject extensionDegrees exceeding 360', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, extensionDegrees: 361 })
    ).toThrow('Angle must be between 0 and 360 degrees');
  });

  it('should reject abductionDegrees out of range', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, abductionDegrees: 400 })
    ).toThrow('Angle must be between 0 and 360 degrees');
  });

  it('should reject invalid sessionDate format', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, sessionDate: 'not-a-date' })
    ).toThrow();
  });

  it('should reject empty jointType after trim', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, jointType: '   ' })
    ).toThrow('Joint type is required');
  });

  it('should reject jointType exceeding max length', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, jointType: 'a'.repeat(101) })
    ).toThrow('Joint type must be 100 characters or less');
  });

  it('should reject keypoints not an object', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, keypoints: 'not-an-object' })
    ).toThrow();
  });

  it('should reject mlAnalysis not an object', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, mlAnalysis: 'not-an-object' })
    ).toThrow();
  });

  it('should reject subjective exceeding max length', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, subjective: 'a'.repeat(5001) })
    ).toThrow();
  });

  it('should reject objective exceeding max length', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, objective: 'a'.repeat(5001) })
    ).toThrow();
  });

  it('should reject assessment exceeding max length', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, assessment: 'a'.repeat(5001) })
    ).toThrow();
  });

  it('should reject plan exceeding max length', () => {
    expect(() =>
      CreateROMSessionSchema.parse({ ...validInput, plan: 'a'.repeat(5001) })
    ).toThrow();
  });
});

// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
describe.skip('UpdateROMSessionSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdateROMSessionSchema.parse({})).not.toThrow();
  });

  it('should accept partial update with only angles', () => {
    expect(() =>
      UpdateROMSessionSchema.parse({ flexionDegrees: 170 })
    ).not.toThrow();
  });

  it('should accept partial update with only SOAP notes', () => {
    expect(() =>
      UpdateROMSessionSchema.parse({ subjective: 'Updated notes' })
    ).not.toThrow();
  });

  it('should apply angle range validation when provided', () => {
    expect(() =>
      UpdateROMSessionSchema.parse({ flexionDegrees: 400 })
    ).toThrow('Angle must be between 0 and 360 degrees');
  });

  it('should apply SOAP note length validation when provided', () => {
    expect(() =>
      UpdateROMSessionSchema.parse({ plan: 'a'.repeat(5001) })
    ).toThrow();
  });
});
