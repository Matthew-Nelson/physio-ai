/**
 * Observation Repository
 *
 * Data access layer for clinical observations.
 * Handles CRUD operations with multi-tenancy, batch operations, and ROM-specific methods.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  Observation,
  DbObservation,
  CreateObservationInput,
  UpdateObservationInput,
  CreateROMObservationInput,
  CreateROMAssessmentInput,
} from './observation.types';

export class ObservationRepository extends BaseRepository<Observation, DbObservation> {
  protected tableName = 'observations';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbObservation): Observation {
    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,
      encounterId: row.encounter_id || undefined,

      // Classification
      category: row.category,
      observationType: row.observation_type,

      // Status
      status: row.status,

      // Coding
      loincCode: row.loinc_code || undefined,
      loincDisplay: row.loinc_display || undefined,
      snomedCode: row.snomed_code || undefined,
      snomedDisplay: row.snomed_display || undefined,
      textDescription: row.text_description || undefined,

      // Value (polymorphic)
      valueQuantity: row.value_quantity != null ? Number(row.value_quantity) : undefined,
      valueUnit: row.value_unit || undefined,
      valueString: row.value_string || undefined,
      valueBoolean: row.value_boolean ?? undefined,
      valueCode: row.value_code || undefined,
      valueCodeDisplay: row.value_code_display || undefined,

      // Reference range
      referenceRangeLow: row.reference_range_low != null ? Number(row.reference_range_low) : undefined,
      referenceRangeHigh: row.reference_range_high != null ? Number(row.reference_range_high) : undefined,
      referenceRangeText: row.reference_range_text || undefined,

      // Interpretation
      interpretation: row.interpretation || undefined,
      interpretationCode: row.interpretation_code || undefined,

      // Body site
      bodySite: row.body_site || undefined,
      bodySiteCode: row.body_site_code || undefined,
      laterality: row.laterality || undefined,

      // Timing
      observationDate: row.observation_date.toISOString(),
      issuedDate: this.formatTimestamp(row.issued_date),

      // Performer
      performerId: row.performer_id || undefined,
      performerExternal: row.performer_external || undefined,

      // Notes
      notes: row.notes || undefined,

      // Audit
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      createdBy: row.created_by || undefined,
    };
  }

  /**
   * Create a new observation
   */
  async create(
    input: CreateObservationInput,
    organizationId: string,
    userId: string
  ): Promise<Observation> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id,
          patient_id, encounter_id,
          category, observation_type,
          status,
          loinc_code, loinc_display, snomed_code, snomed_display, text_description,
          value_quantity, value_unit, value_string, value_boolean, value_code, value_code_display,
          reference_range_low, reference_range_high, reference_range_text,
          interpretation, interpretation_code,
          body_site, body_site_code, laterality,
          observation_date,
          performer_id, performer_external,
          notes,
          created_by
        ) VALUES (
          $1,
          $2, $3,
          $4, $5,
          $6,
          $7, $8, $9, $10, $11,
          $12, $13, $14, $15, $16, $17,
          $18, $19, $20,
          $21, $22,
          $23, $24, $25,
          $26,
          $27, $28,
          $29,
          $30
        )
        RETURNING *`,
        [
          organizationId, // $1
          input.patientId, input.encounterId || null, // $2, $3
          input.category, input.observationType, // $4, $5
          input.status || 'final', // $6
          input.loincCode || null, input.loincDisplay || null, input.snomedCode || null, input.snomedDisplay || null, input.textDescription || null, // $7-$11
          input.valueQuantity ?? null, input.valueUnit || null, input.valueString || null, input.valueBoolean ?? null, input.valueCode || null, input.valueCodeDisplay || null, // $12-$17
          input.referenceRangeLow ?? null, input.referenceRangeHigh ?? null, input.referenceRangeText || null, // $18-$20
          input.interpretation || null, input.interpretationCode || null, // $21-$22
          input.bodySite || null, input.bodySiteCode || null, input.laterality || null, // $23-$25
          input.observationDate, // $26
          input.performerId || userId, input.performerExternal || null, // $27-$28 (default performer to current user)
          input.notes || null, // $29
          userId, // $30 (created_by)
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create observation: ${error}`);
    }
  }

  /**
   * Find observations by patient
   */
  async findByPatient(
    patientId: string,
    organizationId: string
  ): Promise<Observation[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       ORDER BY observation_date DESC`,
      [organizationId, patientId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find observations by category (e.g., 'therapy', 'vital-signs')
   */
  async findByCategory(
    patientId: string,
    category: string,
    organizationId: string
  ): Promise<Observation[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND category = $3
       ORDER BY observation_date DESC`,
      [organizationId, patientId, category]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find observations by date range
   */
  async findByDateRange(
    patientId: string,
    startDate: string,
    endDate: string,
    organizationId: string,
    category?: string
  ): Promise<Observation[]> {
    let sql = `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND observation_date >= $3
       AND observation_date <= $4`;
    const params: (string | undefined)[] = [organizationId, patientId, startDate, endDate];

    if (category) {
      sql += ` AND category = $5`;
      params.push(category);
    }

    sql += ` ORDER BY observation_date DESC`;

    const result = await query(sql, params);
    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find observations by encounter
   */
  async findByEncounter(
    encounterId: string,
    organizationId: string
  ): Promise<Observation[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND encounter_id = $2
       ORDER BY observation_date DESC`,
      [organizationId, encounterId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Update an observation
   */
  async updateObservation(
    id: string,
    input: UpdateObservationInput,
    organizationId: string,
    userId: string
  ): Promise<Observation> {
    const fieldMap: Record<string, string> = {
      status: 'status',
      valueQuantity: 'value_quantity',
      valueUnit: 'value_unit',
      valueString: 'value_string',
      valueBoolean: 'value_boolean',
      valueCode: 'value_code',
      valueCodeDisplay: 'value_code_display',
      interpretation: 'interpretation',
      interpretationCode: 'interpretation_code',
      notes: 'notes',
    };

    return super.update(id, input, organizationId, userId, fieldMap, 'Observation');
  }

  /**
   * Create a ROM observation (convenience method)
   */
  async createROMObservation(
    input: CreateROMObservationInput,
    organizationId: string,
    userId: string
  ): Promise<Observation> {
    return this.create(
      {
        patientId: input.patientId,
        encounterId: input.encounterId,
        category: 'therapy', // ROM measurements fall under therapy category per DB constraint
        observationType: 'rom-measurement', // Generic type; specific movement stored in textDescription
        textDescription: input.movementType, // Store specific movement type (e.g., 'shoulder-flexion')
        valueQuantity: input.angle,
        valueUnit: 'deg',
        interpretation: input.interpretation,
        bodySite: input.bodySite,
        laterality: input.laterality,
        observationDate: input.observationDate,
        notes: input.notes,
      },
      organizationId,
      userId
    );
  }

  /**
   * Create a batch of ROM observations (for multi-movement assessments)
   * Uses a transaction to ensure all-or-nothing creation
   */
  async createROMAssessment(
    input: CreateROMAssessmentInput,
    organizationId: string,
    userId: string
  ): Promise<Observation[]> {
    const observations: Observation[] = [];

    // Use a transaction for batch creation
    try {
      await query('BEGIN');

      for (const measurement of input.measurements) {
        const observation = await this.createROMObservation(
          {
            ...measurement,
            encounterId: input.encounterId,
          },
          organizationId,
          userId
        );
        observations.push(observation);
      }

      await query('COMMIT');
      return observations;
    } catch (error) {
      await query('ROLLBACK');
      throw new Error(`Failed to create ROM assessment: ${error}`);
    }
  }

  /**
   * Find ROM observations for a patient (optionally filtered by movement type)
   * Movement type is stored in text_description field
   */
  async findROMHistory(
    patientId: string,
    organizationId: string,
    movementType?: string
  ): Promise<Observation[]> {
    let sql = `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND category = 'therapy'
       AND observation_type = 'rom-measurement'`;
    const params: string[] = [organizationId, patientId];

    if (movementType) {
      sql += ` AND text_description = $3`;
      params.push(movementType);
    }

    sql += ` ORDER BY observation_date DESC`;

    const result = await query(sql, params);
    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Get latest ROM observation for each movement type
   * Useful for displaying current status on patient profile
   * Groups by text_description (which stores the specific movement type)
   */
  async findLatestROMByMovement(
    patientId: string,
    organizationId: string
  ): Promise<Observation[]> {
    const result = await query(
      `SELECT DISTINCT ON (text_description) *
       FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND category = 'therapy'
       AND observation_type = 'rom-measurement'
       ORDER BY text_description, observation_date DESC`,
      [organizationId, patientId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }
}

/**
 * Singleton instance
 */
export const observationRepository = new ObservationRepository();
