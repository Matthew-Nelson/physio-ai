/**
 * AllergyIntolerance Repository
 *
 * Data access layer for allergy and intolerance records.
 * Handles CRUD operations with multi-tenancy and audit logging.
 *
 * CRITICAL: findByCriticality is essential for patient safety warnings.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  AllergyIntolerance,
  DbAllergyIntolerance,
  CreateAllergyInput,
  UpdateAllergyInput,
  ClinicalStatus,
  Criticality,
  AllergyCategory,
  VerificationStatus,
  ReactionSeverity,
  AllergyType,
} from './allergy-intolerances.types';

export class AllergyIntoleranceRepository extends BaseRepository<
  AllergyIntolerance,
  DbAllergyIntolerance
> {
  protected tableName = 'allergy_intolerances';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbAllergyIntolerance): AllergyIntolerance {
    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,
      clinicalStatus: row.clinical_status as ClinicalStatus,
      verificationStatus: row.verification_status as VerificationStatus,
      type: row.type ? (row.type as AllergyType) : undefined,
      category: row.category as AllergyCategory,
      criticality: row.criticality as Criticality,
      rxnormCode: row.rxnorm_code || undefined,
      rxnormDisplay: row.rxnorm_display || undefined,
      snomedCode: row.snomed_code || undefined,
      snomedDisplay: row.snomed_display || undefined,
      textDescription: row.text_description,
      reactionManifestation: row.reaction_manifestation || undefined,
      reactionSeverity: row.reaction_severity ? (row.reaction_severity as ReactionSeverity) : undefined,
      reactionDescription: row.reaction_description || undefined,
      onsetDate: this.formatDate(row.onset_date),
      lastOccurrence: this.formatDate(row.last_occurrence),
      recordedBy: row.recorded_by,
      recordedDate: row.recorded_date.toISOString(),
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Create a new allergy intolerance
   */
  async create(
    input: CreateAllergyInput,
    organizationId: string,
    userId: string
  ): Promise<AllergyIntolerance> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, patient_id, clinical_status, verification_status,
          type, category, criticality,
          rxnorm_code, rxnorm_display, snomed_code, snomed_display,
          text_description, reaction_manifestation, reaction_severity,
          reaction_description, onset_date, last_occurrence,
          recorded_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *`,
        [
          organizationId,
          input.patientId,
          input.clinicalStatus || ClinicalStatus.ACTIVE,
          input.verificationStatus || 'confirmed',
          input.type || null,
          input.category,
          input.criticality,
          input.rxnormCode || null,
          input.rxnormDisplay || null,
          input.snomedCode || null,
          input.snomedDisplay || null,
          input.textDescription,
          input.reactionManifestation || null,
          input.reactionSeverity || null,
          input.reactionDescription || null,
          input.onsetDate || null,
          input.lastOccurrence || null,
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create allergy intolerance: ${error}`);
    }
  }

  /**
   * Custom update with field mapping
   * Note: allergy_intolerances table doesn't have updated_by column,
   * so we implement custom update logic
   */
  override async update(
    id: string,
    input: UpdateAllergyInput,
    organizationId: string,
    _userId: string
  ): Promise<AllergyIntolerance> {
    const fieldMap: Record<string, string> = {
      clinicalStatus: 'clinical_status',
      verificationStatus: 'verification_status',
      type: 'type',
      category: 'category',
      criticality: 'criticality',
      rxnormCode: 'rxnorm_code',
      rxnormDisplay: 'rxnorm_display',
      snomedCode: 'snomed_code',
      snomedDisplay: 'snomed_display',
      textDescription: 'text_description',
      reactionManifestation: 'reaction_manifestation',
      reactionSeverity: 'reaction_severity',
      reactionDescription: 'reaction_description',
      onsetDate: 'onset_date',
      lastOccurrence: 'last_occurrence',
    };

    // Build update query manually (no updated_by column in this table)
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    for (const [camelKey, snakeKey] of Object.entries(fieldMap)) {
      if (input[camelKey as keyof UpdateAllergyInput] !== undefined) {
        updates.push(`${snakeKey} = $${paramIndex++}`);
        values.push(input[camelKey as keyof UpdateAllergyInput]);
      }
    }

    if (updates.length === 0) {
      // No fields to update, just return the existing record
      return this.findByIdOrFail(id, organizationId, 'AllergyIntolerance');
    }

    // Always update timestamp
    updates.push('updated_at = NOW()');

    // Add WHERE clause parameters
    values.push(id, organizationId);

    const sql = `
      UPDATE ${this.tableName}
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
      RETURNING *
    `;

    const result = await query(sql, values);

    if (result.rows.length === 0) {
      throw new Error(`AllergyIntolerance not found: ${id}`);
    }

    return this.mapToEntity(result.rows[0]);
  }

  /**
   * Find all allergies for a patient
   */
  async findByPatient(
    patientId: string,
    organizationId: string
  ): Promise<AllergyIntolerance[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       ORDER BY
         CASE criticality
           WHEN 'high' THEN 1
           WHEN 'unable-to-assess' THEN 2
           WHEN 'low' THEN 3
           ELSE 4
         END,
         created_at DESC`,
      [organizationId, patientId]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find active allergies only (clinicalStatus = 'active')
   * IMPORTANT: Use this for patient safety checks
   */
  async findActive(
    patientId: string,
    organizationId: string
  ): Promise<AllergyIntolerance[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND clinical_status = 'active'
       ORDER BY criticality DESC, created_at DESC`,
      [organizationId, patientId]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find allergies by criticality
   * CRITICAL: Used for high-criticality allergy warnings in UI
   *
   * @param patientId - Patient ID
   * @param criticality - 'low' | 'high' | 'unable-to-assess'
   * @param organizationId - Organization ID
   * @returns Array of allergies matching criticality
   */
  async findByCriticality(
    patientId: string,
    criticality: Criticality,
    organizationId: string
  ): Promise<AllergyIntolerance[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND criticality = $3
       AND clinical_status = 'active'
       ORDER BY created_at DESC`,
      [organizationId, patientId, criticality]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find allergies by category
   * Useful for prescribing (e.g., check medication allergies before prescribing)
   *
   * @param patientId - Patient ID
   * @param category - 'food' | 'medication' | 'environment' | 'biologic'
   * @param organizationId - Organization ID
   * @returns Array of allergies matching category
   */
  async findByCategory(
    patientId: string,
    category: AllergyCategory,
    organizationId: string
  ): Promise<AllergyIntolerance[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND category = $3
       AND clinical_status = 'active'
       ORDER BY
         CASE criticality
           WHEN 'high' THEN 1
           WHEN 'unable-to-assess' THEN 2
           WHEN 'low' THEN 3
           ELSE 4
         END,
         created_at DESC`,
      [organizationId, patientId, category]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Update clinical status (e.g., set to 'resolved', 'inactive')
   *
   * @param id - Allergy ID
   * @param status - New clinical status
   * @param organizationId - Organization ID
   * @param userId - User performing the update
   * @returns Updated allergy
   */
  async updateClinicalStatus(
    id: string,
    status: ClinicalStatus,
    organizationId: string,
    _userId: string
  ): Promise<AllergyIntolerance> {
    const result = await query(
      `UPDATE ${this.tableName}
       SET clinical_status = $1, updated_at = NOW()
       WHERE id = $2 AND organization_id = $3
       RETURNING *`,
      [status, id, organizationId]
    );

    if (result.rows.length === 0) {
      throw new Error(`AllergyIntolerance not found: ${id}`);
    }

    return this.mapToEntity(result.rows[0]);
  }

  /**
   * Resolve an allergy (set status to 'resolved')
   * Convenience method for common workflow
   *
   * @param id - Allergy ID
   * @param organizationId - Organization ID
   * @param userId - User performing the update
   * @returns Updated allergy
   */
  async resolve(
    id: string,
    organizationId: string,
    userId: string
  ): Promise<AllergyIntolerance> {
    return this.updateClinicalStatus(
      id,
      ClinicalStatus.RESOLVED,
      organizationId,
      userId
    );
  }
}

/**
 * Singleton instance
 */
export const allergyIntoleranceRepository = new AllergyIntoleranceRepository();
