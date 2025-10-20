'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Alert, AlertDescription } from '@physio-ai/ui';
import { Camera, StopCircle, Activity, AlertCircle, CheckCircle2 } from 'lucide-react';
import { usePoseDetector, PoseFrame, LANDMARK_INDICES } from '../../lib/mediapipe/use-pose-detector';
// Removed unused import

interface ROMCaptureModalProps {
  open: boolean;
  onClose: () => void;
  patientId: string;
  patientName: string;
  movementType?: 'shoulder-flexion' | 'knee-flexion' | 'hip-flexion';
}

// Starting pose thresholds for different movements
// CLINICAL STANDARD: 0° = arm at side, 180° = arm overhead
const STARTING_POSE_THRESHOLDS = {
  'shoulder-flexion': {
    minAngle: 0,    // Clinical: 0° = arm at side (anatomical position)
    maxAngle: 20,   // Allow slight deviation from perfect vertical
    side: 'left' as const,
    angleName: 'leftShoulderFlexion',
    description: 'Stand facing camera with your LEFT arm relaxed at your side',
    instructions: '📹 Face the camera directly\n👈 Keep your LEFT arm hanging naturally at your side\n🧍 Stand 3-4 feet from camera\n⚠️  Ensure shoulder, elbow, and hip are visible',
  },
  'knee-flexion': {
    minAngle: 160,
    maxAngle: 180,
    side: 'left' as const,
    angleName: 'leftKneeFlexion',
    description: 'Stand with your left leg straight',
    instructions: '📹 Face the camera directly\n🦵 Keep your LEFT leg straight\n🧍 Stand 3-4 feet from camera',
  },
  'hip-flexion': {
    minAngle: 160,
    maxAngle: 180,
    side: 'left' as const,
    angleName: 'leftHipFlexion',
    description: 'Stand with your left leg straight',
    instructions: '📹 Turn sideways to the camera\n🦵 Stand on your RIGHT leg\n🧍 Stand 3-4 feet from camera',
  },
};

// Movement completion thresholds
// CLINICAL STANDARD: 0° = arm at side, 90° = forward horizontal, 180° = overhead
const MOVEMENT_COMPLETION_THRESHOLDS = {
  'shoulder-flexion': {
    minAngle: 120,  // Minimum acceptable ROM for completion (120° is good functional ROM)
    stabilityFrames: 5,
    maxAngle: 180,  // Maximum possible (full overhead)
    description: 'Raise your LEFT arm forward and up as high as comfortable',
  },
  'knee-flexion': {
    minAngle: 60,
    stabilityFrames: 5,
    maxAngle: 135,
    description: 'Bend your knee',
  },
  'hip-flexion': {
    minAngle: 80,
    stabilityFrames: 5,
    maxAngle: 120,
    description: 'Lift your leg forward',
  },
};

export function ROMCaptureModal({
  open,
  onClose,
  patientId,
  patientName,
  movementType = 'shoulder-flexion',
}: ROMCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoResolution, setVideoResolution] = useState({ width: 1280, height: 720 });

  // Use the pose detector hook
  const {
    isInitialized,
    isCapturing,
    error: poseError,
    initialize,
    startCamera,
    stopCamera,
    onResults,
    dispose,
  } = usePoseDetector({
    modelComplexity: 1,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  const [error, setError] = useState<string | null>(null);

  // Movement detection state
  const [isReady, setIsReady] = useState(false); // Starting pose detected
  const [isRecording, setIsRecording] = useState(false); // Actually recording movement
  const [isComplete, setIsComplete] = useState(false); // Movement finished
  const [readyFrameCount, setReadyFrameCount] = useState(0); // Frames in starting pose
  const [stabilityFrameCount, setStabilityFrameCount] = useState(0); // Frames at peak angle
  const [maxAngleReached, setMaxAngleReached] = useState(0);

  // Current frame data
  const [currentFrame, setCurrentFrame] = useState<PoseFrame | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [capturedFrames, setCapturedFrames] = useState<PoseFrame[]>([]);

  // Quality metrics
  const [avgConfidence, setAvgConfidence] = useState(0);

  // Get thresholds for current movement type
  const startingPose = STARTING_POSE_THRESHOLDS[movementType];
  const completionThreshold = MOVEMENT_COMPLETION_THRESHOLDS[movementType];

  /**
   * Set up pose results callback
   */
  const setupPoseCallback = useCallback(() => {
    onResults((frame: PoseFrame) => {
      setCurrentFrame(frame);
      setAvgConfidence(frame.quality.avgConfidence);

      // Get the angle for the target joint
      const currentAngle = frame.angles[startingPose.angleName];

      if (!currentAngle || frame.quality.avgConfidence < 0.7) {
        // Not enough confidence or angle not detected
        setIsReady(false);
        setReadyFrameCount(0);
        // Draw skeleton on canvas
        if (canvasRef.current) {
          drawSkeleton(frame, 'low-confidence');
        }
        return;
      }

      // STATE 1: Waiting for starting pose
      if (!isReady && !isRecording && !isComplete) {
        const inStartingPose =
          currentAngle >= startingPose.minAngle &&
          currentAngle <= startingPose.maxAngle;

        if (inStartingPose) {
          setReadyFrameCount((prev) => prev + 1);
          if (readyFrameCount >= 10) {
            // Stable for 10 frames (~0.33s at 30fps)
            setIsReady(true);
            console.log('✅ Starting pose detected, ready to record');
          }
        } else {
          setReadyFrameCount(0);
        }
      }

      // STATE 2: Starting pose detected, waiting for movement to begin
      if (isReady && !isRecording && !isComplete) {
        // CLINICAL STANDARD: Movement starts when angle INCREASES from 0° (arm raises)
        const movementStarted = currentAngle > startingPose.maxAngle + 5; // 5° threshold above starting

        if (movementStarted) {
          setIsRecording(true);
          setCapturedFrames([]); // Clear any previous frames
          setMaxAngleReached(currentAngle); // Track maximum angle reached
          console.log('🎬 Recording started at angle:', currentAngle);
        }
      }

      // STATE 3: Recording movement
      if (isRecording && !isComplete) {
        setCapturedFrames((prev) => [...prev, frame]);
        setFrameCount((prev) => prev + 1);

        // CLINICAL STANDARD: Track MAXIMUM angle (peak is when angle is largest)
        if (currentAngle > maxAngleReached) {
          setMaxAngleReached(currentAngle);
          setStabilityFrameCount(0); // Reset stability counter
          console.log('📈 New peak angle:', currentAngle);
        } else {
          // Check if we're at or near peak angle (maximum angle)
          const nearPeak = Math.abs(currentAngle - maxAngleReached) < 5; // Within 5°
          const aboveThreshold = currentAngle >= completionThreshold.minAngle; // Angle should be large enough (good ROM)

          if (nearPeak && aboveThreshold) {
            setStabilityFrameCount((prev) => prev + 1);

            if (stabilityFrameCount >= completionThreshold.stabilityFrames) {
              // Movement complete!
              setIsRecording(false);
              setIsComplete(true);
              console.log('✅ Movement complete!', {
                peakAngle: maxAngleReached,
                frames: capturedFrames.length + 1,
                rom: `${maxAngleReached.toFixed(1)}° shoulder flexion`,
              });
            }
          } else {
            setStabilityFrameCount(0);
          }
        }
      }

      // Draw skeleton on canvas
      if (canvasRef.current) {
        const state = isComplete
          ? 'complete'
          : isRecording
          ? 'recording'
          : isReady
          ? 'ready'
          : 'waiting';
        drawSkeleton(frame, state);
      }
    });
  }, [onResults, startingPose, completionThreshold, isReady, isRecording, isComplete, readyFrameCount, stabilityFrameCount, maxAngleReached, capturedFrames.length]);

  /**
   * Request camera permission and start video
   */
  const startCameraCapture = useCallback(async () => {
    if (!videoRef.current) {
      console.warn('Video element not ready');
      return;
    }

    setError(null);

    try {
      // Request camera permission - ask for ideal resolution but allow fallback
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920, min: 640 },  // Request up to 1080p, minimum VGA
          height: { ideal: 1080, min: 480 },
          facingMode: 'user',
        },
      });

      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      // Get actual video resolution after stream starts
      const videoTrack = stream.getVideoTracks()[0];
      const settings = videoTrack.getSettings();
      const actualWidth = settings.width || 1280;
      const actualHeight = settings.height || 720;

      setVideoResolution({ width: actualWidth, height: actualHeight });

      // Update canvas to match video resolution
      if (canvasRef.current) {
        canvasRef.current.width = actualWidth;
        canvasRef.current.height = actualHeight;
      }

      console.log('📹 Camera started', {
        resolution: `${actualWidth}x${actualHeight}`,
        aspectRatio: (actualWidth / actualHeight).toFixed(2)
      });

      // Start pose detection
      await startCamera(videoRef.current);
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
  }, [startCamera]);

  /**
   * Stop camera and pose detection
   */
  const stopCameraCapture = useCallback(() => {
    stopCamera();

    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }

    console.log('📹 Camera stopped');
  }, [stopCamera]);

  /**
   * Draw skeleton on canvas with state-based colors
   */
  const drawSkeleton = useCallback((frame: PoseFrame, state: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // State-based colors
    const stateColors = {
      'waiting': { landmark: '#94a3b8', connection: '#64748b' },
      'ready': { landmark: '#10b981', connection: '#059669' },
      'recording': { landmark: '#ef4444', connection: '#dc2626' },
      'complete': { landmark: '#3b82f6', connection: '#2563eb' },
      'low-confidence': { landmark: '#fbbf24', connection: '#f59e0b' },
    };

    const colors = stateColors[state as keyof typeof stateColors] || stateColors.waiting;

    // Draw landmarks
    frame.landmarks.forEach((lm) => {
      const x = lm.x * canvas.width;
      const y = lm.y * canvas.height;

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = colors.landmark;
      ctx.fill();
    });

    // Draw connections (skeleton)
    const connections = [
      // Torso
      [LANDMARK_INDICES.LEFT_SHOULDER, LANDMARK_INDICES.RIGHT_SHOULDER],
      [LANDMARK_INDICES.LEFT_SHOULDER, LANDMARK_INDICES.LEFT_HIP],
      [LANDMARK_INDICES.RIGHT_SHOULDER, LANDMARK_INDICES.RIGHT_HIP],
      [LANDMARK_INDICES.LEFT_HIP, LANDMARK_INDICES.RIGHT_HIP],

      // Left arm
      [LANDMARK_INDICES.LEFT_SHOULDER, LANDMARK_INDICES.LEFT_ELBOW],
      [LANDMARK_INDICES.LEFT_ELBOW, LANDMARK_INDICES.LEFT_WRIST],

      // Right arm
      [LANDMARK_INDICES.RIGHT_SHOULDER, LANDMARK_INDICES.RIGHT_ELBOW],
      [LANDMARK_INDICES.RIGHT_ELBOW, LANDMARK_INDICES.RIGHT_WRIST],

      // Left leg
      [LANDMARK_INDICES.LEFT_HIP, LANDMARK_INDICES.LEFT_KNEE],
      [LANDMARK_INDICES.LEFT_KNEE, LANDMARK_INDICES.LEFT_ANKLE],

      // Right leg
      [LANDMARK_INDICES.RIGHT_HIP, LANDMARK_INDICES.RIGHT_KNEE],
      [LANDMARK_INDICES.RIGHT_KNEE, LANDMARK_INDICES.RIGHT_ANKLE],
    ];

    ctx.strokeStyle = colors.connection;
    ctx.lineWidth = 3;

    connections.forEach(([start, end]) => {
      const startLm = frame.landmarks[start];
      const endLm = frame.landmarks[end];

      if (startLm && endLm && startLm.c > 0.5 && endLm.c > 0.5) {
        ctx.beginPath();
        ctx.moveTo(startLm.x * canvas.width, startLm.y * canvas.height);
        ctx.lineTo(endLm.x * canvas.width, endLm.y * canvas.height);
        ctx.stroke();
      }
    });
  }, []);

  /**
   * Handle save ROM session
   */
  const handleSave = useCallback(async () => {
    if (capturedFrames.length === 0) {
      setError('No frames captured. Please start recording first.');
      return;
    }

    console.log('💾 Saving ROM session', {
      patientId,
      frameCount: capturedFrames.length,
      duration: (capturedFrames[capturedFrames.length - 1].t - capturedFrames[0].t) / 1000,
    });

    // Log sample frame data for inspection
    console.log('📊 Sample frame data:', capturedFrames[0]);

    // TODO: Encrypt and upload to server
    // For now, just log the data

    onClose();
  }, [capturedFrames, patientId, onClose]);

  /**
   * Initialize pose detector when modal opens
   */
  useEffect(() => {
    if (open && !isInitialized) {
      console.log('🎬 Modal opened, initializing pose detector...');
      initialize();
    }
  }, [open, isInitialized, initialize]);

  /**
   * Set up pose callback after initialization
   */
  useEffect(() => {
    if (open && isInitialized) {
      setupPoseCallback();
    }
  }, [open, isInitialized, setupPoseCallback]);

  /**
   * Cleanup camera when modal closes
   */
  useEffect(() => {
    if (!open && isCapturing) {
      console.log('🚪 Modal closing, stopping camera...');
      stopCameraCapture();
    }
  }, [open, isCapturing, stopCameraCapture]);

  /**
   * Cleanup pose detector when modal closes (full cleanup)
   */
  useEffect(() => {
    if (!open && isInitialized) {
      console.log('🧹 Modal closed, disposing pose detector...');
      // Use async cleanup
      const cleanup = async () => {
        await dispose();
      };
      cleanup();
    }
  }, [open, isInitialized, dispose]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            {movementType.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')} - {patientName}
          </DialogTitle>
          <DialogDescription>
            Automatic movement detection. Position yourself 6-8 feet from the camera with adequate lighting.
            The system will automatically detect when you're in the starting pose and track your movement.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions */}
          <Alert variant="info">
            <Activity className="h-4 w-4" />
            <AlertDescription>
              <div className="font-semibold mb-1">{startingPose.description}</div>
              <div className="text-sm whitespace-pre-line">{startingPose.instructions}</div>
            </AlertDescription>
          </Alert>

          {/* Debug Panel - Real-time angle detection */}
          {currentFrame && (
            <div className="bg-muted p-4 rounded-lg space-y-2 font-mono text-sm">
              <div className="font-bold text-base mb-2">📊 Real-time Detection</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-muted-foreground">Left Shoulder:</span>
                  <span className="ml-2 font-bold">
                    {currentFrame.angles.leftShoulderFlexion?.toFixed(1) || 'N/A'}°
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Right Shoulder:</span>
                  <span className="ml-2 font-bold">
                    {currentFrame.angles.rightShoulderFlexion?.toFixed(1) || 'N/A'}°
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Confidence:</span>
                  <span className="ml-2 font-bold">
                    {(currentFrame.quality.avgConfidence * 100).toFixed(0)}%
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Resolution:</span>
                  <span className="ml-2 font-bold">
                    {videoResolution.width}x{videoResolution.height}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Target Range:</span>
                  <span className="ml-2 font-bold">
                    {startingPose.minAngle}-{startingPose.maxAngle}°
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">State:</span>
                  <span className="ml-2 font-bold">
                    {isComplete ? '✅ Complete' : isRecording ? '🔴 Recording' : isReady ? '🟢 Ready' : '⚪ Waiting for starting pose'}
                  </span>
                </div>
                {isRecording && (
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Max Angle:</span>
                    <span className="ml-2 font-bold">{maxAngleReached.toFixed(1)}°</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Error Alert */}
          {(error || poseError) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error || poseError}</AlertDescription>
            </Alert>
          )}

          {/* Camera View */}
          <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
            {/* Video Element (hidden, used by MediaPipe) */}
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-contain"
              playsInline
              muted
            />

            {/* Canvas Overlay (skeleton drawing) - dimensions match video dynamically */}
            <canvas
              ref={canvasRef}
              width={videoResolution.width}
              height={videoResolution.height}
              className="absolute inset-0 w-full h-full object-contain"
            />

            {/* Status Overlay */}
            {!isCapturing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="text-center text-white space-y-4">
                  {!isInitialized ? (
                    <>
                      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto" />
                      <p>Initializing AI model...</p>
                    </>
                  ) : (
                    <>
                      <Camera className="h-16 w-16 mx-auto opacity-50" />
                      <p>Click "Start Camera" to begin</p>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Movement State Indicators */}
            {isCapturing && currentFrame && (
              <div className="absolute top-4 left-4 space-y-2">
                {/* State Badge */}
                {isComplete ? (
                  <Badge className="bg-blue-500 text-white border-blue-600 text-lg px-4 py-2">
                    ✅ Complete
                  </Badge>
                ) : isRecording ? (
                  <Badge className="bg-red-500 text-white border-red-600 text-lg px-4 py-2 animate-pulse">
                    🔴 Recording
                  </Badge>
                ) : isReady ? (
                  <Badge className="bg-green-500 text-white border-green-600 text-lg px-4 py-2">
                    ✓ Ready - Begin Movement
                  </Badge>
                ) : (
                  <Badge className="bg-gray-500 text-white border-gray-600 text-lg px-4 py-2">
                    ⏳ Waiting for Starting Pose
                  </Badge>
                )}

                {/* Confidence Indicator */}
                <Badge
                  variant="outline"
                  className={
                    avgConfidence > 0.8
                      ? 'bg-green-500/20 text-green-100 border-green-600'
                      : avgConfidence > 0.6
                      ? 'bg-yellow-500/20 text-yellow-100 border-yellow-600'
                      : 'bg-red-500/20 text-red-100 border-red-600'
                  }
                >
                  Signal: {(avgConfidence * 100).toFixed(0)}%
                </Badge>

                {/* Frame Count (only when recording) */}
                {isRecording && (
                  <Badge variant="outline" className="bg-black/70 text-white border-white/30">
                    Frames: {frameCount}
                  </Badge>
                )}

                {/* Max Angle (when recording/complete) */}
                {(isRecording || isComplete) && maxAngleReached > 0 && (
                  <Badge variant="outline" className="bg-black/70 text-white border-white/30">
                    Max: {maxAngleReached.toFixed(1)}°
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Angle Display */}
          {isCapturing && currentFrame && Object.keys(currentFrame.angles).length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(currentFrame.angles).map(([joint, angle]) => (
                <div key={joint} className="bg-muted rounded-lg p-4">
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    {joint.replace(/([A-Z])/g, ' $1').trim()}
                  </div>
                  <div className="text-2xl font-bold">{angle.toFixed(1)}°</div>
                </div>
              ))}
            </div>
          )}

          {/* Instructions */}
          {!isCapturing && !isComplete && (
            <Alert>
              <Activity className="h-4 w-4" />
              <AlertDescription>
                <strong>Instructions for {movementType.replace('-', ' ')}:</strong>
                <ol className="list-decimal list-inside mt-2 space-y-1">
                  <li>{startingPose.description}</li>
                  <li>Click "Start Camera" and position yourself in view</li>
                  <li>Wait for the "Ready" indicator (skeleton turns green)</li>
                  <li>{completionThreshold.description}</li>
                  <li>Recording will automatically stop when movement is complete</li>
                </ol>
              </AlertDescription>
            </Alert>
          )}

          {/* Success Message */}
          {isComplete && (
            <Alert variant="success" className="border-green-200 bg-green-50 text-green-900">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription>
                <strong>Movement captured successfully!</strong> Recorded {capturedFrames.length}{' '}
                frames with max angle of {maxAngleReached.toFixed(1)}°. Click "Save Session"
                to store this assessment.
              </AlertDescription>
            </Alert>
          )}

          {/* Control Buttons */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-2">
              {!isCapturing ? (
                <Button
                  onClick={startCameraCapture}
                  disabled={!isInitialized}
                  className="gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Start Camera
                </Button>
              ) : isComplete ? (
                <Button
                  onClick={stopCameraCapture}
                  variant="outline"
                  className="gap-2"
                >
                  <StopCircle className="h-4 w-4" />
                  Stop Camera
                </Button>
              ) : (
                <Button onClick={stopCameraCapture} variant="outline" className="gap-2">
                  <StopCircle className="h-4 w-4" />
                  Cancel
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button onClick={onClose} variant="outline">
                Close
              </Button>
              <Button
                onClick={handleSave}
                disabled={!isComplete || capturedFrames.length === 0}
                className="gap-2"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save Session
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

