/**
 * Encounter GraphQL Schema
 *
 * USCDI v3 Data Class #5 (Encounter Information)
 * Defines types, queries, and mutations for clinical encounters.
 *
 * Status Flow (enc2-001):
 *   planned → arrived → in_progress → needs_documentation → completed
 *                                   ↘ completed (if documented during visit)
 *   Any non-completed → cancelled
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
    noteType: NoteType!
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

    # Documentation Tracking (enc2-001)
    documentationStatus: DocumentationStatus!
    signedAt: String
    signedBy: ID

    # Cancellation Tracking (enc2-001)
    cancellationReason: CancellationReason
    cancellationNotes: String
    cancelledAt: String
    cancelledBy: ID

    # Amendments (enc2-001) - HIPAA: additive only
    amendments: [EncounterAmendment!]!

    # Linkages (nested resolvers)
    patient: Patient!
    location: Location
    appointment: Appointment
    case: Case
    signer: User

    # Metadata
    createdBy: ID!
    createdAt: String!
    updatedAt: String!
  }

  # Amendment record for post-signature corrections
  type EncounterAmendment {
    id: ID!
    timestamp: String!
    authorId: ID!
    author: User
    reason: String!
    content: String!
  }

  enum EncounterClass {
    outpatient
    telehealth
    homeHealth
  }

  # Status values updated in enc2-001
  enum EncounterStatus {
    planned
    arrived
    in_progress
    needs_documentation
    completed
    cancelled
  }

  # Documentation status for SOAP notes
  enum DocumentationStatus {
    draft
    complete
    signed
  }

  # Cancellation reason codes
  enum CancellationReason {
    no_show
    patient_cancelled
    clinic_cancelled
    patient_left
    other
  }

  # Note type for documentation classification (enc3-001)
  enum NoteType {
    initial_evaluation
    daily_note
    progress_note
    re_evaluation
    discharge_summary
  }

  # ============================================
  # Input Types
  # ============================================

  input CreateEncounterInput {
    patientId: ID!
    encounterClass: EncounterClass!
    encounterType: String
    noteType: NoteType          # Defaults to daily_note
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
    noteType: NoteType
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
    documentationStatus: DocumentationStatus
    appointmentId: ID
    caseId: ID
  }

  input EncounterFilters {
    patientId: ID
    status: EncounterStatus
    encounterClass: EncounterClass
    noteType: NoteType
    locationId: ID
    caseId: ID
    clinicianId: ID
    documentationStatus: DocumentationStatus
    startDate: String  # ISO 8601 date
    endDate: String    # ISO 8601 date
    limit: Int
  }

  input CancelEncounterInput {
    reason: CancellationReason!
    notes: String
  }

  input AddAmendmentInput {
    reason: String!
    content: String!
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
    Get all open encounters for current clinician (in_progress or needs_documentation)
    For the encounter switcher UI
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    myOpenEncounters: [Encounter!]!

    """
    Get encounters needing documentation, optionally filtered by clinician
    For the documentation dashboard
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    encountersNeedingDocumentation(clinicianId: ID, startDate: String, endDate: String): [Encounter!]!

    """
    Count of incomplete encounters for current user (for dashboard badge)
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    incompleteEncountersCount: Int!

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

    # ============================================
    # Encounter Lifecycle Mutations (enc2-001)
    # ============================================

    """
    Start a new encounter for a patient (or transition planned/arrived to in_progress)
    Sets periodStart to NOW(), status to in_progress
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    startEncounter(input: CreateEncounterInput!): Encounter!

    """
    End the encounter session (patient leaving, documentation not complete)
    Transitions from in_progress to needs_documentation
    Sets periodEnd to NOW()
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    endEncounterSession(id: ID!): Encounter!

    """
    Sign the encounter documentation
    Sets documentation_status to 'signed', records signer and timestamp
    Requires: CLINICIAN (must be the clinician who created the encounter)
    """
    signEncounterDocumentation(id: ID!): Encounter!

    """
    Complete the encounter (after signing)
    Validates documentation is signed, transitions to completed
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    completeEncounter(id: ID!): Encounter!

    """
    Cancel an encounter
    Records reason, notes, timestamp, and who cancelled
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    cancelEncounter(id: ID!, input: CancelEncounterInput!): Encounter!

    """
    Add an amendment to a completed encounter
    HIPAA requirement: Amendments are additive only, original content is preserved
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    addAmendment(id: ID!, input: AddAmendmentInput!): Encounter!

    # ============================================
    # AI-Assisted Documentation Mutations (enc3-004)
    # ============================================

    """
    Generate SOAP note content using AI from clinician's quick notes
    Returns generated sections for review - NOT automatically saved
    Clinician reviews, edits, then uses updateEncounter to save
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    generateSoapNote(encounterId: ID!, quickNotes: String!): GeneratedSoapNote!
  }

  # ============================================
  # AI-Generated SOAP Note Response (enc3-004)
  # ============================================

  """
  Generated SOAP note content from AI
  NOT saved to encounter - clinician reviews and edits first
  """
  type GeneratedSoapNote {
    """Generated subjective section (patient's reported symptoms/concerns)"""
    subjective: String!
    """Generated objective section (measurable findings, ROM, strength)"""
    objective: String!
    """Generated assessment section (clinical interpretation, progress)"""
    assessment: String!
    """Generated plan section (treatment plan, HEP, next steps)"""
    plan: String!
    """Metadata about the generation"""
    metadata: GenerationMetadata!
  }

  """Metadata about the AI generation"""
  type GenerationMetadata {
    """AI model used for generation"""
    model: String
    """Token usage for billing tracking"""
    tokensUsed: Int
    """Time to generate in milliseconds"""
    generationTimeMs: Int
    """Request ID for debugging/support"""
    requestId: String
  }
`;
