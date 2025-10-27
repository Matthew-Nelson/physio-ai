export const typeDefs = `#graphql
  # ============================================
  # PhysioAI MVP GraphQL Schema
  # Matches simplified 10-table database structure
  # ============================================

  # ============================================
  # Core Types
  # ============================================

  type User {
    id: ID!
    email: String!
    name: String!
    role: UserRole!
    organizationId: ID!
    organization: Organization

    # Professional info (for clinicians)
    licenseNumber: String
    licenseState: String
    licenseExpiry: String

    # Security
    mfaEnabled: Boolean!
    lastLogin: String
    isActive: Boolean!

    # HIPAA training
    hipaaTrainingCompleted: Boolean!
    hipaaTrainingDate: String

    # Audit
    createdAt: String!
    updatedAt: String!
  }

  enum UserRole {
    CLINICIAN
    CLINIC_ADMIN
    PATIENT
  }

  type Organization {
    id: ID!
    name: String!
    type: OrganizationType!
    email: String
    phone: String

    # HIPAA agreement
    hipaaAgreed: Boolean!
    hipaaAgreedDate: String
    hipaaAgreedBy: ID

    createdAt: String!
    updatedAt: String!
  }

  enum OrganizationType {
    SOLO
    SMALL_CLINIC
    LARGE_CLINIC
  }

  # ============================================
  # Case Types (Episodes of Care)
  # ============================================

  type Case {
    id: ID!
    caseNumber: String
    patientId: ID!
    patient: Patient
    diagnosis: String!
    icd10Code: String
    chiefComplaint: String
    injuryDate: String

    # Status & Timeline
    status: CaseStatus!
    startDate: String!
    endDate: String
    expectedDurationWeeks: Int

    # Goals & Outcomes
    patientGoals: String
    functionalGoals: String
    dischargeSummary: String
    outcomeStatus: String

    # Assignment
    assignedClinicianId: ID
    assignedClinician: User
    organizationId: ID!

    # Insurance
    insuranceAuthorization: String
    authorizedVisits: Int
    visitsUsed: Int
    insuranceCaseId: String

    # Related data
    appointments: [Appointment!]
    romSessions: [ROMSession!]
    exercisePrescriptions: [ExercisePrescription!]

    # Audit
    createdAt: String!
    updatedAt: String!
    createdBy: ID!
    closedBy: ID
    closedAt: String
  }

  enum CaseStatus {
    ACTIVE
    CLOSED
    ON_HOLD
  }

  # ============================================
  # Patient Types
  # ============================================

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

    # Related data
    cases: [Case!]
    activeCases: [Case!]  # Only ACTIVE cases
    romSessions: [ROMSession!]
    exercisePrescriptions: [ExercisePrescription!]
    appointments: [Appointment!]

    # Audit
    createdAt: String!
    updatedAt: String!
    createdBy: ID!
    updatedBy: ID
  }

  # ============================================
  # ROM Assessment Types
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

    # ML analysis (JSON)
    keypoints: JSON
    mlAnalysis: JSON

    # Keyframe data (NEW - encrypted pose data)
    hasKeyframes: Boolean!
    keyframeCount: Int!
    keyframes: ROMKeyframes  # Link to encrypted keyframe data

    # SOAP notes (embedded)
    subjective: String
    objective: String
    assessment: String
    plan: String

    # Audit
    createdAt: String!
    createdBy: ID!
  }

  # ============================================
  # ROM Keyframes Types (HIPAA-Compliant Storage)
  # ============================================

  type ROMKeyframes {
    id: ID!
    organizationId: ID!
    romSessionId: ID!

    # Encrypted data (client-side AES-256-GCM)
    encryptedPayload: JSON!

    # Metadata (unencrypted for querying)
    frameCount: Int!
    durationMs: Int!
    movementType: String!

    # Summary statistics (unencrypted for display)
    peakAngle: Float
    avgConfidence: Float
    qualityScore: String

    # Encryption metadata
    encryptionVersion: String!
    encryptionKeyId: ID

    # Audit
    createdAt: String!
    createdBy: ID!
    updatedAt: String!
    updatedBy: ID
  }

  # ============================================
  # Exercise Prescription Types
  # ============================================

  type Exercise {
    id: ID!
    name: String!
    description: String

    # Categorization
    category: ExerciseCategory!
    joint: String
    movement: String
    movementType: MovementType
    bodyPart: String!
    difficultyLevel: DifficultyLevel!
    equipmentNeeded: [String!]

    # Instructions (text-based for MVP)
    instructions: [String!]!
    precautions: [String!]
    contraindications: [String!]

    # Duration
    durationMinutes: Int

    # Ownership (shared vs organization-specific)
    organizationId: ID  # NULL = shared library
    isShared: Boolean!
    createdBy: ID!

    createdAt: String!
    updatedAt: String!
  }

  enum ExerciseCategory {
    strength
    flexibility
    balance
    cardio
    other
  }

  enum MovementType {
    single_joint
    compound
    functional
  }

  enum DifficultyLevel {
    beginner
    intermediate
    advanced
  }

  type ExercisePrescription {
    id: ID!
    patientId: ID!
    patient: Patient
    clinicianId: ID!
    clinician: User
    caseId: ID
    case: Case
    organizationId: ID!

    # Prescription info
    prescriptionName: String!
    startDate: String!
    endDate: String
    status: PrescriptionStatus!
    frequencyPerWeek: Int!
    notes: String

    # Prescribed exercises (items in this prescription)
    prescribedExercises: [PrescribedExercise!]!

    # Audit
    createdAt: String!
    updatedAt: String!
  }

  enum PrescriptionStatus {
    active
    completed
    cancelled
  }

  type PrescribedExercise {
    id: ID!
    prescriptionId: ID!
    prescription: ExercisePrescription
    exerciseId: ID  # NULL for free-form exercises
    exercise: Exercise

    # Free-form exercise details (when exerciseId is NULL)
    customExerciseName: String
    customExerciseDescription: String
    customExerciseInstructions: [String!]

    # Prescription parameters
    sets: Int
    reps: Int
    durationSeconds: Int
    restSeconds: Int
    intensity: ExerciseIntensity

    # Clinician notes for this specific patient
    clinicianNotes: String
    progressionNotes: String
    orderIndex: Int!

    # Sessions (patient logs)
    sessions: [ExerciseSession!]!

    createdAt: String!
  }

  enum ExerciseIntensity {
    low
    moderate
    high
  }

  type ExerciseSession {
    id: ID!
    prescribedExerciseId: ID!
    prescribedExercise: PrescribedExercise
    patientId: ID!
    patient: Patient
    organizationId: ID!

    # Session data
    sessionDate: String!
    completed: Boolean!

    # Optional detailed tracking
    setsCompleted: Int
    repsCompleted: Int
    durationCompletedSeconds: Int
    painLevel: Int  # 1-10 scale
    perceivedExertion: Int  # Borg RPE: 6-20 scale
    notes: String

    completedAt: String!
  }

  type ExerciseProgress {
    id: ID!
    prescribedExerciseId: ID!
    prescribedExercise: PrescribedExercise
    patientId: ID!
    patient: Patient
    organizationId: ID!

    # Week tracking
    weekNumber: Int!
    weekStartDate: String!
    adherencePercentage: Float!
    averagePainLevel: Float
    averagePerceivedExertion: Float
    improvementsNoted: [String!]
    concernsRaised: [String!]

    createdAt: String!
  }

  # Legacy ExerciseLog type (kept for backward compatibility)
  type ExerciseLog {
    id: ID!
    prescriptionId: ID!
    prescription: ExercisePrescription
    patientId: ID!

    # What was done
    completedAt: String!
    scheduledDate: String
    setsCompleted: Int
    repsCompleted: Int
    durationSeconds: Int

    # Feedback
    painLevel: Int
    difficultyLevel: Int
    notes: String

    # Video (Phase 3)
    videoUrl: String
    videoAnalysis: JSON

    # Logged by
    loggedBy: ID!
    organizationId: ID!
  }

  # ============================================
  # Appointment Types
  # ============================================

  type Appointment {
    id: ID!
    patientId: ID!
    patient: Patient
    clinicianId: ID!
    clinician: User
    organizationId: ID!
    caseId: ID
    case: Case

    # When
    scheduledStart: String!
    scheduledEnd: String!
    actualStart: String
    actualEnd: String

    # What
    appointmentType: String!
    status: AppointmentStatus!
    notes: String
    cancellationReason: String

    # Link to ROM session
    romSessionId: ID
    romSession: ROMSession

    createdAt: String!
    updatedAt: String!
  }

  enum AppointmentStatus {
    SCHEDULED
    CONFIRMED
    IN_PROGRESS
    COMPLETED
    CANCELLED
    NO_SHOW
  }

  # ============================================
  # Audit Log Types (for compliance dashboard)
  # ============================================

  type AuditLog {
    id: ID!
    timestamp: String!

    # Who
    userId: ID!
    userRole: String!
    userEmail: String!

    # What
    action: String!
    resourceType: String!
    resourceId: ID

    # Context
    organizationId: ID!
    containsPhi: Boolean!
    status: String!
    errorMessage: String

    # Technical
    ipAddress: String
    userAgent: String
    requestId: String

    # Integrity
    hash: String!
    previousHash: String
    riskLevel: String!
  }

  # ============================================
  # Queries
  # ============================================

  type Query {
    # Authentication
    me: User

    # Patients
    patient(id: ID!): Patient
    patients(organizationId: ID): [Patient!]!
    myPatientProfile: Patient  # For patient portal

    # Cases (Episodes of Care)
    case(id: ID!): Case
    cases(patientId: ID, status: CaseStatus): [Case!]!
    activeCases(patientId: ID): [Case!]!  # Shortcut for active cases
    myCases: [Case!]!  # For patient portal

    # ROM Sessions
    romSession(id: ID!): ROMSession
    romSessions(patientId: ID, clinicianId: ID): [ROMSession!]!

    # Exercises
    exercise(id: ID!): Exercise
    exercises(
      organizationId: ID
      category: ExerciseCategory
      joint: String
      bodyPart: String
      difficultyLevel: DifficultyLevel
      includeShared: Boolean
    ): [Exercise!]!
    sharedExercises(
      category: ExerciseCategory
      joint: String
      bodyPart: String
      difficultyLevel: DifficultyLevel
    ): [Exercise!]!

    # Exercise Prescriptions
    exercisePrescription(id: ID!): ExercisePrescription
    exercisePrescriptions(patientId: ID, status: PrescriptionStatus): [ExercisePrescription!]!
    myExercisePrescriptions: [ExercisePrescription!]!  # For patient portal

    # Prescribed Exercises
    prescribedExercise(id: ID!): PrescribedExercise
    prescribedExercises(prescriptionId: ID!): [PrescribedExercise!]!

    # Exercise Sessions (Patient Logs)
    exerciseSession(id: ID!): ExerciseSession
    exerciseSessions(prescribedExerciseId: ID, patientId: ID): [ExerciseSession!]!

    # Exercise Progress
    exerciseProgress(prescribedExerciseId: ID!, patientId: ID!): [ExerciseProgress!]!

    # Exercise Logs (legacy - for backward compatibility)
    exerciseLogs(prescriptionId: ID, patientId: ID): [ExerciseLog!]!

    # Appointments
    appointment(id: ID!): Appointment
    appointments(patientId: ID, clinicianId: ID, status: AppointmentStatus): [Appointment!]!
    myAppointments: [Appointment!]!  # For patient portal
    upcomingAppointments(clinicianId: ID): [Appointment!]!

    # Audit Logs (HIPAA compliance)
    auditLogs(
      userId: ID
      action: String
      resourceType: String
      containsPhi: Boolean
      riskLevel: String
      startDate: String
      endDate: String
      limit: Int
    ): [AuditLog!]!
  }

  # ============================================
  # Mutations
  # ============================================

  type Mutation {
    # ========== Authentication ==========
    authenticate(email: String!, password: String!): AuthResult!
    refreshToken(refreshToken: String!): AuthResult!
    logout: Boolean!
    changePassword(currentPassword: String!, newPassword: String!): Boolean!

    # ========== User Management ==========
    createUser(input: CreateUserInput!): User!
    updateUser(id: ID!, input: UpdateUserInput!): User!
    deactivateUser(id: ID!): Boolean!

    # ========== Patient Management ==========
    createPatient(input: CreatePatientInput!): Patient!
    updatePatient(id: ID!, input: UpdatePatientInput!): Patient!
    invitePatientToPortal(patientId: ID!, email: String!): Boolean!  # Phase 1.5

    # ========== Case Management (Episodes of Care) ==========
    createCase(input: CreateCaseInput!): Case!
    updateCase(id: ID!, input: UpdateCaseInput!): Case!
    closeCase(id: ID!, dischargeSummary: String!, outcomeStatus: String): Case!

    # ========== ROM Sessions ==========
    createROMSession(input: CreateROMSessionInput!): ROMSession!
    updateROMSession(id: ID!, input: UpdateROMSessionInput!): ROMSession!

    # ========== ROM Keyframes (Encrypted Pose Data) ==========
    createROMKeyframes(input: CreateROMKeyframesInput!): ROMKeyframes!

    # ========== Exercise Management ==========
    createExercise(input: CreateExerciseInput!): Exercise!
    updateExercise(id: ID!, input: UpdateExerciseInput!): Exercise!
    deleteExercise(id: ID!): Boolean!

    # ========== Exercise Prescriptions ==========
    createExercisePrescription(input: CreateExercisePrescriptionInput!): ExercisePrescription!
    updateExercisePrescription(id: ID!, input: UpdateExercisePrescriptionInput!): ExercisePrescription!
    cancelExercisePrescription(id: ID!): ExercisePrescription!
    completeExercisePrescription(id: ID!): ExercisePrescription!
    deleteExercisePrescription(id: ID!): Boolean!

    # ========== Prescribed Exercises ==========
    addPrescribedExercise(input: AddPrescribedExerciseInput!): PrescribedExercise!
    updatePrescribedExercise(id: ID!, input: UpdatePrescribedExerciseInput!): PrescribedExercise!
    removePrescribedExercise(id: ID!): Boolean!

    # ========== Exercise Sessions (Patient Logs) ==========
    logExerciseSession(input: LogExerciseSessionInput!): ExerciseSession!
    updateExerciseSession(id: ID!, input: UpdateExerciseSessionInput!): ExerciseSession!

    # ========== Exercise Logs (Legacy - for backward compatibility) ==========
    logExerciseCompletion(input: LogExerciseInput!): ExerciseLog!

    # ========== Appointments ==========
    createAppointment(input: CreateAppointmentInput!): Appointment!
    updateAppointment(id: ID!, input: UpdateAppointmentInput!): Appointment!
    cancelAppointment(id: ID!, reason: String!): Appointment!
  }

  # ============================================
  # Authentication
  # ============================================

  type AuthResult {
    user: User!
    token: String!
    refreshToken: String!
    expiresIn: Int!
  }

  # ============================================
  # Input Types
  # ============================================

  input CreateUserInput {
    email: String!
    password: String!
    name: String!
    role: UserRole!
    organizationId: ID!
    licenseNumber: String
    licenseState: String
    licenseExpiry: String
  }

  input UpdateUserInput {
    email: String
    name: String
    licenseNumber: String
    licenseState: String
    licenseExpiry: String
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

  input CreateCaseInput {
    patientId: ID!
    diagnosis: String!
    icd10Code: String
    chiefComplaint: String
    injuryDate: String
    startDate: String!
    expectedDurationWeeks: Int
    patientGoals: String
    functionalGoals: String
    assignedClinicianId: ID
    insuranceAuthorization: String
    authorizedVisits: Int
    insuranceCaseId: String
  }

  input UpdateCaseInput {
    diagnosis: String
    icd10Code: String
    chiefComplaint: String
    injuryDate: String
    expectedDurationWeeks: Int
    patientGoals: String
    functionalGoals: String
    assignedClinicianId: ID
    status: CaseStatus
    insuranceAuthorization: String
    authorizedVisits: Int
    visitsUsed: Int
  }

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
    subjective: String
    objective: String
    assessment: String
    plan: String
  }

  input CreateROMKeyframesInput {
    romSessionId: ID!

    # Encrypted payload (client-side encrypted)
    encryptedPayload: JSON!

    # Metadata
    frameCount: Int!
    durationMs: Int!
    movementType: String!

    # Summary stats
    peakAngle: Float!
    avgConfidence: Float!
    qualityScore: String!

    # Encryption info
    encryptionVersion: String!
  }

  input CreateExerciseInput {
    name: String!
    description: String
    category: ExerciseCategory!
    joint: String
    movement: String
    movementType: MovementType
    bodyPart: String!
    difficultyLevel: DifficultyLevel!
    equipmentNeeded: [String!]
    instructions: [String!]!
    precautions: [String!]
    contraindications: [String!]
    durationMinutes: Int
    isShared: Boolean
  }

  input UpdateExerciseInput {
    name: String
    description: String
    category: ExerciseCategory
    joint: String
    movement: String
    movementType: MovementType
    bodyPart: String
    difficultyLevel: DifficultyLevel
    equipmentNeeded: [String!]
    instructions: [String!]
    precautions: [String!]
    contraindications: [String!]
    durationMinutes: Int
  }

  input CreateExercisePrescriptionInput {
    patientId: ID!
    caseId: ID
    prescriptionName: String!
    startDate: String!
    endDate: String
    frequencyPerWeek: Int!
    notes: String
  }

  input UpdateExercisePrescriptionInput {
    prescriptionName: String
    endDate: String
    frequencyPerWeek: Int
    notes: String
    status: PrescriptionStatus
  }

  input AddPrescribedExerciseInput {
    prescriptionId: ID!
    exerciseId: ID
    # Free-form exercise (when exerciseId is NULL)
    customExerciseName: String
    customExerciseDescription: String
    customExerciseInstructions: [String!]
    # Prescription parameters
    sets: Int
    reps: Int
    durationSeconds: Int
    restSeconds: Int
    intensity: ExerciseIntensity
    clinicianNotes: String
    progressionNotes: String
    orderIndex: Int!
  }

  input UpdatePrescribedExerciseInput {
    sets: Int
    reps: Int
    durationSeconds: Int
    restSeconds: Int
    intensity: ExerciseIntensity
    clinicianNotes: String
    progressionNotes: String
    orderIndex: Int
  }

  input LogExerciseSessionInput {
    prescribedExerciseId: ID!
    sessionDate: String!
    completed: Boolean!
    setsCompleted: Int
    repsCompleted: Int
    durationCompletedSeconds: Int
    painLevel: Int  # 1-10
    perceivedExertion: Int  # Borg RPE: 6-20
    notes: String
  }

  input UpdateExerciseSessionInput {
    completed: Boolean
    setsCompleted: Int
    repsCompleted: Int
    durationCompletedSeconds: Int
    painLevel: Int
    perceivedExertion: Int
    notes: String
  }

  # Legacy input (for backward compatibility)
  input LogExerciseInput {
    prescriptionId: ID!
    setsCompleted: Int
    repsCompleted: Int
    durationSeconds: Int
    painLevel: Int
    difficultyLevel: Int
    notes: String
    scheduledDate: String
  }

  input CreateAppointmentInput {
    patientId: ID!
    caseId: ID  # Link to episode of care
    scheduledStart: String!
    scheduledEnd: String!
    appointmentType: String!
    notes: String
  }

  input UpdateAppointmentInput {
    scheduledStart: String
    scheduledEnd: String
    status: AppointmentStatus
    notes: String
    actualStart: String
    actualEnd: String
  }

  # ============================================
  # Scalar Types
  # ============================================

  scalar JSON
`;

