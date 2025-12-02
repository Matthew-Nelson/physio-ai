/**
 * Case Schema Tests
 *
 * Aligned with Migration 001 database schema and GraphQL schema.
 */

import { describe, it, expect } from '@jest/globals';
import {
  CaseStatusEnum,
  CreateCaseSchema,
  UpdateCaseSchema,
  CloseCaseSchema,
} from '../case.schema';

describe('CaseStatusEnum', () => {
  it('should accept ACTIVE status', () => {
    expect(() => CaseStatusEnum.parse('ACTIVE')).not.toThrow();
  });

  it('should accept ON_HOLD status', () => {
    expect(() => CaseStatusEnum.parse('ON_HOLD')).not.toThrow();
  });

  it('should accept COMPLETED status', () => {
    expect(() => CaseStatusEnum.parse('COMPLETED')).not.toThrow();
  });

  it('should accept CANCELLED status', () => {
    expect(() => CaseStatusEnum.parse('CANCELLED')).not.toThrow();
  });

  it('should reject CLOSED status (old value)', () => {
    expect(() => CaseStatusEnum.parse('CLOSED')).toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => CaseStatusEnum.parse('PENDING')).toThrow();
  });
});

describe('CreateCaseSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    caseName: 'Rotator Cuff Rehabilitation',
    startDate: '2024-01-15',
  };

  it('should accept valid case creation with required fields', () => {
    expect(() => CreateCaseSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid case with all optional fields', () => {
    const fullInput = {
      ...validInput,
      chiefComplaint: 'Shoulder pain and limited mobility',
      diagnosis: 'Rotator cuff tear',
      primaryCoverageId: '223e4567-e89b-12d3-a456-426614174001',
      authorizationNumber: 'AUTH-12345',
      authorizedVisits: 20,
      authorizationExpiryDate: '2024-06-15',
      treatmentGoals: 'Return to full range of motion',
    };
    expect(() => CreateCaseSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateCaseSchema.parse(input)).toThrow();
  });

  it('should reject missing caseName', () => {
    const { caseName, ...input } = validInput;
    expect(() => CreateCaseSchema.parse(input)).toThrow();
  });

  it('should reject missing startDate', () => {
    const { startDate, ...input } = validInput;
    expect(() => CreateCaseSchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for patientId', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, patientId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject invalid UUID for primaryCoverageId', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, primaryCoverageId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject empty caseName after trim', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, caseName: '   ' })
    ).toThrow();
  });

  it('should reject caseName exceeding 255 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, caseName: 'a'.repeat(256) })
    ).toThrow();
  });

  it('should reject invalid date format for startDate', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, startDate: 'not-a-date' })
    ).toThrow();
  });

  it('should reject authorizedVisits negative', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, authorizedVisits: -1 })
    ).toThrow();
  });

  it('should accept authorizedVisits of 0', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, authorizedVisits: 0 })
    ).not.toThrow();
  });

  it('should reject chiefComplaint exceeding 2000 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, chiefComplaint: 'a'.repeat(2001) })
    ).toThrow();
  });

  it('should reject diagnosis exceeding 2000 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, diagnosis: 'a'.repeat(2001) })
    ).toThrow();
  });

  it('should reject treatmentGoals exceeding 5000 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, treatmentGoals: 'a'.repeat(5001) })
    ).toThrow();
  });

  it('should reject authorizationNumber exceeding 100 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, authorizationNumber: 'a'.repeat(101) })
    ).toThrow();
  });
});

describe('UpdateCaseSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdateCaseSchema.parse({})).not.toThrow();
  });

  it('should accept valid status update', () => {
    expect(() =>
      UpdateCaseSchema.parse({ status: 'COMPLETED' })
    ).not.toThrow();
  });

  it('should reject invalid status enum', () => {
    expect(() =>
      UpdateCaseSchema.parse({ status: 'CLOSED' })
    ).toThrow();
  });

  it('should accept endDate update', () => {
    expect(() =>
      UpdateCaseSchema.parse({ endDate: '2024-03-15' })
    ).not.toThrow();
  });

  it('should reject invalid endDate format', () => {
    expect(() =>
      UpdateCaseSchema.parse({ endDate: 'not-a-date' })
    ).toThrow();
  });

  it('should reject visitsUsed exceeding authorizedVisits', () => {
    expect(() =>
      UpdateCaseSchema.parse({ visitsUsed: 25, authorizedVisits: 20 })
    ).toThrow('Visits used cannot exceed authorized visits');
  });

  it('should accept visitsUsed equal to authorizedVisits', () => {
    expect(() =>
      UpdateCaseSchema.parse({ visitsUsed: 20, authorizedVisits: 20 })
    ).not.toThrow();
  });

  it('should accept null primaryCoverageId to remove coverage', () => {
    const result = UpdateCaseSchema.parse({ primaryCoverageId: null });
    expect(result.primaryCoverageId).toBeNull();
  });

  it('should accept partial update with only diagnosis', () => {
    expect(() =>
      UpdateCaseSchema.parse({ diagnosis: 'Updated diagnosis' })
    ).not.toThrow();
  });

  it('should accept partial update with only caseName', () => {
    expect(() =>
      UpdateCaseSchema.parse({ caseName: 'Updated case name' })
    ).not.toThrow();
  });
});

describe('CloseCaseSchema', () => {
  const validInput = {
    id: '123e4567-e89b-12d3-a456-426614174000',
  };

  it('should accept valid case closure with id', () => {
    expect(() => CloseCaseSchema.parse(validInput)).not.toThrow();
  });

  it('should reject missing id', () => {
    expect(() => CloseCaseSchema.parse({})).toThrow();
  });

  it('should reject invalid UUID for id', () => {
    expect(() =>
      CloseCaseSchema.parse({ id: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });
});
