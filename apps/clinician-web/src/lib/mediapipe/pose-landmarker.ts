/**
 * MediaPipe Tasks Vision - Pose Landmarker
 *
 * This module uses the new MediaPipe Tasks Vision API which provides:
 * - Synchronous detection (no callbacks)
 * - Explicit lifecycle management
 * - Better React integration
 *
 * @see https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js
 */

import {
  PoseLandmarker,
  FilesetResolver,
  DrawingUtils,
  PoseLandmarkerResult,
  NormalizedLandmark,
} from '@mediapipe/tasks-vision';

// Re-export types for consumers
export type { PoseLandmarkerResult, NormalizedLandmark };
export { DrawingUtils };

// Configuration
const WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL_PATH = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export interface PoseLandmarkerConfig {
  numPoses?: number;
  minPoseDetectionConfidence?: number;
  minPosePresenceConfidence?: number;
  minTrackingConfidence?: number;
  delegate?: 'GPU' | 'CPU';
}

const DEFAULT_CONFIG: PoseLandmarkerConfig = {
  numPoses: 1,
  minPoseDetectionConfidence: 0.5,
  minPosePresenceConfidence: 0.5,
  minTrackingConfidence: 0.5,
  delegate: 'GPU',
};

// Singleton state
let poseLandmarker: PoseLandmarker | null = null;
let initializationPromise: Promise<PoseLandmarker> | null = null;
let isInitialized = false;

/**
 * Initialize the PoseLandmarker singleton
 * Safe to call multiple times - will return existing instance or wait for pending initialization
 */
export async function initializePoseLandmarker(
  config: PoseLandmarkerConfig = {}
): Promise<PoseLandmarker> {
  // Return existing instance
  if (poseLandmarker && isInitialized) {
    console.log('✅ PoseLandmarker already initialized, returning existing instance');
    return poseLandmarker;
  }

  // Wait for pending initialization
  if (initializationPromise) {
    console.log('⏳ PoseLandmarker initialization in progress, waiting...');
    return initializationPromise;
  }

  // Start new initialization
  console.log('🎨 Starting PoseLandmarker initialization...');

  const mergedConfig = { ...DEFAULT_CONFIG, ...config };

  initializationPromise = (async () => {
    try {
      // Load WASM files
      console.log('📦 Loading MediaPipe WASM files...');
      const vision = await FilesetResolver.forVisionTasks(WASM_PATH);

      // Create PoseLandmarker
      console.log('🧠 Creating PoseLandmarker instance...');
      poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_PATH,
          delegate: mergedConfig.delegate,
        },
        runningMode: 'VIDEO',
        numPoses: mergedConfig.numPoses,
        minPoseDetectionConfidence: mergedConfig.minPoseDetectionConfidence,
        minPosePresenceConfidence: mergedConfig.minPosePresenceConfidence,
        minTrackingConfidence: mergedConfig.minTrackingConfidence,
      });

      // Warm up the model with a dummy detection
      console.log('🔥 Warming up model...');
      await warmUpModel(poseLandmarker);

      isInitialized = true;
      console.log('✅ PoseLandmarker fully initialized and ready');

      return poseLandmarker;
    } catch (error) {
      console.error('❌ Failed to initialize PoseLandmarker:', error);
      initializationPromise = null;
      throw error;
    }
  })();

  return initializationPromise;
}

/**
 * Warm up the model by running a dummy detection
 * This ensures the first real detection is fast
 */
async function warmUpModel(landmarker: PoseLandmarker): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 1)';
    ctx.fillRect(0, 0, 1, 1);
    try {
      landmarker.detectForVideo(canvas, performance.now());
    } catch {
      // Ignore warm-up errors
    }
  }
}

/**
 * Get the current PoseLandmarker instance (if initialized)
 */
export function getPoseLandmarker(): PoseLandmarker | null {
  return poseLandmarker;
}

/**
 * Check if PoseLandmarker is initialized
 */
export function isPoseLandmarkerReady(): boolean {
  return isInitialized && poseLandmarker !== null;
}

/**
 * Detect poses in a video frame
 * Returns null if not initialized
 */
export function detectPose(
  video: HTMLVideoElement | HTMLCanvasElement,
  timestamp?: number
): PoseLandmarkerResult | null {
  if (!poseLandmarker || !isInitialized) {
    console.warn('PoseLandmarker not initialized, call initializePoseLandmarker() first');
    return null;
  }

  try {
    return poseLandmarker.detectForVideo(video, timestamp ?? performance.now());
  } catch (error) {
    console.error('Error detecting pose:', error);
    return null;
  }
}

/**
 * Close the PoseLandmarker and free resources
 * Note: This is generally not needed as we maintain a singleton,
 * but provided for completeness
 */
export async function closePoseLandmarker(): Promise<void> {
  if (poseLandmarker) {
    console.log('🧹 Closing PoseLandmarker...');
    try {
      poseLandmarker.close();
    } catch (error) {
      console.warn('Error closing PoseLandmarker:', error);
    }
    poseLandmarker = null;
    isInitialized = false;
    initializationPromise = null;
    console.log('✅ PoseLandmarker closed');
  }
}

/**
 * MediaPipe Pose landmark indices (33 total)
 * Same as the old API - fully compatible
 */
export const POSE_LANDMARK_INDICES = {
  // Face
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,

  // Upper body
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,

  // Lower body
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

/**
 * Pose connections for drawing skeleton
 * Standard MediaPipe connections
 */
export const POSE_CONNECTIONS: [number, number][] = [
  // Face
  [0, 1], [1, 2], [2, 3], [3, 7], // Face right
  [0, 4], [4, 5], [5, 6], [6, 8], // Face left
  [9, 10], // Mouth

  // Shoulders
  [11, 12],

  // Left arm
  [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],

  // Right arm
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],

  // Torso
  [11, 23], [12, 24], [23, 24],

  // Left leg
  [23, 25], [25, 27], [27, 29], [27, 31], [29, 31],

  // Right leg
  [24, 26], [26, 28], [28, 30], [28, 32], [30, 32],
];
