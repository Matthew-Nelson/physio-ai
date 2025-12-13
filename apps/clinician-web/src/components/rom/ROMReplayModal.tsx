'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery } from '@apollo/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Button,
  cn,
} from '@physio-ai/ui';
import { Alert, AlertDescription } from '@physio-ai/ui';
import {
  Play,
  Pause,
  RotateCcw,
  AlertCircle,
  SkipBack,
  SkipForward,
  Loader2,
  Repeat,
} from 'lucide-react';
import { decryptKeyframes, EncryptedKeyframePayload } from '../../lib/encryption/keyframe-encryption';
import { GET_MEDIA_ATTACHMENTS_BY_OBSERVATION } from '../../lib/graphql-queries';
import { getMovementConfig, getClinicalInterpretation, MovementType } from '../../lib/rom/movement-config';
import type { PoseFrame } from '../../lib/mediapipe/use-pose-landmarker';

export interface ROMReplayModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Observation ID to fetch frames from backend (saved assessments) */
  observationId?: string;
  /** Organization ID for decryption (required if using observationId) */
  organizationId?: string;
  /** Direct frames for preview mode (unsaved assessments) */
  initialFrames?: PoseFrame[];
  movementType: string;
  angle: number;
  /** Side of body measured (for display) */
  side?: 'left' | 'right';
  patientName?: string;
}

interface MediaAttachment {
  id: string;
  mediaType: string;
  encryptedData: string;
  encryptionAlgorithm: string;
  metadata: string;
}

/**
 * ROM Replay Modal
 *
 * Displays captured ROM keyframes with skeleton visualization and playback controls.
 * Features:
 * - Fetches encrypted keyframes from backend via observation ID
 * - Decrypts keyframes client-side using organization ID
 * - Canvas-based skeleton visualization with clinical color coding
 * - Playback controls: Play/Pause, speed (0.5x, 1x, 2x), scrubber, frame step
 * - Real-time angle display with clinical interpretation
 * - Keyboard shortcuts: Space (play/pause), ←/→ (frame step)
 */
export function ROMReplayModal({
  open,
  onOpenChange,
  observationId,
  organizationId,
  initialFrames,
  movementType,
  angle,
  side,
  patientName = 'Patient',
}: ROMReplayModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  // Preview mode: frames provided directly (no fetch/decrypt needed)
  const isPreviewMode = !!initialFrames && initialFrames.length > 0;

  const [frames, setFrames] = useState<PoseFrame[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [isLooping, setIsLooping] = useState(false);
  const [metadata, setMetadata] = useState<{
    frameCount: number;
    durationMs: number;
    capturedAt: string;
  } | null>(null);

  // Track mount state to prevent state updates after unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Fetch media attachments for this observation (skip in preview mode)
  const { data, loading: loadingAttachments, error: fetchError } = useQuery(
    GET_MEDIA_ATTACHMENTS_BY_OBSERVATION,
    {
      variables: { observationId: observationId || '' },
      skip: !open || !observationId || isPreviewMode,
      fetchPolicy: 'cache-first',
    }
  );

  // Initialize frames from initialFrames in preview mode
  useEffect(() => {
    if (!open || !isPreviewMode || !initialFrames) return;

    setFrames(initialFrames);
    setCurrentFrameIndex(0);
    setMetadata({
      frameCount: initialFrames.length,
      durationMs: initialFrames.length > 1
        ? initialFrames[initialFrames.length - 1].t - initialFrames[0].t
        : 0,
      capturedAt: new Date().toISOString(),
    });
    setError(null);
  }, [open, isPreviewMode, initialFrames]);

  // Get movement config for display
  const movementConfig = (() => {
    try {
      return getMovementConfig(movementType as MovementType);
    } catch {
      return null;
    }
  })();

  // Load keyframes when attachments are loaded (skip in preview mode)
  // Supports both raw JSON (new) and encrypted (legacy) formats
  useEffect(() => {
    if (!open || isPreviewMode || !data?.mediaAttachmentsByObservation?.length) {
      return;
    }

    const attachment = data.mediaAttachmentsByObservation[0] as MediaAttachment;
    if (!attachment?.encryptedData) {
      setError('No keyframe data found for this observation.');
      return;
    }

    setIsDecrypting(true);
    setError(null);

    // Parse metadata from attachment
    let parsedMetadata: { frameCount?: number; angle?: number; capturedAt?: string } = {};
    try {
      if (attachment.metadata) {
        parsedMetadata = JSON.parse(attachment.metadata);
      }
    } catch {
      // Ignore metadata parse errors
    }

    try {
      const parsed = JSON.parse(attachment.encryptedData);

      // Check if this is raw JSON format (new format with frames array)
      if (parsed.frames && Array.isArray(parsed.frames)) {
        // New format: raw JSON with frames and metadata
        if (isMountedRef.current) {
          setFrames(parsed.frames);
          setCurrentFrameIndex(0);
          setMetadata({
            frameCount: parsed.frames.length,
            durationMs: parsed.frames.length > 0
              ? parsed.frames[parsed.frames.length - 1].t - parsed.frames[0].t
              : 0,
            capturedAt: parsed.metadata?.capturedAt || parsedMetadata.capturedAt || '',
          });
          setIsDecrypting(false);
        }
        return;
      }

      // Legacy format: encrypted data with iv, salt
      if (parsed.encryptedData && parsed.iv && parsed.salt) {
        const payload = parsed as EncryptedKeyframePayload;
        decryptKeyframes(payload, organizationId)
          .then((decrypted) => {
            if (isMountedRef.current) {
              setFrames(decrypted.frames);
              setCurrentFrameIndex(0);
              setMetadata({
                frameCount: decrypted.frames.length,
                durationMs: decrypted.frames.length > 0
                  ? decrypted.frames[decrypted.frames.length - 1].t - decrypted.frames[0].t
                  : 0,
                capturedAt: decrypted.metadata?.capturedAt || parsedMetadata.capturedAt || '',
              });
              setIsDecrypting(false);
            }
          })
          .catch((err) => {
            console.error('Decryption failed:', err);
            if (isMountedRef.current) {
              setError('Failed to decrypt keyframe data. Please try again.');
              setIsDecrypting(false);
            }
          });
        return;
      }

      // Unknown format
      if (isMountedRef.current) {
        setError('Keyframe data format not recognized.');
        setIsDecrypting(false);
      }
    } catch {
      if (isMountedRef.current) {
        setError('Failed to parse keyframe data. Data may be corrupted.');
        setIsDecrypting(false);
      }
    }
  }, [open, data, organizationId, isPreviewMode]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setFrames([]);
      setCurrentFrameIndex(0);
      setIsPlaying(false);
      setError(null);
      setMetadata(null);
      setPlaybackSpeed(1.0);
      setIsLooping(false);
    }
  }, [open]);

  // Get clinical interpretation for current angle
  const getCurrentAngle = useCallback(() => {
    const currentFrame = frames[currentFrameIndex];
    if (!currentFrame?.angles) return angle;
    const angleKeys = Object.keys(currentFrame.angles);
    if (angleKeys.length > 0) {
      const frameAngle = currentFrame.angles[angleKeys[0]];
      return typeof frameAngle === 'number' && !isNaN(frameAngle) ? frameAngle : angle;
    }
    return angle;
  }, [frames, currentFrameIndex, angle]);

  const currentAngle = getCurrentAngle();
  const interpretation = (() => {
    try {
      return getClinicalInterpretation(currentAngle, movementType as MovementType);
    } catch {
      return null;
    }
  })();

  // Get color based on clinical interpretation
  const getInterpretationColor = () => {
    if (!interpretation) return { text: 'text-white', bg: 'bg-gray-500', border: 'border-gray-500' };
    switch (interpretation.color) {
      case 'green': return { text: 'text-green-400', bg: 'bg-green-500', border: 'border-green-500' };
      case 'yellow': return { text: 'text-yellow-400', bg: 'bg-yellow-500', border: 'border-yellow-500' };
      case 'orange': return { text: 'text-orange-400', bg: 'bg-orange-500', border: 'border-orange-500' };
      case 'red': return { text: 'text-red-400', bg: 'bg-red-500', border: 'border-red-500' };
      default: return { text: 'text-white', bg: 'bg-gray-500', border: 'border-gray-500' };
    }
  };

  const colors = getInterpretationColor();

  // Draw skeleton on canvas with error handling
  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !frames || frames.length === 0) return;

    const frame = frames[frameIndex];
    if (!frame || !frame.landmarks) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      // Clear canvas with gradient background
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#0f172a');
      gradient.addColorStop(1, '#1e293b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw subtle grid pattern
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Draw skeleton connections first (so dots appear on top)
      const connections = [
        // Face
        [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8],
        // Torso
        [11, 12], [11, 23], [12, 24], [23, 24],
        // Left arm
        [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
        // Right arm
        [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
        // Left leg
        [23, 25], [25, 27], [27, 29], [27, 31], [29, 31],
        // Right leg
        [24, 26], [26, 28], [28, 30], [28, 32], [30, 32],
      ];

      // Draw connections with gradient effect
      connections.forEach(([start, end]) => {
        const startLm = frame.landmarks[start];
        const endLm = frame.landmarks[end];

        if (startLm && endLm && startLm.c > 0.3 && endLm.c > 0.3) {
          const startX = startLm.x * canvas.width;
          const startY = startLm.y * canvas.height;
          const endX = endLm.x * canvas.width;
          const endY = endLm.y * canvas.height;

          // Connection line
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);

          // Use clinical color for skeleton
          const avgConfidence = (startLm.c + endLm.c) / 2;
          ctx.strokeStyle = avgConfidence > 0.7
            ? interpretation?.color === 'green' ? '#22c55e'
              : interpretation?.color === 'yellow' ? '#eab308'
              : interpretation?.color === 'orange' ? '#f97316'
              : interpretation?.color === 'red' ? '#ef4444'
              : '#3b82f6'
            : 'rgba(251, 191, 36, 0.6)';
          ctx.lineWidth = avgConfidence > 0.7 ? 3 : 2;
          ctx.stroke();
        }
      });

      // Draw landmarks
      frame.landmarks.forEach((lm) => {
        if (lm.c < 0.3) return; // Skip low confidence landmarks

        const x = lm.x * canvas.width;
        const y = lm.y * canvas.height;

        // Outer glow for high confidence
        if (lm.c > 0.7) {
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(59, 130, 246, 0.2)';
          ctx.fill();
        }

        // Main dot
        ctx.beginPath();
        ctx.arc(x, y, lm.c > 0.7 ? 6 : 4, 0, 2 * Math.PI);

        // Color based on confidence
        if (lm.c > 0.7) {
          ctx.fillStyle = '#3b82f6';
        } else if (lm.c > 0.5) {
          ctx.fillStyle = '#fbbf24';
        } else {
          ctx.fillStyle = '#6b7280';
        }
        ctx.fill();

        // White border
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    } catch (err) {
      console.error('Error drawing frame:', err);
      // Draw error state
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ef4444';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Error rendering frame', canvas.width / 2, canvas.height / 2);
    }
  }, [frames, interpretation]);

  // Calculate average frame interval from actual frame timestamps
  const avgFrameInterval = React.useMemo(() => {
    if (frames.length < 2) return 33; // Default to ~30fps

    // Calculate intervals between consecutive frames
    let totalInterval = 0;
    let validIntervals = 0;

    for (let i = 1; i < frames.length; i++) {
      const interval = frames[i].t - frames[i - 1].t;
      // Only count reasonable intervals (1ms to 500ms)
      if (interval > 0 && interval < 500) {
        totalInterval += interval;
        validIntervals++;
      }
    }

    // Return average or default
    return validIntervals > 0 ? totalInterval / validIntervals : 33;
  }, [frames]);

  // Playback loop - uses actual frame timestamps for accurate playback
  useEffect(() => {
    if (!isPlaying || frames.length === 0) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      return;
    }

    let lastFrameTime = Date.now();
    // Use actual frame interval from recording, adjusted by playback speed
    const frameDelay = avgFrameInterval / playbackSpeed;

    const animate = () => {
      if (!isMountedRef.current) return;

      const now = Date.now();
      if (now - lastFrameTime >= frameDelay) {
        setCurrentFrameIndex((prev) => {
          const next = prev + 1;
          if (next >= frames.length) {
            if (isLooping) {
              return 0; // Loop back to start
            } else {
              setIsPlaying(false);
              return frames.length - 1;
            }
          }
          return next;
        });
        lastFrameTime = now;
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, frames.length, playbackSpeed, isLooping, avgFrameInterval]);

  // Draw current frame
  useEffect(() => {
    if (frames.length > 0) {
      drawFrame(currentFrameIndex);
    }
  }, [currentFrameIndex, frames, drawFrame]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!open || frames.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          if (currentFrameIndex >= frames.length - 1 && !isPlaying) {
            setCurrentFrameIndex(0);
          }
          setIsPlaying((prev) => !prev);
          break;
        case 'ArrowLeft':
        case 'j':
          e.preventDefault();
          setIsPlaying(false);
          setCurrentFrameIndex((prev) => Math.max(0, prev - 1));
          break;
        case 'ArrowRight':
        case 'l':
          e.preventDefault();
          setIsPlaying(false);
          setCurrentFrameIndex((prev) => Math.min(frames.length - 1, prev + 1));
          break;
        case 'Home':
          e.preventDefault();
          setCurrentFrameIndex(0);
          break;
        case 'End':
          e.preventDefault();
          setCurrentFrameIndex(frames.length - 1);
          break;
        case 'r':
          e.preventDefault();
          setCurrentFrameIndex(0);
          setIsPlaying(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, frames.length, currentFrameIndex, isPlaying]);

  // Frame step handlers
  const stepBackward = () => {
    setIsPlaying(false);
    setCurrentFrameIndex((prev) => Math.max(0, prev - 1));
  };

  const stepForward = () => {
    setIsPlaying(false);
    setCurrentFrameIndex((prev) => Math.min(frames.length - 1, prev + 1));
  };

  const currentFrame = frames[currentFrameIndex];
  // Fixed: Use (frames.length - 1) for correct progress calculation
  const progressPercent = frames.length > 1 ? (currentFrameIndex / (frames.length - 1)) * 100 : 0;
  const isLoading = loadingAttachments || isDecrypting;

  // Calculate elapsed time - Fixed calculation
  const getElapsedTime = () => {
    if (!metadata?.durationMs || frames.length <= 1) return '0.0s';
    const elapsed = (currentFrameIndex / (frames.length - 1)) * (metadata.durationMs / 1000);
    return `${elapsed.toFixed(1)}s`;
  };

  const getTotalTime = () => {
    if (!metadata?.durationMs) return `${frames.length} frames`;
    return `${(metadata.durationMs / 1000).toFixed(1)}s`;
  };

  // Get confidence safely
  const getConfidence = () => {
    if (!currentFrame?.quality?.avgConfidence) return 0;
    const conf = currentFrame.quality.avgConfidence;
    return typeof conf === 'number' && !isNaN(conf) ? conf : 0;
  };

  const confidence = getConfidence();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isPreviewMode ? 'Preview' : 'ROM Replay'} - {movementConfig?.name || movementType.replace(/-/g, ' ')}
            {side && (
              <span className={cn(
                'px-2 py-0.5 text-xs font-bold rounded uppercase',
                side === 'left' ? 'bg-blue-600 text-white' : 'bg-purple-600 text-white'
              )}>
                {side}
              </span>
            )}
          </DialogTitle>
          <DialogDescription>
            {patientName} • {isPreviewMode ? 'Captured' : 'Recorded'}: {angle.toFixed(1)}°
            {metadata?.capturedAt && !isPreviewMode && (
              <> • {new Date(metadata.capturedAt).toLocaleDateString()}</>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Error Alert */}
          {(error || fetchError) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {error || fetchError?.message || 'Failed to load keyframe data.'}
              </AlertDescription>
            </Alert>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-16 bg-gray-900 rounded-lg">
              <div className="text-center space-y-3">
                <div className="relative">
                  <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                  <div className="absolute inset-0 h-12 w-12 rounded-full border-2 border-primary/20 mx-auto" />
                </div>
                <p className="text-gray-400 font-medium">
                  {loadingAttachments ? 'Loading keyframes...' : 'Decrypting data...'}
                </p>
              </div>
            </div>
          )}

          {/* No Data State */}
          {!isLoading && !error && !fetchError && frames.length === 0 && (
            <div className="text-center py-16 bg-gray-900 rounded-lg">
              <AlertCircle className="h-12 w-12 mx-auto mb-3 text-gray-600" />
              <p className="text-gray-400 font-medium">No keyframe data available</p>
              <p className="text-sm mt-2 text-gray-500">
                Keyframes may not have been captured during the assessment.
              </p>
            </div>
          )}

          {/* Playback View */}
          {!isLoading && !error && !fetchError && frames.length > 0 && (
            <>
              {/* Canvas Display */}
              <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video shadow-xl">
                <canvas
                  ref={canvasRef}
                  width={960}
                  height={540}
                  className="w-full h-full"
                />

                {/* Frame Counter Overlay */}
                <div className="absolute top-3 left-3 bg-black/90 text-white px-3 py-1.5 rounded-lg text-sm font-mono shadow-lg">
                  Frame {currentFrameIndex + 1} / {frames.length}
                </div>

                {/* Angle Display Overlay - Clinical styling with solid background */}
                <div className={cn(
                  'absolute top-3 right-3 bg-slate-900 px-4 py-2 rounded-lg border-l-4 shadow-lg',
                  colors.border
                )}>
                  <div className={cn('text-3xl font-bold tabular-nums', colors.text)}>
                    {currentAngle.toFixed(1)}°
                  </div>
                  {interpretation && (
                    <div className={cn('text-xs font-medium mt-0.5', colors.text)}>
                      {interpretation.category}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-xs text-gray-300">Conf:</span>
                    <div className="flex gap-0.5">
                      {[0.4, 0.6, 0.8].map((threshold, i) => (
                        <div
                          key={i}
                          className={cn(
                            'w-1.5 h-1.5 rounded-full',
                            confidence >= threshold
                              ? confidence >= 0.8 ? 'bg-green-400'
                                : confidence >= 0.6 ? 'bg-yellow-400'
                                : 'bg-red-400'
                              : 'bg-gray-600'
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-gray-300">
                      {Math.round(confidence * 100)}%
                    </span>
                  </div>
                </div>

                {/* Playback indicator */}
                {isPlaying && (
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/90 px-3 py-1.5 rounded-lg shadow-lg">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs text-white font-medium">
                      Playing {playbackSpeed}x
                    </span>
                  </div>
                )}
              </div>

              {/* Custom Scrubber - Fixed z-index issue */}
              <div className="space-y-2">
                <div className="relative h-2 group">
                  {/* Track background */}
                  <div className="absolute inset-0 bg-gray-700 rounded-full overflow-hidden">
                    {/* Progress fill */}
                    <div
                      className={cn('h-full rounded-full transition-all duration-75', colors.bg)}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  {/* Thumb indicator */}
                  <div
                    className={cn(
                      'absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full shadow-lg transition-transform',
                      'group-hover:scale-110',
                      colors.bg
                    )}
                    style={{ left: `calc(${progressPercent}% - 8px)` }}
                  />
                  {/* Invisible range input for interaction */}
                  <input
                    type="range"
                    min="0"
                    max={Math.max(0, frames.length - 1)}
                    value={currentFrameIndex}
                    onChange={(e) => {
                      setCurrentFrameIndex(parseInt(e.target.value));
                      setIsPlaying(false);
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Playback progress"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span className="tabular-nums">{getElapsedTime()}</span>
                  <span className="tabular-nums">{getTotalTime()}</span>
                </div>
              </div>

              {/* Playback Controls */}
              <div className="flex items-center justify-between bg-slate-800 border border-slate-700 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  {/* Frame Step Back */}
                  <Button
                    onClick={stepBackward}
                    variant="ghost"
                    size="sm"
                    disabled={currentFrameIndex === 0}
                    className="h-9 w-9 p-0 hover:bg-gray-700"
                    title="Previous frame (←)"
                  >
                    <SkipBack className="h-4 w-4" />
                  </Button>

                  {/* Play/Pause Button */}
                  <Button
                    onClick={() => {
                      if (currentFrameIndex >= frames.length - 1 && !isLooping) {
                        setCurrentFrameIndex(0);
                      }
                      setIsPlaying(!isPlaying);
                    }}
                    variant="default"
                    size="sm"
                    className="h-9 w-28 font-medium"
                    title="Play/Pause (Space)"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="mr-2 h-4 w-4" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="mr-2 h-4 w-4" />
                        Play
                      </>
                    )}
                  </Button>

                  {/* Frame Step Forward */}
                  <Button
                    onClick={stepForward}
                    variant="ghost"
                    size="sm"
                    disabled={currentFrameIndex >= frames.length - 1}
                    className="h-9 w-9 p-0 hover:bg-gray-700"
                    title="Next frame (→)"
                  >
                    <SkipForward className="h-4 w-4" />
                  </Button>

                  {/* Reset Button */}
                  <Button
                    onClick={() => {
                      setCurrentFrameIndex(0);
                      setIsPlaying(false);
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0 hover:bg-gray-700"
                    title="Reset (R)"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>

                  {/* Loop Toggle */}
                  <Button
                    onClick={() => setIsLooping(!isLooping)}
                    variant={isLooping ? 'secondary' : 'ghost'}
                    size="sm"
                    className={cn('h-9 w-9 p-0', isLooping && 'bg-primary/20 text-primary')}
                    title="Loop playback"
                  >
                    <Repeat className="h-4 w-4" />
                  </Button>
                </div>

                {/* Speed Controls */}
                <div className="flex items-center gap-1 border-l border-gray-700 pl-4 ml-2">
                  <span className="text-xs text-gray-400 mr-2">Speed:</span>
                  {[0.5, 1, 2].map((speed) => (
                    <Button
                      key={speed}
                      onClick={() => setPlaybackSpeed(speed)}
                      variant={playbackSpeed === speed ? 'default' : 'ghost'}
                      size="sm"
                      className={cn(
                        'h-8 px-3 text-xs font-medium',
                        playbackSpeed === speed
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-gray-700 text-gray-300'
                      )}
                    >
                      {speed}x
                    </Button>
                  ))}
                </div>
              </div>

              {/* Movement Info - Clinical style cards with better contrast */}
              <div className="grid grid-cols-4 gap-3">
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-3">
                  <p className="text-xs text-slate-400 mb-1">Movement</p>
                  <p className="font-medium text-slate-100 text-sm">
                    {movementConfig?.name || movementType.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                  </p>
                  {side && (
                    <span className={cn(
                      'inline-block mt-1 px-1.5 py-0.5 text-xs font-medium rounded',
                      side === 'left' ? 'bg-blue-600/30 text-blue-300' : 'bg-purple-600/30 text-purple-300'
                    )}>
                      {side.charAt(0).toUpperCase() + side.slice(1)} Side
                    </span>
                  )}
                </div>
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-3">
                  <p className="text-xs text-slate-400 mb-1">Recorded Angle</p>
                  <p className={cn('text-xl font-bold tabular-nums', colors.text)}>
                    {angle.toFixed(1)}°
                  </p>
                </div>
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-3">
                  <p className="text-xs text-slate-400 mb-1">Interpretation</p>
                  <div className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                    interpretation?.color === 'green' && 'bg-green-500/20 text-green-300',
                    interpretation?.color === 'yellow' && 'bg-yellow-500/20 text-yellow-300',
                    interpretation?.color === 'orange' && 'bg-orange-500/20 text-orange-300',
                    interpretation?.color === 'red' && 'bg-red-500/20 text-red-300',
                    !interpretation && 'bg-slate-600/50 text-slate-300'
                  )}>
                    {interpretation?.category || 'N/A'}
                  </div>
                </div>
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-3">
                  <p className="text-xs text-slate-400 mb-1">Frames</p>
                  <p className="font-medium text-slate-100">{frames.length}</p>
                </div>
              </div>

              {/* Keyboard shortcuts hint */}
              <div className="text-center text-xs text-gray-500">
                <span className="inline-flex items-center gap-3">
                  <span><kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-gray-300">Space</kbd> Play/Pause</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-gray-300">←</kbd><kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-gray-300 ml-0.5">→</kbd> Frame step</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-gray-300">R</kbd> Reset</span>
                </span>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ROMReplayModal;
