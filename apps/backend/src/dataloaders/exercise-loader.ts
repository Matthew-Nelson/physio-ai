/**
 * Exercise DataLoader
 *
 * Batches and caches exercise lookups to prevent N+1 query problems.
 *
 * Example use case:
 * - Query: Get 50 prescribed exercises with their exercise details
 * - Without DataLoader: 1 query for prescribed exercises + 50 queries for exercises = 51 queries
 * - With DataLoader: 1 query for prescribed exercises + 1 batched query for exercises = 2 queries
 */

import DataLoader from 'dataloader';
import { query } from '../database/db';

// Mapping function (snake_case DB → camelCase GraphQL)
// This should match the mapExercise function from resolvers-mvp.ts
function mapExercise(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    description: row.description,
    instructions: row.instructions,
    videoUrl: row.video_url,
    thumbnailUrl: row.thumbnail_url,
    bodyPart: row.body_part,
    category: row.category,
    joint: row.joint,
    movementType: row.movement_type,
    difficultyLevel: row.difficulty_level,
    equipment: row.equipment,
    tags: row.tags,
    isPublic: row.is_public,
    isShared: row.is_shared,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
  };
}

/**
 * Create batch function
 * Note: Exercises can be public or organization-specific, so we don't filter by organization
 * Authorization is handled at the resolver layer
 */
async function batchExercises(exerciseIds: readonly string[]): Promise<(any | null)[]> {
  // Execute single query with ANY clause to fetch all requested exercises
  const result = await query(
    'SELECT * FROM exercises WHERE id = ANY($1)',
    [exerciseIds]
  );

  // Create a Map for O(1) lookups
  const exerciseMap = new Map(
    result.rows.map(row => [row.id, mapExercise(row)])
  );

  // Return exercises in the SAME ORDER as requested (DataLoader requirement)
  // If an exercise is not found, return null
  return exerciseIds.map(id => exerciseMap.get(id) || null);
}

/**
 * Create Exercise DataLoader instance
 *
 * Options:
 * - cache: true - Caches results for the duration of a single request
 * - batchScheduleFn: Uses process.nextTick for faster batching (lower latency)
 *
 * Security Note:
 * Exercises can be public or organization-specific. Authorization checks are handled
 * at the resolver layer. This loader fetches any requested exercise.
 */
export function createExerciseLoader(): DataLoader<string, any> {
  return new DataLoader<string, any>(batchExercises, {
    cache: true,
    batchScheduleFn: callback => process.nextTick(callback), // Faster batching
  });
}
