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
  # Exercise Prescription Types
  # ============================================

  type Exercise {
    id: ID!
    name: String!
    description: String

    # Media
    videoUrl: String
    thumbnailUrl: String
    demoImageUrls: [String!]

    # Instructions
    instructions: String!

    # Categorization
    bodyPart: String!
    exerciseType: String
    difficultyLevel: String
    equipmentNeeded: [String!]

    # Defaults
    defaultSets: Int
    defaultReps: Int
    defaultDurationSeconds: Int
    defaultFrequency: String

    # Search
    tags: [String!]

    # Ownership
    organizationId: ID
    isPublic: Boolean!

    createdAt: String!
    updatedAt: String!
  }

  type ExercisePrescription {
    id: ID!
    patientId: ID!
    patient: Patient
    exerciseId: ID!
    exercise: Exercise
    clinicianId: ID!
    clinician: User

    # Prescription details
    sets: Int!
    reps: Int
    durationSeconds: Int
    frequency: String!

    # Schedule
    startDate: String!
    endDate: String

    # Instructions
    specialInstructions: String
    precautions: String

    # Status
    isActive: Boolean!
    discontinuedReason: String
    discontinuedAt: String
    discontinuedBy: ID

    # Compliance (from exercise_logs)
    logs: [ExerciseLog!]

    # Audit
    createdAt: String!
    updatedAt: String!
    organizationId: ID!
  }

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

    # ROM Sessions
    romSession(id: ID!): ROMSession
    romSessions(patientId: ID, clinicianId: ID): [ROMSession!]!

    # Exercises
    exercise(id: ID!): Exercise
    exercises(bodyPart: String, tags: [String!]): [Exercise!]!
    publicExercises(bodyPart: String): [Exercise!]!

    # Exercise Prescriptions
    exercisePrescription(id: ID!): ExercisePrescription
    exercisePrescriptions(patientId: ID, isActive: Boolean): [ExercisePrescription!]!
    myExercisePrescriptions: [ExercisePrescription!]!  # For patient portal

    # Exercise Logs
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

    # ========== ROM Sessions ==========
    createROMSession(input: CreateROMSessionInput!): ROMSession!
    updateROMSession(id: ID!, input: UpdateROMSessionInput!): ROMSession!

    # ========== Exercise Management ==========
    createExercise(input: CreateExerciseInput!): Exercise!
    updateExercise(id: ID!, input: UpdateExerciseInput!): Exercise!

    # ========== Exercise Prescriptions ==========
    createExercisePrescription(input: CreateExercisePrescriptionInput!): ExercisePrescription!
    updateExercisePrescription(id: ID!, input: UpdateExercisePrescriptionInput!): ExercisePrescription!
    discontinueExercisePrescription(id: ID!, reason: String!): ExercisePrescription!

    # ========== Exercise Logs (Patient Portal) ==========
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

  input CreateROMSessionInput {
    patientId: ID!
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

  input CreateExerciseInput {
    name: String!
    description: String
    videoUrl: String
    thumbnailUrl: String
    instructions: String!
    bodyPart: String!
    exerciseType: String
    difficultyLevel: String
    equipmentNeeded: [String!]
    defaultSets: Int
    defaultReps: Int
    defaultDurationSeconds: Int
    defaultFrequency: String
    tags: [String!]
    isPublic: Boolean
  }

  input UpdateExerciseInput {
    name: String
    description: String
    videoUrl: String
    instructions: String
    defaultSets: Int
    defaultReps: Int
    defaultFrequency: String
  }

  input CreateExercisePrescriptionInput {
    patientId: ID!
    exerciseId: ID!
    sets: Int!
    reps: Int
    durationSeconds: Int
    frequency: String!
    startDate: String
    endDate: String
    specialInstructions: String
    precautions: String
  }

  input UpdateExercisePrescriptionInput {
    sets: Int
    reps: Int
    frequency: String
    endDate: String
    specialInstructions: String
    precautions: String
  }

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

