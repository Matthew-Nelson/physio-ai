-- Migration: Remove legacy role column, standardize on primary_role
-- This migration removes the confusing legacy 'role' field and ensures all references use 'primary_role'

-- Step 1: Drop the legacy role column
ALTER TABLE users DROP COLUMN IF EXISTS role;

-- Step 2: Ensure primary_role has proper constraints
ALTER TABLE users ALTER COLUMN primary_role SET NOT NULL;

-- Step 3: Add any missing indexes on primary_role if needed
CREATE INDEX IF NOT EXISTS idx_users_primary_role ON users(primary_role);

-- Step 4: Verify the constraint is properly set
-- (This will fail if there are any NULL values in primary_role)
-- ALTER TABLE users ADD CONSTRAINT users_primary_role_not_null CHECK (primary_role IS NOT NULL);
