import { Keypoint } from '../services/poseDetectionService';

/**
 * Calculate the angle between three points
 * @param point1 - First point (e.g., shoulder)
 * @param point2 - Middle point (e.g., hip) - the vertex of the angle
 * @param point3 - Third point (e.g., knee)
 * @returns Angle in degrees (0-180)
 */
export function calculateAngle(
  point1: { x: number; y: number },
  point2: { x: number; y: number },
  point3: { x: number; y: number }
): number {
  // Calculate vectors
  const vector1 = {
    x: point1.x - point2.x,
    y: point1.y - point2.y,
  };

  const vector2 = {
    x: point3.x - point2.x,
    y: point3.y - point2.y,
  };

  // Calculate dot product
  const dotProduct = vector1.x * vector2.x + vector1.y * vector2.y;

  // Calculate magnitudes
  const magnitude1 = Math.sqrt(vector1.x ** 2 + vector1.y ** 2);
  const magnitude2 = Math.sqrt(vector2.x ** 2 + vector2.y ** 2);

  // Calculate angle in radians
  const angleRadians = Math.acos(dotProduct / (magnitude1 * magnitude2));

  // Convert to degrees
  const angleDegrees = (angleRadians * 180) / Math.PI;

  return angleDegrees;
}

/**
 * Calculate knee angle (hip-knee-ankle)
 * @param hip - Hip keypoint
 * @param knee - Knee keypoint
 * @param ankle - Ankle keypoint
 * @returns Knee angle in degrees
 */
export function calculateKneeAngle(
  hip: Keypoint,
  knee: Keypoint,
  ankle: Keypoint
): number {
  return calculateAngle(hip.position, knee.position, ankle.position);
}

/**
 * Calculate hip angle (shoulder-hip-knee)
 * @param shoulder - Shoulder keypoint
 * @param hip - Hip keypoint
 * @param knee - Knee keypoint
 * @returns Hip angle in degrees
 */
export function calculateHipAngle(
  shoulder: Keypoint,
  hip: Keypoint,
  knee: Keypoint
): number {
  return calculateAngle(shoulder.position, hip.position, knee.position);
}

/**
 * Calculate back angle relative to vertical
 * @param shoulder - Shoulder keypoint
 * @param hip - Hip keypoint
 * @returns Angle from vertical in degrees (0 = perfectly vertical)
 */
export function calculateBackAngle(shoulder: Keypoint, hip: Keypoint): number {
  // Create a vertical reference point above the hip
  const verticalPoint = {
    x: hip.position.x,
    y: hip.position.y - 100, // 100 pixels above hip
  };

  return calculateAngle(verticalPoint, hip.position, shoulder.position);
}

/**
 * Calculate the angle of a line relative to horizontal
 * @param point1 - First point
 * @param point2 - Second point
 * @returns Angle from horizontal in degrees (-90 to 90)
 */
export function calculateLineAngle(
  point1: { x: number; y: number },
  point2: { x: number; y: number }
): number {
  const deltaY = point2.y - point1.y;
  const deltaX = point2.x - point1.x;
  const angleRadians = Math.atan2(deltaY, deltaX);
  const angleDegrees = (angleRadians * 180) / Math.PI;
  return angleDegrees;
}

/**
 * Check if knees are aligned properly (not going past toes)
 * @param knee - Knee keypoint
 * @param ankle - Ankle keypoint
 * @param threshold - Allowable distance in pixels (default: 20)
 * @returns true if knees are properly aligned
 */
export function checkKneeAlignment(
  knee: Keypoint,
  ankle: Keypoint,
  threshold: number = 20
): boolean {
  // In a proper squat, knee.x should be less than or equal to ankle.x + threshold
  // (assuming person is facing right, adjust if facing left)
  return knee.position.x <= ankle.position.x + threshold;
}

/**
 * Check if squat depth is adequate
 * @param hip - Hip keypoint
 * @param knee - Knee keypoint
 * @returns true if hips are below knees (adequate depth)
 */
export function checkSquatDepth(hip: Keypoint, knee: Keypoint): boolean {
  // In a proper squat, hips should go below knee level
  // Note: In screen coordinates, y increases downward
  return hip.position.y > knee.position.y;
}

/**
 * Check if back angle is within acceptable range
 * @param backAngle - Angle from vertical in degrees
 * @param minAngle - Minimum acceptable angle (default: 70)
 * @param maxAngle - Maximum acceptable angle (default: 110)
 * @returns true if back angle is acceptable
 */
export function checkBackAngle(
  backAngle: number,
  minAngle: number = 70,
  maxAngle: number = 110
): boolean {
  return backAngle >= minAngle && backAngle <= maxAngle;
}

/**
 * Calculate distance between two points
 * @param point1 - First point
 * @param point2 - Second point
 * @returns Distance in pixels
 */
export function calculateDistance(
  point1: { x: number; y: number },
  point2: { x: number; y: number }
): number {
  const deltaX = point2.x - point1.x;
  const deltaY = point2.y - point1.y;
  return Math.sqrt(deltaX ** 2 + deltaY ** 2);
}

/**
 * Calculate the midpoint between two points
 * @param point1 - First point
 * @param point2 - Second point
 * @returns Midpoint coordinates
 */
export function calculateMidpoint(
  point1: { x: number; y: number },
  point2: { x: number; y: number }
): { x: number; y: number } {
  return {
    x: (point1.x + point2.x) / 2,
    y: (point1.y + point2.y) / 2,
  };
}

/**
 * Normalize angle to 0-360 range
 * @param angle - Angle in degrees
 * @returns Normalized angle
 */
export function normalizeAngle(angle: number): number {
  let normalized = angle % 360;
  if (normalized < 0) {
    normalized += 360;
  }
  return normalized;
}

/**
 * Check if a keypoint is valid (has sufficient confidence)
 * @param keypoint - Keypoint to check
 * @param minConfidence - Minimum confidence threshold (default: 0.3)
 * @returns true if keypoint is valid
 */
export function isKeypointValid(
  keypoint: Keypoint,
  minConfidence: number = 0.3
): boolean {
  return keypoint.score >= minConfidence;
}

/**
 * Average multiple angles
 * @param angles - Array of angles in degrees
 * @returns Average angle
 */
export function averageAngles(angles: number[]): number {
  if (angles.length === 0) return 0;
  const sum = angles.reduce((acc, angle) => acc + angle, 0);
  return sum / angles.length;
}

/**
 * Validate squat form based on joint angles
 * @param kneeAngle - Knee angle in degrees
 * @param hipAngle - Hip angle in degrees
 * @param backAngle - Back angle from vertical in degrees
 * @returns Validation result with feedback
 */
export function validateSquatForm(
  kneeAngle: number | null,
  hipAngle: number | null,
  backAngle: number | null
): { isValid: boolean; feedback: string[]; score: number } {
  const feedback: string[] = [];
  let score = 100;

  // Ideal ranges (from exercise database)
  const IDEAL_KNEE_RANGE = { min: 80, max: 100 };
  const IDEAL_HIP_RANGE = { min: 70, max: 110 };
  const IDEAL_BACK_RANGE = { min: 70, max: 110 };

  // Check knee angle
  if (kneeAngle === null) {
    feedback.push('Unable to detect knee angle');
    score -= 30;
  } else if (kneeAngle < IDEAL_KNEE_RANGE.min) {
    feedback.push('Squat too deep - ease up slightly');
    score -= 15;
  } else if (kneeAngle > IDEAL_KNEE_RANGE.max) {
    feedback.push('Not deep enough - squat lower');
    score -= 20;
  } else {
    feedback.push('Perfect squat depth!');
  }

  // Check hip angle
  if (hipAngle === null) {
    feedback.push('Unable to detect hip angle');
    score -= 30;
  } else if (hipAngle < IDEAL_HIP_RANGE.min || hipAngle > IDEAL_HIP_RANGE.max) {
    feedback.push('Adjust hip position for better form');
    score -= 15;
  } else {
    feedback.push('Good hip alignment');
  }

  // Check back angle
  if (backAngle === null) {
    feedback.push('Unable to detect back position');
    score -= 30;
  } else if (backAngle < IDEAL_BACK_RANGE.min) {
    feedback.push('Back too rounded - keep chest up');
    score -= 25;
  } else if (backAngle > IDEAL_BACK_RANGE.max) {
    feedback.push('Leaning too far back - adjust posture');
    score -= 15;
  } else {
    feedback.push('Excellent back position!');
  }

  return {
    isValid: score >= 70,
    feedback,
    score: Math.max(0, score),
  };
}

