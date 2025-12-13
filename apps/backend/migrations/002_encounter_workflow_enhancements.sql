-- Migration 002: Encounter Workflow Enhancements
-- Epic: Encounters V2 - Real-World Clinical Workflow
-- Story: enc2-001-schema-update
--
-- This migration adds support for:
-- 1. New status values for real-world PT workflow (needs_documentation, completed)
-- 2. Documentation tracking (draft/complete/signed, signature timestamp/author)
-- 3. Cancellation tracking (reason, notes, timestamp, author)
-- 4. Amendments for completed encounters (HIPAA-compliant additive corrections)
--
-- Status Flow:
--   planned → arrived → in_progress → needs_documentation → completed
--                                   ↘ completed (if documented during visit)
--   Any non-completed → cancelled
--
-- HIPAA Note: Amendments are ADDITIVE ONLY. Original SOAP content is never modified.
-- Each amendment includes timestamp, author, reason, and content for full audit trail.

-- ============================================================================
-- STEP 1: Update status values in existing records
-- ============================================================================

-- Rename 'in-progress' to 'in_progress' for consistency
UPDATE encounters
SET status = 'in_progress'
WHERE status = 'in-progress';

-- Rename 'finished' to 'completed' for clarity
UPDATE encounters
SET status = 'completed'
WHERE status = 'finished';

-- ============================================================================
-- STEP 2: Add documentation tracking fields
-- ============================================================================

-- Documentation status tracks the state of SOAP notes
-- draft: Notes being written (default for in_progress encounters)
-- complete: All SOAP sections filled but not yet signed
-- signed: Legally signed, SOAP becomes read-only
ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS documentation_status VARCHAR(20) DEFAULT 'draft';

-- Signature tracking for legal compliance
ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS signed_at TIMESTAMPTZ;

ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS signed_by UUID REFERENCES users(id);

-- Add constraint for valid documentation_status values
-- Note: Using CHECK constraint instead of ENUM for easier future modifications
ALTER TABLE encounters
ADD CONSTRAINT chk_documentation_status
CHECK (documentation_status IN ('draft', 'complete', 'signed'));

-- ============================================================================
-- STEP 3: Add cancellation tracking fields
-- ============================================================================

-- Cancellation reason codes for analytics and billing
-- no_show: Patient didn't arrive
-- patient_cancelled: Patient cancelled appointment
-- clinic_cancelled: Clinic cancelled (provider sick, emergency, etc.)
-- patient_left: Patient left without being seen
-- other: Custom reason (see cancellation_notes)
ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(50);

ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS cancellation_notes TEXT;

ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS cancelled_by UUID REFERENCES users(id);

-- Add constraint for valid cancellation_reason values
ALTER TABLE encounters
ADD CONSTRAINT chk_cancellation_reason
CHECK (cancellation_reason IS NULL OR cancellation_reason IN (
  'no_show',
  'patient_cancelled',
  'clinic_cancelled',
  'patient_left',
  'other'
));

-- ============================================================================
-- STEP 4: Add amendments support
-- ============================================================================

-- Amendments are stored as a JSONB array for flexibility
-- Each amendment: {
--   "id": "uuid",           -- Unique ID for this amendment
--   "timestamp": "ISO8601", -- When amendment was added
--   "authorId": "uuid",     -- Who added the amendment
--   "reason": "string",     -- Why (required)
--   "content": "string"     -- The correction/addition (required)
-- }
--
-- Amendments are APPEND-ONLY. Once added, they cannot be modified or deleted.
-- This is required for HIPAA compliance - full audit trail of all changes.
ALTER TABLE encounters
ADD COLUMN IF NOT EXISTS amendments JSONB DEFAULT '[]'::jsonb;

-- ============================================================================
-- STEP 5: Add index for new status value and documentation queries
-- ============================================================================

-- Index for finding encounters needing documentation (end-of-day catch-up)
CREATE INDEX IF NOT EXISTS idx_encounters_needs_documentation
ON encounters(created_by, status)
WHERE status = 'needs_documentation';

-- Index for finding encounters by documentation status
CREATE INDEX IF NOT EXISTS idx_encounters_documentation_status
ON encounters(documentation_status);

-- ============================================================================
-- STEP 6: Update existing encounters to have valid documentation_status
-- ============================================================================

-- Set documentation_status based on current state
UPDATE encounters
SET documentation_status = 'draft'
WHERE documentation_status IS NULL
  AND status IN ('planned', 'arrived', 'in_progress', 'needs_documentation');

UPDATE encounters
SET documentation_status = 'signed'
WHERE documentation_status IS NULL
  AND status = 'completed';

UPDATE encounters
SET documentation_status = 'draft'
WHERE documentation_status IS NULL
  AND status = 'cancelled';

-- ============================================================================
-- STEP 7: Add comments for documentation
-- ============================================================================

COMMENT ON COLUMN encounters.documentation_status IS
  'Status of SOAP documentation: draft (being written), complete (filled but unsigned), signed (legally finalized)';

COMMENT ON COLUMN encounters.signed_at IS
  'Timestamp when documentation was legally signed. Required for completed encounters.';

COMMENT ON COLUMN encounters.signed_by IS
  'User ID of clinician who signed the documentation.';

COMMENT ON COLUMN encounters.cancellation_reason IS
  'Reason code for cancelled encounters: no_show, patient_cancelled, clinic_cancelled, patient_left, other';

COMMENT ON COLUMN encounters.cancellation_notes IS
  'Additional notes explaining cancellation (especially for "other" reason)';

COMMENT ON COLUMN encounters.cancelled_at IS
  'Timestamp when encounter was cancelled';

COMMENT ON COLUMN encounters.cancelled_by IS
  'User ID of staff member who cancelled the encounter';

COMMENT ON COLUMN encounters.amendments IS
  'JSONB array of post-signature amendments. Each: {id, timestamp, authorId, reason, content}. APPEND-ONLY for HIPAA compliance.';

-- ============================================================================
-- Migration Notes
-- ============================================================================
--
-- Status Values After Migration:
--   planned            - Scheduled but not yet started
--   arrived            - Patient checked in, waiting
--   in_progress        - Clinician actively seeing patient
--   needs_documentation - Patient left, notes not yet complete
--   completed          - Fully documented and signed
--   cancelled          - Cancelled with reason
--
-- Breaking Changes:
--   - 'in-progress' renamed to 'in_progress' (hyphen to underscore)
--   - 'finished' renamed to 'completed'
--   - Applications must update any hardcoded status references
--
-- GraphQL Enum Mapping:
--   The GraphQL schema already uses underscores (in_progress), so the resolver
--   enum mapping in enum-resolver.ts handles DB→GraphQL conversion.
--
-- Rollback Note:
--   This migration is NOT reversible. The status value changes would require
--   careful data migration to restore 'in-progress' and 'finished'.
