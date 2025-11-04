/**
 * Exercise Prescription Repository
 *
 * Data access layer for exercise prescriptions and prescribed exercises.
 * Handles CRUD operations for treatment plans and their constituent exercises.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  ExercisePrescription,
  DbExercisePrescription,
  CreateExercisePrescriptionInput,
  UpdateExercisePrescriptionInput,
  PrescriptionStatus,
  PrescribedExercise,
  DbPrescribedExercise,
  AddPrescribedExerciseInput,
  UpdatePrescribedExerciseInput,
  ExerciseIntensity,
} from './exercise-prescription.types';

/**
 * Exercise Prescription Repository
 */
export class ExercisePrescriptionRepository extends BaseRepository<
  ExercisePrescription,
  DbExercisePrescription
> {
  protected tableName = 'exercise_prescriptions';

  /**
   * Map database row to domain entity
   * Normalizes enum values to uppercase to match GraphQL schema
   */
  protected mapToEntity(row: DbExercisePrescription): ExercisePrescription {
    // Normalize status to uppercase for GraphQL enum serialization
    let normalizedStatus: PrescriptionStatus;
    if (typeof row.status === 'string') {
      const upper = row.status.toUpperCase();
      normalizedStatus = (PrescriptionStatus[upper as keyof typeof PrescriptionStatus] || row.status) as PrescriptionStatus;
    } else {
      normalizedStatus = row.status as PrescriptionStatus;
    }

    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,
      clinicianId: row.clinician_id,
      caseId: row.case_id || undefined,
      prescriptionName: row.prescription_name,
      startDate:
        row.start_date instanceof Date
          ? row.start_date.toISOString()
          : row.start_date,
      endDate: row.end_date
        ? row.end_date instanceof Date
          ? row.end_date.toISOString()
          : row.end_date
        : undefined,
      status: normalizedStatus,
      frequencyPerWeek: row.frequency_per_week,
      notes: row.notes || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Create a new exercise prescription
   */
  async create(
    input: CreateExercisePrescriptionInput,
    organizationId: string,
    clinicianId: string
  ): Promise<ExercisePrescription> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, patient_id, clinician_id, case_id,
          prescription_name, start_date, end_date, status,
          frequency_per_week, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          organizationId,
          input.patientId,
          clinicianId,
          input.caseId || null,
          input.prescriptionName,
          input.startDate,
          input.endDate || null,
          PrescriptionStatus.ACTIVE.toUpperCase(), // Normalize to uppercase for database consistency
          input.frequencyPerWeek,
          input.notes || null,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create exercise prescription: ${error}`);
    }
  }

  /**
   * Update an existing exercise prescription
   */
  override async update(
    id: string,
    input: UpdateExercisePrescriptionInput,
    organizationId: string
  ): Promise<ExercisePrescription> {
    try {
      const fieldMap: Record<string, string> = {
        prescriptionName: 'prescription_name',
        endDate: 'end_date',
        frequencyPerWeek: 'frequency_per_week',
        notes: 'notes',
        status: 'status',
      };

      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      Object.entries(input).forEach(([key, value]) => {
        const dbField = fieldMap[key];
        if (dbField && value !== undefined) {
          updates.push(`${dbField} = $${paramIndex++}`);
          // Normalize status to uppercase before storing
          if (key === 'status' && typeof value === 'string') {
            values.push(value.toUpperCase());
          } else {
            values.push(value);
          }
        }
      });

      if (updates.length === 0) {
        throw new Error('No fields to update');
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');

      values.push(id, organizationId);

      const sql = `
        UPDATE ${this.tableName}
        SET ${updates.join(', ')}
        WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
        RETURNING *
      `;

      const result = await query(sql, values);

      if (result.rows.length === 0) {
        throw new Error('Exercise prescription not found or access denied');
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to update exercise prescription: ${error}`);
    }
  }

  /**
   * Find prescriptions by patient ID
   */
  async findByPatient(
    patientId: string,
    organizationId: string,
    status?: PrescriptionStatus
  ): Promise<ExercisePrescription[]> {
    let sql = `SELECT * FROM ${this.tableName} WHERE patient_id = $1 AND organization_id = $2`;
    const params: any[] = [patientId, organizationId];

    if (status) {
      // Normalize status to uppercase to match database storage
      const normalizedStatus = typeof status === 'string'
        ? status.toUpperCase()
        : status;

      sql += ` AND status = $3`;
      params.push(normalizedStatus);  // ← Use normalized value
    }

    sql += ' ORDER BY start_date DESC';

    const result = await query(sql, params);
    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find prescriptions by case ID
   */
  async findByCase(
    caseId: string,
    organizationId: string
  ): Promise<ExercisePrescription[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE case_id = $1 AND organization_id = $2
       ORDER BY start_date DESC`,
      [caseId, organizationId]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find prescriptions by status
   */
  async findByStatus(
    status: PrescriptionStatus,
    organizationId: string
  ): Promise<ExercisePrescription[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE status = $1 AND organization_id = $2
       ORDER BY start_date DESC`,
      [status, organizationId]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Cancel a prescription (update status)
   */
  async cancel(
    id: string,
    organizationId: string
  ): Promise<ExercisePrescription> {
    const result = await query(
      `UPDATE ${this.tableName}
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND organization_id = $3
       RETURNING *`,
      [PrescriptionStatus.CANCELLED.toUpperCase(), id, organizationId]
    );

    if (result.rows.length === 0) {
      throw new Error('Exercise prescription not found or access denied');
    }

    return this.mapToEntity(result.rows[0]);
  }

  /**
   * Complete a prescription (update status)
   */
  async complete(
    id: string,
    organizationId: string
  ): Promise<ExercisePrescription> {
    const result = await query(
      `UPDATE ${this.tableName}
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND organization_id = $3
       RETURNING *`,
      [PrescriptionStatus.COMPLETED.toUpperCase(), id, organizationId]
    );

    if (result.rows.length === 0) {
      throw new Error('Exercise prescription not found or access denied');
    }

    return this.mapToEntity(result.rows[0]);
  }

  /**
   * Delete a prescription
   */
  async delete(id: string, organizationId: string): Promise<void> {
    const result = await query(
      `DELETE FROM ${this.tableName}
       WHERE id = $1 AND organization_id = $2`,
      [id, organizationId]
    );

    if (result.rowCount === 0) {
      throw new Error('Exercise prescription not found or access denied');
    }
  }
}

/**
 * Prescribed Exercise Repository
 */
export class PrescribedExerciseRepository extends BaseRepository<
  PrescribedExercise,
  DbPrescribedExercise
> {
  protected tableName = 'prescribed_exercises';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbPrescribedExercise): PrescribedExercise {
    return {
      id: row.id,
      prescriptionId: row.prescription_id,
      exerciseId: row.exercise_id || undefined,
      customExerciseName: row.custom_exercise_name || undefined,
      customExerciseDescription: row.custom_exercise_description || undefined,
      customExerciseInstructions: row.custom_exercise_instructions || undefined,
      sets: row.sets || undefined,
      reps: row.reps || undefined,
      durationSeconds: row.duration_seconds || undefined,
      restSeconds: row.rest_seconds || undefined,
      intensity: row.intensity ? (() => {
        // Normalize intensity to uppercase for GraphQL enum serialization
        if (typeof row.intensity === 'string') {
          const upper = row.intensity.toUpperCase();
          return (ExerciseIntensity[upper as keyof typeof ExerciseIntensity] || row.intensity) as ExerciseIntensity;
        }
        return row.intensity as ExerciseIntensity;
      })() : undefined,
      clinicianNotes: row.clinician_notes || undefined,
      progressionNotes: row.progression_notes || undefined,
      orderIndex: row.order_index,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      createdBy: row.created_by,
      updatedBy: row.updated_by || undefined,
    };
  }

  /**
   * Create a new prescribed exercise
   */
  async create(
    input: AddPrescribedExerciseInput,
    userId: string
  ): Promise<PrescribedExercise> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          prescription_id, exercise_id,
          custom_exercise_name, custom_exercise_description, custom_exercise_instructions,
          sets, reps, duration_seconds, rest_seconds, intensity,
          clinician_notes, progression_notes,
          order_index, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *`,
        [
          input.prescriptionId,
          input.exerciseId || null,
          input.customExerciseName || null,
          input.customExerciseDescription || null,
          input.customExerciseInstructions || null,
          input.sets || null,
          input.reps || null,
          input.durationSeconds || null,
          input.restSeconds || null,
          input.intensity ? (typeof input.intensity === 'string' ? input.intensity.toUpperCase() : input.intensity) : null,
          input.clinicianNotes || null,
          input.progressionNotes || null,
          input.orderIndex,
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create prescribed exercise: ${error}`);
    }
  }

  /**
   * Update a prescribed exercise
   */
  override async update(
    id: string,
    input: UpdatePrescribedExerciseInput,
    userId: string,
    organizationId: string
  ): Promise<PrescribedExercise> {
    try {
      const fieldMap: Record<string, string> = {
        exerciseId: 'exercise_id',
        customExerciseName: 'custom_exercise_name',
        customExerciseDescription: 'custom_exercise_description',
        customExerciseInstructions: 'custom_exercise_instructions',
        sets: 'sets',
        reps: 'reps',
        durationSeconds: 'duration_seconds',
        restSeconds: 'rest_seconds',
        intensity: 'intensity',
        clinicianNotes: 'clinician_notes',
        progressionNotes: 'progression_notes',
        orderIndex: 'order_index',
      };

      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      Object.entries(input).forEach(([key, value]) => {
        const dbField = fieldMap[key];
        if (dbField && value !== undefined) {
          updates.push(`${dbField} = $${paramIndex++}`);
          // Normalize intensity to uppercase before storing
          if (key === 'intensity' && typeof value === 'string') {
            values.push(value.toUpperCase());
          } else {
            values.push(value);
          }
        }
      });

      if (updates.length === 0) {
        throw new Error('No fields to update');
      }

      updates.push(
        `updated_at = CURRENT_TIMESTAMP`,
        `updated_by = $${paramIndex++}`
      );
      values.push(userId);

      values.push(id, organizationId);

      const sql = `
        UPDATE ${this.tableName}
        SET ${updates.join(', ')}
        WHERE id = $${paramIndex++}
        AND prescription_id IN (
          SELECT id FROM exercise_prescriptions WHERE organization_id = $${paramIndex++}
        )
        RETURNING *
      `;

      const result = await query(sql, values);

      if (result.rows.length === 0) {
        throw new Error('Prescribed exercise not found or access denied');
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to update prescribed exercise: ${error}`);
    }
  }

  /**
   * Find prescribed exercises by prescription ID
   */
  async findByPrescription(
    prescriptionId: string
  ): Promise<PrescribedExercise[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE prescription_id = $1
       ORDER BY order_index ASC`,
      [prescriptionId]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find prescribed exercise by ID (with organization check)
   */
  async findByIdWithOrgCheck(
    id: string,
    organizationId: string
  ): Promise<PrescribedExercise | null> {
    const result = await query(
      `SELECT pe.* FROM ${this.tableName} pe
       JOIN exercise_prescriptions ep ON pe.prescription_id = ep.id
       WHERE pe.id = $1 AND ep.organization_id = $2`,
      [id, organizationId]
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }

  /**
   * Delete a prescribed exercise
   */
  async delete(id: string, organizationId: string): Promise<void> {
    const result = await query(
      `DELETE FROM ${this.tableName}
       WHERE id = $1
       AND prescription_id IN (
         SELECT id FROM exercise_prescriptions WHERE organization_id = $2
       )`,
      [id, organizationId]
    );

    if (result.rowCount === 0) {
      throw new Error('Prescribed exercise not found or access denied');
    }
  }
}

/**
 * Singleton instances
 */
export const exercisePrescriptionRepository =
  new ExercisePrescriptionRepository();
export const prescribedExerciseRepository = new PrescribedExerciseRepository();
