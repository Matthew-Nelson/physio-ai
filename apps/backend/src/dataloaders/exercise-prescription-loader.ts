/**
 * ExercisePrescription DataLoader
 *
 * Batches and caches exercise prescription lookups to prevent N+1 query problems.
 *
 * Example use case:
 * - Query: Get 20 prescribed exercises with their prescriptions
 * - Without DataLoader: 1 query for prescribed exercises + 20 queries for prescriptions = 21 queries
 * - With DataLoader: 1 query for prescribed exercises + 1 batched query for prescriptions = 2 queries
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
// This should match the mapExercisePrescription function from resolvers-mvp.ts
function mapExercisePrescription(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    caseId: row.case_id,
    status: row.status,
    startDate: row.start_date?.toISOString?.() || row.start_date,
    endDate: row.end_date?.toISOString?.() || row.end_date,
    notes: row.notes,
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
function createBatchExercisePrescriptions(organizationId: string | null) {
  return async function batchExercisePrescriptions(prescriptionIds: readonly string[]): Promise<(any | null)[]> {
    // Security: If no organization ID (unauthenticated request), return nulls
    // This prevents any data access for unauthenticated requests
    if (!organizationId) {
      return prescriptionIds.map(() => null);
    }

    // Execute single query with ANY clause + organization filter (SECURITY: multi-tenancy)
    const result = await query(
      'SELECT * FROM exercise_prescriptions WHERE id = ANY($1) AND organization_id = $2',
      [prescriptionIds, organizationId]
    );

    // Create a Map for O(1) lookups
    const prescriptionMap = new Map(
      result.rows.map(row => [row.id, mapExercisePrescription(row)])
    );

    // Return prescriptions in the SAME ORDER as requested (DataLoader requirement)
    // If a prescription is not found OR belongs to different org, return null
    return prescriptionIds.map(id => prescriptionMap.get(id) || null);
  };
}

/**
 * Create ExercisePrescription DataLoader instance with organization context
 *
 * @param organizationId - Organization ID to filter prescriptions by (null for unauthenticated requests)
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * This loader enforces organization_id filtering to prevent cross-tenant data access.
 * Even if a resolver bug passes a prescription ID from another organization,
 * this loader will NOT return it (defense-in-depth security).
 *
 * Unauthenticated requests (organizationId = null) always return null for all IDs.
 */
export function createExercisePrescriptionLoader(organizationId: string | null): DataLoader<string, any> {
  return new DataLoader<string, any>(createBatchExercisePrescriptions(organizationId), {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
