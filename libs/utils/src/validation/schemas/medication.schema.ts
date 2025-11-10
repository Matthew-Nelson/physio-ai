/**
 * Medication Validation Schemas
 *
 * Zod schemas for medication validation.
 * Aligns with FHIR MedicationStatement resource for current medication tracking.
 */

import { z } from 'zod';
import { uuid, date } from '../validators/common.js';

/**
 * Status of the medication statement
 * FHIR: http://hl7.org/fhir/medication-statement-status
 */
export const MedicationStatusEnum = z.enum(['active', 'completed', 'stopped', 'on_hold']);

/**
 * Route of medication administration
 * FHIR: http://hl7.org/fhir/route-codes
 */
export const MedicationRouteEnum = z.enum([
  'oral',
  'topical',
  'transdermal',
  'injection',
  'inhalation',
  'other',
]);

/**
 * RxNorm code validator
 * RxNorm codes are numeric strings (e.g., "314076" for lisinopril)
 * Optional field for standardized medication coding
 */
export const RxNormCodeValidator = z
  .string()
  .regex(/^\d+$/, 'RxNorm code must be a numeric string')
  .optional();

/**
 * Schema for creating a new medication record
 */
export const CreateMedicationSchema = z.object({
  patientId: uuid,
  textDescription: z
    .string()
    .trim()
    .min(1, 'Medication name is required')
    .max(255, 'Medication name must be 255 characters or less'),
  rxnormCode: RxNormCodeValidator,
  rxnormDisplay: z
    .string()
    .trim()
    .max(255, 'RxNorm display must be 255 characters or less')
    .optional(),
  dosageText: z
    .string()
    .trim()
    .max(500, 'Dosage instructions must be 500 characters or less')
    .optional(),
  doseValue: z.number().positive('Dose value must be a positive number').optional(),
  doseUnit: z.string().trim().max(50, 'Dose unit must be 50 characters or less').optional(),
  frequencyValue: z
    .number()
    .int('Frequency value must be an integer')
    .positive('Frequency value must be a positive integer')
    .optional(),
  frequencyPeriod: z.number().positive('Frequency period must be a positive number').optional(),
  frequencyPeriodUnit: z
    .string()
    .trim()
    .max(50, 'Frequency period unit must be 50 characters or less')
    .optional(),
  route: MedicationRouteEnum.optional(),
  status: MedicationStatusEnum.default('active'),
  effectiveStartDate: date.optional(),
  notes: z.string().trim().max(2000, 'Notes must be 2000 characters or less').optional(),
});

/**
 * Schema for updating an existing medication record
 * All fields optional except id (partial update)
 */
export const UpdateMedicationSchema = z.object({
  id: uuid,
  textDescription: z
    .string()
    .trim()
    .min(1, 'Medication name is required')
    .max(255, 'Medication name must be 255 characters or less')
    .optional(),
  rxnormCode: RxNormCodeValidator,
  rxnormDisplay: z
    .string()
    .trim()
    .max(255, 'RxNorm display must be 255 characters or less')
    .optional(),
  dosageText: z
    .string()
    .trim()
    .max(500, 'Dosage instructions must be 500 characters or less')
    .optional(),
  doseValue: z.number().positive('Dose value must be a positive number').optional(),
  doseUnit: z.string().trim().max(50, 'Dose unit must be 50 characters or less').optional(),
  frequencyValue: z
    .number()
    .int('Frequency value must be an integer')
    .positive('Frequency value must be a positive integer')
    .optional(),
  frequencyPeriod: z.number().positive('Frequency period must be a positive number').optional(),
  frequencyPeriodUnit: z
    .string()
    .trim()
    .max(50, 'Frequency period unit must be 50 characters or less')
    .optional(),
  route: MedicationRouteEnum.optional(),
  status: MedicationStatusEnum.optional(),
  effectiveStartDate: date.optional(),
  notes: z.string().trim().max(2000, 'Notes must be 2000 characters or less').optional(),
});

/**
 * Schema for stopping a medication
 * Requires both id and effectiveEndDate to properly track when medication was discontinued
 */
export const StopMedicationSchema = z.object({
  id: uuid,
  effectiveEndDate: date,
});

// Export inferred types
export type CreateMedicationInput = z.infer<typeof CreateMedicationSchema>;
export type UpdateMedicationInput = z.infer<typeof UpdateMedicationSchema>;
export type StopMedicationInput = z.infer<typeof StopMedicationSchema>;
