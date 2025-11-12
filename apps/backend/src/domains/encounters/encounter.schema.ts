/**
 * Encounter GraphQL Schema
 *
 * USCDI v3 Data Class #5 (Encounter Information)
 * Defines types, queries, and mutations for clinical encounters.
 */

export const encounterSchema = `#graphql
  # ============================================
  # Encounter Types
  # ============================================

  type Encounter {
    id: ID!
    organizationId: ID!
    patientId: ID!

    # Classification
    encounterClass: EncounterClass!
    encounterType: String
    status: EncounterStatus!

    # Timing (ISO 8601)
    periodStart: String!
    periodEnd: String

    # Location (USCDI Required)
    locationId: ID
    serviceType: String

    # Discharge Disposition (USCDI Required)
    dischargeDisposition: String
    dischargeDispositionCode: String

    # SOAP Note
    subjective: String
    objective: String
    assessment: String
    plan: String

    # Linkages (nested resolvers)
    patient: Patient!
    location: Location
    appointment: Appointment
    case: Case

    # Metadata
    createdBy: ID!
    createdAt: String!
    updatedAt: String!
  }

  enum EncounterClass {
    outpatient
    telehealth
    homeHealth
  }

  enum EncounterStatus {
    planned
    arrived
    in_progress
    finished
    cancelled
  }

  # ============================================
  # Input Types
  # ============================================

  input CreateEncounterInput {
    patientId: ID!
    encounterClass: EncounterClass!
    encounterType: String
    status: EncounterStatus
    periodStart: String!  # ISO 8601 timestamp
    periodEnd: String     # ISO 8601 timestamp
    locationId: ID
    serviceType: String
    dischargeDisposition: String
    dischargeDispositionCode: String
    subjective: String
    objective: String
    assessment: String
    plan: String
    appointmentId: ID
    caseId: ID
  }

  input UpdateEncounterInput {
    encounterClass: EncounterClass
    encounterType: String
    status: EncounterStatus
    periodStart: String
    periodEnd: String
    locationId: ID
    serviceType: String
    dischargeDisposition: String
    dischargeDispositionCode: String
    subjective: String
    objective: String
    assessment: String
    plan: String
    appointmentId: ID
    caseId: ID
  }

  input EncounterFilters {
    patientId: ID
    status: EncounterStatus
    encounterClass: EncounterClass
    locationId: ID
    caseId: ID
    startDate: String  # ISO 8601 date
    endDate: String    # ISO 8601 date
    limit: Int
  }

  # ============================================
  # Queries
  # ============================================

  extend type Query {
    """
    Get encounter by ID
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    encounter(id: ID!): Encounter

    """
    List encounters for a patient
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    encountersByPatient(patientId: ID!, filters: EncounterFilters): [Encounter!]!

    """
    List encounters for the organization (with filters)
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    encounters(filters: EncounterFilters): [Encounter!]!

    """
    List encounters for a specific case
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    encountersByCase(caseId: ID!, limit: Int): [Encounter!]!

    """
    List encounters for a specific location
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    encountersByLocation(locationId: ID!, limit: Int): [Encounter!]!

    """
    List encounters created by current user (clinician)
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    myEncounters(limit: Int): [Encounter!]!

    """
    Count encounters with optional filters
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    encountersCount(filters: EncounterFilters): Int!
  }

  # ============================================
  # Mutations
  # ============================================

  extend type Mutation {
    """
    Create new encounter
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    createEncounter(input: CreateEncounterInput!): Encounter!

    """
    Update encounter
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    updateEncounter(id: ID!, input: UpdateEncounterInput!): Encounter!

    """
    Delete encounter
    Requires: CLINIC_ADMIN only
    """
    deleteEncounter(id: ID!): Boolean!
  }
`;
