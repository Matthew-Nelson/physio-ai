/**
 * Location DataLoader
 *
 * Batches and caches database queries for locations.
 * Prevents N+1 query problem when resolving location relationships.
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

/**
 * Batch function: Load multiple locations by IDs in a single query
 */
async function batchLocations(
  ids: readonly string[],
  organizationId: string | null
): Promise<(any | null)[]> {
  if (!organizationId) {
    // Unauthenticated request - return nulls
    return ids.map(() => null);
  }

  try {
    const result = await query(
      `SELECT * FROM locations
       WHERE id = ANY($1) AND organization_id = $2`,
      [ids as string[], organizationId]
    );

    // Create a map for O(1) lookup
    const locationMap = new Map(result.rows.map((row: any) => [row.id, row]));

    // Return results in same order as input IDs (DataLoader requirement)
    return ids.map((id) => locationMap.get(id) || null);
  } catch (error) {
    console.error('Location loader batch function failed:', error);
    return ids.map(() => null);
  }
}

/**
 * Create a fresh DataLoader for locations
 *
 * @param organizationId - Organization ID for multi-tenancy filtering
 * @returns DataLoader instance
 */
export function createLocationLoader(organizationId: string | null): DataLoader<string, any> {
  return new DataLoader<string, any>((ids) => batchLocations(ids, organizationId));
}
