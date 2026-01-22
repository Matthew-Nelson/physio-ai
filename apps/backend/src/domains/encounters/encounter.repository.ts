/**
 * Encounter Repository
 *
 * Data access layer for clinical encounters (USCDI v3 Data Class #5).
 * Handles CRUD operations with multi-tenancy enforcement.
 *
 * Status Flow (enc2-001):
 *   planned → arrived → in_progress → needs_documentation → completed
 *                                   ↘ completed (if documented during visit)
 *   Any non-completed → cancelled
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  Encounter,
  DbEncounter,
  CreateEncounterInput,
  UpdateEncounterInput,
  EncounterFilters,
  EncounterStatus,
  DocumentationStatus,
  CancellationReason,
  EncounterAmendment,
  NoteType,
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
   * Handles both FHIR codes (AMB, VR, HH) and legacy values (home-health)
   * Database: 'AMB' → GraphQL: 'outpatient'
   * Database: 'VR' → GraphQL: 'telehealth'
   * Database: 'HH' or 'home-health' → GraphQL: 'homeHealth'
   */
  private mapEncounterClassFromDb(encounterClass: string): 'outpatient' | 'telehealth' | 'homeHealth' {
    const classMap: Record<string, 'outpatient' | 'telehealth' | 'homeHealth'> = {
      // FHIR standard codes
      'AMB': 'outpatient',
      'VR': 'telehealth',
      'HH': 'homeHealth',
      // Legacy/alternate values
      'home-health': 'homeHealth',
      'outpatient': 'outpatient',
      'telehealth': 'telehealth',
      'homeHealth': 'homeHealth',
    };
    return classMap[encounterClass] || 'outpatient'; // Default to outpatient if unknown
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
      noteType: (row.note_type || 'daily_note') as NoteType,
      status: row.status as EncounterStatus,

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

      // Documentation tracking (enc2-001)
      documentationStatus: (row.documentation_status || 'draft') as DocumentationStatus,
      signedAt: row.signed_at?.toISOString(),
      signedBy: row.signed_by || undefined,

      // Cancellation tracking (enc2-001)
      cancellationReason: row.cancellation_reason as CancellationReason | undefined,
      cancellationNotes: row.cancellation_notes || undefined,
      cancelledAt: row.cancelled_at?.toISOString(),
      cancelledBy: row.cancelled_by || undefined,

      // Amendments (enc2-001)
      amendments: (row.amendments as EncounterAmendment[]) || [],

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
          encounter_class, encounter_type, note_type, status,
          period_start, period_end,
          location_id, service_type,
          discharge_disposition, discharge_disposition_code,
          subjective, objective, assessment, plan,
          appointment_id, case_id,
          documentation_status,
          created_by
        ) VALUES (
          $1, $2,
          $3, $4, $5, $6,
          $7::timestamptz, $8::timestamptz,
          $9, $10,
          $11, $12,
          $13, $14, $15, $16,
          $17, $18,
          $19,
          $20
        )
        RETURNING *`,
        [
          organizationId, // $1
          input.patientId, // $2
          this.mapEncounterClassToDb(input.encounterClass), // $3 (map to DB format)
          input.encounterType || null, // $4
          input.noteType || 'daily_note', // $5 - note_type (enc3-001)
          input.status || 'planned', // $6
          input.periodStart, // $7
          input.periodEnd || null, // $8
          input.locationId || null, // $9
          input.serviceType || null, // $10
          input.dischargeDisposition || null, // $11
          input.dischargeDispositionCode || null, // $12
          input.subjective || null, // $13
          input.objective || null, // $14
          input.assessment || null, // $15
          input.plan || null, // $16
          input.appointmentId || null, // $17
          input.caseId || null, // $18
          'draft', // $19 - documentation_status default
          userId, // $20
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
      note_type: 'noteType',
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
      documentation_status: 'documentationStatus',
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

  // ============================================
  // enc2-001: New Status Transition Methods
  // ============================================

  /**
   * Allowlist of valid field names for transitionStatus updates.
   * This prevents SQL injection by ensuring only known fields can be updated.
   */
  private static readonly ALLOWED_TRANSITION_FIELDS: ReadonlySet<string> = new Set([
    // Timestamp fields
    'period_end',
    'signed_at',
    'cancelled_at',
    // Documentation fields
    'documentation_status',
    'signed_by',
    // Cancellation fields
    'cancellation_reason',
    'cancellation_notes',
    'cancelled_by',
    // Amendment field
    'amendments',
  ]);

  /**
   * Transition encounter status with validation
   * Used by lifecycle mutations (start, end, cancel, complete)
   */
  async transitionStatus(
    id: string,
    newStatus: EncounterStatus,
    organizationId: string,
    userId: string,
    additionalUpdates?: Record<string, unknown>
  ): Promise<Encounter> {
    const updates: string[] = ['status = $1', 'updated_at = CURRENT_TIMESTAMP'];
    const values: unknown[] = [newStatus];
    let paramIndex = 2;

    // Add any additional updates (e.g., period_end, cancellation fields)
    if (additionalUpdates) {
      for (const [field, value] of Object.entries(additionalUpdates)) {
        // Security: Only allow known field names to prevent SQL injection
        if (!EncounterRepository.ALLOWED_TRANSITION_FIELDS.has(field)) {
          throw new Error(`Invalid field name for status transition: ${field}`);
        }

        if (field.includes('_at') || field === 'period_end') {
          updates.push(`${field} = $${paramIndex++}::timestamptz`);
        } else if (field === 'amendments') {
          updates.push(`${field} = $${paramIndex++}::jsonb`);
        } else {
          updates.push(`${field} = $${paramIndex++}`);
        }
        values.push(value);
      }
    }

    values.push(id, organizationId);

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
  }

  /**
   * Sign encounter documentation
   */
  async signDocumentation(
    id: string,
    organizationId: string,
    userId: string
  ): Promise<Encounter> {
    const result = await query(
      `UPDATE ${this.tableName}
       SET documentation_status = 'signed',
           signed_at = CURRENT_TIMESTAMP,
           signed_by = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND organization_id = $3
       RETURNING *`,
      [userId, id, organizationId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Encounter', id);
    }

    return this.mapToEntity(result.rows[0]);
  }

  /**
   * Add amendment to completed encounter
   */
  async addAmendment(
    id: string,
    amendment: EncounterAmendment,
    organizationId: string
  ): Promise<Encounter> {
    const result = await query(
      `UPDATE ${this.tableName}
       SET amendments = amendments || $1::jsonb,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND organization_id = $3
       RETURNING *`,
      [JSON.stringify([amendment]), id, organizationId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Encounter', id);
    }

    return this.mapToEntity(result.rows[0]);
  }

  // ============================================
  // enc2-003: Multi-Encounter Query Methods
  // ============================================

  /**
   * Find all open encounters for a clinician (in_progress or needs_documentation)
   * For the encounter switcher UI
   */
  async findOpenByClinician(
    clinicianId: string,
    organizationId: string
  ): Promise<Encounter[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
         AND created_by = $2
         AND status IN ('in_progress', 'needs_documentation')
       ORDER BY period_start DESC`,
      [organizationId, clinicianId]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find encounters needing documentation
   * For the documentation dashboard
   */
  async findNeedingDocumentation(
    organizationId: string,
    clinicianId?: string,
    startDate?: string,
    endDate?: string
  ): Promise<Encounter[]> {
    const whereClauses: string[] = [
      'organization_id = $1',
      "status = 'needs_documentation'",
    ];
    const params: unknown[] = [organizationId];
    let paramIndex = 2;

    if (clinicianId) {
      whereClauses.push(`created_by = $${paramIndex++}`);
      params.push(clinicianId);
    }

    if (startDate) {
      whereClauses.push(`period_start >= $${paramIndex++}::timestamptz`);
      params.push(startDate);
    }

    if (endDate) {
      whereClauses.push(`period_start <= $${paramIndex++}::timestamptz`);
      params.push(endDate);
    }

    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY period_start ASC`, // Oldest first (FIFO)
      params
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Count incomplete encounters for a clinician
   * For dashboard badge
   */
  async countIncompleteByClinician(
    clinicianId: string,
    organizationId: string
  ): Promise<number> {
    const result = await query(
      `SELECT COUNT(*) as count FROM ${this.tableName}
       WHERE organization_id = $1
         AND created_by = $2
         AND status IN ('in_progress', 'needs_documentation')`,
      [organizationId, clinicianId]
    );

    return parseInt(result.rows[0].count, 10);
  }

  // ============================================
  // Existing Query Methods (unchanged)
  // ============================================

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
      params.push(this.mapEncounterClassToDb(filters.encounterClass));
    }

    if (filters?.noteType) {
      whereClauses.push(`note_type = $${paramIndex++}`);
      params.push(filters.noteType);
    }

    if (filters?.locationId) {
      whereClauses.push(`location_id = $${paramIndex++}`);
      params.push(filters.locationId);
    }

    if (filters?.caseId) {
      whereClauses.push(`case_id = $${paramIndex++}`);
      params.push(filters.caseId);
    }

    if (filters?.clinicianId) {
      whereClauses.push(`created_by = $${paramIndex++}`);
      params.push(filters.clinicianId);
    }

    if (filters?.documentationStatus) {
      whereClauses.push(`documentation_status = $${paramIndex++}`);
      params.push(filters.documentationStatus);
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
      params.push(this.mapEncounterClassToDb(filters.encounterClass));
    }

    if (filters?.noteType) {
      whereClauses.push(`note_type = $${paramIndex++}`);
      params.push(filters.noteType);
    }

    if (filters?.locationId) {
      whereClauses.push(`location_id = $${paramIndex++}`);
      params.push(filters.locationId);
    }

    if (filters?.caseId) {
      whereClauses.push(`case_id = $${paramIndex++}`);
      params.push(filters.caseId);
    }

    if (filters?.clinicianId) {
      whereClauses.push(`created_by = $${paramIndex++}`);
      params.push(filters.clinicianId);
    }

    if (filters?.documentationStatus) {
      whereClauses.push(`documentation_status = $${paramIndex++}`);
      params.push(filters.documentationStatus);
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
    return this.findByOrganization(organizationId, { clinicianId, limit });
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
      params.push(this.mapEncounterClassToDb(filters.encounterClass));
    }

    if (filters?.noteType) {
      whereClauses.push(`note_type = $${paramIndex++}`);
      params.push(filters.noteType);
    }

    if (filters?.locationId) {
      whereClauses.push(`location_id = $${paramIndex++}`);
      params.push(filters.locationId);
    }

    if (filters?.caseId) {
      whereClauses.push(`case_id = $${paramIndex++}`);
      params.push(filters.caseId);
    }

    if (filters?.clinicianId) {
      whereClauses.push(`created_by = $${paramIndex++}`);
      params.push(filters.clinicianId);
    }

    if (filters?.documentationStatus) {
      whereClauses.push(`documentation_status = $${paramIndex++}`);
      params.push(filters.documentationStatus);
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
