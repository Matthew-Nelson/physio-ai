/**
 * Integrated GraphQL Schema
 *
 * Combines base types with modular domain schemas.
 * This replaces schema-mvp.ts with a cleaner, modular approach.
 */

import { organizationSchema } from './domains/organizations';
import { appointmentSchema } from './domains/appointments';
import { auditSchema } from './domains/audit';
import { authSchema } from './domains/auth';
import { patientSchema } from './domains/patients';
import { caseSchema } from './domains/cases';
import { encounterSchema } from './domains/encounters';
import { locationSchema } from './domains/locations';
import { exerciseSchema } from './domains/exercises';
import { exercisePrescriptionSchema } from './domains/exercise-prescriptions';
import { allergyIntoleranceSchema } from './domains/allergy-intolerances';
import { medicationSchema } from './domains/medications';
import { observationSchema } from './domains/observations';
import { mediaAttachmentSchema } from './domains/media-attachments';
// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
// import { romSessionSchema } from './domains/rom-sessions';
// import { romKeyframeSchema } from './domains/rom-keyframes';

/**
 * Base GraphQL schema with core types
 */
const baseSchema = `#graphql
  # Core User type
  type User {
    id: ID!
    email: String!
    firstName: String
    lastName: String
    role: UserRole!
    organizationId: ID!
    organization: Organization
    phone: String

    # Security
    mfaEnabled: Boolean!
    lastLogin: String
    isActive: Boolean!
    emailVerified: Boolean!

    # Audit
    createdAt: String!
    updatedAt: String!
  }

  enum UserRole {
    CLINICIAN
    CLINIC_ADMIN
    PATIENT
  }

  # Base Query and Mutation types (extended by domains)
  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }
`;

/**
 * Combined schema from all modules
 */
export const typeDefs = [
  baseSchema,
  organizationSchema,
  appointmentSchema,
  auditSchema,
  authSchema,
  patientSchema,
  caseSchema,
  encounterSchema,
  locationSchema,
  exerciseSchema,
  exercisePrescriptionSchema,
  allergyIntoleranceSchema,
  medicationSchema,
  observationSchema,
  mediaAttachmentSchema,
  // TEMP DISABLED (Migration 006): Old ROM tables replaced by observations + media_attachments
  // romSessionSchema,
  // romKeyframeSchema,
];
