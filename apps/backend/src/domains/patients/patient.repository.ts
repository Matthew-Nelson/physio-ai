/**
 * Patient Repository
 *
 * Data access layer for patient records.
 * Handles CRUD operations with multi-tenancy and audit logging.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import { Patient, DbPatient, CreatePatientInput, UpdatePatientInput } from './patient.types';

export class PatientRepository extends BaseRepository<Patient, DbPatient> {
  protected tableName = 'patients';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbPatient): Patient {
    return {
      id: row.id,
      organizationId: row.organization_id,
      userId: row.user_id || undefined,
      firstName: row.first_name,
      lastName: row.last_name,
      dateOfBirth: row.date_of_birth,
      gender: row.gender || undefined,
      email: row.email || undefined,
      phone: row.phone || undefined,
      medicalRecordNumber: row.medical_record_number || undefined,
      assignedClinicianId: row.assigned_clinician_id || undefined,
      medicalHistory: row.medical_history || undefined,
      isActive: row.is_active,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      createdBy: row.created_by || undefined,
      updatedBy: row.updated_by || undefined,
    };
  }

  /**
   * Create a new patient
   */
  async create(
    input: CreatePatientInput,
    organizationId: string,
    userId: string
  ): Promise<Patient> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, first_name, last_name, date_of_birth,
          gender, email, phone, medical_record_number,
          assigned_clinician_id, medical_history,
          is_active, created_by, updated_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *`,
        [
          organizationId,
          input.firstName,
          input.lastName,
          input.dateOfBirth,
          input.gender || null,
          input.email || null,
          input.phone || null,
          input.medicalRecordNumber || null,
          input.assignedClinicianId || null,
          input.medicalHistory ? JSON.stringify(input.medicalHistory) : null,
          true, // is_active
          userId,
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create patient: ${error}`);
    }
  }

  /**
   * Custom update with field mapping
   */
  override async update(
    id: string,
    input: UpdatePatientInput,
    organizationId: string,
    userId: string
  ): Promise<Patient> {
    const fieldMap: Record<string, string> = {
      firstName: 'first_name',
      lastName: 'last_name',
      dateOfBirth: 'date_of_birth',
      gender: 'gender',
      email: 'email',
      phone: 'phone',
      medicalRecordNumber: 'medical_record_number',
      assignedClinicianId: 'assigned_clinician_id',
      medicalHistory: 'medical_history',
      isActive: 'is_active',
    };

    return super.update(id, input, organizationId, userId, fieldMap, 'Patient');
  }

  /**
   * Find patients by assigned clinician
   */
  async findByClinicianId(
    clinicianId: string,
    organizationId: string
  ): Promise<Patient[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND assigned_clinician_id = $2
       ORDER BY last_name, first_name`,
      [organizationId, clinicianId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find active patients only
   */
  async findActive(organizationId: string): Promise<Patient[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND is_active = true
       ORDER BY last_name, first_name`,
      [organizationId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Search patients by name
   */
  async searchByName(
    searchTerm: string,
    organizationId: string
  ): Promise<Patient[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND (
         LOWER(first_name) LIKE LOWER($2) OR
         LOWER(last_name) LIKE LOWER($2) OR
         LOWER(first_name || ' ' || last_name) LIKE LOWER($2)
       )
       ORDER BY last_name, first_name
       LIMIT 50`,
      [organizationId, `%${searchTerm}%`]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }
}

/**
 * Singleton instance
 */
export const patientRepository = new PatientRepository();
