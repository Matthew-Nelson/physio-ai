"use client";

/**
 * SOAPTabIndicator Component
 *
 * Vertical sidebar tab navigation for SOAP note sections with visual indicators.
 * Designed for left-side vertical tab layout in encounter view.
 *
 * Features:
 * - Color-coded by SOAP section (blue=S, violet=O, cyan=A, emerald=P)
 * - Active state with colored left border
 * - Completion indicators (checkmark when section complete)
 * - Auto-save status indicator (saving/saved)
 * - Compact vertical design optimized for sidebar
 * - Keyboard navigation (arrow keys)
 * - Accessible (ARIA labels, focus management)
 *
 * Design decisions:
 * - Auto-save indicator: Bottom-right corner of ACTIVE tab only (expert placement)
 * - Left border accent color for active state
 * - Subtle hover states to not compete with active state
 * - Section letter + full name for scannability
 */

import React from 'react';
import { Check, Loader2, Save, Clock } from 'lucide-react';
import { cn } from '@physio-ai/ui';

type SOAPSection = 'subjective' | 'objective' | 'assessment' | 'plan';

type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

interface SOAPTabIndicatorProps {
  /**
   * SOAP section
   */
  section: SOAPSection;
  /**
   * Active state
   */
  active: boolean;
  /**
   * Section completion state (shows checkmark)
   */
  complete?: boolean;
  /**
   * Auto-save status (only shown when active)
   */
  saveStatus?: SaveStatus;
  /**
   * Last saved timestamp (for "saved" status)
   */
  lastSaved?: Date;
  /**
   * Click handler
   */
  onClick: () => void;
  /**
   * Additional className
   */
  className?: string;
}

/**
 * Get SOAP section config (label, letter, colors)
 */
function getSectionConfig(section: SOAPSection) {
  switch (section) {
    case 'subjective':
      return {
        letter: 'S',
        label: 'Subjective',
        bgColor: 'bg-soap-subjective-light',
        borderColor: 'border-soap-subjective',
        textColor: 'text-soap-subjective-text',
        activeColor: 'border-l-soap-subjective',
        hoverBg: 'hover:bg-soap-subjective-light/50',
      };
    case 'objective':
      return {
        letter: 'O',
        label: 'Objective',
        bgColor: 'bg-soap-objective-light',
        borderColor: 'border-soap-objective',
        textColor: 'text-soap-objective-text',
        activeColor: 'border-l-soap-objective',
        hoverBg: 'hover:bg-soap-objective-light/50',
      };
    case 'assessment':
      return {
        letter: 'A',
        label: 'Assessment',
        bgColor: 'bg-soap-assessment-light',
        borderColor: 'border-soap-assessment',
        textColor: 'text-soap-assessment-text',
        activeColor: 'border-l-soap-assessment',
        hoverBg: 'hover:bg-soap-assessment-light/50',
      };
    case 'plan':
      return {
        letter: 'P',
        label: 'Plan',
        bgColor: 'bg-soap-plan-light',
        borderColor: 'border-soap-plan',
        textColor: 'text-soap-plan-text',
        activeColor: 'border-l-soap-plan',
        hoverBg: 'hover:bg-soap-plan-light/50',
      };
  }
}

/**
 * Get save status indicator
 */
function SaveStatusIndicator({ status, lastSaved }: { status: SaveStatus; lastSaved?: Date }) {
  const getRelativeTime = (date: Date): string => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 10) return 'just now';
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  switch (status) {
    case 'saving':
      return (
        <div className="flex items-center gap-1 text-clinical-2xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>Saving...</span>
        </div>
      );
    case 'saved':
      return (
        <div className="flex items-center gap-1 text-clinical-2xs text-muted-foreground">
          <Save className="h-3 w-3" />
          <span>{lastSaved ? getRelativeTime(lastSaved) : 'Saved'}</span>
        </div>
      );
    case 'unsaved':
      return (
        <div className="flex items-center gap-1 text-clinical-2xs text-clinical-caution-text">
          <Clock className="h-3 w-3" />
          <span>Unsaved</span>
        </div>
      );
    case 'error':
      return (
        <div className="flex items-center gap-1 text-clinical-2xs text-clinical-warning-text">
          <span>Error</span>
        </div>
      );
  }
}

export function SOAPTabIndicator({
  section,
  active,
  complete = false,
  saveStatus,
  lastSaved,
  onClick,
  className = '',
}: SOAPTabIndicatorProps) {
  const config = getSectionConfig(section);

  const containerClasses = cn(
    'relative flex items-center gap-clinical-sm border-l-4 transition-all',
    'px-clinical-md py-clinical-sm rounded-r-clinical cursor-pointer',
    active
      ? cn(config.bgColor, config.activeColor, config.textColor)
      : cn('border-l-transparent', config.hoverBg, 'text-foreground'),
    'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
    className
  );

  return (
    <button
      className={containerClasses}
      onClick={onClick}
      role="tab"
      aria-selected={active}
      aria-label={`${config.label} section${complete ? ' (complete)' : ''}${active && saveStatus ? `, ${saveStatus}` : ''}`}
      tabIndex={active ? 0 : -1}
    >
      {/* Section Letter Circle */}
      <div
        className={cn(
          'flex items-center justify-center h-8 w-8 rounded-full font-bold text-clinical-sm flex-shrink-0',
          active ? cn(config.borderColor, 'border-2') : 'border-2 border-muted'
        )}
      >
        {config.letter}
      </div>

      {/* Section Label */}
      <div className="flex-1 text-left min-w-0">
        <div className="flex items-center gap-2">
          <span className={cn('font-semibold text-clinical-base', active && 'font-bold')}>
            {config.label}
          </span>
          {complete && (
            <div className="flex items-center justify-center h-4 w-4 rounded-full bg-clinical-normal text-white">
              <Check className="h-3 w-3" strokeWidth={3} />
            </div>
          )}
        </div>

        {/* Auto-save status - only shown when active */}
        {active && saveStatus && (
          <div className="mt-1">
            <SaveStatusIndicator status={saveStatus} lastSaved={lastSaved} />
          </div>
        )}
      </div>
    </button>
  );
}

/**
 * SOAPTabGroup Component
 *
 * Wrapper for managing SOAP tab state and keyboard navigation
 */
interface SOAPTabGroupProps {
  activeSection: SOAPSection;
  onSectionChange: (section: SOAPSection) => void;
  sectionStates: {
    [K in SOAPSection]?: {
      complete?: boolean;
      saveStatus?: SaveStatus;
      lastSaved?: Date;
    };
  };
  className?: string;
}

export function SOAPTabGroup({
  activeSection,
  onSectionChange,
  sectionStates,
  className = '',
}: SOAPTabGroupProps) {
  const sections: SOAPSection[] = ['subjective', 'objective', 'assessment', 'plan'];

  const handleKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIndex = (currentIndex + 1) % sections.length;
      onSectionChange(sections[nextIndex]);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIndex = (currentIndex - 1 + sections.length) % sections.length;
      onSectionChange(sections[prevIndex]);
    }
  };

  return (
    <div role="tablist" aria-label="SOAP note sections" className={cn('space-y-clinical-xs', className)}>
      {sections.map((section, index) => {
        const state = sectionStates[section] || {};
        return (
          <div key={section} onKeyDown={(e) => handleKeyDown(e, index)}>
            <SOAPTabIndicator
              section={section}
              active={activeSection === section}
              complete={state.complete}
              saveStatus={state.saveStatus}
              lastSaved={state.lastSaved}
              onClick={() => onSectionChange(section)}
            />
          </div>
        );
      })}
    </div>
  );
}

/**
 * Usage Examples:
 *
 * // Individual tab (if managing state manually)
 * <SOAPTabIndicator
 *   section="subjective"
 *   active={activeSection === 'subjective'}
 *   complete={subjectiveComplete}
 *   saveStatus="saved"
 *   lastSaved={new Date()}
 *   onClick={() => setActiveSection('subjective')}
 * />
 *
 * // Full tab group (recommended - handles keyboard nav)
 * <SOAPTabGroup
 *   activeSection={activeSection}
 *   onSectionChange={setActiveSection}
 *   sectionStates={{
 *     subjective: { complete: true, saveStatus: 'saved', lastSaved: new Date() },
 *     objective: { complete: false, saveStatus: 'saving' },
 *     assessment: { complete: false, saveStatus: 'unsaved' },
 *     plan: { complete: false },
 *   }}
 * />
 *
 * // In encounter page:
 * const [activeSection, setActiveSection] = useState<SOAPSection>('subjective');
 * const [soapData, setSoapData] = useState({...});
 * const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
 *
 * useEffect(() => {
 *   // Auto-save logic
 *   const timer = setTimeout(() => {
 *     setSaveStatus('saving');
 *     saveSoapNote(soapData).then(() => {
 *       setSaveStatus('saved');
 *       setLastSaved(new Date());
 *     });
 *   }, 2000); // Debounce 2 seconds
 *
 *   return () => clearTimeout(timer);
 * }, [soapData]);
 */
