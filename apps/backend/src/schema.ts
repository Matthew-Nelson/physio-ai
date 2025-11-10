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
import { exerciseSchema } from './domains/exercises';
import { exercisePrescriptionSchema } from './domains/exercise-prescriptions';
import { allergyIntoleranceSchema } from './domains/allergy-intolerances';
import { medicationSchema } from './domains/medications';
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
    name: String!
    role: UserRole!
    organizationId: ID!
    organization: Organization

    # Professional info (for clinicians)
    licenseNumber: String
    licenseState: String
    licenseExpiry: String
    npi: String
    specialization: String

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
  exerciseSchema,
  exercisePrescriptionSchema,
  allergyIntoleranceSchema,
  medicationSchema,
  // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments
  // Re-enable in Week 11 after implementing new observations domain
  // romSessionSchema,
  // romKeyframeSchema,
];
