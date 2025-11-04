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
import { exerciseResolvers } from './domains/exercises';
import { exercisePrescriptionResolvers } from './domains/exercise-prescriptions';
import { romSessionResolvers } from './domains/rom-sessions';
import { romKeyframeResolvers } from './domains/rom-keyframes';

/**
 * Base resolvers for core types
 * Field resolvers for User.organization relationship
 */
const baseResolvers = {
  User: {
    /**
     * Resolve organization for a user
     */
    organization: async (parent: { organizationId: string }, _args: unknown, context: { dataloaders?: { organizationLoader?: { load: (id: string) => Promise<unknown> } } }) => {
      if (!parent.organizationId) return null;

      // Use DataLoader if available for batching
      if (context.dataloaders?.organizationLoader) {
        return context.dataloaders.organizationLoader.load(parent.organizationId);
      }

      // Fallback: direct query (will be replaced with DataLoader integration)
      const { query } = await import('./database/db');
      const result = await query(
        'SELECT * FROM organizations WHERE id = $1',
        [parent.organizationId]
      );

      if (!result.rows[0]) return null;

      const row = result.rows[0];
      return {
        id: row.id,
        name: row.name,
        type: row.type,
        hipaaAgreed: row.hipaa_agreed,
        hipaaAgreedDate: row.hipaa_agreed_date?.toISOString(),
        createdAt: row.created_at?.toISOString(),
        updatedAt: row.updated_at?.toISOString(),
      };
    },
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
  Case: {
    ...caseResolvers.Case,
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
  ROMSession: {
    ...romSessionResolvers.ROMSession,
  },

  // Query resolvers (merged from all domains)
  Query: {
    ...organizationResolvers.Query,
    ...appointmentResolvers.Query,
    ...auditResolvers.Query,
    ...authResolvers.Query,
    ...patientResolvers.Query,
    ...caseResolvers.Query,
    ...exerciseResolvers.Query,
    ...exercisePrescriptionResolvers.Query,
    ...romSessionResolvers.Query,
    ...romKeyframeResolvers.Query,
  },

  // Mutation resolvers (merged from all domains)
  Mutation: {
    ...organizationResolvers.Mutation,
    ...appointmentResolvers.Mutation,
    ...authResolvers.Mutation,
    ...patientResolvers.Mutation,
    ...caseResolvers.Mutation,
    ...exerciseResolvers.Mutation,
    ...exercisePrescriptionResolvers.Mutation,
    ...romSessionResolvers.Mutation,
    ...romKeyframeResolvers.Mutation,
  },
};
