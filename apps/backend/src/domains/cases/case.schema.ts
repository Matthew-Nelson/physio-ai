/**
 * Case GraphQL Schema
 *
 * GraphQL type definitions for episodes of care (cases).
 */

export const caseSchema = `#graphql
  type Case {
    id: ID!
    patientId: ID!
    patient: Patient
    organizationId: ID!
    organization: Organization
    assignedClinicianId: ID
    assignedClinician: User

    # Case identification
    caseNumber: String

    # Clinical
    diagnosis: String!
    icd10Code: String
    chiefComplaint: String
    injuryDate: String

    # Status
    status: CaseStatus!

    # Timeline
    startDate: String!
    endDate: String
    expectedDurationWeeks: Int

    # Goals & Outcomes
    patientGoals: String
    functionalGoals: String
    dischargeSummary: String
    outcomeStatus: CaseOutcomeStatus

    # Insurance & Authorization
    insuranceAuthorization: String
    authorizedVisits: Int
    visitsUsed: Int!
    insuranceCaseId: String

    # Audit
    createdAt: String!
    updatedAt: String!
    createdBy: ID!
    closedBy: ID
    closedAt: String

    # Related data (resolved via field resolvers)
    appointments: [Appointment!]
    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    # romSessions: [ROMSession!]
    exercisePrescriptions: [ExercisePrescription!]
  }

  enum CaseStatus {
    ACTIVE
    CLOSED
    ON_HOLD
  }

  enum CaseOutcomeStatus {
    GOALS_MET
    PARTIAL
    REFERRED
    DISCHARGED
    PATIENT_DISCONTINUED
  }

  extend type Query {
    case(id: ID!): Case
    cases: [Case!]!
    patientCases(patientId: ID!): [Case!]!
    myCases: [Case!]!
    activeCases: [Case!]!
  }

  extend type Mutation {
    createCase(input: CreateCaseInput!): Case!
    updateCase(id: ID!, input: UpdateCaseInput!): Case!
    closeCase(
      id: ID!
      dischargeSummary: String
      outcomeStatus: CaseOutcomeStatus
    ): Case!
  }

  input CreateCaseInput {
    patientId: ID!
    assignedClinicianId: ID
    caseNumber: String
    diagnosis: String!
    icd10Code: String
    chiefComplaint: String
    injuryDate: String
    startDate: String!
    expectedDurationWeeks: Int
    patientGoals: String
    functionalGoals: String
    insuranceAuthorization: String
    authorizedVisits: Int
    insuranceCaseId: String
  }

  input UpdateCaseInput {
    assignedClinicianId: ID
    caseNumber: String
    diagnosis: String
    icd10Code: String
    chiefComplaint: String
    injuryDate: String
    status: CaseStatus
    endDate: String
    expectedDurationWeeks: Int
    patientGoals: String
    functionalGoals: String
    dischargeSummary: String
    outcomeStatus: CaseOutcomeStatus
    insuranceAuthorization: String
    authorizedVisits: Int
    visitsUsed: Int
    insuranceCaseId: String
  }
`;
