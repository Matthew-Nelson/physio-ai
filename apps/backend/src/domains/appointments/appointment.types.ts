/**
 * Appointment Types
 *
 * Domain types for the appointments domain.
 * Appointments represent scheduled visits between patients and clinicians.
 */

/**
 * Appointment status enum
 */
export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

/**
 * Appointment type (nature of visit)
 */
export type AppointmentType = 'initial_eval' | 'follow_up' | 'rom_assessment';

/**
 * Domain entity (camelCase)
 */
export interface Appointment {
  id: string;
  patientId: string;
  clinicianId: string;
  organizationId: string;
  caseId?: string;
  scheduledStart: string; // ISO string
  scheduledEnd: string; // ISO string
  actualStart?: string; // ISO string
  actualEnd?: string; // ISO string
  appointmentType: string;
  status: AppointmentStatus;
  notes?: string;
  cancellationReason?: string;
  romSessionId?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

/**
 * Database row (snake_case)
 */
export interface DbAppointment {
  id: string;
  patient_id: string;
  clinician_id: string;
  organization_id: string;
  case_id: string | null;
  scheduled_start: Date;
  scheduled_end: Date;
  actual_start: Date | null;
  actual_end: Date | null;
  appointment_type: string;
  status: string;
  notes: string | null;
  cancellation_reason: string | null;
  rom_session_id: string | null;
  created_at: Date;
  updated_at: Date;
  created_by: string;
  updated_by: string | null;
}

/**
 * Input for creating a new appointment
 */
export interface CreateAppointmentInput {
  patientId: string;
  caseId?: string;
  scheduledStart: string; // ISO string or parseable date
  scheduledEnd: string; // ISO string or parseable date
  appointmentType: string;
  notes?: string;
}

/**
 * Input for updating an existing appointment
 */
export interface UpdateAppointmentInput {
  scheduledStart?: string;
  scheduledEnd?: string;
  status?: AppointmentStatus;
  notes?: string;
  actualStart?: string;
  actualEnd?: string;
}

/**
 * Filter options for querying appointments
 */
export interface AppointmentFilters {
  patientId?: string;
  clinicianId?: string;
  status?: AppointmentStatus;
  startDate?: Date;
  endDate?: Date;
}
