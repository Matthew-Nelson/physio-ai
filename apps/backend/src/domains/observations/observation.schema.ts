/**
 * Observation GraphQL Schema
 *
 * GraphQL type definitions for clinical observations.
 * Follows FHIR Observation resource structure for interoperability.
 */

export const observationSchema = `#graphql
  """
  Clinical observation record following FHIR Observation resource.
  Used for ROM measurements, vital signs, laboratory results, and other clinical data.
  """
  type Observation {
    id: ID!
    organizationId: ID!
    organization: Organization
    patientId: ID!
    patient: Patient
    encounterId: ID
    encounter: Encounter

    # Classification
    """High-level category: 'therapy' (for ROM), 'vital-signs', 'laboratory', etc."""
    category: String!
    """Specific observation type: 'shoulder-flexion', 'blood-pressure', etc."""
    observationType: String!

    # Status (FHIR-aligned)
    """Observation status: registered, preliminary, final, amended, corrected, cancelled"""
    status: ObservationStatus!

    # Coding (for interoperability)
    loincCode: String
    loincDisplay: String
    snomedCode: String
    snomedDisplay: String
    textDescription: String

    # Value (polymorphic - one of these will be populated)
    """Numeric value (e.g., angle in degrees, blood pressure)"""
    valueQuantity: Float
    """Unit for numeric value (e.g., 'deg', 'mmHg', 'mg/dL')"""
    valueUnit: String
    """Text value for observations that are text-based"""
    valueString: String
    """Boolean value (e.g., presence/absence)"""
    valueBoolean: Boolean
    """Coded value (e.g., 'positive', 'negative')"""
    valueCode: String
    valueCodeDisplay: String

    # Reference range (for lab values)
    referenceRangeLow: Float
    referenceRangeHigh: Float
    referenceRangeText: String

    # Interpretation
    """Clinical interpretation: normal, abnormal, critical, limited, functional, severe"""
    interpretation: ObservationInterpretation
    interpretationCode: String

    # Body site (for ROM, imaging, etc.)
    bodySite: String
    bodySiteCode: String
    """Side: left, right, bilateral"""
    laterality: Laterality

    # Timing
    """When the observation was made"""
    observationDate: String!
    """When the observation was issued/recorded"""
    issuedDate: String

    # Performer
    performerId: ID
    performer: User
    performerExternal: String

    # Notes
    notes: String

    # Related media attachments (for ROM keyframes)
    mediaAttachments: [MediaAttachment!]

    # Audit
    createdAt: String!
    updatedAt: String!
  }

  """FHIR-aligned observation status"""
  enum ObservationStatus {
    registered
    preliminary
    final
    amended
    corrected
    cancelled
  }

  """Clinical interpretation of observation value"""
  enum ObservationInterpretation {
    normal
    abnormal
    critical
    high
    low
    limited
    functional
    severe
  }

  """Body side/laterality"""
  enum Laterality {
    left
    right
    bilateral
  }

  extend type Query {
    """Get a single observation by ID"""
    observation(id: ID!): Observation

    """Get all observations for a patient"""
    observations(patientId: ID!): [Observation!]!

    """Get observations filtered by category (e.g., 'therapy' for ROM)"""
    observationsByCategory(patientId: ID!, category: String!): [Observation!]!

    """Get observations for a specific encounter"""
    observationsByEncounter(encounterId: ID!): [Observation!]!

    """Get observations within a date range"""
    observationsByDateRange(
      patientId: ID!
      startDate: String!
      endDate: String!
      category: String
    ): [Observation!]!

    """Get ROM history for a patient, optionally filtered by movement type"""
    romHistory(patientId: ID!, movementType: String): [Observation!]!

    """Get latest ROM observation for each movement type"""
    latestROMByMovement(patientId: ID!): [Observation!]!
  }

  extend type Mutation {
    """Create a new observation"""
    createObservation(input: CreateObservationInput!): Observation!

    """Update an existing observation"""
    updateObservation(id: ID!, input: UpdateObservationInput!): Observation!

    """Create a ROM observation (convenience mutation)"""
    createROMObservation(input: CreateROMObservationInput!): Observation!

    """Create multiple ROM observations in a batch (for multi-movement assessments)"""
    createROMAssessment(input: CreateROMAssessmentInput!): [Observation!]!
  }

  input CreateObservationInput {
    patientId: ID!
    encounterId: ID

    # Classification (required)
    category: String!
    observationType: String!

    # Status (defaults to 'final')
    status: ObservationStatus

    # Coding
    loincCode: String
    loincDisplay: String
    snomedCode: String
    snomedDisplay: String
    textDescription: String

    # Value (at least one should be provided)
    valueQuantity: Float
    valueUnit: String
    valueString: String
    valueBoolean: Boolean
    valueCode: String
    valueCodeDisplay: String

    # Reference range
    referenceRangeLow: Float
    referenceRangeHigh: Float
    referenceRangeText: String

    # Interpretation
    interpretation: ObservationInterpretation
    interpretationCode: String

    # Body site
    bodySite: String
    bodySiteCode: String
    laterality: Laterality

    # Timing (required)
    observationDate: String!

    # Performer
    performerId: ID
    performerExternal: String

    # Notes
    notes: String
  }

  input UpdateObservationInput {
    status: ObservationStatus

    # Value updates
    valueQuantity: Float
    valueUnit: String
    valueString: String
    valueBoolean: Boolean
    valueCode: String
    valueCodeDisplay: String

    # Interpretation
    interpretation: ObservationInterpretation
    interpretationCode: String

    # Notes
    notes: String
  }

  """Convenience input for ROM observations"""
  input CreateROMObservationInput {
    patientId: ID!
    encounterId: ID
    """Movement type: shoulder-flexion, knee-extension, etc."""
    movementType: String!
    """Angle in degrees"""
    angle: Float!
    """Clinical interpretation"""
    interpretation: ObservationInterpretation
    bodySite: String
    laterality: Laterality
    observationDate: String!
    notes: String
  }

  """Input for batch ROM assessment creation"""
  input CreateROMAssessmentInput {
    patientId: ID!
    encounterId: ID
    measurements: [ROMeasurementInput!]!
  }

  """Individual ROM measurement in a batch assessment"""
  input ROMeasurementInput {
    movementType: String!
    angle: Float!
    interpretation: ObservationInterpretation
    bodySite: String
    laterality: Laterality
    observationDate: String!
    notes: String
  }
`;
