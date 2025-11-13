/**
 * Location Repository
 *
 * Data access layer for locations (clinic facilities).
 * Extends BaseRepository for standard CRUD + multi-tenancy.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import { Location, DbLocation } from './location.types';

export class LocationRepository extends BaseRepository<Location, DbLocation> {
  protected tableName = 'locations';

  /**
   * Maps database row (snake_case) to domain entity (camelCase)
   */
  protected mapToEntity(row: DbLocation): Location {
    return {
      id: row.id,
      organizationId: row.organization_id,
      name: row.name,
      identifierSystem: row.identifier_system,
      identifierValue: row.identifier_value,
      locationType: row.location_type,
      locationTypeCode: row.location_type_code,
      addressLine1: row.address_line_1,
      addressLine2: row.address_line_2,
      city: row.city,
      state: row.state,
      zipCode: row.zip_code,
      country: row.country,
      phone: row.phone,
      email: row.email,
      fax: row.fax,
      status: row.status,
      isPrimary: row.is_primary,
      operatingHours: row.operating_hours,
      accessibilityFeatures: row.accessibility_features,
      managingOrganizationName: row.managing_organization_name,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Create a new location
   */
  async create(
    input: any,
    organizationId: string,
    userId: string
  ): Promise<Location> {
    const result = await query(
      `INSERT INTO ${this.tableName} (
        organization_id, name, identifier_system, identifier_value,
        location_type, location_type_code,
        address_line_1, address_line_2, city, state, zip_code, country,
        phone, email, fax,
        status, is_primary, operating_hours, accessibility_features,
        managing_organization_name,
        created_by, updated_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
        $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
      ) RETURNING *`,
      [
        organizationId,
        input.name,
        input.identifierSystem,
        input.identifierValue,
        input.locationType,
        input.locationTypeCode,
        input.addressLine1,
        input.addressLine2,
        input.city,
        input.state,
        input.zipCode,
        input.country,
        input.phone,
        input.email,
        input.fax,
        input.status,
        input.isPrimary,
        input.operatingHours,
        input.accessibilityFeatures,
        input.managingOrganizationName,
        userId,
        userId,
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  /**
   * Update a location
   */
  async updateLocation(
    id: string,
    input: any,
    organizationId: string,
    userId: string
  ): Promise<Location | null> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Build dynamic SET clause
    const fieldMap: Record<string, string> = {
      name: 'name',
      identifierSystem: 'identifier_system',
      identifierValue: 'identifier_value',
      locationType: 'location_type',
      locationTypeCode: 'location_type_code',
      addressLine1: 'address_line_1',
      addressLine2: 'address_line_2',
      city: 'city',
      state: 'state',
      zipCode: 'zip_code',
      country: 'country',
      phone: 'phone',
      email: 'email',
      fax: 'fax',
      status: 'status',
      isPrimary: 'is_primary',
      operatingHours: 'operating_hours',
      accessibilityFeatures: 'accessibility_features',
      managingOrganizationName: 'managing_organization_name',
    };

    for (const [camelKey, snakeKey] of Object.entries(fieldMap)) {
      if (input[camelKey] !== undefined) {
        updates.push(`${snakeKey} = $${paramIndex++}`);
        values.push(input[camelKey]);
      }
    }

    if (updates.length === 0) {
      // No updates provided, just return current state
      return this.findById(id, organizationId);
    }

    // Add audit fields
    updates.push(`updated_by = $${paramIndex++}`);
    values.push(userId);
    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    // Add WHERE clause params
    values.push(id, organizationId);

    const result = await query(
      `UPDATE ${this.tableName}
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
       RETURNING *`,
      values
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }

  /**
   * Delete a location
   */
  async delete(id: string, organizationId: string): Promise<boolean> {
    const result = await query(
      `DELETE FROM ${this.tableName}
       WHERE id = $1 AND organization_id = $2`,
      [id, organizationId]
    );

    return (result.rowCount ?? 0) > 0;
  }

  /**
   * Find all locations for organization
   */
  async findAll(organizationId: string, limit?: number): Promise<Location[]> {
    const sql = limit
      ? `SELECT * FROM ${this.tableName} WHERE organization_id = $1 ORDER BY is_primary DESC, name ASC LIMIT $2`
      : `SELECT * FROM ${this.tableName} WHERE organization_id = $1 ORDER BY is_primary DESC, name ASC`;

    const params = limit ? [organizationId, limit] : [organizationId];
    const result = await query(sql, params);

    return result.rows.map((row: DbLocation) => this.mapToEntity(row));
  }

  /**
   * Find primary location for organization
   */
  async findPrimaryLocation(organizationId: string): Promise<Location | null> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1 AND is_primary = true
       LIMIT 1`,
      [organizationId]
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }

  /**
   * Find all active locations for organization
   */
  async findActive(organizationId: string): Promise<Location[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1 AND status = 'active'
       ORDER BY is_primary DESC, name ASC`,
      [organizationId]
    );

    return result.rows.map((row: DbLocation) => this.mapToEntity(row));
  }
}

/**
 * Singleton instance for use in resolvers
 */
export const locationRepository = new LocationRepository();
