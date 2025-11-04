/**
 * Patient Domain Types
 *
 * Type definitions for patient records and demographics.
 */

/**
 * Patient entity (domain model)
 */
export interface Patient {
  id: string;
  organizationId: string;
  userId?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender?: string;
  email?: string;
  phone?: string;
  medicalRecordNumber?: string;
  assignedClinicianId?: string;
  medicalHistory?: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

/**
 * Database patient row (snake_case)
 */
export interface DbPatient {
  id: string;
  organization_id: string;
  user_id?: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: string;
  email?: string;
  phone?: string;
  medical_record_number?: string;
  assigned_clinician_id?: string;
  medical_history?: Record<string, unknown>;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  created_by?: string;
  updated_by?: string;
}

/**
 * Input for creating a patient
 */
export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender?: string;
  email?: string;
  phone?: string;
  medicalRecordNumber?: string;
  assignedClinicianId?: string;
  medicalHistory?: Record<string, unknown>;
}

/**
 * Input for updating a patient
 */
export interface UpdatePatientInput {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  gender?: string;
  email?: string;
  phone?: string;
  medicalRecordNumber?: string;
  assignedClinicianId?: string;
  medicalHistory?: Record<string, unknown>;
  isActive?: boolean;
}
