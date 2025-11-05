/**
 * Patient DataLoader
 *
 * Batches and caches patient lookups to prevent N+1 query problems.
 *
 * Example use case:
 * - Query: Get 50 cases with their associated patients
 * - Without DataLoader: 1 query for cases + 50 queries for patients = 51 queries
 * - With DataLoader: 1 query for cases + 1 batched query for patients = 2 queries
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
// This should match the mapPatient function from resolvers-mvp.ts
function mapPatient(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    userId: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth?.toISOString?.() || row.date_of_birth,
    gender: row.gender,
    email: row.email,
    phone: row.phone,
    medicalRecordNumber: row.medical_record_number,
    assignedClinicianId: row.assigned_clinician_id,
    medicalHistory: row.medical_history,
    isActive: row.is_active,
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
function createBatchPatients(organizationId: string | null) {
  return async function batchPatients(patientIds: readonly string[]): Promise<(any | null)[]> {
    // Security: If no organization ID (unauthenticated request), return nulls
    // This prevents any data access for unauthenticated requests
    if (!organizationId) {
      return patientIds.map(() => null);
    }

    // Execute single query with ANY clause + organization filter (SECURITY: multi-tenancy)
    const result = await query(
      'SELECT * FROM patients WHERE id = ANY($1) AND organization_id = $2',
      [patientIds, organizationId]
    );

    // Create a Map for O(1) lookups
    const patientMap = new Map(
      result.rows.map(row => [row.id, mapPatient(row)])
    );

    // Return patients in the SAME ORDER as requested (DataLoader requirement)
    // If a patient is not found OR belongs to different org, return null
    return patientIds.map(id => patientMap.get(id) || null);
  };
}

/**
 * Create Patient DataLoader instance with organization context
 *
 * @param organizationId - Organization ID to filter patients by (null for unauthenticated requests)
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * This loader enforces organization_id filtering to prevent cross-tenant data access.
 * Even if a resolver bug passes a patient ID from another organization,
 * this loader will NOT return it (defense-in-depth security).
 *
 * Unauthenticated requests (organizationId = null) always return null for all IDs.
 */
export function createPatientLoader(organizationId: string | null): DataLoader<string, any> {
  return new DataLoader<string, any>(createBatchPatients(organizationId), {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
