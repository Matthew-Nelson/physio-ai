/**
 * Appointment GraphQL Schema
 *
 * GraphQL type definitions for the appointments domain.
 * Aligned with Migration 001 database schema.
 */

export const appointmentSchema = `#graphql
  type Appointment {
    id: ID!
    organizationId: ID!
    organization: Organization
    patientId: ID!
    patient: Patient
    clinicianId: ID!
    clinician: User

    # Appointment details
    appointmentDate: String!
    durationMinutes: Int!
    appointmentType: String

    # Status
    status: AppointmentStatus!

    # Notes
    reason: String
    notes: String

    # Linkage (appointment can be linked to encounter when completed)
    encounterId: ID
    encounter: Encounter

    # Audit
    createdAt: String!
    updatedAt: String!
    createdBy: ID!

    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    # Link to ROM session would be via encounter -> observations
  }

  enum AppointmentStatus {
    SCHEDULED
    CONFIRMED
    ARRIVED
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
    appointmentDate: String!
    durationMinutes: Int
    appointmentType: String
    reason: String
    notes: String
  }

  input UpdateAppointmentInput {
    appointmentDate: String
    durationMinutes: Int
    status: AppointmentStatus
    reason: String
    notes: String
    encounterId: ID
  }
`;
