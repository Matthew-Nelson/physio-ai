/**
 * Field Resolver Helpers
 *
 * Common patterns for GraphQL field resolvers using DataLoaders.
 * Prevents N+1 query problems and provides consistent patterns.
 *
 * All resolvers should use DataLoaders for foreign key relationships.
 */

import { DataLoaders } from '../../dataloaders';

/**
 * Context with DataLoaders
 */
export interface LoaderContext {
  loaders: DataLoaders;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Common field resolvers for standard relationships.
 *
 * Usage: Import and use static methods in domain resolvers for
 * DataLoader-backed relationship resolution.
 */
export class FieldResolvers {
  /**
   * Resolve user relationship (for createdBy, updatedBy, assignedClinician, etc.)
   *
   * @param foreignKeyField - Field containing user ID (default: 'userId')
   *
   * **Used by:**
   * - patients.resolvers.ts (assignedClinician, user)
   * - medications.resolvers.ts (recordedByUser)
   * - appointments.resolvers.ts (clinician)
   * - exercise-prescriptions.resolvers.ts (clinician)
   * - allergy-intolerances.resolvers.ts (recordedByUser)
   */
  static user(foreignKeyField: string = 'userId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const userId = parent[foreignKeyField];
      if (!userId) return null;
      return context.loaders.users.load(userId);
    };
  }

  /**
   * Resolve organization relationship
   *
   * @param foreignKeyField - Field containing organization ID (default: 'organizationId')
   *
   * **Used by:**
   * - resolvers.ts (User.organization)
   * - patients.resolvers.ts
   * - medications.resolvers.ts
   * - appointments.resolvers.ts
   * - cases.resolvers.ts
   * - exercises.resolvers.ts
   * - allergy-intolerances.resolvers.ts
   */
  static organization(foreignKeyField: string = 'organizationId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const orgId = parent[foreignKeyField];
      if (!orgId) return null;
      return context.loaders.organizations.load(orgId);
    };
  }

  /**
   * Resolve patient relationship
   *
   * @param foreignKeyField - Field containing patient ID (default: 'patientId')
   *
   * **Used by:**
   * - medications.resolvers.ts
   * - appointments.resolvers.ts
   * - exercise-prescriptions.resolvers.ts
   * - cases.resolvers.ts
   * - allergy-intolerances.resolvers.ts
   */
  static patient(foreignKeyField: string = 'patientId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const patientId = parent[foreignKeyField];
      if (!patientId) return null;
      return context.loaders.patients.load(patientId);
    };
  }

  /**
   * Resolve case relationship
   *
   * @param foreignKeyField - Field containing case ID (default: 'caseId')
   *
   * **Used by:**
   * - exercise-prescriptions.resolvers.ts
   */
  static case(foreignKeyField: string = 'caseId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const caseId = parent[foreignKeyField];
      if (!caseId) return null;
      return context.loaders.cases.load(caseId);
    };
  }

  /**
   * Resolve encounter relationship
   *
   * @param foreignKeyField - Field containing encounter ID (default: 'encounterId')
   *
   * **Used by:**
   * - appointments.resolvers.ts
   * - exercise-prescriptions.resolvers.ts
   */
  static encounter(foreignKeyField: string = 'encounterId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const encounterId = parent[foreignKeyField];
      if (!encounterId) return null;
      return context.loaders.encounters.load(encounterId);
    };
  }

  /**
   * Resolve exercise relationship
   *
   * @param foreignKeyField - Field containing exercise ID (default: 'exerciseId')
   *
   * **Used by:**
   * - exercise-prescriptions.resolvers.ts (PrescribedExercise.exercise)
   */
  static exercise(foreignKeyField: string = 'exerciseId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const exerciseId = parent[foreignKeyField];
      if (!exerciseId) return null;
      return context.loaders.exercises.load(exerciseId);
    };
  }

  /**
   * Resolve exercise prescription relationship
   *
   * @param foreignKeyField - Field containing prescription ID (default: 'prescriptionId')
   *
   * **Used by:**
   * - exercise-prescriptions.resolvers.ts (PrescribedExercise.prescription)
   */
  static exercisePrescription(foreignKeyField: string = 'prescriptionId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const prescriptionId = parent[foreignKeyField];
      if (!prescriptionId) return null;
      return context.loaders.exercisePrescriptions.load(prescriptionId);
    };
  }

  /**
   * Generic resolver for any DataLoader
   *
   * Use when a specific helper doesn't exist or for less common relationships.
   *
   * @param foreignKeyField - Field containing the foreign key ID
   * @param loaderKey - Key in DataLoaders interface
   *
   * **Used by:**
   * - rom-sessions.resolvers.ts (patient, clinician, case)
   * - encounters.resolvers.ts (patient, location, case)
   */
  static generic<T>(
    foreignKeyField: string,
    loaderKey: keyof DataLoaders
  ) {
    return async (parent: any, _args: any, context: LoaderContext): Promise<T | null> => {
      const id = parent[foreignKeyField];
      if (!id) return null;

      const loader = context.loaders[loaderKey] as any;
      return loader.load(id);
    };
  }
}

/**
 * Create a field resolver that fetches related records
 * (for one-to-many relationships not using DataLoader)
 *
 * **Used by:**
 * - exercise-prescriptions.resolvers.ts (ExercisePrescription.prescribedExercises)
 *
 * @example
 * ```typescript
 * Patient: {
 *   cases: createRelatedResolver(
 *     'id',
 *     (patientId, context) => caseRepository.findByPatient(
 *       patientId,
 *       context.user.organization_id
 *     )
 *   )
 * }
 * ```
 */
export function createRelatedResolver<TResult>(
  parentKeyField: string,
  fetcherFn: (keyValue: string, context: any) => Promise<TResult[]>
) {
  return async (parent: any, _args: any, context: any): Promise<TResult[]> => {
    const keyValue = parent[parentKeyField];

    if (!keyValue) {
      return [];
    }

    return fetcherFn(keyValue, context);
  };
}

/**
 * Batch load helper for creating DataLoader batch functions
 *
 * Handles the common pattern of:
 * 1. Fetching entities by a list of IDs
 * 2. Creating a Map for O(1) lookups
 * 3. Returning results in the same order as requested IDs (DataLoader requirement)
 *
 * **When to use:**
 * - Creating new DataLoaders that fetch by ID
 * - When you have a simple fetch function that returns `{ rows: T[] }`
 *
 * **When NOT to use:**
 * - When you need organization_id filtering (use createBatchWithOrgFilter instead)
 * - When you need custom mapping logic (write your own batch function)
 *
 * @param ids - Array of IDs to fetch (from DataLoader)
 * @param fetchFn - Function that fetches entities, returns `{ rows: T[] }`
 * @param idField - Field name containing the ID (default: 'id')
 * @returns Array of entities in same order as requested IDs (null for not found)
 *
 * @example
 * ```typescript
 * // In a DataLoader file:
 * import { batchLoad } from '../domains/shared/field-resolver-helpers';
 *
 * async function batchWidgets(ids: readonly string[]) {
 *   return batchLoad(ids, async (idArray) => {
 *     return query('SELECT * FROM widgets WHERE id = ANY($1)', [idArray]);
 *   });
 * }
 *
 * export function createWidgetLoader() {
 *   return new DataLoader(batchWidgets);
 * }
 * ```
 *
 * @example
 * ```typescript
 * // With custom ID field:
 * async function batchByExternalId(ids: readonly string[]) {
 *   return batchLoad(
 *     ids,
 *     (idArray) => query('SELECT * FROM items WHERE external_id = ANY($1)', [idArray]),
 *     'external_id'  // Use external_id instead of id
 *   );
 * }
 * ```
 */
export async function batchLoad<T extends Record<string, any>>(
  ids: readonly string[],
  fetchFn: (ids: string[]) => Promise<{ rows: T[] }>,
  idField: string = 'id'
): Promise<(T | null)[]> {
  const result = await fetchFn([...ids]);

  // Create a Map for O(1) lookups
  const entityMap = new Map<string, T>();
  result.rows.forEach((entity) => {
    const entityId = entity[idField];
    if (entityId) {
      entityMap.set(entityId, entity);
    }
  });

  // Return in same order as requested IDs (DataLoader requirement)
  return ids.map((id) => entityMap.get(id) || null);
}

/**
 * Batch load helper with organization filtering (multi-tenancy)
 *
 * Same as batchLoad but adds organization_id filtering for security.
 * Use this for any entity that has organization_id column.
 *
 * @param ids - Array of IDs to fetch
 * @param organizationId - Organization ID for filtering (null returns all nulls)
 * @param fetchFn - Function that fetches entities with org filter
 * @param idField - Field name containing the ID (default: 'id')
 * @returns Array of entities in same order as requested IDs
 *
 * @example
 * ```typescript
 * function createBatchPatients(organizationId: string | null) {
 *   return async (ids: readonly string[]) => {
 *     if (!organizationId) return ids.map(() => null);
 *
 *     return batchLoadWithOrg(ids, organizationId, async (idArray, orgId) => {
 *       return query(
 *         'SELECT * FROM patients WHERE id = ANY($1) AND organization_id = $2',
 *         [idArray, orgId]
 *       );
 *     });
 *   };
 * }
 * ```
 */
export async function batchLoadWithOrg<T extends Record<string, any>>(
  ids: readonly string[],
  organizationId: string,
  fetchFn: (ids: string[], orgId: string) => Promise<{ rows: T[] }>,
  idField: string = 'id'
): Promise<(T | null)[]> {
  const result = await fetchFn([...ids], organizationId);

  // Create a Map for O(1) lookups
  const entityMap = new Map<string, T>();
  result.rows.forEach((entity) => {
    const entityId = entity[idField];
    if (entityId) {
      entityMap.set(entityId, entity);
    }
  });

  // Return in same order as requested IDs (DataLoader requirement)
  return ids.map((id) => entityMap.get(id) || null);
}
