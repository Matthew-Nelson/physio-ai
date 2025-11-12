/**
 * Exercise Repository
 *
 * Data access layer for exercise library.
 * Handles CRUD operations for both shared and organization-specific exercises.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import { Exercise, DbExercise, CreateExerciseInput, UpdateExerciseInput, ExerciseCategory, DifficultyLevel } from './exercise.types';

export class ExerciseRepository extends BaseRepository<Exercise, DbExercise> {
  protected tableName = 'exercises';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbExercise): Exercise {
    // Map category string to enum
    let category: ExerciseCategory | undefined;
    if (row.category) {
      const upper = row.category.toUpperCase();
      category = ExerciseCategory[upper as keyof typeof ExerciseCategory] as ExerciseCategory;
    }

    // Map difficulty level string to enum
    let difficultyLevel: DifficultyLevel | undefined;
    if (row.difficulty_level) {
      const upper = row.difficulty_level.toUpperCase();
      difficultyLevel = DifficultyLevel[upper as keyof typeof DifficultyLevel] as DifficultyLevel;
    }

    return {
      id: row.id,
      organizationId: row.organization_id || undefined,
      name: row.name,
      description: row.description || undefined,
      category: category || ExerciseCategory.OTHER,
      bodyPart: row.body_part || undefined,
      muscleGroups: row.muscle_groups || undefined,
      difficultyLevel: difficultyLevel,
      instructions: row.instructions || undefined,
      precautions: row.precautions || undefined,
      contraindications: row.contraindications || undefined,
      videoUrl: row.video_url || undefined,
      imageUrl: row.image_url || undefined,
      demonstrationMediaId: row.demonstration_media_id || undefined,
      isShared: row.is_shared,
      isActive: row.is_active,
      createdBy: row.created_by || undefined,
      updatedBy: row.updated_by || undefined,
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
    } catch {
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
          organization_id, name, description, category, body_part, muscle_groups,
          difficulty_level, instructions, precautions, contraindications,
          video_url, image_url, demonstration_media_id,
          is_shared, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *`,
        [
          organizationId,
          input.name,
          input.description || null,
          input.category || null,
          input.bodyPart || null,
          input.muscleGroups || null,
          input.difficultyLevel || null,
          input.instructions || null,
          input.precautions || null,
          input.contraindications || null,
          input.videoUrl || null,
          input.imageUrl || null,
          input.demonstrationMediaId || null,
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
    organizationId: string,
    userId?: string
  ): Promise<Exercise> {
    try {
      const fieldMap: Record<string, string> = {
        name: 'name',
        description: 'description',
        category: 'category',
        bodyPart: 'body_part',
        muscleGroups: 'muscle_groups',
        difficultyLevel: 'difficulty_level',
        instructions: 'instructions',
        precautions: 'precautions',
        contraindications: 'contraindications',
        videoUrl: 'video_url',
        imageUrl: 'image_url',
        demonstrationMediaId: 'demonstration_media_id',
        isActive: 'is_active',
      };

      const updates: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      // Map input fields to database columns
      Object.entries(input).forEach(([key, value]) => {
        const dbField = fieldMap[key];
        if (dbField && value !== undefined) {
          updates.push(`${dbField} = $${paramIndex++}`);
          values.push(value);
        }
      });

      if (updates.length === 0) {
        throw new Error('No fields to update');
      }

      // Add audit fields
      updates.push('updated_at = CURRENT_TIMESTAMP');
      if (userId) {
        updates.push(`updated_by = $${paramIndex++}`);
        values.push(userId);
      }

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
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE category = $1 AND (organization_id = $2 OR is_shared = true)
       ORDER BY name`,
      [category, organizationId]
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

  /**
   * Count exercises for an organization
   */
  async countByOrganization(organizationId: string): Promise<number> {
    const result = await query(
      `SELECT COUNT(*) as count FROM ${this.tableName}
       WHERE organization_id = $1 OR is_shared = true`,
      [organizationId]
    );

    return parseInt(result.rows[0].count, 10);
  }
}

/**
 * Singleton instance
 */
export const exerciseRepository = new ExerciseRepository();
