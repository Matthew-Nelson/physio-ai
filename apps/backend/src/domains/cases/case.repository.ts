/**
 * Case Repository
 *
 * Data access layer for case (episode of care) records.
 * Handles CRUD operations with multi-tenancy and audit logging.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import { Case, DbCase, CreateCaseInput, UpdateCaseInput, CaseStatus } from './case.types';

export class CaseRepository extends BaseRepository<Case, DbCase> {
  protected tableName = 'cases';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbCase): Case {
    return {
      id: row.id,
      patientId: row.patient_id,
      organizationId: row.organization_id,
      assignedClinicianId: row.assigned_clinician_id || undefined,
      caseNumber: row.case_number || undefined,
      diagnosis: row.diagnosis,
      icd10Code: row.icd_10_code || undefined,
      chiefComplaint: row.chief_complaint || undefined,
      injuryDate: row.injury_date || undefined,
      status: row.status,
      startDate: row.start_date,
      endDate: row.end_date || undefined,
      expectedDurationWeeks: row.expected_duration_weeks || undefined,
      patientGoals: row.patient_goals || undefined,
      functionalGoals: row.functional_goals || undefined,
      dischargeSummary: row.discharge_summary || undefined,
      outcomeStatus: row.outcome_status || undefined,
      insuranceAuthorization: row.insurance_authorization || undefined,
      authorizedVisits: row.authorized_visits || undefined,
      visitsUsed: row.visits_used,
      insuranceCaseId: row.insurance_case_id || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      createdBy: row.created_by,
      closedBy: row.closed_by || undefined,
      closedAt: row.closed_at?.toISOString(),
    };
  }

  /**
   * Create a new case
   */
  async create(
    input: CreateCaseInput,
    organizationId: string,
    userId: string
  ): Promise<Case> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, patient_id, assigned_clinician_id,
          case_number, diagnosis, icd_10_code, chief_complaint,
          injury_date, start_date, expected_duration_weeks,
          patient_goals, functional_goals, insurance_authorization,
          authorized_visits, insurance_case_id, visits_used,
          status, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *`,
        [
          organizationId,
          input.patientId,
          input.assignedClinicianId || null,
          input.caseNumber || null,
          input.diagnosis,
          input.icd10Code || null,
          input.chiefComplaint || null,
          input.injuryDate || null,
          input.startDate,
          input.expectedDurationWeeks || null,
          input.patientGoals || null,
          input.functionalGoals || null,
          input.insuranceAuthorization || null,
          input.authorizedVisits || null,
          input.insuranceCaseId || null,
          0, // visits_used starts at 0
          CaseStatus.ACTIVE, // New cases are always ACTIVE
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create case: ${error}`);
    }
  }

  /**
   * Custom update with field mapping
   */
  override async update(
    id: string,
    input: UpdateCaseInput,
    organizationId: string,
    userId: string
  ): Promise<Case> {
    try {
      const fieldMap: Record<string, string> = {
        assignedClinicianId: 'assigned_clinician_id',
        caseNumber: 'case_number',
        diagnosis: 'diagnosis',
        icd10Code: 'icd_10_code',
        chiefComplaint: 'chief_complaint',
        injuryDate: 'injury_date',
        status: 'status',
        endDate: 'end_date',
        expectedDurationWeeks: 'expected_duration_weeks',
        patientGoals: 'patient_goals',
        functionalGoals: 'functional_goals',
        dischargeSummary: 'discharge_summary',
        outcomeStatus: 'outcome_status',
        insuranceAuthorization: 'insurance_authorization',
        authorizedVisits: 'authorized_visits',
        visitsUsed: 'visits_used',
        insuranceCaseId: 'insurance_case_id',
      };

      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      // Map input fields to database columns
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

      // Add audit fields (cases table doesn't have updated_by, only updated_at)
      updates.push('updated_at = CURRENT_TIMESTAMP');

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
        throw new Error('Case not found or access denied');
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to update case: ${error}`);
    }
  }

  /**
   * Find cases by patient
   */
  async findByPatient(
    patientId: string,
    organizationId: string
  ): Promise<Case[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       ORDER BY start_date DESC`,
      [organizationId, patientId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find cases by clinician
   */
  async findByClinician(
    clinicianId: string,
    organizationId: string
  ): Promise<Case[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND assigned_clinician_id = $2
       ORDER BY start_date DESC`,
      [organizationId, clinicianId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find cases by status
   */
  async findByStatus(
    status: CaseStatus,
    organizationId: string
  ): Promise<Case[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND status = $2
       ORDER BY start_date DESC`,
      [organizationId, status]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find active cases for a patient
   */
  async findActiveByPatient(
    patientId: string,
    organizationId: string
  ): Promise<Case[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND status = $3
       ORDER BY start_date DESC`,
      [organizationId, patientId, CaseStatus.ACTIVE]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Close a case
   */
  async close(
    id: string,
    organizationId: string,
    userId: string,
    dischargeSummary?: string,
    outcomeStatus?: string
  ): Promise<Case> {
    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET status = $1,
             end_date = CURRENT_DATE,
             closed_by = $2,
             closed_at = CURRENT_TIMESTAMP,
             discharge_summary = COALESCE($3, discharge_summary),
             outcome_status = COALESCE($4, outcome_status),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5 AND organization_id = $6
         RETURNING *`,
        [CaseStatus.CLOSED, userId, dischargeSummary || null, outcomeStatus || null, id, organizationId]
      );

      if (result.rows.length === 0) {
        throw new Error('Case not found or access denied');
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to close case: ${error}`);
    }
  }

  /**
   * Increment visits used
   */
  async incrementVisitsUsed(
    id: string,
    organizationId: string
  ): Promise<Case> {
    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET visits_used = visits_used + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND organization_id = $2
         RETURNING *`,
        [id, organizationId]
      );

      if (result.rows.length === 0) {
        throw new Error('Case not found or access denied');
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to increment visits used: ${error}`);
    }
  }
}

/**
 * Singleton instance
 */
export const caseRepository = new CaseRepository();
