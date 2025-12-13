'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Button, cn } from '@physio-ai/ui';
import { X, AlertTriangle, Info, Check, RotateCcw, ChevronRight, Hand } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { usePoseLandmarker, PoseFrame, Landmark } from '../../lib/mediapipe/use-pose-landmarker';
import { getMovementConfigForSide, MovementType, MovementConfig } from '../../lib/rom/movement-config';

/**
 * Movement selection with side (matches setup page type)
 */
export interface MovementSelection {
  movementType: MovementType;
  side: 'left' | 'right';
}
import { ReferenceMedia } from './ReferenceMedia';
import { CountdownTimer } from './CountdownTimer';
import { AngleDisplay } from './AngleDisplay';
import {
  checkCaptureReadiness,
  CaptureReadinessResult,
} from '../../lib/rom/capture-readiness';
import {
  debug,
  info,
  warn,
  error as logError,
  logPhase,
  logFrame,
  logReadiness,
  timeStart,
  timeEnd,
} from '../../lib/debug/trace-logger';

/**
 * Capture Phases
 */
export type CapturePhase =
  | 'instruction'    // Show reference + instructions
  | 'position_check' // Validate position + wait for ready signal
  | 'countdown'      // 3, 2, 1 countdown
  | 'recording'      // Active capture with continuous tracking
  | 'confirmation';  // Show result, accept/redo

/**
 * Captured movement with full recording data
 */
export interface CapturedMovement {
  movementType: MovementType;
  /** Side of body that was measured (left/right) */
  side: 'left' | 'right';
  /** Peak (maximum) angle detected during recording */
  peakAngle: number;
  /** Minimum angle detected during recording */
  minAngle: number;
  /** Angle at the moment of manual capture (if any) */
  capturedAngle?: number;
  /** All frames recorded during the movement */
  frames: PoseFrame[];
  /** Index of frame with peak angle */
  peakFrameIndex: number;
  /** Timestamp when recording started */
  startTimestamp: number;
  /** Timestamp when recording ended */
  endTimestamp: number;
  /** Duration of recording in ms */
  durationMs: number;
  /** Average confidence during recording */
  avgConfidence: number;
}

export interface CaptureScreenV2Props {
  /** Array of movement selections with side (new format) */
  movementSelections?: MovementSelection[];
  /** Legacy: Array of movement type IDs to capture (defaults to left side) */
  movements?: string[];
  /** Patient ID for navigation */
  patientId?: string;
  /** Callback when assessment is complete */
  onComplete?: (captures: CapturedMovement[]) => void;
  /** Callback when assessment is cancelled */
  onCancel?: () => void;
  /** Optional className */
  className?: string;
}

/**
 * CaptureScreenV2 - Enhanced ROM Capture with Multi-Phase Flow
 *
 * Flow for each movement:
 * 1. INSTRUCTION - Show demo, explain movement
 * 2. POSITION_CHECK - Verify body visible, wait for ready signal
 * 3. COUNTDOWN - 3, 2, 1
 * 4. RECORDING - Continuous capture with live angle tracking
 * 5. CONFIRMATION - Show peak angle, accept or redo
 */
export function CaptureScreenV2({
  movementSelections,
  movements: legacyMovements,
  patientId,
  onComplete,
  onCancel,
  className,
}: CaptureScreenV2Props) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Normalize movements: support both new and legacy format
  const normalizedSelections: MovementSelection[] = React.useMemo(() => {
    if (movementSelections && movementSelections.length > 0) {
      return movementSelections;
    }
    if (legacyMovements && legacyMovements.length > 0) {
      // Legacy format: default to left side
      return legacyMovements.map((m) => ({
        movementType: m as MovementType,
        side: 'left' as const,
      }));
    }
    return [];
  }, [movementSelections, legacyMovements]);

  // Core state
  const [phase, setPhase] = useState<CapturePhase>('instruction');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [captures, setCaptures] = useState<CapturedMovement[]>([]);
  const [showExitDialog, setShowExitDialog] = useState(false);

  // Recording state
  const [recordedFrames, setRecordedFrames] = useState<PoseFrame[]>([]);
  const [recordingStartTime, setRecordingStartTime] = useState<number | null>(null);
  const [peakAngle, setPeakAngle] = useState<number>(0);
  const [currentAngle, setCurrentAngle] = useState<number | null>(null);
  const [peakFrameIndex, setPeakFrameIndex] = useState<number>(0);

  // Readiness state
  const [readinessResult, setReadinessResult] = useState<CaptureReadinessResult | null>(null);

  // Refs for tracking
  const confidenceAccRef = useRef<number[]>([]);
  const frameCountRef = useRef<number>(0);

  // Get current movement selection and config (with dynamic side)
  const currentSelection: MovementSelection | null =
    normalizedSelections.length > 0 && currentIndex < normalizedSelections.length
      ? normalizedSelections[currentIndex]
      : null;

  const currentMovement: MovementConfig | null = currentSelection
    ? getMovementConfigForSide(currentSelection.movementType, currentSelection.side)
    : null;

  // Frame handler - processes each pose frame
  const handleFrame = useCallback((frame: PoseFrame) => {
    if (!currentMovement) return;

    frameCountRef.current++;

    // Draw skeleton
    if (canvasRef.current && videoRef.current) {
      drawSkeleton(canvasRef.current, videoRef.current, frame.landmarks);
    }

    // Get current angle
    const angle = frame.angles[currentMovement.angleKey];
    setCurrentAngle(angle ?? null);

    // Log frame data (every 10th frame to avoid spam)
    logFrame('CaptureScreen', frameCountRef.current, {
      phase,
      movement: currentMovement.id,
      angle,
      confidence: frame.quality.avgConfidence,
      landmarks: frame.landmarks.length,
    });

    // Phase-specific processing
    if (phase === 'position_check') {
      // Check readiness (position + ready signal)
      const readiness = checkCaptureReadiness(
        frame.landmarks,
        currentMovement.id as MovementType,
        'hand-raised'
      );
      setReadinessResult(readiness);

      // Log readiness check
      logReadiness('CaptureScreen', {
        isReady: readiness.isReady,
        positionValid: readiness.positionValidation.isValid,
        signalDetected: readiness.readySignal.isReady,
        message: readiness.primaryMessage,
      });

      // Auto-advance to countdown when ready
      if (readiness.isReady) {
        info('CaptureScreen', 'Ready signal detected, starting countdown');
        setTimeout(() => setPhase('countdown'), 300);
      }
    } else if (phase === 'recording' && angle !== undefined) {
      // Record frame
      setRecordedFrames((prev) => [...prev, frame]);
      confidenceAccRef.current.push(frame.quality.avgConfidence);

      // Track peak angle
      if (angle > peakAngle) {
        debug('CaptureScreen', 'New peak angle', { previous: peakAngle, new: angle });
        setPeakAngle(angle);
        setPeakFrameIndex(recordedFrames.length);
      }
    }
  }, [currentMovement, phase, peakAngle, recordedFrames.length]);

  // Pose detection hook
  const {
    isInitialized,
    isCapturing: isCameraActive,
    error: poseError,
    initialize,
    startCamera,
    stopCamera,
    dispose,
    drawSkeleton,
  } = usePoseLandmarker({
    onFrame: handleFrame,
  });

  // Initialize pose landmarker on mount
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        await initialize();
      } catch (err) {
        console.error('Failed to initialize:', err);
      }
    };

    const timeoutId = setTimeout(() => {
      if (mounted) init();
    }, 50);

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, [initialize]);

  // Start camera when initialized
  // Video element is now always mounted (persistent layer), so start as soon as ready
  useEffect(() => {
    if (isInitialized && !isCameraActive && videoRef.current) {
      debug('CaptureScreen', 'Starting camera', { phase, isInitialized });
      startCamera(videoRef.current).catch((err) => {
        logError('CaptureScreen', 'Failed to start camera', { error: err.message });
      });
    }
  }, [isInitialized, isCameraActive, startCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      dispose();
    };
  }, [stopCamera, dispose]);

  // Get confidence from current frame
  const confidence = readinessResult?.positionValidation.overallConfidence ?? 0;

  // Phase transition handlers
  const handleInstructionComplete = () => {
    logPhase('CaptureScreen', 'instruction', 'position_check', {
      movement: currentMovement?.id,
      movementIndex: currentIndex,
    });
    setPhase('position_check');
  };

  const handleCountdownComplete = useCallback(() => {
    logPhase('CaptureScreen', 'countdown', 'recording', {
      movement: currentMovement?.id,
    });
    timeStart('recording');
    // Start recording
    setPhase('recording');
    setRecordedFrames([]);
    setRecordingStartTime(Date.now());
    setPeakAngle(0);
    setPeakFrameIndex(0);
    confidenceAccRef.current = [];
    frameCountRef.current = 0;
  }, [currentMovement?.id]);

  const handleStopRecording = () => {
    if (!currentMovement || !currentSelection || recordedFrames.length === 0) {
      warn('CaptureScreen', 'Stop recording called with no frames', {
        hasMovement: !!currentMovement,
        hasSelection: !!currentSelection,
        frameCount: recordedFrames.length,
      });
      return;
    }

    timeEnd('CaptureScreen', 'recording', { frameCount: recordedFrames.length });

    const endTime = Date.now();
    const avgConfidence =
      confidenceAccRef.current.length > 0
        ? confidenceAccRef.current.reduce((a, b) => a + b, 0) / confidenceAccRef.current.length
        : 0;

    // Find min angle
    const angles = recordedFrames
      .map((f) => f.angles[currentMovement.angleKey])
      .filter((a): a is number => a !== undefined);
    const minAngle = angles.length > 0 ? Math.min(...angles) : 0;

    // Create capture record (includes side from selection)
    const capture: CapturedMovement = {
      movementType: currentMovement.id as MovementType,
      side: currentSelection.side,
      peakAngle,
      minAngle,
      capturedAngle: currentAngle ?? peakAngle,
      frames: recordedFrames,
      peakFrameIndex,
      startTimestamp: recordingStartTime || endTime,
      endTimestamp: endTime,
      durationMs: endTime - (recordingStartTime || endTime),
      avgConfidence,
    };

    info('CaptureScreen', 'Capture complete', {
      movement: currentMovement.id,
      side: currentSelection.side,
      peakAngle,
      minAngle,
      frameCount: recordedFrames.length,
      durationMs: capture.durationMs,
      avgConfidence: avgConfidence.toFixed(2),
    });

    logPhase('CaptureScreen', 'recording', 'confirmation');
    setCaptures((prev) => [...prev, capture]);
    setPhase('confirmation');
  };

  const handleAcceptCapture = () => {
    const lastCapture = captures[captures.length - 1];
    info('CaptureScreen', 'Capture accepted', {
      movement: lastCapture?.movementType,
      side: lastCapture?.side,
      peakAngle: lastCapture?.peakAngle,
    });

    if (currentIndex < normalizedSelections.length - 1) {
      // Move to next movement
      const nextSelection = normalizedSelections[currentIndex + 1];
      logPhase('CaptureScreen', 'confirmation', 'instruction', {
        nextMovement: nextSelection.movementType,
        nextSide: nextSelection.side,
        movementIndex: currentIndex + 1,
      });
      setCurrentIndex((prev) => prev + 1);
      setPhase('instruction');
      setRecordedFrames([]);
      setPeakAngle(0);
      setCurrentAngle(null);
      setReadinessResult(null);
    } else {
      // All movements captured
      info('CaptureScreen', 'All movements captured', {
        totalCaptures: captures.length,
        movements: captures.map((c) => ({ type: c.movementType, side: c.side, peak: c.peakAngle })),
      });
      handleComplete();
    }
  };

  const handleRedoCapture = () => {
    warn('CaptureScreen', 'Redo requested', {
      movement: currentMovement?.id,
      previousPeakAngle: captures[captures.length - 1]?.peakAngle,
    });
    logPhase('CaptureScreen', 'confirmation', 'instruction', { reason: 'redo' });
    // Remove last capture and restart this movement
    setCaptures((prev) => prev.slice(0, -1));
    setPhase('instruction');
    setRecordedFrames([]);
    setPeakAngle(0);
    setCurrentAngle(null);
    setReadinessResult(null);
  };

  const handleSkipMovement = () => {
    if (currentIndex < normalizedSelections.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setPhase('instruction');
      setRecordedFrames([]);
      setPeakAngle(0);
      setCurrentAngle(null);
      setReadinessResult(null);
    } else {
      handleComplete();
    }
  };

  const handleComplete = () => {
    stopCamera();
    if (onComplete) {
      onComplete(captures);
    } else if (patientId) {
      sessionStorage.setItem('rom-captures', JSON.stringify(captures));
      router.push(`/patients/${patientId}/rom-assessment/review`);
    }
  };

  const handleCancel = () => {
    stopCamera();
    if (onCancel) {
      onCancel();
    } else {
      router.back();
    }
  };

  // Empty state
  if (normalizedSelections.length === 0) {
    return (
      <div className={cn('flex items-center justify-center h-screen bg-gray-900 text-white', className)}>
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
          <h2 className="text-xl font-semibold mb-2">No Movements Selected</h2>
          <p className="text-gray-400 mb-4">Please select movements to assess.</p>
          <Button onClick={() => router.back()}>Go Back</Button>
        </div>
      </div>
    );
  }

  // Get last captured movement for confirmation phase
  const lastCapture = captures[captures.length - 1];

  return (
    <div className={cn('h-screen bg-gray-900 text-white flex flex-col', className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-gray-800">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold">ROM Assessment</h1>
          <span className="text-sm text-gray-400">
            {currentIndex + 1} of {normalizedSelections.length}
          </span>
          <span className="text-xs px-2 py-1 bg-gray-700 rounded capitalize">
            {phase.replace('_', ' ')}
          </span>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-2">
          {normalizedSelections.map((_, idx) => (
            <div
              key={idx}
              data-testid="progress-dot"
              className={cn(
                'w-3 h-3 rounded-full transition-colors',
                idx < currentIndex && 'bg-green-500',
                idx === currentIndex && 'bg-primary',
                idx > currentIndex && 'bg-gray-600'
              )}
            />
          ))}
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowExitDialog(true)}
          className="text-gray-400 hover:text-white"
        >
          <X className="h-5 w-5 mr-1" />
          End Assessment
        </Button>
      </div>

      {/* Main content - changes based on phase */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* === PERSISTENT VIDEO LAYER === */}
        {/* Single video element that persists across all phases to maintain camera stream */}
        <div
          className={cn(
            'absolute inset-0 z-0 transition-opacity duration-300',
            // Hide during instruction and confirmation phases
            (phase === 'instruction' || phase === 'confirmation') && 'opacity-0 pointer-events-none',
            // Dimmed during countdown
            phase === 'countdown' && 'opacity-30',
            // Full opacity during position_check and recording
            (phase === 'position_check' || phase === 'recording') && 'opacity-100'
          )}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-contain bg-black"
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />
        </div>

        {/* === INSTRUCTION PHASE === */}
        {phase === 'instruction' && currentMovement && (
          <div className="flex-1 flex animate-fade-in">
            {/* Reference Media (60%) */}
            <div className="w-[60%] flex items-center justify-center p-8 bg-gray-950">
              <div className="max-w-xl w-full">
                <ReferenceMedia
                  movementId={currentMovement.id}
                  size="lg"
                  showControls
                  className="w-full"
                />
              </div>
            </div>

            {/* Instructions (40%) */}
            <div className="w-[40%] bg-gray-800 p-8 flex flex-col">
              {/* Side indicator - prominent */}
              {currentMovement.side !== 'bilateral' && (
                <div className={cn(
                  'inline-flex items-center gap-2 px-4 py-2 rounded-full text-lg font-bold mb-4 w-fit',
                  currentMovement.side === 'left' ? 'bg-blue-600' : 'bg-purple-600'
                )}>
                  <span className="uppercase">{currentMovement.side}</span>
                  <span>Side</span>
                </div>
              )}
              <h2 className="text-3xl font-bold mb-2">{currentMovement.name}</h2>
              <p className="text-gray-400 mb-6">{currentMovement.clinicalName}</p>

              <div className="space-y-6 flex-1">
                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Instructions
                  </h3>
                  <p className="text-gray-400">{currentMovement.instructions.movement}</p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-2">Setup</h3>
                  <ul className="space-y-1">
                    {currentMovement.instructions.setup.map((step, i) => (
                      <li key={i} className="text-gray-400 text-sm flex items-start gap-2">
                        <span className="text-primary">•</span>
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-300 mb-2">Starting Position</h3>
                  <p className="text-gray-400">{currentMovement.instructions.startingPosition}</p>
                </div>

                {currentMovement.instructions.commonMistakes && (
                  <div>
                    <h3 className="text-sm font-semibold text-yellow-400 mb-2">Avoid</h3>
                    <ul className="space-y-1">
                      {currentMovement.instructions.commonMistakes.map((mistake, i) => (
                        <li key={i} className="text-gray-400 text-sm flex items-start gap-2">
                          <span className="text-yellow-500">!</span>
                          {mistake}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-6 space-y-3">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleInstructionComplete}
                >
                  I Understand - Continue
                  <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-gray-400"
                  onClick={handleSkipMovement}
                >
                  Skip this movement
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* === POSITION CHECK PHASE === */}
        {phase === 'position_check' && currentMovement && (
          <div className="flex-1 flex animate-fade-in z-10">
            {/* Video overlay area (70%) - video is in persistent layer behind */}
            <div className="w-[70%] relative" data-testid="video-container">
              {/* Position feedback overlay */}
              <div className="absolute bottom-4 left-4 right-4 z-10">
                <div className="bg-black/80 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    {readinessResult?.positionValidation.isValid ? (
                      <Check className="h-6 w-6 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-6 w-6 text-yellow-500" />
                    )}
                    <div>
                      <p className="font-medium">
                        {readinessResult?.primaryMessage || 'Checking position...'}
                      </p>
                      {readinessResult?.positionValidation.suggestions.map((s, i) => (
                        <p key={i} className="text-sm text-gray-400">{s}</p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Error overlay */}
              {poseError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
                  <div className="text-center p-6">
                    <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-red-500" />
                    <p className="text-red-400 mb-4">{poseError}</p>
                    <Button onClick={() => initialize()}>Retry</Button>
                  </div>
                </div>
              )}

              {/* Loading overlay */}
              {!isInitialized && !poseError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
                  <div className="text-center">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-400">Loading AI model...</p>
                  </div>
                </div>
              )}
            </div>

            {/* Side panel (30%) */}
            <div className="w-[30%] bg-gray-800 p-6 flex flex-col">
              {/* Side indicator */}
              {currentMovement.side !== 'bilateral' && (
                <div className={cn(
                  'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-bold mb-3 w-fit',
                  currentMovement.side === 'left' ? 'bg-blue-600' : 'bg-purple-600'
                )}>
                  <span className="uppercase">{currentMovement.side}</span>
                </div>
              )}
              <h2 className="text-2xl font-bold mb-2">{currentMovement.name}</h2>
              <p className="text-gray-400 text-sm mb-6">Position yourself for capture</p>

              {/* Ready signal instruction */}
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-24 h-24 rounded-full bg-gray-700 flex items-center justify-center mb-4">
                  <Hand className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Ready Signal</h3>
                <p className="text-gray-400 text-sm mb-4">
                  Raise your hand above your shoulder when you're in position and ready to begin
                </p>

                {readinessResult?.positionValidation.isValid && !readinessResult.isReady && (
                  <div className="text-green-400 text-sm animate-pulse">
                    Position looks good! Raise your hand when ready...
                  </div>
                )}
              </div>

              {/* Small reference image */}
              <div className="mt-auto">
                <ReferenceMedia
                  movementId={currentMovement.id}
                  size="sm"
                  className="opacity-75"
                />
              </div>
            </div>
          </div>
        )}

        {/* === COUNTDOWN PHASE === */}
        {/* Video is shown dimmed via persistent layer (opacity-30) */}
        {phase === 'countdown' && currentMovement && (
          <div className="flex-1 flex items-center justify-center animate-fade-in z-10">
            {/* Countdown overlay - video is visible dimmed behind via persistent layer */}
            <div className="relative z-10">
              <CountdownTimer
                seconds={3}
                onComplete={handleCountdownComplete}
                size="fullscreen"
                messages={{
                  3: 'Get ready...',
                  2: 'Almost there...',
                  1: 'Begin movement!',
                }}
                showGo
              />
              <p className="text-center text-gray-400 mt-4">{currentMovement.name}</p>
            </div>
          </div>
        )}

        {/* === RECORDING PHASE === */}
        {phase === 'recording' && currentMovement && (
          <div className="flex-1 flex animate-fade-in z-10">
            {/* Video overlay area (70%) - video is in persistent layer behind */}
            <div className="w-[70%] relative" data-testid="video-container">
              {/* Recording indicator */}
              <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-600/90 px-3 py-1.5 rounded-full z-10">
                <div className="w-3 h-3 bg-white rounded-full animate-recording-pulse" />
                <span className="text-sm font-medium">Recording</span>
              </div>

              {/* Live angle display on video */}
              <div className="absolute top-4 right-4 bg-black/70 px-4 py-2 rounded-lg z-10">
                <div className="text-3xl font-bold tabular-nums">
                  {currentAngle !== null ? `${currentAngle.toFixed(0)}°` : '--'}
                </div>
                <div className="text-xs text-gray-400">Current</div>
              </div>

              {/* Peak angle indicator */}
              <div className="absolute top-20 right-4 bg-green-900/70 px-4 py-2 rounded-lg z-10">
                <div className="text-xl font-bold tabular-nums text-green-400">
                  {peakAngle.toFixed(0)}°
                </div>
                <div className="text-xs text-green-400/70">Peak</div>
              </div>
            </div>

            {/* Side panel (30%) */}
            <div className="w-[30%] bg-gray-800 p-6 flex flex-col">
              {/* Side indicator */}
              {currentMovement.side !== 'bilateral' && (
                <div className={cn(
                  'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-bold mb-3 w-fit',
                  currentMovement.side === 'left' ? 'bg-blue-600' : 'bg-purple-600'
                )}>
                  <span className="uppercase">{currentMovement.side}</span>
                </div>
              )}
              <h2 className="text-2xl font-bold mb-2">{currentMovement.name}</h2>

              {/* Angle display */}
              <div className="mb-6">
                <AngleDisplay
                  currentAngle={currentAngle}
                  targetMin={currentMovement.completion.minAngle}
                  targetMax={currentMovement.completion.maxAngle}
                  confidence={confidence}
                  movementType={currentMovement.id}
                />
              </div>

              {/* Recording stats */}
              <div className="bg-gray-900 rounded-lg p-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400">Frames</p>
                    <p className="text-xl font-bold">{recordedFrames.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Duration</p>
                    <p className="text-xl font-bold">
                      {recordingStartTime
                        ? `${((Date.now() - recordingStartTime) / 1000).toFixed(1)}s`
                        : '0s'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <div className="flex-1">
                <p className="text-gray-400 text-sm">
                  {currentMovement.instructions.movement}
                </p>
              </div>

              {/* Stop recording button */}
              <div className="pt-6">
                <Button
                  size="lg"
                  className="w-full bg-red-600 hover:bg-red-700"
                  onClick={handleStopRecording}
                >
                  Stop Recording
                </Button>
                <p className="text-center text-gray-500 text-xs mt-2">
                  Recording will capture peak angle automatically
                </p>
              </div>
            </div>
          </div>
        )}

        {/* === CONFIRMATION PHASE === */}
        {phase === 'confirmation' && currentMovement && lastCapture && (
          <div className="flex-1 flex items-center justify-center bg-gray-950 animate-fade-in">
            <div className="max-w-md w-full p-8 text-center">
              <div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Check className="h-10 w-10" />
              </div>

              <h2 className="text-2xl font-bold mb-2">{currentMovement.name}</h2>
              <p className="text-gray-400 mb-8">Capture Complete</p>

              {/* Results */}
              <div className="bg-gray-800 rounded-lg p-6 mb-8">
                <div className="text-5xl font-bold text-green-400 mb-2">
                  {lastCapture.peakAngle.toFixed(0)}°
                </div>
                <p className="text-gray-400 text-sm">Peak Range of Motion</p>

                <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-700">
                  <div>
                    <p className="text-xs text-gray-400">Min Angle</p>
                    <p className="font-medium">{lastCapture.minAngle.toFixed(0)}°</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Frames</p>
                    <p className="font-medium">{lastCapture.frames.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Duration</p>
                    <p className="font-medium">{(lastCapture.durationMs / 1000).toFixed(1)}s</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleAcceptCapture}
                >
                  {currentIndex < normalizedSelections.length - 1 ? (
                    <>
                      Accept & Continue
                      <ChevronRight className="ml-2 h-5 w-5" />
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-5 w-5" />
                      Complete Assessment
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={handleRedoCapture}
                >
                  <RotateCcw className="mr-2 h-5 w-5" />
                  Redo This Movement
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Exit Confirmation Dialog */}
      {showExitDialog && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">End Assessment?</h3>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to end this assessment? {captures.length > 0
                ? `You have ${captures.length} captured movement(s) that will be saved.`
                : 'No movements have been captured yet.'}
            </p>
            <div className="flex gap-3">
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => setShowExitDialog(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={handleCancel}
              >
                End Assessment
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CaptureScreenV2;
