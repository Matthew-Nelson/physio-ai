/**
 * Encounter DataLoader
 *
 * Batches and caches encounter lookups to prevent N+1 query problems.
 *
 * Example use case:
 * - Query: Get 30 appointments with their associated encounters
 * - Without DataLoader: 1 query for appointments + 30 queries for encounters = 31 queries
 * - With DataLoader: 1 query for appointments + 1 batched query for encounters = 2 queries
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
function mapEncounter(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    patientId: row.patient_id,
    encounterClass: row.encounter_class,
    encounterType: row.encounter_type,
    status: row.status,
    periodStart: row.period_start?.toISOString?.() || row.period_start,
    periodEnd: row.period_end?.toISOString?.() || row.period_end,
    locationId: row.location_id,
    serviceType: row.service_type,
    dischargeDisposition: row.discharge_disposition,
    dischargeDispositionCode: row.discharge_disposition_code,
    subjective: row.subjective,
    objective: row.objective,
    assessment: row.assessment,
    plan: row.plan,
    appointmentId: row.appointment_id,
    caseId: row.case_id,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
  };
}

/**
 * Create batch function with organization context closure
 * This ensures multi-tenancy isolation at the DataLoader level (defense-in-depth)
 */
function createBatchEncounters(organizationId: string | null) {
  return async function batchEncounters(encounterIds: readonly string[]): Promise<(any | null)[]> {
    // Security: If no organization ID (unauthenticated request), return nulls
    // This prevents any data access for unauthenticated requests
    if (!organizationId) {
      return encounterIds.map(() => null);
    }

    // Execute single query with ANY clause + organization filter (SECURITY: multi-tenancy)
    const result = await query(
      'SELECT * FROM encounters WHERE id = ANY($1) AND organization_id = $2',
      [encounterIds, organizationId]
    );

    // Create a Map for O(1) lookups
    const encounterMap = new Map(
      result.rows.map(row => [row.id, mapEncounter(row)])
    );

    // Return encounters in the SAME ORDER as requested (DataLoader requirement)
    // If an encounter is not found OR belongs to different org, return null
    return encounterIds.map(id => encounterMap.get(id) || null);
  };
}

/**
 * Create Encounter DataLoader instance with organization context
 *
 * @param organizationId - Organization ID to filter encounters by (null for unauthenticated requests)
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * This loader enforces organization_id filtering to prevent cross-tenant data access.
 * Even if a resolver bug passes an encounter ID from another organization,
 * this loader will NOT return it (defense-in-depth security).
 *
 * Unauthenticated requests (organizationId = null) always return null for all IDs.
 */
export function createEncounterLoader(organizationId: string | null): DataLoader<string, any> {
  return new DataLoader<string, any>(createBatchEncounters(organizationId), {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
