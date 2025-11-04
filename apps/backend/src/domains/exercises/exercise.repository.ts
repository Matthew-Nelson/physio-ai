/**
 * Exercise Repository
 *
 * Data access layer for exercise library.
 * Handles CRUD operations for both shared and organization-specific exercises.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import { Exercise, DbExercise, CreateExerciseInput, UpdateExerciseInput, ExerciseCategory, DifficultyLevel, MovementType } from './exercise.types';

export class ExerciseRepository extends BaseRepository<Exercise, DbExercise> {
  protected tableName = 'exercises';

  /**
   * Map database row to domain entity
   * Normalizes enum values to uppercase to match GraphQL schema
   * Note: GraphQL enum expects uppercase names (STRENGTH), but TypeScript enum has lowercase values
   */
  protected mapToEntity(row: DbExercise): Exercise {
    // Normalize category to uppercase string for GraphQL enum serialization
    // GraphQL enum names are uppercase (STRENGTH), even though TypeScript enum values are lowercase
    let normalizedCategory: ExerciseCategory;
    if (typeof row.category === 'string') {
      const upper = row.category.toUpperCase();
      // Map uppercase string back to TypeScript enum value (which is lowercase)
      // This ensures type safety while allowing GraphQL to serialize correctly
      normalizedCategory = ExerciseCategory[upper as keyof typeof ExerciseCategory] || row.category as ExerciseCategory;
    } else {
      normalizedCategory = row.category;
    }

    // Normalize difficulty level similarly
    let normalizedDifficulty: DifficultyLevel;
    if (typeof row.difficulty_level === 'string') {
      const upper = row.difficulty_level.toUpperCase();
      normalizedDifficulty = (DifficultyLevel[upper as keyof typeof DifficultyLevel] || row.difficulty_level) as DifficultyLevel;
    } else {
      normalizedDifficulty = row.difficulty_level;
    }

    // Normalize movement type similarly (handles snake_case like "single_joint")
    let normalizedMovementType: MovementType | undefined;
    if (row.movement_type) {
      if (typeof row.movement_type === 'string') {
        // Convert snake_case to UPPER_SNAKE_CASE for GraphQL enum
        const upper = row.movement_type.toUpperCase();
        normalizedMovementType = (MovementType[upper as keyof typeof MovementType] || row.movement_type) as MovementType;
      } else {
        normalizedMovementType = row.movement_type;
      }
    }

    return {
      id: row.id,
      organizationId: row.organization_id || undefined,
      name: row.name,
      description: row.description || undefined,
      category: normalizedCategory,
      joint: row.joint || undefined,
      movement: row.movement || undefined,
      movementType: normalizedMovementType,
      bodyPart: row.body_part,
      difficultyLevel: normalizedDifficulty,
      equipmentNeeded: row.equipment_needed || undefined,
      instructions: row.instructions,
      precautions: row.precautions || undefined,
      contraindications: row.contraindications || undefined,
      durationMinutes: row.duration_minutes || undefined,
      isShared: row.is_shared,
      createdBy: row.created_by,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  /**
   * Override findById to search all exercises (not organization-specific)
   * This is needed because exercises can be shared
   */
  override async findById(id: string): Promise<Exercise | null> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName} WHERE id = $1`,
        [id]
      );

      return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Create a new exercise
   */
  async create(
    input: CreateExerciseInput,
    organizationId: string | null,
    userId: string
  ): Promise<Exercise> {
    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, name, description, category, joint, movement,
          movement_type, body_part, difficulty_level, equipment_needed,
          instructions, precautions, contraindications, duration_minutes,
          is_shared, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *`,
        [
          organizationId,
          input.name,
          input.description || null,
          // Normalize category, difficultyLevel, and movementType to uppercase before storing
          typeof input.category === 'string' ? input.category.toUpperCase() : input.category,
          input.joint || null,
          input.movement || null,
          input.movementType ? (typeof input.movementType === 'string' ? input.movementType.toUpperCase() : input.movementType) : null,
          input.bodyPart,
          typeof input.difficultyLevel === 'string' ? input.difficultyLevel.toUpperCase() : input.difficultyLevel,
          input.equipmentNeeded || null,
          input.instructions,
          input.precautions || null,
          input.contraindications || null,
          input.durationMinutes || null,
          input.isShared || false,
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create exercise: ${error}`);
    }
  }

  /**
   * Update an existing exercise
   */
  override async update(
    id: string,
    input: UpdateExerciseInput,
    organizationId: string
  ): Promise<Exercise> {
    try {
      const fieldMap: Record<string, string> = {
        name: 'name',
        description: 'description',
        category: 'category',
        joint: 'joint',
        movement: 'movement',
        movementType: 'movement_type',
        bodyPart: 'body_part',
        difficultyLevel: 'difficulty_level',
        equipmentNeeded: 'equipment_needed',
        instructions: 'instructions',
        precautions: 'precautions',
        contraindications: 'contraindications',
        durationMinutes: 'duration_minutes',
      };

      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      // Map input fields to database columns
      Object.entries(input).forEach(([key, value]) => {
        const dbField = fieldMap[key];
        if (dbField && value !== undefined) {
          updates.push(`${dbField} = $${paramIndex++}`);
          // Normalize category, difficultyLevel, and movementType to uppercase before storing
          if (key === 'category' && typeof value === 'string') {
            values.push(value.toUpperCase());
          } else if (key === 'difficultyLevel' && typeof value === 'string') {
            values.push(value.toUpperCase());
          } else if (key === 'movementType' && typeof value === 'string') {
            values.push(value.toUpperCase());
          } else {
            values.push(value);
          }
        }
      });

      if (updates.length === 0) {
        throw new Error('No fields to update');
      }

      // Add audit fields (exercises table doesn't have updated_by, only updated_at)
      updates.push('updated_at = CURRENT_TIMESTAMP');

      // Add WHERE clause parameters (must be organization-specific, not shared)
      values.push(id, organizationId);

      const sql = `
        UPDATE ${this.tableName}
        SET ${updates.join(', ')}
        WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
        RETURNING *
      `;

      const result = await query(sql, values);

      if (result.rows.length === 0) {
        throw new Error('Exercise not found or access denied');
      }

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to update exercise: ${error}`);
    }
  }

  /**
   * Find exercises available to an organization (shared + organization-specific)
   */
  async findAvailableForOrganization(organizationId: string): Promise<Exercise[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1 OR is_shared = true
       ORDER BY name`,
      [organizationId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find shared exercises only
   */
  async findShared(): Promise<Exercise[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE is_shared = true
       ORDER BY name`
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find organization-specific exercises
   */
  override async findByOrganization(organizationId: string): Promise<Exercise[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       ORDER BY name`,
      [organizationId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find exercises by category
   */
  async findByCategory(
    category: ExerciseCategory,
    organizationId: string
  ): Promise<Exercise[]> {
    // Normalize category to uppercase to match database storage
    const normalizedCategory = typeof category === 'string'
      ? category.toUpperCase()
      : category;

    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE category = $1 AND (organization_id = $2 OR is_shared = true)
       ORDER BY name`,
      [normalizedCategory, organizationId]  // ← Use normalized value
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find exercises by body part
   */
  async findByBodyPart(
    bodyPart: string,
    organizationId: string
  ): Promise<Exercise[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE body_part = $1 AND (organization_id = $2 OR is_shared = true)
       ORDER BY name`,
      [bodyPart, organizationId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Search exercises by name
   */
  async searchByName(
    searchTerm: string,
    organizationId: string
  ): Promise<Exercise[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE LOWER(name) LIKE LOWER($1)
       AND (organization_id = $2 OR is_shared = true)
       ORDER BY name
       LIMIT 50`,
      [`%${searchTerm}%`, organizationId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find exercise by ID (accessible to organization)
   */
  async findByIdForOrganization(
    id: string,
    organizationId: string
  ): Promise<Exercise | null> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE id = $1 AND (organization_id = $2 OR is_shared = true)`,
      [id, organizationId]
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }

  /**
   * Delete an exercise (only organization-specific exercises can be deleted)
   */
  async delete(id: string, organizationId: string): Promise<void> {
    try {
      const result = await query(
        `DELETE FROM ${this.tableName}
         WHERE id = $1 AND organization_id = $2`,
        [id, organizationId]
      );

      if (result.rowCount === 0) {
        throw new Error('Exercise not found or access denied');
      }
    } catch (error) {
      throw new Error(`Failed to delete exercise: ${error}`);
    }
  }
}

/**
 * Singleton instance
 */
export const exerciseRepository = new ExerciseRepository();
