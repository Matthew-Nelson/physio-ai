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
  ResistanceUnit,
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
   */
  protected mapToEntity(row: DbExercisePrescription): ExercisePrescription {
    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,
      prescribedBy: row.prescribed_by,
      caseId: row.case_id || undefined,
      encounterId: row.encounter_id || undefined,
      name: row.name,
      description: row.description || undefined,
      startDate:
        row.start_date instanceof Date
          ? row.start_date.toISOString()
          : row.start_date,
      endDate: row.end_date
        ? row.end_date instanceof Date
          ? row.end_date.toISOString()
          : row.end_date
        : undefined,
      status: row.status as PrescriptionStatus,
      frequency: row.frequency || undefined,
      durationWeeks: row.duration_weeks || undefined,
      generalInstructions: row.general_instructions || undefined,
      completedSessions: row.completed_sessions,
      totalSessionsTarget: row.total_sessions_target || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      createdBy: row.created_by || undefined,
    };
  }

  /**
   * Create a new exercise prescription
   */
  async create(
    input: CreateExercisePrescriptionInput,
    organizationId: string,
    prescribedBy: string,
    createdBy: string
  ): Promise<ExercisePrescription> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, patient_id, prescribed_by, case_id, encounter_id,
          name, description, start_date, end_date, status,
          frequency, duration_weeks, general_instructions,
          completed_sessions, total_sessions_target, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *`,
        [
          organizationId,
          input.patientId,
          prescribedBy,
          input.caseId || null,
          input.encounterId || null,
          input.name,
          input.description || null,
          input.startDate,
          input.endDate || null,
          PrescriptionStatus.ACTIVE,
          input.frequency || null,
          input.durationWeeks || null,
          input.generalInstructions || null,
          0, // completed_sessions default
          input.totalSessionsTarget || null,
          createdBy,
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
    organizationId: string,
    _userId: string
  ): Promise<ExercisePrescription> {
    try {
      const fieldMap: Record<string, string> = {
        name: 'name',
        description: 'description',
        endDate: 'end_date',
        frequency: 'frequency',
        durationWeeks: 'duration_weeks',
        generalInstructions: 'general_instructions',
        status: 'status',
        completedSessions: 'completed_sessions',
        totalSessionsTarget: 'total_sessions_target',
      };

      const updates: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      Object.entries(input).forEach(([key, value]) => {
        const dbField = fieldMap[key];
        if (dbField && value !== undefined) {
          updates.push(`${dbField} = $${paramIndex++}`);
          values.push(value);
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
    const params: unknown[] = [patientId, organizationId];

    if (status) {
      sql += ` AND status = $3`;
      params.push(status);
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
   * Cancel a prescription (update status to discontinued)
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
      [PrescriptionStatus.DISCONTINUED, id, organizationId]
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
      [PrescriptionStatus.COMPLETED, id, organizationId]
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
      exerciseId: row.exercise_id,
      sets: row.sets || undefined,
      repetitions: row.repetitions || undefined,
      holdDurationSeconds: row.hold_duration_seconds || undefined,
      restDurationSeconds: row.rest_duration_seconds || undefined,
      resistanceAmount: row.resistance_amount || undefined,
      resistanceUnit: (row.resistance_unit as ResistanceUnit | null) || undefined,
      intensityLevel: (row.intensity_level as ExerciseIntensity | null) || undefined,
      progressionNotes: row.progression_notes || undefined,
      exerciseOrder: row.exercise_order || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Create a new prescribed exercise
   */
  async create(
    input: AddPrescribedExerciseInput,
    _userId: string
  ): Promise<PrescribedExercise> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          prescription_id, exercise_id,
          sets, repetitions, hold_duration_seconds, rest_duration_seconds,
          resistance_amount, resistance_unit, intensity_level,
          progression_notes, exercise_order
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *`,
        [
          input.prescriptionId,
          input.exerciseId,
          input.sets || null,
          input.repetitions || null,
          input.holdDurationSeconds || null,
          input.restDurationSeconds || null,
          input.resistanceAmount || null,
          input.resistanceUnit || null,
          input.intensityLevel || null,
          input.progressionNotes || null,
          input.exerciseOrder || null,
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
    _userId: string,
    organizationId: string
  ): Promise<PrescribedExercise> {
    try {
      const fieldMap: Record<string, string> = {
        exerciseId: 'exercise_id',
        sets: 'sets',
        repetitions: 'repetitions',
        holdDurationSeconds: 'hold_duration_seconds',
        restDurationSeconds: 'rest_duration_seconds',
        resistanceAmount: 'resistance_amount',
        resistanceUnit: 'resistance_unit',
        intensityLevel: 'intensity_level',
        progressionNotes: 'progression_notes',
        exerciseOrder: 'exercise_order',
      };

      const updates: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      Object.entries(input).forEach(([key, value]) => {
        const dbField = fieldMap[key];
        if (dbField && value !== undefined) {
          updates.push(`${dbField} = $${paramIndex++}`);
          values.push(value);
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
       ORDER BY exercise_order ASC NULLS LAST`,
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
