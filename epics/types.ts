/**
 * TypeScript types matching Notion database schemas
 *
 * This file defines the structure for locally managing Epics and Stories
 * exported from Notion. Types are designed for round-trip compatibility:
 * Notion CSV → JSON → Notion CSV
 *
 * ## Field Migration Notice (November 2025)
 *
 * **Old approach** (deprecated): `assignedAgent` with agent names like 'backend-architect'
 * **New approach**: `expertise` with domain areas like 'backend', 'frontend', 'fullstack', 'quality', 'product'
 *
 * When creating NEW epics/stories:
 * - Use `expertise` field (required)
 * - Omit `assignedAgent` field
 *
 * Existing epic JSON files with `assignedAgent` will continue to work:
 * - Dashboard automatically maps old values to new ones
 * - No manual migration required
 */

// ============================================================================
// Notion Schema Types (Match CSV exports exactly)
// ============================================================================

/**
 * Expertise area for a story
 * Determines which specialist prompt is included when copying from dashboard
 */
export type Expertise =
  | 'backend'
  | 'frontend'
  | 'fullstack'
  | 'quality'
  | 'product';

/**
 * @deprecated Use Expertise instead
 * Kept for backward compatibility with existing epic JSON files
 */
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

/**
 * Example of creating a NEW story (November 2025+):
 *
 * ```typescript
 * const newStory: Story = {
 *   name: "Implement user authentication",
 *   expertise: "backend",  // Use this, not assignedAgent
 *   blockers: ["None"],
 *   description: "Add JWT-based authentication...",
 *   effort: "M",
 *   epic: "User Management Epic",
 *   priorityOrder: 1,
 *   status: "To Do",
 *   vertical: "Backend",
 *   id: crypto.randomUUID(),
 *   importedAt: new Date().toISOString(),
 *   lastModified: new Date().toISOString(),
 *   syncStatus: "new",
 *   localChanges: [],
 *   aiNotes: [],
 * };
 * ```
 */
export interface Story {
  // Notion fields (CSV columns)
  name: string; // Primary key in Notion
  expertise: Expertise; // Required: Determines specialist prompt for this story
  blockers: Blocker[]; // Multi-select in Notion
  description: string;
  effort: Effort;
  epic: string; // Epic name (relation field shows as "Epic Name (URL)" in CSV)
  epicUrl?: string; // Parsed from Epic column in CSV
  priorityOrder: number;
  status: StoryStatus;
  vertical: Vertical;

  // Deprecated fields (for backward compatibility)
  /** @deprecated Use expertise instead */
  assignedAgent?: AssignedAgent;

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

export const EffortDescriptions: Record<NonNullable<Effort>, string> & { null: null } = {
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

export function isValidExpertise(value: string): value is Expertise {
  return ['backend', 'frontend', 'fullstack', 'quality', 'product'].includes(value);
}

/**
 * @deprecated Use isValidExpertise instead
 */
export function isValidAssignedAgent(value: string | null): value is AssignedAgent {
  return value === null || ['backend-architect', 'frontend-architect', 'code-reviewer', 'general-purpose'].includes(value);
}

/**
 * Maps old assignedAgent values to new expertise values
 * Used for backward compatibility with existing epic JSON files
 */
export function mapAgentToExpertise(agent: AssignedAgent): Expertise {
  const mapping: Record<NonNullable<AssignedAgent>, Expertise> = {
    'backend-architect': 'backend',
    'frontend-architect': 'frontend',
    'code-reviewer': 'quality',
    'general-purpose': 'fullstack',
  };
  return agent ? mapping[agent] : 'fullstack';
}

/**
 * Gets expertise for a story, handling both old and new formats
 * Prefers new expertise field, falls back to mapping old assignedAgent field
 */
export function getStoryExpertise(story: Story): Expertise {
  if (story.expertise) {
    return story.expertise;
  }
  if (story.assignedAgent) {
    return mapAgentToExpertise(story.assignedAgent);
  }
  return 'fullstack'; // Default fallback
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
