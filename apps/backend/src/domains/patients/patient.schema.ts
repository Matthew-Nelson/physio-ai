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

    # Name fields (USCDI v3)
    firstName: String!
    middleName: String
    lastName: String!
    suffix: String
    previousFirstName: String
    previousMiddleName: String
    previousLastName: String

    # Demographics (USCDI v3)
    dateOfBirth: String!
    sex: String  # BREAKING: renamed from 'gender'
    dateOfDeath: String

    # Contact
    email: String
    phone: String

    # Address (current)
    addressLine1: String
    addressLine2: String
    city: String
    state: String  # 2-letter USPS code
    zipCode: String
    country: String  # ISO 3166-1 alpha-2

    # Address (previous)
    previousAddressLine1: String
    previousAddressLine2: String
    previousCity: String
    previousState: String
    previousZipCode: String
    previousCountry: String

    # Language & Communication (USCDI v3)
    preferredLanguage: String  # ISO 639-2 code
    interpreterNeeded: Boolean

    # Race & Ethnicity (USCDI v3 - Data Class #9)
    raceCode: String
    raceDisplay: String
    ethnicityCode: String
    ethnicityDisplay: String
    tribalAffiliation: [String!]

    # Health Status (USCDI v3 - Data Class #10)
    disabilityStatus: String  # none/mild/moderate/severe/profound
    disabilityDescription: String
    isPregnant: Boolean
    estimatedDueDate: String
    pregnancyStatusLastUpdated: String

    # Clinical
    medicalRecordNumber: String
    assignedClinicianId: ID
    assignedClinician: User
    medicalHistory: JSON

    # Audit
    createdAt: String!
    updatedAt: String!

    # Related data (resolved via field resolvers)
    cases: [Case!]
    activeCases: [Case!]
    hasActiveCases: Boolean!
    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    # romSessions: [ROMSession!]
    exercisePrescriptions: [ExercisePrescription!]
  }

  extend type Query {
    patient(id: ID!): Patient
    patients: [Patient!]!
    myPatients: [Patient!]!
    searchPatients(search: String!, limit: Int): [Patient!]!
  }

  extend type Mutation {
    createPatient(input: CreatePatientInput!): Patient!
    updatePatient(id: ID!, input: UpdatePatientInput!): Patient!
  }

  input CreatePatientInput {
    # Name fields (USCDI v3)
    firstName: String!
    middleName: String
    lastName: String!
    suffix: String
    previousFirstName: String
    previousMiddleName: String
    previousLastName: String

    # Demographics (USCDI v3)
    dateOfBirth: String!
    sex: String  # BREAKING: renamed from 'gender'
    dateOfDeath: String

    # Contact
    email: String
    phone: String

    # Address (current)
    addressLine1: String
    addressLine2: String
    city: String
    state: String
    zipCode: String
    country: String

    # Address (previous)
    previousAddressLine1: String
    previousAddressLine2: String
    previousCity: String
    previousState: String
    previousZipCode: String
    previousCountry: String

    # Language & Communication (USCDI v3)
    preferredLanguage: String
    interpreterNeeded: Boolean

    # Race & Ethnicity (USCDI v3)
    raceCode: String
    raceDisplay: String
    ethnicityCode: String
    ethnicityDisplay: String
    tribalAffiliation: [String!]

    # Health Status (USCDI v3)
    disabilityStatus: String
    disabilityDescription: String
    isPregnant: Boolean
    estimatedDueDate: String
    pregnancyStatusLastUpdated: String

    # Clinical
    medicalRecordNumber: String
    assignedClinicianId: ID
    medicalHistory: JSON
  }

  input UpdatePatientInput {
    # Name fields (USCDI v3)
    firstName: String
    middleName: String
    lastName: String
    suffix: String
    previousFirstName: String
    previousMiddleName: String
    previousLastName: String

    # Demographics (USCDI v3)
    dateOfBirth: String
    sex: String  # BREAKING: renamed from 'gender'
    dateOfDeath: String

    # Contact
    email: String
    phone: String

    # Address (current)
    addressLine1: String
    addressLine2: String
    city: String
    state: String
    zipCode: String
    country: String

    # Address (previous)
    previousAddressLine1: String
    previousAddressLine2: String
    previousCity: String
    previousState: String
    previousZipCode: String
    previousCountry: String

    # Language & Communication (USCDI v3)
    preferredLanguage: String
    interpreterNeeded: Boolean

    # Race & Ethnicity (USCDI v3)
    raceCode: String
    raceDisplay: String
    ethnicityCode: String
    ethnicityDisplay: String
    tribalAffiliation: [String!]

    # Health Status (USCDI v3)
    disabilityStatus: String
    disabilityDescription: String
    isPregnant: Boolean
    estimatedDueDate: String
    pregnancyStatusLastUpdated: String

    # Clinical
    medicalRecordNumber: String
    assignedClinicianId: ID
    medicalHistory: JSON
  }

  # JSON scalar type (for medicalHistory)
  scalar JSON
`;
