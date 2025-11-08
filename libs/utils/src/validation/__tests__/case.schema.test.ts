/**
 * Case Validation Schema Tests
 *
 * Test suite for case validation schemas.
 * Ensures proper validation of case creation, updates, and closure.
 */

import { describe, it, expect } from '@jest/globals';
import {
  CreateCaseSchema,
  UpdateCaseSchema,
  CloseCaseSchema,
  CaseStatusEnum,
  OutcomeStatusEnum,
} from '../schemas/case.schema';

describe('Case Validation Schemas', () => {
  describe('CaseStatusEnum', () => {
    it('should accept valid case status values', () => {
      expect(() => CaseStatusEnum.parse('ACTIVE')).not.toThrow();
      expect(() => CaseStatusEnum.parse('CLOSED')).not.toThrow();
      expect(() => CaseStatusEnum.parse('ON_HOLD')).not.toThrow();
    });

    it('should reject invalid case status values', () => {
      expect(() => CaseStatusEnum.parse('INVALID')).toThrow();
      expect(() => CaseStatusEnum.parse('active')).toThrow(); // lowercase should fail
      expect(() => CaseStatusEnum.parse('')).toThrow();
    });
  });

  describe('OutcomeStatusEnum', () => {
    it('should accept valid outcome status values', () => {
      expect(() => OutcomeStatusEnum.parse('GOALS_MET')).not.toThrow();
      expect(() => OutcomeStatusEnum.parse('PARTIAL')).not.toThrow();
      expect(() => OutcomeStatusEnum.parse('REFERRED')).not.toThrow();
      expect(() => OutcomeStatusEnum.parse('DISCHARGED')).not.toThrow();
      expect(() => OutcomeStatusEnum.parse('PATIENT_DISCONTINUED')).not.toThrow();
    });

    it('should reject invalid outcome status values', () => {
      expect(() => OutcomeStatusEnum.parse('INVALID')).toThrow();
      expect(() => OutcomeStatusEnum.parse('goals_met')).toThrow(); // lowercase should fail
      expect(() => OutcomeStatusEnum.parse('')).toThrow();
    });
  });

  describe('CreateCaseSchema', () => {
    const validInput = {
      patientId: '123e4567-e89b-12d3-a456-426614174000',
      diagnosis: 'Rotator Cuff Tear',
      startDate: '2024-01-15',
    };

    describe('Required Fields', () => {
      it('should validate with all required fields', () => {
        const result = CreateCaseSchema.parse(validInput);
        expect(result.patientId).toBe(validInput.patientId);
        expect(result.diagnosis).toBe(validInput.diagnosis);
        expect(result.startDate).toBe(validInput.startDate);
      });

      it('should require patientId', () => {
        const { patientId, ...input } = validInput;
        expect(() => CreateCaseSchema.parse(input)).toThrow();
      });

      it('should require diagnosis', () => {
        const { diagnosis, ...input } = validInput;
        expect(() => CreateCaseSchema.parse(input)).toThrow();
      });

      it('should require startDate', () => {
        const { startDate, ...input } = validInput;
        expect(() => CreateCaseSchema.parse(input)).toThrow();
      });
    });

    describe('Field Validation', () => {
      it('should validate patientId as UUID', () => {
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, patientId: 'not-a-uuid' })
        ).toThrow(/Invalid ID format/);
      });

      it('should trim and enforce diagnosis max length', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          diagnosis: '  Rotator Cuff Tear  ',
        });
        expect(result.diagnosis).toBe('Rotator Cuff Tear');

        const longDiagnosis = 'A'.repeat(501);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, diagnosis: longDiagnosis })
        ).toThrow(/500 characters or less/);
      });

      it('should reject empty diagnosis', () => {
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, diagnosis: '' })
        ).toThrow(/Diagnosis is required/);

        expect(() =>
          CreateCaseSchema.parse({ ...validInput, diagnosis: '   ' })
        ).toThrow(/Diagnosis is required/);
      });

      it('should validate startDate format', () => {
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, startDate: '2024/01/15' })
        ).toThrow(/YYYY-MM-DD/);

        expect(() =>
          CreateCaseSchema.parse({ ...validInput, startDate: 'invalid' })
        ).toThrow(/YYYY-MM-DD/);

        expect(() =>
          CreateCaseSchema.parse({ ...validInput, startDate: '2024-13-01' })
        ).toThrow(/Invalid date/);
      });
    });

    describe('Optional Fields', () => {
      it('should accept valid assignedClinicianId', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          assignedClinicianId: '123e4567-e89b-12d3-a456-426614174001',
        });
        expect(result.assignedClinicianId).toBe('123e4567-e89b-12d3-a456-426614174001');
      });

      it('should validate assignedClinicianId as UUID when provided', () => {
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, assignedClinicianId: 'not-a-uuid' })
        ).toThrow(/Invalid ID format/);
      });

      it('should accept valid caseNumber', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          caseNumber: 'CASE-2024-001',
        });
        expect(result.caseNumber).toBe('CASE-2024-001');
      });

      it('should trim and enforce caseNumber max length', () => {
        const longCaseNumber = 'A'.repeat(51);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, caseNumber: longCaseNumber })
        ).toThrow();
      });

      it('should accept valid icd10Code', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          icd10Code: 'M75.1',
        });
        expect(result.icd10Code).toBe('M75.1');
      });

      it('should trim and enforce icd10Code max length', () => {
        const longIcd10 = 'A'.repeat(21);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, icd10Code: longIcd10 })
        ).toThrow();
      });

      it('should accept valid chiefComplaint', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          chiefComplaint: 'Severe shoulder pain with limited ROM',
        });
        expect(result.chiefComplaint).toBe('Severe shoulder pain with limited ROM');
      });

      it('should trim and enforce chiefComplaint max length', () => {
        const longComplaint = 'A'.repeat(1001);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, chiefComplaint: longComplaint })
        ).toThrow();
      });

      it('should accept valid injuryDate', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          injuryDate: '2024-01-10',
        });
        expect(result.injuryDate).toBe('2024-01-10');
      });

      it('should validate injuryDate format when provided', () => {
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, injuryDate: 'invalid' })
        ).toThrow(/YYYY-MM-DD/);
      });

      it('should accept valid expectedDurationWeeks', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          expectedDurationWeeks: 8,
        });
        expect(result.expectedDurationWeeks).toBe(8);
      });

      it('should validate expectedDurationWeeks as positive integer', () => {
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, expectedDurationWeeks: 0 })
        ).toThrow();

        expect(() =>
          CreateCaseSchema.parse({ ...validInput, expectedDurationWeeks: -5 })
        ).toThrow();

        expect(() =>
          CreateCaseSchema.parse({ ...validInput, expectedDurationWeeks: 3.5 })
        ).toThrow();
      });

      it('should accept valid patientGoals', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          patientGoals: 'Return to playing tennis without pain',
        });
        expect(result.patientGoals).toBe('Return to playing tennis without pain');
      });

      it('should trim and enforce patientGoals max length', () => {
        const longGoals = 'A'.repeat(2001);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, patientGoals: longGoals })
        ).toThrow();
      });

      it('should accept valid functionalGoals', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          functionalGoals: 'Achieve 150° shoulder flexion, pain level < 2/10',
        });
        expect(result.functionalGoals).toBe('Achieve 150° shoulder flexion, pain level < 2/10');
      });

      it('should trim and enforce functionalGoals max length', () => {
        const longGoals = 'A'.repeat(2001);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, functionalGoals: longGoals })
        ).toThrow();
      });

      it('should accept valid insuranceAuthorization', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          insuranceAuthorization: 'AUTH-2024-12345',
        });
        expect(result.insuranceAuthorization).toBe('AUTH-2024-12345');
      });

      it('should trim and enforce insuranceAuthorization max length', () => {
        const longAuth = 'A'.repeat(201);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, insuranceAuthorization: longAuth })
        ).toThrow();
      });

      it('should accept valid authorizedVisits', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          authorizedVisits: 12,
        });
        expect(result.authorizedVisits).toBe(12);
      });

      it('should validate authorizedVisits as non-negative integer', () => {
        // 0 is valid (non-negative)
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, authorizedVisits: 0 })
        ).not.toThrow();

        // Negative should fail
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, authorizedVisits: -3 })
        ).toThrow();
      });

      it('should accept valid insuranceCaseId', () => {
        const result = CreateCaseSchema.parse({
          ...validInput,
          insuranceCaseId: 'INS-CASE-789',
        });
        expect(result.insuranceCaseId).toBe('INS-CASE-789');
      });

      it('should trim and enforce insuranceCaseId max length', () => {
        const longId = 'A'.repeat(101);
        expect(() =>
          CreateCaseSchema.parse({ ...validInput, insuranceCaseId: longId })
        ).toThrow();
      });
    });

    describe('Complete Example', () => {
      it('should validate complete input with all fields', () => {
        const completeInput = {
          patientId: '123e4567-e89b-12d3-a456-426614174000',
          assignedClinicianId: '123e4567-e89b-12d3-a456-426614174001',
          caseNumber: 'CASE-2024-001',
          diagnosis: 'Rotator Cuff Tear - Right Shoulder',
          icd10Code: 'M75.1',
          chiefComplaint: 'Severe shoulder pain with limited range of motion',
          injuryDate: '2024-01-10',
          startDate: '2024-01-15',
          expectedDurationWeeks: 8,
          patientGoals: 'Return to playing tennis without pain',
          functionalGoals: 'Achieve 150° shoulder flexion, pain level < 2/10',
          insuranceAuthorization: 'AUTH-2024-12345',
          authorizedVisits: 12,
          insuranceCaseId: 'INS-CASE-789',
        };

        const result = CreateCaseSchema.parse(completeInput);
        expect(result).toMatchObject(completeInput);
      });
    });
  });

  describe('UpdateCaseSchema', () => {
    describe('All Fields Optional', () => {
      it('should accept empty update object', () => {
        expect(() => UpdateCaseSchema.parse({})).not.toThrow();
      });

      it('should accept partial updates', () => {
        const result = UpdateCaseSchema.parse({
          diagnosis: 'Updated Diagnosis',
        });
        expect(result.diagnosis).toBe('Updated Diagnosis');
      });
    });

    describe('Field Validation', () => {
      it('should validate assignedClinicianId when provided', () => {
        expect(() =>
          UpdateCaseSchema.parse({ assignedClinicianId: 'not-a-uuid' })
        ).toThrow(/Invalid ID format/);
      });

      it('should validate status enum when provided', () => {
        expect(() => UpdateCaseSchema.parse({ status: 'ACTIVE' })).not.toThrow();
        expect(() => UpdateCaseSchema.parse({ status: 'CLOSED' })).not.toThrow();
        expect(() => UpdateCaseSchema.parse({ status: 'ON_HOLD' })).not.toThrow();
        expect(() => UpdateCaseSchema.parse({ status: 'INVALID' })).toThrow();
      });

      it('should validate outcomeStatus enum when provided', () => {
        expect(() => UpdateCaseSchema.parse({ outcomeStatus: 'GOALS_MET' })).not.toThrow();
        expect(() => UpdateCaseSchema.parse({ outcomeStatus: 'PARTIAL' })).not.toThrow();
        expect(() => UpdateCaseSchema.parse({ outcomeStatus: 'INVALID' })).toThrow();
      });

      it('should validate endDate format when provided', () => {
        expect(() =>
          UpdateCaseSchema.parse({ endDate: '2024-02-15' })
        ).not.toThrow();

        expect(() =>
          UpdateCaseSchema.parse({ endDate: 'invalid' })
        ).toThrow(/YYYY-MM-DD/);
      });

      it('should validate visitsUsed as non-negative integer', () => {
        expect(() => UpdateCaseSchema.parse({ visitsUsed: 0 })).not.toThrow();
        expect(() => UpdateCaseSchema.parse({ visitsUsed: 5 })).not.toThrow();
        expect(() => UpdateCaseSchema.parse({ visitsUsed: -1 })).toThrow(/0 or greater/);
      });

      it('should allow text fields', () => {
        const result = UpdateCaseSchema.parse({
          diagnosis: 'Updated Diagnosis',
          caseNumber: 'CASE-002',
        });
        expect(result.diagnosis).toBe('Updated Diagnosis');
        expect(result.caseNumber).toBe('CASE-002');
      });
    });

    describe('Complete Update Example', () => {
      it('should validate complete update with all fields', () => {
        const updateInput = {
          assignedClinicianId: '123e4567-e89b-12d3-a456-426614174001',
          caseNumber: 'CASE-2024-002',
          diagnosis: 'Updated Rotator Cuff Tear',
          icd10Code: 'M75.2',
          chiefComplaint: 'Updated complaint',
          injuryDate: '2024-01-12',
          status: 'ACTIVE' as const,
          endDate: '2024-03-15',
          expectedDurationWeeks: 10,
          patientGoals: 'Updated patient goals',
          functionalGoals: 'Updated functional goals',
          dischargeSummary: 'Patient discharged with full ROM restored',
          outcomeStatus: 'GOALS_MET' as const,
          insuranceAuthorization: 'AUTH-UPDATED',
          authorizedVisits: 15,
          visitsUsed: 10,
          insuranceCaseId: 'INS-UPDATED',
        };

        const result = UpdateCaseSchema.parse(updateInput);
        expect(result).toMatchObject(updateInput);
      });
    });
  });

  describe('CloseCaseSchema', () => {
    const validInput = {
      id: '123e4567-e89b-12d3-a456-426614174000',
    };

    describe('Required Fields', () => {
      it('should validate with required id field', () => {
        const result = CloseCaseSchema.parse(validInput);
        expect(result.id).toBe(validInput.id);
      });

      it('should require id', () => {
        expect(() => CloseCaseSchema.parse({})).toThrow();
      });

      it('should validate id as UUID', () => {
        expect(() =>
          CloseCaseSchema.parse({ id: 'not-a-uuid' })
        ).toThrow(/Invalid ID format/);
      });
    });

    describe('Optional Fields', () => {
      it('should accept dischargeSummary', () => {
        const result = CloseCaseSchema.parse({
          ...validInput,
          dischargeSummary: 'Patient successfully completed all treatment goals',
        });
        expect(result.dischargeSummary).toBe('Patient successfully completed all treatment goals');
      });

      it('should trim and enforce dischargeSummary max length', () => {
        const longSummary = 'A'.repeat(5001);
        expect(() =>
          CloseCaseSchema.parse({ ...validInput, dischargeSummary: longSummary })
        ).toThrow();
      });

      it('should accept outcomeStatus', () => {
        const result = CloseCaseSchema.parse({
          ...validInput,
          outcomeStatus: 'GOALS_MET',
        });
        expect(result.outcomeStatus).toBe('GOALS_MET');
      });

      it('should validate outcomeStatus enum when provided', () => {
        expect(() =>
          CloseCaseSchema.parse({ ...validInput, outcomeStatus: 'PARTIAL' })
        ).not.toThrow();

        expect(() =>
          CloseCaseSchema.parse({ ...validInput, outcomeStatus: 'INVALID' })
        ).toThrow();
      });
    });

    describe('Complete Example', () => {
      it('should validate complete close input', () => {
        const completeInput = {
          id: '123e4567-e89b-12d3-a456-426614174000',
          dischargeSummary: 'Patient successfully completed all treatment goals. Full ROM restored.',
          outcomeStatus: 'GOALS_MET' as const,
        };

        const result = CloseCaseSchema.parse(completeInput);
        expect(result).toMatchObject(completeInput);
      });
    });
  });
});
