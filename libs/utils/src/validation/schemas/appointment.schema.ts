/**
 * Appointment Validation Schemas
 *
 * Zod schemas for appointment-related inputs.
 * These provide runtime validation for scheduling and appointment management.
 */

import { z } from 'zod';
import { uuid, dateTime, nonEmptyString } from '../validators/common.js';

/**
 * Enum for appointment status values
 */
export const AppointmentStatusEnum = z.enum([
  'SCHEDULED',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
]);

/**
 * Schema for createAppointment mutation
 * Validates appointment creation with time range validation
 */
export const CreateAppointmentSchema = z
  .object({
    patientId: uuid,
    caseId: uuid.optional(),
    scheduledStart: dateTime,
    scheduledEnd: dateTime,
    appointmentType: nonEmptyString('Appointment type', 100),
    notes: z.string().max(2000).optional(),
  })
  .refine(
    (data: { scheduledStart: string; scheduledEnd: string }) => {
      return new Date(data.scheduledEnd) > new Date(data.scheduledStart);
    },
    {
      message: 'Scheduled end must be after scheduled start',
      path: ['scheduledEnd'],
    }
  );

/**
 * Schema for updateAppointment mutation
 * Validates partial appointment updates with conditional time validation
 */
export const UpdateAppointmentSchema = z
  .object({
    scheduledStart: dateTime.optional(),
    scheduledEnd: dateTime.optional(),
    status: AppointmentStatusEnum.optional(),
    notes: z.string().max(2000).optional(),
    actualStart: dateTime.optional(),
    actualEnd: dateTime.optional(),
  })
  .refine(
    (data: { scheduledStart?: string; scheduledEnd?: string }) => {
      if (data.scheduledStart && data.scheduledEnd) {
        return new Date(data.scheduledEnd) > new Date(data.scheduledStart);
      }
      return true;
    },
    {
      message: 'Scheduled end must be after scheduled start',
      path: ['scheduledEnd'],
    }
  );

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
