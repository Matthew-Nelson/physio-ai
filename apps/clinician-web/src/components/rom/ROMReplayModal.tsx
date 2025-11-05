'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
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
import { Play, Pause, RotateCcw, AlertCircle } from 'lucide-react';
import { decryptKeyframes, EncryptedKeyframePayload } from '../../lib/encryption/keyframe-encryption';
import { PoseFrame } from '../../lib/mediapipe/use-pose-detector';

interface ROMReplayModalProps {
  open: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;  // Alternative to onClose for Dialog compatibility
  keyframeData: {
    encryptedPayload: EncryptedKeyframePayload;
    movementType: string;
    peakAngle: number;
    frameCount: number;
    durationMs: number;
    qualityScore: string;
    avgConfidence: number;
  } | null;
  organizationId?: string;
  patientName?: string;
}

export function ROMReplayModal({
  open,
  onClose,
  onOpenChange,
  keyframeData,
  organizationId = '',
  patientName = 'Patient',
}: ROMReplayModalProps) {
  // Support both onClose and onOpenChange patterns
  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
    } else if (onOpenChange) {
      onOpenChange(false);
    } else {
      console.warn('ROMReplayModal: No close handler provided. Modal cannot be closed.');
    }
  }, [onClose, onOpenChange]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [frames, setFrames] = useState<PoseFrame[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0); // 1x speed

  /**
   * Decrypt keyframes when modal opens
   */
  useEffect(() => {
    if (open && keyframeData) {
      setIsLoading(true);
      setError(null);

      // Validate organizationId is provided
      if (!organizationId) {
        setError('Organization ID is required to decrypt ROM data. Please ensure patient data is loaded.');
        setIsLoading(false);
        return;
      }

      decryptKeyframes(keyframeData.encryptedPayload, organizationId)
        .then((decrypted) => {
          console.log('🔓 Decrypted keyframes:', {
            frameCount: decrypted.frames.length,
            metadata: decrypted.metadata,
          });
          setFrames(decrypted.frames);
          setCurrentFrameIndex(0);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Failed to decrypt keyframes:', err);
          setError('Failed to load ROM data. Data may be corrupted or the organization ID may be incorrect.');
          setIsLoading(false);
        });
    }
  }, [open, keyframeData, organizationId]);

  /**
   * Draw skeleton on canvas
   */
  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !frames || frames.length === 0) return;

    const frame = frames[frameIndex];
    if (!frame) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw landmarks
    frame.landmarks.forEach((lm) => {
      const x = lm.x * canvas.width;
      const y = lm.y * canvas.height;

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = lm.c > 0.7 ? '#3b82f6' : '#fbbf24'; // Blue if confident, yellow if not
      ctx.fill();
    });

    // Draw connections (skeleton)
    const connections = [
      [11, 12], // Shoulders
      [11, 13], [13, 15], // Left arm
      [12, 14], [14, 16], // Right arm
      [11, 23], [12, 24], [23, 24], // Torso
      [23, 25], [25, 27], // Left leg
      [24, 26], [26, 28], // Right leg
    ];

    ctx.strokeStyle = '#3b82f6';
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
  }, [frames]);

  /**
   * Playback loop
   */
  useEffect(() => {
    if (!isPlaying || frames.length === 0) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      return;
    }

    let lastFrameTime = Date.now();
    const frameDelay = 33 / playbackSpeed; // ~30fps adjusted for speed

    const animate = () => {
      const now = Date.now();
      if (now - lastFrameTime >= frameDelay) {
        setCurrentFrameIndex((prev) => {
          const next = prev + 1;
          if (next >= frames.length) {
            setIsPlaying(false);
            return frames.length - 1; // Stay on last frame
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
  }, [isPlaying, frames.length, playbackSpeed]);

  /**
   * Draw current frame whenever it changes
   */
  useEffect(() => {
    if (frames.length > 0) {
      drawFrame(currentFrameIndex);
    }
  }, [currentFrameIndex, frames, drawFrame]);

  const currentFrame = frames[currentFrameIndex];
  const progressPercent = frames.length > 0 ? (currentFrameIndex / frames.length) * 100 : 0;

  // Don't render if keyframeData is null
  if (!keyframeData) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            🎬 ROM Playback - {keyframeData.movementType ? keyframeData.movementType.replace('-', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) : 'Movement'}
          </DialogTitle>
          <DialogDescription>
            {patientName} • Peak: {keyframeData.peakAngle?.toFixed(1) || 'N/A'}° • Quality: {keyframeData.qualityScore || 'N/A'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-3">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
                <p className="text-muted-foreground">Decrypting ROM data...</p>
              </div>
            </div>
          )}

          {/* Playback View */}
          {!isLoading && !error && frames.length > 0 && (
            <>
              {/* Canvas Display */}
              <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                <canvas
                  ref={canvasRef}
                  width={1280}
                  height={720}
                  className="w-full h-full object-contain"
                />

                {/* Frame Counter Overlay */}
                <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg text-sm font-mono">
                  Frame {currentFrameIndex + 1} / {frames.length}
                </div>

                {/* Angle Display Overlay */}
                {currentFrame && (
                  <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-2 rounded-lg text-sm space-y-1">
                    <div className="font-mono">
                      <span className="text-muted-foreground">Angle:</span>{' '}
                      <span className="font-bold text-lg">
                        {currentFrame.angles[Object.keys(currentFrame.angles)[0]]?.toFixed(1) || 'N/A'}°
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Confidence: {(currentFrame.quality.avgConfidence * 100).toFixed(0)}%
                    </div>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{((currentFrameIndex / frames.length) * (keyframeData.durationMs / 1000)).toFixed(1)}s</span>
                  <span>{(keyframeData.durationMs / 1000).toFixed(1)}s</span>
                </div>
                <div className="relative">
                  <input
                    type="range"
                    min="0"
                    max={frames.length - 1}
                    value={currentFrameIndex}
                    onChange={(e) => {
                      setCurrentFrameIndex(parseInt(e.target.value));
                      setIsPlaying(false);
                    }}
                    className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
                  />
                  <div
                    className="absolute top-0 left-0 h-2 bg-primary rounded-lg pointer-events-none"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Playback Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => {
                      if (currentFrameIndex >= frames.length - 1) {
                        setCurrentFrameIndex(0);
                      }
                      setIsPlaying(!isPlaying);
                    }}
                    variant="default"
                    size="sm"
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

                  <Button
                    onClick={() => {
                      setCurrentFrameIndex(0);
                      setIsPlaying(false);
                    }}
                    variant="outline"
                    size="sm"
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Reset
                  </Button>

                  <div className="flex items-center gap-2 ml-4">
                    <span className="text-xs text-muted-foreground">Speed:</span>
                    {[0.5, 1.0, 2.0].map((speed) => (
                      <Button
                        key={speed}
                        onClick={() => setPlaybackSpeed(speed)}
                        variant={playbackSpeed === speed ? 'default' : 'outline'}
                        size="sm"
                        className="h-7 px-2"
                      >
                        {speed}x
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-muted-foreground">
                  {keyframeData.frameCount} frames • {(keyframeData.durationMs / 1000).toFixed(1)}s
                </div>
              </div>

              {/* Metrics Display */}
              <div className="grid grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-xs text-muted-foreground">Peak Angle</p>
                  <p className="text-lg font-bold">{keyframeData.peakAngle?.toFixed(1)}°</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Quality</p>
                  <Badge variant={
                    keyframeData.qualityScore === 'EXCELLENT' ? 'default' :
                    keyframeData.qualityScore === 'GOOD' ? 'secondary' : 'outline'
                  }>
                    {keyframeData.qualityScore}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Avg Confidence</p>
                  <p className="text-lg font-bold">{(keyframeData.avgConfidence * 100).toFixed(0)}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Movement</p>
                  <p className="text-sm font-medium capitalize">{keyframeData.movementType ? keyframeData.movementType.replace('-', ' ') : 'N/A'}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

