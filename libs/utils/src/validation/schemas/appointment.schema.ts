/**
 * Appointment Validation Schemas
 *
 * Zod schemas for appointment-related inputs.
 * These provide runtime validation for scheduling and appointment management.
 */

import { z } from 'zod';
import { uuid, dateTime, nonEmptyString } from '../validators/common.js';

/**
 * Enum for appointment status values (lowercase to match database)
 */
export const AppointmentStatusEnum = z.enum([
  'scheduled',
  'confirmed',
  'arrived',
  'completed',
  'cancelled',
  'no-show',
]);

/**
 * Schema for createAppointment mutation
 * Validates appointment creation with date and duration
 */
export const CreateAppointmentSchema = z.object({
  patientId: uuid,
  caseId: uuid.optional(),
  appointmentDate: dateTime,
  durationMinutes: z.number().int().min(1, 'Duration must be at least 1 minute').max(480, 'Duration cannot exceed 8 hours').optional(),
  appointmentType: nonEmptyString('Appointment type', 100).optional(),
  reason: z.string().max(1000).optional(),
  notes: z.string().max(2000).optional(),
});

/**
 * Schema for updateAppointment mutation
 * Validates partial appointment updates
 */
export const UpdateAppointmentSchema = z.object({
  appointmentDate: dateTime.optional(),
  durationMinutes: z.number().int().min(1).max(480).optional(),
  status: AppointmentStatusEnum.optional(),
  appointmentType: z.string().max(100).optional(),
  reason: z.string().max(1000).optional(),
  notes: z.string().max(2000).optional(),
  encounterId: uuid.optional(),
});

/**
 * Schema for cancelAppointment mutation
 * Validates appointment cancellation with reason
 */
export const CancelAppointmentSchema = z.object({
  id: uuid,
  reason: nonEmptyString('Cancellation reason', 500),
});

// Export inferred types
export type CreateAppointmentInput = z.infer<typeof CreateAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof UpdateAppointmentSchema>;
export type CancelAppointmentInput = z.infer<typeof CancelAppointmentSchema>;
