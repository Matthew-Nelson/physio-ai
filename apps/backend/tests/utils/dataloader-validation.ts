/**
 * DataLoader Validation and Monitoring Utilities
 *
 * Test utilities to validate that DataLoaders are being used correctly
 * and monitor their usage in tests.
 *
 * These utilities are for testing only - not used in production code.
 */

import { DataLoaders } from '../../src/dataloaders';

/**
 * Track DataLoader usage statistics per request
 */
export interface DataLoaderStats {
  users: { loads: number; batches: number };
  patients: { loads: number; batches: number };
  cases: { loads: number; batches: number };
  organizations: { loads: number; batches: number };
  exercisePrescriptions: { loads: number; batches: number };
  exercises: { loads: number; batches: number };
}

/**
 * Create a wrapper that tracks DataLoader usage
 */
export function createTrackedDataLoaders(loaders: DataLoaders): DataLoaders & { stats: DataLoaderStats } {
  const stats: DataLoaderStats = {
    users: { loads: 0, batches: 0 },
    patients: { loads: 0, batches: 0 },
    cases: { loads: 0, batches: 0 },
    organizations: { loads: 0, batches: 0 },
    exercisePrescriptions: { loads: 0, batches: 0 },
    exercises: { loads: 0, batches: 0 },
  };

  // Wrap each loader to track usage
  const trackedLoaders: DataLoaders = {
    users: createTrackedLoader(loaders.users, 'users', stats) as DataLoaders['users'],
    patients: createTrackedLoader(loaders.patients, 'patients', stats) as DataLoaders['patients'],
    cases: createTrackedLoader(loaders.cases, 'cases', stats) as DataLoaders['cases'],
    organizations: createTrackedLoader(loaders.organizations, 'organizations', stats) as DataLoaders['organizations'],
    exercisePrescriptions: createTrackedLoader(loaders.exercisePrescriptions, 'exercisePrescriptions', stats) as DataLoaders['exercisePrescriptions'],
    exercises: createTrackedLoader(loaders.exercises, 'exercises', stats) as DataLoaders['exercises'],
  };

  return {
    ...trackedLoaders,
    stats,
  };
}

/**
 * Create a tracked wrapper for a single DataLoader
 */
function createTrackedLoader<TKey, TValue>(
  loader: { load: (key: TKey) => Promise<TValue | null> },
  name: keyof DataLoaderStats,
  stats: DataLoaderStats
) {
  const originalLoad = loader.load.bind(loader);

  return {
    load: async (key: TKey): Promise<TValue | null> => {
      stats[name].loads++;
      return originalLoad(key);
    },
    // Track batch operations if the loader exposes them
    loadMany: async (keys: readonly TKey[]): Promise<(TValue | null)[]> => {
      stats[name].loads += keys.length;
      stats[name].batches++;
      if ('loadMany' in loader && typeof (loader as any).loadMany === 'function') {
        return (loader as any).loadMany(keys);
      }
      // Fallback: load individually (DataLoader will still batch internally)
      return Promise.all(keys.map((key) => originalLoad(key)));
    },
  };
}

/**
 * Validate that DataLoaders are present in context
 */
export function validateDataLoaders(context: any): void {
  if (!context) {
    throw new Error('Context is required');
  }

  if (!context.loaders) {
    throw new Error('DataLoaders not found in context. Ensure createGraphQLContext is called on every request.');
  }

  const requiredLoaders: (keyof DataLoaders)[] = [
    'users',
    'patients',
    'cases',
    'organizations',
    'exercisePrescriptions',
    'exercises',
  ];

  for (const loaderName of requiredLoaders) {
    if (!context.loaders[loaderName]) {
      throw new Error(`DataLoader '${loaderName}' is missing from context`);
    }

    if (typeof context.loaders[loaderName].load !== 'function') {
      throw new Error(`DataLoader '${loaderName}' is missing the 'load' method`);
    }
  }
}

/**
 * Log DataLoader statistics (useful for monitoring in tests)
 */
export function logDataLoaderStats(stats: DataLoaderStats, requestId?: string): void {
  const prefix = requestId ? `[${requestId}]` : '';
  console.log(`${prefix} DataLoader Stats:`, {
    users: `${stats.users.loads} loads, ${stats.users.batches} batches`,
    patients: `${stats.patients.loads} loads, ${stats.patients.batches} batches`,
    cases: `${stats.cases.loads} loads, ${stats.cases.batches} batches`,
    organizations: `${stats.organizations.loads} loads, ${stats.organizations.batches} batches`,
    exercisePrescriptions: `${stats.exercisePrescriptions.loads} loads, ${stats.exercisePrescriptions.batches} batches`,
    exercises: `${stats.exercises.loads} loads, ${stats.exercises.batches} batches`,
  });
}

/**
 * Check if DataLoaders are being used efficiently
 * (warns if too many individual loads without batching)
 */
export function checkDataLoaderEfficiency(stats: DataLoaderStats): string[] {
  const warnings: string[] = [];
  const threshold = 5; // Warn if more than 5 loads without batching

  Object.entries(stats).forEach(([name, stat]) => {
    if (stat.loads > threshold && stat.batches === 0) {
      warnings.push(
        `DataLoader '${name}' has ${stat.loads} loads but no batches. Consider using loadMany() for multiple IDs.`
      );
    }
  });

  return warnings;
}

