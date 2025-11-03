/**
 * ROM Session GraphQL Schema
 *
 * Defines types, queries, and mutations for ROM assessment sessions.
 */

export const romSessionSchema = `#graphql
  # ============================================
  # ROM Session Types
  # ============================================

  type ROMSession {
    id: ID!
    organizationId: ID!
    patientId: ID!
    patient: Patient
    clinicianId: ID!
    clinician: User
    caseId: ID
    case: Case

    # Session data
    sessionDate: String!
    jointType: String!

    # ROM measurements (in degrees)
    flexionDegrees: Float
    extensionDegrees: Float
    abductionDegrees: Float
    adductionDegrees: Float
    internalRotationDegrees: Float
    externalRotationDegrees: Float

    # ML analysis results (JSON)
    keypoints: JSON
    mlAnalysis: JSON

    # SOAP notes (Subjective, Objective, Assessment, Plan)
    subjective: String
    objective: String
    assessment: String
    plan: String

    # Keyframe tracking
    hasKeyframes: Boolean!
    keyframeCount: Int!

    # Audit
    createdAt: String!
    createdBy: ID!
  }

  # ============================================
  # Input Types
  # ============================================

  input CreateROMSessionInput {
    patientId: ID!
    caseId: ID  # Link to episode of care
    jointType: String!
    sessionDate: String
    flexionDegrees: Float
    extensionDegrees: Float
    abductionDegrees: Float
    adductionDegrees: Float
    internalRotationDegrees: Float
    externalRotationDegrees: Float
    keypoints: JSON
    mlAnalysis: JSON
    subjective: String
    objective: String
    assessment: String
    plan: String
  }

  input UpdateROMSessionInput {
    flexionDegrees: Float
    extensionDegrees: Float
    abductionDegrees: Float
    adductionDegrees: Float
    internalRotationDegrees: Float
    externalRotationDegrees: Float
    subjective: String
    objective: String
    assessment: String
    plan: String
  }

  # ============================================
  # Queries
  # ============================================

  extend type Query {
    romSession(id: ID!): ROMSession
    romSessions(patientId: ID, clinicianId: ID): [ROMSession!]!
  }

  # ============================================
  # Mutations
  # ============================================

  extend type Mutation {
    createROMSession(input: CreateROMSessionInput!): ROMSession!
    updateROMSession(id: ID!, input: UpdateROMSessionInput!): ROMSession!
  }
`;
