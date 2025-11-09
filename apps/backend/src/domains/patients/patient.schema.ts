/**
 * Patient GraphQL Schema
 *
 * GraphQL type definitions for patient records.
 */

export const patientSchema = `#graphql
  type Patient {
    id: ID!
    organizationId: ID!
    organization: Organization

    # User account (for portal access)
    userId: ID
    user: User

    # Demographics
    firstName: String!
    lastName: String!
    dateOfBirth: String!
    gender: String
    email: String
    phone: String

    # Clinical
    medicalRecordNumber: String
    assignedClinicianId: ID
    assignedClinician: User
    medicalHistory: JSON

    # Status
    isActive: Boolean!

    # Audit
    createdAt: String!
    updatedAt: String!

    # Related data (resolved via field resolvers)
    cases: [Case!]
    activeCases: [Case!]
    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    # romSessions: [ROMSession!]
    exercisePrescriptions: [ExercisePrescription!]
  }

  extend type Query {
    patient(id: ID!): Patient
    patients: [Patient!]!
    myPatients: [Patient!]!
  }

  extend type Mutation {
    createPatient(input: CreatePatientInput!): Patient!
    updatePatient(id: ID!, input: UpdatePatientInput!): Patient!
  }

  input CreatePatientInput {
    firstName: String!
    lastName: String!
    dateOfBirth: String!
    gender: String
    email: String
    phone: String
    medicalRecordNumber: String
    assignedClinicianId: ID
    medicalHistory: JSON
  }

  input UpdatePatientInput {
    firstName: String
    lastName: String
    dateOfBirth: String
    gender: String
    email: String
    phone: String
    medicalRecordNumber: String
    assignedClinicianId: ID
    medicalHistory: JSON
    isActive: Boolean
  }

  # JSON scalar type (for medicalHistory)
  scalar JSON
`;
