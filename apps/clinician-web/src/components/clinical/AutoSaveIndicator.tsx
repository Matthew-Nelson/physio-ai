"use client";

/**
 * AutoSaveIndicator Component
 *
 * Displays auto-save status in a subtle, non-intrusive way.
 * Used in forms, text editors, and data entry contexts where auto-save is active.
 *
 * Expert placement decision: Bottom-right corner of the container (fixed or absolute).
 * This follows industry best practices:
 * - Google Docs: "Last edit was X seconds ago" (bottom-right)
 * - Notion: Save status in bottom-right of editor
 * - Microsoft Office: Auto-save toggle + status in top-left (but we're not doing toggle)
 *
 * For our clinical context: Bottom-right is least intrusive, doesn't compete with
 * clinical data, and becomes "trusted background noise" that clinicians check when needed.
 *
 * Features:
 * - Four states: saving, saved, unsaved, error
 * - Animated saving spinner
 * - Relative time for "saved" state
 * - Tooltip with more details
 * - Can be positioned fixed (global) or absolute (local to container)
 */

import React from 'react';
import { Loader2, Check, AlertCircle, Clock } from 'lucide-react';
import { cn } from '@physio-ai/ui';

type SaveStatus = 'saving' | 'saved' | 'unsaved' | 'error';

interface AutoSaveIndicatorProps {
  /**
   * Current save status
   */
  status: SaveStatus;
  /**
   * Last saved timestamp (for "saved" status)
   */
  lastSaved?: Date;
  /**
   * Error message (for "error" status)
   */
  errorMessage?: string;
  /**
   * Positioning strategy
   * - "fixed": Fixed to viewport bottom-right (global indicator)
   * - "absolute": Absolute within parent container (local indicator)
   * - "static": Normal document flow (inline indicator)
   */
  position?: 'fixed' | 'absolute' | 'static';
  /**
   * Show as compact (icon only, no text)
   */
  compact?: boolean;
  /**
   * Additional className
   */
  className?: string;
}

/**
 * Calculate relative time string
 */
function getRelativeTime(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);

  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds} seconds ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;

  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

export function AutoSaveIndicator({
  status,
  lastSaved,
  errorMessage,
  position = 'fixed',
  compact = false,
  className = '',
}: AutoSaveIndicatorProps) {
  const [currentTime, setCurrentTime] = React.useState(new Date());

  // Update time every 10 seconds to keep "X minutes ago" fresh
  React.useEffect(() => {
    if (status === 'saved' && lastSaved) {
      const interval = setInterval(() => {
        setCurrentTime(new Date());
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [status, lastSaved]);

  // Get status-specific config
  const getStatusConfig = () => {
    switch (status) {
      case 'saving':
        return {
          icon: Loader2,
          iconClassName: 'animate-spin',
          text: 'Saving...',
          color: 'text-muted-foreground',
          bgColor: 'bg-background',
        };
      case 'saved':
        return {
          icon: Check,
          iconClassName: '',
          text: lastSaved ? `Saved ${getRelativeTime(lastSaved)}` : 'Saved',
          color: 'text-clinical-normal',
          bgColor: 'bg-background',
        };
      case 'unsaved':
        return {
          icon: Clock,
          iconClassName: '',
          text: 'Unsaved changes',
          color: 'text-clinical-caution',
          bgColor: 'bg-clinical-caution-light',
        };
      case 'error':
        return {
          icon: AlertCircle,
          iconClassName: '',
          text: 'Error saving',
          color: 'text-clinical-warning',
          bgColor: 'bg-clinical-warning-light',
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  // Position-specific classes
  const positionClasses = {
    fixed: 'fixed bottom-4 right-4 z-50',
    absolute: 'absolute bottom-2 right-2',
    static: '',
  };

  const containerClasses = cn(
    'flex items-center gap-2 rounded-clinical px-clinical-sm py-1 border shadow-sm transition-all',
    config.color,
    config.bgColor,
    positionClasses[position],
    compact && 'px-1.5',
    className
  );

  if (compact) {
    return (
      <div
        className={containerClasses}
        title={`${config.text}${status === 'error' && errorMessage ? `: ${errorMessage}` : ''}`}
        role="status"
        aria-live="polite"
        aria-label={config.text}
      >
        <Icon className={cn('h-4 w-4', config.iconClassName)} />
      </div>
    );
  }

  return (
    <div
      className={containerClasses}
      title={status === 'error' && errorMessage ? errorMessage : undefined}
      role="status"
      aria-live="polite"
      aria-label={config.text}
    >
      <Icon className={cn('h-4 w-4 flex-shrink-0', config.iconClassName)} />
      <span className="text-clinical-sm font-medium whitespace-nowrap">{config.text}</span>
    </div>
  );
}

/**
 * Usage Examples:
 *
 * // Fixed position (global indicator, entire form)
 * <AutoSaveIndicator
 *   status={saveStatus}
 *   lastSaved={lastSavedTimestamp}
 *   position="fixed"
 * />
 *
 * // Absolute position (local to a container like SOAP section)
 * <div className="relative p-4">
 *   <textarea ... />
 *   <AutoSaveIndicator
 *     status={saveStatus}
 *     lastSaved={lastSaved}
 *     position="absolute"
 *   />
 * </div>
 *
 * // Inline (within a form header)
 * <div className="flex items-center justify-between">
 *   <h2>Patient Intake Form</h2>
 *   <AutoSaveIndicator
 *     status={saveStatus}
 *     lastSaved={lastSaved}
 *     position="static"
 *     compact
 *   />
 * </div>
 *
 * // With auto-save logic
 * const [formData, setFormData] = useState({...});
 * const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
 * const [lastSaved, setLastSaved] = useState(new Date());
 *
 * useEffect(() => {
 *   setSaveStatus('unsaved');
 *
 *   const timer = setTimeout(() => {
 *     setSaveStatus('saving');
 *     saveToBackend(formData)
 *       .then(() => {
 *         setSaveStatus('saved');
 *         setLastSaved(new Date());
 *       })
 *       .catch(() => {
 *         setSaveStatus('error');
 *       });
 *   }, 2000); // 2-second debounce
 *
 *   return () => clearTimeout(timer);
 * }, [formData]);
 */
