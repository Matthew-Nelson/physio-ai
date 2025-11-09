/**
 * Appointment GraphQL Schema
 *
 * GraphQL type definitions for the appointments domain.
 */

export const appointmentSchema = `#graphql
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
    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    # Link to ROM session
    # romSessionId: ID
    # romSession: ROMSession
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

  extend type Query {
    appointment(id: ID!): Appointment
    appointments(patientId: ID, clinicianId: ID, status: AppointmentStatus): [Appointment!]!
    myAppointments: [Appointment!]!
    upcomingAppointments(clinicianId: ID): [Appointment!]!
  }

  extend type Mutation {
    createAppointment(input: CreateAppointmentInput!): Appointment!
    updateAppointment(id: ID!, input: UpdateAppointmentInput!): Appointment!
    cancelAppointment(id: ID!, reason: String!): Appointment!
  }

  input CreateAppointmentInput {
    patientId: ID!
    caseId: ID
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
`;
