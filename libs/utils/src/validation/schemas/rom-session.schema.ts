/**
 * ROM Session Validation Schemas
 *
 * Zod schemas for ROM session-related inputs.
 * These provide runtime validation for range of motion assessments and SOAP notes.
 */

import { z } from 'zod';
import { uuid, dateTime, nonEmptyString, optionalDegreesAngle } from '../validators/common.js';

/**
 * Schema for SOAP clinical notes
 * All fields optional with length limits
 */
export const SOAPNoteSchema = z
  .object({
    subjective: z.string().max(5000).optional(),
    objective: z.string().max(5000).optional(),
    assessment: z.string().max(5000).optional(),
    plan: z.string().max(5000).optional(),
  })
  .optional();

/**
 * Schema for createROMSession mutation
 * Validates ROM session creation with angle measurements and SOAP notes
 */
export const CreateROMSessionSchema = z.object({
  patientId: uuid,
  caseId: uuid.optional(),
  jointType: nonEmptyString('Joint type', 100),
  sessionDate: dateTime.optional(),
  flexionDegrees: optionalDegreesAngle,
  extensionDegrees: optionalDegreesAngle,
  abductionDegrees: optionalDegreesAngle,
  adductionDegrees: optionalDegreesAngle,
  internalRotationDegrees: optionalDegreesAngle,
  externalRotationDegrees: optionalDegreesAngle,
  keypoints: z.record(z.string(), z.unknown()).optional(),
  mlAnalysis: z.record(z.string(), z.unknown()).optional(),
  subjective: z.string().max(5000).optional(),
  objective: z.string().max(5000).optional(),
  assessment: z.string().max(5000).optional(),
  plan: z.string().max(5000).optional(),
});

/**
 * Schema for updateROMSession mutation
 * Validates partial ROM session updates excluding patientId
 */
export const UpdateROMSessionSchema = CreateROMSessionSchema.partial().omit({ patientId: true });

// Export inferred types
export type CreateROMSessionInput = z.infer<typeof CreateROMSessionSchema>;
export type UpdateROMSessionInput = z.infer<typeof UpdateROMSessionSchema>;
