/**
 * Exercise Prescription GraphQL Schema
 *
 * Defines types, queries, and mutations for exercise prescriptions.
 */

export const exercisePrescriptionSchema = `#graphql
  # ============================================
  # Exercise Prescription Types
  # ============================================

  type ExercisePrescription {
    id: ID!
    organizationId: ID!
    patientId: ID!
    patient: Patient
    clinicianId: ID!
    clinician: User
    caseId: ID
    case: Case

    # Prescription details
    prescriptionName: String!
    startDate: String!
    endDate: String
    status: PrescriptionStatus!
    frequencyPerWeek: Int!
    notes: String

    # Prescribed exercises
    prescribedExercises: [PrescribedExercise!]!

    # Audit
    createdAt: String!
    updatedAt: String!
  }

  enum PrescriptionStatus {
    ACTIVE
    COMPLETED
    CANCELLED
  }

  type PrescribedExercise {
    id: ID!
    prescriptionId: ID!
    prescription: ExercisePrescription
    exerciseId: ID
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

    # Clinician notes
    clinicianNotes: String
    progressionNotes: String

    # Order
    orderIndex: Int!

    # Audit
    createdAt: String!
    updatedAt: String!
    createdBy: ID!
    updatedBy: ID
  }

  enum ExerciseIntensity {
    LOW
    MODERATE
    HIGH
  }

  # ============================================
  # Input Types
  # ============================================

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

    # Free-form exercise
    customExerciseName: String
    customExerciseDescription: String
    customExerciseInstructions: [String!]

    # Parameters
    sets: Int
    reps: Int
    durationSeconds: Int
    restSeconds: Int
    intensity: ExerciseIntensity

    # Notes
    clinicianNotes: String
    progressionNotes: String

    # Order
    orderIndex: Int!
  }

  input UpdatePrescribedExerciseInput {
    exerciseId: ID

    # Free-form exercise
    customExerciseName: String
    customExerciseDescription: String
    customExerciseInstructions: [String!]

    # Parameters
    sets: Int
    reps: Int
    durationSeconds: Int
    restSeconds: Int
    intensity: ExerciseIntensity

    # Notes
    clinicianNotes: String
    progressionNotes: String

    # Order
    orderIndex: Int
  }

  # ============================================
  # Queries
  # ============================================

  extend type Query {
    # Get a single prescription
    exercisePrescription(id: ID!): ExercisePrescription

    # List prescriptions with filters
    exercisePrescriptions(
      patientId: ID
      status: PrescriptionStatus
    ): [ExercisePrescription!]!

    # Patient portal - get my active prescriptions
    myExercisePrescriptions: [ExercisePrescription!]!

    # Get a single prescribed exercise
    prescribedExercise(id: ID!): PrescribedExercise

    # List prescribed exercises by prescription
    prescribedExercises(prescriptionId: ID!): [PrescribedExercise!]!
  }

  # ============================================
  # Mutations
  # ============================================

  extend type Mutation {
    # Prescription management
    createExercisePrescription(input: CreateExercisePrescriptionInput!): ExercisePrescription!
    updateExercisePrescription(id: ID!, input: UpdateExercisePrescriptionInput!): ExercisePrescription!
    cancelExercisePrescription(id: ID!): ExercisePrescription!
    completeExercisePrescription(id: ID!): ExercisePrescription!
    deleteExercisePrescription(id: ID!): Boolean!

    # Prescribed exercise management
    addPrescribedExercise(input: AddPrescribedExerciseInput!): PrescribedExercise!
    updatePrescribedExercise(id: ID!, input: UpdatePrescribedExerciseInput!): PrescribedExercise!
    removePrescribedExercise(id: ID!): Boolean!
  }
`;
