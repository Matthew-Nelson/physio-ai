'use client';

import React from 'react';
import { cn } from '@physio-ai/ui';
import { getClinicalInterpretation, MovementType } from '../../lib/rom/movement-config';

export interface AngleDisplayProps {
  /** Current angle in degrees (null if not detected) */
  currentAngle: number | null;
  /** Minimum target angle for "good" ROM */
  targetMin: number;
  /** Maximum target angle for "normal" ROM */
  targetMax: number;
  /** Pose detection confidence (0-1) */
  confidence: number;
  /** Movement type for clinical interpretation */
  movementType: MovementType;
  /** Optional className for container */
  className?: string;
  /** Size variant */
  size?: 'default' | 'large';
}

/**
 * Real-time angle display with target range visualization
 *
 * Shows:
 * - Large angle readout with dynamic color based on clinical range
 * - Target range indicator
 * - Visual progress bar showing current angle relative to target
 * - Confidence indicator
 * - Status text (In Range / Below Target / Hold Steady)
 */
export function AngleDisplay({
  currentAngle,
  targetMin,
  targetMax,
  confidence,
  movementType,
  className,
  size = 'default',
}: AngleDisplayProps) {
  // Get clinical interpretation for color coding
  const interpretation = currentAngle !== null
    ? getClinicalInterpretation(currentAngle, movementType)
    : null;

  // Calculate progress percentage (0-100)
  const progressPercent = currentAngle !== null
    ? Math.min(100, Math.max(0, (currentAngle / targetMax) * 100))
    : 0;

  // Determine status text and color
  const getStatus = () => {
    if (currentAngle === null) {
      return { text: 'No Detection', color: 'text-gray-400' };
    }
    if (confidence < 0.5) {
      return { text: 'Low Confidence', color: 'text-yellow-500' };
    }
    if (currentAngle >= targetMin && currentAngle <= targetMax) {
      return { text: 'In Range - Hold Steady', color: 'text-green-500' };
    }
    if (currentAngle < targetMin) {
      return { text: 'Below Target', color: 'text-orange-500' };
    }
    return { text: 'Above Target', color: 'text-blue-500' };
  };

  const status = getStatus();

  // Color mapping for clinical interpretation
  const interpretationColors: Record<string, string> = {
    normal: 'text-green-500',
    functional: 'text-yellow-500',
    limited: 'text-orange-500',
    severe: 'text-red-500',
  };

  const interpretationBgColors: Record<string, string> = {
    normal: 'bg-green-500',
    functional: 'bg-yellow-500',
    limited: 'bg-orange-500',
    severe: 'bg-red-500',
  };

  // Get confidence level
  const getConfidenceLevel = () => {
    if (confidence >= 0.8) return { level: 'High', color: 'text-green-500' };
    if (confidence >= 0.6) return { level: 'Medium', color: 'text-yellow-500' };
    return { level: 'Low', color: 'text-red-500' };
  };

  const confidenceLevel = getConfidenceLevel();

  const isLarge = size === 'large';

  return (
    <div className={cn('space-y-4', className)}>
      {/* Main Angle Readout */}
      <div className="text-center">
        <div
          className={cn(
            'font-bold tabular-nums',
            isLarge ? 'text-7xl' : 'text-5xl',
            currentAngle !== null && interpretation
              ? interpretationColors[interpretation.category.toLowerCase().split(' ')[0]] || 'text-gray-900'
              : 'text-gray-400'
          )}
        >
          {currentAngle !== null ? `${Math.round(currentAngle)}°` : '--°'}
        </div>

        {/* Clinical Interpretation Badge */}
        {interpretation && (
          <div className={cn(
            'mt-2 inline-block px-3 py-1 rounded-full text-sm font-medium',
            interpretation.color === 'green' && 'bg-green-100 text-green-800',
            interpretation.color === 'yellow' && 'bg-yellow-100 text-yellow-800',
            interpretation.color === 'orange' && 'bg-orange-100 text-orange-800',
            interpretation.color === 'red' && 'bg-red-100 text-red-800',
          )}>
            {interpretation.category}
          </div>
        )}
      </div>

      {/* Target Range */}
      <div className="text-center">
        <span className="text-sm text-muted-foreground">Target Range: </span>
        <span className={cn('text-sm font-medium', isLarge && 'text-base')}>
          {targetMin}° - {targetMax}°
        </span>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="h-3 bg-gray-200 rounded-full overflow-hidden relative">
          {/* Target zone indicator */}
          <div
            className="absolute h-full bg-green-200 opacity-50"
            style={{
              left: `${(targetMin / targetMax) * 100}%`,
              width: `${((targetMax - targetMin) / targetMax) * 100}%`,
            }}
          />

          {/* Current progress */}
          <div
            className={cn(
              'h-full rounded-full transition-all duration-150',
              interpretation
                ? interpretationBgColors[interpretation.category.toLowerCase().split(' ')[0]] || 'bg-gray-400'
                : 'bg-gray-400'
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Progress labels */}
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>0°</span>
          <span>{targetMin}°</span>
          <span>{targetMax}°</span>
        </div>
      </div>

      {/* Status Text */}
      <div className={cn('text-center font-medium', status.color, isLarge ? 'text-lg' : 'text-base')}>
        {status.text}
      </div>

      {/* Confidence Indicator */}
      <div className="flex items-center justify-center gap-2">
        <span className="text-xs text-muted-foreground">Confidence:</span>
        <span className={cn('text-xs font-medium', confidenceLevel.color)}>
          {confidenceLevel.level} ({Math.round(confidence * 100)}%)
        </span>
        <div className="flex gap-0.5">
          {[0.4, 0.6, 0.8].map((threshold, i) => (
            <div
              key={i}
              className={cn(
                'w-2 h-2 rounded-full',
                confidence >= threshold ? confidenceLevel.color.replace('text-', 'bg-') : 'bg-gray-300'
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default AngleDisplay;
