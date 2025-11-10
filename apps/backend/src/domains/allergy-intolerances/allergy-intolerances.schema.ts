/**
 * AllergyIntolerance GraphQL Schema
 *
 * GraphQL type definitions for allergy and intolerance records.
 */

export const allergyIntoleranceSchema = `#graphql
  # Allergy/Intolerance entity
  type AllergyIntolerance {
    id: ID!
    organizationId: ID!
    organization: Organization
    patientId: ID!
    patient: Patient

    # Clinical status
    clinicalStatus: ClinicalStatus!
    verificationStatus: VerificationStatus!

    # Allergy details
    type: AllergyType
    category: AllergyCategory!
    criticality: Criticality!

    # Substance coding
    rxnormCode: String
    rxnormDisplay: String
    snomedCode: String
    snomedDisplay: String
    textDescription: String!

    # Reaction details
    reactionManifestation: [String!]
    reactionSeverity: ReactionSeverity
    reactionDescription: String

    # Dates
    onsetDate: String
    lastOccurrence: String

    # Metadata
    recordedBy: ID!
    recordedByUser: User
    recordedDate: String!
    createdAt: String!
    updatedAt: String!
  }

  # Enums
  enum Criticality {
    low
    high
    unable_to_assess
  }

  enum AllergyCategory {
    food
    medication
    environment
    biologic
  }

  enum ClinicalStatus {
    active
    inactive
    resolved
  }

  enum VerificationStatus {
    confirmed
    unconfirmed
    refuted
  }

  enum ReactionSeverity {
    mild
    moderate
    severe
  }

  enum AllergyType {
    allergy
    intolerance
  }

  # Queries
  extend type Query {
    # Get all allergies for a patient
    getAllergies(patientId: ID!): [AllergyIntolerance!]!

    # Get single allergy by ID
    getAllergy(id: ID!): AllergyIntolerance

    # Get active allergies only (clinicalStatus = 'active')
    getActiveAllergies(patientId: ID!): [AllergyIntolerance!]!

    # Get high criticality allergies (CRITICAL for patient safety warnings)
    getHighCriticalityAllergies(patientId: ID!): [AllergyIntolerance!]!

    # Get allergies by category (e.g., 'medication' for prescribing)
    getAllergiesByCategory(patientId: ID!, category: AllergyCategory!): [AllergyIntolerance!]!
  }

  # Mutations
  extend type Mutation {
    # Create new allergy intolerance
    createAllergy(input: CreateAllergyInput!): AllergyIntolerance!

    # Update existing allergy intolerance
    updateAllergy(id: ID!, input: UpdateAllergyInput!): AllergyIntolerance!

    # Resolve an allergy (set status to 'resolved')
    resolveAllergy(input: ResolveAllergyInput!): AllergyIntolerance!

    # Delete allergy (soft delete - set to inactive)
    deleteAllergy(id: ID!): Boolean!
  }

  # Input types
  input CreateAllergyInput {
    patientId: ID!
    clinicalStatus: ClinicalStatus
    verificationStatus: VerificationStatus
    type: AllergyType
    category: AllergyCategory!
    criticality: Criticality!
    rxnormCode: String
    rxnormDisplay: String
    snomedCode: String
    snomedDisplay: String
    textDescription: String!
    reactionManifestation: [String!]
    reactionSeverity: ReactionSeverity
    reactionDescription: String
    onsetDate: String
    lastOccurrence: String
  }

  input UpdateAllergyInput {
    clinicalStatus: ClinicalStatus
    verificationStatus: VerificationStatus
    type: AllergyType
    category: AllergyCategory
    criticality: Criticality
    rxnormCode: String
    rxnormDisplay: String
    snomedCode: String
    snomedDisplay: String
    textDescription: String
    reactionManifestation: [String!]
    reactionSeverity: ReactionSeverity
    reactionDescription: String
    onsetDate: String
    lastOccurrence: String
  }

  input ResolveAllergyInput {
    id: ID!
  }
`;
