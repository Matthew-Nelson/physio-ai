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
      organizationId: row.organization_id,
      patientId: row.patient_id,
      caseName: row.case_name || 'Unnamed Case', // Fallback for legacy data with null caseName
      chiefComplaint: row.chief_complaint || undefined,
      diagnosis: row.diagnosis || undefined,
      status: row.status as CaseStatus,
      startDate: this.formatDate(row.start_date)!, // NOT NULL in DB
      endDate: this.formatDate(row.end_date),
      primaryCoverageId: row.primary_coverage_id || undefined,
      authorizationNumber: row.authorization_number || undefined,
      authorizedVisits: row.authorized_visits || undefined,
      visitsUsed: row.visits_used,
      authorizationExpiryDate: this.formatDate(row.authorization_expiry_date),
      treatmentGoals: row.treatment_goals || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      createdBy: row.created_by,
      updatedBy: row.updated_by || undefined,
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
          organization_id, patient_id, case_name, chief_complaint,
          diagnosis, status, start_date, primary_coverage_id,
          authorization_number, authorized_visits, authorization_expiry_date,
          treatment_goals, created_by, updated_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *`,
        [
          organizationId,
          input.patientId,
          input.caseName,
          input.chiefComplaint || null,
          input.diagnosis || null,
          CaseStatus.ACTIVE, // New cases are always ACTIVE
          input.startDate,
          input.primaryCoverageId || null,
          input.authorizationNumber || null,
          input.authorizedVisits || null,
          input.authorizationExpiryDate || null,
          input.treatmentGoals || null,
          userId,
          userId, // updated_by = creator on creation
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create case: ${error}`);
    }
  }

  /**
   * Custom update with field mapping (cases table HAS updated_by, so we can use BaseRepository's update)
   */
  override async update(
    id: string,
    input: UpdateCaseInput,
    organizationId: string,
    userId: string
  ): Promise<Case> {
    const fieldMap: Record<string, string> = {
      caseName: 'case_name',
      chiefComplaint: 'chief_complaint',
      diagnosis: 'diagnosis',
      status: 'status',
      endDate: 'end_date',
      primaryCoverageId: 'primary_coverage_id',
      authorizationNumber: 'authorization_number',
      authorizedVisits: 'authorized_visits',
      visitsUsed: 'visits_used',
      authorizationExpiryDate: 'authorization_expiry_date',
      treatmentGoals: 'treatment_goals',
    };

    return super.update(id, input, organizationId, userId, fieldMap);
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
   * Close a case (set status to 'completed' and set end_date)
   */
  async close(
    id: string,
    organizationId: string,
    userId: string
  ): Promise<Case> {
    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET status = $1,
             end_date = CURRENT_DATE,
             updated_by = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND organization_id = $4
         RETURNING *`,
        [CaseStatus.COMPLETED, userId, id, organizationId]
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
    organizationId: string,
    userId: string
  ): Promise<Case> {
    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET visits_used = visits_used + 1,
             updated_by = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND organization_id = $3
         RETURNING *`,
        [userId, id, organizationId]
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
