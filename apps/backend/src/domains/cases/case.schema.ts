/**
 * Case GraphQL Schema
 *
 * GraphQL type definitions for episodes of care (cases).
 * Aligned with Migration 001 database schema.
 */

export const caseSchema = `#graphql
  type Case {
    id: ID!
    organizationId: ID!
    organization: Organization
    patientId: ID!
    patient: Patient

    # Case details
    caseName: String!
    chiefComplaint: String
    diagnosis: String

    # Status
    status: CaseStatus!

    # Dates
    startDate: String!
    endDate: String

    # Insurance (links to coverage table)
    primaryCoverageId: ID

    # Authorization
    authorizationNumber: String
    authorizedVisits: Int
    visitsUsed: Int!
    authorizationExpiryDate: String

    # Clinical goals
    treatmentGoals: String

    # Audit
    createdAt: String!
    updatedAt: String!
    createdBy: ID!
    updatedBy: ID

    # Related data (resolved via field resolvers)
    appointments: [Appointment!]
    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    # romSessions: [ROMSession!]
    exercisePrescriptions: [ExercisePrescription!]
  }

  enum CaseStatus {
    ACTIVE
    ON_HOLD
    COMPLETED
    CANCELLED
  }

  extend type Query {
    case(id: ID!): Case
    cases: [Case!]!
    patientCases(patientId: ID!): [Case!]!
    activeCases: [Case!]!
  }

  extend type Mutation {
    createCase(input: CreateCaseInput!): Case!
    updateCase(id: ID!, input: UpdateCaseInput!): Case!
    closeCase(id: ID!): Case!
  }

  input CreateCaseInput {
    patientId: ID!
    caseName: String!
    chiefComplaint: String
    diagnosis: String
    startDate: String!
    primaryCoverageId: ID
    authorizationNumber: String
    authorizedVisits: Int
    authorizationExpiryDate: String
    treatmentGoals: String
  }

  input UpdateCaseInput {
    caseName: String
    chiefComplaint: String
    diagnosis: String
    status: CaseStatus
    endDate: String
    primaryCoverageId: ID
    authorizationNumber: String
    authorizedVisits: Int
    visitsUsed: Int
    authorizationExpiryDate: String
    treatmentGoals: String
  }
`;
