/**
 * Encounter Validation Schemas
 *
 * Zod schemas for encounter (clinical visit) related inputs.
 * USCDI v3 Data Class #5 (Encounter Information).
 */

import { z } from 'zod';
import { uuid, nonEmptyString, dateTime } from '../validators/common.js';

/**
 * Enum for encounter class (GraphQL uses camelCase, maps to kebab-case in database)
 */
export const EncounterClassEnum = z.enum(['outpatient', 'telehealth', 'homeHealth']);

/**
 * Enum for encounter status
 */
export const EncounterStatusEnum = z.enum([
  'planned',
  'arrived',
  'in_progress',
  'needs_documentation',
  'completed',
  'cancelled',
]);

/**
 * Enum for documentation status
 */
export const DocumentationStatusEnum = z.enum([
  'draft',
  'complete',
  'signed',
]);

/**
 * Enum for encounter type (common values)
 */
export const EncounterTypeEnum = z.enum([
  'initial-evaluation',
  'follow-up',
  'discharge',
  'missed-appointment',
  're-evaluation',
]);

// Kept separate from CreateEncounterSchema because zod refuses .partial() on a schema that has refinements.
const EncounterFields = z.object({
  patientId: uuid,
  encounterClass: EncounterClassEnum,
  encounterType: z.string().max(100).optional(),
  status: EncounterStatusEnum.optional(),
  periodStart: dateTime, // ISO 8601 timestamp
  periodEnd: dateTime.optional(), // ISO 8601 timestamp
  locationId: uuid.optional(),
  serviceType: z.string().max(100).optional(),
  dischargeDisposition: z.string().max(100).optional(),
  dischargeDispositionCode: z.string().max(50).optional(),

  // SOAP Note fields
  subjective: z.string().max(5000).optional(),
  objective: z.string().max(5000).optional(),
  assessment: z.string().max(5000).optional(),
  plan: z.string().max(5000).optional(),

  // Linkages
  appointmentId: uuid.optional(),
  caseId: uuid.optional(),

  // Documentation workflow
  documentationStatus: DocumentationStatusEnum.optional(),
});

/**
 * Schema for createEncounter mutation
 * Validates encounter creation with SOAP notes and timing
 */
export const CreateEncounterSchema = EncounterFields.refine(
  (data) => {
    if (data.periodEnd) {
      const start = new Date(data.periodStart);
      const end = new Date(data.periodEnd);
      return end > start;
    }
    return true;
  },
  {
    message: 'Encounter end time must be after start time',
    path: ['periodEnd'],
  }
);

/**
 * Schema for updateEncounter mutation
 * Validates partial encounter updates
 */
export const UpdateEncounterSchema = EncounterFields.partial();

/**
 * Schema for completing an encounter (finishing SOAP note)
 */
export const CompleteEncounterSchema = z.object({
  id: uuid,
  periodEnd: dateTime.optional(),
  subjective: nonEmptyString('Subjective', 5000).optional(),
  objective: nonEmptyString('Objective', 5000).optional(),
  assessment: nonEmptyString('Assessment', 5000).optional(),
  plan: nonEmptyString('Plan', 5000).optional(),
  status: z.literal('finished'),
});

/**
 * Enum for note type (enc3-001)
 */
export const NoteTypeEnum = z.enum([
  'initial_evaluation',
  'daily_note',
  'progress_note',
  're_evaluation',
  'discharge_summary',
]);

/**
 * Enum for cancellation reasons (enc2-001)
 */
export const CancellationReasonEnum = z.enum([
  'patient_no_show',
  'patient_cancelled',
  'patient_rescheduled',
  'clinician_cancelled',
  'clinician_unavailable',
  'facility_issue',
  'weather',
  'insurance_issue',
  'other',
]);

/**
 * Schema for cancelling an encounter (enc2-001)
 * Validates cancellation reason and optional notes
 */
export const CancelEncounterSchema = z.object({
  reason: CancellationReasonEnum,
  notes: z.string().max(1000).optional(),
});

/**
 * Schema for adding an amendment to a signed encounter (enc2-001)
 * HIPAA requires amendments to be append-only with full audit trail
 */
export const AddAmendmentSchema = z.object({
  reason: z.string()
    .min(1, 'Amendment reason is required')
    .max(500, 'Amendment reason must be 500 characters or less'),
  content: z.string()
    .min(1, 'Amendment content is required')
    .max(5000, 'Amendment content must be 5000 characters or less'),
});

/**
 * Schema for AI SOAP note generation (enc3-007)
 * Validates quick notes input for AI generation
 */
export const GenerateSoapNoteSchema = z.object({
  encounterId: uuid,
  quickNotes: z.string()
    .min(10, 'Quick notes must be at least 10 characters')
    .max(5000, 'Quick notes must be 5000 characters or less'),
});

/**
 * Schema for starting an encounter (enc3-003)
 * Validates encounter creation with note type
 */
export const StartEncounterSchema = z.object({
  patientId: uuid,
  noteType: NoteTypeEnum,
  caseId: uuid.optional(),
  encounterClass: EncounterClassEnum.optional().default('outpatient'),
});

// Export inferred types
export type CreateEncounterInput = z.infer<typeof CreateEncounterSchema>;
export type UpdateEncounterInput = z.infer<typeof UpdateEncounterSchema>;
export type CompleteEncounterInput = z.infer<typeof CompleteEncounterSchema>;
export type CancelEncounterInput = z.infer<typeof CancelEncounterSchema>;
export type AddAmendmentInput = z.infer<typeof AddAmendmentSchema>;
export type GenerateSoapNoteInput = z.infer<typeof GenerateSoapNoteSchema>;
export type StartEncounterInput = z.infer<typeof StartEncounterSchema>;
