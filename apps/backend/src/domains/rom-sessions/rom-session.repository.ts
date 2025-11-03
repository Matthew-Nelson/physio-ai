/**
 * ROM Session Repository
 *
 * Data access layer for ROM assessment sessions.
 * Handles CRUD operations with multi-tenancy, audit logging, and SOAP notes.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  ROMSession,
  DbROMSession,
  CreateROMSessionInput,
  UpdateROMSessionInput,
} from './rom-session.types';

export class ROMSessionRepository extends BaseRepository<ROMSession, DbROMSession> {
  protected tableName = 'rom_sessions';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbROMSession): ROMSession {
    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,
      clinicianId: row.clinician_id,
      caseId: row.case_id || undefined,
      sessionDate: row.session_date.toISOString(),
      jointType: row.joint_type,
      // Convert DECIMAL fields to numbers (PostgreSQL returns them as strings)
      flexionDegrees: row.flexion_degrees ? parseFloat(row.flexion_degrees as unknown as string) : undefined,
      extensionDegrees: row.extension_degrees ? parseFloat(row.extension_degrees as unknown as string) : undefined,
      abductionDegrees: row.abduction_degrees ? parseFloat(row.abduction_degrees as unknown as string) : undefined,
      adductionDegrees: row.adduction_degrees ? parseFloat(row.adduction_degrees as unknown as string) : undefined,
      internalRotationDegrees: row.internal_rotation_degrees ? parseFloat(row.internal_rotation_degrees as unknown as string) : undefined,
      externalRotationDegrees: row.external_rotation_degrees ? parseFloat(row.external_rotation_degrees as unknown as string) : undefined,
      keypoints: row.keypoints || undefined,
      mlAnalysis: row.ml_analysis || undefined,
      subjective: row.subjective || undefined,
      objective: row.objective || undefined,
      assessment: row.assessment || undefined,
      plan: row.plan || undefined,
      hasKeyframes: row.has_keyframes || false,
      keyframeCount: row.keyframe_count || 0,
      createdAt: row.created_at.toISOString(),
      createdBy: row.created_by,
    };
  }

  /**
   * Create a new ROM session
   */
  async create(
    input: CreateROMSessionInput,
    organizationId: string,
    userId: string
  ): Promise<ROMSession> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, patient_id, clinician_id, session_date, joint_type,
          case_id, flexion_degrees, extension_degrees, abduction_degrees, adduction_degrees,
          internal_rotation_degrees, external_rotation_degrees,
          keypoints, ml_analysis, subjective, objective, assessment, plan,
          has_keyframes, keyframe_count, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
        RETURNING *`,
        [
          organizationId,
          input.patientId,
          userId, // clinician_id is the user creating the session
          input.sessionDate || new Date(),
          input.jointType,
          input.caseId || null,
          input.flexionDegrees || null,
          input.extensionDegrees || null,
          input.abductionDegrees || null,
          input.adductionDegrees || null,
          input.internalRotationDegrees || null,
          input.externalRotationDegrees || null,
          input.keypoints ? JSON.stringify(input.keypoints) : null,
          input.mlAnalysis ? JSON.stringify(input.mlAnalysis) : null,
          input.subjective || null,
          input.objective || null,
          input.assessment || null,
          input.plan || null,
          false, // has_keyframes (default false, updated when keyframes added)
          0, // keyframe_count (default 0)
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create ROM session: ${error}`);
    }
  }

  /**
   * Custom update with field mapping
   */
  override async update(
    id: string,
    input: UpdateROMSessionInput,
    organizationId: string,
    userId: string
  ): Promise<ROMSession> {
    const fieldMap: Record<string, string> = {
      flexionDegrees: 'flexion_degrees',
      extensionDegrees: 'extension_degrees',
      abductionDegrees: 'abduction_degrees',
      adductionDegrees: 'adduction_degrees',
      internalRotationDegrees: 'internal_rotation_degrees',
      externalRotationDegrees: 'external_rotation_degrees',
      subjective: 'subjective',
      objective: 'objective',
      assessment: 'assessment',
      plan: 'plan',
    };

    const updates: string[] = [];
    const values: any[] = [];
    let paramCounter = 1;

    // Build dynamic UPDATE query
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined && fieldMap[key]) {
        updates.push(`${fieldMap[key]} = $${paramCounter++}`);
        values.push(value);
      }
    }

    if (updates.length === 0) {
      throw new Error('No fields to update');
    }

    // Add WHERE clause parameters
    values.push(id, organizationId);

    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter++} AND organization_id = $${paramCounter++}
         RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        throw new Error('ROM session not found or access denied');
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to update ROM session: ${error}`);
    }
  }

  /**
   * Find ROM sessions by patient
   */
  async findByPatient(
    patientId: string,
    organizationId: string
  ): Promise<ROMSession[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE patient_id = $1 AND organization_id = $2
         ORDER BY session_date DESC`,
        [patientId, organizationId]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find ROM sessions by patient: ${error}`);
    }
  }

  /**
   * Find ROM sessions by clinician
   */
  async findByClinician(
    clinicianId: string,
    organizationId: string
  ): Promise<ROMSession[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE clinician_id = $1 AND organization_id = $2
         ORDER BY session_date DESC`,
        [clinicianId, organizationId]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find ROM sessions by clinician: ${error}`);
    }
  }

  /**
   * Find ROM sessions by case
   */
  async findByCase(
    caseId: string,
    organizationId: string
  ): Promise<ROMSession[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE case_id = $1 AND organization_id = $2
         ORDER BY session_date DESC`,
        [caseId, organizationId]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find ROM sessions by case: ${error}`);
    }
  }

  /**
   * Update keyframe metadata when keyframes are added
   */
  async updateKeyframeMetadata(
    id: string,
    organizationId: string,
    frameCount: number
  ): Promise<void> {
    try {
      await query(
        `UPDATE ${this.tableName}
         SET has_keyframes = TRUE, keyframe_count = $1
         WHERE id = $2 AND organization_id = $3`,
        [frameCount, id, organizationId]
      );
    } catch (error) {
      throw new Error(`Failed to update keyframe metadata: ${error}`);
    }
  }
}

export const romSessionRepository = new ROMSessionRepository();
