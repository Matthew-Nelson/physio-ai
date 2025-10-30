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
 * Batch function: Loads multiple patients by ID in a single query
 */
async function batchPatients(patientIds: readonly string[]): Promise<(any | null)[]> {
  // Execute single query with ANY clause to fetch all requested patients
  const result = await query(
    'SELECT * FROM patients WHERE id = ANY($1)',
    [patientIds]
  );

  // Create a Map for O(1) lookups
  const patientMap = new Map(
    result.rows.map(row => [row.id, mapPatient(row)])
  );

  // Return patients in the SAME ORDER as requested (DataLoader requirement)
  // If a patient is not found, return null for that position
  return patientIds.map(id => patientMap.get(id) || null);
}

/**
 * Create Patient DataLoader instance
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Delays batching by 10ms to collect more requests
 */
export function createPatientLoader(): DataLoader<string, any> {
  return new DataLoader<string, any>(batchPatients, {
    cache: true,
    batchScheduleFn: callback => setTimeout(callback, 10),
  });
}
