"use client";

/**
 * ClinicalAlertBanner Component
 *
 * Displays critical patient safety alerts prominently in the UI.
 * Used for high-criticality allergies, medication interactions, contraindications.
 *
 * Features:
 * - Visual severity levels (critical, warning, caution)
 * - Color-coded backgrounds and borders (using clinical color tokens)
 * - Icon indicators for quick recognition
 * - Compact and full display modes
 * - Clickable for detailed view
 * - Accessible (ARIA labels, keyboard navigation)
 *
 * Design philosophy:
 * - CRITICAL alerts use deep red background (cannot be ignored)
 * - WARNING alerts use red with lighter background
 * - CAUTION alerts use amber
 * - Never use green for alerts (green = normal/good)
 */

import React from 'react';
import { AlertTriangle, AlertOctagon, AlertCircle, Info, ChevronRight } from 'lucide-react';
import { cn } from '@physio-ai/ui';

type AlertSeverity = 'critical' | 'warning' | 'caution' | 'info';

interface ClinicalAlertBannerProps {
  /**
   * Severity level determines color and icon
   */
  severity: AlertSeverity;
  /**
   * Alert message (concise, actionable)
   */
  message: string;
  /**
   * Optional detail text (shown below message)
   */
  detail?: string;
  /**
   * Compact mode - smaller, single line
   */
  compact?: boolean;
  /**
   * Click handler for viewing full details
   */
  onClick?: () => void;
  /**
   * Show chevron indicator (suggests clickable)
   */
  showChevron?: boolean;
  /**
   * Additional className
   */
  className?: string;
}

/**
 * Get severity-specific styling and icon
 */
function getSeverityConfig(severity: AlertSeverity) {
  switch (severity) {
    case 'critical':
      return {
        icon: AlertOctagon,
        bgColor: 'bg-clinical-critical-light',
        borderColor: 'border-clinical-critical',
        textColor: 'text-clinical-critical-text',
        iconColor: 'text-clinical-critical',
      };
    case 'warning':
      return {
        icon: AlertTriangle,
        bgColor: 'bg-clinical-warning-light',
        borderColor: 'border-clinical-warning',
        textColor: 'text-clinical-warning-text',
        iconColor: 'text-clinical-warning',
      };
    case 'caution':
      return {
        icon: AlertCircle,
        bgColor: 'bg-clinical-caution-light',
        borderColor: 'border-clinical-caution',
        textColor: 'text-clinical-caution-text',
        iconColor: 'text-clinical-caution',
      };
    case 'info':
      return {
        icon: Info,
        bgColor: 'bg-soap-subjective-light',
        borderColor: 'border-soap-subjective-border',
        textColor: 'text-soap-subjective-text',
        iconColor: 'text-soap-subjective',
      };
  }
}

export function ClinicalAlertBanner({
  severity,
  message,
  detail,
  compact = false,
  onClick,
  showChevron = true,
  className = '',
}: ClinicalAlertBannerProps) {
  const config = getSeverityConfig(severity);
  const Icon = config.icon;
  const isClickable = Boolean(onClick);

  const containerClasses = cn(
    'flex items-start gap-clinical-sm border-l-4 rounded-clinical',
    config.bgColor,
    config.borderColor,
    compact ? 'p-clinical-sm' : 'p-clinical-md',
    isClickable && 'cursor-pointer hover:opacity-90 transition-opacity',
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
        aria-label={`${severity} alert: ${message}`}
      >
        <Icon className={cn('h-4 w-4 flex-shrink-0', config.iconColor)} aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className={cn('text-clinical-sm font-semibold truncate', config.textColor)}>
            {message}
          </p>
        </div>
        {isClickable && showChevron && (
          <ChevronRight className={cn('h-4 w-4 flex-shrink-0', config.iconColor)} />
        )}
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
      aria-label={`${severity} alert: ${message}${detail ? `. ${detail}` : ''}`}
    >
      <Icon className={cn('h-5 w-5 flex-shrink-0 mt-0.5', config.iconColor)} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className={cn('text-clinical-base font-bold leading-snug', config.textColor)}>
          {message}
        </p>
        {detail && (
          <p className={cn('text-clinical-sm mt-1 leading-snug', config.textColor)}>
            {detail}
          </p>
        )}
      </div>
      {isClickable && showChevron && (
        <ChevronRight className={cn('h-5 w-5 flex-shrink-0', config.iconColor)} />
      )}
    </div>
  );
}

/**
 * Usage Examples:
 *
 * // Critical allergy alert (encounter sidebar)
 * <ClinicalAlertBanner
 *   severity="critical"
 *   message="HIGH CRITICALITY: Penicillin"
 *   detail="Anaphylaxis reaction documented 2023-05-10"
 *   onClick={() => openAllergyDetails('allergy-id')}
 * />
 *
 * // Warning alert (medication interaction)
 * <ClinicalAlertBanner
 *   severity="warning"
 *   message="Potential Drug Interaction"
 *   detail="Warfarin + Aspirin: Increased bleeding risk"
 *   onClick={() => openInteractionDetails()}
 * />
 *
 * // Compact caution (inline in form)
 * <ClinicalAlertBanner
 *   severity="caution"
 *   message="Patient has reported sensitivity to NSAIDs"
 *   compact
 * />
 *
 * // Info alert (non-urgent notice)
 * <ClinicalAlertBanner
 *   severity="info"
 *   message="Insurance authorization expires in 2 visits"
 *   onClick={() => openCoverageDetails()}
 * />
 */
