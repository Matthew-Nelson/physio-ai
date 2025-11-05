/**
 * ROM Keyframe Repository
 *
 * Data access layer for encrypted ROM keyframe data.
 * CRITICAL: Backend stores encrypted data only. NEVER decrypts.
 *
 * Security Model:
 * - Client encrypts pose data with AES-256-GCM before transmission
 * - Backend stores encrypted payload without knowledge of encryption key
 * - Client decrypts when retrieving data
 * - This ensures backend never has access to raw pose data
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  ROMKeyframe,
  DbROMKeyframe,
  CreateROMKeyframeInput,
} from './rom-keyframe.types';

export class ROMKeyframeRepository extends BaseRepository<ROMKeyframe, DbROMKeyframe> {
  protected tableName = 'rom_keyframes';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbROMKeyframe): ROMKeyframe {
    return {
      id: row.id,
      organizationId: row.organization_id,
      romSessionId: row.rom_session_id,
      encryptedPayload: row.encrypted_payload,
      frameCount: row.frame_count,
      durationMs: row.duration_ms,
      movementType: row.movement_type,
      // Convert DECIMAL fields to numbers (PostgreSQL returns them as strings)
      peakAngle: row.peak_angle ? parseFloat(row.peak_angle as unknown as string) : undefined,
      avgConfidence: row.avg_confidence ? parseFloat(row.avg_confidence as unknown as string) : undefined,
      qualityScore: row.quality_score || undefined,
      encryptionVersion: row.encryption_version,
      encryptionKeyId: row.encryption_key_id || undefined,
      iv: row.iv || undefined,
      createdAt: row.created_at.toISOString(),
      createdBy: row.created_by,
      updatedAt: row.updated_at?.toISOString(),
      updatedBy: row.updated_by || undefined,
    };
  }

  /**
   * Create new ROM keyframe record
   * IMPORTANT: Input must already be encrypted client-side
   */
  async create(
    input: CreateROMKeyframeInput,
    organizationId: string,
    userId: string
  ): Promise<ROMKeyframe> {
    try {
      // Validate ROM session exists and belongs to this organization
      const sessionCheck = await query(
        `SELECT id, organization_id FROM rom_sessions
         WHERE id = $1 AND organization_id = $2`,
        [input.romSessionId, organizationId]
      );

      if (sessionCheck.rows.length === 0) {
        throw new Error('ROM session not found or access denied');
      }

      // Insert encrypted keyframe data
      // CRITICAL: Backend stores encrypted payload as-is, never decrypts
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id, rom_session_id, encrypted_payload,
          frame_count, duration_ms, movement_type,
          peak_angle, avg_confidence, quality_score,
          encryption_version, encryption_key_id, iv,
          created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *`,
        [
          organizationId,
          input.romSessionId,
          JSON.stringify(input.encryptedPayload),
          input.frameCount,
          input.durationMs,
          input.movementType,
          input.peakAngle || null,
          input.avgConfidence || null,
          input.qualityScore || null,
          input.encryptionVersion || 'AES-256-GCM-v1',
          input.encryptionKeyId || null,
          input.iv || null,
          userId,
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create ROM keyframe: ${error}`);
    }
  }

  /**
   * Find keyframes by ROM session
   * Returns most recent keyframe by default
   */
  async findByROMSession(
    romSessionId: string,
    organizationId: string,
    limit: number = 1
  ): Promise<ROMKeyframe[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE rom_session_id = $1 AND organization_id = $2
         ORDER BY created_at DESC
         LIMIT $3`,
        [romSessionId, organizationId, limit]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find ROM keyframes by session: ${error}`);
    }
  }

  /**
   * Find latest keyframe for a ROM session
   */
  async findLatestByROMSession(
    romSessionId: string,
    organizationId: string
  ): Promise<ROMKeyframe | null> {
    const keyframes = await this.findByROMSession(romSessionId, organizationId, 1);
    return keyframes[0] || null;
  }

  /**
   * Find keyframes by movement type (for analysis/comparison)
   */
  async findByMovementType(
    movementType: string,
    organizationId: string,
    limit: number = 10
  ): Promise<ROMKeyframe[]> {
    try {
      const result = await query(
        `SELECT * FROM ${this.tableName}
         WHERE movement_type = $1 AND organization_id = $2
         ORDER BY created_at DESC
         LIMIT $3`,
        [movementType, organizationId, limit]
      );

      return result.rows.map((row) => this.mapToEntity(row));
    } catch (error) {
      throw new Error(`Failed to find ROM keyframes by movement type: ${error}`);
    }
  }

  /**
   * Count keyframes for a ROM session
   */
  async countByROMSession(
    romSessionId: string,
    organizationId: string
  ): Promise<number> {
    try {
      const result = await query(
        `SELECT COUNT(*) FROM ${this.tableName}
         WHERE rom_session_id = $1 AND organization_id = $2`,
        [romSessionId, organizationId]
      );

      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      throw new Error(`Failed to count ROM keyframes: ${error}`);
    }
  }
}

export const romKeyframeRepository = new ROMKeyframeRepository();
