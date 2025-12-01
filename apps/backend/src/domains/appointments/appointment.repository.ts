/**
 * Appointment Repository
 *
 * Data access layer for appointments.
 * Handles scheduling, filtering, and status management.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import { NotFoundError } from '../shared/errors';
import {
  Appointment,
  DbAppointment,
  CreateAppointmentInput,
  UpdateAppointmentInput,
  AppointmentFilters,
  AppointmentStatus,
} from './appointment.types';

export class AppointmentRepository extends BaseRepository<Appointment, DbAppointment> {
  protected tableName = 'appointments';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbAppointment): Appointment {
    return {
      id: row.id,
      patientId: row.patient_id,
      clinicianId: row.clinician_id,
      organizationId: row.organization_id,
      appointmentDate: row.appointment_date.toISOString(),
      durationMinutes: row.duration_minutes,
      appointmentType: row.appointment_type || undefined,
      status: row.status as AppointmentStatus,
      reason: row.reason || undefined,
      notes: row.notes || undefined,
      encounterId: row.encounter_id || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      createdBy: row.created_by,
    };
  }

  /**
   * Find appointments with optional filters
   */
  async findByFilters(
    organizationId: string,
    filters?: AppointmentFilters
  ): Promise<Appointment[]> {
    try {
      const whereClauses: string[] = ['organization_id = $1'];
      const params: unknown[] = [organizationId];
      let paramIndex = 2;

      if (filters?.patientId) {
        whereClauses.push(`patient_id = $${paramIndex++}`);
        params.push(filters.patientId);
      }

      if (filters?.clinicianId) {
        whereClauses.push(`clinician_id = $${paramIndex++}`);
        params.push(filters.clinicianId);
      }

      if (filters?.status) {
        whereClauses.push(`status = $${paramIndex++}`);
        params.push(filters.status);
      }

      if (filters?.startDate) {
        whereClauses.push(`appointment_date >= $${paramIndex++}`);
        params.push(filters.startDate);
      }

      if (filters?.endDate) {
        whereClauses.push(`appointment_date <= $${paramIndex++}`);
        params.push(filters.endDate);
      }

      const whereClause = whereClauses.join(' AND ');
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE ${whereClause}
         ORDER BY appointment_date`,
        params
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch {
      throw new Error('Failed to find appointments');
    }
  }

  /**
   * Find appointments for a specific patient
   */
  async findByPatient(
    patientId: string,
    organizationId: string
  ): Promise<Appointment[]> {
    return this.findByFilters(organizationId, { patientId });
  }

  /**
   * Find appointments for a specific clinician
   */
  async findByClinician(
    clinicianId: string,
    organizationId: string
  ): Promise<Appointment[]> {
    return this.findByFilters(organizationId, { clinicianId });
  }

  /**
   * Find upcoming appointments (scheduled or confirmed, in the future)
   */
  async findUpcoming(
    clinicianId: string | undefined,
    organizationId: string
  ): Promise<Appointment[]> {
    try {
      let whereClause = 'organization_id = $1 AND appointment_date >= NOW()';
      const params: unknown[] = [organizationId];
      let paramIndex = 2;

      if (clinicianId) {
        whereClause += ` AND clinician_id = $${paramIndex++}`;
        params.push(clinicianId);
      }

      whereClause += ' AND status IN ($' + paramIndex++ + ', $' + paramIndex++ + ')';
      params.push(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED);

      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE ${whereClause}
         ORDER BY appointment_date`,
        params
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch {
      throw new Error('Failed to find upcoming appointments');
    }
  }

  /**
   * Find appointments for a specific case (via encounters)
   * Note: Appointments are now linked to encounters, which link to cases.
   * This method finds appointments that have encounters linked to the specified case.
   */
  async findByCase(caseId: string, organizationId: string): Promise<Appointment[]> {
    try {
      const result = await query(
        `SELECT a.* FROM ${this.tableName} a
         INNER JOIN encounters e ON a.encounter_id = e.id
         WHERE e.case_id = $1 AND a.organization_id = $2
         ORDER BY a.appointment_date DESC`,
        [caseId, organizationId]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch {
      throw new Error('Failed to find appointments by case');
    }
  }

  /**
   * Create a new appointment
   */
  async create(
    input: CreateAppointmentInput,
    organizationId: string,
    clinicianId: string,
    userId: string
  ): Promise<Appointment> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          patient_id, clinician_id, organization_id,
          appointment_date, duration_minutes, appointment_type,
          reason, notes, status, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          input.patientId,
          clinicianId,
          organizationId,
          input.appointmentDate,
          input.durationMinutes || 60,
          input.appointmentType || null,
          input.reason || null,
          input.notes || null,
          AppointmentStatus.SCHEDULED,
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch {
      throw new Error('Failed to create appointment');
    }
  }

  /**
   * Update an existing appointment
   * Note: Appointments table doesn't have updated_by column, so we override BaseRepository
   */
  override async update(
    id: string,
    input: UpdateAppointmentInput,
    organizationId: string,
    _userId: string
  ): Promise<Appointment> {
    try {
      const updates: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      // Build dynamic update query
      if (input.appointmentDate !== undefined) {
        updates.push(`appointment_date = $${paramIndex++}`);
        values.push(input.appointmentDate);
      }

      if (input.durationMinutes !== undefined) {
        updates.push(`duration_minutes = $${paramIndex++}`);
        values.push(input.durationMinutes);
      }

      if (input.status !== undefined) {
        updates.push(`status = $${paramIndex++}`);
        values.push(input.status);
      }

      if (input.reason !== undefined) {
        updates.push(`reason = $${paramIndex++}`);
        values.push(input.reason);
      }

      if (input.notes !== undefined) {
        updates.push(`notes = $${paramIndex++}`);
        values.push(input.notes);
      }

      if (input.encounterId !== undefined) {
        updates.push(`encounter_id = $${paramIndex++}`);
        values.push(input.encounterId);
      }

      // Always update timestamp
      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      // Add WHERE clause parameters
      values.push(id, organizationId);

      const result = await query(
        `UPDATE ${this.tableName}
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
         RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Appointment', id);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error('Failed to update appointment');
    }
  }

  /**
   * Cancel an appointment
   */
  async cancel(
    id: string,
    reason: string,
    organizationId: string,
    _userId: string
  ): Promise<Appointment> {
    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET status = $1, reason = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND organization_id = $4
         RETURNING *`,
        [AppointmentStatus.CANCELLED, reason, id, organizationId]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Appointment', id);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error('Failed to cancel appointment');
    }
  }

}

/**
 * Singleton instance
 */
export const appointmentRepository = new AppointmentRepository();
