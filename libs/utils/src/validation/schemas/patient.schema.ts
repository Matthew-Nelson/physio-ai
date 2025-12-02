/**
 * Patient Validation Schemas
 *
 * Zod schemas for patient-related inputs.
 * Aligned with USCDI v3 and Migration 001 database schema.
 * These provide runtime validation for PHI (Protected Health Information) data.
 */

import { z } from 'zod';
import { date, nonEmptyString, optionalEmail, phone, uuid } from '../validators/common.js';

/**
 * US State codes (50 states + 6 territories)
 * Matches database constraint in patients table
 */
export const USStateEnum = z.enum([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC', 'PR', 'VI', 'GU', 'AS', 'MP', // Territories
]);

/**
 * Sex options (US Core Sex Extension)
 */
export const SexEnum = z.enum(['male', 'female', 'other', 'unknown']);

/**
 * Disability status options
 */
export const DisabilityStatusEnum = z.enum(['none', 'mild', 'moderate', 'severe', 'profound']);

/**
 * Medical History Schema (legacy - for backward compatibility)
 * Explicit structure for medical history PHI data
 * All fields are optional to accommodate varying patient records
 */
export const MedicalHistorySchema = z.object({
  conditions: z.array(z.string()).optional(),
  allergies: z.array(z.string()).optional(),
  medications: z.array(z.string()).optional(),
  surgeries: z.array(z.string()).optional(),
  familyHistory: z.string().optional(),
  notes: z.string().optional(),
}).optional();

/**
 * Schema for createPatient mutation
 * Validates patient creation with all USCDI v3 demographics and clinical data
 * Aligned with GraphQL CreatePatientInput and Migration 001 database schema
 */
export const CreatePatientSchema = z.object({
  // Name fields (USCDI v3 Required)
  firstName: nonEmptyString('First name', 100),
  middleName: z.string().trim().max(100).optional(),
  lastName: nonEmptyString('Last name', 100),
  suffix: z.string().trim().max(20).optional(), // Jr., Sr., III, MD, PhD

  // Previous name (USCDI v3 Required)
  previousFirstName: z.string().trim().max(100).optional(),
  previousMiddleName: z.string().trim().max(100).optional(),
  previousLastName: z.string().trim().max(100).optional(),

  // Demographics (USCDI v3 Required)
  dateOfBirth: date,
  sex: SexEnum.optional(), // US Core Sex Extension
  dateOfDeath: date.optional(),

  // Contact
  email: optionalEmail, // Optional, empty string → undefined
  phone: phone, // Required - primary contact method

  // Address (current) - USCDI v3 Required
  addressLine1: z.string().trim().max(255).optional(),
  addressLine2: z.string().trim().max(255).optional(),
  city: z.string().trim().max(100).optional(),
  state: USStateEnum.optional(),
  zipCode: z.string().trim().max(10).optional(),
  country: z.string().trim().max(2).default('US').optional(), // ISO 3166-1 alpha-2

  // Address (previous) - USCDI v3 Required
  previousAddressLine1: z.string().trim().max(255).optional(),
  previousAddressLine2: z.string().trim().max(255).optional(),
  previousCity: z.string().trim().max(100).optional(),
  previousState: USStateEnum.optional(),
  previousZipCode: z.string().trim().max(10).optional(),
  previousCountry: z.string().trim().max(2).optional(),

  // Language & Communication (USCDI v3 Required)
  preferredLanguage: z.string().trim().max(10).optional(), // ISO 639-2 code
  interpreterNeeded: z.boolean().optional(),

  // Race & Ethnicity (USCDI v3 Required - Data Class #9)
  raceCode: z.string().trim().max(20).optional(), // OMB Race category codes
  raceDisplay: z.string().trim().max(255).optional(),
  ethnicityCode: z.string().trim().max(20).optional(), // OMB Ethnicity category codes
  ethnicityDisplay: z.string().trim().max(255).optional(),
  tribalAffiliation: z.array(z.string().trim().max(255)).optional(),

  // Health Status (USCDI v3 - Data Class #10)
  disabilityStatus: DisabilityStatusEnum.optional(),
  disabilityDescription: z.string().trim().max(2000).optional(),
  isPregnant: z.boolean().optional(),
  estimatedDueDate: date.optional(),
  pregnancyStatusLastUpdated: date.optional(),

  // Clinical
  medicalRecordNumber: z.string().trim().max(100).optional(),
  assignedClinicianId: uuid.optional(),

  // Legacy (backward compatibility)
  medicalHistory: MedicalHistorySchema,
});

/**
 * Schema for updatePatient mutation
 * All fields optional (partial update)
 */
export const UpdatePatientSchema = CreatePatientSchema.partial();

// Export inferred types
export type MedicalHistory = z.infer<typeof MedicalHistorySchema>;
export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;
export type UpdatePatientInput = z.infer<typeof UpdatePatientSchema>;
