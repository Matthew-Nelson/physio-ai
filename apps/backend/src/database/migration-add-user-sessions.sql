-- Migration to add user_sessions table for JWT token management
-- This fixes the "value too long for type character varying(500)" error

-- Create user_sessions table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL, -- JWT tokens can be quite long
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

-- Add RLS policy for HIPAA compliance
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own sessions
CREATE POLICY user_sessions_user_policy ON user_sessions
  FOR ALL TO authenticated_users
  USING (user_id = current_user_id());

-- RLS Policy: System can access all sessions for cleanup
CREATE POLICY user_sessions_system_policy ON user_sessions
  FOR ALL TO system_role
  USING (true);

-- Clean up expired sessions (optional - can be run periodically)
-- DELETE FROM user_sessions WHERE expires_at < NOW();
