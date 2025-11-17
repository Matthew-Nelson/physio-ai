/**
 * Clinical Component Library
 *
 * Professional, WCAG AAA-compliant component library for clinical EMR workflows.
 *
 * Design System:
 * - Clinical severity colors (normal/caution/warning/critical)
 * - SOAP context colors (subjective/objective/assessment/plan)
 * - Status colors (active/pending/completed/cancelled/in_progress/draft)
 * - Clinical typography (optimized for data-dense displays)
 * - Professional spacing and borders
 *
 * Components:
 * 1. PatientHeader - Patient demographic display
 * 2. ClinicalAlertBanner - Safety alerts (allergies, interactions)
 * 3. GoalProgressCard - Treatment goal tracking with progress bars
 * 4. SOAPTabIndicator - Vertical SOAP note tabs with auto-save status
 * 5. AutoSaveIndicator - Global/local save status indicator
 * 6. ClinicalDataRow - Key-value pair display for sidebar lists
 * 7. ClinicalEmptyState - Standardized empty state display
 *
 * Usage:
 * ```tsx
 * import {
 *   PatientHeader,
 *   ClinicalAlertBanner,
 *   GoalProgressCard,
 *   SOAPTabGroup,
 *   AutoSaveIndicator,
 *   ClinicalDataRow,
 *   ClinicalDataList,
 *   ClinicalEmptyState,
 *   NoDataEmptyState,
 *   FilteredEmptyState,
 *   ErrorEmptyState,
 * } from '@/components/clinical';
 * ```
 */

export { PatientHeader } from './PatientHeader';
export { ClinicalAlertBanner } from './ClinicalAlertBanner';
export { GoalProgressCard } from './GoalProgressCard';
export { SOAPTabIndicator, SOAPTabGroup } from './SOAPTabIndicator';
export { AutoSaveIndicator } from './AutoSaveIndicator';
export { ClinicalDataRow, ClinicalDataList } from './ClinicalDataRow';
export {
  ClinicalEmptyState,
  NoDataEmptyState,
  FilteredEmptyState,
  ErrorEmptyState,
} from './ClinicalEmptyState';
