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
 * Resolve a single related entity using DataLoader
 *
 * Usage:
 * ```typescript
 * Patient: {
 *   assignedClinician: resolveOne(
 *     'assignedClinicianId',
 *     (context) => context.loaders.users
 *   )
 * }
 * ```
 *
 * @param foreignKeyField - Field name containing the foreign key ID
 * @param loaderGetter - Function to get the DataLoader from context
 * @returns Field resolver function
 */
export function resolveOne<TParent, TResult>(
  foreignKeyField: keyof TParent,
  loaderGetter: (context: LoaderContext) => { load: (id: string) => Promise<TResult | null> }
) {
  return async (
    parent: TParent,
    _args: any,
    context: LoaderContext
  ): Promise<TResult | null> => {
    const foreignKeyValue = parent[foreignKeyField];

    if (!foreignKeyValue) {
      return null;
    }

    const loader = loaderGetter(context);
    return loader.load(foreignKeyValue as unknown as string);
  };
}

/**
 * Resolve multiple related entities using DataLoader
 *
 * Usage:
 * ```typescript
 * Organization: {
 *   users: resolveMany(
 *     'id',
 *     (context, orgId) => userRepository.findByOrganization(orgId)
 *   )
 * }
 * ```
 *
 * Note: For many-to-many relationships, you may need a custom resolver.
 *
 * @param keyField - Field in parent to use as query parameter
 * @param fetcherFn - Function to fetch related entities
 * @returns Field resolver function
 */
export function resolveMany<TParent, TResult>(
  keyField: keyof TParent,
  fetcherFn: (context: LoaderContext, keyValue: string) => Promise<TResult[]>
) {
  return async (
    parent: TParent,
    _args: any,
    context: LoaderContext
  ): Promise<TResult[]> => {
    const keyValue = parent[keyField];

    if (!keyValue) {
      return [];
    }

    return fetcherFn(context, keyValue as unknown as string);
  };
}

/**
 * Common field resolvers for standard relationships
 */
export class FieldResolvers {
  /**
   * Resolve user (for createdBy, updatedBy, assignedClinician, etc.)
   */
  static user(foreignKeyField: string = 'userId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const userId = parent[foreignKeyField];
      if (!userId) return null;
      return context.loaders.users.load(userId);
    };
  }

  /**
   * Resolve organization
   */
  static organization(foreignKeyField: string = 'organizationId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const orgId = parent[foreignKeyField];
      if (!orgId) return null;
      return context.loaders.organizations.load(orgId);
    };
  }

  /**
   * Resolve patient
   */
  static patient(foreignKeyField: string = 'patientId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const patientId = parent[foreignKeyField];
      if (!patientId) return null;
      return context.loaders.patients.load(patientId);
    };
  }

  /**
   * Resolve case
   */
  static case(foreignKeyField: string = 'caseId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const caseId = parent[foreignKeyField];
      if (!caseId) return null;
      return context.loaders.cases.load(caseId);
    };
  }

  /**
   * Resolve exercise
   */
  static exercise(foreignKeyField: string = 'exerciseId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const exerciseId = parent[foreignKeyField];
      if (!exerciseId) return null;
      return context.loaders.exercises.load(exerciseId);
    };
  }

  /**
   * Resolve exercise prescription
   */
  static exercisePrescription(foreignKeyField: string = 'prescriptionId') {
    return async (parent: any, _args: any, context: LoaderContext) => {
      const prescriptionId = parent[foreignKeyField];
      if (!prescriptionId) return null;
      return context.loaders.exercisePrescriptions.load(prescriptionId);
    };
  }

  /**
   * Generic resolver for any loader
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
 * Usage:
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
 * Batch load helper for creating custom DataLoaders
 *
 * Usage:
 * ```typescript
 * const loader = new DataLoader((ids) =>
 *   batchLoad(ids, (ids) =>
 *     query('SELECT * FROM users WHERE id = ANY($1)', [ids])
 *   )
 * );
 * ```
 */
export async function batchLoad<T extends { id: string }>(
  ids: readonly string[],
  fetchFn: (ids: string[]) => Promise<{ rows: T[] }>
): Promise<(T | null)[]> {
  const result = await fetchFn([...ids]);

  // Create a map for O(1) lookups
  const entityMap = new Map<string, T>();
  result.rows.forEach((entity) => {
    entityMap.set(entity.id, entity);
  });

  // Return in same order as requested IDs
  return ids.map((id) => entityMap.get(id) || null);
}
