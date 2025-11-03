/**
 * Audit Repository
 *
 * Read-only data access for audit logs (HIPAA compliance).
 * Audit logs are immutable - no create/update/delete operations.
 */

import { query } from '../../database/db';
import { AuditLog, DbAuditLog, AuditLogFilters } from './audit.types';

export class AuditRepository {
  private tableName = 'audit_logs';

  /**
   * Map database row to domain entity
   */
  private mapToEntity(row: DbAuditLog): AuditLog {
    return {
      id: row.id,
      timestamp: row.timestamp.toISOString(),
      userId: row.user_id,
      userRole: row.user_role,
      userEmail: row.user_email,
      action: row.action,
      resourceType: row.resource_type,
      resourceId: row.resource_id || undefined,
      organizationId: row.organization_id,
      containsPhi: row.contains_phi,
      status: row.status as 'SUCCESS' | 'FAILURE' | 'DENIED',
      errorMessage: row.error_message || undefined,
      ipAddress: row.ip_address || undefined,
      userAgent: row.user_agent || undefined,
      requestId: row.request_id || undefined,
      hash: row.hash,
      previousHash: row.previous_hash || undefined,
      riskLevel: row.risk_level || undefined,
    };
  }

  /**
   * Find audit logs with filters (admin only)
   * All queries are scoped to organization for multi-tenancy
   */
  async findByOrganization(
    organizationId: string,
    filters?: AuditLogFilters
  ): Promise<AuditLog[]> {
    const whereClauses: string[] = ['organization_id = $1'];
    const params: unknown[] = [organizationId];
    let paramIndex = 2;

    // Add optional filters
    if (filters?.userId) {
      whereClauses.push(`user_id = $${paramIndex++}`);
      params.push(filters.userId);
    }

    if (filters?.action) {
      whereClauses.push(`action = $${paramIndex++}`);
      params.push(filters.action);
    }

    if (filters?.resourceType) {
      whereClauses.push(`resource_type = $${paramIndex++}`);
      params.push(filters.resourceType);
    }

    if (filters?.containsPhi !== undefined) {
      whereClauses.push(`contains_phi = $${paramIndex++}`);
      params.push(filters.containsPhi);
    }

    if (filters?.riskLevel) {
      whereClauses.push(`risk_level = $${paramIndex++}`);
      params.push(filters.riskLevel);
    }

    if (filters?.startDate) {
      whereClauses.push(`timestamp >= $${paramIndex++}::timestamptz`);
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      whereClauses.push(`timestamp <= $${paramIndex++}::timestamptz`);
      params.push(filters.endDate);
    }

    const limit = filters?.limit || 100;
    const whereClause = whereClauses.join(' AND ');

    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE ${whereClause}
       ORDER BY timestamp DESC
       LIMIT ${limit}`,
      params
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Find audit logs for a specific user
   */
  async findByUser(
    userId: string,
    organizationId: string,
    limit: number = 100
  ): Promise<AuditLog[]> {
    return this.findByOrganization(organizationId, { userId, limit });
  }

  /**
   * Find PHI access logs (critical for HIPAA compliance)
   */
  async findPhiAccess(
    organizationId: string,
    startDate?: string,
    endDate?: string,
    limit: number = 100
  ): Promise<AuditLog[]> {
    return this.findByOrganization(organizationId, {
      containsPhi: true,
      startDate,
      endDate,
      limit,
    });
  }

  /**
   * Find high-risk audit events
   */
  async findHighRisk(
    organizationId: string,
    limit: number = 100
  ): Promise<AuditLog[]> {
    return this.findByOrganization(organizationId, {
      riskLevel: 'HIGH',
      limit,
    });
  }

  /**
   * Find failed access attempts
   */
  async findFailures(
    organizationId: string,
    limit: number = 100
  ): Promise<AuditLog[]> {
    const whereClauses: string[] = [
      'organization_id = $1',
      "status IN ('FAILURE', 'DENIED')",
    ];
    const params: unknown[] = [organizationId];

    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY timestamp DESC
       LIMIT ${limit}`,
      params
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  /**
   * Count audit logs for an organization
   */
  async count(organizationId: string, filters?: AuditLogFilters): Promise<number> {
    const whereClauses: string[] = ['organization_id = $1'];
    const params: unknown[] = [organizationId];
    let paramIndex = 2;

    // Add same filters as findByOrganization
    if (filters?.userId) {
      whereClauses.push(`user_id = $${paramIndex++}`);
      params.push(filters.userId);
    }

    if (filters?.action) {
      whereClauses.push(`action = $${paramIndex++}`);
      params.push(filters.action);
    }

    if (filters?.resourceType) {
      whereClauses.push(`resource_type = $${paramIndex++}`);
      params.push(filters.resourceType);
    }

    if (filters?.containsPhi !== undefined) {
      whereClauses.push(`contains_phi = $${paramIndex++}`);
      params.push(filters.containsPhi);
    }

    if (filters?.riskLevel) {
      whereClauses.push(`risk_level = $${paramIndex++}`);
      params.push(filters.riskLevel);
    }

    if (filters?.startDate) {
      whereClauses.push(`timestamp >= $${paramIndex++}::timestamptz`);
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      whereClauses.push(`timestamp <= $${paramIndex++}::timestamptz`);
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
export const auditRepository = new AuditRepository();
