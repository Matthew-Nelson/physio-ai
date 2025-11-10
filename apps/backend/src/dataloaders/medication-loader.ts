/**
 * Medication DataLoader
 *
 * Batches and caches medication lookups to prevent N+1 query problems.
 *
 * Example use case:
 * - Query: Get 50 medications with their associated patients
 * - Without DataLoader: 50 queries for medications
 * - With DataLoader: 1 batched query for medications = 1 query
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
function mapMedication(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    patientId: row.patient_id,
    status: row.status,
    rxnormCode: row.rxnorm_code,
    rxnormDisplay: row.rxnorm_display,
    textDescription: row.text_description,
    dosageText: row.dosage_text,
    doseValue: row.dose_value,
    doseUnit: row.dose_unit,
    frequencyValue: row.frequency_value,
    frequencyPeriod: row.frequency_period,
    frequencyPeriodUnit: row.frequency_period_unit,
    route: row.route,
    effectiveStartDate: row.effective_start_date,
    effectiveEndDate: row.effective_end_date,
    recordedBy: row.recorded_by,
    recordedDate: row.recorded_date?.toISOString?.() || row.recorded_date,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}

/**
 * Create batch function with organization context closure
 * This ensures multi-tenancy isolation at the DataLoader level (defense-in-depth)
 */
function createBatchMedications(organizationId: string | null) {
  return async function batchMedications(medicationIds: readonly string[]): Promise<(any | null)[]> {
    // Security: If no organization ID (unauthenticated request), return nulls
    // This prevents any data access for unauthenticated requests
    if (!organizationId) {
      return medicationIds.map(() => null);
    }

    // Execute single query with ANY clause + organization filter (SECURITY: multi-tenancy)
    const result = await query(
      'SELECT * FROM medications WHERE id = ANY($1) AND organization_id = $2',
      [medicationIds, organizationId]
    );

    // Create a Map for O(1) lookups
    const medicationMap = new Map(
      result.rows.map(row => [row.id, mapMedication(row)])
    );

    // Return medications in the SAME ORDER as requested (DataLoader requirement)
    // If a medication is not found OR belongs to different org, return null
    return medicationIds.map(id => medicationMap.get(id) || null);
  };
}

/**
 * Create Medication DataLoader instance with organization context
 *
 * @param organizationId - Organization ID to filter medications by (null for unauthenticated requests)
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * This loader enforces organization_id filtering to prevent cross-tenant data access.
 * Even if a resolver bug passes a medication ID from another organization,
 * this loader will NOT return it (defense-in-depth security).
 *
 * Unauthenticated requests (organizationId = null) always return null for all IDs.
 */
export function createMedicationLoader(organizationId: string | null): DataLoader<string, any> {
  return new DataLoader<string, any>(createBatchMedications(organizationId), {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
