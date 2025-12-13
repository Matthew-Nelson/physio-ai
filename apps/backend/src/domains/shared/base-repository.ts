/**
 * Base Repository Class
 *
 * Provides common CRUD patterns for all domain repositories.
 * Enforces multi-tenancy, handles dynamic queries, standardizes error handling.
 *
 * Usage:
 * ```typescript
 * export class PatientRepository extends BaseRepository<Patient, DbPatient> {
 *   protected tableName = 'patients';
 *
 *   protected mapToEntity(row: DbPatient): Patient {
 *     return {
 *       id: row.id,
 *       firstName: row.first_name,
 *       // ... more mappings
 *     };
 *   }
 * }
 * ```
 */

import { query } from '../../database/db';
import { NotFoundError, DatabaseError } from './errors';
import { formatCalendarDate, formatTimestamp } from '@physio-ai/utils';

/**
 * Options for findByOrganization queries
 */
export interface FindOptions {
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDirection?: 'ASC' | 'DESC';
  [key: string]: any; // Allow custom filter fields
}

/**
 * Abstract base repository
 * T = Domain entity type (camelCase)
 * TDb = Database row type (snake_case)
 */
export abstract class BaseRepository<T, TDb = any> {
  /**
   * Table name in database
   * Must be set by child class
   */
  protected abstract tableName: string;

  /**
   * Map database row (snake_case) to domain entity (camelCase)
   * Must be implemented by child class
   */
  protected abstract mapToEntity(row: TDb): T;

  /**
   * Format DATE column (calendar date, no timezone) to YYYY-MM-DD string
   *
   * Use for: date_of_birth, effective_start_date, effective_end_date, onset_date, etc.
   * Prevents timezone shifting when PostgreSQL DATE columns return Date objects.
   *
   * @example
   * effectiveStartDate: this.formatDate(row.effective_start_date)
   */
  protected formatDate(date: Date | string | null | undefined): string | undefined {
    return formatCalendarDate(date);
  }

  /**
   * Format TIMESTAMPTZ column to ISO 8601 string
   *
   * Use for: created_at, updated_at, appointment_date, recorded_date, etc.
   *
   * @example
   * createdAt: this.formatTimestamp(row.created_at)
   */
  protected formatTimestamp(date: Date | string | null | undefined): string | undefined {
    return formatTimestamp(date);
  }

  /**
   * Find single record by ID with organization check (multi-tenancy)
   *
   * @param id - Resource ID
   * @param organizationId - Organization ID for multi-tenancy
   * @returns Entity or null if not found
   */
  public async findById(
    id: string,
    organizationId: string
  ): Promise<T | null> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE id = $1 AND organization_id = $2`,
        [id, organizationId]
      );

      return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
    } catch {
      throw new DatabaseError(`Failed to find ${this.tableName} by ID`);
    }
  }

  /**
   * Find single record by ID with organization check, throw if not found
   *
   * @param id - Resource ID
   * @param organizationId - Organization ID
   * @param resourceName - Resource name for error message
   * @returns Entity (guaranteed non-null)
   * @throws NotFoundError if not found
   */
  public async findByIdOrFail(
    id: string,
    organizationId: string,
    resourceName?: string
  ): Promise<T> {
    const entity = await this.findById(id, organizationId);

    if (!entity) {
      throw new NotFoundError(resourceName || this.tableName, id);
    }

    return entity;
  }

  /**
   * Find all records for an organization with optional filtering
   *
   * @param organizationId - Organization ID
   * @param options - Filter, pagination, sorting options
   * @returns Array of entities
   */
  public async findByOrganization(
    organizationId: string,
    options?: FindOptions
  ): Promise<T[]> {
    try {
      let sql = `SELECT * FROM ${this.tableName} WHERE organization_id = $1`;
      const params: any[] = [organizationId];
      let paramIndex = 2;

      // Add ordering
      if (options?.orderBy) {
        const direction = options.orderDirection || 'ASC';
        sql += ` ORDER BY ${options.orderBy} ${direction}`;
      }

      // Add pagination
      if (options?.limit) {
        sql += ` LIMIT $${paramIndex++}`;
        params.push(options.limit);
      }

      if (options?.offset) {
        sql += ` OFFSET $${paramIndex++}`;
        params.push(options.offset);
      }

      const result = await query(sql, params);
      return result.rows.map((row) => this.mapToEntity(row));
    } catch {
      throw new DatabaseError(`Failed to find ${this.tableName} by organization`);
    }
  }

  /**
   * Build dynamic UPDATE query from partial data
   * Automatically adds updated_at and updated_by
   *
   * @param data - Partial update data (camelCase keys)
   * @param fieldMap - Map of camelCase to snake_case field names
   * @param userId - User performing the update
   * @returns SQL query parts {updates, values, nextIndex}
   */
  protected buildUpdateQuery(
    data: Record<string, any>,
    fieldMap: Record<string, string>,
    userId: string
  ): {
    updates: string[];
    values: any[];
    nextIndex: number;
  } {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Add each provided field
    for (const [camelKey, snakeKey] of Object.entries(fieldMap)) {
      if (data[camelKey] !== undefined) {
        updates.push(`${snakeKey} = $${paramIndex++}`);
        values.push(data[camelKey]);
      }
    }

    // Always update updated_at timestamp
    // Note: updated_by column removed from tables as of 2024 - not all tables have it
    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    return { updates, values, nextIndex: paramIndex };
  }

  /**
   * Update a record with organization check
   *
   * @param id - Resource ID
   * @param data - Update data
   * @param organizationId - Organization ID
   * @param userId - User performing update
   * @param fieldMap - Field name mappings
   * @param resourceName - Resource name for errors
   * @returns Updated entity
   * @throws NotFoundError if not found
   */
  public async update(
    id: string,
    data: Record<string, any>,
    organizationId: string,
    userId: string,
    fieldMap: Record<string, string>,
    resourceName?: string
  ): Promise<T> {
    try {
      const { updates, values, nextIndex } = this.buildUpdateQuery(
        data,
        fieldMap,
        userId
      );

      // Add WHERE clause parameters
      values.push(id, organizationId);

      const sql = `
        UPDATE ${this.tableName}
        SET ${updates.join(', ')}
        WHERE id = $${nextIndex} AND organization_id = $${nextIndex + 1}
        RETURNING *
      `;

      const result = await query(sql, values);

      if (result.rows.length === 0) {
        throw new NotFoundError(resourceName || this.tableName, id);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError(`Failed to update ${this.tableName}`);
    }
  }

  /**
   * Soft delete a record (set is_active = false)
   *
   * @param id - Resource ID
   * @param organizationId - Organization ID
   * @param resourceName - Resource name for errors
   * @returns Deleted entity
   * @throws NotFoundError if not found
   */
  public async softDelete(
    id: string,
    organizationId: string,
    resourceName?: string
  ): Promise<T> {
    try {
      const result = await query(
        `UPDATE ${this.tableName}
         SET is_active = false, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND organization_id = $2
         RETURNING *`,
        [id, organizationId]
      );

      if (result.rows.length === 0) {
        throw new NotFoundError(resourceName || this.tableName, id);
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError(`Failed to delete ${this.tableName}`);
    }
  }

  /**
   * Hard delete a record (permanent removal)
   * Use with caution - prefer softDelete for HIPAA compliance
   *
   * @param id - Resource ID
   * @param organizationId - Organization ID
   * @param resourceName - Resource name for errors
   * @returns true if deleted
   * @throws NotFoundError if not found
   */
  public async hardDelete(
    id: string,
    organizationId: string,
    resourceName?: string
  ): Promise<boolean> {
    try {
      const result = await query(
        `DELETE FROM ${this.tableName}
         WHERE id = $1 AND organization_id = $2`,
        [id, organizationId]
      );

      if (result.rowCount === 0) {
        throw new NotFoundError(resourceName || this.tableName, id);
      }

      return true;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError(`Failed to delete ${this.tableName}`);
    }
  }

  /**
   * Count records for an organization
   *
   * @param organizationId - Organization ID
   * @param whereClause - Optional additional WHERE conditions
   * @param params - Parameters for WHERE clause
   * @returns Record count
   */
  public async count(
    organizationId: string,
    whereClause?: string,
    params: any[] = []
  ): Promise<number> {
    try {
      let sql = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE organization_id = $1`;
      const queryParams = [organizationId, ...params];

      if (whereClause) {
        sql += ` AND ${whereClause}`;
      }

      const result = await query(sql, queryParams);
      return parseInt(result.rows[0].count, 10);
    } catch {
      throw new DatabaseError(`Failed to count ${this.tableName}`);
    }
  }

  /**
   * Check if a record exists
   *
   * @param id - Resource ID
   * @param organizationId - Organization ID
   * @returns true if exists
   */
  public async exists(id: string, organizationId: string): Promise<boolean> {
    try {
      const result = await query(
        `SELECT 1 FROM ${this.tableName}
         WHERE id = $1 AND organization_id = $2
         LIMIT 1`,
        [id, organizationId]
      );

      return result.rows.length > 0;
    } catch {
      throw new DatabaseError(`Failed to check ${this.tableName} existence`);
    }
  }

  /**
   * Helper to map Date objects to ISO strings
   */
  protected mapDate(date: Date | null | undefined): string | undefined {
    return date?.toISOString();
  }

  /**
   * Helper to map nullable string fields
   */
  protected mapString(value: any): string | undefined {
    return value || undefined;
  }
}
