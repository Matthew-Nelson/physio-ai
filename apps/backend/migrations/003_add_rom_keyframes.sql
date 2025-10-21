-- Migration: Add ROM Keyframes Table
-- Purpose: Store encrypted pose keyframe data for ROM sessions
-- HIPAA: All pose data encrypted client-side before storage

-- Create trigger function for updated_at (if it doesn't exist)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create rom_keyframes table
CREATE TABLE IF NOT EXISTS rom_keyframes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  rom_session_id UUID NOT NULL REFERENCES rom_sessions(id) ON DELETE CASCADE,

  -- Encrypted keyframe data (AES-256-GCM encrypted JSON)
  encrypted_payload JSONB NOT NULL,

  -- Metadata (NOT encrypted - for querying)
  frame_count INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL,
  movement_type VARCHAR(100) NOT NULL,

  -- Summary statistics (NOT encrypted - for display)
  peak_angle DECIMAL(5,2),
  avg_confidence DECIMAL(3,2),
  quality_score VARCHAR(50),  -- EXCELLENT, GOOD, FAIR, POOR

  -- Encryption metadata
  encryption_version VARCHAR(20) NOT NULL DEFAULT 'AES-256-GCM-v1',
  encryption_key_id UUID,  -- Reference to key used (for key rotation)
  iv VARCHAR(255),  -- Initialization vector (if stored separately)

  -- HIPAA audit fields
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_by UUID REFERENCES users(id) ON DELETE RESTRICT
);

-- Indexes for performance
CREATE INDEX idx_rom_keyframes_session_id ON rom_keyframes(rom_session_id);
CREATE INDEX idx_rom_keyframes_organization_id ON rom_keyframes(organization_id);
CREATE INDEX idx_rom_keyframes_movement_type ON rom_keyframes(movement_type);
CREATE INDEX idx_rom_keyframes_created_at ON rom_keyframes(created_at DESC);

-- Trigger to update updated_at
CREATE TRIGGER update_rom_keyframes_updated_at
  BEFORE UPDATE ON rom_keyframes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Comments for documentation
COMMENT ON TABLE rom_keyframes IS 'Stores encrypted pose keyframe data for ROM sessions (HIPAA-compliant)';
COMMENT ON COLUMN rom_keyframes.encrypted_payload IS 'Client-side encrypted JSON containing pose landmarks and angles';
COMMENT ON COLUMN rom_keyframes.peak_angle IS 'Maximum angle reached during movement (for quick display)';
COMMENT ON COLUMN rom_keyframes.quality_score IS 'Overall quality assessment of the capture';

-- Add keyframes reference to rom_sessions table
ALTER TABLE rom_sessions ADD COLUMN IF NOT EXISTS has_keyframes BOOLEAN DEFAULT FALSE;
ALTER TABLE rom_sessions ADD COLUMN IF NOT EXISTS keyframe_count INTEGER DEFAULT 0;

COMMENT ON COLUMN rom_sessions.has_keyframes IS 'Quick check if ROM session has associated keyframe data';
COMMENT ON COLUMN rom_sessions.keyframe_count IS 'Number of frames captured for this session';

