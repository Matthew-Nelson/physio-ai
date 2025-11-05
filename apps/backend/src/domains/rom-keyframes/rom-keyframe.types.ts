/**
 * ROM Keyframe Domain Types
 *
 * Type definitions for encrypted ROM pose keyframe data.
 * CRITICAL: Backend stores encrypted data only. Never decrypts.
 */

/**
 * ROM Keyframe entity (domain model)
 */
export interface ROMKeyframe {
  id: string;
  organizationId: string;
  romSessionId: string;

  // Encrypted payload (client-side AES-256-GCM)
  // Backend NEVER decrypts this data
  encryptedPayload: Record<string, unknown>;

  // Metadata (unencrypted for querying)
  frameCount: number;
  durationMs: number;
  movementType: string;

  // Summary statistics (unencrypted for display)
  peakAngle?: number;
  avgConfidence?: number;
  qualityScore?: string;

  // Encryption metadata
  encryptionVersion: string;
  encryptionKeyId?: string;
  iv?: string;

  // Audit
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

/**
 * Database ROM Keyframe row (snake_case)
 */
export interface DbROMKeyframe {
  id: string;
  organization_id: string;
  rom_session_id: string;

  // Encrypted payload
  encrypted_payload: Record<string, unknown>;

  // Metadata
  frame_count: number;
  duration_ms: number;
  movement_type: string;

  // Summary statistics
  peak_angle?: number;
  avg_confidence?: number;
  quality_score?: string;

  // Encryption metadata
  encryption_version: string;
  encryption_key_id?: string;
  iv?: string;

  // Audit
  created_at: Date;
  created_by: string;
  updated_at?: Date;
  updated_by?: string;
}

/**
 * Input for creating ROM keyframes
 * IMPORTANT: encryptedPayload must be encrypted client-side
 */
export interface CreateROMKeyframeInput {
  romSessionId: string;
  encryptedPayload: Record<string, unknown>;
  frameCount: number;
  durationMs: number;
  movementType: string;
  peakAngle?: number;
  avgConfidence?: number;
  qualityScore?: string;
  encryptionVersion?: string;
  encryptionKeyId?: string;
  iv?: string;
}
