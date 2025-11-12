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
  it('should accept scheduled status', () => {
    expect(() => AppointmentStatusEnum.parse('scheduled')).not.toThrow();
  });

  it('should accept confirmed status', () => {
    expect(() => AppointmentStatusEnum.parse('confirmed')).not.toThrow();
  });

  it('should accept arrived status', () => {
    expect(() => AppointmentStatusEnum.parse('arrived')).not.toThrow();
  });

  it('should accept completed status', () => {
    expect(() => AppointmentStatusEnum.parse('completed')).not.toThrow();
  });

  it('should accept cancelled status', () => {
    expect(() => AppointmentStatusEnum.parse('cancelled')).not.toThrow();
  });

  it('should accept no-show status', () => {
    expect(() => AppointmentStatusEnum.parse('no-show')).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => AppointmentStatusEnum.parse('pending')).toThrow();
  });
});

describe('CreateAppointmentSchema', () => {
  const validInput = {
    patientId: '123e4567-e89b-12d3-a456-426614174000',
    appointmentDate: '2024-01-15T14:00:00Z',
    appointmentType: 'Initial Consultation',
  };

  it('should accept valid appointment creation', () => {
    expect(() => CreateAppointmentSchema.parse(validInput)).not.toThrow();
  });

  it('should accept valid appointment with all optional fields', () => {
    const fullInput = {
      ...validInput,
      caseId: '223e4567-e89b-12d3-a456-426614174001',
      durationMinutes: 60,
      reason: 'Shoulder pain',
      notes: 'First visit for patient',
    };
    expect(() => CreateAppointmentSchema.parse(fullInput)).not.toThrow();
  });

  it('should reject missing patientId', () => {
    const { patientId, ...input } = validInput;
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject missing appointmentDate', () => {
    const { appointmentDate, ...input } = validInput;
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject invalid patientId format', () => {
    const input = { ...validInput, patientId: 'not-a-uuid' };
    expect(() => CreateAppointmentSchema.parse(input)).toThrow('Invalid ID format');
  });

  it('should reject invalid appointmentDate format', () => {
    const input = { ...validInput, appointmentDate: 'not-a-date' };
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject appointmentType that is too long', () => {
    const input = { ...validInput, appointmentType: 'a'.repeat(101) };
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject negative durationMinutes', () => {
    const input = { ...validInput, durationMinutes: 0 };
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject durationMinutes exceeding 8 hours', () => {
    const input = { ...validInput, durationMinutes: 481 };
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });

  it('should accept durationMinutes within valid range', () => {
    const input = { ...validInput, durationMinutes: 90 };
    expect(() => CreateAppointmentSchema.parse(input)).not.toThrow();
  });

  it('should reject notes that are too long', () => {
    const input = { ...validInput, notes: 'a'.repeat(2001) };
    expect(() => CreateAppointmentSchema.parse(input)).toThrow();
  });
});

describe('UpdateAppointmentSchema', () => {
  it('should accept partial updates', () => {
    expect(() => UpdateAppointmentSchema.parse({ notes: 'Updated notes' })).not.toThrow();
  });

  it('should accept valid status update', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({ status: 'completed' })
    ).not.toThrow();
  });

  it('should accept appointmentDate update', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({ appointmentDate: '2024-01-20T10:00:00Z' })
    ).not.toThrow();
  });

  it('should accept durationMinutes update', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({ durationMinutes: 45 })
    ).not.toThrow();
  });

  it('should accept encounterId update', () => {
    expect(() =>
      UpdateAppointmentSchema.parse({
        encounterId: '123e4567-e89b-12d3-a456-426614174000',
      })
    ).not.toThrow();
  });

  it('should reject invalid status', () => {
    expect(() => UpdateAppointmentSchema.parse({ status: 'INVALID' })).toThrow();
  });

  it('should reject invalid encounterId format', () => {
    expect(() => UpdateAppointmentSchema.parse({ encounterId: 'not-a-uuid' })).toThrow(
      'Invalid ID format'
    );
  });
});

describe('CancelAppointmentSchema', () => {
  const validInput = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    reason: 'Patient requested cancellation',
  };

  it('should accept valid cancellation', () => {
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

  it('should reject invalid id format', () => {
    const input = { ...validInput, id: 'not-a-uuid' };
    expect(() => CancelAppointmentSchema.parse(input)).toThrow('Invalid ID format');
  });

  it('should reject empty reason', () => {
    const input = { ...validInput, reason: '' };
    expect(() => CancelAppointmentSchema.parse(input)).toThrow();
  });

  it('should reject reason that is too long', () => {
    const input = { ...validInput, reason: 'a'.repeat(501) };
    expect(() => CancelAppointmentSchema.parse(input)).toThrow();
  });
});
