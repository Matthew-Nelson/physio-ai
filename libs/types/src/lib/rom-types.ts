/**
 * Range of Motion (ROM) specific types for clinician web app
 */

import { Keypoint, MomentType } from './types.js';

// ============================================================================
// ROM MEASUREMENT TYPES
// ============================================================================

export interface ROMMeasurement {
  joint: string;
  angle: number;
  range: {
    min: number;
    max: number;
  };
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  timestamp: number;
  confidence: number; // 0-1 confidence score
}

export interface JointAngleMeasurement {
  joint: string;
  currentAngle: number;
  normalRange: {
    min: number;
    max: number;
  };
  deviation: number; // How far from normal range
  quality: 'excellent' | 'good' | 'fair' | 'poor';
}

// ============================================================================
// 3D POSE ANALYSIS TYPES
// ============================================================================

export interface Pose3D {
  keypoints: Keypoint3D[];
  confidence: number;
  timestamp: number;
}

export interface Keypoint3D {
  x: number;
  y: number;
  z: number;
  visibility: number;
  name: string; // e.g., 'left_shoulder', 'right_knee'
}

export interface StereoKeypoints {
  leftCamera: Keypoint[];
  rightCamera: Keypoint[];
  timestamp: number;
}

// ============================================================================
// TRIANGULATION TYPES
// ============================================================================

export interface CameraMatrix {
  intrinsic: number[][]; // 3x3 intrinsic matrix
  distortion: number[]; // Distortion coefficients
  rotation: number[][]; // 3x3 rotation matrix
  translation: number[]; // 3x1 translation vector
}

export interface StereoCalibration {
  leftCamera: CameraMatrix;
  rightCamera: CameraMatrix;
  baseline: number; // Distance between cameras in mm
  confidence: number;
}

export interface TriangulationResult {
  points3D: Keypoint3D[];
  reprojectionError: number;
  confidence: number;
}

// ============================================================================
// MOVEMENT ANALYSIS TYPES
// ============================================================================

export interface MovementAnalysis {
  sessionId: string;
  exerciseType: string;
  duration: number;
  repCount: number;
  quality: {
    overall: number; // 0-100
    depth: number; // 0-100
    tempo: number; // 0-100
    symmetry: number; // 0-100
  };
  measurements: ROMMeasurement[];
  keyMoments: KeyMoment[];
  feedback: string[];
}

export interface KeyMoment {
  timestamp: number;
  type: MomentType;
  description: string;
  keypoints: Keypoint3D[];
  angle: number;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
}

// ============================================================================
// CLINICAL ASSESSMENT TYPES
// ============================================================================

export interface ClinicalAssessment {
  id: string;
  patientId: string;
  clinicianId: string;
  sessionId: string;
  assessmentDate: string;
  findings: ClinicalFinding[];
  recommendations: string[];
  followUpRequired: boolean;
  followUpDate?: string;
}

export interface ClinicalFinding {
  joint: string;
  measurement: ROMMeasurement;
  interpretation: string;
  severity: 'mild' | 'moderate' | 'severe';
  notes?: string;
}

// ============================================================================
// EXERCISE PROTOCOL TYPES
// ============================================================================

export interface ExerciseProtocol {
  id: string;
  name: string;
  description: string;
  instructions: string[];
  cameraSetup: {
    leftCamera: CameraPosition;
    rightCamera: CameraPosition;
    baseline: number; // mm
  };
  measurementPoints: MeasurementPoint[];
  qualityCriteria: QualityCriteria;
}

export interface CameraPosition {
  angle: 'side' | 'front' | 'angled';
  height: number; // cm from ground
  distance: number; // cm from subject
  instructions: string;
}

export interface MeasurementPoint {
  joint: string;
  description: string;
  normalRange: {
    min: number;
    max: number;
  };
  criticalMoments: MomentType[];
}

export interface QualityCriteria {
  minConfidence: number; // 0-1
  maxReprojectionError: number; // pixels
  minKeypointVisibility: number; // 0-1
  requiredKeypoints: string[]; // Required keypoint names
}
