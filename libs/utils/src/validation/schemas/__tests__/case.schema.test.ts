/**
 * Case Schema Tests
 */

import { describe, it, expect } from '@jest/globals';
import {
  CaseStatusEnum,
  OutcomeStatusEnum,
  CreateCaseSchema,
  UpdateCaseSchema,
  CloseCaseSchema,
} from '../case.schema';

describe('CaseStatusEnum', () => {
  it('should accept ACTIVE status', () => {
    expect(() => CaseStatusEnum.parse('ACTIVE')).not.toThrow();
  });

  it('should accept INACTIVE status', () => {
    expect(() => CaseStatusEnum.parse('INACTIVE')).not.toThrow();
  });

  it('should accept DISCHARGED status', () => {
    expect(() => CaseStatusEnum.parse('DISCHARGED')).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => CaseStatusEnum.parse('PENDING')).toThrow();
  });
});

describe('OutcomeStatusEnum', () => {
  it('should accept GOALS_MET outcome', () => {
    expect(() => OutcomeStatusEnum.parse('GOALS_MET')).not.toThrow();
  });

  it('should accept PARTIAL outcome', () => {
    expect(() => OutcomeStatusEnum.parse('PARTIAL')).not.toThrow();
  });

  it('should accept REFERRED outcome', () => {
    expect(() => OutcomeStatusEnum.parse('REFERRED')).not.toThrow();
  });

  it('should accept DISCHARGED outcome', () => {
    expect(() => OutcomeStatusEnum.parse('DISCHARGED')).not.toThrow();
  });

  it('should accept PATIENT_DISCONTINUED outcome', () => {
    expect(() => OutcomeStatusEnum.parse('PATIENT_DISCONTINUED')).not.toThrow();
  });

  it('should reject invalid outcome', () => {
    expect(() => OutcomeStatusEnum.parse('UNKNOWN')).toThrow();
  });
});

describe('CreateCaseSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    diagnosis: 'Rotator cuff tear',
    startDate: '2024-01-15',
  };

  it('should accept valid case creation with required fields', () => {
    expect(() => CreateCaseSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid case with all insurance fields', () => {
    const fullInput = {
      ...validInput,
      assignedClinicianId: '223e4567-e89b-12d3-a456-426614174001',
      caseNumber: 'CASE-2024-001',
      icd10Code: 'M75.1',
      chiefComplaint: 'Shoulder pain and limited mobility',
      injuryDate: '2024-01-10',
      expectedDurationWeeks: 12,
      patientGoals: 'Return to full range of motion',
      functionalGoals: 'Resume work activities',
      insuranceAuthorization: 'AUTH-12345',
      authorizedVisits: 20,
      insuranceCaseId: 'INS-CASE-789',
    };
    expect(() => CreateCaseSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateCaseSchema.parse(input)).toThrow();
  });

  it('should reject missing diagnosis', () => {
    const { diagnosis, ...input } = validInput;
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

  it('should reject invalid UUID for assignedClinicianId', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, assignedClinicianId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject empty diagnosis after trim', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, diagnosis: '   ' })
    ).toThrow('Diagnosis is required');
  });

  it('should reject diagnosis exceeding 500 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, diagnosis: 'a'.repeat(501) })
    ).toThrow('Diagnosis must be 500 characters or less');
  });

  it('should reject invalid date format for injuryDate', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, injuryDate: 'not-a-date' })
    ).toThrow();
  });

  it('should reject invalid date format for startDate', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, startDate: 'not-a-date' })
    ).toThrow();
  });

  it('should reject expectedDurationWeeks zero or negative', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, expectedDurationWeeks: 0 })
    ).toThrow('Expected duration must be a positive integer');
  });

  it('should reject authorizedVisits negative', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, authorizedVisits: -1 })
    ).toThrow('Authorized visits must be 0 or greater');
  });

  it('should reject caseNumber exceeding 50 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, caseNumber: 'a'.repeat(51) })
    ).toThrow();
  });

  it('should reject icd10Code exceeding 20 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, icd10Code: 'a'.repeat(21) })
    ).toThrow();
  });

  it('should reject patientGoals exceeding 2000 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, patientGoals: 'a'.repeat(2001) })
    ).toThrow();
  });

  it('should reject functionalGoals exceeding 2000 characters', () => {
    expect(() =>
      CreateCaseSchema.parse({ ...validInput, functionalGoals: 'a'.repeat(2001) })
    ).toThrow();
  });
});

describe('UpdateCaseSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdateCaseSchema.parse({})).not.toThrow();
  });

  it('should accept valid status update', () => {
    expect(() =>
      UpdateCaseSchema.parse({ status: 'DISCHARGED' })
    ).not.toThrow();
  });

  it('should accept valid outcomeStatus update', () => {
    expect(() =>
      UpdateCaseSchema.parse({ outcomeStatus: 'GOALS_MET' })
    ).not.toThrow();
  });

  it('should reject invalid status enum', () => {
    expect(() =>
      UpdateCaseSchema.parse({ status: 'PENDING' })
    ).toThrow();
  });

  it('should reject invalid outcomeStatus enum', () => {
    expect(() =>
      UpdateCaseSchema.parse({ outcomeStatus: 'UNKNOWN' })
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

  it('should reject dischargeSummary exceeding 5000 characters', () => {
    expect(() =>
      UpdateCaseSchema.parse({ dischargeSummary: 'a'.repeat(5001) })
    ).toThrow();
  });

  it('should accept partial update with only diagnosis', () => {
    expect(() =>
      UpdateCaseSchema.parse({ diagnosis: 'Updated diagnosis' })
    ).not.toThrow();
  });
});

describe('CloseCaseSchema', () => {
  const validInput = {
    id: '123e4567-e89b-12d3-a456-426614174000',
  };

  it('should accept valid case closure with all fields', () => {
    const fullInput = {
      ...validInput,
      dischargeSummary: 'Patient achieved all goals',
      outcomeStatus: 'GOALS_MET' as const,
    };
    expect(() => CloseCaseSchema.parse(fullInput)).not.toThrow();
  });

  it('should accept valid closure with only id', () => {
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

  it('should reject dischargeSummary exceeding 5000 characters', () => {
    expect(() =>
      CloseCaseSchema.parse({ ...validInput, dischargeSummary: 'a'.repeat(5001) })
    ).toThrow();
  });

  it('should reject invalid outcomeStatus enum', () => {
    expect(() =>
      CloseCaseSchema.parse({ ...validInput, outcomeStatus: 'UNKNOWN' })
    ).toThrow();
  });
});
