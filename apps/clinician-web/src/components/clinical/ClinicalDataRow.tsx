"use client";

/**
 * ClinicalDataRow Component
 *
 * Displays a key-value pair of clinical data in a consistent, scannable format.
 * Used extensively in encounter sidebar for conditions, medications, allergies, vitals.
 *
 * Features:
 * - Label + value layout with optional icon
 * - Severity-based color coding
 * - Compact or comfortable spacing
 * - Truncation with tooltip for long values
 * - Optional click handler for detail view
 * - Badge variant for status values
 *
 * Design philosophy:
 * - Optimized for vertical lists (sidebar)
 * - Data is primary (bold), label is secondary (muted)
 * - Severity colors draw attention to critical values
 * - Consistent spacing creates rhythm in lists
 */

import React from 'react';
import { ChevronRight, LucideIcon } from 'lucide-react';
import { cn } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';

type Severity = 'normal' | 'caution' | 'warning' | 'critical' | null;

interface ClinicalDataRowProps {
  /**
   * Label text (e.g., "Blood Pressure", "Last Visit", "Diagnosis")
   */
  label: string;
  /**
   * Value text or number
   */
  value: string | number;
  /**
   * Optional icon (left side)
   */
  icon?: LucideIcon;
  /**
   * Severity level (applies color coding)
   */
  severity?: Severity;
  /**
   * Show as badge (for status values)
   */
  asBadge?: boolean;
  /**
   * Badge variant (if asBadge is true)
   */
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
  /**
   * Compact spacing
   */
  compact?: boolean;
  /**
   * Click handler (makes row interactive)
   */
  onClick?: () => void;
  /**
   * Show chevron (indicates clickable)
   */
  showChevron?: boolean;
  /**
   * Additional className
   */
  className?: string;
}

/**
 * Get severity-based text color
 */
function getSeverityColor(severity: Severity): string {
  switch (severity) {
    case 'normal':
      return 'text-clinical-normal';
    case 'caution':
      return 'text-clinical-caution';
    case 'warning':
      return 'text-clinical-warning';
    case 'critical':
      return 'text-clinical-critical';
    default:
      return 'text-foreground';
  }
}

export function ClinicalDataRow({
  label,
  value,
  icon: Icon,
  severity = null,
  asBadge = false,
  badgeVariant = 'default',
  compact = false,
  onClick,
  showChevron = true,
  className = '',
}: ClinicalDataRowProps) {
  const isClickable = Boolean(onClick);
  const severityColor = getSeverityColor(severity);

  const containerClasses = cn(
    'flex items-center gap-clinical-sm',
    compact ? 'py-1' : 'py-clinical-xs',
    isClickable && 'cursor-pointer hover:bg-muted/30 rounded-clinical px-clinical-xs transition-colors',
    className
  );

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
      {/* Icon */}
      {Icon && <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />}

      {/* Label + Value */}
      <div className="flex-1 min-w-0 flex items-baseline gap-2">
        <span className="text-clinical-sm text-muted-foreground flex-shrink-0">{label}:</span>

        {asBadge ? (
          <Badge variant={badgeVariant} className="text-clinical-xs">
            {value}
          </Badge>
        ) : (
          <span
            className={cn(
              'font-semibold truncate',
              compact ? 'text-clinical-sm' : 'text-clinical-base',
              severityColor
            )}
            title={typeof value === 'string' && value.length > 30 ? value : undefined}
          >
            {value}
          </span>
        )}
      </div>

      {/* Chevron (for clickable rows) */}
      {isClickable && showChevron && (
        <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      )}
    </div>
  );
}

/**
 * ClinicalDataList Component
 *
 * Wrapper for a list of ClinicalDataRow components with consistent spacing
 */
interface ClinicalDataListProps {
  /**
   * Section title
   */
  title?: string;
  /**
   * List items
   */
  children: React.ReactNode;
  /**
   * Compact spacing
   */
  compact?: boolean;
  /**
   * Additional className
   */
  className?: string;
}

export function ClinicalDataList({
  title,
  children,
  compact = false,
  className = '',
}: ClinicalDataListProps) {
  return (
    <div className={cn(compact ? 'space-y-clinical-xs' : 'space-y-clinical-sm', className)}>
      {title && (
        <h4 className="text-clinical-sm font-bold text-foreground uppercase tracking-wide mb-clinical-sm">
          {title}
        </h4>
      )}
      <div className={compact ? 'space-y-0' : 'space-y-clinical-xs'}>{children}</div>
    </div>
  );
}

/**
 * Usage Examples:
 *
 * // Simple data row
 * <ClinicalDataRow
 *   label="Last Visit"
 *   value="Nov 8, 2025"
 *   icon={Calendar}
 * />
 *
 * // Severity-coded value (vital sign)
 * <ClinicalDataRow
 *   label="Heart Rate"
 *   value="110 bpm"
 *   severity="caution"
 *   icon={Activity}
 * />
 *
 * // Badge variant (status)
 * <ClinicalDataRow
 *   label="Status"
 *   value="Active"
 *   asBadge
 *   badgeVariant="default"
 * />
 *
 * // Clickable row (for details)
 * <ClinicalDataRow
 *   label="Primary Diagnosis"
 *   value="M25.561 - Right knee pain"
 *   icon={Stethoscope}
 *   onClick={() => openConditionDetails('condition-id')}
 * />
 *
 * // Full list (encounter sidebar)
 * <ClinicalDataList title="Active Conditions">
 *   <ClinicalDataRow
 *     label="Primary"
 *     value="M25.561 - Right knee pain"
 *     onClick={() => openDetails('1')}
 *   />
 *   <ClinicalDataRow
 *     label="Secondary"
 *     value="M79.3 - Muscle spasm"
 *     onClick={() => openDetails('2')}
 *   />
 * </ClinicalDataList>
 *
 * // Compact list (space-constrained)
 * <ClinicalDataList title="Visits" compact>
 *   <ClinicalDataRow label="Used" value="5/12" compact />
 *   <ClinicalDataRow label="Remaining" value="7" compact />
 *   <ClinicalDataRow label="Expires" value="Dec 31, 2025" compact />
 * </ClinicalDataList>
 */
