/**
 * AllergyIntolerance Resolvers
 *
 * GraphQL resolvers for the allergy-intolerances domain.
 * Handles allergy CRUD, search, and relationship resolution.
 *
 * CRITICAL: Patient safety - all allergy access must be logged and authorized.
 */

import { allergyIntoleranceRepository } from './allergy-intolerances.repository';
import {
  CreateAllergyInput,
  UpdateAllergyInput,
  ResolveAllergyInput,
  AllergyCategory,
  Criticality,
  ClinicalStatus,
} from './allergy-intolerances.types';
import {
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import {
  CreateAllergySchema,
  UpdateAllergySchema,
} from '@physio-ai/utils';
import { FieldResolvers } from '../shared/field-resolver-helpers';

type ResolverParent = Record<string, never>;

export const allergyIntoleranceResolvers = {
  AllergyIntolerance: {
    /**
     * Resolve organization for allergy
     */
    organization: FieldResolvers.organization(),

    /**
     * Resolve patient for allergy
     */
    patient: FieldResolvers.patient('patientId'),

    /**
     * Resolve user who recorded the allergy
     */
    recordedByUser: FieldResolvers.user('recordedBy'),
  },

  Query: {
    /**
     * Get all allergies for a patient
     * Staff only
     */
    getAllergies: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const allergies = await allergyIntoleranceRepository.findByPatient(
        patientId,
        orgId
      );

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          AuditAction.LIST,
          { listType: 'patientAllergies', patientId, count: allergies.length }
        );
      }

      return allergies;
    },

    /**
     * Get single allergy by ID
     * Staff only
     */
    getAllergy: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const allergy = await allergyIntoleranceRepository.findById(id, orgId);

      // Audit log
      if (user && allergy) {
        await AuditLogger.logAccess(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          id,
          AuditAction.VIEW
        );
      }

      return allergy;
    },

    /**
     * Get active allergies only (clinicalStatus = 'active')
     * Staff only
     * IMPORTANT: Use this for patient safety checks
     */
    getActiveAllergies: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const allergies = await allergyIntoleranceRepository.findActive(
        patientId,
        orgId
      );

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          AuditAction.LIST,
          { listType: 'activePatientAllergies', patientId, activeOnly: true, count: allergies.length }
        );
      }

      return allergies;
    },

    /**
     * Get high criticality allergies
     * Staff only
     * CRITICAL: Used for patient safety warnings in UI
     */
    getHighCriticalityAllergies: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const allergies = await allergyIntoleranceRepository.findByCriticality(
        patientId,
        Criticality.HIGH,
        orgId
      );

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          AuditAction.LIST,
          { listType: 'highCriticalityAllergies', patientId, criticality: 'high', count: allergies.length }
        );
      }

      return allergies;
    },

    /**
     * Get allergies by category
     * Staff only
     * Useful for prescribing (e.g., check medication allergies before prescribing)
     */
    getAllergiesByCategory: async (
      _parent: ResolverParent,
      { patientId, category }: { patientId: string; category: AllergyCategory },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const allergies = await allergyIntoleranceRepository.findByCategory(
        patientId,
        category,
        orgId
      );

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          AuditAction.LIST,
          { listType: 'patientAllergiesByCategory', patientId, category, count: allergies.length }
        );
      }

      return allergies;
    },
  },

  Mutation: {
    /**
     * Create new allergy intolerance
     * Staff only
     */
    createAllergy: async (
      _parent: ResolverParent,
      args: { input: CreateAllergyInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Validate input with Zod
      const validatedInput = CreateAllergySchema.parse(args.input);

      const allergy = await allergyIntoleranceRepository.create(
        validatedInput,
        orgId,
        userId
      );

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          allergy.id,
          {
            patientId: args.input.patientId,
            substance: args.input.textDescription,
            criticality: args.input.criticality,
          }
        );
      }

      return allergy;
    },

    /**
     * Update existing allergy intolerance
     * Staff only
     */
    updateAllergy: async (
      _parent: ResolverParent,
      args: { id: string; input: UpdateAllergyInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Validate input with Zod (include id in validation)
      const validated = UpdateAllergySchema.parse({ id: args.id, ...args.input });
      const validatedInput = validated;

      const allergy = await allergyIntoleranceRepository.update(
        args.id,
        validatedInput,
        orgId,
        userId
      );

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          args.id,
          { updatedFields: Object.keys(args.input) }
        );
      }

      return allergy;
    },

    /**
     * Resolve an allergy (set status to 'resolved')
     * Staff only
     */
    resolveAllergy: async (
      _parent: ResolverParent,
      args: { input: ResolveAllergyInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const allergy = await allergyIntoleranceRepository.resolve(
        args.input.id,
        orgId,
        userId
      );

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(
          user,
          ResourceType.ALLERGY_INTOLERANCE,
          args.input.id,
          { action: 'resolved' }
        );
      }

      return allergy;
    },

    /**
     * Delete allergy (soft delete - set to inactive)
     * Staff only
     */
    deleteAllergy: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      await allergyIntoleranceRepository.updateClinicalStatus(
        id,
        ClinicalStatus.INACTIVE,
        orgId,
        userId
      );

      // Audit log (HIGH risk - deletion)
      if (user) {
        await AuditLogger.logDelete(user, ResourceType.ALLERGY_INTOLERANCE, id);
      }

      return true;
    },
  },
};
