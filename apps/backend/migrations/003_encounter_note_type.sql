-- Migration 003: Add Note Type to Encounters
-- Epic: Encounters V3 - Note-Centric Clinical Documentation
-- Story: enc3-001-note-type-schema
--
-- This migration adds support for note types to classify documentation:
-- - initial_evaluation: First visit, comprehensive evaluation
-- - daily_note: Standard treatment session (default)
-- - progress_note: Periodic re-evaluation (Medicare: every 10 visits)
-- - re_evaluation: Formal re-assessment
-- - discharge_summary: Final note when closing a case
--
-- Note: We keep this simple for MVP - no automatic Medicare tracking.

-- ============================================================================
-- STEP 1: Add note_type column
-- ============================================================================

ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS note_type VARCHAR(50) DEFAULT 'daily_note';

-- ============================================================================
-- STEP 2: Add constraint for valid note_type values
-- ============================================================================

ALTER TABLE encounters
ADD CONSTRAINT chk_note_type
CHECK (note_type IN (
  'initial_evaluation',
  'daily_note',
  'progress_note',
  're_evaluation',
  'discharge_summary'
));

-- ============================================================================
-- STEP 3: Add index for note_type queries
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_encounters_note_type
ON encounters(note_type);

-- ============================================================================
-- STEP 4: Add comment for documentation
-- ============================================================================

COMMENT ON COLUMN encounters.note_type IS
  'Documentation type: initial_evaluation, daily_note (default), progress_note, re_evaluation, discharge_summary';

-- ============================================================================
-- Migration Notes
-- ============================================================================
--
-- Note Types and Their Purpose:
--   initial_evaluation - First visit, establishes baseline, goals, plan of care
--   daily_note         - Standard treatment session documentation (default)
--   progress_note      - Re-evaluation progress (Medicare requires every 10 visits)
--   re_evaluation      - Formal functional re-assessment
--   discharge_summary  - Final note when closing case, outcomes summary
--
-- Design Decision (enc3 v3):
--   Keep simple for MVP. No automatic Medicare tracking or note type
--   suggestions. Just a dropdown for clinician to select.
--
