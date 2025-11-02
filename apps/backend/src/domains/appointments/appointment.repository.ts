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
      caseId: row.case_id || undefined,
      scheduledStart: row.scheduled_start.toISOString(),
      scheduledEnd: row.scheduled_end.toISOString(),
      actualStart: this.mapDate(row.actual_start),
      actualEnd: this.mapDate(row.actual_end),
      appointmentType: row.appointment_type,
      status: row.status as AppointmentStatus,
      notes: row.notes || undefined,
      cancellationReason: row.cancellation_reason || undefined,
      romSessionId: row.rom_session_id || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Find appointment by ID with organization check
   */
  async findById(id: string, organizationId: string): Promise<Appointment | null> {
    return super.findById(id, organizationId);
  }

  /**
   * Find appointment by ID or throw
   */
  async findByIdOrFail(id: string, organizationId: string): Promise<Appointment> {
    return super.findByIdOrFail(id, organizationId, 'Appointment');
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
        whereClauses.push(`scheduled_start >= $${paramIndex++}`);
        params.push(filters.startDate);
      }

      if (filters?.endDate) {
        whereClauses.push(`scheduled_start <= $${paramIndex++}`);
        params.push(filters.endDate);
      }

      const whereClause = whereClauses.join(' AND ');
      const result = await query<DbAppointment>(
        `SELECT * FROM ${this.tableName}
         WHERE ${whereClause}
         ORDER BY scheduled_start`,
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
      let whereClause = 'organization_id = $1 AND scheduled_start >= NOW()';
      const params: unknown[] = [organizationId];
      let paramIndex = 2;

      if (clinicianId) {
        whereClause += ` AND clinician_id = $${paramIndex++}`;
        params.push(clinicianId);
      }

      whereClause += ' AND status IN ($' + paramIndex++ + ', $' + paramIndex++ + ')';
      params.push(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED);

      const result = await query<DbAppointment>(
        `SELECT * FROM ${this.tableName}
         WHERE ${whereClause}
         ORDER BY scheduled_start`,
        params
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch {
      throw new Error('Failed to find upcoming appointments');
    }
  }

  /**
   * Find appointments for a specific case
   */
  async findByCase(caseId: string, organizationId: string): Promise<Appointment[]> {
    try {
      const result = await query<DbAppointment>(
        `SELECT * FROM ${this.tableName}
         WHERE case_id = $1 AND organization_id = $2
         ORDER BY scheduled_start DESC`,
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
      const result = await query<DbAppointment>(
        `INSERT INTO ${this.tableName} (
          patient_id, clinician_id, organization_id, case_id,
          scheduled_start, scheduled_end, appointment_type, notes,
          status, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          input.patientId,
          clinicianId,
          organizationId,
          input.caseId || null,
          input.scheduledStart,
          input.scheduledEnd,
          input.appointmentType,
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
   */
  async update(
    id: string,
    input: UpdateAppointmentInput,
    organizationId: string,
    userId: string
  ): Promise<Appointment> {
    const fieldMap: Record<string, string> = {
      scheduledStart: 'scheduled_start',
      scheduledEnd: 'scheduled_end',
      status: 'status',
      notes: 'notes',
      actualStart: 'actual_start',
      actualEnd: 'actual_end',
    };

    return super.update(id, input, organizationId, userId, fieldMap, 'Appointment');
  }

  /**
   * Cancel an appointment
   */
  async cancel(
    id: string,
    reason: string,
    organizationId: string,
    userId: string
  ): Promise<Appointment> {
    try {
      const result = await query<DbAppointment>(
        `UPDATE ${this.tableName}
         SET status = $1, cancellation_reason = $2, updated_by = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND organization_id = $5
         RETURNING *`,
        [AppointmentStatus.CANCELLED, reason, userId, id, organizationId]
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

  /**
   * Link a ROM session to an appointment
   */
  async linkROMSession(
    id: string,
    romSessionId: string,
    organizationId: string
  ): Promise<Appointment> {
    try {
      const result = await query<DbAppointment>(
        `UPDATE ${this.tableName}
         SET rom_session_id = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND organization_id = $3
         RETURNING *`,
        [romSessionId, id, organizationId]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Appointment', id);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error('Failed to link ROM session to appointment');
    }
  }
}

/**
 * Singleton instance
 */
export const appointmentRepository = new AppointmentRepository();
