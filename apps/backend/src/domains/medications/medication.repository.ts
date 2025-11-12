/**
 * Medication Repository
 *
 * Data access layer for medication records.
 * Handles CRUD operations with multi-tenancy and medication reconciliation.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  Medication,
  DbMedication,
  CreateMedicationInput,
  UpdateMedicationInput,
  MedicationStatus,
} from './medication.types';

export class MedicationRepository extends BaseRepository<Medication, DbMedication> {
  protected tableName = 'medications';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbMedication): Medication {
    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,
      status: row.status,
      rxnormCode: row.rxnorm_code || undefined,
      rxnormDisplay: row.rxnorm_display || undefined,
      textDescription: row.text_description,
      dosageText: row.dosage_text || undefined,
      doseValue: row.dose_value !== null && row.dose_value !== undefined
        ? parseFloat(row.dose_value.toString())
        : undefined,
      doseUnit: row.dose_unit || undefined,
      frequencyValue: row.frequency_value !== null ? row.frequency_value : undefined,
      frequencyPeriod: row.frequency_period !== null && row.frequency_period !== undefined
        ? parseFloat(row.frequency_period.toString())
        : undefined,
      frequencyPeriodUnit: row.frequency_period_unit || undefined,
      route: row.route || undefined,
      effectiveStartDate: row.effective_start_date
        ? (typeof row.effective_start_date === 'string'
            ? row.effective_start_date
            : (row.effective_start_date as Date).toISOString?.().split('T')[0] || (row.effective_start_date as Date).toString())
        : undefined,
      effectiveEndDate: row.effective_end_date
        ? (typeof row.effective_end_date === 'string'
            ? row.effective_end_date
            : (row.effective_end_date as Date).toISOString?.().split('T')[0] || (row.effective_end_date as Date).toString())
        : undefined,
      indicationCode: row.indication_code || undefined,
      indicationText: row.indication_text || undefined,
      indicationConditionId: row.indication_condition_id || undefined,
      adherenceStatus: row.adherence_status || undefined,
      recordedBy: row.recorded_by,
      recordedDate: row.recorded_date.toISOString(),
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Create a new medication
   */
  async create(
    input: CreateMedicationInput,
    organizationId: string,
    userId: string
  ): Promise<Medication> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, patient_id, status, text_description,
          rxnorm_code, rxnorm_display, dosage_text,
          dose_value, dose_unit, frequency_value, frequency_period,
          frequency_period_unit, route, effective_start_date, effective_end_date,
          indication_code, indication_text, indication_condition_id, adherence_status,
          recorded_by, recorded_date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, NOW())
        RETURNING *`,
        [
          organizationId,
          input.patientId,
          input.status || MedicationStatus.ACTIVE, // Use provided status or default to active
          input.textDescription,
          input.rxnormCode || null,
          input.rxnormDisplay || null,
          input.dosageText || null,
          input.doseValue ?? null,
          input.doseUnit || null,
          input.frequencyValue ?? null,
          input.frequencyPeriod ?? null,
          input.frequencyPeriodUnit || null,
          input.route || null,
          input.effectiveStartDate || null,
          input.effectiveEndDate || null,
          input.indicationCode || null,
          input.indicationText || null,
          input.indicationConditionId || null,
          input.adherenceStatus || null,
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create medication: ${error}`);
    }
  }

  /**
   * Custom update with field mapping
   */
  async updateMedication(
    id: string,
    data: UpdateMedicationInput,
    organizationId: string,
    _userId: string // Not currently used but kept for consistency with create method
  ): Promise<Medication> {
    try {
      const updates: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      // Build dynamic update query
      if (data.textDescription !== undefined) {
        updates.push(`text_description = $${paramIndex++}`);
        values.push(data.textDescription);
      }
      if (data.rxnormCode !== undefined) {
        updates.push(`rxnorm_code = $${paramIndex++}`);
        values.push(data.rxnormCode);
      }
      if (data.rxnormDisplay !== undefined) {
        updates.push(`rxnorm_display = $${paramIndex++}`);
        values.push(data.rxnormDisplay);
      }
      if (data.dosageText !== undefined) {
        updates.push(`dosage_text = $${paramIndex++}`);
        values.push(data.dosageText);
      }
      if (data.doseValue !== undefined) {
        updates.push(`dose_value = $${paramIndex++}`);
        values.push(data.doseValue);
      }
      if (data.doseUnit !== undefined) {
        updates.push(`dose_unit = $${paramIndex++}`);
        values.push(data.doseUnit);
      }
      if (data.frequencyValue !== undefined) {
        updates.push(`frequency_value = $${paramIndex++}`);
        values.push(data.frequencyValue);
      }
      if (data.frequencyPeriod !== undefined) {
        updates.push(`frequency_period = $${paramIndex++}`);
        values.push(data.frequencyPeriod);
      }
      if (data.frequencyPeriodUnit !== undefined) {
        updates.push(`frequency_period_unit = $${paramIndex++}`);
        values.push(data.frequencyPeriodUnit);
      }
      if (data.route !== undefined) {
        updates.push(`route = $${paramIndex++}`);
        values.push(data.route);
      }
      if (data.status !== undefined) {
        updates.push(`status = $${paramIndex++}`);
        values.push(data.status);
      }
      if (data.effectiveStartDate !== undefined) {
        updates.push(`effective_start_date = $${paramIndex++}`);
        values.push(data.effectiveStartDate);
      }
      if (data.effectiveEndDate !== undefined) {
        updates.push(`effective_end_date = $${paramIndex++}`);
        values.push(data.effectiveEndDate);
      }
      if (data.indicationCode !== undefined) {
        updates.push(`indication_code = $${paramIndex++}`);
        values.push(data.indicationCode);
      }
      if (data.indicationText !== undefined) {
        updates.push(`indication_text = $${paramIndex++}`);
        values.push(data.indicationText);
      }
      if (data.indicationConditionId !== undefined) {
        updates.push(`indication_condition_id = $${paramIndex++}`);
        values.push(data.indicationConditionId);
      }
      if (data.adherenceStatus !== undefined) {
        updates.push(`adherence_status = $${paramIndex++}`);
        values.push(data.adherenceStatus);
      }

      if (updates.length === 0) {
        throw new Error('No fields to update');
      }

      // Add updated_at timestamp
      updates.push('updated_at = CURRENT_TIMESTAMP');

      // Add WHERE clause parameters
      values.push(id, organizationId);

      const result = await query(
        `UPDATE ${this.tableName}
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex++} AND organization_id = $${paramIndex}
         RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        throw new Error(`Medication not found: ${id}`);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to update medication: ${error}`);
    }
  }

  /**
   * Find all medications for a patient
   *
   * @param patientId - Patient ID
   * @param organizationId - Organization ID for multi-tenancy
   * @returns All medications for patient
   */
  async findByPatient(patientId: string, organizationId: string): Promise<Medication[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE patient_id = $1 AND organization_id = $2
         ORDER BY recorded_date DESC`,
        [patientId, organizationId]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find medications by patient: ${error}`);
    }
  }

  /**
   * Find active medications for a patient (CRITICAL for medication reconciliation)
   *
   * @param patientId - Patient ID
   * @param organizationId - Organization ID for multi-tenancy
   * @returns Active medications only
   */
  async findActive(patientId: string, organizationId: string): Promise<Medication[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE patient_id = $1
         AND organization_id = $2
         AND status = $3
         ORDER BY recorded_date DESC`,
        [patientId, organizationId, MedicationStatus.ACTIVE]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find active medications: ${error}`);
    }
  }

  /**
   * Find medications by status
   *
   * @param patientId - Patient ID
   * @param status - Medication status
   * @param organizationId - Organization ID for multi-tenancy
   * @returns Medications with specified status
   */
  async findByStatus(
    patientId: string,
    status: MedicationStatus,
    organizationId: string
  ): Promise<Medication[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE patient_id = $1
         AND status = $2
         AND organization_id = $3
         ORDER BY recorded_date DESC`,
        [patientId, status, organizationId]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find medications by status: ${error}`);
    }
  }

  /**
   * Update medication status
   *
   * @param id - Medication ID
   * @param status - New status
   * @param effectiveEndDate - Optional end date (required for 'stopped' and 'completed')
   * @param organizationId - Organization ID for multi-tenancy
   * @returns Updated medication
   */
  async updateStatus(
    id: string,
    status: MedicationStatus,
    effectiveEndDate: string | null,
    organizationId: string
  ): Promise<Medication> {
    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET status = $1,
             effective_end_date = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND organization_id = $4
         RETURNING *`,
        [status, effectiveEndDate, id, organizationId]
      );

      if (result.rows.length === 0) {
        throw new Error(`Medication not found: ${id}`);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to update medication status: ${error}`);
    }
  }
}

// Export singleton instance
export const medicationRepository = new MedicationRepository();
