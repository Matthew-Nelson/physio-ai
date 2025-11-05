/**
 * ROM Session Domain Types
 *
 * Type definitions for range of motion assessment sessions.
 * Contains measurements, SOAP notes, and clinical analysis.
 */

/**
 * ROM Session entity (domain model)
 */
export interface ROMSession {
  id: string;
  organizationId: string;
  patientId: string;
  clinicianId: string;
  caseId?: string;
  sessionDate: string;
  jointType: string;

  // ROM measurements (in degrees)
  flexionDegrees?: number;
  extensionDegrees?: number;
  abductionDegrees?: number;
  adductionDegrees?: number;
  internalRotationDegrees?: number;
  externalRotationDegrees?: number;

  // ML analysis results (JSON)
  keypoints?: Record<string, unknown>;
  mlAnalysis?: Record<string, unknown>;

  // SOAP notes
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;

  // Keyframe tracking (added in migration 003)
  hasKeyframes: boolean;
  keyframeCount: number;

  // Audit
  createdAt: string;
  createdBy: string;
}

/**
 * Database ROM Session row (snake_case)
 */
export interface DbROMSession {
  id: string;
  organization_id: string;
  patient_id: string;
  clinician_id: string;
  case_id?: string;
  session_date: Date;
  joint_type: string;

  // ROM measurements
  flexion_degrees?: number;
  extension_degrees?: number;
  abduction_degrees?: number;
  adduction_degrees?: number;
  internal_rotation_degrees?: number;
  external_rotation_degrees?: number;

  // ML analysis
  keypoints?: Record<string, unknown>;
  ml_analysis?: Record<string, unknown>;

  // SOAP notes
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;

  // Keyframe tracking
  has_keyframes: boolean;
  keyframe_count: number;

  // Audit
  created_at: Date;
  created_by: string;
}

/**
 * Input for creating a ROM session
 */
export interface CreateROMSessionInput {
  patientId: string;
  caseId?: string;
  jointType: string;
  sessionDate?: string;
  flexionDegrees?: number;
  extensionDegrees?: number;
  abductionDegrees?: number;
  adductionDegrees?: number;
  internalRotationDegrees?: number;
  externalRotationDegrees?: number;
  keypoints?: Record<string, unknown>;
  mlAnalysis?: Record<string, unknown>;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
}

/**
 * Input for updating a ROM session
 */
export interface UpdateROMSessionInput {
  flexionDegrees?: number;
  extensionDegrees?: number;
  abductionDegrees?: number;
  adductionDegrees?: number;
  internalRotationDegrees?: number;
  externalRotationDegrees?: number;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
}
