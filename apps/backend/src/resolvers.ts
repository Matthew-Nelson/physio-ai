/**
 * Integrated GraphQL Resolvers
 *
 * Combines resolvers from all modular domains.
 * This replaces resolvers-mvp.ts with a cleaner, modular approach.
 */

import { organizationResolvers } from './domains/organizations';
import { appointmentResolvers } from './domains/appointments';
import { auditResolvers } from './domains/audit';
import { authResolvers } from './domains/auth';
import { patientResolvers } from './domains/patients';
import { caseResolvers } from './domains/cases';
import { encounterResolvers, encounterFieldResolvers } from './domains/encounters';
import { locationResolvers } from './domains/locations';
import { exerciseResolvers } from './domains/exercises';
import { exercisePrescriptionResolvers } from './domains/exercise-prescriptions';
import { allergyIntoleranceResolvers } from './domains/allergy-intolerances';
import { medicationResolvers } from './domains/medications';
// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
// import { romSessionResolvers } from './domains/rom-sessions';
// import { romKeyframeResolvers } from './domains/rom-keyframes';

import { FieldResolvers } from './domains/shared/field-resolver-helpers';

/**
 * Base resolvers for core types
 * Field resolvers for User.organization relationship
 */
const baseResolvers = {
  User: {
    /**
     * Resolve organization for a user
     * Uses DataLoader for batching and caching
     */
    organization: FieldResolvers.organization('organizationId'),

    /**
     * Map snake_case database fields to camelCase GraphQL fields
     * Note: DataLoader (user-loader.ts) now returns firstName/lastName directly,
     * but we keep these resolvers for backwards compatibility with direct DB queries.
     * Uses nullish coalescing with fallback values to handle null/undefined gracefully.
     */
    firstName: (parent: any) => parent.first_name ?? parent.firstName ?? 'Unknown',
    lastName: (parent: any) => parent.last_name ?? parent.lastName ?? '',
  },
};

/**
 * Merge all resolvers together
 * Combines Query and Mutation resolvers from all domains
 */
export const resolvers = {
  // Type resolvers
  User: {
    ...baseResolvers.User,
  },
  Patient: {
    ...patientResolvers.Patient,
  },
  Appointment: {
    ...appointmentResolvers.Appointment,
  },
  Case: {
    ...caseResolvers.Case,
  },
  Encounter: {
    ...encounterFieldResolvers.Encounter,
  },
  Exercise: {
    ...exerciseResolvers.Exercise,
  },
  ExercisePrescription: {
    ...exercisePrescriptionResolvers.ExercisePrescription,
  },
  PrescribedExercise: {
    ...exercisePrescriptionResolvers.PrescribedExercise,
  },
  AllergyIntolerance: {
    ...allergyIntoleranceResolvers.AllergyIntolerance,
  },
  Medication: {
    ...medicationResolvers.Medication,
  },
  // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
  // ROMSession: {
  //   ...romSessionResolvers.ROMSession,
  // },

  // Query resolvers (merged from all domains)
  Query: {
    ...organizationResolvers.Query,
    ...appointmentResolvers.Query,
    ...auditResolvers.Query,
    ...authResolvers.Query,
    ...patientResolvers.Query,
    ...caseResolvers.Query,
    ...encounterResolvers.Query,
    ...locationResolvers.Query,
    ...exerciseResolvers.Query,
    ...exercisePrescriptionResolvers.Query,
    ...allergyIntoleranceResolvers.Query,
    ...medicationResolvers.Query,
    // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    // ...romSessionResolvers.Query,
    // ...romKeyframeResolvers.Query,
  },

  // Mutation resolvers (merged from all domains)
  Mutation: {
    ...organizationResolvers.Mutation,
    ...appointmentResolvers.Mutation,
    ...authResolvers.Mutation,
    ...patientResolvers.Mutation,
    ...caseResolvers.Mutation,
    ...encounterResolvers.Mutation,
    ...locationResolvers.Mutation,
    ...exerciseResolvers.Mutation,
    ...exercisePrescriptionResolvers.Mutation,
    ...allergyIntoleranceResolvers.Mutation,
    ...medicationResolvers.Mutation,
    // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    // ...romSessionResolvers.Mutation,
    // ...romKeyframeResolvers.Mutation,
  },
};
