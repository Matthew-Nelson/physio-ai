/**
 * Custom hook for MediaPipe Pose detection
 *
 * Handles pose detection lifecycle, camera management, and frame processing.
 * Returns pose detection state and control functions.
 *
 * MediaPipe is loaded dynamically from CDN to avoid webpack bundling issues.
 */

import { useRef, useCallback, useState } from 'react';

// TypeScript types for MediaPipe (defined manually since we load from CDN)
interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

type NormalizedLandmarkList = NormalizedLandmark[];

interface MediaPipeResults {
  poseLandmarks: NormalizedLandmarkList;
  poseWorldLandmarks?: NormalizedLandmarkList;
  segmentationMask?: any;
  image?: any;
}

interface MediaPipeOptions {
  selfieMode?: boolean;
  modelComplexity?: 0 | 1 | 2;
  smoothLandmarks?: boolean;
  enableSegmentation?: boolean;
  smoothSegmentation?: boolean;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
}

interface MediaPipeConfig {
  locateFile?: (path: string, prefix?: string) => string;
}

interface MediaPipePose {
  close(): Promise<void>;
  onResults(listener: (results: MediaPipeResults) => void): void;
  initialize(): Promise<void>;
  reset(): void;
  send(inputs: { image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement }): Promise<void>;
  setOptions(options: MediaPipeOptions): void;
}

// Global window type extension
declare global {
  interface Window {
    Pose?: new (config?: MediaPipeConfig) => MediaPipePose;
    Camera?: new (
      videoElement: HTMLVideoElement,
      config: { onFrame: () => Promise<void>; width: number; height: number }
    ) => {
      start(): Promise<void>;
      stop(): void;
    };
  }
}

export interface Landmark {
  i: number;      // Landmark index (0-32)
  x: number;      // Normalized horizontal (0-1)
  y: number;      // Normalized vertical (0-1)
  z: number;      // Relative depth
  c: number;      // Confidence/visibility (0-1)
}

export interface PoseFrame {
  t: number;                        // Timestamp (epoch milliseconds)
  landmarks: Landmark[];            // 33 landmarks
  angles: Record<string, number>;   // Computed joint angles
  quality: {
    avgConfidence: number;
    occlusionFlag: boolean;
    frameQuality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  };
}

export interface PoseDetectorConfig {
  modelComplexity?: 0 | 1 | 2;
  smoothLandmarks?: boolean;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
}

/**
 * MediaPipe Pose landmark indices (for reference)
 */
export const LANDMARK_INDICES = {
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
};

/**
 * Load MediaPipe scripts from CDN
 */
function loadMediaPipeScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // Check if already loaded
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

export function usePoseDetector(config: PoseDetectorConfig = {}) {
  const poseRef = useRef<MediaPipePose | null>(null);
  const cameraRef = useRef<any | null>(null);
  const onResultsCallbackRef = useRef<((frame: PoseFrame) => void) | null>(null);
  const scriptsLoadedRef = useRef(false);

  const [isInitialized, setIsInitialized] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaultConfig = {
    modelComplexity: 1,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
    ...config,
  };

  /**
   * Load MediaPipe scripts from CDN
   */
  const loadScripts = useCallback(async () => {
    if (scriptsLoadedRef.current) {
      return;
    }

    try {
      // Load Camera Utils first
      await loadMediaPipeScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');

      // Load Pose
      await loadMediaPipeScript('https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js');

      // Wait a bit for scripts to fully initialize
      await new Promise(resolve => setTimeout(resolve, 100));

      scriptsLoadedRef.current = true;
      console.log('✅ MediaPipe scripts loaded from CDN');
    } catch (err) {
      console.error('Failed to load MediaPipe scripts:', err);
      throw new Error('Failed to load AI model scripts. Please check your internet connection.');
    }
  }, []);

  /**
   * Initialize MediaPipe Pose model
   */
  const initialize = useCallback(async () => {
    if (isInitialized) {
      console.warn('Pose detector already initialized');
      return;
    }

    setError(null);

    try {
      // Clean up any existing instance first
      if (poseRef.current) {
        console.log('🧹 Cleaning up previous Pose instance before reinitializing...');
        try {
          await poseRef.current.close();
        } catch (e) {
          console.warn('Error closing previous pose instance:', e);
        }
        poseRef.current = null;
      }

      // Load scripts first
      await loadScripts();

      // Check if MediaPipe loaded correctly
      if (!window.Pose) {
        throw new Error('MediaPipe Pose not loaded. Please refresh the page.');
      }

      console.log('🎨 Creating new Pose instance...');
      const pose = new window.Pose({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
        },
      });

      pose.setOptions({
        modelComplexity: defaultConfig.modelComplexity as 0 | 1 | 2,
        smoothLandmarks: defaultConfig.smoothLandmarks!,
        minDetectionConfidence: defaultConfig.minDetectionConfidence!,
        minTrackingConfidence: defaultConfig.minTrackingConfidence!,
      });

      pose.onResults((results: MediaPipeResults) => {
        if (!results.poseLandmarks) {
          return;
        }

        // Convert MediaPipe landmarks to our format
        const landmarks: Landmark[] = results.poseLandmarks.map((lm: NormalizedLandmark, i: number) => ({
          i,
          x: lm.x,
          y: lm.y,
          z: lm.z,
          c: lm.visibility ?? 1.0,
        }));

        // Calculate average confidence
        const avgConfidence =
          landmarks.reduce((sum, lm) => sum + lm.c, 0) / landmarks.length;

        // Detect occlusions (landmarks with low confidence)
        const occlusionFlag = landmarks.some((lm) => lm.c < 0.5);

        // Classify frame quality
        let frameQuality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
        if (avgConfidence >= 0.9) frameQuality = 'EXCELLENT';
        else if (avgConfidence >= 0.75) frameQuality = 'GOOD';
        else if (avgConfidence >= 0.6) frameQuality = 'FAIR';
        else frameQuality = 'POOR';

        // Compute joint angles (will be implemented in angle-calculator.ts)
        const angles = computeAngles(landmarks);

        const frame: PoseFrame = {
          t: Date.now(),
          landmarks,
          angles,
          quality: {
            avgConfidence,
            occlusionFlag,
            frameQuality,
          },
        };

        // Call the callback with the frame data
        if (onResultsCallbackRef.current) {
          onResultsCallbackRef.current(frame);
        }
      });

      console.log('⏳ Initializing Pose model (loading WASM files)...');
      await pose.initialize();
      console.log('✅ Pose model initialized, ready to process frames');

      poseRef.current = pose;
      setIsInitialized(true);
      console.log('✅ MediaPipe Pose fully ready', defaultConfig);
    } catch (err) {
      console.error('Failed to initialize pose detector:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize AI model. Please refresh and try again.');

      // Clean up failed instance
      if (poseRef.current) {
        try {
          await poseRef.current.close();
        } catch (e) {
          // Ignore cleanup errors
        }
        poseRef.current = null;
      }
    }
  }, [isInitialized, defaultConfig, loadScripts]);

  /**
   * Start camera feed and pose detection
   */
  const startCamera = useCallback(async (videoElement: HTMLVideoElement) => {
    if (!poseRef.current) {
      throw new Error('Pose detector not initialized. Call initialize() first.');
    }

    if (!window.Camera) {
      throw new Error('MediaPipe Camera not loaded. Please refresh the page.');
    }

    // Stop any existing camera first
    if (cameraRef.current) {
      console.log('🛑 Stopping previous camera instance...');
      try {
        cameraRef.current.stop();
      } catch (e) {
        console.warn('Error stopping previous camera:', e);
      }
      cameraRef.current = null;
      setIsCapturing(false);
    }

    setError(null);

    try {
      console.log('📹 Starting camera feed...');

      const camera = new window.Camera(videoElement, {
        onFrame: async () => {
          // Only send frames if pose is still active
          if (poseRef.current && isInitialized) {
            try {
              await poseRef.current.send({ image: videoElement });
            } catch (err) {
              // Silently handle frame processing errors (pose might be closing)
              console.warn('Frame processing error (pose may be closing):', err);
            }
          }
        },
        width: 1280,
        height: 720,
      });

      await camera.start();
      cameraRef.current = camera;
      setIsCapturing(true);
      console.log('✅ Camera started successfully');
    } catch (err: unknown) {
      console.error('Failed to start camera:', err);
      const error = err as Error;
      if (error.name === 'NotAllowedError') {
        setError('Camera permission denied. Please allow camera access to continue.');
      } else if (error.name === 'NotFoundError') {
        setError('No camera found. Please connect a webcam and try again.');
      } else {
        setError('Failed to start camera. Please try again.');
      }
    }
  }, [isInitialized]);

  /**
   * Stop camera feed
   */
  const stopCamera = useCallback(() => {
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
      setIsCapturing(false);
      console.log('📹 Camera stopped');
    }
  }, []);

  /**
   * Set callback for when pose results are available
   */
  const onResults = useCallback((callback: (frame: PoseFrame) => void) => {
    onResultsCallbackRef.current = callback;
  }, []);

  /**
   * Compute joint angles from landmarks
   *
   * CLINICAL STANDARD for Shoulder Flexion (AAOS/Goniometry):
   * - Axis: Acromion (shoulder joint)
   * - Stationary arm: Parallel to lateral midline of trunk (vertical)
   * - Moving arm: Lateral midline of humerus (upper arm)
   * - 0° = Arm at side, 180° = Arm overhead
   */
  const computeAngles = useCallback((landmarks: Landmark[]): Record<string, number> => {
    try {
      const angles: Record<string, number> = {};

      // LEFT SHOULDER FLEXION (Clinical Standard)
      // Reference: Torso line (shoulder to hip = vertical reference)
      // Moving: Upper arm (shoulder to elbow)
      const leftHip = landmarks[23];
      const leftShoulder = landmarks[11];
      const leftElbow = landmarks[13];

      if (leftHip && leftShoulder && leftElbow &&
          leftHip.c > 0.5 && leftShoulder.c > 0.5 && leftElbow.c > 0.5) {

        // Vector 1: From shoulder DOWN to hip (torso/vertical reference)
        const torsoVector = {
          x: leftHip.x - leftShoulder.x,
          y: leftHip.y - leftShoulder.y,
          z: leftHip.z - leftShoulder.z,
        };

        // Vector 2: From shoulder to elbow (upper arm)
        const armVector = {
          x: leftElbow.x - leftShoulder.x,
          y: leftElbow.y - leftShoulder.y,
          z: leftElbow.z - leftShoulder.z,
        };

        // Calculate angle between torso and arm
        // This gives us the clinical shoulder flexion angle
        const angle = calculateAngleBetweenVectors(torsoVector, armVector);
        angles.leftShoulderFlexion = angle;
      }

      // RIGHT SHOULDER FLEXION (Clinical Standard)
      const rightHip = landmarks[24];
      const rightShoulder = landmarks[12];
      const rightElbow = landmarks[14];

      if (rightHip && rightShoulder && rightElbow &&
          rightHip.c > 0.5 && rightShoulder.c > 0.5 && rightElbow.c > 0.5) {

        // Vector 1: From shoulder DOWN to hip (torso/vertical reference)
        const torsoVector = {
          x: rightHip.x - rightShoulder.x,
          y: rightHip.y - rightShoulder.y,
          z: rightHip.z - rightShoulder.z,
        };

        // Vector 2: From shoulder to elbow (upper arm)
        const armVector = {
          x: rightElbow.x - rightShoulder.x,
          y: rightElbow.y - rightShoulder.y,
          z: rightElbow.z - rightShoulder.z,
        };

        // Calculate angle between torso and arm
        const angle = calculateAngleBetweenVectors(torsoVector, armVector);
        angles.rightShoulderFlexion = angle;
      }

      return angles;
    } catch (error) {
      console.error('Error calculating angles:', error);
      return {};
    }
  }, []);

  /**
   * Calculate angle between two 3D vectors
   * Uses dot product formula: angle = arccos(v1 · v2 / (|v1| * |v2|))
   */
  function calculateAngleBetweenVectors(
    v1: { x: number; y: number; z: number },
    v2: { x: number; y: number; z: number }
  ): number {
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
   * Clean up resources
   */
  const dispose = useCallback(async () => {
    console.log('🧹 Starting cleanup...');

    // Step 1: Stop camera first (stop sending frames)
    stopCamera();

    // Step 2: Wait a bit for any pending frames to finish processing
    await new Promise(resolve => setTimeout(resolve, 100));

    // Step 3: Close pose instance
    if (poseRef.current) {
      try {
        console.log('🧹 Closing Pose instance...');
        await poseRef.current.close();
        poseRef.current = null;
        console.log('✅ Pose instance closed');
      } catch (err) {
        console.warn('Error closing pose instance:', err);
        poseRef.current = null; // Force cleanup even if close fails
      }
    }

    // Step 4: Reset state
    setIsInitialized(false);
    console.log('✅ PoseDetector disposed successfully');
  }, [stopCamera]);

  return {
    // State
    isInitialized,
    isCapturing,
    error,

    // Actions
    initialize,
    startCamera,
    stopCamera,
    onResults,
    dispose,
  };
}

/**
 * Get pose connections for drawing skeleton
 * (Standard MediaPipe connections)
 */
export function getPoseConnections(): [number, number][] {
  return [
    [0, 1], [1, 2], [2, 3], [3, 7], // Face right
    [0, 4], [4, 5], [5, 6], [6, 8], // Face left
    [9, 10], // Mouth
    [11, 12], // Shoulders
    [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19], // Left arm
    [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20], // Right arm
    [11, 23], [12, 24], [23, 24], // Torso
    [23, 25], [25, 27], [27, 29], [27, 31], [29, 31], // Left leg
    [24, 26], [26, 28], [28, 30], [28, 32], [30, 32], // Right leg
  ];
}
