/**
 * Medication Validation Schemas
 *
 * Zod schemas for medication validation.
 * Aligned with FHIR MedicationStatement resource, Migration 001 DB schema,
 * and GraphQL medication schema for current medication tracking.
 */

import { z } from 'zod';
import { uuid, date } from '../validators/common.js';

/**
 * Status of the medication statement
 * Matches GraphQL MedicationStatus enum (lowercase with underscore)
 * FHIR: http://hl7.org/fhir/medication-statement-status
 */
export const MedicationStatusEnum = z.enum(['active', 'completed', 'stopped', 'on_hold', 'intended']);

/**
 * Route of medication administration
 * Matches GraphQL MedicationRoute enum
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
 * Medication adherence status (USCDI v3 Required)
 * FHIR: US Core Medication Adherence Extension
 */
export const AdherenceStatusEnum = z.enum(['taking', 'not-taking', 'unknown']);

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
 * Aligned with GraphQL CreateMedicationInput
 */
export const CreateMedicationSchema = z.object({
  patientId: uuid,
  textDescription: z
    .string()
    .trim()
    .min(1, 'Medication name is required')
    .max(500, 'Medication name must be 500 characters or less'),
  rxnormCode: RxNormCodeValidator,
  rxnormDisplay: z
    .string()
    .trim()
    .max(500, 'RxNorm display must be 500 characters or less')
    .optional(),
  dosageText: z
    .string()
    .trim()
    .max(1000, 'Dosage instructions must be 1000 characters or less')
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
    .max(20, 'Frequency period unit must be 20 characters or less')
    .optional(),
  route: MedicationRouteEnum.optional(),
  status: MedicationStatusEnum.default('active'),
  effectiveStartDate: date.optional(),
  effectiveEndDate: date.optional(),

  // Indication fields (USCDI v3 Required)
  indicationCode: z.string().trim().max(50).optional(), // ICD-10 code
  indicationText: z.string().trim().max(1000).optional(),
  indicationConditionId: uuid.optional(),

  // Medication Adherence (USCDI v3 Required)
  adherenceStatus: AdherenceStatusEnum.optional(),
});

/**
 * Schema for updating an existing medication record
 * All fields optional except id (partial update)
 * Aligned with GraphQL UpdateMedicationInput
 */
export const UpdateMedicationSchema = z.object({
  textDescription: z
    .string()
    .trim()
    .min(1, 'Medication name is required')
    .max(500, 'Medication name must be 500 characters or less')
    .optional(),
  rxnormCode: RxNormCodeValidator,
  rxnormDisplay: z
    .string()
    .trim()
    .max(500, 'RxNorm display must be 500 characters or less')
    .optional(),
  dosageText: z
    .string()
    .trim()
    .max(1000, 'Dosage instructions must be 1000 characters or less')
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
    .max(20, 'Frequency period unit must be 20 characters or less')
    .optional(),
  route: MedicationRouteEnum.optional(),
  status: MedicationStatusEnum.optional(),
  effectiveStartDate: date.optional(),
  effectiveEndDate: date.optional(),

  // Indication fields (USCDI v3 Required)
  indicationCode: z.string().trim().max(50).optional(),
  indicationText: z.string().trim().max(1000).optional(),
  indicationConditionId: uuid.optional(),

  // Medication Adherence (USCDI v3 Required)
  adherenceStatus: AdherenceStatusEnum.optional(),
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
