/**
 * Appointment Types
 *
 * Domain types for the appointments domain.
 * Appointments represent scheduled visits between patients and clinicians.
 */

/**
 * Appointment status enum (lowercase to match database constraint)
 */
export enum AppointmentStatus {
  SCHEDULED = 'scheduled',
  CONFIRMED = 'confirmed',
  ARRIVED = 'arrived',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  NO_SHOW = 'no-show',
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
  appointmentDate: string; // ISO string
  durationMinutes: number;
  appointmentType?: string;
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  encounterId?: string; // Links to encounter when completed
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  createdBy: string; // User ID who created the appointment
}

/**
 * Database row (snake_case)
 */
export interface DbAppointment {
  id: string;
  patient_id: string;
  clinician_id: string;
  organization_id: string;
  appointment_date: Date;
  duration_minutes: number;
  appointment_type: string | null;
  status: string;
  reason: string | null;
  notes: string | null;
  encounter_id: string | null;
  created_at: Date;
  updated_at: Date;
  created_by: string;
}

/**
 * Input for creating a new appointment
 */
export interface CreateAppointmentInput {
  patientId: string;
  appointmentDate: string; // ISO string or parseable date
  durationMinutes?: number; // Default: 60
  appointmentType?: string;
  reason?: string;
  notes?: string;
}

/**
 * Input for updating an existing appointment
 */
export interface UpdateAppointmentInput {
  appointmentDate?: string;
  durationMinutes?: number;
  status?: AppointmentStatus;
  reason?: string;
  notes?: string;
  encounterId?: string;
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
