'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { cn } from '@physio-ai/ui';

export interface CountdownTimerProps {
  /** Number of seconds to count down from (default: 3) */
  seconds?: number;
  /** Callback when countdown completes */
  onComplete: () => void;
  /** Callback on each tick (optional) */
  onTick?: (remaining: number) => void;
  /** Whether to auto-start the countdown */
  autoStart?: boolean;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg' | 'fullscreen';
  /** Custom messages for each second (e.g., {3: "Get ready", 2: "Almost there", 1: "Go!"}) */
  messages?: Record<number, string>;
  /** Show "GO!" message after countdown */
  showGo?: boolean;
  /** Duration to show "GO!" message in ms (default: 500) */
  goDuration?: number;
  /** Optional className */
  className?: string;
}

/**
 * CountdownTimer Component
 *
 * Visual countdown timer with:
 * - Large animated numbers
 * - Optional custom messages per second
 * - "GO!" message at completion
 * - Smooth animations
 */
export function CountdownTimer({
  seconds = 3,
  onComplete,
  onTick,
  autoStart = true,
  size = 'lg',
  messages = {},
  showGo = true,
  goDuration = 500,
  className,
}: CountdownTimerProps) {
  const [count, setCount] = useState(seconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const [showGoMessage, setShowGoMessage] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  // Start countdown
  const start = useCallback(() => {
    setCount(seconds);
    setIsRunning(true);
    setShowGoMessage(false);
  }, [seconds]);

  // Stop countdown
  const stop = useCallback(() => {
    setIsRunning(false);
  }, []);

  // Reset countdown
  const reset = useCallback(() => {
    setCount(seconds);
    setIsRunning(false);
    setShowGoMessage(false);
  }, [seconds]);

  // Countdown logic
  useEffect(() => {
    if (!isRunning || count <= 0) return;

    const timer = setTimeout(() => {
      const nextCount = count - 1;
      setCount(nextCount);
      setAnimationKey((k) => k + 1); // Trigger animation
      onTick?.(nextCount);

      if (nextCount === 0) {
        setIsRunning(false);
        if (showGo) {
          setShowGoMessage(true);
          setTimeout(() => {
            setShowGoMessage(false);
            onComplete();
          }, goDuration);
        } else {
          onComplete();
        }
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [isRunning, count, onComplete, onTick, showGo, goDuration]);

  // Size classes
  const sizeClasses = {
    sm: {
      container: 'w-24 h-24',
      number: 'text-5xl',
      message: 'text-sm',
    },
    md: {
      container: 'w-32 h-32',
      number: 'text-6xl',
      message: 'text-base',
    },
    lg: {
      container: 'w-48 h-48',
      number: 'text-8xl',
      message: 'text-lg',
    },
    fullscreen: {
      container: 'w-full h-full min-h-[200px]',
      number: 'text-[12rem]',
      message: 'text-2xl',
    },
  };

  // Get message for current count
  const getMessage = () => {
    if (showGoMessage) return 'GO!';
    return messages[count] || '';
  };

  // Get display value
  const getDisplayValue = () => {
    if (showGoMessage) return '🎯';
    return count;
  };

  // Get color based on count
  const getColor = () => {
    if (showGoMessage) return 'text-green-500';
    if (count === 1) return 'text-red-500';
    if (count === 2) return 'text-yellow-500';
    return 'text-blue-500';
  };

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center',
        sizeClasses[size].container,
        className
      )}
    >
      {/* Countdown Circle */}
      <div className="relative">
        {/* Background circle */}
        <div
          className={cn(
            'rounded-full flex items-center justify-center',
            'bg-gray-800/90 border-4',
            size === 'fullscreen' ? 'w-64 h-64 border-8' : 'w-full h-full',
            getColor().replace('text-', 'border-')
          )}
        >
          {/* Number */}
          <span
            key={animationKey}
            className={cn(
              'font-bold tabular-nums animate-scale-in',
              sizeClasses[size].number,
              getColor()
            )}
          >
            {getDisplayValue()}
          </span>
        </div>

        {/* Pulse ring animation */}
        {isRunning && (
          <div
            key={`ring-${animationKey}`}
            className={cn(
              'absolute inset-0 rounded-full animate-ping-once',
              'border-4',
              getColor().replace('text-', 'border-'),
              'opacity-50'
            )}
          />
        )}
      </div>

      {/* Message */}
      {getMessage() && (
        <p
          className={cn(
            'mt-4 font-semibold text-center',
            sizeClasses[size].message,
            showGoMessage ? 'text-green-400' : 'text-gray-300'
          )}
        >
          {getMessage()}
        </p>
      )}

      {/* Controls (for non-auto-start mode) */}
      {!autoStart && !isRunning && count === seconds && (
        <button
          onClick={start}
          className="mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
        >
          Start Countdown
        </button>
      )}
    </div>
  );
}

/**
 * Hook for countdown timer logic (headless)
 * Use this if you want custom UI but same countdown behavior
 */
export function useCountdown(options: {
  seconds: number;
  onComplete: () => void;
  onTick?: (remaining: number) => void;
  autoStart?: boolean;
}) {
  const { seconds, onComplete, onTick, autoStart = false } = options;

  const [count, setCount] = useState(seconds);
  const [isRunning, setIsRunning] = useState(autoStart);

  const start = useCallback(() => {
    setCount(seconds);
    setIsRunning(true);
  }, [seconds]);

  const stop = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setCount(seconds);
    setIsRunning(false);
  }, [seconds]);

  useEffect(() => {
    if (!isRunning || count <= 0) return;

    const timer = setTimeout(() => {
      const nextCount = count - 1;
      setCount(nextCount);
      onTick?.(nextCount);

      if (nextCount === 0) {
        setIsRunning(false);
        onComplete();
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [isRunning, count, onComplete, onTick]);

  return {
    count,
    isRunning,
    start,
    stop,
    reset,
  };
}

export default CountdownTimer;
