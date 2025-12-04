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

      // Name fields (USCDI v3)
      firstName: row.first_name,
      middleName: row.middle_name || undefined,
      lastName: row.last_name,
      suffix: row.suffix || undefined,
      previousFirstName: row.previous_first_name || undefined,
      previousMiddleName: row.previous_middle_name || undefined,
      previousLastName: row.previous_last_name || undefined,

      // Demographics (USCDI v3)
      dateOfBirth: this.formatDate(row.date_of_birth)!, // NOT NULL in DB
      sex: row.sex || undefined,
      dateOfDeath: this.formatDate(row.date_of_death),

      // Contact
      email: row.email || undefined,
      phone: row.phone || undefined,

      // Address (current)
      addressLine1: row.address_line_1 || undefined,
      addressLine2: row.address_line_2 || undefined,
      city: row.city || undefined,
      state: row.state || undefined,
      zipCode: row.zip_code || undefined,
      country: row.country || undefined,

      // Address (previous)
      previousAddressLine1: row.previous_address_line_1 || undefined,
      previousAddressLine2: row.previous_address_line_2 || undefined,
      previousCity: row.previous_city || undefined,
      previousState: row.previous_state || undefined,
      previousZipCode: row.previous_zip_code || undefined,
      previousCountry: row.previous_country || undefined,

      // Language & Communication (USCDI v3)
      preferredLanguage: row.preferred_language || undefined,
      interpreterNeeded: row.interpreter_needed || undefined,

      // Race & Ethnicity (USCDI v3)
      raceCode: row.race_code || undefined,
      raceDisplay: row.race_display || undefined,
      ethnicityCode: row.ethnicity_code || undefined,
      ethnicityDisplay: row.ethnicity_display || undefined,
      tribalAffiliation: row.tribal_affiliation || undefined,

      // Health Status (USCDI v3)
      disabilityStatus: row.disability_status || undefined,
      disabilityDescription: row.disability_description || undefined,
      isPregnant: row.is_pregnant || undefined,
      estimatedDueDate: this.formatDate(row.estimated_due_date),
      pregnancyStatusLastUpdated: this.formatDate(row.pregnancy_status_last_updated),

      // Clinical
      medicalRecordNumber: row.medical_record_number || undefined,
      assignedClinicianId: row.assigned_clinician_id || undefined,
      medicalHistory: row.medical_history || undefined,

      // Audit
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
          organization_id,
          first_name, middle_name, last_name, suffix,
          previous_first_name, previous_middle_name, previous_last_name,
          date_of_birth, sex, date_of_death,
          email, phone,
          address_line_1, address_line_2, city, state, zip_code, country,
          previous_address_line_1, previous_address_line_2, previous_city, previous_state, previous_zip_code, previous_country,
          preferred_language, interpreter_needed,
          race_code, race_display, ethnicity_code, ethnicity_display, tribal_affiliation,
          disability_status, disability_description, is_pregnant, estimated_due_date, pregnancy_status_last_updated,
          medical_record_number, assigned_clinician_id, medical_history,
          created_by, updated_by
        ) VALUES (
          $1,
          $2, $3, $4, $5,
          $6, $7, $8,
          $9, $10, $11,
          $12, $13,
          $14, $15, $16, $17, $18, $19,
          $20, $21, $22, $23, $24, $25,
          $26, $27,
          $28, $29, $30, $31, $32,
          $33, $34, $35, $36, $37,
          $38, $39, $40,
          $41, $42
        )
        RETURNING *`,
        [
          organizationId, // $1
          input.firstName, input.middleName || null, input.lastName, input.suffix || null, // $2-$5
          input.previousFirstName || null, input.previousMiddleName || null, input.previousLastName || null, // $6-$8
          input.dateOfBirth, input.sex || null, input.dateOfDeath || null, // $9-$11
          input.email || null, input.phone || null, // $12-$13
          input.addressLine1 || null, input.addressLine2 || null, input.city || null, input.state || null, input.zipCode || null, input.country || null, // $14-$19
          input.previousAddressLine1 || null, input.previousAddressLine2 || null, input.previousCity || null, input.previousState || null, input.previousZipCode || null, input.previousCountry || null, // $20-$25
          input.preferredLanguage || null, input.interpreterNeeded || null, // $26-$27
          input.raceCode || null, input.raceDisplay || null, input.ethnicityCode || null, input.ethnicityDisplay || null, input.tribalAffiliation || null, // $28-$32
          input.disabilityStatus || null, input.disabilityDescription || null, input.isPregnant || null, input.estimatedDueDate || null, input.pregnancyStatusLastUpdated || null, // $33-$37
          input.medicalRecordNumber || null, input.assignedClinicianId || null, input.medicalHistory ? JSON.stringify(input.medicalHistory) : null, // $38-$40
          userId, userId, // $41-$42 (created_by, updated_by)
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
      // Name fields
      firstName: 'first_name',
      middleName: 'middle_name',
      lastName: 'last_name',
      suffix: 'suffix',
      previousFirstName: 'previous_first_name',
      previousMiddleName: 'previous_middle_name',
      previousLastName: 'previous_last_name',

      // Demographics
      dateOfBirth: 'date_of_birth',
      sex: 'sex', // BREAKING: renamed from 'gender'
      dateOfDeath: 'date_of_death',

      // Contact
      email: 'email',
      phone: 'phone',

      // Address (current)
      addressLine1: 'address_line_1',
      addressLine2: 'address_line_2',
      city: 'city',
      state: 'state',
      zipCode: 'zip_code',
      country: 'country',

      // Address (previous)
      previousAddressLine1: 'previous_address_line_1',
      previousAddressLine2: 'previous_address_line_2',
      previousCity: 'previous_city',
      previousState: 'previous_state',
      previousZipCode: 'previous_zip_code',
      previousCountry: 'previous_country',

      // Language & Communication
      preferredLanguage: 'preferred_language',
      interpreterNeeded: 'interpreter_needed',

      // Race & Ethnicity
      raceCode: 'race_code',
      raceDisplay: 'race_display',
      ethnicityCode: 'ethnicity_code',
      ethnicityDisplay: 'ethnicity_display',
      tribalAffiliation: 'tribal_affiliation',

      // Health Status
      disabilityStatus: 'disability_status',
      disabilityDescription: 'disability_description',
      isPregnant: 'is_pregnant',
      estimatedDueDate: 'estimated_due_date',
      pregnancyStatusLastUpdated: 'pregnancy_status_last_updated',

      // Clinical
      medicalRecordNumber: 'medical_record_number',
      assignedClinicianId: 'assigned_clinician_id',
      medicalHistory: 'medical_history',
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
   * Search patients by name or MRN
   */
  async searchByName(
    searchTerm: string,
    organizationId: string,
    limit: number = 10
  ): Promise<Patient[]> {
    // Escape LIKE wildcards to prevent unintended pattern matching
    const escapedTerm = searchTerm.replace(/[%_]/g, '\\$&');

    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND (
         LOWER(first_name) LIKE LOWER($2) ESCAPE '\\' OR
         LOWER(last_name) LIKE LOWER($2) ESCAPE '\\' OR
         LOWER(first_name || ' ' || last_name) LIKE LOWER($2) ESCAPE '\\' OR
         LOWER(medical_record_number) LIKE LOWER($2) ESCAPE '\\'
       )
       ORDER BY last_name, first_name
       LIMIT $3`,
      [organizationId, `%${escapedTerm}%`, limit]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }
}

/**
 * Singleton instance
 */
export const patientRepository = new PatientRepository();
