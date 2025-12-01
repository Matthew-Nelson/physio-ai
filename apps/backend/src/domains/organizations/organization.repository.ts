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
  CreateOrganizationInput,
  UpdateOrganizationInput,
  OrganizationType,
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
      type: row.type as OrganizationType,
      subdomain: row.subdomain || undefined,
      email: row.email || undefined,
      phone: row.phone || undefined,
      address: row.address || undefined,

      // HIPAA Privacy Rule
      hipaaPrivacyRuleAgreed: row.hipaa_privacy_rule_agreed,
      hipaaPrivacyRuleAgreedDate: this.formatDate(row.hipaa_privacy_rule_agreed_date),

      // HIPAA Security Rule
      hipaaSecurityRuleCompliant: row.hipaa_security_rule_compliant,
      lastHipaaSecurityAuditDate: this.formatDate(row.last_hipaa_security_audit_date),

      // Business Associate Agreement (BAA)
      baaSigned: row.baa_signed,
      baaSignedDate: this.formatDate(row.baa_signed_date),
      baaDocumentLocation: row.baa_document_location || undefined,

      // HIPAA Compliance Officers
      designatedPrivacyOfficial: row.designated_privacy_official || undefined,
      designatedSecurityOfficial: row.designated_security_official || undefined,

      // Audit
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Find organization by ID
   * Note: Organizations don't have organization_id filtering (they ARE the organization)
   */
  override async findById(id: string): Promise<Organization | null> {
    try {
      const result = await query(
        'SELECT * FROM organizations WHERE id = $1',
        [id]
      );

      return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
    } catch {
      // Return null for invalid UUIDs instead of throwing
      return null;
    }
  }

  /**
   * Find organization by ID or throw
   */
  override async findByIdOrFail(id: string): Promise<Organization> {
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
      const result = await query(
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
      const result = await query(
        `INSERT INTO organizations (
          name, type, subdomain, email, phone, address,
          hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed
        ) VALUES ($1, $2, $3, $4, $5, $6, false, false, false)
        RETURNING *`,
        [
          data.name,
          data.type,
          data.subdomain || null,
          data.email || null,
          data.phone || null,
          data.address || null,
        ]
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
  override async update(
    id: string,
    data: UpdateOrganizationInput,
    _userId: string
  ): Promise<Organization> {
    try {
      const updates: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      if (data.name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(data.name);
      }

      if (data.type !== undefined) {
        updates.push(`type = $${paramIndex++}`);
        values.push(data.type);
      }

      if (data.subdomain !== undefined) {
        updates.push(`subdomain = $${paramIndex++}`);
        values.push(data.subdomain || null);
      }

      if (data.email !== undefined) {
        updates.push(`email = $${paramIndex++}`);
        values.push(data.email || null);
      }

      if (data.phone !== undefined) {
        updates.push(`phone = $${paramIndex++}`);
        values.push(data.phone || null);
      }

      if (data.address !== undefined) {
        updates.push(`address = $${paramIndex++}`);
        values.push(data.address || null);
      }

      // HIPAA Compliance fields
      if (data.hipaaPrivacyRuleAgreed !== undefined) {
        updates.push(`hipaa_privacy_rule_agreed = $${paramIndex++}`);
        values.push(data.hipaaPrivacyRuleAgreed);
        if (data.hipaaPrivacyRuleAgreed) {
          updates.push(`hipaa_privacy_rule_agreed_date = CURRENT_TIMESTAMP`);
        }
      }

      if (data.hipaaSecurityRuleCompliant !== undefined) {
        updates.push(`hipaa_security_rule_compliant = $${paramIndex++}`);
        values.push(data.hipaaSecurityRuleCompliant);
      }

      if (data.lastHipaaSecurityAuditDate !== undefined) {
        updates.push(`last_hipaa_security_audit_date = $${paramIndex++}`);
        values.push(data.lastHipaaSecurityAuditDate || null);
      }

      if (data.baaSigned !== undefined) {
        updates.push(`baa_signed = $${paramIndex++}`);
        values.push(data.baaSigned);
        if (data.baaSigned && data.baaSignedDate === undefined) {
          updates.push(`baa_signed_date = CURRENT_TIMESTAMP`);
        }
      }

      if (data.baaSignedDate !== undefined) {
        updates.push(`baa_signed_date = $${paramIndex++}`);
        values.push(data.baaSignedDate || null);
      }

      if (data.baaDocumentLocation !== undefined) {
        updates.push(`baa_document_location = $${paramIndex++}`);
        values.push(data.baaDocumentLocation || null);
      }

      if (data.designatedPrivacyOfficial !== undefined) {
        updates.push(`designated_privacy_official = $${paramIndex++}`);
        values.push(data.designatedPrivacyOfficial || null);
      }

      if (data.designatedSecurityOfficial !== undefined) {
        updates.push(`designated_security_official = $${paramIndex++}`);
        values.push(data.designatedSecurityOfficial || null);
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

      const result = await query(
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
   * Accept HIPAA Privacy Rule agreement
   * Called during organization setup
   */
  async acceptHipaaPrivacyRule(
    organizationId: string
  ): Promise<Organization> {
    try {
      const result = await query(
        `UPDATE organizations
         SET hipaa_privacy_rule_agreed = true,
             hipaa_privacy_rule_agreed_date = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [organizationId]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Organization', organizationId);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to accept HIPAA Privacy Rule: ${error}`);
    }
  }

  /**
   * Sign Business Associate Agreement (BAA)
   * Called during organization setup
   */
  async signBaa(
    organizationId: string,
    documentLocation?: string
  ): Promise<Organization> {
    try {
      const result = await query(
        `UPDATE organizations
         SET baa_signed = true,
             baa_signed_date = CURRENT_TIMESTAMP,
             baa_document_location = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [organizationId, documentLocation || null]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Organization', organizationId);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to sign BAA: ${error}`);
    }
  }

  /**
   * Check if organization is HIPAA compliant
   * Requires: Privacy Rule agreed + BAA signed + Security Rule compliant
   */
  async isHipaaCompliant(organizationId: string): Promise<boolean> {
    try {
      const result = await query(
        `SELECT hipaa_privacy_rule_agreed, baa_signed, hipaa_security_rule_compliant
         FROM organizations WHERE id = $1`,
        [organizationId]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Organization', organizationId);
      }

      const row = result.rows[0];
      return (
        row.hipaa_privacy_rule_agreed &&
        row.baa_signed &&
        row.hipaa_security_rule_compliant
      );
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to check HIPAA compliance: ${error}`);
    }
  }

  /**
   * Count total organizations (for admin dashboard)
   */
  async countAll(): Promise<number> {
    try {
      const result = await query(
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
