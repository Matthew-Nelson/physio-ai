/**
 * Patient Validation Schemas
 *
 * Zod schemas for patient-related inputs.
 * These provide runtime validation for PHI (Protected Health Information) data.
 */

import { z } from 'zod';
import { date, nonEmptyString, email as emailValidator, phone as phoneValidator, uuid } from '../validators/common.js';

/**
 * Medical History Schema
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
 * Validates patient creation with all demographics and clinical data
 */
export const CreatePatientSchema = z.object({
  firstName: nonEmptyString('First name', 100),
  lastName: nonEmptyString('Last name', 100),
  dateOfBirth: date,
  gender: z.string().trim().max(50).optional(),
  email: emailValidator.optional(),
  phone: phoneValidator,
  medicalRecordNumber: z.string().trim().max(50).optional(),
  assignedClinicianId: uuid.optional(),
  medicalHistory: MedicalHistorySchema,
});

/**
 * Schema for updatePatient mutation
 * All fields optional (partial update)
 */
export const UpdatePatientSchema = CreatePatientSchema.partial().extend({
  isActive: z.boolean().optional(),
});

// Export inferred types
export type MedicalHistory = z.infer<typeof MedicalHistorySchema>;
export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;
export type UpdatePatientInput = z.infer<typeof UpdatePatientSchema>;
