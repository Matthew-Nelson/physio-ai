/**
 * ROM Keyframe Resolvers
 *
 * GraphQL resolvers for encrypted ROM keyframe data.
 * CRITICAL: Backend stores encrypted data only. Never decrypts.
 */

import { romKeyframeRepository } from './rom-keyframe.repository';
import { romSessionRepository } from '../rom-sessions/rom-session.repository';
import { CreateROMKeyframeInput } from './rom-keyframe.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { NotFoundError } from '@physio-ai/utils';
// NOTE: CreateROMKeyframesSchema removed (Migration 006) - ROM uses Observations now

type ResolverParent = unknown;

/**
 * Query resolvers
 */
export const romKeyframeQueries = {
  /**
   * Get keyframes for a specific ROM session
   * Returns the most recent keyframe by default
   */
  romKeyframes: async (
    _parent: ResolverParent,
    { romSessionId }: { romSessionId: string },
    context: GuardContext
  ) => {
    requireAuth(context);
    const orgId = getOrganizationId(context);

    // Verify ROM session exists and user has access
    const session = await romSessionRepository.findById(romSessionId, orgId);
    if (!session) {
      throw new NotFoundError('ROM Session', romSessionId);
    }

    // Get latest keyframe
    const keyframe = await romKeyframeRepository.findLatestByROMSession(romSessionId, orgId);

    if (!keyframe) {
      return null;
    }

    // Audit logging for PHI access
    if (context.user) {
      await AuditLogger.logAccess(
        context.user,
        ResourceType.ROM_KEYFRAMES,
        keyframe.id,
        AuditAction.VIEW
      );
    }

    return keyframe;
  },
};

/**
 * Mutation resolvers
 */
export const romKeyframeMutations = {
  /**
   * Create new ROM keyframe record
   * IMPORTANT: Input must be encrypted client-side before transmission
   */
  createROMKeyframes: async (
    _parent: ResolverParent,
    { input }: { input: CreateROMKeyframeInput },
    context: GuardContext
  ) => {
    requireStaff(context); // Only clinicians/admins can create ROM keyframes
    const orgId = getOrganizationId(context);
    const userId = getUserId(context);

    // NOTE: Schema validation disabled (Migration 006) - ROM uses Observations now
    // This resolver is deprecated and not registered
    const validatedInput = input;

    // Verify ROM session exists and belongs to this organization
    const session = await romSessionRepository.findById(validatedInput.romSessionId, orgId);
    if (!session) {
      throw new NotFoundError('ROM Session', validatedInput.romSessionId);
    }

    // Create keyframe record
    // CRITICAL: Backend stores encrypted payload as-is, never decrypts
    const keyframe = await romKeyframeRepository.create(validatedInput, orgId, userId);

    // Update ROM session keyframe metadata
    await romSessionRepository.updateKeyframeMetadata(
      validatedInput.romSessionId,
      orgId,
      validatedInput.frameCount
    );

    // Audit logging
    if (context.user) {
      await AuditLogger.logCreate(
        context.user,
        ResourceType.ROM_KEYFRAMES,
        keyframe.id,
        {
          romSessionId: validatedInput.romSessionId,
          frameCount: validatedInput.frameCount,
          movementType: validatedInput.movementType,
          encryptionVersion: validatedInput.encryptionVersion || 'AES-256-GCM-v1',
        }
      );
    }

    return keyframe;
  },
};

/**
 * Combined resolvers export
 */
export const romKeyframeResolvers = {
  Query: romKeyframeQueries,
  Mutation: romKeyframeMutations,
};
