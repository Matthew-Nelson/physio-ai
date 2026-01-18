/**
 * SOAP Context Gathering Service
 *
 * Gathers all context needed for AI SOAP note generation:
 * 1. Patient: demographics, diagnosis (from case), chief complaint, goals
 * 2. Current encounter: note type, visit number, duration, encounter class
 * 3. Observations: ROM measurements from this encounter with comparison to previous
 * 4. Previous notes: full content from last 5 encounters for continuity
 * 5. Treatments: (placeholder for future - exercises performed, modalities)
 *
 * Returns a structured SoapContext object used by AI service to build prompts.
 */

import { query } from '../../database/db';

/**
 * ROM or other clinical measurement
 */
export interface SoapMeasurement {
  /** Type of measurement (e.g., "ROM - Shoulder Flexion") */
  type: string;
  /** Current value */
  value: number;
  /** Unit of measurement (e.g., "degrees", "lbs") */
  unit: string;
  /** Side if applicable (e.g., "right", "left", "bilateral") */
  side?: string;
  /** Previous value for comparison */
  previousValue?: number;
  /** Date of previous measurement */
  previousDate?: string;
  /** Percent change from previous */
  changePercent?: number;
}

/**
 * Treatment goal with progress tracking
 */
export interface SoapGoal {
  /** Goal description */
  description: string;
  /** Target value if quantifiable */
  targetValue?: string;
  /** Current progress toward goal */
  progress?: string;
  /** Status (active, achieved, discontinued) */
  status: string;
}

/**
 * Previous encounter content for continuity
 *
 * Provides full SOAP content from recent encounters to help AI understand
 * treatment progression and maintain documentation consistency.
 */
export interface PreviousEncounterSummary {
  /** Date of the encounter */
  date: string;
  /** Note type (initial_evaluation, daily_note, progress_note, etc.) */
  noteType: string;
  /** Full subjective content */
  subjective?: string;
  /** Full objective content (ROM, strength, palpation findings) */
  objective?: string;
  /** Full assessment content */
  assessment?: string;
  /** Full plan content (helps with treatment continuity) */
  plan?: string;
  /** Key treatments/interventions (placeholder for future) */
  treatments?: string[];
}

/**
 * Complete SOAP context for AI generation
 */
export interface SoapContext {
  /** Patient information (de-identified for prompts) */
  patient: {
    /** First name only (for personalization) */
    firstName: string;
    /** Age in years */
    age?: number;
    /** Gender */
    gender?: string;
  };

  /** Case/episode information */
  case: {
    /** Primary diagnosis */
    diagnosis?: string;
    /** Chief complaint */
    chiefComplaint?: string;
    /** Treatment goals */
    goals: SoapGoal[];
    /** Start date of care */
    careStartDate?: string;
  };

  /** Current encounter information */
  encounter: {
    /** Encounter ID */
    id: string;
    /** Note type */
    noteType: string;
    /** Visit number in this episode */
    visitNumber: number;
    /** Duration in minutes (if ended) */
    durationMinutes?: number;
    /** Class (in-person, telehealth, home health) */
    encounterClass: string;
    /** Date/time of visit */
    visitDate: string;
  };

  /** Clinical measurements from this encounter */
  measurements: SoapMeasurement[];

  /** Previous encounter summaries for continuity */
  previousEncounters: PreviousEncounterSummary[];

  /** Future: Treatments performed during this visit */
  treatments: {
    exercises?: string[];
    modalities?: string[];
    manualTherapy?: string[];
  };
}

/**
 * Database row types for queries
 */
interface DbEncounterRow {
  id: string;
  patient_id: string;
  case_id: string | null;
  note_type: string;
  encounter_class: string;
  period_start: Date;
  period_end: Date | null;
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;
}

interface DbPatientRow {
  id: string;
  first_name: string;
  date_of_birth: Date | null;
  sex: string | null;
}

interface DbCaseRow {
  id: string;
  diagnosis: string | null;
  chief_complaint: string | null;
  start_date: Date | null;
}

interface DbGoalRow {
  id: string;
  description: string;
  target: string | null;
  lifecycle_status: string;
}

/**
 * SOAP Context Service
 */
export class SoapContextService {
  /**
   * Gather all context for an encounter
   *
   * @param encounterId - The encounter to gather context for
   * @param organizationId - Organization for multi-tenancy
   */
  async gatherContext(encounterId: string, organizationId: string): Promise<SoapContext> {
    // 1. Get the current encounter
    const encounter = await this.getEncounter(encounterId, organizationId);
    if (!encounter) {
      throw new Error('Encounter not found');
    }

    // 2. Get patient info
    const patient = await this.getPatient(encounter.patient_id, organizationId);
    if (!patient) {
      throw new Error('Patient not found');
    }

    // 3. Get case info (if linked)
    const caseInfo = encounter.case_id
      ? await this.getCase(encounter.case_id, organizationId)
      : null;

    // 4. Get goals for the case
    const goals = caseInfo ? await this.getGoals(caseInfo.id, organizationId) : [];

    // 5. Get visit number (count of encounters for this patient/case)
    const visitNumber = await this.getVisitNumber(
      encounter.patient_id,
      encounter.case_id,
      encounterId,
      organizationId
    );

    // 6. Get measurements from this encounter (placeholder - observations table)
    const measurements = await this.getMeasurements(encounterId, organizationId);

    // 7. Get previous encounter summaries
    const previousEncounters = await this.getPreviousEncounters(
      encounter.patient_id,
      encounterId,
      organizationId
    );

    // Calculate age
    const age = patient.date_of_birth
      ? Math.floor(
          (Date.now() - patient.date_of_birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        )
      : undefined;

    // Calculate duration if encounter ended
    const durationMinutes =
      encounter.period_end && encounter.period_start
        ? Math.round(
            (encounter.period_end.getTime() - encounter.period_start.getTime()) / (60 * 1000)
          )
        : undefined;

    return {
      patient: {
        firstName: patient.first_name,
        age,
        gender: patient.sex || undefined,
      },
      case: {
        diagnosis: caseInfo?.diagnosis || undefined,
        chiefComplaint: caseInfo?.chief_complaint || undefined,
        goals: goals.map((g) => ({
          description: g.description,
          targetValue: g.target || undefined,
          status: g.lifecycle_status,
        })),
        careStartDate: caseInfo?.start_date?.toISOString().split('T')[0] || undefined,
      },
      encounter: {
        id: encounter.id,
        noteType: encounter.note_type,
        visitNumber,
        durationMinutes,
        encounterClass: encounter.encounter_class,
        visitDate: encounter.period_start.toISOString(),
      },
      measurements,
      previousEncounters,
      treatments: {
        // Placeholder - will be populated when treatment logging is implemented
        exercises: [],
        modalities: [],
        manualTherapy: [],
      },
    };
  }

  /**
   * Get encounter by ID with organization check
   */
  private async getEncounter(
    encounterId: string,
    organizationId: string
  ): Promise<DbEncounterRow | null> {
    const result = await query(
      `SELECT id, patient_id, case_id, note_type, encounter_class,
              period_start, period_end, subjective, objective, assessment, plan
       FROM encounters
       WHERE id = $1 AND organization_id = $2`,
      [encounterId, organizationId]
    );
    return result.rows[0] || null;
  }

  /**
   * Get patient by ID with organization check
   */
  private async getPatient(
    patientId: string,
    organizationId: string
  ): Promise<DbPatientRow | null> {
    const result = await query(
      `SELECT id, first_name, date_of_birth, sex
       FROM patients
       WHERE id = $1 AND organization_id = $2`,
      [patientId, organizationId]
    );
    return result.rows[0] || null;
  }

  /**
   * Get case by ID with organization check
   */
  private async getCase(caseId: string, organizationId: string): Promise<DbCaseRow | null> {
    const result = await query(
      `SELECT id, diagnosis, chief_complaint, start_date
       FROM cases
       WHERE id = $1 AND organization_id = $2`,
      [caseId, organizationId]
    );
    return result.rows[0] || null;
  }

  /**
   * Get goals for a case
   * TODO: Fix column names once we verify schema
   */
  private async getGoals(_caseId: string, _organizationId: string): Promise<DbGoalRow[]> {
    // Bypassing for now to get water flowing through pipes
    return [];
  }

  /**
   * Get visit number (how many encounters before this one)
   */
  private async getVisitNumber(
    patientId: string,
    caseId: string | null,
    currentEncounterId: string,
    organizationId: string
  ): Promise<number> {
    // Count encounters before this one for the same patient/case
    let sql = `
      SELECT COUNT(*) as count
      FROM encounters
      WHERE patient_id = $1
        AND organization_id = $2
        AND created_at < (SELECT created_at FROM encounters WHERE id = $3)
    `;
    const params: (string | null)[] = [patientId, organizationId, currentEncounterId];

    // If case is linked, filter by case
    if (caseId) {
      sql += ` AND case_id = $4`;
      params.push(caseId);
    }

    const result = await query(sql, params);
    return (parseInt(result.rows[0]?.count || '0', 10) + 1); // +1 for current visit
  }

  /**
   * Get measurements from this encounter
   * Currently returns empty - will be populated when observations are linked to encounters
   */
  private async getMeasurements(
    _encounterId: string,
    _organizationId: string
  ): Promise<SoapMeasurement[]> {
    // TODO: Query observations table for measurements linked to this encounter
    // For now, return empty array - ROM data will come from observations in the future
    return [];
  }

  /**
   * Get full content from previous encounters for AI context
   *
   * Returns the last 5 completed encounters with full subjective, assessment,
   * and plan content. This provides the AI with treatment history and helps
   * maintain documentation consistency.
   *
   * Token cost impact: ~200-400 additional tokens (~$0.00003 per note)
   * Quality impact: Significantly improves note continuity and relevance
   */
  private async getPreviousEncounters(
    patientId: string,
    currentEncounterId: string,
    organizationId: string
  ): Promise<PreviousEncounterSummary[]> {
    // Get last 5 completed encounters (expanded from 2 for better context)
    const result = await query(
      `SELECT id, note_type, period_start, subjective, objective, assessment, plan
       FROM encounters
       WHERE patient_id = $1
         AND organization_id = $2
         AND id != $3
         AND status = 'completed'
       ORDER BY period_start DESC
       LIMIT 5`,
      [patientId, organizationId, currentEncounterId]
    );

    // Return full content (no truncation) for better AI context
    return result.rows.map((row: DbEncounterRow) => ({
      date: row.period_start.toISOString().split('T')[0],
      noteType: row.note_type,
      subjective: row.subjective || undefined,
      objective: row.objective || undefined,
      assessment: row.assessment || undefined,
      plan: row.plan || undefined,
    }));
  }
}

/**
 * Singleton instance
 */
let soapContextServiceInstance: SoapContextService | null = null;

/**
 * Get the SOAP context service singleton
 */
export function getSoapContextService(): SoapContextService {
  if (!soapContextServiceInstance) {
    soapContextServiceInstance = new SoapContextService();
  }
  return soapContextServiceInstance;
}
