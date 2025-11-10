/**
 * Allergy Intolerance Validation Schemas
 *
 * Zod schemas for allergy and intolerance validation.
 * Aligns with FHIR AllergyIntolerance resource for patient safety tracking.
 */

import { z } from 'zod';
import { uuid, date } from '../validators/common.js';

/**
 * Criticality of the allergy or intolerance risk
 * FHIR: http://hl7.org/fhir/allergy-intolerance-criticality
 */
export const CriticalityEnum = z.enum(['low', 'high', 'unable-to-assess']);

/**
 * Category of the identified substance
 * FHIR: http://hl7.org/fhir/allergy-intolerance-category
 */
export const CategoryEnum = z.enum(['food', 'medication', 'environment', 'biologic']);

/**
 * Clinical status of the allergy or intolerance
 * FHIR: http://hl7.org/fhir/allergy-intolerance-clinical
 */
export const ClinicalStatusEnum = z.enum(['active', 'inactive', 'resolved']);

/**
 * Severity of the reaction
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
 * Schema for creating a new allergy/intolerance record
 */
export const CreateAllergySchema = z
  .object({
    patientId: uuid,
    textDescription: z
      .string()
      .trim()
      .min(1, 'Substance name is required')
      .max(255, 'Substance name must be 255 characters or less'),
    rxnormCode: RxNormCodeValidator,
    category: CategoryEnum,
    criticality: CriticalityEnum,
    clinicalStatus: ClinicalStatusEnum.default('active'),
    reactionManifestation: z
      .array(z.string().trim().min(1, 'Reaction manifestation cannot be empty'))
      .optional(),
    reactionSeverity: ReactionSeverityEnum.optional(),
    reactionDescription: z.string().trim().max(2000, 'Reaction description must be 2000 characters or less').optional(),
    onsetDate: date.optional(),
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
 */
export const UpdateAllergySchema = z
  .object({
    id: uuid,
    textDescription: z
      .string()
      .trim()
      .min(1, 'Substance name is required')
      .max(255, 'Substance name must be 255 characters or less')
      .optional(),
    rxnormCode: RxNormCodeValidator,
    category: CategoryEnum.optional(),
    criticality: CriticalityEnum.optional(),
    clinicalStatus: ClinicalStatusEnum.optional(),
    reactionManifestation: z
      .array(z.string().trim().min(1, 'Reaction manifestation cannot be empty'))
      .optional(),
    reactionSeverity: ReactionSeverityEnum.optional(),
    reactionDescription: z.string().trim().max(2000, 'Reaction description must be 2000 characters or less').optional(),
    onsetDate: date.optional(),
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
