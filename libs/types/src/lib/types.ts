/**
 * Shared TypeScript types for Physio AI Platform
 * Extracted from GraphQL schema for reuse across apps
 */

import { ROMMeasurement } from './rom-types.js';

// ============================================================================
// USER & AUTHENTICATION TYPES
// ============================================================================

// MVP: Simplified to 3 core roles
export enum UserRole {
  CLINICIAN = 'CLINICIAN',
  CLINIC_ADMIN = 'CLINIC_ADMIN',
  PATIENT = 'PATIENT',
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  organizationId?: string;
  mfaEnabled: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface CreateUserInput {
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId?: string;
  password?: string;
}

export interface UpdateUserInput {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

// ============================================================================
// EXERCISE TYPES
// ============================================================================

export enum CameraAngle {
  SIDE_VIEW = 'SIDE_VIEW',
  FRONT_VIEW = 'FRONT_VIEW',
  ANGLED_VIEW = 'ANGLED_VIEW',
}

export interface JointAngleRange {
  joint: string;
  min: number;
  max: number;
  description?: string;
}

export interface Exercise {
  id: string;
  name: string;
  description?: string;
  idealAngles: JointAngleRange[];
  instructions: string[];
  cameraAngle: CameraAngle;
  setupInstructions?: string;
  createdAt: string;
}

// ============================================================================
// POSE DETECTION & KEYPOINT TYPES
// ============================================================================

export interface Keypoint {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export enum MomentType {
  REP_START = 'REP_START',
  REP_BOTTOM = 'REP_BOTTOM',
  REP_TOP = 'REP_TOP',
}

export interface KeyframeMoment {
  timestamp: number;
  frameImage: string;
  frameWidth: number;
  frameHeight: number;
  keypoints: Keypoint[];
  momentType: MomentType;
  formScore: number;
  feedback: string[];
}

// ============================================================================
// JOINT & MOVEMENT ANALYSIS TYPES
// ============================================================================

export interface JointMetric {
  joint: string;
  angle: number;
  timestamp: number;
}

export interface JointMetricInput {
  joint: string;
  angle: number;
  timestamp: number;
}

// ============================================================================
// SESSION TYPES
// ============================================================================

export interface ExerciseSession {
  id: string;
  userId: string;
  exerciseId: string;
  performedAt: string;
  repCount: number;
  averageFormScore: number;
  jointMetrics: JointMetric[];
  feedback: string[];
  duration?: number; // in seconds
  keyframeMoments?: KeyframeMoment[];
  createdAt: string;
}

export interface LogSessionInput {
  exerciseId: string;
  repCount: number;
  averageFormScore: number;
  jointMetrics: JointMetricInput[];
  feedback: string[];
  duration?: number;
  videoData?: string; // Base64 encoded H.264 video for ML analysis (optional for test mode)
}

// ============================================================================
// ROM ANALYSIS TYPES (For Clinician Web App)
// ============================================================================

export interface ROMAnalysis {
  id: string;
  sessionId: string;
  patientId: string;
  clinicianId: string;
  exerciseType: string;
  measurements: ROMMeasurement[];
  overallScore: number;
  summary: string;
  createdAt: string;
}


// ============================================================================
// SOAP NOTE TYPES
// ============================================================================

export interface SOAPNote {
  id: string;
  patientId: string;
  clinicianId: string;
  sessionId: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  romData?: ROMAnalysis;
  createdAt: string;
  updatedAt: string;
}

export interface SOAPNoteInput {
  patientId: string;
  sessionId: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
}

// ============================================================================
// CAMERA & CALIBRATION TYPES
// ============================================================================

export interface CameraCalibration {
  id: string;
  cameraId: string;
  intrinsicMatrix: number[][];
  distortionCoefficients: number[];
  rotationMatrix: number[][];
  translationVector: number[];
  baseline: number; // Distance between cameras in mm
  createdAt: string;
}

export interface StereoCameraSetup {
  leftCamera: CameraInfo;
  rightCamera: CameraInfo;
  calibration: CameraCalibration;
}

export interface CameraInfo {
  id: string;
  label: string;
  deviceId: string;
  resolution: {
    width: number;
    height: number;
  };
  fps: number;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ============================================================================
// ERROR TYPES
// ============================================================================

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
}

export class PhysioAIError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'PhysioAIError';
  }
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export type Timestamp = string; // ISO 8601 timestamp
export type ID = string; // UUID or similar identifier
export type JSON = Record<string, any>; // Generic JSON object

// ============================================================================
// GRAPHQL QUERY/MUTATION TYPES
// ============================================================================

export interface GraphQLContext {
  user?: User;
  request: Request;
  response: Response;
}

export interface GraphQLResolver<T = any, A = any> {
  (parent: T, args: A, context: GraphQLContext): Promise<any> | any;
}
