/**
 * MediaAttachment Resolvers
 *
 * GraphQL resolvers for the media-attachments domain.
 * Handles encrypted media storage with HIPAA compliance and audit logging.
 */

import { mediaAttachmentRepository } from './media-attachment.repository';
import {
  CreateMediaAttachmentInput,
  CreateROMKeyframeInput,
  CreateROMKeyframesBatchInput,
} from './media-attachment.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { FieldResolvers } from '../shared/field-resolver-helpers';

type ResolverParent = Record<string, never>;

export const mediaAttachmentResolvers = {
  MediaAttachment: {
    /**
     * Convert mediaType from database format (hyphen) to GraphQL enum format (underscore)
     * e.g., 'rom-keyframe' -> 'rom_keyframe'
     */
    mediaType: (parent: { mediaType: string }) => {
      return parent.mediaType?.replace(/-/g, '_');
    },

    /**
     * Convert phiSensitivity from database format (hyphen) to GraphQL enum format (underscore)
     * e.g., 'highly-sensitive' -> 'highly_sensitive'
     */
    phiSensitivity: (parent: { phiSensitivity: string }) => {
      return parent.phiSensitivity?.replace(/-/g, '_');
    },

    /**
     * Resolve organization for attachment
     */
    organization: FieldResolvers.organization(),

    /**
     * Resolve patient for attachment
     */
    patient: FieldResolvers.generic('patientId', 'patients'),

    /**
     * Resolve encounter for attachment
     */
    encounter: FieldResolvers.encounter('encounterId'),

    /**
     * Resolve observation for attachment
     * Note: No DataLoader for observations yet, return null
     * TODO: Add observations DataLoader in future iteration
     */
    observation: async () => null,
  },

  Query: {
    /**
     * Get single media attachment by ID
     */
    mediaAttachment: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const attachment = await mediaAttachmentRepository.findByIdOrFail(id, orgId, 'MediaAttachment');

      // Audit log - accessing encrypted media is high-risk
      if (user) {
        await AuditLogger.logAccess(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          id,
          AuditAction.VIEW,
          { containsPHI: true }
        );
      }

      return attachment;
    },

    /**
     * Get all media attachments for a patient
     */
    mediaAttachmentsByPatient: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const attachments = await mediaAttachmentRepository.findByPatient(patientId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          AuditAction.LIST,
          { patientId, count: attachments.length, containsPHI: true }
        );
      }

      return attachments;
    },

    /**
     * Get media attachments linked to an observation
     */
    mediaAttachmentsByObservation: async (
      _parent: ResolverParent,
      { observationId }: { observationId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const attachments = await mediaAttachmentRepository.findByObservation(observationId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          AuditAction.LIST,
          { observationId, count: attachments.length, containsPHI: true }
        );
      }

      return attachments;
    },

    /**
     * Get media attachments for an encounter
     */
    mediaAttachmentsByEncounter: async (
      _parent: ResolverParent,
      { encounterId }: { encounterId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const attachments = await mediaAttachmentRepository.findByEncounter(encounterId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          AuditAction.LIST,
          { encounterId, count: attachments.length, containsPHI: true }
        );
      }

      return attachments;
    },

    /**
     * Get total storage size for a patient
     */
    patientStorageSize: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);

      return mediaAttachmentRepository.getTotalSizeByPatient(patientId, orgId);
    },
  },

  Mutation: {
    /**
     * Create a new media attachment
     */
    createMediaAttachment: async (
      _parent: ResolverParent,
      args: { input: CreateMediaAttachmentInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const attachment = await mediaAttachmentRepository.create(args.input, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          attachment.id,
          {
            mediaType: args.input.mediaType,
            patientId: args.input.patientId,
            observationId: args.input.observationId,
            containsPHI: true
          }
        );
      }

      return attachment;
    },

    /**
     * Create a ROM keyframe attachment
     */
    createROMKeyframe: async (
      _parent: ResolverParent,
      args: { input: CreateROMKeyframeInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const attachment = await mediaAttachmentRepository.createROMKeyframe(args.input, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          attachment.id,
          {
            mediaType: 'rom-keyframe',
            observationId: args.input.observationId,
            frameNumber: args.input.frameNumber,
            containsPHI: true
          }
        );
      }

      return attachment;
    },

    /**
     * Create multiple ROM keyframes in a batch
     */
    createROMKeyframesBatch: async (
      _parent: ResolverParent,
      args: { input: CreateROMKeyframesBatchInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const attachments = await mediaAttachmentRepository.createROMKeyframesBatch(
        args.input,
        orgId,
        userId
      );

      // Audit log for batch creation
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          attachments.map(a => a.id).join(','),
          {
            mediaType: 'rom-keyframe',
            observationId: args.input.observationId,
            batchSize: attachments.length,
            containsPHI: true
          }
        );
      }

      return attachments;
    },

    /**
     * Delete a media attachment
     */
    deleteMediaAttachment: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      // First verify it exists and log the deletion
      await mediaAttachmentRepository.findByIdOrFail(id, orgId, 'MediaAttachment');

      const deleted = await mediaAttachmentRepository.hardDelete(id, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logDelete(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          id
        );
      }

      return deleted;
    },

    /**
     * Delete all attachments for an observation
     */
    deleteMediaAttachmentsByObservation: async (
      _parent: ResolverParent,
      { observationId }: { observationId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const count = await mediaAttachmentRepository.deleteByObservation(observationId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logDelete(
          user,
          ResourceType.MEDIA_ATTACHMENT,
          `observation:${observationId}:count:${count}`
        );
      }

      return count;
    },
  },
};
