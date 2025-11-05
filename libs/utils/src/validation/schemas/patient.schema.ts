/**
 * Patient Validation Schemas
 *
 * Zod schemas for patient-related inputs.
 * These provide runtime validation for PHI (Protected Health Information) data.
 */

import { z } from 'zod';
import { dateString, nonEmptyString } from '../validators/common.js';

/**
 * Schema for createPatient mutation
 * Validates patient creation with all demographics and clinical data
 */
export const CreatePatientSchema = z.object({
  firstName: nonEmptyString('First name', 100),
  lastName: nonEmptyString('Last name', 100),
  dateOfBirth: dateString,
  gender: z.string().max(50).optional(),
  email: z.string().email('Invalid email format').max(255).optional(),
  phone: z.string().regex(/^\+?[1-9]\d{6,14}$/, 'Invalid phone number format').optional(),
  medicalRecordNumber: z.string().max(50).optional(),
  assignedClinicianId: z.string().uuid('Invalid ID format').optional(),
  medicalHistory: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Schema for updatePatient mutation
 * All fields optional (partial update)
 */
export const UpdatePatientSchema = CreatePatientSchema.partial().extend({
  isActive: z.boolean().optional(),
});

// Export inferred types
export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;
export type UpdatePatientInput = z.infer<typeof UpdatePatientSchema>;
