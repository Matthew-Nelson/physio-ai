/**
 * Capture Readiness Detection
 *
 * Utilities for detecting:
 * 1. Ready signal gestures (hand raised)
 * 2. Position validation (required body parts visible)
 *
 * These work with MediaPipe Pose landmarks (33 points).
 */

import { Landmark, POSE_LANDMARK_INDICES } from '../mediapipe/use-pose-landmarker';
import { MovementType, getMovementConfig } from './movement-config';

// Landmark index type
const L = POSE_LANDMARK_INDICES;

/**
 * Minimum confidence threshold for landmark detection
 */
const MIN_CONFIDENCE = 0.6;

/**
 * Ready signal types we can detect
 */
export type ReadySignalType = 'hand-raised' | 'both-hands-raised' | 'thumbs-up';

/**
 * Result of ready signal detection
 */
export interface ReadySignalResult {
  isReady: boolean;
  signalType: ReadySignalType;
  confidence: number;
  message: string;
}

/**
 * Result of position validation
 */
export interface PositionValidationResult {
  isValid: boolean;
  missingLandmarks: string[];
  lowConfidenceLandmarks: string[];
  suggestions: string[];
  overallConfidence: number;
}

/**
 * Landmark requirements per movement type
 */
interface LandmarkRequirement {
  index: number;
  name: string;
  minConfidence: number;
}

/**
 * Get required landmarks for a movement type
 */
function getRequiredLandmarks(movementType: MovementType): LandmarkRequirement[] {
  const config = getMovementConfig(movementType);
  const requirements: LandmarkRequirement[] = [];

  // Always need core body landmarks
  const coreLandmarks = [
    { index: L.LEFT_SHOULDER, name: 'Left Shoulder', minConfidence: MIN_CONFIDENCE },
    { index: L.RIGHT_SHOULDER, name: 'Right Shoulder', minConfidence: MIN_CONFIDENCE },
    { index: L.LEFT_HIP, name: 'Left Hip', minConfidence: MIN_CONFIDENCE },
    { index: L.RIGHT_HIP, name: 'Right Hip', minConfidence: MIN_CONFIDENCE },
  ];

  // Movement-specific requirements
  switch (movementType) {
    // Shoulder movements - need arm landmarks
    case 'shoulder-flexion':
    case 'shoulder-abduction':
    case 'shoulder-external-rotation':
    case 'shoulder-internal-rotation':
      if (config.side === 'left' || !config.side) {
        requirements.push(
          { index: L.LEFT_SHOULDER, name: 'Left Shoulder', minConfidence: 0.7 },
          { index: L.LEFT_ELBOW, name: 'Left Elbow', minConfidence: MIN_CONFIDENCE },
          { index: L.LEFT_WRIST, name: 'Left Wrist', minConfidence: MIN_CONFIDENCE },
        );
      }
      if (config.side === 'right' || !config.side) {
        requirements.push(
          { index: L.RIGHT_SHOULDER, name: 'Right Shoulder', minConfidence: 0.7 },
          { index: L.RIGHT_ELBOW, name: 'Right Elbow', minConfidence: MIN_CONFIDENCE },
          { index: L.RIGHT_WRIST, name: 'Right Wrist', minConfidence: MIN_CONFIDENCE },
        );
      }
      break;

    // Elbow movements
    case 'elbow-flexion':
      if (config.side === 'left' || !config.side) {
        requirements.push(
          { index: L.LEFT_SHOULDER, name: 'Left Shoulder', minConfidence: MIN_CONFIDENCE },
          { index: L.LEFT_ELBOW, name: 'Left Elbow', minConfidence: 0.7 },
          { index: L.LEFT_WRIST, name: 'Left Wrist', minConfidence: MIN_CONFIDENCE },
        );
      }
      if (config.side === 'right' || !config.side) {
        requirements.push(
          { index: L.RIGHT_SHOULDER, name: 'Right Shoulder', minConfidence: MIN_CONFIDENCE },
          { index: L.RIGHT_ELBOW, name: 'Right Elbow', minConfidence: 0.7 },
          { index: L.RIGHT_WRIST, name: 'Right Wrist', minConfidence: MIN_CONFIDENCE },
        );
      }
      break;

    // Knee movements
    case 'knee-flexion':
    case 'knee-extension':
      if (config.side === 'left' || !config.side) {
        requirements.push(
          { index: L.LEFT_HIP, name: 'Left Hip', minConfidence: MIN_CONFIDENCE },
          { index: L.LEFT_KNEE, name: 'Left Knee', minConfidence: 0.7 },
          { index: L.LEFT_ANKLE, name: 'Left Ankle', minConfidence: MIN_CONFIDENCE },
        );
      }
      if (config.side === 'right' || !config.side) {
        requirements.push(
          { index: L.RIGHT_HIP, name: 'Right Hip', minConfidence: MIN_CONFIDENCE },
          { index: L.RIGHT_KNEE, name: 'Right Knee', minConfidence: 0.7 },
          { index: L.RIGHT_ANKLE, name: 'Right Ankle', minConfidence: MIN_CONFIDENCE },
        );
      }
      break;

    // Hip movements
    case 'hip-flexion':
    case 'hip-abduction':
      requirements.push(...coreLandmarks);
      if (config.side === 'left' || !config.side) {
        requirements.push(
          { index: L.LEFT_KNEE, name: 'Left Knee', minConfidence: MIN_CONFIDENCE },
          { index: L.LEFT_ANKLE, name: 'Left Ankle', minConfidence: MIN_CONFIDENCE },
        );
      }
      if (config.side === 'right' || !config.side) {
        requirements.push(
          { index: L.RIGHT_KNEE, name: 'Right Knee', minConfidence: MIN_CONFIDENCE },
          { index: L.RIGHT_ANKLE, name: 'Right Ankle', minConfidence: MIN_CONFIDENCE },
        );
      }
      break;

    default:
      // Generic - just need core landmarks
      requirements.push(...coreLandmarks);
  }

  // Deduplicate
  const seen = new Set<number>();
  return requirements.filter((r) => {
    if (seen.has(r.index)) return false;
    seen.add(r.index);
    return true;
  });
}

/**
 * Get a landmark by index, return null if missing
 */
function getLandmark(landmarks: Landmark[], index: number): Landmark | null {
  const lm = landmarks.find((l) => l.i === index);
  return lm || null;
}

/**
 * Detect ready signal gesture
 *
 * Current implementation: "Hand raised above shoulder"
 * - Detects either hand raised above shoulder level
 * - Clear to users, universal gesture
 * - Works with our available landmarks
 *
 * Future: Can add more sophisticated gestures if we integrate MediaPipe Hands
 */
export function detectReadySignal(
  landmarks: Landmark[],
  signalType: ReadySignalType = 'hand-raised'
): ReadySignalResult {
  const result: ReadySignalResult = {
    isReady: false,
    signalType,
    confidence: 0,
    message: 'Waiting for ready signal...',
  };

  if (!landmarks || landmarks.length === 0) {
    result.message = 'No pose detected';
    return result;
  }

  switch (signalType) {
    case 'hand-raised': {
      // Detect one hand raised above shoulder
      const leftShoulder = getLandmark(landmarks, L.LEFT_SHOULDER);
      const rightShoulder = getLandmark(landmarks, L.RIGHT_SHOULDER);
      const leftWrist = getLandmark(landmarks, L.LEFT_WRIST);
      const rightWrist = getLandmark(landmarks, L.RIGHT_WRIST);
      const leftIndex = getLandmark(landmarks, L.LEFT_INDEX);
      const rightIndex = getLandmark(landmarks, L.RIGHT_INDEX);

      // Use index finger if available, otherwise wrist
      const leftHand = leftIndex || leftWrist;
      const rightHand = rightIndex || rightWrist;

      const leftRaised =
        leftShoulder &&
        leftHand &&
        leftShoulder.c > MIN_CONFIDENCE &&
        leftHand.c > MIN_CONFIDENCE &&
        leftHand.y < leftShoulder.y - 0.05; // Hand above shoulder (y increases downward)

      const rightRaised =
        rightShoulder &&
        rightHand &&
        rightShoulder.c > MIN_CONFIDENCE &&
        rightHand.c > MIN_CONFIDENCE &&
        rightHand.y < rightShoulder.y - 0.05;

      if (leftRaised || rightRaised) {
        const confidence = Math.max(
          leftRaised ? Math.min(leftShoulder!.c, leftHand!.c) : 0,
          rightRaised ? Math.min(rightShoulder!.c, rightHand!.c) : 0
        );
        result.isReady = true;
        result.confidence = confidence;
        result.message = 'Ready signal detected! ✋';
      } else {
        result.message = 'Raise your hand above your shoulder when ready';
      }
      break;
    }

    case 'both-hands-raised': {
      // Detect both hands raised above shoulders
      const leftShoulder = getLandmark(landmarks, L.LEFT_SHOULDER);
      const rightShoulder = getLandmark(landmarks, L.RIGHT_SHOULDER);
      const leftWrist = getLandmark(landmarks, L.LEFT_WRIST);
      const rightWrist = getLandmark(landmarks, L.RIGHT_WRIST);

      const leftRaised =
        leftShoulder &&
        leftWrist &&
        leftShoulder.c > MIN_CONFIDENCE &&
        leftWrist.c > MIN_CONFIDENCE &&
        leftWrist.y < leftShoulder.y - 0.05;

      const rightRaised =
        rightShoulder &&
        rightWrist &&
        rightShoulder.c > MIN_CONFIDENCE &&
        rightWrist.c > MIN_CONFIDENCE &&
        rightWrist.y < rightShoulder.y - 0.05;

      if (leftRaised && rightRaised) {
        result.isReady = true;
        result.confidence = Math.min(
          leftShoulder!.c,
          rightShoulder!.c,
          leftWrist!.c,
          rightWrist!.c
        );
        result.message = 'Ready signal detected! 🙌';
      } else if (leftRaised) {
        result.message = 'Raise your right hand too';
      } else if (rightRaised) {
        result.message = 'Raise your left hand too';
      } else {
        result.message = 'Raise both hands above your shoulders when ready';
      }
      break;
    }

    case 'thumbs-up': {
      // Detect thumb higher than other fingers (approximate thumbs up)
      // This is limited with our landmarks - we can detect thumb above wrist
      const rightThumb = getLandmark(landmarks, L.RIGHT_THUMB);
      const rightWrist = getLandmark(landmarks, L.RIGHT_WRIST);
      const rightIndex = getLandmark(landmarks, L.RIGHT_INDEX);

      const leftThumb = getLandmark(landmarks, L.LEFT_THUMB);
      const leftWrist = getLandmark(landmarks, L.LEFT_WRIST);
      const leftIndex = getLandmark(landmarks, L.LEFT_INDEX);

      // Thumbs up: thumb above wrist and above index finger
      const rightThumbsUp =
        rightThumb &&
        rightWrist &&
        rightIndex &&
        rightThumb.c > MIN_CONFIDENCE &&
        rightThumb.y < rightWrist.y - 0.03 &&
        rightThumb.y < rightIndex.y;

      const leftThumbsUp =
        leftThumb &&
        leftWrist &&
        leftIndex &&
        leftThumb.c > MIN_CONFIDENCE &&
        leftThumb.y < leftWrist.y - 0.03 &&
        leftThumb.y < leftIndex.y;

      if (rightThumbsUp || leftThumbsUp) {
        result.isReady = true;
        result.confidence = rightThumbsUp
          ? rightThumb!.c
          : leftThumb!.c;
        result.message = 'Thumbs up detected! 👍';
      } else {
        result.message = 'Show a thumbs up when ready';
      }
      break;
    }
  }

  return result;
}

/**
 * Validate that required body parts are visible for a movement
 */
export function validatePosition(
  landmarks: Landmark[],
  movementType: MovementType
): PositionValidationResult {
  const result: PositionValidationResult = {
    isValid: true,
    missingLandmarks: [],
    lowConfidenceLandmarks: [],
    suggestions: [],
    overallConfidence: 0,
  };

  if (!landmarks || landmarks.length === 0) {
    result.isValid = false;
    result.suggestions.push('No pose detected. Please step into view of the camera.');
    return result;
  }

  const requirements = getRequiredLandmarks(movementType);
  let totalConfidence = 0;
  let count = 0;

  for (const req of requirements) {
    const landmark = getLandmark(landmarks, req.index);

    if (!landmark) {
      result.isValid = false;
      result.missingLandmarks.push(req.name);
    } else if (landmark.c < req.minConfidence) {
      result.lowConfidenceLandmarks.push(`${req.name} (${Math.round(landmark.c * 100)}%)`);
      if (landmark.c < MIN_CONFIDENCE) {
        result.isValid = false;
      }
      totalConfidence += landmark.c;
      count++;
    } else {
      totalConfidence += landmark.c;
      count++;
    }
  }

  result.overallConfidence = count > 0 ? totalConfidence / count : 0;

  // Generate helpful suggestions
  if (result.missingLandmarks.length > 0) {
    const missing = result.missingLandmarks.slice(0, 3).join(', ');
    result.suggestions.push(`Cannot see: ${missing}`);

    // Movement-specific suggestions
    if (result.missingLandmarks.some((l) => l.includes('Shoulder') || l.includes('Arm'))) {
      result.suggestions.push('Step back or adjust camera to show your upper body');
    }
    if (result.missingLandmarks.some((l) => l.includes('Knee') || l.includes('Ankle'))) {
      result.suggestions.push('Step back or adjust camera to show your lower body');
    }
  }

  if (result.lowConfidenceLandmarks.length > 0) {
    result.suggestions.push('Improve lighting or move to clearer background');
  }

  return result;
}

/**
 * Combined readiness check - both signal and position
 */
export interface CaptureReadinessResult {
  isReady: boolean;
  readySignal: ReadySignalResult;
  positionValidation: PositionValidationResult;
  canProceed: boolean;
  primaryMessage: string;
}

export function checkCaptureReadiness(
  landmarks: Landmark[],
  movementType: MovementType,
  signalType: ReadySignalType = 'hand-raised'
): CaptureReadinessResult {
  const positionValidation = validatePosition(landmarks, movementType);
  const readySignal = detectReadySignal(landmarks, signalType);

  // Position must be valid, but ready signal is the trigger
  const canProceed = positionValidation.isValid;
  const isReady = canProceed && readySignal.isReady;

  let primaryMessage: string;
  if (!positionValidation.isValid) {
    primaryMessage = positionValidation.suggestions[0] || 'Adjust your position';
  } else if (!readySignal.isReady) {
    primaryMessage = readySignal.message;
  } else {
    primaryMessage = 'Ready! Starting countdown...';
  }

  return {
    isReady,
    readySignal,
    positionValidation,
    canProceed,
    primaryMessage,
  };
}

/**
 * Movement-specific positioning instructions
 */
export function getPositioningInstructions(movementType: MovementType): string[] {
  const config = getMovementConfig(movementType);

  const instructions: string[] = [];

  // Camera placement
  if (config.instructions.cameraPlacement) {
    instructions.push(config.instructions.cameraPlacement);
  }

  // Distance based on movement type
  if (movementType.includes('knee') || movementType.includes('hip')) {
    instructions.push('Stand 6-8 feet from camera to show full body');
  } else if (movementType.includes('shoulder') || movementType.includes('elbow')) {
    instructions.push('Stand 4-6 feet from camera to show upper body');
  }

  // Setup instructions
  if (config.instructions.setup && config.instructions.setup.length > 0) {
    instructions.push(...config.instructions.setup.slice(0, 2));
  }

  return instructions;
}
