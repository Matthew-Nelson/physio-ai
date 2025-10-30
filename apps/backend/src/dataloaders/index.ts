/**
 * DataLoader Registry
 *
 * Creates fresh DataLoader instances for each GraphQL request.
 *
 * IMPORTANT: DataLoaders MUST be created fresh per-request to prevent
 * data leaking between different users/requests (security requirement).
 *
 * Usage in Apollo Server:
 * ```
 * const server = new ApolloServer({
 *   typeDefs,
 *   resolvers,
 *   context: async ({ req }) => {
 *     const user = await authenticateUser(req);
 *     return {
 *       user,
 *       loaders: createDataLoaders(), // Fresh loaders per request
 *     };
 *   },
 * });
 * ```
 *
 * Usage in resolvers:
 * ```
 * Patient: {
 *   assignedClinician: async (patient, _, context) => {
 *     if (!patient.assignedClinicianId) return null;
 *     return context.loaders.users.load(patient.assignedClinicianId);
 *   }
 * }
 * ```
 */

import DataLoader from 'dataloader';
import { createUserLoader } from './user-loader';
import { createPatientLoader } from './patient-loader';
import { createOrganizationLoader } from './organization-loader';

/**
 * DataLoaders interface
 * Defines all available loaders for TypeScript type safety
 */
export interface DataLoaders {
  users: DataLoader<string, any>;
  patients: DataLoader<string, any>;
  organizations: DataLoader<string, any>;
}

/**
 * Create fresh DataLoader instances for a single request
 *
 * Each request gets its own set of loaders with their own caches.
 * This ensures:
 * 1. Data is batched within a single request
 * 2. Data is cached for the duration of a request (avoids duplicate lookups)
 * 3. Data does NOT leak between requests (security/correctness)
 */
export function createDataLoaders(): DataLoaders {
  return {
    users: createUserLoader(),
    patients: createPatientLoader(),
    organizations: createOrganizationLoader(),
  };
}
