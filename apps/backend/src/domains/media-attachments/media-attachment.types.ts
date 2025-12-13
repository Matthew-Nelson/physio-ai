/**
 * MediaAttachment Domain Types
 *
 * Type definitions for encrypted media storage following FHIR Media resource.
 * Used for ROM keyframes, images, videos, and other clinical media.
 */

/**
 * Media type classification
 */
export type MediaType =
  | 'rom-keyframe'
  | 'image'
  | 'video'
  | 'pdf'
  | 'dicom'
  | 'audio';

/**
 * PHI sensitivity level
 */
export type PHISensitivity =
  | 'standard'
  | 'sensitive'
  | 'highly-sensitive';

/**
 * MediaAttachment entity (domain model)
 */
export interface MediaAttachment {
  id: string;
  organizationId: string;
  patientId: string;
  encounterId?: string;
  observationId?: string;

  // Media type
  mediaType: MediaType;
  contentType: string; // MIME type

  // Encrypted content
  encryptedData: string; // Base64 encoded encrypted data
  encryptionAlgorithm: string;
  encryptionKeyId?: string;

  // Original metadata
  originalFilename?: string;
  originalSizeBytes?: number;

  // Frame/sequence info (for ROM keyframes)
  frameNumber?: number;
  timestampMs?: number;

  // Media metadata (for images/videos)
  width?: number;
  height?: number;
  durationMs?: number;

  // Storage location (if stored separately)
  storageLocation?: string;
  storageBucket?: string;

  // HIPAA sensitivity
  phiSensitivity: PHISensitivity;
  accessRestrictions?: string[];

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

/**
 * Database media_attachment row (snake_case)
 */
export interface DbMediaAttachment {
  id: string;
  organization_id: string;
  patient_id: string;
  encounter_id?: string;
  observation_id?: string;

  // Media type
  media_type: MediaType;
  content_type: string;

  // Encrypted content
  encrypted_data: string;
  encryption_algorithm: string;
  encryption_key_id?: string;

  // Original metadata
  original_filename?: string;
  original_size_bytes?: number;

  // Frame/sequence info
  frame_number?: number;
  timestamp_ms?: number;

  // Media metadata
  width?: number;
  height?: number;
  duration_ms?: number;

  // Storage location
  storage_location?: string;
  storage_bucket?: string;

  // HIPAA sensitivity
  phi_sensitivity: PHISensitivity;
  access_restrictions?: string[];

  // Audit (media_attachments table only has created_at, no updated_at)
  created_at: Date;
  created_by?: string;
}

/**
 * Input for creating a media attachment
 */
export interface CreateMediaAttachmentInput {
  patientId: string;
  encounterId?: string;
  observationId?: string;

  // Media type (required)
  mediaType: MediaType;
  contentType: string;

  // Encrypted content (required)
  encryptedData: string;
  encryptionAlgorithm?: string; // Defaults to 'AES-256-GCM'
  encryptionKeyId?: string;

  // Original metadata
  originalFilename?: string;
  originalSizeBytes?: number;

  // Frame/sequence info (for ROM keyframes)
  frameNumber?: number;
  timestampMs?: string | number; // GraphQL sends string for large timestamps

  // Media metadata (for images/videos)
  width?: number;
  height?: number;
  durationMs?: number;

  // HIPAA sensitivity
  phiSensitivity?: PHISensitivity; // Defaults to 'standard'
  accessRestrictions?: string[];
}

/**
 * Input for creating ROM keyframe attachment
 */
export interface CreateROMKeyframeInput {
  patientId: string;
  encounterId?: string;
  observationId: string; // Required for ROM keyframes

  // Encrypted keyframe data
  encryptedData: string;
  encryptionAlgorithm?: string;

  // Frame info
  frameNumber: number;
  timestampMs: string | number; // GraphQL sends string for large timestamps

  // Original size
  originalSizeBytes?: number;
}

/**
 * Input for batch creating ROM keyframe attachments
 */
export interface CreateROMKeyframesBatchInput {
  patientId: string;
  encounterId?: string;
  observationId: string;
  keyframes: Omit<CreateROMKeyframeInput, 'patientId' | 'encounterId' | 'observationId'>[];
}
