/**
 * Patient Resolvers
 *
 * GraphQL resolvers for the patients domain.
 * Handles patient CRUD, search, and relationship resolution.
 */

import { patientRepository } from './patient.repository';
import { CreatePatientInput, UpdatePatientInput } from './patient.types';
import { CaseRepository } from '../cases/case.repository';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { FieldResolvers } from '../shared/field-resolver-helpers';
import {
  CreatePatientSchema,
  UpdatePatientSchema,
} from '@physio-ai/utils';

// Initialize case repository for field resolvers
const caseRepository = new CaseRepository();

type ResolverParent = Record<string, never>;

export const patientResolvers = {
  Patient: {
    /**
     * Resolve organization for patient
     */
    organization: FieldResolvers.organization(),

    /**
     * Resolve assigned clinician
     */
    assignedClinician: FieldResolvers.user('assignedClinicianId'),

    /**
     * Resolve user account (for patient portal)
     */
    user: FieldResolvers.user('userId'),

    /**
     * Resolve related cases (stub - will be implemented when Cases domain is migrated)
     */
    cases: async () => {
      // TODO: Implement when Cases domain is migrated
      return [];
    },

    /**
     * Resolve active cases only
     */
    activeCases: async (parent: any, _args: any, context: GuardContext) => {
      if (!parent.id || !context.user?.organization_id) {
        return [];
      }
      return await caseRepository.findActiveByPatient(
        parent.id,
        context.user.organization_id
      );
    },

    /**
     * Check if patient has any active cases (computed field)
     */
    hasActiveCases: async (parent: any, _args: any, context: GuardContext) => {
      if (!parent.id || !context.user?.organization_id) {
        return false;
      }
      const activeCases = await caseRepository.findActiveByPatient(
        parent.id,
        context.user.organization_id
      );
      return activeCases.length > 0;
    },

    // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    /**
     * Resolve ROM sessions (stub - will be implemented when ROM domain is migrated)
     */
    // romSessions: async () => {
    //   // TODO: Implement when ROM Sessions domain is migrated
    //   return [];
    // },

    /**
     * Resolve exercise prescriptions (stub - will be implemented when Exercises domain is migrated)
     */
    exercisePrescriptions: async () => {
      // TODO: Implement when Exercise Prescriptions domain is migrated
      return [];
    },
  },

  Query: {
    /**
     * Get single patient by ID
     */
    patient: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const patient = await patientRepository.findByIdOrFail(id, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logAccess(user, ResourceType.PATIENT, id, AuditAction.VIEW);
      }

      return patient;
    },

    /**
     * Get all patients for organization
     * Staff only
     */
    patients: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const patients = await patientRepository.findByOrganization(orgId);

      // Audit log - list operation has no specific resourceId
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.PATIENT,
          AuditAction.LIST,
          { listType: 'allPatients', count: patients.length }
        );
      }

      return patients;
    },

    /**
     * Get patients assigned to current clinician
     * Clinicians only
     */
    myPatients: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const patients = await patientRepository.findByClinicianId(userId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.PATIENT,
          AuditAction.LIST,
          { listType: 'myPatients', clinicianId: userId, count: patients.length }
        );
      }

      return patients;
    },

    /**
     * Search patients by name or MRN
     * Staff only - Used by command palette for quick patient lookup
     */
    searchPatients: async (
      _parent: ResolverParent,
      args: { search: string; limit?: number },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      // Require minimum 2 characters to search
      if (args.search.length < 2) {
        return [];
      }

      const limit = args.limit ?? 10;
      const patients = await patientRepository.searchByName(args.search, orgId, limit);

      // Audit log - search operation
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.PATIENT,
          AuditAction.SEARCH,
          { listType: 'searchPatients', searchTerm: args.search, count: patients.length }
        );
      }

      return patients;
    },
  },

  Mutation: {
    /**
     * Create new patient
     * Staff only
     */
    createPatient: async (
      _parent: ResolverParent,
      args: { input: CreatePatientInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Validate input with Zod (runtime validation)
      const validatedInput = CreatePatientSchema.parse(args.input) as CreatePatientInput;

      const patient = await patientRepository.create(validatedInput, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.PATIENT,
          patient.id,
          { firstName: validatedInput.firstName, lastName: validatedInput.lastName }
        );
      }

      return patient;
    },

    /**
     * Update existing patient
     * Staff only
     */
    updatePatient: async (
      _parent: ResolverParent,
      args: { id: string; input: UpdatePatientInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Validate input with Zod (runtime validation)
      const validatedInput = UpdatePatientSchema.parse(args.input) as UpdatePatientInput;

      const patient = await patientRepository.update(args.id, validatedInput, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(
          user,
          ResourceType.PATIENT,
          args.id,
          { updatedFields: Object.keys(validatedInput) }
        );
      }

      return patient;
    },
  },
};
