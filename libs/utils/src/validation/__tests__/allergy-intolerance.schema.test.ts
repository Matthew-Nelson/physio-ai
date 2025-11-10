/**
 * Allergy Intolerance Validation Schema Tests
 *
 * Test suite for allergy intolerance validation schemas.
 * Ensures proper validation of allergy/intolerance creation, updates, and resolution.
 */

import { describe, it, expect } from '@jest/globals';
import {
  CreateAllergySchema,
  UpdateAllergySchema,
  ResolveAllergySchema,
  CriticalityEnum,
  CategoryEnum,
  ClinicalStatusEnum,
  ReactionSeverityEnum,
  RxNormCodeValidator,
} from '../schemas/allergy-intolerance.schema';

describe('Allergy Intolerance Validation Schemas', () => {
  describe('CriticalityEnum', () => {
    it('should accept valid criticality values', () => {
      expect(() => CriticalityEnum.parse('low')).not.toThrow();
      expect(() => CriticalityEnum.parse('high')).not.toThrow();
      expect(() => CriticalityEnum.parse('unable-to-assess')).not.toThrow();
    });

    it('should reject invalid criticality values', () => {
      expect(() => CriticalityEnum.parse('INVALID')).toThrow();
      expect(() => CriticalityEnum.parse('LOW')).toThrow(); // uppercase should fail
      expect(() => CriticalityEnum.parse('')).toThrow();
      expect(() => CriticalityEnum.parse('medium')).toThrow();
    });
  });

  describe('CategoryEnum', () => {
    it('should accept valid category values', () => {
      expect(() => CategoryEnum.parse('food')).not.toThrow();
      expect(() => CategoryEnum.parse('medication')).not.toThrow();
      expect(() => CategoryEnum.parse('environment')).not.toThrow();
      expect(() => CategoryEnum.parse('biologic')).not.toThrow();
    });

    it('should reject invalid category values', () => {
      expect(() => CategoryEnum.parse('INVALID')).toThrow();
      expect(() => CategoryEnum.parse('FOOD')).toThrow(); // uppercase should fail
      expect(() => CategoryEnum.parse('')).toThrow();
      expect(() => CategoryEnum.parse('drug')).toThrow();
    });
  });

  describe('ClinicalStatusEnum', () => {
    it('should accept valid clinical status values', () => {
      expect(() => ClinicalStatusEnum.parse('active')).not.toThrow();
      expect(() => ClinicalStatusEnum.parse('inactive')).not.toThrow();
      expect(() => ClinicalStatusEnum.parse('resolved')).not.toThrow();
    });

    it('should reject invalid clinical status values', () => {
      expect(() => ClinicalStatusEnum.parse('INVALID')).toThrow();
      expect(() => ClinicalStatusEnum.parse('ACTIVE')).toThrow(); // uppercase should fail
      expect(() => ClinicalStatusEnum.parse('')).toThrow();
      expect(() => ClinicalStatusEnum.parse('completed')).toThrow();
    });
  });

  describe('ReactionSeverityEnum', () => {
    it('should accept valid reaction severity values', () => {
      expect(() => ReactionSeverityEnum.parse('mild')).not.toThrow();
      expect(() => ReactionSeverityEnum.parse('moderate')).not.toThrow();
      expect(() => ReactionSeverityEnum.parse('severe')).not.toThrow();
    });

    it('should reject invalid reaction severity values', () => {
      expect(() => ReactionSeverityEnum.parse('INVALID')).toThrow();
      expect(() => ReactionSeverityEnum.parse('MILD')).toThrow(); // uppercase should fail
      expect(() => ReactionSeverityEnum.parse('')).toThrow();
      expect(() => ReactionSeverityEnum.parse('critical')).toThrow();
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

  describe('CreateAllergySchema', () => {
    const validInput = {
      patientId: '123e4567-e89b-12d3-a456-426614174000',
      textDescription: 'Penicillin',
      category: 'medication' as const,
      criticality: 'high' as const,
    };

    describe('Required Fields', () => {
      it('should validate with all required fields', () => {
        const result = CreateAllergySchema.parse(validInput);
        expect(result.patientId).toBe(validInput.patientId);
        expect(result.textDescription).toBe(validInput.textDescription);
        expect(result.category).toBe(validInput.category);
        expect(result.criticality).toBe(validInput.criticality);
        expect(result.clinicalStatus).toBe('active'); // default value
      });

      it('should require patientId', () => {
        const { patientId, ...input } = validInput;
        expect(() => CreateAllergySchema.parse(input)).toThrow();
      });

      it('should require textDescription', () => {
        const { textDescription, ...input } = validInput;
        expect(() => CreateAllergySchema.parse(input)).toThrow();
      });

      it('should require category', () => {
        const { category, ...input } = validInput;
        expect(() => CreateAllergySchema.parse(input)).toThrow();
      });

      it('should require criticality', () => {
        const { criticality, ...input } = validInput;
        expect(() => CreateAllergySchema.parse(input)).toThrow();
      });
    });

    describe('Field Validation', () => {
      it('should validate patientId as UUID', () => {
        expect(() =>
          CreateAllergySchema.parse({ ...validInput, patientId: 'not-a-uuid' })
        ).toThrow(/Invalid ID format/);
      });

      it('should trim and enforce textDescription max length', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          textDescription: '  Penicillin  ',
        });
        expect(result.textDescription).toBe('Penicillin');

        const longSubstance = 'A'.repeat(256);
        expect(() =>
          CreateAllergySchema.parse({ ...validInput, textDescription: longSubstance })
        ).toThrow(/255 characters or less/);
      });

      it('should reject empty textDescription', () => {
        expect(() =>
          CreateAllergySchema.parse({ ...validInput, textDescription: '' })
        ).toThrow(/Substance name is required/);

        expect(() =>
          CreateAllergySchema.parse({ ...validInput, textDescription: '   ' })
        ).toThrow(/Substance name is required/);
      });

      it('should default clinicalStatus to active', () => {
        const result = CreateAllergySchema.parse(validInput);
        expect(result.clinicalStatus).toBe('active');
      });

      it('should accept custom clinicalStatus', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          clinicalStatus: 'inactive',
        });
        expect(result.clinicalStatus).toBe('inactive');
      });
    });

    describe('Optional Fields', () => {
      it('should accept valid rxnormCode', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          rxnormCode: '314076',
        });
        expect(result.rxnormCode).toBe('314076');
      });

      it('should validate rxnormCode as numeric string when provided', () => {
        expect(() =>
          CreateAllergySchema.parse({ ...validInput, rxnormCode: 'ABC123' })
        ).toThrow(/numeric string/);
      });

      it('should accept valid onsetDate', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          onsetDate: '2024-01-15',
        });
        expect(result.onsetDate).toBe('2024-01-15');
      });

      it('should validate onsetDate format when provided', () => {
        expect(() =>
          CreateAllergySchema.parse({ ...validInput, onsetDate: 'invalid' })
        ).toThrow(/YYYY-MM-DD/);
      });

      it('should accept valid reactionDescription', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          reactionDescription: 'Patient experienced severe anaphylaxis in 2020',
        });
        expect(result.reactionDescription).toBe('Patient experienced severe anaphylaxis in 2020');
      });

      it('should trim and enforce reactionDescription max length', () => {
        const longReactionDescription = 'A'.repeat(2001);
        expect(() => CreateAllergySchema.parse({ ...validInput, reactionDescription: longReactionDescription })).toThrow(
          /2000 characters or less/
        );
      });
    });

    describe('Business Rule: reactionManifestation requires reactionSeverity', () => {
      it('should accept reactionManifestation with reactionSeverity', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          reactionManifestation: ['rash', 'hives'],
          reactionSeverity: 'moderate',
        });
        expect(result.reactionManifestation).toEqual(['rash', 'hives']);
        expect(result.reactionSeverity).toBe('moderate');
      });

      it('should reject reactionManifestation without reactionSeverity', () => {
        expect(() =>
          CreateAllergySchema.parse({
            ...validInput,
            reactionManifestation: ['rash', 'hives'],
          })
        ).toThrow(/Reaction severity is required when reaction manifestation is provided/);
      });

      it('should accept empty reactionManifestation array without reactionSeverity', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          reactionManifestation: [],
        });
        expect(result.reactionManifestation).toEqual([]);
      });

      it('should accept reactionSeverity without reactionManifestation', () => {
        const result = CreateAllergySchema.parse({
          ...validInput,
          reactionSeverity: 'mild',
        });
        expect(result.reactionSeverity).toBe('mild');
      });

      it('should reject empty strings in reactionManifestation', () => {
        expect(() =>
          CreateAllergySchema.parse({
            ...validInput,
            reactionManifestation: ['rash', ''],
            reactionSeverity: 'mild',
          })
        ).toThrow(/Reaction manifestation cannot be empty/);
      });
    });

    describe('Complete Example', () => {
      it('should validate complete input with all fields', () => {
        const completeInput = {
          patientId: '123e4567-e89b-12d3-a456-426614174000',
          textDescription: 'Penicillin',
          rxnormCode: '314076',
          category: 'medication' as const,
          criticality: 'high' as const,
          clinicalStatus: 'active' as const,
          reactionManifestation: ['anaphylaxis', 'hives', 'difficulty breathing'],
          reactionSeverity: 'severe' as const,
          onsetDate: '2020-06-15',
          reactionDescription: 'Patient experienced severe anaphylaxis. Documented EpiPen administration.',
        };

        const result = CreateAllergySchema.parse(completeInput);
        expect(result).toMatchObject(completeInput);
      });
    });
  });

  describe('UpdateAllergySchema', () => {
    describe('Required Fields', () => {
      it('should require id', () => {
        expect(() => UpdateAllergySchema.parse({})).toThrow();
      });

      it('should validate id as UUID', () => {
        expect(() => UpdateAllergySchema.parse({ id: 'not-a-uuid' })).toThrow(/Invalid ID format/);
      });
    });

    describe('All Other Fields Optional', () => {
      it('should accept only id (minimal update)', () => {
        const result = UpdateAllergySchema.parse({
          id: '123e4567-e89b-12d3-a456-426614174000',
        });
        expect(result.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      });

      it('should accept partial updates', () => {
        const result = UpdateAllergySchema.parse({
          id: '123e4567-e89b-12d3-a456-426614174000',
          textDescription: 'Updated Substance',
          criticality: 'low',
        });
        expect(result.textDescription).toBe('Updated Substance');
        expect(result.criticality).toBe('low');
      });
    });

    describe('Field Validation', () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';

      it('should validate enum fields when provided', () => {
        expect(() =>
          UpdateAllergySchema.parse({ id: validId, category: 'food' })
        ).not.toThrow();
        expect(() =>
          UpdateAllergySchema.parse({ id: validId, category: 'INVALID' })
        ).toThrow();

        expect(() =>
          UpdateAllergySchema.parse({ id: validId, criticality: 'high' })
        ).not.toThrow();
        expect(() =>
          UpdateAllergySchema.parse({ id: validId, criticality: 'INVALID' })
        ).toThrow();

        expect(() =>
          UpdateAllergySchema.parse({ id: validId, clinicalStatus: 'resolved' })
        ).not.toThrow();
        expect(() =>
          UpdateAllergySchema.parse({ id: validId, clinicalStatus: 'INVALID' })
        ).toThrow();

        expect(() =>
          UpdateAllergySchema.parse({ id: validId, reactionSeverity: 'severe' })
        ).not.toThrow();
        expect(() =>
          UpdateAllergySchema.parse({ id: validId, reactionSeverity: 'INVALID' })
        ).toThrow();
      });

      it('should validate string fields when provided', () => {
        const longSubstance = 'A'.repeat(256);
        expect(() =>
          UpdateAllergySchema.parse({ id: validId, textDescription: longSubstance })
        ).toThrow(/255 characters or less/);

        const longReactionDescription = 'A'.repeat(2001);
        expect(() => UpdateAllergySchema.parse({ id: validId, reactionDescription: longReactionDescription })).toThrow(
          /2000 characters or less/
        );
      });
    });

    describe('Business Rule: reactionManifestation requires reactionSeverity', () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';

      it('should enforce business rule in updates', () => {
        expect(() =>
          UpdateAllergySchema.parse({
            id: validId,
            reactionManifestation: ['rash'],
          })
        ).toThrow(/Reaction severity is required when reaction manifestation is provided/);

        expect(() =>
          UpdateAllergySchema.parse({
            id: validId,
            reactionManifestation: ['rash'],
            reactionSeverity: 'mild',
          })
        ).not.toThrow();
      });
    });

    describe('Complete Update Example', () => {
      it('should validate complete update with all fields', () => {
        const updateInput = {
          id: '123e4567-e89b-12d3-a456-426614174000',
          textDescription: 'Updated Penicillin',
          rxnormCode: '314077',
          category: 'medication' as const,
          criticality: 'low' as const,
          clinicalStatus: 'resolved' as const,
          reactionManifestation: ['mild rash'],
          reactionSeverity: 'mild' as const,
          onsetDate: '2020-07-01',
          reactionDescription: 'Patient no longer reacts to this substance',
        };

        const result = UpdateAllergySchema.parse(updateInput);
        expect(result).toMatchObject(updateInput);
      });
    });
  });

  describe('ResolveAllergySchema', () => {
    describe('Required Fields', () => {
      it('should validate with required id field', () => {
        const result = ResolveAllergySchema.parse({
          id: '123e4567-e89b-12d3-a456-426614174000',
        });
        expect(result.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      });

      it('should require id', () => {
        expect(() => ResolveAllergySchema.parse({})).toThrow();
      });

      it('should validate id as UUID', () => {
        expect(() => ResolveAllergySchema.parse({ id: 'not-a-uuid' })).toThrow(/Invalid ID format/);
      });
    });
  });
});
