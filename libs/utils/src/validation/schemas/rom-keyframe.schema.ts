/**
 * ROM Keyframe Validation Schemas
 *
 * Zod schemas for ROM keyframe-related inputs.
 * These provide runtime validation for encrypted pose data (security-critical PHI).
 */

import { z } from 'zod';
import { uuid, positiveInt } from '../validators/common.js';

/**
 * Schema for encrypted keyframe payload structure
 * Enforces the exact structure of client-side AES-256-GCM encrypted data
 * Matches EncryptedKeyframePayload interface from frontend encryption module
 */
const EncryptedPayloadSchema = z.object({
  encryptedData: z.string().min(1, 'Encrypted data is required'),
  iv: z.string().min(1, 'Initialization vector is required'),
  salt: z.string().min(1, 'Salt is required'),
  version: z.string().min(1, 'Encryption version is required'),
});

/**
 * Schema for createROMKeyframes mutation
 * Validates encrypted ROM keyframe data with security metadata
 */
export const CreateROMKeyframesSchema = z.object({
  romSessionId: uuid,
  encryptedPayload: EncryptedPayloadSchema,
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
