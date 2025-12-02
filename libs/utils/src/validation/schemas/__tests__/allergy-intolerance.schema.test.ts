/**
 * Allergy Intolerance Schema Tests
 *
 * Aligned with FHIR AllergyIntolerance resource, Migration 001 DB schema,
 * and GraphQL allergy-intolerance schema.
 */

import { describe, it, expect } from '@jest/globals';
import {
  CriticalityEnum,
  CategoryEnum,
  ClinicalStatusEnum,
  VerificationStatusEnum,
  AllergyTypeEnum,
  ReactionSeverityEnum,
  RxNormCodeValidator,
  SnomedCodeValidator,
  CreateAllergySchema,
  UpdateAllergySchema,
  ResolveAllergySchema,
} from '../allergy-intolerance.schema';

describe('CriticalityEnum', () => {
  it('should accept low criticality', () => {
    expect(() => CriticalityEnum.parse('low')).not.toThrow();
  });

  it('should accept high criticality', () => {
    expect(() => CriticalityEnum.parse('high')).not.toThrow();
  });

  it('should accept unable_to_assess criticality (underscore format)', () => {
    expect(() => CriticalityEnum.parse('unable_to_assess')).not.toThrow();
  });

  it('should reject unable-to-assess criticality (hyphen format - old)', () => {
    expect(() => CriticalityEnum.parse('unable-to-assess')).toThrow();
  });

  it('should reject uppercase criticality', () => {
    expect(() => CriticalityEnum.parse('HIGH')).toThrow();
  });

  it('should reject invalid criticality', () => {
    expect(() => CriticalityEnum.parse('medium')).toThrow();
  });
});

describe('CategoryEnum', () => {
  it('should accept food category', () => {
    expect(() => CategoryEnum.parse('food')).not.toThrow();
  });

  it('should accept medication category', () => {
    expect(() => CategoryEnum.parse('medication')).not.toThrow();
  });

  it('should accept environment category', () => {
    expect(() => CategoryEnum.parse('environment')).not.toThrow();
  });

  it('should accept biologic category', () => {
    expect(() => CategoryEnum.parse('biologic')).not.toThrow();
  });

  it('should reject invalid category', () => {
    expect(() => CategoryEnum.parse('chemical')).toThrow();
  });

  it('should reject uppercase category', () => {
    expect(() => CategoryEnum.parse('FOOD')).toThrow();
  });
});

describe('ClinicalStatusEnum', () => {
  it('should accept active status', () => {
    expect(() => ClinicalStatusEnum.parse('active')).not.toThrow();
  });

  it('should accept inactive status', () => {
    expect(() => ClinicalStatusEnum.parse('inactive')).not.toThrow();
  });

  it('should accept resolved status', () => {
    expect(() => ClinicalStatusEnum.parse('resolved')).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => ClinicalStatusEnum.parse('pending')).toThrow();
  });
});

describe('VerificationStatusEnum', () => {
  it('should accept confirmed status', () => {
    expect(() => VerificationStatusEnum.parse('confirmed')).not.toThrow();
  });

  it('should accept unconfirmed status', () => {
    expect(() => VerificationStatusEnum.parse('unconfirmed')).not.toThrow();
  });

  it('should accept refuted status', () => {
    expect(() => VerificationStatusEnum.parse('refuted')).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => VerificationStatusEnum.parse('suspected')).toThrow();
  });
});

describe('AllergyTypeEnum', () => {
  it('should accept allergy type', () => {
    expect(() => AllergyTypeEnum.parse('allergy')).not.toThrow();
  });

  it('should accept intolerance type', () => {
    expect(() => AllergyTypeEnum.parse('intolerance')).not.toThrow();
  });

  it('should reject invalid type', () => {
    expect(() => AllergyTypeEnum.parse('sensitivity')).toThrow();
  });
});

describe('ReactionSeverityEnum', () => {
  it('should accept mild severity', () => {
    expect(() => ReactionSeverityEnum.parse('mild')).not.toThrow();
  });

  it('should accept moderate severity', () => {
    expect(() => ReactionSeverityEnum.parse('moderate')).not.toThrow();
  });

  it('should accept severe severity', () => {
    expect(() => ReactionSeverityEnum.parse('severe')).not.toThrow();
  });

  it('should reject invalid severity', () => {
    expect(() => ReactionSeverityEnum.parse('critical')).toThrow();
  });
});

describe('RxNormCodeValidator', () => {
  it('should accept valid numeric RxNorm code', () => {
    expect(() => RxNormCodeValidator.parse('7984')).not.toThrow();
  });

  it('should accept undefined (optional)', () => {
    expect(() => RxNormCodeValidator.parse(undefined)).not.toThrow();
  });

  it('should reject non-numeric RxNorm code', () => {
    expect(() => RxNormCodeValidator.parse('ABC123')).toThrow();
  });

  it('should reject RxNorm code with spaces', () => {
    expect(() => RxNormCodeValidator.parse('123 456')).toThrow();
  });
});

describe('SnomedCodeValidator', () => {
  it('should accept valid numeric SNOMED code', () => {
    expect(() => SnomedCodeValidator.parse('91936005')).not.toThrow();
  });

  it('should accept undefined (optional)', () => {
    expect(() => SnomedCodeValidator.parse(undefined)).not.toThrow();
  });

  it('should reject non-numeric SNOMED code', () => {
    expect(() => SnomedCodeValidator.parse('SCT-123')).toThrow();
  });
});

describe('CreateAllergySchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    textDescription: 'Penicillin',
    category: 'medication' as const,
    criticality: 'high' as const,
  };

  it('should accept valid allergy with required fields', () => {
    expect(() => CreateAllergySchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid allergy with all fields', () => {
    const fullInput = {
      ...validInput,
      clinicalStatus: 'active' as const,
      verificationStatus: 'confirmed' as const,
      type: 'allergy' as const,
      rxnormCode: '7984',
      rxnormDisplay: 'Penicillin V',
      snomedCode: '91936005',
      snomedDisplay: 'Allergy to penicillin',
      reactionManifestation: ['Hives', 'Difficulty breathing'],
      reactionSeverity: 'severe' as const,
      reactionDescription: 'Patient developed anaphylaxis within 30 minutes',
      onsetDate: '2020-05-15',
      lastOccurrence: '2023-01-10',
    };
    expect(() => CreateAllergySchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateAllergySchema.parse(input)).toThrow();
  });

  it('should reject missing textDescription', () => {
    const { textDescription, ...input } = validInput;
    expect(() => CreateAllergySchema.parse(input)).toThrow();
  });

  it('should reject empty textDescription', () => {
    expect(() =>
      CreateAllergySchema.parse({ ...validInput, textDescription: '   ' })
    ).toThrow('Substance name is required');
  });

  it('should reject missing category', () => {
    const { category, ...input } = validInput;
    expect(() => CreateAllergySchema.parse(input)).toThrow();
  });

  it('should reject missing criticality', () => {
    const { criticality, ...input } = validInput;
    expect(() => CreateAllergySchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for patientId', () => {
    expect(() =>
      CreateAllergySchema.parse({ ...validInput, patientId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject textDescription exceeding 500 characters', () => {
    expect(() =>
      CreateAllergySchema.parse({ ...validInput, textDescription: 'a'.repeat(501) })
    ).toThrow();
  });

  it('should require reactionSeverity when reactionManifestation is provided', () => {
    const inputWithReaction = {
      ...validInput,
      reactionManifestation: ['Hives'],
      // Missing reactionSeverity
    };
    expect(() => CreateAllergySchema.parse(inputWithReaction)).toThrow(
      'Reaction severity is required when reaction manifestation is provided'
    );
  });

  it('should accept reactionManifestation with reactionSeverity', () => {
    const inputWithReaction = {
      ...validInput,
      reactionManifestation: ['Hives', 'Swelling'],
      reactionSeverity: 'moderate' as const,
    };
    expect(() => CreateAllergySchema.parse(inputWithReaction)).not.toThrow();
  });

  it('should reject empty strings in reactionManifestation array', () => {
    expect(() =>
      CreateAllergySchema.parse({
        ...validInput,
        reactionManifestation: ['Hives', ''],
        reactionSeverity: 'mild' as const,
      })
    ).toThrow('Reaction manifestation cannot be empty');
  });

  it('should reject invalid date format for onsetDate', () => {
    expect(() =>
      CreateAllergySchema.parse({ ...validInput, onsetDate: '01/15/2020' })
    ).toThrow();
  });

  it('should default clinicalStatus to active', () => {
    const result = CreateAllergySchema.parse(validInput);
    expect(result.clinicalStatus).toBe('active');
  });

  it('should default verificationStatus to confirmed', () => {
    const result = CreateAllergySchema.parse(validInput);
    expect(result.verificationStatus).toBe('confirmed');
  });
});

describe('UpdateAllergySchema', () => {
  const validInput = {
    id: '123e4567-e89b-12d3-a456-426614174000',
  };

  it('should accept update with only id', () => {
    expect(() => UpdateAllergySchema.parse(validInput)).not.toThrow();
  });

  it('should accept partial update with textDescription', () => {
    expect(() =>
      UpdateAllergySchema.parse({ ...validInput, textDescription: 'Updated allergy name' })
    ).not.toThrow();
  });

  it('should accept partial update with clinicalStatus', () => {
    expect(() =>
      UpdateAllergySchema.parse({ ...validInput, clinicalStatus: 'resolved' })
    ).not.toThrow();
  });

  it('should accept partial update with criticality', () => {
    expect(() =>
      UpdateAllergySchema.parse({ ...validInput, criticality: 'low' })
    ).not.toThrow();
  });

  it('should reject invalid id format', () => {
    expect(() =>
      UpdateAllergySchema.parse({ id: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should require reactionSeverity when updating reactionManifestation', () => {
    expect(() =>
      UpdateAllergySchema.parse({
        ...validInput,
        reactionManifestation: ['New reaction'],
      })
    ).toThrow('Reaction severity is required when reaction manifestation is provided');
  });

  it('should accept empty reactionManifestation array without severity', () => {
    expect(() =>
      UpdateAllergySchema.parse({
        ...validInput,
        reactionManifestation: [],
      })
    ).not.toThrow();
  });
});

describe('ResolveAllergySchema', () => {
  it('should accept valid id', () => {
    expect(() =>
      ResolveAllergySchema.parse({ id: '123e4567-e89b-12d3-a456-426614174000' })
    ).not.toThrow();
  });

  it('should reject missing id', () => {
    expect(() => ResolveAllergySchema.parse({})).toThrow();
  });

  it('should reject invalid id format', () => {
    expect(() =>
      ResolveAllergySchema.parse({ id: 'not-a-uuid' })
    ).toThrow('Invalid ID format');
  });
});
