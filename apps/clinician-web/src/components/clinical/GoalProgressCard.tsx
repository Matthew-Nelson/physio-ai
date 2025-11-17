"use client";

/**
 * GoalProgressCard Component
 *
 * Displays treatment goal progress with visual progress bar and trend indicators.
 * Auto-calculates progress percentage from baseline → current → target values.
 *
 * Features:
 * - Progress bar with color-coded states (on-track, behind, ahead)
 * - Baseline → Current → Target value display
 * - Trend indicator (improving, declining, stable)
 * - Due date awareness (shows urgency)
 * - Compact mode for sidebar display
 * - Click handler for viewing goal details
 *
 * Design philosophy:
 * - Progress bar uses clinical color scale:
 *   - Green: on track or ahead (>= 75% progress)
 *   - Amber: behind but making progress (50-74%)
 *   - Red: significantly behind (< 50%)
 * - Shows most recent measurement date
 * - Trend arrows provide at-a-glance status
 */

import React from 'react';
import { TrendingUp, TrendingDown, Minus, Target, Calendar, ChevronRight } from 'lucide-react';
import { cn } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';

interface GoalProgressCardProps {
  /**
   * Goal description (concise, patient-friendly)
   */
  goal: string;
  /**
   * Baseline measurement (start of care)
   */
  baseline: number;
  /**
   * Current measurement (most recent)
   */
  current: number;
  /**
   * Target measurement (goal)
   */
  target: number;
  /**
   * Unit of measurement (degrees, reps, minutes, etc.)
   */
  unit: string;
  /**
   * Date of most recent measurement
   */
  lastMeasuredDate?: string;
  /**
   * Goal target date
   */
  targetDate?: string;
  /**
   * Compact mode (sidebar display)
   */
  compact?: boolean;
  /**
   * Click handler for goal details
   */
  onClick?: () => void;
  /**
   * Additional className
   */
  className?: string;
}

/**
 * Calculate progress percentage
 * Formula: ((current - baseline) / (target - baseline)) * 100
 */
function calculateProgress(baseline: number, current: number, target: number): number {
  if (target === baseline) return 100; // Edge case: already at target
  const progress = ((current - baseline) / (target - baseline)) * 100;
  return Math.max(0, Math.min(100, progress)); // Clamp between 0-100
}

/**
 * Determine trend based on baseline and current
 */
function getTrend(baseline: number, current: number, target: number): 'improving' | 'declining' | 'stable' {
  const isGoalIncrease = target > baseline;
  const change = current - baseline;

  if (Math.abs(change) < 0.01) return 'stable'; // Threshold for "no change"

  if (isGoalIncrease) {
    return change > 0 ? 'improving' : 'declining';
  } else {
    return change < 0 ? 'improving' : 'declining';
  }
}

/**
 * Get progress bar color based on percentage
 */
function getProgressColor(progress: number): string {
  if (progress >= 75) return 'bg-clinical-normal';
  if (progress >= 50) return 'bg-clinical-caution';
  return 'bg-clinical-warning';
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function GoalProgressCard({
  goal,
  baseline,
  current,
  target,
  unit,
  lastMeasuredDate,
  targetDate,
  compact = false,
  onClick,
  className = '',
}: GoalProgressCardProps) {
  const progress = calculateProgress(baseline, current, target);
  const trend = getTrend(baseline, current, target);
  const progressColor = getProgressColor(progress);
  const isClickable = Boolean(onClick);

  const TrendIcon = trend === 'improving' ? TrendingUp : trend === 'declining' ? TrendingDown : Minus;
  const trendColor =
    trend === 'improving'
      ? 'text-clinical-normal'
      : trend === 'declining'
      ? 'text-clinical-warning'
      : 'text-muted-foreground';

  const containerClasses = cn(
    'border rounded-clinical-lg bg-card',
    compact ? 'p-clinical-sm' : 'p-clinical-md',
    isClickable && 'cursor-pointer hover:bg-muted/30 transition-colors',
    className
  );

  if (compact) {
    return (
      <div
        className={containerClasses}
        onClick={onClick}
        role={isClickable ? 'button' : undefined}
        tabIndex={isClickable ? 0 : undefined}
        onKeyDown={
          isClickable
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick?.();
                }
              }
            : undefined
        }
      >
        <div className="flex items-start justify-between gap-2 mb-clinical-xs">
          <p className="text-clinical-sm font-medium leading-tight flex-1">{goal}</p>
          <TrendIcon className={cn('h-4 w-4 flex-shrink-0', trendColor)} />
        </div>

        {/* Progress Bar */}
        <div className="relative h-2 bg-muted rounded-full overflow-hidden mb-clinical-xs">
          <div
            className={cn('absolute inset-y-0 left-0 rounded-full transition-all', progressColor)}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Values */}
        <div className="flex items-center justify-between text-clinical-xs text-muted-foreground">
          <span>
            {current} / {target} {unit}
          </span>
          <span className="font-semibold">{Math.round(progress)}%</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={containerClasses}
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-clinical-sm mb-clinical-md">
        <div className="flex items-start gap-2 flex-1">
          <Target className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-clinical-base font-semibold leading-snug">{goal}</p>
            {lastMeasuredDate && (
              <p className="text-clinical-xs text-muted-foreground mt-1">
                Last measured: {formatDate(lastMeasuredDate)}
              </p>
            )}
          </div>
        </div>
        {isClickable && <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />}
      </div>

      {/* Progress Bar */}
      <div className="relative h-3 bg-muted rounded-full overflow-hidden mb-clinical-md">
        <div
          className={cn('absolute inset-y-0 left-0 rounded-full transition-all', progressColor)}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-3 gap-clinical-sm text-center mb-clinical-sm">
        <div>
          <p className="text-clinical-xs text-muted-foreground">Baseline</p>
          <p className="text-clinical-base font-semibold">
            {baseline}
            <span className="text-clinical-xs text-muted-foreground ml-1">{unit}</span>
          </p>
        </div>
        <div>
          <p className="text-clinical-xs text-muted-foreground">Current</p>
          <p className="text-clinical-base font-bold">
            {current}
            <span className="text-clinical-xs text-muted-foreground ml-1">{unit}</span>
          </p>
        </div>
        <div>
          <p className="text-clinical-xs text-muted-foreground">Target</p>
          <p className="text-clinical-base font-semibold">
            {target}
            <span className="text-clinical-xs text-muted-foreground ml-1">{unit}</span>
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-clinical-sm">
        <Badge
          variant={trend === 'improving' ? 'default' : trend === 'declining' ? 'destructive' : 'secondary'}
          className="text-clinical-xs"
        >
          <TrendIcon className="h-3 w-3 mr-1" />
          {trend === 'improving' ? 'Improving' : trend === 'declining' ? 'Declining' : 'Stable'}
        </Badge>

        <div className="flex items-center gap-1 text-clinical-xs text-muted-foreground">
          <span className="font-semibold">{Math.round(progress)}%</span>
          <span>complete</span>
        </div>

        {targetDate && (
          <div className="flex items-center gap-1 text-clinical-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{formatDate(targetDate)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Usage Examples:
 *
 * // Full display (goal detail page, care plan view)
 * <GoalProgressCard
 *   goal="Improve right knee ROM to 130°"
 *   baseline={95}
 *   current={120}
 *   target={130}
 *   unit="°"
 *   lastMeasuredDate="2025-11-10"
 *   targetDate="2025-12-15"
 *   onClick={() => openGoalDetails('goal-id')}
 * />
 *
 * // Compact display (encounter sidebar)
 * <GoalProgressCard
 *   goal="Return to full squat depth"
 *   baseline={45}
 *   current={80}
 *   target={90}
 *   unit="°"
 *   compact
 *   onClick={() => openGoalDetails('goal-id')}
 * />
 *
 * // Auto-calculated from ROM measurement
 * const goal = {
 *   description: "Improve shoulder flexion",
 *   baseline: 90,
 *   target: 150,
 *   unit: "°"
 * };
 * const latestROM = 120; // From ROM capture
 * <GoalProgressCard
 *   goal={goal.description}
 *   baseline={goal.baseline}
 *   current={latestROM}
 *   target={goal.target}
 *   unit={goal.unit}
 *   lastMeasuredDate={new Date().toISOString()}
 * />
 */
