/**
 * Organization Repository
 *
 * Data access layer for organizations.
 * Organizations are created during signup and rarely modified.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import { NotFoundError } from '../shared/errors';
import {
  Organization,
  DbOrganization,
  OrganizationType,
  CreateOrganizationInput,
  UpdateOrganizationInput,
} from './organization.types';

/**
 * Organization repository
 * Extends BaseRepository but organizations don't have organization_id filtering
 * (they ARE the organization)
 */
export class OrganizationRepository extends BaseRepository<Organization, DbOrganization> {
  protected tableName = 'organizations';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbOrganization): Organization {
    return {
      id: row.id,
      name: row.name,
      type: row.type,
      email: row.email || undefined,
      phone: row.phone || undefined,
      hipaaAgreed: row.hipaa_agreed,
      hipaaAgreedDate: this.mapDate(row.hipaa_agreed_date),
      hipaaAgreedBy: row.hipaa_agreed_by || undefined,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Find organization by ID
   * Note: Organizations don't have organization_id filtering (they ARE the organization)
   */
  async findById(id: string): Promise<Organization | null> {
    try {
      const result = await query<DbOrganization>(
        'SELECT * FROM organizations WHERE id = $1',
        [id]
      );

      return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
    } catch (error) {
      // Return null for invalid UUIDs instead of throwing
      return null;
    }
  }

  /**
   * Find organization by ID or throw
   */
  async findByIdOrFail(id: string): Promise<Organization> {
    const org = await this.findById(id);
    if (!org) {
      throw new NotFoundError('Organization', id);
    }
    return org;
  }

  /**
   * Get all organizations (admin only)
   * In production, this should be paginated
   */
  async findAll(limit: number = 100): Promise<Organization[]> {
    try {
      const result = await query<DbOrganization>(
        'SELECT * FROM organizations ORDER BY name ASC LIMIT $1',
        [limit]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to list organizations: ${error}`);
    }
  }

  /**
   * Create a new organization (used during signup)
   */
  async create(data: CreateOrganizationInput): Promise<Organization> {
    try {
      const result = await query<DbOrganization>(
        `INSERT INTO organizations (
          name, type, email, phone, hipaa_agreed
        ) VALUES ($1, $2, $3, $4, false)
        RETURNING *`,
        [data.name, data.type, data.email || null, data.phone || null]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create organization: ${error}`);
    }
  }

  /**
   * Update organization details
   * Only organization admins should be able to do this
   */
  async update(
    id: string,
    data: UpdateOrganizationInput,
    userId: string
  ): Promise<Organization> {
    try {
      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (data.name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(data.name);
      }

      if (data.type !== undefined) {
        updates.push(`type = $${paramIndex++}`);
        values.push(data.type);
      }

      if (data.email !== undefined) {
        updates.push(`email = $${paramIndex++}`);
        values.push(data.email || null);
      }

      if (data.phone !== undefined) {
        updates.push(`phone = $${paramIndex++}`);
        values.push(data.phone || null);
      }

      // Always update timestamp (no updated_by for organizations)
      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      // Add WHERE clause
      values.push(id);

      if (updates.length === 1) {
        // Only updated_at, nothing else to update
        const current = await this.findByIdOrFail(id);
        return current;
      }

      const result = await query<DbOrganization>(
        `UPDATE organizations
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Organization', id);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to update organization: ${error}`);
    }
  }

  /**
   * Accept HIPAA agreement
   * Called during organization setup
   */
  async acceptHipaaAgreement(
    organizationId: string,
    acceptedBy: string
  ): Promise<Organization> {
    try {
      const result = await query<DbOrganization>(
        `UPDATE organizations
         SET hipaa_agreed = true,
             hipaa_agreed_date = CURRENT_TIMESTAMP,
             hipaa_agreed_by = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [organizationId, acceptedBy]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Organization', organizationId);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to accept HIPAA agreement: ${error}`);
    }
  }

  /**
   * Check if organization has accepted HIPAA agreement
   */
  async hasAcceptedHipaa(organizationId: string): Promise<boolean> {
    try {
      const result = await query<{ hipaa_agreed: boolean }>(
        'SELECT hipaa_agreed FROM organizations WHERE id = $1',
        [organizationId]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Organization', organizationId);
      }

      return result.rows[0].hipaa_agreed;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to check HIPAA status: ${error}`);
    }
  }

  /**
   * Count total organizations (for admin dashboard)
   */
  async countAll(): Promise<number> {
    try {
      const result = await query<{ count: string }>(
        'SELECT COUNT(*) as count FROM organizations'
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      throw new Error(`Failed to count organizations: ${error}`);
    }
  }
}

/**
 * Singleton instance
 */
export const organizationRepository = new OrganizationRepository();
