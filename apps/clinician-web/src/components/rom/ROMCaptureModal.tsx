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
import { getMovementConfig, MovementType, getClinicalInterpretation } from '../../lib/rom/movement-config';
import { encryptKeyframes, calculateFrameSummary } from '../../lib/encryption/keyframe-encryption';
import { useMutation } from '@apollo/client';
// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
// import { CREATE_ROM_SESSION_MUTATION, CREATE_ROM_KEYFRAMES_MUTATION } from '../../lib/graphql-queries';

interface ROMCaptureModalProps {
  open: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;  // Alternative to onClose for Dialog compatibility
  patientId: string;
  patientName?: string;  // Optional - can be derived from patient data if needed
  organizationId?: string;  // Optional - for encryption key derivation
  movementType?: MovementType;  // Now using type from movement-config
}

// NOTE: All movement configurations now come from movement-config.ts
// GraphQL queries/mutations imported from centralized graphql-queries.ts

export function ROMCaptureModal({
  open,
  onClose,
  onOpenChange,
  patientId,
  patientName = 'Patient',
  organizationId = '',
  movementType = 'shoulder-flexion',
}: ROMCaptureModalProps) {
  // Support both onClose and onOpenChange patterns
  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
    } else if (onOpenChange) {
      onOpenChange(false);
    } else {
      console.warn('ROMCaptureModal: No close handler provided. Modal cannot be closed.');
    }
  }, [onClose, onOpenChange]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initializationStartedRef = useRef(false);
  const [videoResolution, setVideoResolution] = useState({ width: 1280, height: 720 });
  // Note: videoResolution used in debug panel

  // Get movement configuration (data-driven!)
  const movementConfig = getMovementConfig(movementType);
  const startingPose = movementConfig.startingPose;
  const completionThreshold = movementConfig.completion;

  // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
  // GraphQL mutations (with auto-refetch to update patient detail page)
  // const [createROMSession] = useMutation(CREATE_ROM_SESSION_MUTATION, {
  //   refetchQueries: ['GetPatientDetail'],  // Auto-refresh patient data after save
  // });
  // const [createROMKeyframes] = useMutation(CREATE_ROM_KEYFRAMES_MUTATION, {
  //   refetchQueries: ['GetPatientDetail'],  // Auto-refresh patient data after save
  // });
  const [isSaving, setIsSaving] = useState(false);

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

  /**
   * Set up pose results callback
   */
  const setupPoseCallback = useCallback(() => {
    onResults((frame: PoseFrame) => {
      setCurrentFrame(frame);
      setAvgConfidence(frame.quality.avgConfidence);

      // Get the angle for the target joint (from movement config)
      const currentAngle = frame.angles[movementConfig.angleKey];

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
  }, [onResults, movementConfig, startingPose, completionThreshold, isReady, isRecording, isComplete, readyFrameCount, stabilityFrameCount, maxAngleReached, capturedFrames.length]);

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

      // Wait for video metadata to load (PROVEN approach from barebones test)
      await new Promise<void>((resolve) => {
        if (videoRef.current) {
          videoRef.current.onloadedmetadata = () => {
            console.log('✅ Video metadata loaded');
            resolve();
          };
        }
      });

      await videoRef.current.play();

      // Small delay for stability
      await new Promise(resolve => setTimeout(resolve, 200));

      // Get video natural dimensions (what MediaPipe processes)
      // Use videoTrack settings for actual stream resolution, not videoWidth which might be wrong
      const videoTrack = videoRef.current.srcObject?.getVideoTracks()[0];
      const trackSettings = videoTrack?.getSettings();
      const actualWidth = trackSettings?.width || videoRef.current.videoWidth;
      const actualHeight = trackSettings?.height || videoRef.current.videoHeight;

      console.log('📹 Video natural dimensions:', {
        width: actualWidth,
        height: actualHeight,
        note: 'Canvas will match these exactly (screen-size independent)'
      });

      setVideoResolution({ width: actualWidth, height: actualHeight });

      // Set canvas to EXACT match (PROVEN to work in barebones test)
      if (canvasRef.current) {
        canvasRef.current.width = actualWidth;
        canvasRef.current.height = actualHeight;

        const match = canvasRef.current.width === actualWidth && canvasRef.current.height === actualHeight;
        console.log('🎨 Canvas dimensions set:', {
          canvas: { width: canvasRef.current.width, height: canvasRef.current.height },
          video: { width: actualWidth, height: actualHeight },
          match: match ? '✅ PERFECT' : '❌ MISMATCH'
        });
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

    // Coordinate mapping: Direct multiplication (proven approach)
    // Canvas = video natural dimensions, so: x = lm.x * canvas.width works perfectly

    // State-based colors
    const stateColors = {
      'waiting': { landmark: '#94a3b8', connection: '#64748b' },
      'ready': { landmark: '#10b981', connection: '#059669' },
      'recording': { landmark: '#ef4444', connection: '#dc2626' },
      'complete': { landmark: '#3b82f6', connection: '#2563eb' },
      'low-confidence': { landmark: '#fbbf24', connection: '#f59e0b' },
    };

    const colors = stateColors[state as keyof typeof stateColors] || stateColors.waiting;

    // SIMPLEST APPROACH: Direct mapping like MediaPipe official examples
    // Canvas dimensions match video natural dimensions, so just multiply
    frame.landmarks.forEach((lm, index) => {
      const x = lm.x * canvas.width;
      const y = lm.y * canvas.height;

      // Draw landmark dot
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = colors.landmark;
      ctx.fill();

      // DEBUG: Draw landmark index numbers for key landmarks
      if (index === LANDMARK_INDICES.NOSE ||
          index === LANDMARK_INDICES.LEFT_EYE ||
          index === LANDMARK_INDICES.RIGHT_EYE ||
          index === LANDMARK_INDICES.LEFT_SHOULDER ||
          index === LANDMARK_INDICES.RIGHT_SHOULDER) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Arial';
        ctx.fillText(index.toString(), x + 8, y - 8);
      }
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

    setIsSaving(true);
    setError(null);

    try {
      console.log('💾 Starting save process...', {
        patientId,
        frameCount: capturedFrames.length,
        movementType,
      });

      // Step 1: Calculate summary statistics
      const summary = calculateFrameSummary(capturedFrames, movementType);
      console.log('📊 Summary stats:', summary);

      // Step 2: Encrypt keyframe data (client-side HIPAA compliance)
      console.log('🔐 Encrypting keyframe data with org ID:', organizationId);
      const encryptedPayload = await encryptKeyframes(
        capturedFrames,
        organizationId,
        patientId
      );
      console.log('✅ Encryption complete. Payload structure:', {
        hasEncryptedData: !!encryptedPayload.encryptedData,
        hasIV: !!encryptedPayload.iv,
        hasSalt: !!encryptedPayload.salt,
        version: encryptedPayload.version,
      });

      // Step 3: Create ROM Session first
      console.log('📝 Creating ROM session...');
      const sessionResult = await createROMSession({
        variables: {
          input: {
            patientId,
            jointType: movementConfig.joint,
            sessionDate: new Date().toISOString(),
            flexionDegrees: summary.peakAngle,
            subjective: `${movementConfig.name} assessment captured via AI pose detection`,
            objective: `Peak ROM: ${summary.peakAngle.toFixed(1)}°. Quality: ${summary.qualityScore}. Confidence: ${(summary.avgConfidence * 100).toFixed(0)}%`,
            assessment: getClinicalInterpretation(summary.peakAngle, movementType).description,
            plan: 'Continue therapy as prescribed',
          },
        },
      });

      const romSessionId = sessionResult.data.createROMSession.id;
      console.log('✅ ROM session created:', romSessionId);

      // Step 4: Save encrypted keyframes
      console.log('💾 Saving encrypted keyframes...');
      await createROMKeyframes({
        variables: {
          input: {
            romSessionId,
            encryptedPayload: encryptedPayload,
            frameCount: summary.frameCount,
            durationMs: summary.durationMs,
            movementType,
            peakAngle: summary.peakAngle,
            avgConfidence: summary.avgConfidence,
            qualityScore: summary.qualityScore,
            encryptionVersion: 'AES-256-GCM-v1',
          },
        },
      });

      console.log('✅ ROM session saved successfully!');
      console.log('📊 Summary:', {
        sessionId: romSessionId,
        movement: movementConfig.name,
        peakAngle: `${summary.peakAngle.toFixed(1)}°`,
        frames: summary.frameCount,
        duration: `${(summary.durationMs / 1000).toFixed(1)}s`,
        quality: summary.qualityScore,
      });

      // Close modal on success
      handleClose();
    } catch (err: unknown) {
      console.error('❌ Save failed:', err);
      const error = err as Error;
      setError(`Failed to save ROM session: ${error.message || 'Unknown error'}. Please try again.`);
    } finally {
      setIsSaving(false);
    }
  }, [capturedFrames, patientId, movementType, movementConfig, handleClose, createROMSession, createROMKeyframes]);

  /**
   * Initialize pose detector when modal opens
   */
  useEffect(() => {
    if (open && !isInitialized && !initializationStartedRef.current) {
      console.log('🎬 Modal opened, initializing pose detector...');
      initializationStartedRef.current = true;
      initialize().catch((err) => {
        console.error('Failed to initialize in modal:', err);
        initializationStartedRef.current = false; // Reset on error so we can retry
      });
    }

    // Reset initialization flag when modal closes
    if (!open) {
      initializationStartedRef.current = false;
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
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            {movementConfig.clinicalName} - {patientName}
          </DialogTitle>
          <DialogDescription>
            {movementConfig.description}. {movementConfig.instructions.cameraPlacement}.
            The system will automatically detect when you're in the starting pose and track your movement.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions */}
          <Alert variant="info">
            <Activity className="h-4 w-4" />
            <AlertDescription>
              <div className="font-semibold mb-2">{movementConfig.name}</div>
              <div className="text-sm space-y-1">
                <p><strong>Setup:</strong></p>
                <ul className="list-disc list-inside ml-2">
                  {movementConfig.instructions.setup.map((instruction, i) => (
                    <li key={i}>{instruction}</li>
                  ))}
                </ul>
                <p className="mt-2"><strong>Starting Position:</strong> {movementConfig.instructions.startingPosition}</p>
                <p><strong>Movement:</strong> {movementConfig.instructions.movement}</p>
              </div>
            </AlertDescription>
          </Alert>

          {/* Debug Panel - Real-time angle detection */}
          {/* {currentFrame && (
            <div className="bg-muted p-4 rounded-lg space-y-2 font-mono text-sm">
              <div className="font-bold text-base mb-2">📊 Real-time Detection - {movementConfig.joint}</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-muted-foreground">{movementConfig.name}:</span>
                  <span className="ml-2 font-bold">
                    {currentFrame.angles[movementConfig.angleKey]?.toFixed(1) || 'N/A'}°
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Normal Range:</span>
                  <span className="ml-2 font-bold">
                    {movementConfig.clinicalRanges.normal.min}-{movementConfig.clinicalRanges.normal.max}°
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
                {isRecording && maxAngleReached > 0 && (
                  <>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Peak Angle:</span>
                      <span className="ml-2 font-bold">{maxAngleReached.toFixed(1)}°</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Clinical Interpretation:</span>
                      <span className="ml-2 font-bold">
                        {getClinicalInterpretation(maxAngleReached, movementType).category}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )} */}

          {/* Error Alert */}
          {(error || poseError) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error || poseError}</AlertDescription>
            </Alert>
          )}

          {/* Camera View */}
          <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
            {/* Video Element */}
            <video
              ref={videoRef}
              className="w-full h-full"
              playsInline
              muted
              style={{
                display: 'block',
                objectFit: 'contain',
              }}
            />

            {/* Canvas Overlay - positioned absolutely over video */}
            <canvas
              ref={canvasRef}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                pointerEvents: 'none',
              }}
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

          {/* Debug Panel - Detailed */}
          {currentFrame && process.env.NODE_ENV === 'development' && (
            <div className="bg-muted p-3 rounded-lg font-mono text-xs space-y-1">
              <div className="flex items-center gap-4">
                <span className="text-muted-foreground">Video:</span>
                <span className="font-bold">
                  {videoResolution.width}x{videoResolution.height}
                </span>
                <span className="text-muted-foreground ml-4">Canvas:</span>
                <span className="font-bold">
                  {canvasRef.current?.width}x{canvasRef.current?.height}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-muted-foreground">Match:</span>
                <span className={canvasRef.current &&
                   videoResolution.width === canvasRef.current.width ? 'font-bold text-green-600' : 'font-bold text-red-600'}>
                  {canvasRef.current &&
                   videoResolution.width === canvasRef.current.width ? '✅ YES' : '❌ NO'}
                </span>
              </div>
            </div>
          )}

          {/* Angle Display */}
          {/* {isCapturing && currentFrame && Object.keys(currentFrame.angles).length > 0 && (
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
          )} */}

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
              <Button onClick={handleClose} variant="outline">
                Close
              </Button>
              <Button
                onClick={handleSave}
                disabled={!isComplete || capturedFrames.length === 0 || isSaving}
                className="gap-2"
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Save Session
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

