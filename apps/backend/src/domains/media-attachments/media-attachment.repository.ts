/**
 * MediaAttachment Repository
 *
 * Data access layer for encrypted media storage.
 * Handles CRUD operations with multi-tenancy, ROM keyframe batching, and size limits.
 */

import { query } from '../../database/db';
import { BaseRepository } from '../shared/base-repository';
import {
  MediaAttachment,
  DbMediaAttachment,
  CreateMediaAttachmentInput,
  CreateROMKeyframeInput,
  CreateROMKeyframesBatchInput,
} from './media-attachment.types';

// Maximum size limit: 10MB
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export class MediaAttachmentRepository extends BaseRepository<MediaAttachment, DbMediaAttachment> {
  protected tableName = 'media_attachments';

  /**
   * Map database row to domain entity
   */
  protected mapToEntity(row: DbMediaAttachment): MediaAttachment {
    return {
      id: row.id,
      organizationId: row.organization_id,
      patientId: row.patient_id,
      encounterId: row.encounter_id || undefined,
      observationId: row.observation_id || undefined,

      // Media type
      mediaType: row.media_type,
      contentType: row.content_type,

      // Encrypted content
      encryptedData: row.encrypted_data,
      encryptionAlgorithm: row.encryption_algorithm,
      encryptionKeyId: row.encryption_key_id || undefined,

      // Original metadata
      originalFilename: row.original_filename || undefined,
      originalSizeBytes: row.original_size_bytes != null ? Number(row.original_size_bytes) : undefined,

      // Frame/sequence info
      frameNumber: row.frame_number != null ? row.frame_number : undefined,
      timestampMs: row.timestamp_ms != null ? Number(row.timestamp_ms) : undefined,

      // Media metadata
      width: row.width != null ? row.width : undefined,
      height: row.height != null ? row.height : undefined,
      durationMs: row.duration_ms != null ? Number(row.duration_ms) : undefined,

      // Storage location
      storageLocation: row.storage_location || undefined,
      storageBucket: row.storage_bucket || undefined,

      // HIPAA sensitivity
      phiSensitivity: row.phi_sensitivity,
      accessRestrictions: row.access_restrictions || undefined,

      // Audit (media_attachments table only has created_at, no updated_at)
      createdAt: row.created_at.toISOString(),
      updatedAt: row.created_at.toISOString(), // Use created_at since table has no updated_at column
      createdBy: row.created_by || undefined,
    };
  }

  /**
   * Create a new media attachment
   */
  async create(
    input: CreateMediaAttachmentInput,
    organizationId: string,
    userId: string
  ): Promise<MediaAttachment> {
    // Size limit check
    if (input.originalSizeBytes && input.originalSizeBytes > MAX_SIZE_BYTES) {
      throw new Error(
        `File exceeds maximum size of ${MAX_SIZE_BYTES / (1024 * 1024)}MB`
      );
    }

    try {
      const result = await query(
        `INSERT INTO ${this.tableName} (
          organization_id,
          patient_id, encounter_id, observation_id,
          media_type, content_type,
          encrypted_data, encryption_algorithm, encryption_key_id,
          original_filename, original_size_bytes,
          frame_number, timestamp_ms,
          width, height, duration_ms,
          phi_sensitivity, access_restrictions,
          created_by
        ) VALUES (
          $1,
          $2, $3, $4,
          $5, $6,
          $7, $8, $9,
          $10, $11,
          $12, $13,
          $14, $15, $16,
          $17, $18,
          $19
        )
        RETURNING *`,
        [
          organizationId, // $1
          input.patientId, input.encounterId || null, input.observationId || null, // $2-$4
          input.mediaType, input.contentType, // $5-$6
          input.encryptedData, input.encryptionAlgorithm || 'AES-256-GCM', input.encryptionKeyId || null, // $7-$9
          input.originalFilename || null, input.originalSizeBytes || null, // $10-$11
          input.frameNumber ?? null, input.timestampMs != null ? Number(input.timestampMs) : null, // $12-$13
          input.width || null, input.height || null, input.durationMs || null, // $14-$16
          input.phiSensitivity || 'standard', input.accessRestrictions || null, // $17-$18
          userId, // $19 (created_by)
        ]
      );

      return this.mapToEntity(result.rows[0]);
    } catch (error) {
      throw new Error(`Failed to create media attachment: ${error}`);
    }
  }

  /**
   * Find attachments by observation
   */
  async findByObservation(
    observationId: string,
    organizationId: string
  ): Promise<MediaAttachment[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND observation_id = $2
       ORDER BY frame_number ASC NULLS LAST, created_at ASC`,
      [organizationId, observationId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find attachments by patient
   */
  async findByPatient(
    patientId: string,
    organizationId: string
  ): Promise<MediaAttachment[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       ORDER BY created_at DESC`,
      [organizationId, patientId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find attachments by encounter
   */
  async findByEncounter(
    encounterId: string,
    organizationId: string
  ): Promise<MediaAttachment[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND encounter_id = $2
       ORDER BY created_at DESC`,
      [organizationId, encounterId]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Find attachments by media type
   */
  async findByMediaType(
    patientId: string,
    mediaType: string,
    organizationId: string
  ): Promise<MediaAttachment[]> {
    const result = await query(
      `SELECT * FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2
       AND media_type = $3
       ORDER BY created_at DESC`,
      [organizationId, patientId, mediaType]
    );

    return result.rows.map(row => this.mapToEntity(row));
  }

  /**
   * Create a ROM keyframe attachment (convenience method)
   */
  async createROMKeyframe(
    input: CreateROMKeyframeInput,
    organizationId: string,
    userId: string
  ): Promise<MediaAttachment> {
    return this.create(
      {
        patientId: input.patientId,
        encounterId: input.encounterId,
        observationId: input.observationId,
        mediaType: 'rom-keyframe',
        contentType: 'application/json',
        encryptedData: input.encryptedData,
        encryptionAlgorithm: input.encryptionAlgorithm,
        frameNumber: input.frameNumber,
        timestampMs: input.timestampMs,
        originalSizeBytes: input.originalSizeBytes,
      },
      organizationId,
      userId
    );
  }

  /**
   * Create batch of ROM keyframe attachments
   * Uses a transaction to ensure all-or-nothing creation
   */
  async createROMKeyframesBatch(
    input: CreateROMKeyframesBatchInput,
    organizationId: string,
    userId: string
  ): Promise<MediaAttachment[]> {
    const attachments: MediaAttachment[] = [];

    try {
      await query('BEGIN');

      for (const keyframe of input.keyframes) {
        const attachment = await this.createROMKeyframe(
          {
            patientId: input.patientId,
            encounterId: input.encounterId,
            observationId: input.observationId,
            encryptedData: keyframe.encryptedData,
            encryptionAlgorithm: keyframe.encryptionAlgorithm,
            frameNumber: keyframe.frameNumber,
            timestampMs: keyframe.timestampMs,
            originalSizeBytes: keyframe.originalSizeBytes,
          },
          organizationId,
          userId
        );
        attachments.push(attachment);
      }

      await query('COMMIT');
      return attachments;
    } catch (error) {
      await query('ROLLBACK');
      throw new Error(`Failed to create ROM keyframes batch: ${error}`);
    }
  }

  /**
   * Delete attachments for an observation
   * Used when an observation is deleted or re-captured
   */
  async deleteByObservation(
    observationId: string,
    organizationId: string
  ): Promise<number> {
    const result = await query(
      `DELETE FROM ${this.tableName}
       WHERE organization_id = $1
       AND observation_id = $2`,
      [organizationId, observationId]
    );

    return result.rowCount || 0;
  }

  /**
   * Get total size of attachments for a patient
   * Useful for storage quota tracking
   */
  async getTotalSizeByPatient(
    patientId: string,
    organizationId: string
  ): Promise<number> {
    const result = await query(
      `SELECT COALESCE(SUM(original_size_bytes), 0) as total_size
       FROM ${this.tableName}
       WHERE organization_id = $1
       AND patient_id = $2`,
      [organizationId, patientId]
    );

    return parseInt(result.rows[0].total_size, 10);
  }
}

/**
 * Singleton instance
 */
export const mediaAttachmentRepository = new MediaAttachmentRepository();
