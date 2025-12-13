/**
 * MediaAttachment GraphQL Schema
 *
 * GraphQL type definitions for encrypted media storage.
 * Follows FHIR Media resource structure for interoperability.
 */

export const mediaAttachmentSchema = `#graphql
  """
  Encrypted media attachment following FHIR Media resource.
  Used for ROM keyframes, clinical images, videos, and documents.
  Backend stores pre-encrypted data - never decrypts.
  """
  type MediaAttachment {
    id: ID!
    organizationId: ID!
    organization: Organization
    patientId: ID!
    patient: Patient
    encounterId: ID
    encounter: Encounter
    observationId: ID
    observation: Observation

    # Media type
    """Media type classification: rom-keyframe, image, video, pdf, dicom, audio"""
    mediaType: MediaType!
    """MIME type: application/json, image/jpeg, application/pdf, etc."""
    contentType: String!

    # Encrypted content
    """Base64 encoded encrypted data"""
    encryptedData: String!
    """Encryption algorithm used (default: AES-256-GCM)"""
    encryptionAlgorithm: String!
    """Reference to key management system"""
    encryptionKeyId: String

    # Original metadata
    originalFilename: String
    originalSizeBytes: Int

    # Frame/sequence info (for ROM keyframes)
    frameNumber: Int
    timestampMs: String

    # Media metadata (for images/videos)
    width: Int
    height: Int
    durationMs: Int

    # Storage location (if stored separately)
    storageLocation: String
    storageBucket: String

    # HIPAA sensitivity
    phiSensitivity: PHISensitivity!
    accessRestrictions: [String!]

    # Audit
    createdAt: String!
    updatedAt: String!
  }

  """Media type classification"""
  enum MediaType {
    rom_keyframe
    image
    video
    pdf
    dicom
    audio
  }

  """PHI sensitivity level for HIPAA compliance"""
  enum PHISensitivity {
    standard
    sensitive
    highly_sensitive
  }

  extend type Query {
    """Get a single media attachment by ID"""
    mediaAttachment(id: ID!): MediaAttachment

    """Get all media attachments for a patient"""
    mediaAttachmentsByPatient(patientId: ID!): [MediaAttachment!]!

    """Get media attachments linked to an observation"""
    mediaAttachmentsByObservation(observationId: ID!): [MediaAttachment!]!

    """Get media attachments for an encounter"""
    mediaAttachmentsByEncounter(encounterId: ID!): [MediaAttachment!]!

    """Get total storage size for a patient (in bytes)"""
    patientStorageSize(patientId: ID!): Int!
  }

  extend type Mutation {
    """Create a new media attachment"""
    createMediaAttachment(input: CreateMediaAttachmentInput!): MediaAttachment!

    """Create a ROM keyframe attachment (convenience mutation)"""
    createROMKeyframe(input: CreateROMKeyframeInput!): MediaAttachment!

    """Create multiple ROM keyframes in a batch"""
    createROMKeyframesBatch(input: CreateROMKeyframesBatchInput!): [MediaAttachment!]!

    """Delete a media attachment"""
    deleteMediaAttachment(id: ID!): Boolean!

    """Delete all attachments for an observation (used when re-capturing)"""
    deleteMediaAttachmentsByObservation(observationId: ID!): Int!
  }

  input CreateMediaAttachmentInput {
    patientId: ID!
    encounterId: ID
    observationId: ID

    # Media type (required)
    mediaType: MediaType!
    contentType: String!

    # Encrypted content (required)
    """Base64 encoded encrypted data"""
    encryptedData: String!
    """Encryption algorithm (defaults to AES-256-GCM)"""
    encryptionAlgorithm: String
    encryptionKeyId: String

    # Original metadata
    originalFilename: String
    originalSizeBytes: Int

    # Frame/sequence info
    frameNumber: Int
    timestampMs: String

    # Media metadata
    width: Int
    height: Int
    durationMs: Int

    # HIPAA sensitivity
    phiSensitivity: PHISensitivity
    accessRestrictions: [String!]
  }

  """Convenience input for ROM keyframe attachments"""
  input CreateROMKeyframeInput {
    patientId: ID!
    encounterId: ID
    """Observation this keyframe belongs to (required for ROM)"""
    observationId: ID!

    """Base64 encoded encrypted keyframe data"""
    encryptedData: String!
    encryptionAlgorithm: String

    """Frame sequence number"""
    frameNumber: Int!
    """Timestamp in milliseconds from start of capture"""
    timestampMs: String!

    originalSizeBytes: Int
  }

  """Input for batch ROM keyframe creation"""
  input CreateROMKeyframesBatchInput {
    patientId: ID!
    encounterId: ID
    observationId: ID!
    keyframes: [ROMKeyframeData!]!
  }

  """Individual keyframe data in a batch"""
  input ROMKeyframeData {
    """JSON string containing frame data (raw or encrypted based on encryptionAlgorithm)"""
    encryptedData: String!
    """Encryption algorithm: 'AES-256-GCM' or 'none' for raw JSON"""
    encryptionAlgorithm: String
    frameNumber: Int!
    timestampMs: String!
    originalSizeBytes: Int
    """Optional JSON metadata (movement type, angle, etc.)"""
    metadata: String
  }
`;

