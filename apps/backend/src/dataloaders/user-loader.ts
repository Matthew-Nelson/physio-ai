/**
 * User DataLoader
 *
 * Batches and caches user lookups to prevent N+1 query problems.
 *
 * Example N+1 problem:
 * - Query: Get 100 patients with their assigned clinicians
 * - Without DataLoader: 1 query for patients + 100 queries for clinicians = 101 queries
 * - With DataLoader: 1 query for patients + 1 batched query for clinicians = 2 queries
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
// This should match the mapUser function from resolvers-mvp.ts
function mapUser(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    organizationId: row.organization_id,
    licenseNumber: row.license_number,
    licenseState: row.license_state,
    licenseExpiry: row.license_expiry?.toISOString?.() || row.license_expiry,
    mfaEnabled: row.mfa_enabled,
    lastLogin: row.last_login?.toISOString?.() || row.last_login,
    isActive: row.is_active,
    hipaaTrainingCompleted: row.hipaa_training_completed,
    hipaaTrainingDate: row.hipaa_training_date?.toISOString?.() || row.hipaa_training_date,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}

/**
 * Batch function: Loads multiple users by ID in a single query
 */
async function batchUsers(userIds: readonly string[]): Promise<(any | null)[]> {
  // Execute single query with ANY clause to fetch all requested users
  const result = await query(
    'SELECT * FROM users WHERE id = ANY($1)',
    [userIds]
  );

  // Create a Map for O(1) lookups
  const userMap = new Map(
    result.rows.map(row => [row.id, mapUser(row)])
  );

  // Return users in the SAME ORDER as requested (DataLoader requirement)
  // If a user is not found, return null for that position
  return userIds.map(id => userMap.get(id) || null);
}

/**
 * Create User DataLoader instance with organization context
 *
 * @param organizationId - Organization ID (not used for filtering, kept for API consistency)
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * Users don't have organization_id filtering in the query because users can be
 * looked up across organizations for audit purposes (e.g., created_by fields).
 * Authorization checks are handled at the resolver layer.
 */
export function createUserLoader(organizationId: string | null): DataLoader<string, any> {
  return new DataLoader<string, any>(batchUsers, {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
