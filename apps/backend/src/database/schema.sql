-- Physio AI Database Schema
-- This file creates all the tables needed for the MVP

-- Enable UUID extension (for generating unique IDs)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (both therapists and patients)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('THERAPIST', 'PATIENT')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Exercises table
CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  instructions TEXT[], -- Array of instruction steps
  camera_angle VARCHAR(50) CHECK (camera_angle IN ('SIDE_VIEW', 'FRONT_VIEW', 'ANGLED_VIEW')),
  setup_instructions TEXT, -- Instructions for camera placement
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Joint angle ranges for exercises
CREATE TABLE IF NOT EXISTS exercise_angles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  joint VARCHAR(100) NOT NULL,
  min_angle DECIMAL(5,2) NOT NULL,
  max_angle DECIMAL(5,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Exercise sessions (when a patient performs an exercise)
CREATE TABLE IF NOT EXISTS exercise_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  rep_count INTEGER NOT NULL,
  average_form_score DECIMAL(5,2) NOT NULL,
  duration INTEGER, -- in seconds
  feedback TEXT[], -- Array of feedback strings
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Joint metrics captured during exercise sessions
CREATE TABLE IF NOT EXISTS joint_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES exercise_sessions(id) ON DELETE CASCADE,
  joint VARCHAR(100) NOT NULL,
  angle DECIMAL(5,2) NOT NULL,
  timestamp BIGINT NOT NULL, -- milliseconds since session start
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON exercise_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_exercise ON exercise_sessions(exercise_id);
CREATE INDEX IF NOT EXISTS idx_sessions_performed_at ON exercise_sessions(performed_at DESC);
CREATE INDEX IF NOT EXISTS idx_joint_metrics_session ON joint_metrics(session_id);

-- ============================================
-- SAMPLE DATA FOR DEVELOPMENT/TESTING ONLY
-- ============================================
-- Note: Remove or comment out when deploying to production
-- Password for all test users: "password"

-- Sample users (therapist and patient for testing)
INSERT INTO users (id, email, password_hash, name, role) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', 'therapist@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Dr. Sarah Johnson', 'THERAPIST'),
  ('550e8400-e29b-41d4-a716-446655440002', 'patient@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'John Doe', 'PATIENT')
ON CONFLICT (email) DO NOTHING;

-- Sample exercise (squat)
INSERT INTO exercises (id, name, description, instructions, camera_angle, setup_instructions) VALUES
  ('550e8400-e29b-41d4-a716-446655440003', 'Squat', 'Basic bodyweight squat exercise',
   ARRAY[
     'Stand with feet shoulder-width apart',
     'Lower your body by bending at the knees and hips',
     'Keep your back straight and chest up',
     'Go down until your thighs are parallel to the floor',
     'Push through your heels to return to starting position'
   ],
   'SIDE_VIEW',
   'Place your phone to your side at hip height, about 6-8 feet away. Make sure your full body is visible from head to toe. Face perpendicular to the camera.')
ON CONFLICT (id) DO NOTHING;

-- Sample exercise angles
INSERT INTO exercise_angles (exercise_id, joint, min_angle, max_angle, description) VALUES
  ('550e8400-e29b-41d4-a716-446655440003', 'knee', 80.00, 100.00, 'Knee angle at bottom of squat'),
  ('550e8400-e29b-41d4-a716-446655440003', 'hip', 70.00, 110.00, 'Hip angle for proper form')
ON CONFLICT DO NOTHING;

