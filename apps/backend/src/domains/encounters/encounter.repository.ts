/**
 * Encounter Repository
 *
 * Data access layer for clinical encounters (USCDI v3 Data Class #5).
 * Handles CRUD operations with multi-tenancy enforcement.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  Encounter,
  DbEncounter,
  CreateEncounterInput,
  UpdateEncounterInput,
  EncounterFilters,
} from './encounter.types';
import { NotFoundError } from '@physio-ai/utils';

export class EncounterRepository extends BaseRepository<Encounter, DbEncounter> {
  protected tableName = 'encounters';

  /**
   * Map GraphQL encounterClass to database format
   * GraphQL: 'homeHealth' → Database: 'home-health'
   */
  private mapEncounterClassToDb(encounterClass: 'outpatient' | 'telehealth' | 'homeHealth'): string {
    return encounterClass === 'homeHealth' ? 'home-health' : encounterClass;
  }

  /**
   * Map database encounterClass to GraphQL format
   * Database: 'home-health' → GraphQL: 'homeHealth'
   */
  private mapEncounterClassFromDb(encounterClass: string): 'outpatient' | 'telehealth' | 'homeHealth' {
    return encounterClass === 'home-health' ? 'homeHealth' : encounterClass as 'outpatient' | 'telehealth' | 'homeHealth';
  }

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbEncounter): Encounter {
    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,

      // Classification
      encounterClass: this.mapEncounterClassFromDb(row.encounter_class),
      encounterType: row.encounter_type || undefined,
      status: row.status as 'planned' | 'arrived' | 'in-progress' | 'finished' | 'cancelled',

      // Timing
      periodStart: row.period_start.toISOString(),
      periodEnd: row.period_end?.toISOString(),

      // Location
      locationId: row.location_id || undefined,
      serviceType: row.service_type || undefined,

      // Discharge
      dischargeDisposition: row.discharge_disposition || undefined,
      dischargeDispositionCode: row.discharge_disposition_code || undefined,

      // SOAP Note
      subjective: row.subjective || undefined,
      objective: row.objective || undefined,
      assessment: row.assessment || undefined,
      plan: row.plan || undefined,

      // Linkages
      appointmentId: row.appointment_id || undefined,
      caseId: row.case_id || undefined,

      // Metadata
      createdBy: row.created_by,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Create new encounter
   */
  async create(
    input: CreateEncounterInput,
    organizationId: string,
    userId: string
  ): Promise<Encounter> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, patient_id,
          encounter_class, encounter_type, status,
          period_start, period_end,
          location_id, service_type,
          discharge_disposition, discharge_disposition_code,
          subjective, objective, assessment, plan,
          appointment_id, case_id,
          created_by
        ) VALUES (
          $1, $2,
          $3, $4, $5,
          $6::timestamptz, $7::timestamptz,
          $8, $9,
          $10, $11,
          $12, $13, $14, $15,
          $16, $17,
          $18
        )
        RETURNING *`,
        [
          organizationId, // $1
          input.patientId, // $2
          this.mapEncounterClassToDb(input.encounterClass), // $3 (map to DB format)
          input.encounterType || null, // $4
          input.status || 'planned', // $5
          input.periodStart, // $6
          input.periodEnd || null, // $7
          input.locationId || null, // $8
          input.serviceType || null, // $9
          input.dischargeDisposition || null, // $10
          input.dischargeDispositionCode || null, // $11
          input.subjective || null, // $12
          input.objective || null, // $13
          input.assessment || null, // $14
          input.plan || null, // $15
          input.appointmentId || null, // $16
          input.caseId || null, // $17
          userId, // $18
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create encounter: ${error}`);
    }
  }

  /**
   * Update encounter
   */
  override async update(
    id: string,
    input: UpdateEncounterInput,
    organizationId: string,
    _userId: string
  ): Promise<Encounter> {
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    // Dynamic field mapping
    const fieldMap: Record<string, keyof UpdateEncounterInput> = {
      encounter_class: 'encounterClass',
      encounter_type: 'encounterType',
      status: 'status',
      period_start: 'periodStart',
      period_end: 'periodEnd',
      location_id: 'locationId',
      service_type: 'serviceType',
      discharge_disposition: 'dischargeDisposition',
      discharge_disposition_code: 'dischargeDispositionCode',
      subjective: 'subjective',
      objective: 'objective',
      assessment: 'assessment',
      plan: 'plan',
      appointment_id: 'appointmentId',
      case_id: 'caseId',
    };

    // Build dynamic update query
    for (const [dbField, inputKey] of Object.entries(fieldMap)) {
      if (input[inputKey] !== undefined) {
        // Special handling for timestamp fields
        if (dbField === 'period_start' || dbField === 'period_end') {
          updates.push(`${dbField} = $${paramIndex++}::timestamptz`);
          values.push(input[inputKey]);
        } else if (dbField === 'encounter_class') {
          // Map encounterClass from GraphQL to database format
          updates.push(`${dbField} = $${paramIndex++}`);
          values.push(this.mapEncounterClassToDb(input[inputKey] as 'outpatient' | 'telehealth' | 'homeHealth'));
        } else {
          updates.push(`${dbField} = $${paramIndex++}`);
          values.push(input[inputKey]);
        }
      }
    }

    if (updates.length === 0) {
      return await this.findByIdOrFail(id, organizationId);
    }

    // Add audit fields
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id, organizationId);

    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
         RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Encounter', id);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to update encounter: ${error}`);
    }
  }

  /**
   * Find encounters by patient
   */
  async findByPatient(
    patientId: string,
    organizationId: string,
    filters?: EncounterFilters
  ): Promise<Encounter[]> {
    const whereClauses: string[] = [
      'organization_id = $1',
      'patient_id = $2',
    ];
    const params: unknown[] = [organizationId, patientId];
    let paramIndex = 3;

    // Add optional filters
    if (filters?.status) {
      whereClauses.push(`status = $${paramIndex++}`);
      params.push(filters.status);
    }

    if (filters?.encounterClass) {
      whereClauses.push(`encounter_class = $${paramIndex++}`);
      params.push(filters.encounterClass);
    }

    if (filters?.locationId) {
      whereClauses.push(`location_id = $${paramIndex++}`);
      params.push(filters.locationId);
    }

    if (filters?.caseId) {
      whereClauses.push(`case_id = $${paramIndex++}`);
      params.push(filters.caseId);
    }

    if (filters?.startDate) {
      whereClauses.push(`period_start >= $${paramIndex++}::timestamptz`);
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      whereClauses.push(`period_start <= $${paramIndex++}::timestamptz`);
      params.push(filters.endDate);
    }

    const limit = filters?.limit || 100;
    const whereClause = whereClauses.join(' AND ');

    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE ${whereClause}
       ORDER BY period_start DESC
       LIMIT ${limit}`,
      params
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find encounters by organization (with filters)
   */
  override async findByOrganization(
    organizationId: string,
    filters?: EncounterFilters
  ): Promise<Encounter[]> {
    const whereClauses: string[] = ['organization_id = $1'];
    const params: unknown[] = [organizationId];
    let paramIndex = 2;

    // Add optional filters
    if (filters?.patientId) {
      whereClauses.push(`patient_id = $${paramIndex++}`);
      params.push(filters.patientId);
    }

    if (filters?.status) {
      whereClauses.push(`status = $${paramIndex++}`);
      params.push(filters.status);
    }

    if (filters?.encounterClass) {
      whereClauses.push(`encounter_class = $${paramIndex++}`);
      params.push(filters.encounterClass);
    }

    if (filters?.locationId) {
      whereClauses.push(`location_id = $${paramIndex++}`);
      params.push(filters.locationId);
    }

    if (filters?.caseId) {
      whereClauses.push(`case_id = $${paramIndex++}`);
      params.push(filters.caseId);
    }

    if (filters?.startDate) {
      whereClauses.push(`period_start >= $${paramIndex++}::timestamptz`);
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      whereClauses.push(`period_start <= $${paramIndex++}::timestamptz`);
      params.push(filters.endDate);
    }

    const limit = filters?.limit || 100;
    const whereClause = whereClauses.join(' AND ');

    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE ${whereClause}
       ORDER BY period_start DESC
       LIMIT ${limit}`,
      params
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find encounters by case
   */
  async findByCase(
    caseId: string,
    organizationId: string,
    limit: number = 100
  ): Promise<Encounter[]> {
    return this.findByOrganization(organizationId, { caseId, limit });
  }

  /**
   * Find encounters by location
   */
  async findByLocation(
    locationId: string,
    organizationId: string,
    limit: number = 100
  ): Promise<Encounter[]> {
    return this.findByOrganization(organizationId, { locationId, limit });
  }

  /**
   * Find encounters by clinician (created_by)
   */
  async findByClinician(
    clinicianId: string,
    organizationId: string,
    limit: number = 100
  ): Promise<Encounter[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1 AND created_by = $2
       ORDER BY period_start DESC
       LIMIT ${limit}`,
      [organizationId, clinicianId]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Count encounters with filters (custom implementation for domain-specific filters)
   */
  async countWithFilters(organizationId: string, filters?: EncounterFilters): Promise<number> {
    const whereClauses: string[] = ['organization_id = $1'];
    const params: unknown[] = [organizationId];
    let paramIndex = 2;

    // Apply same filters as findByOrganization
    if (filters?.patientId) {
      whereClauses.push(`patient_id = $${paramIndex++}`);
      params.push(filters.patientId);
    }

    if (filters?.status) {
      whereClauses.push(`status = $${paramIndex++}`);
      params.push(filters.status);
    }

    if (filters?.encounterClass) {
      whereClauses.push(`encounter_class = $${paramIndex++}`);
      params.push(filters.encounterClass);
    }

    if (filters?.locationId) {
      whereClauses.push(`location_id = $${paramIndex++}`);
      params.push(filters.locationId);
    }

    if (filters?.caseId) {
      whereClauses.push(`case_id = $${paramIndex++}`);
      params.push(filters.caseId);
    }

    if (filters?.startDate) {
      whereClauses.push(`period_start >= $${paramIndex++}::timestamptz`);
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      whereClauses.push(`period_start <= $${paramIndex++}::timestamptz`);
      params.push(filters.endDate);
    }

    const whereClause = whereClauses.join(' AND ');

    const result = await query(
      `SELECT COUNT(*) as count FROM ${this.tableName} WHERE ${whereClause}`,
      params
    );

    return parseInt(result.rows[0].count, 10);
  }
}

/**
 * Singleton instance
 */
export const encounterRepository = new EncounterRepository();
