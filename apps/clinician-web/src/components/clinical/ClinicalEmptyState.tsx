"use client";

/**
 * ClinicalEmptyState Component
 *
 * Standardized empty state display for clinical data lists and sections.
 * Replaces the 5+ different empty state implementations across the app.
 *
 * Features:
 * - Icon + message + optional action button
 * - Compact and full display modes
 * - Contextual messaging (no data vs filtered results vs error)
 * - Optional illustration/image
 * - Consistent spacing and typography
 *
 * Design philosophy:
 * - Empty states should be helpful, not dead ends
 * - Provide clear next action when possible
 * - Use appropriate icon for context (not generic "empty box")
 * - Keep messaging concise and actionable
 */

import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';
import { cn } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';

interface ClinicalEmptyStateProps {
  /**
   * Icon to display
   */
  icon?: LucideIcon;
  /**
   * Primary message
   */
  message: string;
  /**
   * Optional description (secondary text)
   */
  description?: string;
  /**
   * Optional action button
   */
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary';
  };
  /**
   * Compact mode (smaller, less padding)
   */
  compact?: boolean;
  /**
   * Show border
   */
  bordered?: boolean;
  /**
   * Additional className
   */
  className?: string;
}

export function ClinicalEmptyState({
  icon: Icon = Inbox,
  message,
  description,
  action,
  compact = false,
  bordered = true,
  className = '',
}: ClinicalEmptyStateProps) {
  const containerClasses = cn(
    'flex flex-col items-center justify-center text-center',
    compact ? 'py-clinical-lg' : 'py-clinical-xl',
    bordered && 'border rounded-clinical-lg bg-muted/10',
    className
  );

  return (
    <div className={containerClasses}>
      {/* Icon */}
      <Icon
        className={cn(
          'text-muted-foreground mb-clinical-md',
          compact ? 'h-8 w-8' : 'h-12 w-12'
        )}
      />

      {/* Message */}
      <p
        className={cn(
          'font-semibold text-foreground mb-clinical-xs',
          compact ? 'text-clinical-base' : 'text-clinical-lg'
        )}
      >
        {message}
      </p>

      {/* Description */}
      {description && (
        <p
          className={cn(
            'text-muted-foreground max-w-md',
            compact ? 'text-clinical-xs mb-clinical-sm' : 'text-clinical-sm mb-clinical-md'
          )}
        >
          {description}
        </p>
      )}

      {/* Action Button */}
      {action && (
        <Button
          onClick={action.onClick}
          variant={action.variant || 'default'}
          size={compact ? 'sm' : 'default'}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}

/**
 * Pre-configured empty state variants for common clinical scenarios
 */

export function NoDataEmptyState({ entityType, onAdd }: { entityType: string; onAdd?: () => void }) {
  return (
    <ClinicalEmptyState
      message={`No ${entityType} recorded`}
      description={`Get started by adding the first ${entityType}.`}
      action={
        onAdd
          ? {
              label: `Add ${entityType}`,
              onClick: onAdd,
            }
          : undefined
      }
    />
  );
}

export function FilteredEmptyState({ onClearFilters }: { onClearFilters: () => void }) {
  return (
    <ClinicalEmptyState
      message="No results found"
      description="Try adjusting your filters or search terms."
      action={{
        label: 'Clear Filters',
        onClick: onClearFilters,
        variant: 'outline',
      }}
      compact
    />
  );
}

export function ErrorEmptyState({ errorMessage, onRetry }: { errorMessage: string; onRetry?: () => void }) {
  return (
    <ClinicalEmptyState
      message="Unable to load data"
      description={errorMessage}
      action={
        onRetry
          ? {
              label: 'Try Again',
              onClick: onRetry,
              variant: 'outline',
            }
          : undefined
      }
    />
  );
}

/**
 * Usage Examples:
 *
 * // Generic empty state
 * <ClinicalEmptyState
 *   icon={Pill}
 *   message="No medications recorded"
 *   description="Add medications to track patient's current medications."
 *   action={{
 *     label: "Add Medication",
 *     onClick: () => setAddModalOpen(true)
 *   }}
 * />
 *
 * // Compact (for sidebars, small containers)
 * <ClinicalEmptyState
 *   icon={Target}
 *   message="No active goals"
 *   compact
 * />
 *
 * // No border (inline in existing card)
 * <ClinicalEmptyState
 *   message="No ROM sessions"
 *   description="Capture ROM to track progress."
 *   bordered={false}
 * />
 *
 * // Using pre-configured variants
 * <NoDataEmptyState
 *   entityType="allergies"
 *   onAdd={() => setAddAllergyModalOpen(true)}
 * />
 *
 * <FilteredEmptyState
 *   onClearFilters={() => {
 *     setSearchTerm('');
 *     setStatusFilter('all');
 *   }}
 * />
 *
 * <ErrorEmptyState
 *   errorMessage="Failed to connect to server. Please check your connection."
 *   onRetry={() => refetch()}
 * />
 *
 * // In your components (replace hardcoded empty states)
 * {medications.length === 0 ? (
 *   <NoDataEmptyState
 *     entityType="medications"
 *     onAdd={() => setAddModalOpen(true)}
 *   />
 * ) : (
 *   <MedicationList medications={medications} />
 * )}
 *
 * // Filtered results
 * {filteredPatients.length === 0 ? (
 *   allPatients.length === 0 ? (
 *     <NoDataEmptyState entityType="patients" onAdd={openCreateModal} />
 *   ) : (
 *     <FilteredEmptyState onClearFilters={clearAllFilters} />
 *   )
 * ) : (
 *   <PatientTable patients={filteredPatients} />
 * )}
 */
