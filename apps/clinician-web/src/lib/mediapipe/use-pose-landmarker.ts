/**
 * React Hook for MediaPipe Pose Landmarker (Tasks Vision API)
 *
 * Provides a clean React interface for pose detection using the new
 * MediaPipe Tasks Vision API. Handles initialization, detection loop,
 * and cleanup automatically.
 *
 * Key differences from old usePoseDetector:
 * - Synchronous detection (no callbacks for results)
 * - You control when detection happens via requestAnimationFrame
 * - Cleaner lifecycle management
 */

import { useRef, useCallback, useState, useEffect } from 'react';
import {
  initializePoseLandmarker,
  detectPose,
  isPoseLandmarkerReady,
  POSE_CONNECTIONS,
  POSE_LANDMARK_INDICES,
  type PoseLandmarkerResult,
  type NormalizedLandmark,
} from './pose-landmarker';
import { MOVEMENT_REGISTRY, calculateAngle as calculateConfiguredAngle, getMovementConfigForSide, MovementType } from '../rom/movement-config';

// Re-export for convenience
export { POSE_CONNECTIONS, POSE_LANDMARK_INDICES };

/**
 * Landmark format compatible with existing code
 * Maps to the old usePoseDetector format
 */
export interface Landmark {
  i: number;      // Landmark index (0-32)
  x: number;      // Normalized horizontal (0-1)
  y: number;      // Normalized vertical (0-1)
  z: number;      // Relative depth
  c: number;      // Confidence/visibility (0-1)
}

/**
 * Pose frame data - compatible with existing code
 */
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

export interface UsePoseLandmarkerConfig {
  onFrame?: (frame: PoseFrame) => void;
}

/**
 * Convert MediaPipe NormalizedLandmark to our Landmark format
 */
function convertLandmarks(landmarks: NormalizedLandmark[]): Landmark[] {
  return landmarks.map((lm, i) => ({
    i,
    x: lm.x,
    y: lm.y,
    z: lm.z,
    c: lm.visibility ?? 1.0,
  }));
}

/**
 * Compute joint angles from landmarks using movement registry
 * Calculates BOTH left and right side angles for each movement
 * to support dynamic side selection during assessments
 */
function computeAngles(landmarks: Landmark[]): Record<string, number> {
  const angles: Record<string, number> = {};

  try {
    // Get all movement types from registry
    const movementTypes = Object.keys(MOVEMENT_REGISTRY) as MovementType[];

    // Calculate angles for BOTH sides of each movement
    movementTypes.forEach(movementType => {
      // Calculate left side
      const leftConfig = getMovementConfigForSide(movementType, 'left');
      const leftAngle = calculateConfiguredAngle(landmarks, leftConfig);
      if (leftAngle !== null) {
        angles[leftConfig.angleKey] = leftAngle;
      }

      // Calculate right side
      const rightConfig = getMovementConfigForSide(movementType, 'right');
      const rightAngle = calculateConfiguredAngle(landmarks, rightConfig);
      if (rightAngle !== null) {
        angles[rightConfig.angleKey] = rightAngle;
      }
    });
  } catch (error) {
    console.error('Error calculating angles:', error);
  }

  return angles;
}

/**
 * Process detection result into a PoseFrame
 */
function processPoseResult(result: PoseLandmarkerResult): PoseFrame | null {
  if (!result.landmarks || result.landmarks.length === 0) {
    return null;
  }

  // Get first pose (we only track one person)
  const rawLandmarks = result.landmarks[0];
  const landmarks = convertLandmarks(rawLandmarks);

  // Calculate average confidence
  const avgConfidence = landmarks.reduce((sum, lm) => sum + lm.c, 0) / landmarks.length;

  // Detect occlusions (landmarks with low confidence)
  const occlusionFlag = landmarks.some((lm) => lm.c < 0.5);

  // Classify frame quality
  let frameQuality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  if (avgConfidence >= 0.9) frameQuality = 'EXCELLENT';
  else if (avgConfidence >= 0.75) frameQuality = 'GOOD';
  else if (avgConfidence >= 0.6) frameQuality = 'FAIR';
  else frameQuality = 'POOR';

  // Compute joint angles
  const angles = computeAngles(landmarks);

  return {
    t: Date.now(),
    landmarks,
    angles,
    quality: {
      avgConfidence,
      occlusionFlag,
      frameQuality,
    },
  };
}

/**
 * Hook for using MediaPipe Pose Landmarker in React components
 */
export function usePoseLandmarker(config: UsePoseLandmarkerConfig = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const onFrameRef = useRef(config.onFrame);
  const mountedRef = useRef(true);
  // Use ref for capturing state in animation loop (avoids stale closure)
  const isCapturingRef = useRef(false);

  const [isInitialized, setIsInitialized] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentFrame, setCurrentFrame] = useState<PoseFrame | null>(null);

  // Keep onFrame callback ref updated
  useEffect(() => {
    onFrameRef.current = config.onFrame;
  }, [config.onFrame]);

  // Track mount state
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Initialize the pose landmarker
   */
  const initialize = useCallback(async () => {
    if (isInitialized || isPoseLandmarkerReady()) {
      setIsInitialized(true);
      return;
    }

    setError(null);

    try {
      await initializePoseLandmarker();

      if (mountedRef.current) {
        setIsInitialized(true);
      }
    } catch (err) {
      console.error('Failed to initialize pose landmarker:', err);
      if (mountedRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to initialize AI model');
      }
    }
  }, [isInitialized]);

  /**
   * Detection loop - runs via requestAnimationFrame
   */
  const runDetectionLoop = useCallback(() => {
    if (!mountedRef.current || !videoRef.current) {
      return;
    }

    const video = videoRef.current;

    // Only process if video is playing
    if (video.readyState >= 2 && !video.paused) {
      const result = detectPose(video);

      if (result && mountedRef.current) {
        const frame = processPoseResult(result);

        if (frame) {
          setCurrentFrame(frame);

          // Call onFrame callback if provided
          if (onFrameRef.current) {
            onFrameRef.current(frame);
          }
        }
      }
    }

    // Continue loop if still capturing (use ref to avoid stale closure)
    if (mountedRef.current && isCapturingRef.current) {
      animationFrameIdRef.current = requestAnimationFrame(runDetectionLoop);
    }
  }, []); // No dependencies - uses refs which are always current

  /**
   * Start camera and detection
   */
  const startCamera = useCallback(async (video: HTMLVideoElement) => {
    if (!isInitialized && !isPoseLandmarkerReady()) {
      throw new Error('Pose landmarker not initialized');
    }

    setError(null);
    videoRef.current = video;

    try {
      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
      });

      video.srcObject = stream;

      // Wait for video to be ready
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => {
          video.play()
            .then(() => resolve())
            .catch(reject);
        };
        video.onerror = () => reject(new Error('Video failed to load'));
      });

      if (mountedRef.current) {
        // Set ref first (for animation loop), then state (for UI)
        isCapturingRef.current = true;
        setIsCapturing(true);
        console.log('✅ Camera started, beginning detection loop');

        // Start detection loop
        animationFrameIdRef.current = requestAnimationFrame(runDetectionLoop);
      }
    } catch (err) {
      console.error('Failed to start camera:', err);
      const error = err as Error;

      if (mountedRef.current) {
        if (error.name === 'NotAllowedError') {
          setError('Camera permission denied. Please allow camera access.');
        } else if (error.name === 'NotFoundError') {
          setError('No camera found. Please connect a webcam.');
        } else {
          setError(error.message || 'Failed to start camera');
        }
      }
      throw err;
    }
  }, [isInitialized, runDetectionLoop]);

  /**
   * Stop camera and detection
   */
  const stopCamera = useCallback(() => {
    // Stop the loop first by clearing the ref
    isCapturingRef.current = false;

    // Cancel animation frame
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }

    // Stop video stream
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }

    setIsCapturing(false);
    console.log('📹 Camera stopped');
  }, []);

  /**
   * Cleanup on unmount
   */
  const dispose = useCallback(() => {
    stopCamera();
    setCurrentFrame(null);
    // Note: We don't close the PoseLandmarker singleton
    // It stays initialized for potential reuse
  }, [stopCamera]);

  /**
   * Draw skeleton overlay on canvas
   */
  const drawSkeleton = useCallback((
    canvas: HTMLCanvasElement,
    video: HTMLVideoElement,
    landmarks: Landmark[]
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Match canvas size to video
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    // Clear previous frame
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw connections
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 3;

    POSE_CONNECTIONS.forEach(([i, j]) => {
      const p1 = landmarks[i];
      const p2 = landmarks[j];
      if (p1 && p2 && p1.c > 0.5 && p2.c > 0.5) {
        ctx.beginPath();
        ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
        ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height);
        ctx.stroke();
      }
    });

    // Draw landmarks
    landmarks.forEach((lm) => {
      if (lm.c > 0.5) {
        ctx.fillStyle = lm.c > 0.8 ? '#00ff00' : '#ffff00';
        ctx.beginPath();
        ctx.arc(lm.x * canvas.width, lm.y * canvas.height, 5, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
  }, []);

  return {
    // State
    isInitialized,
    isCapturing,
    error,
    currentFrame,

    // Actions
    initialize,
    startCamera,
    stopCamera,
    dispose,
    drawSkeleton,

    // Refs (for direct access if needed)
    videoRef,
    canvasRef,
  };
}

/**
 * Get pose connections for drawing skeleton
 */
export function getPoseConnections(): [number, number][] {
  return POSE_CONNECTIONS;
}
