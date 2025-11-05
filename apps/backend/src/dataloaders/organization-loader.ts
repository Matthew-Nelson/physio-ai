/**
 * Organization DataLoader
 *
 * Batches and caches organization lookups to prevent N+1 query problems.
 *
 * Example use case:
 * - Query: Get 100 users with their organizations
 * - Without DataLoader: 1 query for users + 100 queries for organizations = 101 queries
 * - With DataLoader: 1 query for users + 1 batched query for organizations = 2 queries
 *
 * Note: Organizations are frequently accessed, so this provides significant benefit
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
function mapOrganization(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    email: row.email,
    phone: row.phone,
    hipaaAgreed: row.hipaa_agreed,
    hipaaAgreedDate: row.hipaa_agreed_date?.toISOString?.() || row.hipaa_agreed_date,
    hipaaAgreedBy: row.hipaa_agreed_by,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}

/**
 * Batch function: Loads multiple organizations by ID in a single query
 */
async function batchOrganizations(orgIds: readonly string[]): Promise<(any | null)[]> {
  // Execute single query with ANY clause to fetch all requested organizations
  const result = await query(
    'SELECT * FROM organizations WHERE id = ANY($1)',
    [orgIds]
  );

  // Create a Map for O(1) lookups
  const orgMap = new Map(
    result.rows.map(row => [row.id, mapOrganization(row)])
  );

  // Return organizations in the SAME ORDER as requested (DataLoader requirement)
  // If an organization is not found, return null for that position
  return orgIds.map(id => orgMap.get(id) || null);
}

/**
 * Create Organization DataLoader instance
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * Organizations can be loaded by any authenticated user (for displaying org info).
 * Access control is handled at the resolver level.
 */
export function createOrganizationLoader(): DataLoader<string, any> {
  return new DataLoader<string, any>(batchOrganizations, {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
