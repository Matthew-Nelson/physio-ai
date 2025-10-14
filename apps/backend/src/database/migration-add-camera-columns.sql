-- Migration: Add camera_angle and setup_instructions columns
-- Run this on production database

-- Add missing columns to exercises table
ALTER TABLE exercises
ADD COLUMN IF NOT EXISTS camera_angle VARCHAR(50) CHECK (camera_angle IN ('SIDE_VIEW', 'FRONT_VIEW', 'ANGLED_VIEW')),
ADD COLUMN IF NOT EXISTS setup_instructions TEXT;

-- Update existing squat exercise with camera instructions
UPDATE exercises
SET camera_angle = 'SIDE_VIEW',
    setup_instructions = 'Place your phone to your side at hip height, about 6-8 feet away. Make sure your full body is visible from head to toe. Face perpendicular to the camera.'
WHERE id = '550e8400-e29b-41d4-a716-446655440003';

-- Verify the changes
SELECT id, name, camera_angle, setup_instructions FROM exercises;

