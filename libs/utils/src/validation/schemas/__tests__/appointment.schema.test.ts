/**
 * Appointment Schema Tests
 */

import { describe, it, expect } from '@jest/globals';
import {
  AppointmentStatusEnum,
  CreateAppointmentSchema,
  UpdateAppointmentSchema,
  CancelAppointmentSchema,
} from '../appointment.schema';

describe('AppointmentStatusEnum', () => {
  it('should accept SCHEDULED status', () => {
    expect(() => AppointmentStatusEnum.parse('SCHEDULED')).not.toThrow();
  });

  it('should accept CONFIRMED status', () => {
    expect(() => AppointmentStatusEnum.parse('CONFIRMED')).not.toThrow();
  });

  it('should accept IN_PROGRESS status', () => {
    expect(() => AppointmentStatusEnum.parse('IN_PROGRESS')).not.toThrow();
  });

  it('should accept COMPLETED status', () => {
    expect(() => AppointmentStatusEnum.parse('COMPLETED')).not.toThrow();
  });

  it('should accept CANCELLED status', () => {
    expect(() => AppointmentStatusEnum.parse('CANCELLED')).not.toThrow();
  });

  it('should accept NO_SHOW status', () => {
    expect(() => AppointmentStatusEnum.parse('NO_SHOW')).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => AppointmentStatusEnum.parse('PENDING')).toThrow();
  });
});

describe('CreateAppointmentSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    scheduledStart: '2024-01-15T14:00:00Z',
    scheduledEnd: '2024-01-15T15:00:00Z',
    appointmentType: 'Initial Consultation',
  };

  it('should accept valid appointment creation', () => {
    expect(() => CreateAppointmentSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid appointment with all optional fields', () => {
    const fullInput = {
      ...validInput,
      caseId: '223e4567-e89b-12d3-a456-426614174001',
      notes: 'First visit for patient',
    };
    expect(() => CreateAppointmentSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject missing scheduledStart', () => {
    const { scheduledStart, ...input } = validInput;
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject missing scheduledEnd', () => {
    const { scheduledEnd, ...input } = validInput;
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject missing appointmentType', () => {
    const { appointmentType, ...input } = validInput;
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for patientId', () => {
    expect(() =>
      CreateAppointmentSchema.parse({ ...validInput, patientId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject invalid UUID for caseId', () => {
    expect(() =>
      CreateAppointmentSchema.parse({ ...validInput, caseId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject scheduledEnd before scheduledStart', () => {
    expect(() =>
      CreateAppointmentSchema.parse({
        ...validInput,
        scheduledStart: '2024-01-15T15:00:00Z',
        scheduledEnd: '2024-01-15T14:00:00Z',
      })
    ).toThrow('Scheduled end must be after scheduled start');
  });

  it('should reject scheduledEnd same as scheduledStart', () => {
    expect(() =>
      CreateAppointmentSchema.parse({
        ...validInput,
        scheduledStart: '2024-01-15T14:00:00Z',
        scheduledEnd: '2024-01-15T14:00:00Z',
      })
    ).toThrow('Scheduled end must be after scheduled start');
  });

  it('should reject invalid dateTime format for scheduledStart', () => {
    expect(() =>
      CreateAppointmentSchema.parse({ ...validInput, scheduledStart: 'not-a-date' })
    ).toThrow();
  });

  it('should reject notes exceeding 2000 characters', () => {
    expect(() =>
      CreateAppointmentSchema.parse({ ...validInput, notes: 'a'.repeat(2001) })
    ).toThrow();
  });

  it('should reject empty appointmentType after trim', () => {
    expect(() =>
      CreateAppointmentSchema.parse({ ...validInput, appointmentType: '   ' })
    ).toThrow('Appointment type is required');
  });

  it('should reject appointmentType exceeding max length', () => {
    expect(() =>
      CreateAppointmentSchema.parse({ ...validInput, appointmentType: 'a'.repeat(101) })
    ).toThrow('Appointment type must be 100 characters or less');
  });
});

describe('UpdateAppointmentSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdateAppointmentSchema.parse({})).not.toThrow();
  });

  it('should accept valid status update', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({ status: 'COMPLETED' })
    ).not.toThrow();
  });

  it('should reject invalid status enum', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({ status: 'INVALID' })
    ).toThrow();
  });

  it('should reject scheduledEnd before scheduledStart when both provided', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({
        scheduledStart: '2024-01-15T15:00:00Z',
        scheduledEnd: '2024-01-15T14:00:00Z',
      })
    ).toThrow('Scheduled end must be after scheduled start');
  });

  it('should accept partial time update without cross-field issue', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({ scheduledStart: '2024-01-15T14:00:00Z' })
    ).not.toThrow();
  });

  it('should accept actualStart and actualEnd validation', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({
        actualStart: '2024-01-15T14:05:00Z',
        actualEnd: '2024-01-15T15:10:00Z',
      })
    ).not.toThrow();
  });

  it('should accept notes update', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({ notes: 'Patient arrived late' })
    ).not.toThrow();
  });
});

describe('CancelAppointmentSchema', () => {
  const validInput = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    reason: 'Patient requested cancellation',
  };

  it('should accept valid cancellation with reason', () => {
    expect(() => CancelAppointmentSchema.parse(validInput)).not.toThrow();
  });

  it('should reject missing id', () => {
    const { id, ...input } = validInput;
    expect(() => CancelAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject missing reason', () => {
    const { reason, ...input } = validInput;
    expect(() => CancelAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject invalid UUID for id', () => {
    expect(() =>
      CancelAppointmentSchema.parse({ ...validInput, id: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });

  it('should reject empty reason after trim', () => {
    expect(() =>
      CancelAppointmentSchema.parse({ ...validInput, reason: '   ' })
    ).toThrow('Cancellation reason is required');
  });

  it('should reject reason exceeding 500 characters', () => {
    expect(() =>
      CancelAppointmentSchema.parse({ ...validInput, reason: 'a'.repeat(501) })
    ).toThrow('Cancellation reason must be 500 characters or less');
  });
});
