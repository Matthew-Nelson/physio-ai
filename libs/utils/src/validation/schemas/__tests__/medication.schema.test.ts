/**
 * Medication Schema Tests
 *
 * Aligned with FHIR MedicationStatement resource, Migration 001 DB schema,
 * and GraphQL medication schema.
 */

import { describe, it, expect } from '@jest/globals';
import {
  MedicationStatusEnum,
  MedicationRouteEnum,
  AdherenceStatusEnum,
  RxNormCodeValidator,
  CreateMedicationSchema,
  UpdateMedicationSchema,
  StopMedicationSchema,
} from '../medication.schema';

describe('MedicationStatusEnum', () => {
  it('should accept active status', () => {
    expect(() => MedicationStatusEnum.parse('active')).not.toThrow();
  });

  it('should accept completed status', () => {
    expect(() => MedicationStatusEnum.parse('completed')).not.toThrow();
  });

  it('should accept stopped status', () => {
    expect(() => MedicationStatusEnum.parse('stopped')).not.toThrow();
  });

  it('should accept on_hold status (underscore format)', () => {
    expect(() => MedicationStatusEnum.parse('on_hold')).not.toThrow();
  });

  it('should accept intended status (USCDI v3)', () => {
    expect(() => MedicationStatusEnum.parse('intended')).not.toThrow();
  });

  it('should reject on-hold status (hyphen format)', () => {
    expect(() => MedicationStatusEnum.parse('on-hold')).toThrow();
  });

  it('should reject uppercase status', () => {
    expect(() => MedicationStatusEnum.parse('ACTIVE')).toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => MedicationStatusEnum.parse('discontinued')).toThrow();
  });
});

describe('MedicationRouteEnum', () => {
  it('should accept oral route', () => {
    expect(() => MedicationRouteEnum.parse('oral')).not.toThrow();
  });

  it('should accept topical route', () => {
    expect(() => MedicationRouteEnum.parse('topical')).not.toThrow();
  });

  it('should accept transdermal route', () => {
    expect(() => MedicationRouteEnum.parse('transdermal')).not.toThrow();
  });

  it('should accept injection route', () => {
    expect(() => MedicationRouteEnum.parse('injection')).not.toThrow();
  });

  it('should accept inhalation route', () => {
    expect(() => MedicationRouteEnum.parse('inhalation')).not.toThrow();
  });

  it('should accept other route', () => {
    expect(() => MedicationRouteEnum.parse('other')).not.toThrow();
  });

  it('should reject uppercase route', () => {
    expect(() => MedicationRouteEnum.parse('ORAL')).toThrow();
  });

  it('should reject invalid route', () => {
    expect(() => MedicationRouteEnum.parse('sublingual')).toThrow();
  });
});

describe('AdherenceStatusEnum', () => {
  it('should accept taking status', () => {
    expect(() => AdherenceStatusEnum.parse('taking')).not.toThrow();
  });

  it('should accept not-taking status', () => {
    expect(() => AdherenceStatusEnum.parse('not-taking')).not.toThrow();
  });

  it('should accept unknown status', () => {
    expect(() => AdherenceStatusEnum.parse('unknown')).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => AdherenceStatusEnum.parse('sometimes')).toThrow();
  });
});

describe('RxNormCodeValidator', () => {
  it('should accept valid numeric RxNorm code', () => {
    expect(() => RxNormCodeValidator.parse('314076')).not.toThrow();
  });

  it('should accept undefined (optional)', () => {
    expect(() => RxNormCodeValidator.parse(undefined)).not.toThrow();
  });

  it('should reject non-numeric RxNorm code', () => {
    expect(() => RxNormCodeValidator.parse('NDC-12345')).toThrow();
  });

  it('should reject RxNorm code with special characters', () => {
    expect(() => RxNormCodeValidator.parse('123-456')).toThrow();
  });
});

describe('CreateMedicationSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    textDescription: 'Lisinopril 10mg tablet',
  };

  it('should accept valid medication with required fields', () => {
    expect(() => CreateMedicationSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid medication with all fields', () => {
    const fullInput = {
      ...validInput,
      rxnormCode: '314076',
      rxnormDisplay: 'lisinopril 10 MG Oral Tablet',
      dosageText: 'Take 1 tablet by mouth daily',
      doseValue: 10,
      doseUnit: 'mg',
      frequencyValue: 1,
      frequencyPeriod: 1,
      frequencyPeriodUnit: 'day',
      route: 'oral' as const,
      status: 'active' as const,
      effectiveStartDate: '2024-01-15',
      effectiveEndDate: '2024-12-31',
      indicationCode: 'I10',
      indicationText: 'Essential hypertension',
      indicationConditionId: '223e4567-e89b-12d3-a456-426614174001',
      adherenceStatus: 'taking' as const,
    };
    expect(() => CreateMedicationSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateMedicationSchema.parse(input)).toThrow();
  });

  it('should reject missing textDescription', () => {
    const { textDescription, ...input } = validInput;
    expect(() => CreateMedicationSchema.parse(input)).toThrow();
  });

  it('should reject empty textDescription', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, textDescription: '   ' })
    ).toThrow('Medication name is required');
  });

  it('should reject invalid UUID for patientId', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, patientId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject textDescription exceeding 500 characters', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, textDescription: 'a'.repeat(501) })
    ).toThrow();
  });

  it('should reject dosageText exceeding 1000 characters', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, dosageText: 'a'.repeat(1001) })
    ).toThrow();
  });

  it('should reject negative doseValue', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, doseValue: -10 })
    ).toThrow('Dose value must be a positive number');
  });

  it('should reject zero doseValue', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, doseValue: 0 })
    ).toThrow('Dose value must be a positive number');
  });

  it('should accept decimal doseValue', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, doseValue: 2.5 })
    ).not.toThrow();
  });

  it('should reject negative frequencyValue', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, frequencyValue: -1 })
    ).toThrow('Frequency value must be a positive integer');
  });

  it('should reject decimal frequencyValue', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, frequencyValue: 1.5 })
    ).toThrow('Frequency value must be an integer');
  });

  it('should reject invalid route enum', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, route: 'IV' })
    ).toThrow();
  });

  it('should reject invalid status enum', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, status: 'ACTIVE' })
    ).toThrow();
  });

  it('should reject invalid date format for effectiveStartDate', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, effectiveStartDate: '01-15-2024' })
    ).toThrow();
  });

  it('should default status to active', () => {
    const result = CreateMedicationSchema.parse(validInput);
    expect(result.status).toBe('active');
  });

  it('should reject invalid UUID for indicationConditionId', () => {
    expect(() =>
      CreateMedicationSchema.parse({ ...validInput, indicationConditionId: 'not-uuid' })
    ).toThrow('Invalid ID format');
  });
});

describe('UpdateMedicationSchema', () => {
  it('should accept empty update', () => {
    expect(() => UpdateMedicationSchema.parse({})).not.toThrow();
  });

  it('should accept partial update with textDescription', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ textDescription: 'Updated medication name' })
    ).not.toThrow();
  });

  it('should accept partial update with status', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ status: 'stopped' })
    ).not.toThrow();
  });

  it('should accept partial update with dosageText', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ dosageText: 'Take 2 tablets daily' })
    ).not.toThrow();
  });

  it('should accept partial update with effectiveEndDate', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ effectiveEndDate: '2024-06-30' })
    ).not.toThrow();
  });

  it('should accept update with adherenceStatus', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ adherenceStatus: 'not-taking' })
    ).not.toThrow();
  });

  it('should reject empty textDescription after trim', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ textDescription: '   ' })
    ).toThrow();
  });

  it('should reject invalid status', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ status: 'paused' })
    ).toThrow();
  });

  it('should reject textDescription exceeding 500 characters', () => {
    expect(() =>
      UpdateMedicationSchema.parse({ textDescription: 'a'.repeat(501) })
    ).toThrow();
  });
});

describe('StopMedicationSchema', () => {
  const validInput = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    effectiveEndDate: '2024-06-30',
  };

  it('should accept valid stop medication input', () => {
    expect(() => StopMedicationSchema.parse(validInput)).not.toThrow();
  });

  it('should reject missing id', () => {
    const { id, ...input } = validInput;
    expect(() => StopMedicationSchema.parse(input)).toThrow();
  });

  it('should reject missing effectiveEndDate', () => {
    const { effectiveEndDate, ...input } = validInput;
    expect(() => StopMedicationSchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for id', () => {
    expect(() =>
      StopMedicationSchema.parse({ ...validInput, id: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject invalid date format for effectiveEndDate', () => {
    expect(() =>
      StopMedicationSchema.parse({ ...validInput, effectiveEndDate: '06/30/2024' })
    ).toThrow();
  });
});
