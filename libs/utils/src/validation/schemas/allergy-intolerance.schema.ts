/**
 * Allergy Intolerance Validation Schemas
 *
 * Zod schemas for allergy and intolerance validation.
 * Aligned with FHIR AllergyIntolerance resource, Migration 001 DB schema,
 * and GraphQL allergy-intolerance schema for patient safety tracking.
 */

import { z } from 'zod';
import { uuid, date } from '../validators/common.js';

/**
 * Criticality of the allergy or intolerance risk
 * Matches GraphQL Criticality enum (lowercase with underscore)
 * FHIR: http://hl7.org/fhir/allergy-intolerance-criticality
 */
export const CriticalityEnum = z.enum(['low', 'high', 'unable_to_assess']);

/**
 * Category of the identified substance
 * Matches GraphQL AllergyCategory enum
 * FHIR: http://hl7.org/fhir/allergy-intolerance-category
 */
export const CategoryEnum = z.enum(['food', 'medication', 'environment', 'biologic']);

/**
 * Clinical status of the allergy or intolerance
 * Matches GraphQL ClinicalStatus enum
 * FHIR: http://hl7.org/fhir/allergy-intolerance-clinical
 */
export const ClinicalStatusEnum = z.enum(['active', 'inactive', 'resolved']);

/**
 * Verification status of the allergy or intolerance
 * Matches GraphQL VerificationStatus enum
 * FHIR: http://hl7.org/fhir/allergyintolerance-verification
 */
export const VerificationStatusEnum = z.enum(['confirmed', 'unconfirmed', 'refuted']);

/**
 * Type of allergy or intolerance
 * Matches GraphQL AllergyType enum
 * FHIR: http://hl7.org/fhir/allergy-intolerance-type
 */
export const AllergyTypeEnum = z.enum(['allergy', 'intolerance']);

/**
 * Severity of the reaction
 * Matches GraphQL ReactionSeverity enum
 * FHIR: http://hl7.org/fhir/reaction-event-severity
 */
export const ReactionSeverityEnum = z.enum(['mild', 'moderate', 'severe']);

/**
 * RxNorm code validator
 * RxNorm codes are numeric strings (e.g., "314076" for lisinopril)
 * Optional field for standardized substance coding
 */
export const RxNormCodeValidator = z
  .string()
  .regex(/^\d+$/, 'RxNorm code must be a numeric string')
  .optional();

/**
 * SNOMED CT code validator
 * SNOMED codes are numeric strings
 */
export const SnomedCodeValidator = z
  .string()
  .regex(/^\d+$/, 'SNOMED code must be a numeric string')
  .optional();

/**
 * Schema for creating a new allergy/intolerance record
 * Aligned with GraphQL CreateAllergyInput
 */
export const CreateAllergySchema = z
  .object({
    patientId: uuid,
    textDescription: z
      .string()
      .trim()
      .min(1, 'Substance name is required')
      .max(500, 'Substance name must be 500 characters or less'),

    // Clinical status
    clinicalStatus: ClinicalStatusEnum.default('active'),
    verificationStatus: VerificationStatusEnum.default('confirmed'),

    // Allergy details
    type: AllergyTypeEnum.optional(),
    category: CategoryEnum,
    criticality: CriticalityEnum,

    // Substance coding
    rxnormCode: RxNormCodeValidator,
    rxnormDisplay: z.string().trim().max(500).optional(),
    snomedCode: SnomedCodeValidator,
    snomedDisplay: z.string().trim().max(500).optional(),

    // Reaction details
    reactionManifestation: z
      .array(z.string().trim().min(1, 'Reaction manifestation cannot be empty'))
      .optional(),
    reactionSeverity: ReactionSeverityEnum.optional(),
    reactionDescription: z.string().trim().max(2000, 'Reaction description must be 2000 characters or less').optional(),

    // Dates
    onsetDate: date.optional(),
    lastOccurrence: date.optional(),
  })
  .refine(
    (data) => {
      // If reactionManifestation is provided and not empty, reactionSeverity must be provided
      if (data.reactionManifestation && data.reactionManifestation.length > 0) {
        return data.reactionSeverity !== undefined;
      }
      return true;
    },
    {
      message: 'Reaction severity is required when reaction manifestation is provided',
      path: ['reactionSeverity'],
    }
  );

/**
 * Schema for updating an existing allergy/intolerance record
 * All fields optional except id (partial update)
 * Aligned with GraphQL UpdateAllergyInput
 */
export const UpdateAllergySchema = z
  .object({
    id: uuid,
    textDescription: z
      .string()
      .trim()
      .min(1, 'Substance name is required')
      .max(500, 'Substance name must be 500 characters or less')
      .optional(),

    // Clinical status
    clinicalStatus: ClinicalStatusEnum.optional(),
    verificationStatus: VerificationStatusEnum.optional(),

    // Allergy details
    type: AllergyTypeEnum.optional(),
    category: CategoryEnum.optional(),
    criticality: CriticalityEnum.optional(),

    // Substance coding
    rxnormCode: RxNormCodeValidator,
    rxnormDisplay: z.string().trim().max(500).optional(),
    snomedCode: SnomedCodeValidator,
    snomedDisplay: z.string().trim().max(500).optional(),

    // Reaction details
    reactionManifestation: z
      .array(z.string().trim().min(1, 'Reaction manifestation cannot be empty'))
      .optional(),
    reactionSeverity: ReactionSeverityEnum.optional(),
    reactionDescription: z.string().trim().max(2000, 'Reaction description must be 2000 characters or less').optional(),

    // Dates
    onsetDate: date.optional(),
    lastOccurrence: date.optional(),
  })
  .refine(
    (data) => {
      // If reactionManifestation is provided and not empty, reactionSeverity must be provided
      if (data.reactionManifestation && data.reactionManifestation.length > 0) {
        return data.reactionSeverity !== undefined;
      }
      return true;
    },
    {
      message: 'Reaction severity is required when reaction manifestation is provided',
      path: ['reactionSeverity'],
    }
  );

/**
 * Schema for resolving (marking as resolved) an allergy/intolerance
 * Sets clinicalStatus to 'resolved' in the backend
 */
export const ResolveAllergySchema = z.object({
  id: uuid,
});

// Export inferred types
export type CreateAllergyInput = z.infer<typeof CreateAllergySchema>;
export type UpdateAllergyInput = z.infer<typeof UpdateAllergySchema>;
export type ResolveAllergyInput = z.infer<typeof ResolveAllergySchema>;
