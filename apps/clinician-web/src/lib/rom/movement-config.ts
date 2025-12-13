/**
 * ROM Movement Configuration Registry
 *
 * Centralized, data-driven configuration for all ROM movements.
 * Makes it easy to add new movements without changing component code.
 *
 * Each movement defines:
 * - Anatomical landmarks to use
 * - Angle calculation method
 * - Starting pose thresholds
 * - Completion criteria
 * - Patient instructions
 * - Clinical reference ranges
 */

import { Landmark } from '../mediapipe/use-pose-landmarker';

/**
 * Movement types supported by the system
 */
export type MovementType =
  | 'shoulder-flexion'
  | 'shoulder-abduction'
  | 'shoulder-external-rotation'
  | 'shoulder-internal-rotation'
  | 'elbow-flexion'
  | 'knee-flexion'
  | 'knee-extension'
  | 'hip-flexion'
  | 'hip-abduction';

/**
 * Side of body to measure
 */
export type BodySide = 'left' | 'right' | 'bilateral';

/**
 * Plane of movement (anatomical)
 */
export type MovementPlane = 'sagittal' | 'frontal' | 'transverse';

/**
 * Landmark indices for angle calculation
 */
export interface AngleLandmarks {
  point1: number;   // First landmark index
  vertex: number;   // Vertex/fulcrum landmark index
  point2: number;   // Second landmark index
}

/**
 * Vector-based angle calculation (for clinical measurements)
 */
export interface VectorAngleConfig {
  referenceVector: {
    from: number;   // Landmark index (e.g., shoulder)
    to: number;     // Landmark index (e.g., hip - for vertical reference)
  };
  movingVector: {
    from: number;   // Landmark index (e.g., shoulder)
    to: number;     // Landmark index (e.g., elbow - for arm)
  };
}

/**
 * Complete movement configuration
 */
export interface MovementConfig {
  // Metadata
  id: MovementType;
  name: string;
  description: string;
  clinicalName: string;  // e.g., "Shoulder Flexion (Sagittal Plane)"

  // Anatomical details
  joint: string;          // e.g., "Shoulder"
  plane: MovementPlane;
  side: BodySide;

  // Angle calculation
  calculationType: 'three-point' | 'vector-angle';
  landmarks?: AngleLandmarks;      // For three-point calculation
  vectors?: VectorAngleConfig;     // For vector-based calculation
  angleKey: string;                // Key in angles object (e.g., "leftShoulderFlexion")

  // Starting pose detection
  startingPose: {
    minAngle: number;
    maxAngle: number;
    description: string;
    stabilityFrames?: number;  // Frames to hold before considering "ready"
  };

  // Movement completion criteria
  completion: {
    minAngle: number;      // Minimum ROM to consider complete
    maxAngle: number;      // Maximum possible ROM
    stabilityFrames: number;  // Frames to hold at peak
    description: string;
  };

  // Clinical reference ranges
  clinicalRanges: {
    normal: { min: number; max: number };
    functional: { min: number; max: number };
    limited: { min: number; max: number };
    severe: { min: number; max: number };
  };

  // Instructions for patient
  instructions: {
    setup: string[];           // Array of setup instructions
    startingPosition: string;  // Description of starting pose
    movement: string;          // How to perform the movement
    cameraPlacement: string;   // Where to position camera
    commonMistakes: string[];  // What to avoid
  };

  // UI configuration
  ui: {
    icon?: string;           // Icon identifier
    color?: string;          // Theme color
    estimatedDuration?: number;  // Seconds for movement
  };
}

/**
 * Calculate angle using specified configuration
 */
export function calculateAngle(
  landmarks: Landmark[],
  config: MovementConfig
): number | null {
  if (config.calculationType === 'vector-angle' && config.vectors) {
    return calculateVectorAngle(landmarks, config.vectors);
  } else if (config.calculationType === 'three-point' && config.landmarks) {
    return calculateThreePointAngle(landmarks, config.landmarks);
  }
  return null;
}

/**
 * Calculate angle between two vectors
 */
function calculateVectorAngle(
  landmarks: Landmark[],
  config: VectorAngleConfig
): number | null {
  const ref1 = landmarks[config.referenceVector.from];
  const ref2 = landmarks[config.referenceVector.to];
  const mov1 = landmarks[config.movingVector.from];
  const mov2 = landmarks[config.movingVector.to];

  if (!ref1 || !ref2 || !mov1 || !mov2 ||
      ref1.c < 0.5 || ref2.c < 0.5 || mov1.c < 0.5 || mov2.c < 0.5) {
    return null;
  }

  // Reference vector
  const v1 = {
    x: ref2.x - ref1.x,
    y: ref2.y - ref1.y,
    z: ref2.z - ref1.z,
  };

  // Moving vector
  const v2 = {
    x: mov2.x - mov1.x,
    y: mov2.y - mov1.y,
    z: mov2.z - mov1.z,
  };

  // Calculate angle
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2 + v1.z ** 2);
  const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2 + v2.z ** 2);

  if (mag1 === 0 || mag2 === 0) return null;

  const angleRad = Math.acos(Math.max(-1, Math.min(1, dot / (mag1 * mag2))));
  return (angleRad * 180) / Math.PI;
}

/**
 * Calculate angle using three landmarks
 */
function calculateThreePointAngle(
  landmarks: Landmark[],
  config: AngleLandmarks
): number | null {
  const p1 = landmarks[config.point1];
  const vertex = landmarks[config.vertex];
  const p2 = landmarks[config.point2];

  if (!p1 || !vertex || !p2 ||
      p1.c < 0.5 || vertex.c < 0.5 || p2.c < 0.5) {
    return null;
  }

  // Vectors from vertex
  const v1 = {
    x: p1.x - vertex.x,
    y: p1.y - vertex.y,
    z: p1.z - vertex.z,
  };

  const v2 = {
    x: p2.x - vertex.x,
    y: p2.y - vertex.y,
    z: p2.z - vertex.z,
  };

  // Calculate angle
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2 + v1.z ** 2);
  const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2 + v2.z ** 2);

  if (mag1 === 0 || mag2 === 0) return null;

  const angleRad = Math.acos(Math.max(-1, Math.min(1, dot / (mag1 * mag2))));
  return (angleRad * 180) / Math.PI;
}

/**
 * Movement Configuration Registry
 * Add new movements here - no code changes needed elsewhere!
 */
export const MOVEMENT_REGISTRY: Record<MovementType, MovementConfig> = {
  //
  // ========== SHOULDER MOVEMENTS ==========
  //
  'shoulder-flexion': {
    id: 'shoulder-flexion',
    name: 'Shoulder Flexion',
    description: 'Forward and upward arm movement in sagittal plane',
    clinicalName: 'Shoulder Flexion (Sagittal Plane)',

    joint: 'Shoulder',
    plane: 'sagittal',
    side: 'left',

    calculationType: 'vector-angle',
    vectors: {
      referenceVector: { from: 11, to: 23 },  // Left shoulder → Left hip (vertical)
      movingVector: { from: 11, to: 13 },     // Left shoulder → Left elbow (arm)
    },
    angleKey: 'leftShoulderFlexion',

    startingPose: {
      minAngle: 0,
      maxAngle: 20,
      description: 'Arm relaxed at your side',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 120,
      maxAngle: 180,
      stabilityFrames: 5,
      description: 'Raise arm as high as comfortable',
    },

    clinicalRanges: {
      severe: { min: 0, max: 60 },
      limited: { min: 60, max: 90 },
      functional: { min: 90, max: 120 },
      normal: { min: 120, max: 180 },
    },

    instructions: {
      setup: [
        'Stand facing the camera directly',
        'Ensure shoulder, elbow, and hip are visible',
        'Position yourself 3-4 feet from camera',
        'Good lighting on your body',
      ],
      startingPosition: 'Stand with your LEFT arm hanging naturally at your side',
      movement: 'Slowly raise your LEFT arm forward and upward as high as comfortable. Keep elbow straight.',
      cameraPlacement: 'Front-facing, 3-4 feet away, capturing head to hips',
      commonMistakes: [
        'Leaning trunk backward (compensation)',
        'Bending elbow during movement',
        'Rotating shoulder or trunk',
        'Moving too quickly',
      ],
    },

    ui: {
      icon: 'arrow-up',
      color: 'blue',
      estimatedDuration: 5,
    },
  },

  'shoulder-abduction': {
    id: 'shoulder-abduction',
    name: 'Shoulder Abduction',
    description: 'Sideways arm raise in frontal plane',
    clinicalName: 'Shoulder Abduction (Frontal Plane)',

    joint: 'Shoulder',
    plane: 'frontal',
    side: 'left',

    calculationType: 'vector-angle',
    vectors: {
      referenceVector: { from: 11, to: 23 },  // Left shoulder → Left hip (vertical)
      movingVector: { from: 11, to: 13 },     // Left shoulder → Left elbow (arm)
    },
    angleKey: 'leftShoulderAbduction',

    startingPose: {
      minAngle: 0,
      maxAngle: 20,
      description: 'Arm at your side',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 120,
      maxAngle: 180,
      stabilityFrames: 5,
      description: 'Raise arm sideways overhead',
    },

    clinicalRanges: {
      severe: { min: 0, max: 60 },
      limited: { min: 60, max: 90 },
      functional: { min: 90, max: 120 },
      normal: { min: 120, max: 180 },
    },

    instructions: {
      setup: [
        'Stand facing the camera directly',
        'Ensure both shoulders and hips are visible',
        'Position yourself 3-4 feet from camera',
      ],
      startingPosition: 'Stand with your LEFT arm at your side',
      movement: 'Slowly raise your LEFT arm out to the side and up toward your ear. Keep elbow straight.',
      cameraPlacement: 'Front-facing, 3-4 feet away, capturing full upper body',
      commonMistakes: [
        'Leaning trunk to the side',
        'Hiking shoulder (shrugging)',
        'Bending elbow',
        'Rotating trunk',
      ],
    },

    ui: {
      icon: 'arrow-right',
      color: 'green',
      estimatedDuration: 5,
    },
  },

  'shoulder-external-rotation': {
    id: 'shoulder-external-rotation',
    name: 'Shoulder External Rotation',
    description: 'Outward rotation of shoulder with elbow at 90°',
    clinicalName: 'Shoulder External Rotation at 90° Abduction',

    joint: 'Shoulder',
    plane: 'transverse',
    side: 'left',

    calculationType: 'three-point',
    landmarks: {
      point1: 11,   // Left shoulder
      vertex: 13,   // Left elbow (pivot point)
      point2: 15,   // Left wrist
    },
    angleKey: 'leftShoulderExternalRotation',

    startingPose: {
      minAngle: 80,
      maxAngle: 100,
      description: 'Arm at 90°, forearm horizontal',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 60,
      maxAngle: 90,
      stabilityFrames: 5,
      description: 'Rotate hand upward',
    },

    clinicalRanges: {
      severe: { min: 0, max: 30 },
      limited: { min: 30, max: 60 },
      functional: { min: 60, max: 75 },
      normal: { min: 75, max: 90 },
    },

    instructions: {
      setup: [
        'Stand facing camera with arm at shoulder height',
        'Ensure shoulder, elbow, and wrist visible',
        'Position 3-4 feet from camera',
      ],
      startingPosition: 'Arm out to side at 90°, elbow bent 90°, forearm pointing forward',
      movement: 'Rotate your forearm upward, keeping elbow at shoulder height. Like a waiter carrying a tray.',
      cameraPlacement: 'Front-facing, capturing shoulder to hand',
      commonMistakes: [
        'Dropping elbow below shoulder height',
        'Rotating trunk instead of shoulder',
        'Leaning backward',
        'Extending wrist',
      ],
    },

    ui: {
      icon: 'rotate-cw',
      color: 'purple',
      estimatedDuration: 5,
    },
  },

  'shoulder-internal-rotation': {
    id: 'shoulder-internal-rotation',
    name: 'Shoulder Internal Rotation',
    description: 'Inward rotation of shoulder with elbow at 90°',
    clinicalName: 'Shoulder Internal Rotation at 90° Abduction',

    joint: 'Shoulder',
    plane: 'transverse',
    side: 'left',

    calculationType: 'three-point',
    landmarks: {
      point1: 11,   // Left shoulder
      vertex: 13,   // Left elbow
      point2: 15,   // Left wrist
    },
    angleKey: 'leftShoulderInternalRotation',

    startingPose: {
      minAngle: 80,
      maxAngle: 100,
      description: 'Arm at 90°, forearm horizontal',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 60,
      maxAngle: 90,
      stabilityFrames: 5,
      description: 'Rotate hand downward',
    },

    clinicalRanges: {
      severe: { min: 0, max: 30 },
      limited: { min: 30, max: 60 },
      functional: { min: 60, max: 80 },
      normal: { min: 80, max: 90 },
    },

    instructions: {
      setup: [
        'Stand facing camera with arm at shoulder height',
        'Ensure shoulder, elbow, and wrist visible',
        'Position 3-4 feet from camera',
      ],
      startingPosition: 'Arm out to side at 90°, elbow bent 90°, forearm pointing forward',
      movement: 'Rotate your forearm downward, keeping elbow at shoulder height.',
      cameraPlacement: 'Front-facing, capturing shoulder to hand',
      commonMistakes: [
        'Dropping elbow',
        'Rotating trunk',
        'Extending elbow',
      ],
    },

    ui: {
      icon: 'rotate-ccw',
      color: 'purple',
      estimatedDuration: 5,
    },
  },

  //
  // ========== ELBOW MOVEMENTS ==========
  //
  'elbow-flexion': {
    id: 'elbow-flexion',
    name: 'Elbow Flexion',
    description: 'Bending elbow to bring hand toward shoulder',
    clinicalName: 'Elbow Flexion',

    joint: 'Elbow',
    plane: 'sagittal',
    side: 'left',

    calculationType: 'three-point',
    landmarks: {
      point1: 11,   // Left shoulder
      vertex: 13,   // Left elbow
      point2: 15,   // Left wrist
    },
    angleKey: 'leftElbowFlexion',

    startingPose: {
      minAngle: 160,
      maxAngle: 180,
      description: 'Arm straight at your side',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 120,
      maxAngle: 150,
      stabilityFrames: 5,
      description: 'Bend elbow fully',
    },

    clinicalRanges: {
      severe: { min: 0, max: 90 },
      limited: { min: 90, max: 120 },
      functional: { min: 120, max: 135 },
      normal: { min: 135, max: 150 },
    },

    instructions: {
      setup: [
        'Stand facing camera',
        'Ensure shoulder, elbow, and wrist visible',
        'Keep upper arm still against body',
      ],
      startingPosition: 'Arm straight at your side, palm facing forward',
      movement: 'Bend your elbow to bring hand toward shoulder. Keep upper arm still.',
      cameraPlacement: 'Front-facing or side view, capturing full arm',
      commonMistakes: [
        'Moving shoulder forward',
        'Rotating wrist',
        'Leaning trunk',
      ],
    },

    ui: {
      icon: 'arrow-up-circle',
      color: 'orange',
      estimatedDuration: 4,
    },
  },

  //
  // ========== KNEE MOVEMENTS ==========
  //
  'knee-flexion': {
    id: 'knee-flexion',
    name: 'Knee Flexion',
    description: 'Bending knee (heel toward buttocks)',
    clinicalName: 'Knee Flexion (Prone or Standing)',

    joint: 'Knee',
    plane: 'sagittal',
    side: 'left',

    calculationType: 'three-point',
    landmarks: {
      point1: 23,   // Left hip
      vertex: 25,   // Left knee
      point2: 27,   // Left ankle
    },
    angleKey: 'leftKneeFlexion',

    startingPose: {
      minAngle: 160,
      maxAngle: 180,
      description: 'Leg straight',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 120,
      maxAngle: 135,
      stabilityFrames: 5,
      description: 'Bend knee fully',
    },

    clinicalRanges: {
      severe: { min: 0, max: 90 },
      limited: { min: 90, max: 110 },
      functional: { min: 110, max: 125 },
      normal: { min: 125, max: 135 },
    },

    instructions: {
      setup: [
        'Stand sideways to camera OR lie prone',
        'Ensure hip, knee, and ankle visible',
        'Position 4-5 feet from camera',
      ],
      startingPosition: 'LEFT leg straight (standing or lying)',
      movement: 'Bend your LEFT knee to bring heel toward buttocks',
      cameraPlacement: 'Side view (left side toward camera), capturing full leg',
      commonMistakes: [
        'Moving hip (should stay still)',
        'Rotating pelvis',
        'Compensating with other leg',
      ],
    },

    ui: {
      icon: 'arrow-down-circle',
      color: 'cyan',
      estimatedDuration: 4,
    },
  },

  'knee-extension': {
    id: 'knee-extension',
    name: 'Knee Extension',
    description: 'Straightening knee from bent position',
    clinicalName: 'Knee Extension (Seated)',

    joint: 'Knee',
    plane: 'sagittal',
    side: 'left',

    calculationType: 'three-point',
    landmarks: {
      point1: 23,   // Left hip
      vertex: 25,   // Left knee
      point2: 27,   // Left ankle
    },
    angleKey: 'leftKneeExtension',

    startingPose: {
      minAngle: 60,
      maxAngle: 90,
      description: 'Knee bent at 90°',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 160,
      maxAngle: 180,
      stabilityFrames: 5,
      description: 'Straighten knee fully',
    },

    clinicalRanges: {
      severe: { min: 0, max: 140 },
      limited: { min: 140, max: 160 },
      functional: { min: 160, max: 170 },
      normal: { min: 170, max: 180 },
    },

    instructions: {
      setup: [
        'Sit on edge of chair/table',
        'Ensure hip, knee, ankle visible',
        'Position sideways to camera',
      ],
      startingPosition: 'Seated with LEFT knee bent at 90°',
      movement: 'Straighten your LEFT knee by lifting foot forward',
      cameraPlacement: 'Side view (left side toward camera)',
      commonMistakes: [
        'Extending hip (leaning back)',
        'Locking knee forcefully',
        'Rotating leg outward',
      ],
    },

    ui: {
      icon: 'arrow-up-circle',
      color: 'cyan',
      estimatedDuration: 4,
    },
  },

  //
  // ========== HIP MOVEMENTS ==========
  //
  'hip-flexion': {
    id: 'hip-flexion',
    name: 'Hip Flexion',
    description: 'Lifting leg forward (thigh toward chest)',
    clinicalName: 'Hip Flexion (Sagittal Plane)',

    joint: 'Hip',
    plane: 'sagittal',
    side: 'left',

    calculationType: 'vector-angle',
    vectors: {
      referenceVector: { from: 23, to: 11 },  // Hip → Shoulder (vertical torso)
      movingVector: { from: 23, to: 25 },     // Hip → Knee (thigh)
    },
    angleKey: 'leftHipFlexion',

    startingPose: {
      minAngle: 160,
      maxAngle: 180,
      description: 'Standing straight, leg down',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 90,
      maxAngle: 120,
      stabilityFrames: 5,
      description: 'Lift knee toward chest',
    },

    clinicalRanges: {
      severe: { min: 0, max: 60 },
      limited: { min: 60, max: 90 },
      functional: { min: 90, max: 110 },
      normal: { min: 110, max: 120 },
    },

    instructions: {
      setup: [
        'Stand sideways to camera',
        'Ensure hip, knee, and shoulder visible',
        'Position 4-5 feet from camera',
        'Hold onto chair/wall for balance',
      ],
      startingPosition: 'Standing on RIGHT leg, LEFT leg straight',
      movement: 'Lift your LEFT knee forward and up toward chest, keeping knee bent',
      cameraPlacement: 'Side view (left side toward camera)',
      commonMistakes: [
        'Leaning trunk backward',
        'Flexing opposite hip',
        'Rotating pelvis',
        'Loss of balance',
      ],
    },

    ui: {
      icon: 'arrow-up',
      color: 'yellow',
      estimatedDuration: 5,
    },
  },

  'hip-abduction': {
    id: 'hip-abduction',
    name: 'Hip Abduction',
    description: 'Lifting leg sideways away from body',
    clinicalName: 'Hip Abduction (Frontal Plane)',

    joint: 'Hip',
    plane: 'frontal',
    side: 'left',

    calculationType: 'vector-angle',
    vectors: {
      referenceVector: { from: 23, to: 11 },  // Hip → Shoulder (vertical)
      movingVector: { from: 23, to: 25 },     // Hip → Knee (thigh)
    },
    angleKey: 'leftHipAbduction',

    startingPose: {
      minAngle: 0,
      maxAngle: 15,
      description: 'Legs together, standing straight',
      stabilityFrames: 10,
    },

    completion: {
      minAngle: 30,
      maxAngle: 45,
      stabilityFrames: 5,
      description: 'Lift leg sideways',
    },

    clinicalRanges: {
      severe: { min: 0, max: 15 },
      limited: { min: 15, max: 25 },
      functional: { min: 25, max: 35 },
      normal: { min: 35, max: 45 },
    },

    instructions: {
      setup: [
        'Stand facing camera',
        'Ensure hips, knees, and shoulders visible',
        'Position 4-5 feet from camera',
        'Hold onto support for balance',
      ],
      startingPosition: 'Standing on RIGHT leg, feet together',
      movement: 'Lift your LEFT leg straight out to the side. Keep knee straight and toes pointing forward.',
      cameraPlacement: 'Front-facing, capturing full body',
      commonMistakes: [
        'Rotating leg outward (toes should point forward)',
        'Hiking hip on moving side',
        'Leaning trunk to opposite side',
        'Bending knee',
      ],
    },

    ui: {
      icon: 'arrow-right',
      color: 'yellow',
      estimatedDuration: 4,
    },
  },
};

/**
 * MediaPipe landmark index mapping for left/right swapping
 * Left landmarks are odd indices (11, 13, 15, 23, 25, 27)
 * Right landmarks are even indices (12, 14, 16, 24, 26, 28)
 */
const LANDMARK_SWAP_MAP: Record<number, number> = {
  // Upper body
  11: 12, 12: 11,  // Shoulder
  13: 14, 14: 13,  // Elbow
  15: 16, 16: 15,  // Wrist
  17: 18, 18: 17,  // Pinky
  19: 20, 20: 19,  // Index
  21: 22, 22: 21,  // Thumb
  // Lower body
  23: 24, 24: 23,  // Hip
  25: 26, 26: 25,  // Knee
  27: 28, 28: 27,  // Ankle
  29: 30, 30: 29,  // Heel
  31: 32, 32: 31,  // Foot index
};

/**
 * Swap a landmark index from left to right or vice versa
 */
function swapLandmark(index: number): number {
  return LANDMARK_SWAP_MAP[index] ?? index;
}

/**
 * Swap side references in instruction text (LEFT <-> RIGHT)
 */
function swapSideInText(text: string, toSide: 'left' | 'right'): string {
  if (toSide === 'right') {
    // Swap LEFT to RIGHT
    return text
      .replace(/\bLEFT\b/g, 'RIGHT')
      .replace(/\bleft\b/g, 'right')
      .replace(/\bLeft\b/g, 'Right');
  } else {
    // Swap RIGHT to LEFT
    return text
      .replace(/\bRIGHT\b/g, 'LEFT')
      .replace(/\bright\b/g, 'left')
      .replace(/\bRight\b/g, 'Left');
  }
}

/**
 * Get movement configuration by ID
 */
export function getMovementConfig(movementType: MovementType): MovementConfig {
  const config = MOVEMENT_REGISTRY[movementType];
  if (!config) {
    throw new Error(`Unknown movement type: ${movementType}`);
  }
  return config;
}

/**
 * Get movement configuration with dynamically selected side
 * This allows clinicians to choose left or right during assessment setup
 */
export function getMovementConfigForSide(
  movementType: MovementType,
  side: 'left' | 'right'
): MovementConfig {
  const baseConfig = getMovementConfig(movementType);

  // If side matches config default, return as-is
  if (baseConfig.side === side || baseConfig.side === 'bilateral') {
    return baseConfig;
  }

  // Need to swap landmarks and instructions
  const swappedConfig: MovementConfig = {
    ...baseConfig,
    side,
    angleKey: baseConfig.angleKey.replace(
      side === 'right' ? 'left' : 'right',
      side
    ).replace(
      side === 'right' ? 'Left' : 'Right',
      side === 'right' ? 'Right' : 'Left'
    ),
  };

  // Swap vector landmarks if present
  if (baseConfig.vectors) {
    swappedConfig.vectors = {
      referenceVector: {
        from: swapLandmark(baseConfig.vectors.referenceVector.from),
        to: swapLandmark(baseConfig.vectors.referenceVector.to),
      },
      movingVector: {
        from: swapLandmark(baseConfig.vectors.movingVector.from),
        to: swapLandmark(baseConfig.vectors.movingVector.to),
      },
    };
  }

  // Swap three-point landmarks if present
  if (baseConfig.landmarks) {
    swappedConfig.landmarks = {
      point1: swapLandmark(baseConfig.landmarks.point1),
      vertex: swapLandmark(baseConfig.landmarks.vertex),
      point2: swapLandmark(baseConfig.landmarks.point2),
    };
  }

  // Swap side references in instructions
  swappedConfig.instructions = {
    setup: baseConfig.instructions.setup.map(s => swapSideInText(s, side)),
    startingPosition: swapSideInText(baseConfig.instructions.startingPosition, side),
    movement: swapSideInText(baseConfig.instructions.movement, side),
    cameraPlacement: swapSideInText(baseConfig.instructions.cameraPlacement, side),
    commonMistakes: baseConfig.instructions.commonMistakes.map(s => swapSideInText(s, side)),
  };

  return swappedConfig;
}

/**
 * Get all available movements
 */
export function getAllMovements(): MovementConfig[] {
  return Object.values(MOVEMENT_REGISTRY);
}

/**
 * Get movements by joint
 */
export function getMovementsByJoint(joint: string): MovementConfig[] {
  return getAllMovements().filter(m => m.joint === joint);
}

/**
 * Get movements by plane
 */
export function getMovementsByPlane(plane: MovementPlane): MovementConfig[] {
  return getAllMovements().filter(m => m.plane === plane);
}

/**
 * Interpret ROM result against clinical ranges
 */
export function interpretROM(
  angle: number,
  movementType: MovementType
): 'severe' | 'limited' | 'functional' | 'normal' {
  const config = getMovementConfig(movementType);
  const { clinicalRanges } = config;

  if (angle >= clinicalRanges.normal.min && angle <= clinicalRanges.normal.max) {
    return 'normal';
  } else if (angle >= clinicalRanges.functional.min) {
    return 'functional';
  } else if (angle >= clinicalRanges.limited.min) {
    return 'limited';
  } else {
    return 'severe';
  }
}

/**
 * Get clinical interpretation text
 */
export function getClinicalInterpretation(
  angle: number,
  movementType: MovementType
): { category: string; description: string; color: string } {
  const interpretation = interpretROM(angle, movementType);

  const interpretations = {
    severe: {
      category: 'Severe Limitation',
      description: 'Significant ROM restriction requiring intervention',
      color: 'red',
    },
    limited: {
      category: 'Moderate Limitation',
      description: 'ROM below functional requirements',
      color: 'orange',
    },
    functional: {
      category: 'Functional ROM',
      description: 'Adequate ROM for most daily activities',
      color: 'yellow',
    },
    normal: {
      category: 'Normal ROM',
      description: 'ROM within expected range',
      color: 'green',
    },
  };

  return interpretations[interpretation];
}

