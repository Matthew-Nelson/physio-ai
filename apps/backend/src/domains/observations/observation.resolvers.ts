/**
 * Observation Resolvers
 *
 * GraphQL resolvers for the observations domain.
 * Handles observation CRUD, ROM-specific operations, and relationship resolution.
 */

import { observationRepository } from './observation.repository';
import {
  CreateObservationInput,
  UpdateObservationInput,
  CreateROMObservationInput,
  CreateROMAssessmentInput,
} from './observation.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { FieldResolvers } from '../shared/field-resolver-helpers';
import { mediaAttachmentRepository } from '../media-attachments/media-attachment.repository';

type ResolverParent = Record<string, never>;

export const observationResolvers = {
  Observation: {
    /**
     * Resolve organization for observation
     */
    organization: FieldResolvers.organization(),

    /**
     * Resolve patient for observation
     */
    patient: FieldResolvers.patient('patientId'),

    /**
     * Resolve encounter for observation
     */
    encounter: FieldResolvers.encounter('encounterId'),

    /**
     * Resolve performer (user who made the observation)
     */
    performer: FieldResolvers.user('performerId'),

    /**
     * Resolve media attachments linked to this observation
     */
    mediaAttachments: async (parent: any, _args: any, context: GuardContext) => {
      if (!parent.id || !context.user?.organization_id) {
        return [];
      }
      return mediaAttachmentRepository.findByObservation(
        parent.id,
        context.user.organization_id
      );
    },
  },

  Query: {
    /**
     * Get single observation by ID
     */
    observation: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const observation = await observationRepository.findByIdOrFail(id, orgId, 'Observation');

      // Audit log
      if (user) {
        await AuditLogger.logAccess(user, ResourceType.OBSERVATION, id, AuditAction.VIEW);
      }

      return observation;
    },

    /**
     * Get all observations for a patient
     */
    observations: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const observations = await observationRepository.findByPatient(patientId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.OBSERVATION,
          AuditAction.LIST,
          { patientId, count: observations.length }
        );
      }

      return observations;
    },

    /**
     * Get observations filtered by category
     */
    observationsByCategory: async (
      _parent: ResolverParent,
      { patientId, category }: { patientId: string; category: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const observations = await observationRepository.findByCategory(patientId, category, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.OBSERVATION,
          AuditAction.LIST,
          { patientId, category, count: observations.length }
        );
      }

      return observations;
    },

    /**
     * Get observations for a specific encounter
     */
    observationsByEncounter: async (
      _parent: ResolverParent,
      { encounterId }: { encounterId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const observations = await observationRepository.findByEncounter(encounterId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.OBSERVATION,
          AuditAction.LIST,
          { encounterId, count: observations.length }
        );
      }

      return observations;
    },

    /**
     * Get observations within a date range
     */
    observationsByDateRange: async (
      _parent: ResolverParent,
      args: { patientId: string; startDate: string; endDate: string; category?: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const observations = await observationRepository.findByDateRange(
        args.patientId,
        args.startDate,
        args.endDate,
        orgId,
        args.category
      );

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.OBSERVATION,
          AuditAction.LIST,
          { patientId: args.patientId, dateRange: `${args.startDate} to ${args.endDate}`, count: observations.length }
        );
      }

      return observations;
    },

    /**
     * Get ROM history for a patient
     */
    romHistory: async (
      _parent: ResolverParent,
      { patientId, movementType }: { patientId: string; movementType?: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const observations = await observationRepository.findROMHistory(patientId, orgId, movementType);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.OBSERVATION,
          AuditAction.LIST,
          { patientId, type: 'romHistory', movementType, count: observations.length }
        );
      }

      return observations;
    },

    /**
     * Get latest ROM observation for each movement type
     */
    latestROMByMovement: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const observations = await observationRepository.findLatestROMByMovement(patientId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.OBSERVATION,
          AuditAction.LIST,
          { patientId, type: 'latestROMByMovement', count: observations.length }
        );
      }

      return observations;
    },
  },

  Mutation: {
    /**
     * Create a new observation
     */
    createObservation: async (
      _parent: ResolverParent,
      args: { input: CreateObservationInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const observation = await observationRepository.create(args.input, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.OBSERVATION,
          observation.id,
          { category: args.input.category, observationType: args.input.observationType }
        );
      }

      return observation;
    },

    /**
     * Update an existing observation
     */
    updateObservation: async (
      _parent: ResolverParent,
      args: { id: string; input: UpdateObservationInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const observation = await observationRepository.updateObservation(
        args.id,
        args.input,
        orgId,
        userId
      );

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(
          user,
          ResourceType.OBSERVATION,
          args.id,
          { updatedFields: Object.keys(args.input) }
        );
      }

      return observation;
    },

    /**
     * Create a ROM observation (convenience mutation)
     */
    createROMObservation: async (
      _parent: ResolverParent,
      args: { input: CreateROMObservationInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const observation = await observationRepository.createROMObservation(args.input, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.OBSERVATION,
          observation.id,
          { category: 'therapy', movementType: args.input.movementType, angle: args.input.angle }
        );
      }

      return observation;
    },

    /**
     * Create multiple ROM observations in a batch
     */
    createROMAssessment: async (
      _parent: ResolverParent,
      args: { input: CreateROMAssessmentInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Map input to match repository expected format
      const repositoryInput = {
        patientId: args.input.patientId,
        encounterId: args.input.encounterId,
        measurements: args.input.measurements.map(m => ({
          patientId: args.input.patientId,
          movementType: m.movementType,
          angle: m.angle,
          interpretation: m.interpretation,
          bodySite: m.bodySite,
          laterality: m.laterality,
          observationDate: m.observationDate,
          notes: m.notes,
        })),
      };

      const observations = await observationRepository.createROMAssessment(
        repositoryInput,
        orgId,
        userId
      );

      // Audit log for batch creation
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.OBSERVATION,
          observations.map(o => o.id).join(','),
          {
            category: 'therapy',
            batchSize: observations.length,
            movementTypes: args.input.measurements.map(m => m.movementType)
          }
        );
      }

      return observations;
    },
  },
};
