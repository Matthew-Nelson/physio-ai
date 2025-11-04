/**
 * ROM Keyframe GraphQL Schema
 *
 * Defines types, queries, and mutations for encrypted ROM keyframe data.
 * IMPORTANT: Backend stores encrypted data only. Client handles encryption/decryption.
 */

export const romKeyframeSchema = `#graphql
  # ============================================
  # ROM Keyframe Types
  # ============================================

  type ROMKeyframes {
    id: ID!
    organizationId: ID!
    romSessionId: ID!

    # Encrypted payload (client-side AES-256-GCM)
    # Backend NEVER decrypts this data
    encryptedPayload: JSON!

    # Metadata (unencrypted for querying)
    frameCount: Int!
    durationMs: Int!
    movementType: String!

    # Summary statistics (unencrypted for display)
    peakAngle: Float
    avgConfidence: Float
    qualityScore: String

    # Encryption metadata
    encryptionVersion: String!
    encryptionKeyId: String
    iv: String

    # Audit
    createdAt: String!
    createdBy: ID!
    updatedAt: String
    updatedBy: ID
  }

  # ============================================
  # Input Types
  # ============================================

  input CreateROMKeyframesInput {
    romSessionId: ID!

    # Encrypted payload (must be encrypted client-side)
    encryptedPayload: JSON!

    # Metadata
    frameCount: Int!
    durationMs: Int!
    movementType: String!

    # Summary statistics
    peakAngle: Float
    avgConfidence: Float
    qualityScore: String

    # Encryption metadata (optional)
    encryptionVersion: String
    encryptionKeyId: String
    iv: String
  }

  # ============================================
  # Queries
  # ============================================

  extend type Query {
    # Get keyframes for a specific ROM session
    romKeyframes(romSessionId: ID!): ROMKeyframes
  }

  # ============================================
  # Mutations
  # ============================================

  extend type Mutation {
    createROMKeyframes(input: CreateROMKeyframesInput!): ROMKeyframes!
  }
`;
