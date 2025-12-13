'use client';

import React, { useEffect, useCallback } from 'react';
import { Button, cn } from '@physio-ai/ui';
import { Camera, RotateCcw, SkipForward, Check, Loader2 } from 'lucide-react';
import { PoseFrame } from '../../lib/mediapipe/use-pose-landmarker';

export interface CaptureControlsProps {
  /** Current angle (used to determine if capture is allowed) */
  currentAngle: number | null;
  /** Pose detection confidence (0-1) */
  confidence: number;
  /** Whether angle is stable (not changing rapidly) */
  isStable: boolean;
  /** Whether a capture is already in progress */
  isCapturing: boolean;
  /** Whether the last capture was successful (shows check animation) */
  captureSuccess: boolean;
  /** Callback when capture button is clicked */
  onCapture: (angle: number, frames: PoseFrame[]) => void;
  /** Callback when redo button is clicked */
  onRedo: () => void;
  /** Callback when skip button is clicked */
  onSkip: () => void;
  /** Current captured frames (passed to onCapture) */
  capturedFrames: PoseFrame[];
  /** Whether this is the last movement in the queue */
  isLastMovement?: boolean;
  /** Optional className for container */
  className?: string;
}

/**
 * Manual capture controls for ROM assessment
 *
 * Provides:
 * - [Capture] button: Save current angle (disabled until confidence > 0.7 and stable)
 * - [Redo] button: Discard and retry current movement
 * - [Skip] button: Skip to next movement without saving
 * - Keyboard shortcuts: Space = Capture, R = Redo, S = Skip
 */
export function CaptureControls({
  currentAngle,
  confidence,
  isStable,
  isCapturing,
  captureSuccess,
  onCapture,
  onRedo,
  onSkip,
  capturedFrames,
  isLastMovement = false,
  className,
}: CaptureControlsProps) {
  // Determine if capture is allowed
  const canCapture = currentAngle !== null && confidence >= 0.7 && isStable && !isCapturing;

  // Get capture button state
  const getCaptureButtonState = () => {
    if (captureSuccess) {
      return { text: 'Captured!', icon: Check, disabled: true };
    }
    if (isCapturing) {
      return { text: 'Capturing...', icon: Loader2, disabled: true };
    }
    if (currentAngle === null) {
      return { text: 'No Detection', icon: Camera, disabled: true };
    }
    if (confidence < 0.7) {
      return { text: 'Low Confidence', icon: Camera, disabled: true };
    }
    if (!isStable) {
      return { text: 'Hold Steady...', icon: Camera, disabled: true };
    }
    return { text: 'Capture', icon: Camera, disabled: false };
  };

  const captureState = getCaptureButtonState();

  // Handle capture
  const handleCapture = useCallback(() => {
    if (canCapture && currentAngle !== null) {
      onCapture(currentAngle, capturedFrames);
    }
  }, [canCapture, currentAngle, capturedFrames, onCapture]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          if (canCapture) {
            handleCapture();
          }
          break;
        case 'KeyR':
          e.preventDefault();
          onRedo();
          break;
        case 'KeyS':
          e.preventDefault();
          onSkip();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canCapture, handleCapture, onRedo, onSkip]);

  return (
    <div className={cn('space-y-4', className)}>
      {/* Main Capture Button */}
      <Button
        size="lg"
        className={cn(
          'w-full h-16 text-lg font-semibold transition-all',
          captureSuccess && 'bg-green-500 hover:bg-green-600',
          !captureState.disabled && !captureSuccess && 'bg-primary hover:bg-primary/90 animate-pulse'
        )}
        disabled={captureState.disabled}
        onClick={handleCapture}
      >
        {captureState.icon === Loader2 ? (
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        ) : (
          <captureState.icon className="mr-2 h-5 w-5" />
        )}
        {captureState.text}
      </Button>

      {/* Secondary Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          size="lg"
          className="h-12"
          onClick={onRedo}
          disabled={isCapturing}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Redo
        </Button>

        <Button
          variant="ghost"
          size="lg"
          className="h-12"
          onClick={onSkip}
          disabled={isCapturing}
        >
          <SkipForward className="mr-2 h-4 w-4" />
          {isLastMovement ? 'Finish' : 'Skip'}
        </Button>
      </div>

      {/* Keyboard Shortcuts Help */}
      <div className="text-xs text-muted-foreground text-center space-y-1">
        <p>Keyboard shortcuts:</p>
        <p>
          <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">Space</kbd> Capture
          {' • '}
          <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">R</kbd> Redo
          {' • '}
          <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">S</kbd> Skip
        </p>
      </div>

      {/* Stability Indicator */}
      {currentAngle !== null && confidence >= 0.7 && !isStable && (
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
            <span className="text-sm text-yellow-700">
              Movement detected - hold position to capture
            </span>
          </div>
        </div>
      )}

      {/* Ready to Capture Indicator */}
      {canCapture && !captureSuccess && (
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
            <div className="w-2 h-2 bg-green-500 rounded-full" />
            <span className="text-sm text-green-700 font-medium">
              Ready to capture! Press Space or click Capture
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default CaptureControls;
