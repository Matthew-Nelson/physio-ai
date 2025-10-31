-- ============================================
-- Bootstrap Migration Tracking for Production
-- ============================================
-- PURPOSE: Tell the migration system that migrations 001-005 are already applied
-- USE CASE: Your production database was created WITHOUT migration tracking,
--           and you need to prevent re-running destructive migrations (esp. 001)
--
-- SAFETY: This script is idempotent - safe to run multiple times
-- ============================================

-- Create the migration tracking table
CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) UNIQUE NOT NULL,
  checksum VARCHAR(64) NOT NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  execution_time_ms INTEGER NOT NULL,
  applied_by VARCHAR(255) DEFAULT 'system'
);

CREATE INDEX IF NOT EXISTS idx_schema_migrations_filename ON schema_migrations(filename);
CREATE INDEX IF NOT EXISTS idx_schema_migrations_applied_at ON schema_migrations(applied_at DESC);

-- Mark migrations as already applied
-- NOTE: Checksums MUST match the actual migration files, or warnings will appear
-- These checksums are from your local migration files as of 2025-10-30
INSERT INTO schema_migrations (filename, checksum, applied_at, execution_time_ms, applied_by)
VALUES
  ('001_fresh_mvp_schema.sql', '5c7c6b27...', NOW() - INTERVAL '1 hour', 36, 'manual_bootstrap'),
  ('002_add_cases_table.sql', 'fb5b17f1...', NOW() - INTERVAL '1 hour', 6, 'manual_bootstrap'),
  ('003_add_rom_keyframes.sql', '421fa15d...', NOW() - INTERVAL '1 hour', 3, 'manual_bootstrap'),
  ('004_add_exercise_prescription.sql', '55b6b815...', NOW() - INTERVAL '1 hour', 12, 'manual_bootstrap'),
  ('005_add_performance_indexes.sql', '5ec4979f...', NOW() - INTERVAL '1 hour', 26, 'manual_bootstrap')
ON CONFLICT (filename) DO NOTHING;  -- Don't duplicate if already exists

-- Verify the bootstrap
SELECT
  filename,
  applied_at,
  applied_by,
  LEFT(checksum, 8) || '...' as checksum_preview
FROM schema_migrations
ORDER BY applied_at;
