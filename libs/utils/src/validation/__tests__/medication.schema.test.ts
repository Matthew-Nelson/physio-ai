/**
 * Medication Validation Schema Tests
 *
 * Test suite for medication validation schemas.
 * Ensures proper validation of medication creation, updates, and discontinuation.
 */

import { describe, it, expect } from '@jest/globals';
import {
  CreateMedicationSchema,
  UpdateMedicationSchema,
  StopMedicationSchema,
  MedicationStatusEnum,
  MedicationRouteEnum,
  RxNormCodeValidator,
} from '../schemas/medication.schema';

describe('Medication Validation Schemas', () => {
  describe('MedicationStatusEnum', () => {
    it('should accept valid status values', () => {
      expect(() => MedicationStatusEnum.parse('active')).not.toThrow();
      expect(() => MedicationStatusEnum.parse('completed')).not.toThrow();
      expect(() => MedicationStatusEnum.parse('stopped')).not.toThrow();
      expect(() => MedicationStatusEnum.parse('on_hold')).not.toThrow();
    });

    it('should reject invalid status values', () => {
      expect(() => MedicationStatusEnum.parse('INVALID')).toThrow();
      expect(() => MedicationStatusEnum.parse('ACTIVE')).toThrow(); // uppercase should fail
      expect(() => MedicationStatusEnum.parse('')).toThrow();
      expect(() => MedicationStatusEnum.parse('inactive')).toThrow();
    });
  });

  describe('MedicationRouteEnum', () => {
    it('should accept valid route values', () => {
      expect(() => MedicationRouteEnum.parse('oral')).not.toThrow();
      expect(() => MedicationRouteEnum.parse('topical')).not.toThrow();
      expect(() => MedicationRouteEnum.parse('transdermal')).not.toThrow();
      expect(() => MedicationRouteEnum.parse('injection')).not.toThrow();
      expect(() => MedicationRouteEnum.parse('inhalation')).not.toThrow();
      expect(() => MedicationRouteEnum.parse('other')).not.toThrow();
    });

    it('should reject invalid route values', () => {
      expect(() => MedicationRouteEnum.parse('INVALID')).toThrow();
      expect(() => MedicationRouteEnum.parse('ORAL')).toThrow(); // uppercase should fail
      expect(() => MedicationRouteEnum.parse('')).toThrow();
      expect(() => MedicationRouteEnum.parse('sublingual')).toThrow();
    });
  });

  describe('RxNormCodeValidator', () => {
    it('should accept valid numeric string RxNorm codes', () => {
      expect(() => RxNormCodeValidator.parse('314076')).not.toThrow(); // lisinopril
      expect(() => RxNormCodeValidator.parse('1234567')).not.toThrow();
      expect(() => RxNormCodeValidator.parse('0')).not.toThrow();
    });

    it('should accept undefined (optional field)', () => {
      expect(() => RxNormCodeValidator.parse(undefined)).not.toThrow();
    });

    it('should reject non-numeric strings', () => {
      expect(() => RxNormCodeValidator.parse('ABC123')).toThrow(/numeric string/);
      expect(() => RxNormCodeValidator.parse('123-456')).toThrow(/numeric string/);
      expect(() => RxNormCodeValidator.parse('12.34')).toThrow(/numeric string/);
      expect(() => RxNormCodeValidator.parse('')).toThrow(/numeric string/);
    });
  });

  describe('CreateMedicationSchema', () => {
    const validInput = {
      patientId: '123e4567-e89b-12d3-a456-426614174000',
      textDescription: 'Lisinopril 10mg',
    };

    describe('Required Fields', () => {
      it('should validate with all required fields', () => {
        const result = CreateMedicationSchema.parse(validInput);
        expect(result.patientId).toBe(validInput.patientId);
        expect(result.textDescription).toBe(validInput.textDescription);
        expect(result.status).toBe('active'); // default value
      });

      it('should require patientId', () => {
        const { patientId, ...input } = validInput;
        expect(() => CreateMedicationSchema.parse(input)).toThrow();
      });

      it('should require textDescription', () => {
        const { textDescription, ...input } = validInput;
        expect(() => CreateMedicationSchema.parse(input)).toThrow();
      });
    });

    describe('Field Validation', () => {
      it('should validate patientId as UUID', () => {
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, patientId: 'not-a-uuid' })
        ).toThrow(/Invalid ID format/);
      });

      it('should trim and enforce textDescription max length', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          textDescription: '  Lisinopril 10mg  ',
        });
        expect(result.textDescription).toBe('Lisinopril 10mg');

        const longMedication = 'A'.repeat(256);
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, textDescription: longMedication })
        ).toThrow(/255 characters or less/);
      });

      it('should reject empty textDescription', () => {
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, textDescription: '' })
        ).toThrow(/Medication name is required/);

        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, textDescription: '   ' })
        ).toThrow(/Medication name is required/);
      });

      it('should default status to active', () => {
        const result = CreateMedicationSchema.parse(validInput);
        expect(result.status).toBe('active');
      });

      it('should accept custom status', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          status: 'on_hold',
        });
        expect(result.status).toBe('on_hold');
      });
    });

    describe('Optional Fields', () => {
      it('should accept valid rxnormCode', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          rxnormCode: '314076',
        });
        expect(result.rxnormCode).toBe('314076');
      });

      it('should validate rxnormCode as numeric string when provided', () => {
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, rxnormCode: 'ABC123' })
        ).toThrow(/numeric string/);
      });

      it('should accept valid dosageText', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          dosageText: 'Take 1 tablet by mouth every 6 hours',
        });
        expect(result.dosageText).toBe('Take 1 tablet by mouth every 6 hours');
      });

      it('should trim and enforce dosageText max length', () => {
        const longDosage = 'A'.repeat(501);
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, dosageText: longDosage })
        ).toThrow(/500 characters or less/);
      });

      it('should accept valid doseValue', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          doseValue: 10.5,
        });
        expect(result.doseValue).toBe(10.5);
      });

      it('should validate doseValue as positive number', () => {
        expect(() => CreateMedicationSchema.parse({ ...validInput, doseValue: 0 })).toThrow(
          /positive number/
        );

        expect(() => CreateMedicationSchema.parse({ ...validInput, doseValue: -5 })).toThrow(
          /positive number/
        );

        // Decimals are allowed
        expect(() => CreateMedicationSchema.parse({ ...validInput, doseValue: 2.5 })).not.toThrow();
      });

      it('should accept valid doseUnit', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          doseUnit: 'mg',
        });
        expect(result.doseUnit).toBe('mg');
      });

      it('should trim and enforce doseUnit max length', () => {
        const longUnit = 'A'.repeat(51);
        expect(() => CreateMedicationSchema.parse({ ...validInput, doseUnit: longUnit })).toThrow(
          /50 characters or less/
        );
      });

      it('should accept valid frequencyValue', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          frequencyValue: 3,
        });
        expect(result.frequencyValue).toBe(3);
      });

      it('should validate frequencyValue as positive integer', () => {
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, frequencyValue: 0 })
        ).toThrow(/positive integer/);

        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, frequencyValue: -2 })
        ).toThrow(/positive integer/);

        // Decimals should fail (must be integer)
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, frequencyValue: 2.5 })
        ).toThrow(/integer/);
      });

      it('should accept valid frequencyPeriod', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          frequencyPeriod: 6,
        });
        expect(result.frequencyPeriod).toBe(6);
      });

      it('should validate frequencyPeriod as positive number', () => {
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, frequencyPeriod: 0 })
        ).toThrow(/positive number/);

        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, frequencyPeriod: -2 })
        ).toThrow(/positive number/);

        // Decimals are allowed (e.g., 0.5 hours)
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, frequencyPeriod: 0.5 })
        ).not.toThrow();
      });

      it('should accept valid frequencyPeriodUnit', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          frequencyPeriodUnit: 'hours',
        });
        expect(result.frequencyPeriodUnit).toBe('hours');
      });

      it('should trim and enforce frequencyPeriodUnit max length', () => {
        const longUnit = 'A'.repeat(51);
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, frequencyPeriodUnit: longUnit })
        ).toThrow(/50 characters or less/);
      });

      it('should accept valid route', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          route: 'oral',
        });
        expect(result.route).toBe('oral');
      });

      it('should validate route enum when provided', () => {
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, route: 'injection' })
        ).not.toThrow();

        expect(() => CreateMedicationSchema.parse({ ...validInput, route: 'INVALID' })).toThrow();
      });

      it('should accept valid effectiveStartDate', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          effectiveStartDate: '2024-01-15',
        });
        expect(result.effectiveStartDate).toBe('2024-01-15');
      });

      it('should validate effectiveStartDate format when provided', () => {
        expect(() =>
          CreateMedicationSchema.parse({ ...validInput, effectiveStartDate: 'invalid' })
        ).toThrow(/YYYY-MM-DD/);
      });

      it('should accept valid notes', () => {
        const result = CreateMedicationSchema.parse({
          ...validInput,
          notes: 'Patient reports good tolerance. No side effects.',
        });
        expect(result.notes).toBe('Patient reports good tolerance. No side effects.');
      });

      it('should trim and enforce notes max length', () => {
        const longNotes = 'A'.repeat(2001);
        expect(() => CreateMedicationSchema.parse({ ...validInput, notes: longNotes })).toThrow(
          /2000 characters or less/
        );
      });
    });

    describe('Complete Example', () => {
      it('should validate complete input with all fields', () => {
        const completeInput = {
          patientId: '123e4567-e89b-12d3-a456-426614174000',
          textDescription: 'Lisinopril 10mg',
          rxnormCode: '314076',
          rxnormDisplay: 'Lisinopril 10 MG Oral Tablet',
          dosageText: 'Take 1 tablet by mouth every morning',
          doseValue: 10,
          doseUnit: 'mg',
          frequencyValue: 1,
          frequencyPeriod: 24,
          frequencyPeriodUnit: 'hours',
          route: 'oral' as const,
          status: 'active' as const,
          effectiveStartDate: '2024-01-15',
          notes: 'Prescribed for hypertension. Monitor blood pressure.',
        };

        const result = CreateMedicationSchema.parse(completeInput);
        expect(result).toMatchObject(completeInput);
      });
    });
  });

  describe('UpdateMedicationSchema', () => {
    describe('Required Fields', () => {
      it('should require id', () => {
        expect(() => UpdateMedicationSchema.parse({})).toThrow();
      });

      it('should validate id as UUID', () => {
        expect(() => UpdateMedicationSchema.parse({ id: 'not-a-uuid' })).toThrow(
          /Invalid ID format/
        );
      });
    });

    describe('All Other Fields Optional', () => {
      it('should accept only id (minimal update)', () => {
        const result = UpdateMedicationSchema.parse({
          id: '123e4567-e89b-12d3-a456-426614174000',
        });
        expect(result.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      });

      it('should accept partial updates', () => {
        const result = UpdateMedicationSchema.parse({
          id: '123e4567-e89b-12d3-a456-426614174000',
          textDescription: 'Updated Medication',
          status: 'on_hold',
        });
        expect(result.textDescription).toBe('Updated Medication');
        expect(result.status).toBe('on_hold');
      });
    });

    describe('Field Validation', () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';

      it('should validate enum fields when provided', () => {
        expect(() =>
          UpdateMedicationSchema.parse({ id: validId, status: 'completed' })
        ).not.toThrow();
        expect(() => UpdateMedicationSchema.parse({ id: validId, status: 'INVALID' })).toThrow();

        expect(() =>
          UpdateMedicationSchema.parse({ id: validId, route: 'topical' })
        ).not.toThrow();
        expect(() => UpdateMedicationSchema.parse({ id: validId, route: 'INVALID' })).toThrow();
      });

      it('should validate numeric fields when provided', () => {
        // doseValue must be positive
        expect(() => UpdateMedicationSchema.parse({ id: validId, doseValue: 0 })).toThrow(
          /positive number/
        );
        expect(() => UpdateMedicationSchema.parse({ id: validId, doseValue: -5 })).toThrow(
          /positive number/
        );

        // frequencyValue must be positive integer
        expect(() => UpdateMedicationSchema.parse({ id: validId, frequencyValue: 0 })).toThrow(
          /positive integer/
        );
        expect(() => UpdateMedicationSchema.parse({ id: validId, frequencyValue: -2 })).toThrow(
          /positive integer/
        );
        expect(() => UpdateMedicationSchema.parse({ id: validId, frequencyValue: 2.5 })).toThrow(
          /integer/
        );
      });

      it('should validate string fields when provided', () => {
        const longMedication = 'A'.repeat(256);
        expect(() =>
          UpdateMedicationSchema.parse({ id: validId, textDescription: longMedication })
        ).toThrow(/255 characters or less/);

        const longDosage = 'A'.repeat(501);
        expect(() =>
          UpdateMedicationSchema.parse({ id: validId, dosageText: longDosage })
        ).toThrow(/500 characters or less/);

        const longNotes = 'A'.repeat(2001);
        expect(() => UpdateMedicationSchema.parse({ id: validId, notes: longNotes })).toThrow(
          /2000 characters or less/
        );
      });
    });

    describe('Complete Update Example', () => {
      it('should validate complete update with all fields', () => {
        const updateInput = {
          id: '123e4567-e89b-12d3-a456-426614174000',
          textDescription: 'Lisinopril 20mg (increased dose)',
          rxnormCode: '314077',
          rxnormDisplay: 'Lisinopril 20 MG Oral Tablet',
          dosageText: 'Take 1 tablet by mouth every morning with food',
          doseValue: 20,
          doseUnit: 'mg',
          frequencyValue: 1,
          frequencyPeriod: 24,
          frequencyPeriodUnit: 'hours',
          route: 'oral' as const,
          status: 'active' as const,
          effectiveStartDate: '2024-02-01',
          notes: 'Dose increased due to persistent hypertension',
        };

        const result = UpdateMedicationSchema.parse(updateInput);
        expect(result).toMatchObject(updateInput);
      });
    });
  });

  describe('StopMedicationSchema', () => {
    describe('Required Fields', () => {
      it('should validate with both required fields', () => {
        const result = StopMedicationSchema.parse({
          id: '123e4567-e89b-12d3-a456-426614174000',
          effectiveEndDate: '2024-03-15',
        });
        expect(result.id).toBe('123e4567-e89b-12d3-a456-426614174000');
        expect(result.effectiveEndDate).toBe('2024-03-15');
      });

      it('should require id', () => {
        expect(() =>
          StopMedicationSchema.parse({ effectiveEndDate: '2024-03-15' })
        ).toThrow();
      });

      it('should require effectiveEndDate', () => {
        expect(() =>
          StopMedicationSchema.parse({ id: '123e4567-e89b-12d3-a456-426614174000' })
        ).toThrow();
      });

      it('should validate id as UUID', () => {
        expect(() =>
          StopMedicationSchema.parse({
            id: 'not-a-uuid',
            effectiveEndDate: '2024-03-15',
          })
        ).toThrow(/Invalid ID format/);
      });

      it('should validate effectiveEndDate format', () => {
        expect(() =>
          StopMedicationSchema.parse({
            id: '123e4567-e89b-12d3-a456-426614174000',
            effectiveEndDate: 'invalid',
          })
        ).toThrow(/YYYY-MM-DD/);

        expect(() =>
          StopMedicationSchema.parse({
            id: '123e4567-e89b-12d3-a456-426614174000',
            effectiveEndDate: '2024/03/15',
          })
        ).toThrow(/YYYY-MM-DD/);
      });
    });
  });
});
