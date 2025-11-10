/**
 * Medication GraphQL Schema
 *
 * GraphQL type definitions for medication management.
 */

export const medicationSchema = `#graphql
  type Medication {
    id: ID!
    organizationId: ID!
    organization: Organization
    patientId: ID!
    patient: Patient

    # Status
    status: MedicationStatus!

    # Medication coding
    rxnormCode: String
    rxnormDisplay: String
    textDescription: String!

    # Dosage
    dosageText: String
    doseValue: Float
    doseUnit: String
    frequencyValue: Int
    frequencyPeriod: Float
    frequencyPeriodUnit: String
    route: String

    # Dates
    effectiveStartDate: String
    effectiveEndDate: String

    # Metadata
    recordedBy: ID!
    recordedByUser: User
    recordedDate: String!
    createdAt: String!
    updatedAt: String!
  }

  enum MedicationStatus {
    active
    completed
    stopped
    on_hold
  }

  enum MedicationRoute {
    oral
    topical
    transdermal
    injection
    inhalation
    other
  }

  extend type Query {
    medication(id: ID!): Medication
    medications(patientId: ID!): [Medication!]!
    activeMedications(patientId: ID!): [Medication!]!
  }

  extend type Mutation {
    createMedication(input: CreateMedicationInput!): Medication!
    updateMedication(id: ID!, input: UpdateMedicationInput!): Medication!
    stopMedication(id: ID!, input: StopMedicationInput): Medication!
  }

  input CreateMedicationInput {
    patientId: ID!
    textDescription: String!
    rxnormCode: String
    rxnormDisplay: String
    dosageText: String
    doseValue: Float
    doseUnit: String
    frequencyValue: Int
    frequencyPeriod: Float
    frequencyPeriodUnit: String
    route: String
    status: MedicationStatus
    effectiveStartDate: String
    effectiveEndDate: String
  }

  input UpdateMedicationInput {
    textDescription: String
    rxnormCode: String
    rxnormDisplay: String
    dosageText: String
    doseValue: Float
    doseUnit: String
    frequencyValue: Int
    frequencyPeriod: Float
    frequencyPeriodUnit: String
    route: String
    status: MedicationStatus
    effectiveStartDate: String
    effectiveEndDate: String
  }

  input StopMedicationInput {
    effectiveEndDate: String
  }
`;
