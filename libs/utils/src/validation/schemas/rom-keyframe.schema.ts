/**
 * ROM Keyframe Validation Schemas
 *
 * Zod schemas for ROM keyframe-related inputs.
 * These provide runtime validation for encrypted pose data (security-critical PHI).
 */

import { z } from 'zod';
import { uuid, positiveInt } from '../validators/common.js';

/**
 * Schema for createROMKeyframes mutation
 * Validates encrypted ROM keyframe data with security metadata
 */
export const CreateROMKeyframesSchema = z.object({
  romSessionId: uuid,
  encryptedPayload: z.record(z.string(), z.unknown()),
  frameCount: positiveInt('Frame count'),
  durationMs: positiveInt('Duration'),
  movementType: z.string().trim().min(1, 'Movement type is required').max(100),
  peakAngle: z.number().min(0, 'Peak angle must be between 0 and 360 degrees').max(360).optional(),
  avgConfidence: z.number().min(0, 'Average confidence must be between 0 and 1').max(1).optional(),
  qualityScore: z.string().max(50).optional(),
  encryptionVersion: z.string().max(20).optional(),
  encryptionKeyId: z.string().max(100).optional(),
  iv: z.string().max(200).optional(),
});

// Export inferred type
export type CreateROMKeyframesInput = z.infer<typeof CreateROMKeyframesSchema>;
