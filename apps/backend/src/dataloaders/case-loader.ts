/**
 * Case DataLoader
 *
 * Batches and caches case lookups to prevent N+1 query problems.
 *
 * Example use case:
 * - Query: Get 30 appointments with their associated cases
 * - Without DataLoader: 1 query for appointments + 30 queries for cases = 31 queries
 * - With DataLoader: 1 query for appointments + 1 batched query for cases = 2 queries
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
// Must match the Case type in case.types.ts and case.schema.ts
function mapCase(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    patientId: row.patient_id,
    caseName: row.case_name || 'Unnamed Case', // Required field with fallback
    chiefComplaint: row.chief_complaint || undefined,
    diagnosis: row.diagnosis || undefined,
    status: row.status,
    startDate: row.start_date?.toISOString?.() || row.start_date,
    endDate: row.end_date?.toISOString?.() || row.end_date,
    primaryCoverageId: row.primary_coverage_id || undefined,
    authorizationNumber: row.authorization_number || undefined,
    authorizedVisits: row.authorized_visits || undefined,
    visitsUsed: row.visits_used,
    authorizationExpiryDate: row.authorization_expiry_date?.toISOString?.() || row.authorization_expiry_date,
    treatmentGoals: row.treatment_goals || undefined,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by || undefined,
  };
}

/**
 * Create batch function with organization context closure
 * This ensures multi-tenancy isolation at the DataLoader level (defense-in-depth)
 */
function createBatchCases(organizationId: string | null) {
  return async function batchCases(caseIds: readonly string[]): Promise<(any | null)[]> {
    // Security: If no organization ID (unauthenticated request), return nulls
    // This prevents any data access for unauthenticated requests
    if (!organizationId) {
      return caseIds.map(() => null);
    }

    // Execute single query with ANY clause + organization filter (SECURITY: multi-tenancy)
    const result = await query(
      'SELECT * FROM cases WHERE id = ANY($1) AND organization_id = $2',
      [caseIds, organizationId]
    );

    // Create a Map for O(1) lookups
    const caseMap = new Map(
      result.rows.map(row => [row.id, mapCase(row)])
    );

    // Return cases in the SAME ORDER as requested (DataLoader requirement)
    // If a case is not found OR belongs to different org, return null
    return caseIds.map(id => caseMap.get(id) || null);
  };
}

/**
 * Create Case DataLoader instance with organization context
 *
 * @param organizationId - Organization ID to filter cases by (null for unauthenticated requests)
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * This loader enforces organization_id filtering to prevent cross-tenant data access.
 * Even if a resolver bug passes a case ID from another organization,
 * this loader will NOT return it (defense-in-depth security).
 *
 * Unauthenticated requests (organizationId = null) always return null for all IDs.
 */
export function createCaseLoader(organizationId: string | null): DataLoader<string, any> {
  return new DataLoader<string, any>(createBatchCases(organizationId), {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
