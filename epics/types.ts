/**
 * TypeScript types matching Notion database schemas
 *
 * This file defines the structure for locally managing Epics and Stories
 * exported from Notion. Types are designed for round-trip compatibility:
 * Notion CSV → JSON → Notion CSV
 */

// ============================================================================
// Notion Schema Types (Match CSV exports exactly)
// ============================================================================

export type AssignedAgent =
  | 'backend-architect'
  | 'frontend-architect'
  | 'code-reviewer'
  | 'general-purpose'
  | null;

export type Blocker =
  | 'None'
  | 'Waiting on BE'
  | 'Waiting on FE'
  | 'Waiting on Decision'
  | 'Blocked';

export type Effort = 'XS' | 'S' | 'M' | 'L' | 'XL' | null;

export type StoryStatus =
  | 'To Do'
  | 'In Progress'
  | 'Review'
  | 'Done'
  | 'Blocked'
  | 'Closed';

export type Vertical =
  | 'Backend'
  | 'Frontend'
  | 'DevOps'
  | 'Testing'
  | 'Documentation'
  | 'Architecture';

export type EpicPriority = 'P0' | 'P1' | 'P2' | 'P3';

export type EpicStatus =
  | 'Not Started'
  | 'Planning'
  | 'In Progress'
  | 'Testing'
  | 'Complete'
  | 'On Hold';

// ============================================================================
// Local Management Types (AI agent metadata)
// ============================================================================

export type SyncStatus = 'synced' | 'modified' | 'new';

export interface AIChange {
  timestamp: string; // ISO 8601
  agent: string; // Agent that made the change
  field: string; // Field that was changed (e.g., 'status', 'blockers')
  oldValue: any;
  newValue: any;
  notes?: string;
}

export interface AINote {
  timestamp: string; // ISO 8601
  agent: string;
  note: string;
}

export interface SupportingDocument {
  title: string; // Human-readable title
  path: string; // Relative path from epics/docs/ (e.g., "epic-001/technical-spec.md")
  description?: string; // Optional description of the document
  addedAt: string; // ISO 8601 timestamp
  addedBy?: string; // Agent or user who added it
}

// ============================================================================
// Story Type
// ============================================================================

export interface Story {
  // Notion fields (CSV columns)
  name: string; // Primary key in Notion
  assignedAgent: AssignedAgent;
  blockers: Blocker[]; // Multi-select in Notion
  description: string;
  effort: Effort;
  epic: string; // Epic name (relation field shows as "Epic Name (URL)" in CSV)
  epicUrl?: string; // Parsed from Epic column in CSV
  priorityOrder: number;
  status: StoryStatus;
  vertical: Vertical;

  // Local management fields (not in Notion)
  id: string; // UUID generated locally for tracking
  importedAt: string; // ISO 8601 timestamp
  lastModified: string; // ISO 8601 timestamp
  syncStatus: SyncStatus;
  localChanges: AIChange[];
  aiNotes: AINote[];
  documents?: SupportingDocument[]; // Optional supporting documents (e.g., specs, designs, notes)
}

// ============================================================================
// Epic Type
// ============================================================================

export interface Epic {
  // Notion fields (CSV columns)
  name: string; // Primary key in Notion
  description: string;
  owner: string;
  priority: EpicPriority;
  progress: number; // 0-1 (Notion displays as percentage)
  status: EpicStatus;
  targetRelease: string | null; // YYYY-MM-DD format
  // stories: string[]; // Relation field - not needed in JSON (we group by epic)

  // Local management fields
  notionUrl?: string; // Parsed from CSV export filename or URL column
  lastSyncedAt: string; // ISO 8601 timestamp
  stories: Story[]; // Stories belonging to this epic
  documents?: SupportingDocument[]; // Optional supporting documents for the epic (e.g., PRDs, architecture docs)
}

// ============================================================================
// File Structure Types
// ============================================================================

/**
 * Root structure for epic JSON files
 * Each epic gets its own file: epics/active/{epic-slug}.json
 */
export interface EpicFile {
  epic: Epic;
  metadata: {
    version: string; // Schema version for future migrations
    lastImportedAt: string; // When CSV was last imported
    lastExportedAt: string | null; // When JSON was last exported to CSV
  };
}

/**
 * CSV Import metadata
 * Stored in epics/metadata.json to track import history
 */
export interface ImportMetadata {
  imports: Array<{
    timestamp: string;
    storiesFile: string;
    epicsFile: string;
    storiesImported: number;
    epicsImported: number;
  }>;
  lastImport: string | null;
}

// ============================================================================
// Effort Sizing Reference (from Notion schema)
// ============================================================================

export const EffortDescriptions: Record<Effort, string | null> = {
  XS: '< 2 hours',
  S: '2-4 hours',
  M: '1 day',
  L: '2-3 days',
  XL: '1+ week',
  null: null,
};

// ============================================================================
// Validation Helpers
// ============================================================================

export function isValidAssignedAgent(value: string | null): value is AssignedAgent {
  return value === null || ['backend-architect', 'frontend-architect', 'code-reviewer', 'general-purpose'].includes(value);
}

export function isValidBlocker(value: string): value is Blocker {
  return ['None', 'Waiting on BE', 'Waiting on FE', 'Waiting on Decision', 'Blocked'].includes(value);
}

export function isValidEffort(value: string | null): value is Effort {
  return value === null || ['XS', 'S', 'M', 'L', 'XL'].includes(value);
}

export function isValidStoryStatus(value: string): value is StoryStatus {
  return ['To Do', 'In Progress', 'Review', 'Done', 'Blocked', 'Closed'].includes(value);
}

export function isValidVertical(value: string): value is Vertical {
  return ['Backend', 'Frontend', 'DevOps', 'Testing', 'Documentation', 'Architecture'].includes(value);
}

export function isValidEpicPriority(value: string): value is EpicPriority {
  return ['P0', 'P1', 'P2', 'P3'].includes(value);
}

export function isValidEpicStatus(value: string): value is EpicStatus {
  return ['Not Started', 'Planning', 'In Progress', 'Testing', 'Complete', 'On Hold'].includes(value);
}
