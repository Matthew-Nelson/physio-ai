/**
 * Encounter GraphQL Resolvers
 *
 * Handles GraphQL queries and mutations for encounters.
 * USCDI v3 Data Class #5 (Encounter Information).
 */

import {
  requireAuth,
  requireStaff,
  requireAdmin,
  GuardContext,
  getOrganizationId,
  getUserId,
} from '../shared/organization-guard';
import { AuditLogger, AuditAction, ResourceType } from '../shared/audit-logger';
import { encounterRepository } from './encounter.repository';
import { FieldResolvers } from '../shared/field-resolver-helpers';
import {
  CreateEncounterInput,
  UpdateEncounterInput,
  EncounterFilters,
  CancelEncounterInput,
  AddAmendmentInput,
} from './encounter.types';
import {
  CreateEncounterSchema,
  UpdateEncounterSchema,
  CancelEncounterSchema,
  AddAmendmentSchema,
  GenerateSoapNoteSchema,
} from '@physio-ai/utils';
import { getAIService, AIServiceError, getSoapContextService } from '../../services/ai';

/**
 * GraphQL resolver parent (unused in these resolvers)
 */
type ResolverParent = Record<string, never>;

/**
 * Encounter field resolvers (nested relationships)
 */
export const encounterFieldResolvers = {
  Encounter: {
    // Patient resolver (N+1 prevention via DataLoader)
    patient: FieldResolvers.generic('patientId', 'patients'),

    // Location resolver (optional field) - uses DataLoader for N+1 prevention
    location: FieldResolvers.generic('locationId', 'locations'),

    // Appointment resolver (optional) - TODO: Create appointment DataLoader
    appointment: async (_parent: unknown) => {
      // Temporary implementation until appointment DataLoader is created
      return null;
    },

    // Case resolver (optional)
    case: FieldResolvers.generic('caseId', 'cases'),

    // Signer resolver (for signed encounters)
    signer: FieldResolvers.generic('signedBy', 'users'),

    // Amendment author resolver
    amendments: async (parent: { amendments: Array<{ authorId: string }> }, _args: unknown, context: GuardContext) => {
      // Amendments are stored as JSONB, return as-is
      // The author field is resolved separately via EncounterAmendment.author
      return parent.amendments || [];
    },
  },

  // Resolve author for each amendment
  EncounterAmendment: {
    author: FieldResolvers.generic('authorId', 'users'),
  },
};

/**
 * Encounter resolvers
 */
export const encounterResolvers = {
  Query: {
    /**
     * Get encounter by ID
     */
    encounter: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      const user = requireStaff(context); // CLINICIAN or CLINIC_ADMIN
      const orgId = getOrganizationId(context);

      const encounter = await encounterRepository.findById(id, orgId);

      if (encounter) {
        // Log PHI access
        await AuditLogger.logAccess(
          user,
          ResourceType.ENCOUNTER,
          id,
          AuditAction.VIEW
        );
      }

      return encounter;
    },

    /**
     * List encounters for a patient
     */
    encountersByPatient: async (
      _parent: ResolverParent,
      { patientId, filters }: { patientId: string; filters?: EncounterFilters },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);

      const encounters = await encounterRepository.findByPatient(
        patientId,
        orgId,
        filters
      );

      // Log bulk access (no individual encounter IDs logged)
      await AuditLogger.log({
        user: requireAuth(context),
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ENCOUNTER,
        containsPHI: true,
        riskLevel: 'LOW',
        details: { action: 'SEARCH_BY_PATIENT', patientId, count: encounters.length },
      });

      return encounters;
    },

    /**
     * List encounters for the organization (with filters)
     */
    encounters: async (
      _parent: ResolverParent,
      { filters }: { filters?: EncounterFilters },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);

      const encounters = await encounterRepository.findByOrganization(
        orgId,
        filters
      );

      // Log bulk access
      await AuditLogger.log({
        user: requireAuth(context),
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ENCOUNTER,
        containsPHI: true,
        riskLevel: 'LOW',
        details: { action: 'SEARCH_BY_ORG', count: encounters.length },
      });

      return encounters;
    },

    /**
     * List encounters for a specific case
     */
    encountersByCase: async (
      _parent: ResolverParent,
      { caseId, limit = 100 }: { caseId: string; limit?: number },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);

      const encounters = await encounterRepository.findByCase(
        caseId,
        orgId,
        limit
      );

      // Log bulk access
      await AuditLogger.log({
        user: requireAuth(context),
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ENCOUNTER,
        containsPHI: true,
        riskLevel: 'LOW',
        details: { action: 'SEARCH_BY_CASE', caseId, count: encounters.length },
      });

      return encounters;
    },

    /**
     * List encounters for a specific location
     */
    encountersByLocation: async (
      _parent: ResolverParent,
      { locationId, limit = 100 }: { locationId: string; limit?: number },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);

      const encounters = await encounterRepository.findByLocation(
        locationId,
        orgId,
        limit
      );

      // Log bulk access
      await AuditLogger.log({
        user: requireAuth(context),
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ENCOUNTER,
        containsPHI: true,
        riskLevel: 'LOW',
        details: { action: 'SEARCH_BY_LOCATION', locationId, count: encounters.length },
      });

      return encounters;
    },

    /**
     * List encounters created by current user (clinician)
     */
    myEncounters: async (
      _parent: ResolverParent,
      { limit = 100 }: { limit?: number },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      const encounters = await encounterRepository.findByClinician(
        userId,
        orgId,
        limit
      );

      // Log access (own encounters, medium risk)
      await AuditLogger.log({
        user: requireAuth(context),
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ENCOUNTER,
        containsPHI: true,
        riskLevel: 'MEDIUM',
        details: { action: 'VIEW_MY_ENCOUNTERS', count: encounters.length },
      });

      return encounters;
    },

    /**
     * Count encounters with optional filters
     */
    encountersCount: async (
      _parent: ResolverParent,
      { filters }: { filters?: EncounterFilters },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);

      return await encounterRepository.countWithFilters(orgId, filters);
    },

    /**
     * Get all open encounters for current clinician (in_progress or needs_documentation)
     * For the encounter switcher UI
     */
    myOpenEncounters: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      const encounters = await encounterRepository.findOpenByClinician(userId, orgId);

      // Log access
      await AuditLogger.log({
        user: requireAuth(context),
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ENCOUNTER,
        containsPHI: true,
        riskLevel: 'LOW',
        details: { action: 'VIEW_OPEN_ENCOUNTERS', count: encounters.length },
      });

      return encounters;
    },

    /**
     * Get encounters needing documentation, optionally filtered by clinician
     * For the documentation dashboard
     */
    encountersNeedingDocumentation: async (
      _parent: ResolverParent,
      { clinicianId, startDate, endDate }: { clinicianId?: string; startDate?: string; endDate?: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);

      const encounters = await encounterRepository.findNeedingDocumentation(
        orgId,
        clinicianId,
        startDate,
        endDate
      );

      // Log access
      await AuditLogger.log({
        user: requireAuth(context),
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ENCOUNTER,
        containsPHI: true,
        riskLevel: 'LOW',
        details: { action: 'VIEW_NEEDS_DOCUMENTATION', clinicianId, count: encounters.length },
      });

      return encounters;
    },

    /**
     * Count of incomplete encounters for current user (for dashboard badge)
     */
    incompleteEncountersCount: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      return await encounterRepository.countIncompleteByClinician(userId, orgId);
    },
  },

  Mutation: {
    /**
     * Create new encounter
     */
    createEncounter: async (
      _parent: ResolverParent,
      { input }: { input: CreateEncounterInput },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Validate input with Zod (runtime validation)
      const validatedInput = CreateEncounterSchema.parse(input) as CreateEncounterInput;

      const encounter = await encounterRepository.create(validatedInput, orgId, userId);

      // Log creation
      await AuditLogger.logCreate(
        user,
        ResourceType.ENCOUNTER,
        encounter.id,
        {
          patientId: input.patientId,
          encounterClass: input.encounterClass,
          encounterType: input.encounterType,
        }
      );

      return encounter;
    },

    /**
     * Update encounter
     */
    updateEncounter: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: UpdateEncounterInput },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Validate input with Zod (runtime validation)
      const validatedInput = UpdateEncounterSchema.parse(input) as UpdateEncounterInput;

      const encounter = await encounterRepository.update(
        id,
        validatedInput,
        orgId,
        userId
      );

      // Log update
      await AuditLogger.logUpdate(
        user,
        ResourceType.ENCOUNTER,
        id,
        { updatedFields: Object.keys(input) }
      );

      return encounter;
    },

    /**
     * Delete encounter (CLINIC_ADMIN only)
     */
    deleteEncounter: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      const user = requireAdmin(context); // CLINIC_ADMIN only
      const orgId = getOrganizationId(context);

      await encounterRepository.hardDelete(id, orgId, 'Encounter');

      // Log deletion (HIGH risk)
      await AuditLogger.logDelete(user, ResourceType.ENCOUNTER, id);

      return true;
    },

    // ========================================
    // Encounter Lifecycle Mutations (enc2-001)
    // ========================================

    /**
     * Start a new encounter for a patient (or transition planned/arrived to in_progress)
     * Sets periodStart to NOW(), status to in_progress
     */
    startEncounter: async (
      _parent: ResolverParent,
      { input }: { input: CreateEncounterInput },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Validate input
      const validatedInput = CreateEncounterSchema.parse(input) as CreateEncounterInput;

      // Create encounter with in_progress status and NOW() as start time
      const encounter = await encounterRepository.create(
        {
          ...validatedInput,
          status: 'in_progress',
          periodStart: new Date().toISOString(),
        },
        orgId,
        userId
      );

      // Log creation
      await AuditLogger.logCreate(user, ResourceType.ENCOUNTER, encounter.id, {
        action: 'START_ENCOUNTER',
        patientId: input.patientId,
        encounterClass: input.encounterClass,
      });

      return encounter;
    },

    /**
     * End the encounter session (patient leaving, documentation not complete)
     * Transitions from in_progress to needs_documentation
     * Sets periodEnd to NOW()
     */
    endEncounterSession: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Verify encounter exists and is in_progress
      const existing = await encounterRepository.findById(id, orgId);
      if (!existing) {
        throw new Error('Encounter not found');
      }
      if (existing.status !== 'in_progress') {
        throw new Error(`Cannot end session: encounter is ${existing.status}, expected in_progress`);
      }

      // Transition to needs_documentation
      const encounter = await encounterRepository.transitionStatus(
        id,
        'needs_documentation',
        orgId,
        userId,
        { periodEnd: new Date().toISOString() }
      );

      // Log update
      await AuditLogger.logUpdate(user, ResourceType.ENCOUNTER, id, {
        action: 'END_SESSION',
        fromStatus: 'in_progress',
        toStatus: 'needs_documentation',
      });

      return encounter;
    },

    /**
     * Sign the encounter documentation
     * Sets documentation_status to 'signed', records signer and timestamp
     * Must be the clinician who created the encounter
     */
    signEncounterDocumentation: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Verify encounter exists
      const existing = await encounterRepository.findById(id, orgId);
      if (!existing) {
        throw new Error('Encounter not found');
      }

      // Verify user is the encounter creator (clinician ownership)
      if (existing.createdBy !== userId) {
        throw new Error('Only the clinician who created the encounter can sign it');
      }

      // Verify documentation is complete (not draft)
      if (existing.documentationStatus === 'draft') {
        throw new Error('Cannot sign: documentation status is draft. Complete SOAP notes first.');
      }

      // Already signed?
      if (existing.documentationStatus === 'signed') {
        throw new Error('Encounter documentation is already signed');
      }

      // Sign the documentation
      const encounter = await encounterRepository.signDocumentation(id, orgId, userId);

      // Log signature (HIGH risk - legal action)
      await AuditLogger.log({
        user,
        action: AuditAction.UPDATE,
        resourceType: ResourceType.ENCOUNTER,
        resourceId: id,
        containsPHI: true,
        riskLevel: 'HIGH',
        details: { action: 'SIGN_DOCUMENTATION', signedBy: userId },
      });

      return encounter;
    },

    /**
     * Complete the encounter (after signing)
     * Validates documentation is signed, transitions to completed
     */
    completeEncounter: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Verify encounter exists
      const existing = await encounterRepository.findById(id, orgId);
      if (!existing) {
        throw new Error('Encounter not found');
      }

      // Verify documentation is signed
      if (existing.documentationStatus !== 'signed') {
        throw new Error(`Cannot complete: documentation is ${existing.documentationStatus}, must be signed`);
      }

      // Verify status allows completion
      const allowedStatuses = ['in_progress', 'needs_documentation'];
      if (!allowedStatuses.includes(existing.status)) {
        throw new Error(`Cannot complete: encounter is ${existing.status}`);
      }

      // Transition to completed
      const encounter = await encounterRepository.transitionStatus(
        id,
        'completed',
        orgId,
        userId
      );

      // Log completion
      await AuditLogger.logUpdate(user, ResourceType.ENCOUNTER, id, {
        action: 'COMPLETE_ENCOUNTER',
        fromStatus: existing.status,
        toStatus: 'completed',
      });

      return encounter;
    },

    /**
     * Cancel an encounter
     * Records reason, notes, timestamp, and who cancelled
     */
    cancelEncounter: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: CancelEncounterInput },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Validate input with Zod schema
      const validatedInput = CancelEncounterSchema.parse(input);

      // Verify encounter exists
      const existing = await encounterRepository.findById(id, orgId);
      if (!existing) {
        throw new Error('Encounter not found');
      }

      // Cannot cancel completed encounters
      if (existing.status === 'completed') {
        throw new Error('Cannot cancel a completed encounter');
      }

      // Already cancelled?
      if (existing.status === 'cancelled') {
        throw new Error('Encounter is already cancelled');
      }

      // Transition to cancelled with reason
      const encounter = await encounterRepository.transitionStatus(
        id,
        'cancelled',
        orgId,
        userId,
        {
          cancellation_reason: validatedInput.reason,
          cancellation_notes: validatedInput.notes,
          cancelled_at: new Date().toISOString(),
          cancelled_by: userId,
        }
      );

      // Log cancellation
      await AuditLogger.logUpdate(user, ResourceType.ENCOUNTER, id, {
        action: 'CANCEL_ENCOUNTER',
        fromStatus: existing.status,
        toStatus: 'cancelled',
        reason: validatedInput.reason,
      });

      return encounter;
    },

    /**
     * Add an amendment to a completed encounter
     * HIPAA requirement: Amendments are additive only, original content is preserved
     */
    addAmendment: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: AddAmendmentInput },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);

      // Validate input with Zod schema
      const validatedInput = AddAmendmentSchema.parse(input);

      // Verify encounter exists
      const existing = await encounterRepository.findById(id, orgId);
      if (!existing) {
        throw new Error('Encounter not found');
      }

      // Amendments only allowed on completed (signed) encounters
      if (existing.status !== 'completed') {
        throw new Error(`Cannot add amendment: encounter is ${existing.status}, must be completed`);
      }

      if (existing.documentationStatus !== 'signed') {
        throw new Error('Cannot add amendment: documentation must be signed');
      }

      // Construct full amendment object
      const amendment = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        authorId: userId,
        reason: validatedInput.reason,
        content: validatedInput.content,
      };

      // Add amendment
      const encounter = await encounterRepository.addAmendment(id, amendment, orgId);

      // Log amendment (HIGH risk - modifying signed documentation)
      await AuditLogger.log({
        user,
        action: AuditAction.UPDATE,
        resourceType: ResourceType.ENCOUNTER,
        resourceId: id,
        containsPHI: true,
        riskLevel: 'HIGH',
        details: {
          action: 'ADD_AMENDMENT',
          reason: validatedInput.reason,
          authorId: userId,
        },
      });

      return encounter;
    },

    /**
     * Generate SOAP note content using AI (enc3-004)
     * Returns generated sections for review - NOT automatically saved
     */
    generateSoapNote: async (
      _parent: ResolverParent,
      { encounterId, quickNotes }: { encounterId: string; quickNotes: string },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);
      const startTime = Date.now();

      // Validate input with Zod schema
      const validatedInput = GenerateSoapNoteSchema.parse({ encounterId, quickNotes });

      // Verify encounter exists and belongs to user's org
      const encounter = await encounterRepository.findById(validatedInput.encounterId, orgId);
      if (!encounter) {
        throw new Error('Encounter not found');
      }

      // Check if AI service is available
      const aiService = getAIService();
      if (!aiService.isAvailable()) {
        throw new Error('AI documentation service is not available. Please try again later or document manually.');
      }

      try {
        // Gather context for AI generation
        const soapContextService = getSoapContextService();
        const soapContext = await soapContextService.gatherContext(validatedInput.encounterId, orgId);

        // Generate SOAP note using AI
        const result = await aiService.generateSOAPNote(validatedInput.quickNotes, {
          noteType: encounter.noteType as 'initial_evaluation' | 'daily_note' | 'progress_note' | 're_evaluation' | 'discharge_summary',
          clinicalContext: {
            chiefComplaint: soapContext.case.chiefComplaint,
            diagnosis: soapContext.case.diagnosis,
            goals: soapContext.case.goals.map((g) => g.description),
            visitNumber: soapContext.encounter.visitNumber,
            measurements: soapContext.measurements.map((m) => ({
              type: m.type,
              value: m.value,
              unit: m.unit,
              previousValue: m.previousValue,
              changePercent: m.changePercent,
            })),
            previousEncounters: soapContext.previousEncounters.map((e) => ({
              date: e.date,
              noteType: e.noteType,
              subjective: e.subjective,
              objective: e.objective,
              assessment: e.assessment,
              plan: e.plan,
            })),
          },
          metadata: {
            encounterId: validatedInput.encounterId,
            organizationId: orgId,
            clinicianId: user.id,
            timestamp: new Date().toISOString(),
          },
        });

        // Parse the generated content into SOAP sections
        const sections = parseSOAPSections(result.content);

        const generationTimeMs = Date.now() - startTime;

        // Log AI usage (no PHI in logs)
        await AuditLogger.log({
          user,
          action: AuditAction.CREATE,
          resourceType: ResourceType.ENCOUNTER,
          resourceId: validatedInput.encounterId,
          containsPHI: false, // AI metadata only, no PHI
          riskLevel: 'MEDIUM',
          details: {
            action: 'AI_SOAP_GENERATION',
            model: result.model,
            tokensUsed: result.usage?.totalTokens,
            generationTimeMs,
            requestId: result.requestId,
          },
        });

        return {
          subjective: sections.subjective,
          objective: sections.objective,
          assessment: sections.assessment,
          plan: sections.plan,
          metadata: {
            model: result.model,
            tokensUsed: result.usage?.totalTokens,
            generationTimeMs,
            requestId: result.requestId,
          },
        };
      } catch (error) {
        // Handle AI service errors gracefully
        if (error instanceof AIServiceError) {
          // Log the error (no PHI)
          console.error('[AI SOAP Generation Error]', {
            encounterId: validatedInput.encounterId,
            code: error.code,
            message: error.message,
            retryable: error.retryable,
          });

          // Return user-friendly error message
          if (error.code === 'NOT_CONFIGURED') {
            throw new Error('AI service is not configured. Please contact support.');
          }
          if (error.code === 'HIPAA_VIOLATION') {
            throw new Error('AI service configuration error. Please contact support.');
          }
          if (error.retryable) {
            throw new Error('AI service is temporarily unavailable. Please try again in a moment.');
          }
          throw new Error('Unable to generate SOAP note. Please try again or document manually.');
        }

        // Re-throw other errors
        throw error;
      }
    },
  },
};

/**
 * Parse AI-generated content into SOAP sections
 * Handles various formats the AI might return
 */
function parseSOAPSections(content: string): {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
} {
  // Default empty sections
  const sections = {
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
  };

  // Try to parse sections using common headers
  const sectionPatterns = [
    { name: 'subjective', patterns: [/SUBJECTIVE[:\s]*\n?([\s\S]*?)(?=OBJECTIVE|$)/i, /S[:\s]*\n?([\s\S]*?)(?=O[:\s]|$)/i] },
    { name: 'objective', patterns: [/OBJECTIVE[:\s]*\n?([\s\S]*?)(?=ASSESSMENT|$)/i, /O[:\s]*\n?([\s\S]*?)(?=A[:\s]|$)/i] },
    { name: 'assessment', patterns: [/ASSESSMENT[:\s]*\n?([\s\S]*?)(?=PLAN|$)/i, /A[:\s]*\n?([\s\S]*?)(?=P[:\s]|$)/i] },
    { name: 'plan', patterns: [/PLAN[:\s]*\n?([\s\S]*?)$/i, /P[:\s]*\n?([\s\S]*?)$/i] },
  ];

  for (const section of sectionPatterns) {
    for (const pattern of section.patterns) {
      const match = content.match(pattern);
      if (match && match[1]) {
        sections[section.name as keyof typeof sections] = match[1].trim();
        break;
      }
    }
  }

  // If parsing failed, put entire content in subjective as fallback
  if (!sections.subjective && !sections.objective && !sections.assessment && !sections.plan) {
    sections.subjective = content.trim();
  }

  return sections;
}
