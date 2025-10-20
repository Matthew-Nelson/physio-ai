/**
 * ROM Angle Calculator
 *
 * Computes joint angles from 3D landmarks using biomechanical formulas.
 * Based on standard physical therapy measurement techniques.
 */

import { Landmark, LANDMARK_INDICES } from '../mediapipe/pose-detector';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Calculate the angle between three points (in degrees)
 * Uses the dot product formula: angle = arccos(v1 · v2 / (|v1| * |v2|))
 */
function calculateAngle(
  point1: Point3D,
  vertex: Point3D,
  point2: Point3D
): number {
  // Create vectors from vertex to point1 and point2
  const v1 = {
    x: point1.x - vertex.x,
    y: point1.y - vertex.y,
    z: point1.z - vertex.z,
  };

  const v2 = {
    x: point2.x - vertex.x,
    y: point2.y - vertex.y,
    z: point2.z - vertex.z,
  };

  // Calculate dot product
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;

  // Calculate magnitudes
  const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2 + v1.z ** 2);
  const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2 + v2.z ** 2);

  // Avoid division by zero
  if (mag1 === 0 || mag2 === 0) {
    return 0;
  }

  // Calculate angle in radians, then convert to degrees
  const angleRad = Math.acos(Math.max(-1, Math.min(1, dot / (mag1 * mag2))));
  const angleDeg = (angleRad * 180) / Math.PI;

  return angleDeg;
}

/**
 * Get landmark by index, return null if missing or low confidence
 */
function getLandmark(
  landmarks: Landmark[],
  index: number,
  minConfidence = 0.5
): Point3D | null {
  const lm = landmarks[index];
  if (!lm || lm.c < minConfidence) {
    return null;
  }
  return { x: lm.x, y: lm.y, z: lm.z };
}

/**
 * Calculate knee flexion/extension angle
 * Uses hip, knee, and ankle landmarks
 *
 * Normal ranges:
 * - Flexion: 0-135° (full flexion)
 * - Extension: 0° (straight leg)
 */
export function calculateKneeAngle(
  landmarks: Landmark[],
  side: 'left' | 'right'
): number | null {
  const hipIndex =
    side === 'left' ? LANDMARK_INDICES.LEFT_HIP : LANDMARK_INDICES.RIGHT_HIP;
  const kneeIndex =
    side === 'left' ? LANDMARK_INDICES.LEFT_KNEE : LANDMARK_INDICES.RIGHT_KNEE;
  const ankleIndex =
    side === 'left'
      ? LANDMARK_INDICES.LEFT_ANKLE
      : LANDMARK_INDICES.RIGHT_ANKLE;

  const hip = getLandmark(landmarks, hipIndex);
  const knee = getLandmark(landmarks, kneeIndex);
  const ankle = getLandmark(landmarks, ankleIndex);

  if (!hip || !knee || !ankle) {
    return null;
  }

  return calculateAngle(hip, knee, ankle);
}

/**
 * Calculate hip flexion/extension angle
 * Uses shoulder, hip, and knee landmarks
 *
 * Normal ranges:
 * - Flexion: 0-120°
 * - Extension: 0-15°
 */
export function calculateHipAngle(
  landmarks: Landmark[],
  side: 'left' | 'right'
): number | null {
  const shoulderIndex =
    side === 'left'
      ? LANDMARK_INDICES.LEFT_SHOULDER
      : LANDMARK_INDICES.RIGHT_SHOULDER;
  const hipIndex =
    side === 'left' ? LANDMARK_INDICES.LEFT_HIP : LANDMARK_INDICES.RIGHT_HIP;
  const kneeIndex =
    side === 'left' ? LANDMARK_INDICES.LEFT_KNEE : LANDMARK_INDICES.RIGHT_KNEE;

  const shoulder = getLandmark(landmarks, shoulderIndex);
  const hip = getLandmark(landmarks, hipIndex);
  const knee = getLandmark(landmarks, kneeIndex);

  if (!shoulder || !hip || !knee) {
    return null;
  }

  return calculateAngle(shoulder, hip, knee);
}

/**
 * Calculate shoulder flexion/extension angle
 * Uses ear, shoulder, and elbow landmarks
 *
 * Normal ranges:
 * - Flexion: 0-180°
 * - Extension: 0-45°
 */
export function calculateShoulderAngle(
  landmarks: Landmark[],
  side: 'left' | 'right'
): number | null {
  const hipIndex =
    side === 'left' ? LANDMARK_INDICES.LEFT_HIP : LANDMARK_INDICES.RIGHT_HIP;
  const shoulderIndex =
    side === 'left'
      ? LANDMARK_INDICES.LEFT_SHOULDER
      : LANDMARK_INDICES.RIGHT_SHOULDER;
  const elbowIndex =
    side === 'left'
      ? LANDMARK_INDICES.LEFT_ELBOW
      : LANDMARK_INDICES.RIGHT_ELBOW;

  const hip = getLandmark(landmarks, hipIndex);
  const shoulder = getLandmark(landmarks, shoulderIndex);
  const elbow = getLandmark(landmarks, elbowIndex);

  if (!hip || !shoulder || !elbow) {
    return null;
  }

  return calculateAngle(hip, shoulder, elbow);
}

/**
 * Calculate elbow flexion/extension angle
 * Uses shoulder, elbow, and wrist landmarks
 *
 * Normal ranges:
 * - Flexion: 0-150°
 * - Extension: 0° (straight arm)
 */
export function calculateElbowAngle(
  landmarks: Landmark[],
  side: 'left' | 'right'
): number | null {
  const shoulderIndex =
    side === 'left'
      ? LANDMARK_INDICES.LEFT_SHOULDER
      : LANDMARK_INDICES.RIGHT_SHOULDER;
  const elbowIndex =
    side === 'left'
      ? LANDMARK_INDICES.LEFT_ELBOW
      : LANDMARK_INDICES.RIGHT_ELBOW;
  const wristIndex =
    side === 'left'
      ? LANDMARK_INDICES.LEFT_WRIST
      : LANDMARK_INDICES.RIGHT_WRIST;

  const shoulder = getLandmark(landmarks, shoulderIndex);
  const elbow = getLandmark(landmarks, elbowIndex);
  const wrist = getLandmark(landmarks, wristIndex);

  if (!shoulder || !elbow || !wrist) {
    return null;
  }

  return calculateAngle(shoulder, elbow, wrist);
}

/**
 * Calculate all joint angles for a given set of landmarks
 */
export function calculateAllAngles(
  landmarks: Landmark[]
): Record<string, number> {
  const angles: Record<string, number> = {};

  // Knee angles
  const leftKnee = calculateKneeAngle(landmarks, 'left');
  const rightKnee = calculateKneeAngle(landmarks, 'right');
  if (leftKnee !== null) angles.leftKneeFlexion = leftKnee;
  if (rightKnee !== null) angles.rightKneeFlexion = rightKnee;

  // Hip angles
  const leftHip = calculateHipAngle(landmarks, 'left');
  const rightHip = calculateHipAngle(landmarks, 'right');
  if (leftHip !== null) angles.leftHipFlexion = leftHip;
  if (rightHip !== null) angles.rightHipFlexion = rightHip;

  // Shoulder angles
  const leftShoulder = calculateShoulderAngle(landmarks, 'left');
  const rightShoulder = calculateShoulderAngle(landmarks, 'right');
  if (leftShoulder !== null) angles.leftShoulderFlexion = leftShoulder;
  if (rightShoulder !== null) angles.rightShoulderFlexion = rightShoulder;

  // Elbow angles
  const leftElbow = calculateElbowAngle(landmarks, 'left');
  const rightElbow = calculateElbowAngle(landmarks, 'right');
  if (leftElbow !== null) angles.leftElbowFlexion = leftElbow;
  if (rightElbow !== null) angles.rightElbowFlexion = rightElbow;

  return angles;
}

/**
 * Normal ROM ranges for reference
 */
export const NORMAL_ROM_RANGES = {
  knee: {
    flexion: { min: 0, max: 135, optimal: 130 },
    extension: { min: -10, max: 0, optimal: 0 },
  },
  hip: {
    flexion: { min: 0, max: 120, optimal: 115 },
    extension: { min: 0, max: 15, optimal: 10 },
  },
  shoulder: {
    flexion: { min: 0, max: 180, optimal: 170 },
    extension: { min: 0, max: 45, optimal: 40 },
  },
  elbow: {
    flexion: { min: 0, max: 150, optimal: 145 },
    extension: { min: -10, max: 0, optimal: 0 },
  },
};

/**
 * Get deviation from normal range
 */
export function getDeviation(
  angle: number,
  joint: keyof typeof NORMAL_ROM_RANGES,
  movement: 'flexion' | 'extension'
): {
  deviation: number;
  status: 'normal' | 'limited' | 'excessive';
} {
  const range = NORMAL_ROM_RANGES[joint][movement];

  if (angle < range.min) {
    return {
      deviation: range.min - angle,
      status: 'limited',
    };
  } else if (angle > range.max) {
    return {
      deviation: angle - range.max,
      status: 'excessive',
    };
  } else {
    return {
      deviation: 0,
      status: 'normal',
    };
  }
}

