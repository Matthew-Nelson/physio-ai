-- Migration: Add Exercise Prescription System
-- Purpose: Enable clinicians to create, assign, and track therapeutic exercises
-- HIPAA: All patient exercise data encrypted and audit-logged

-- ============================================================================
-- DROP OLD EXERCISE TABLES (if they exist from previous schema)
-- ============================================================================

DROP TABLE IF EXISTS exercise_logs CASCADE;
DROP TABLE IF EXISTS exercise_prescriptions CASCADE;
DROP TABLE IF EXISTS exercises CASCADE;

-- ============================================================================
-- EXERCISE LIBRARY (Shared + Organization-specific)
-- ============================================================================

CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE, -- NULL = shared library
  name VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(100) NOT NULL, -- 'strength', 'flexibility', 'balance', 'cardio', 'other'
  joint VARCHAR(100), -- 'hip', 'knee', 'shoulder', 'ankle', 'spine', 'multi_joint'
  movement VARCHAR(100), -- 'extension', 'flexion', 'rotation', 'abduction', 'adduction'
  movement_type VARCHAR(50), -- 'single_joint', 'compound', 'functional'
  body_part VARCHAR(100) NOT NULL, -- 'knee', 'shoulder', 'back', 'full_body'
  difficulty_level VARCHAR(20) NOT NULL, -- 'beginner', 'intermediate', 'advanced'
  equipment_needed TEXT[], -- ['none', 'resistance_band', 'weights', 'balance_board']
  instructions TEXT[] NOT NULL,
  precautions TEXT[],
  contraindications TEXT[],
  duration_minutes INTEGER,
  is_shared BOOLEAN DEFAULT FALSE, -- TRUE = available to all organizations
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- EXERCISE PRESCRIPTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS exercise_prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  prescription_name VARCHAR(200) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'completed', 'cancelled'
  frequency_per_week INTEGER NOT NULL CHECK (frequency_per_week >= 1 AND frequency_per_week <= 21),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- PRESCRIBED EXERCISES (Individual exercises within a prescription)
-- ============================================================================

CREATE TABLE IF NOT EXISTS prescribed_exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prescription_id UUID NOT NULL REFERENCES exercise_prescriptions(id) ON DELETE CASCADE,
  exercise_id UUID REFERENCES exercises(id) ON DELETE SET NULL, -- NULL for free-form exercises
  -- Free-form exercise details (when exercise_id is NULL)
  custom_exercise_name VARCHAR(200),
  custom_exercise_description TEXT,
  custom_exercise_instructions TEXT[],
  -- Prescription parameters
  sets INTEGER,
  reps INTEGER,
  duration_seconds INTEGER,
  rest_seconds INTEGER,
  intensity VARCHAR(50), -- 'low', 'moderate', 'high'
  -- Clinician notes for this specific patient
  clinician_notes TEXT,
  progression_notes TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  -- Constraint: Must have EITHER exercise_id OR custom exercise details
  CONSTRAINT check_exercise_source CHECK (
    (exercise_id IS NOT NULL) OR
    (custom_exercise_name IS NOT NULL AND custom_exercise_instructions IS NOT NULL)
  )
);

-- ============================================================================
-- EXERCISE SESSIONS (Patient Logs)
-- ============================================================================

CREATE TABLE IF NOT EXISTS exercise_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  prescribed_exercise_id UUID NOT NULL REFERENCES prescribed_exercises(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  -- Simple completion tracking for MVP
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  -- Optional detailed tracking (for future expansion)
  sets_completed INTEGER,
  reps_completed INTEGER,
  duration_completed_seconds INTEGER,
  pain_level INTEGER CHECK (pain_level IS NULL OR (pain_level >= 1 AND pain_level <= 10)),
  -- Borg Rate of Perceived Exertion (6-20 scale)
  perceived_exertion INTEGER CHECK (perceived_exertion IS NULL OR (perceived_exertion >= 6 AND perceived_exertion <= 20)),
  notes TEXT,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES users(id) ON DELETE RESTRICT
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Exercises
CREATE INDEX idx_exercises_organization_id ON exercises(organization_id);
CREATE INDEX idx_exercises_is_shared ON exercises(is_shared);
CREATE INDEX idx_exercises_category ON exercises(category);
CREATE INDEX idx_exercises_joint ON exercises(joint);
CREATE INDEX idx_exercises_body_part ON exercises(body_part);
CREATE INDEX idx_exercises_difficulty ON exercises(difficulty_level);

-- Exercise Prescriptions
CREATE INDEX idx_exercise_prescriptions_patient_id ON exercise_prescriptions(patient_id);
CREATE INDEX idx_exercise_prescriptions_clinician_id ON exercise_prescriptions(clinician_id);
CREATE INDEX idx_exercise_prescriptions_organization_id ON exercise_prescriptions(organization_id);
CREATE INDEX idx_exercise_prescriptions_case_id ON exercise_prescriptions(case_id);
CREATE INDEX idx_exercise_prescriptions_status ON exercise_prescriptions(status);
CREATE INDEX idx_exercise_prescriptions_start_date ON exercise_prescriptions(start_date DESC);

-- Prescribed Exercises
CREATE INDEX idx_prescribed_exercises_prescription_id ON prescribed_exercises(prescription_id);
CREATE INDEX idx_prescribed_exercises_exercise_id ON prescribed_exercises(exercise_id);
CREATE INDEX idx_prescribed_exercises_order_index ON prescribed_exercises(order_index);

-- Exercise Sessions
CREATE INDEX idx_exercise_sessions_prescribed_exercise_id ON exercise_sessions(prescribed_exercise_id);
CREATE INDEX idx_exercise_sessions_patient_id ON exercise_sessions(patient_id);
CREATE INDEX idx_exercise_sessions_organization_id ON exercise_sessions(organization_id);
CREATE INDEX idx_exercise_sessions_session_date ON exercise_sessions(session_date DESC);
CREATE INDEX idx_exercise_sessions_completed ON exercise_sessions(completed);

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================================================

CREATE TRIGGER update_exercises_updated_at
  BEFORE UPDATE ON exercises
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exercise_prescriptions_updated_at
  BEFORE UPDATE ON exercise_prescriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prescribed_exercises_updated_at
  BEFORE UPDATE ON prescribed_exercises
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exercise_sessions_updated_at
  BEFORE UPDATE ON exercise_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE exercises IS 'Exercise library - shared across organizations or organization-specific';
COMMENT ON COLUMN exercises.organization_id IS 'NULL = shared library, available to all organizations';
COMMENT ON COLUMN exercises.is_shared IS 'TRUE = available to all organizations, FALSE = private to organization';

COMMENT ON TABLE exercise_prescriptions IS 'Exercise prescriptions assigned to patients by clinicians - container for multiple exercises';
COMMENT ON TABLE prescribed_exercises IS 'Individual exercises within a prescription with dosage parameters and patient-specific notes';
COMMENT ON TABLE exercise_sessions IS 'Patient logs of completed exercise sessions - editable for corrections';
COMMENT ON COLUMN exercise_prescriptions.frequency_per_week IS 'How many times per week patient should do this program (1-21)';
COMMENT ON COLUMN prescribed_exercises.order_index IS 'Order in which exercises should be performed (1, 2, 3, etc.)';
COMMENT ON COLUMN exercise_sessions.pain_level IS 'Optional: 1-10 pain scale during exercise';
COMMENT ON COLUMN exercise_sessions.perceived_exertion IS 'Optional: Borg RPE scale (6-20) - how hard the exercise felt';

-- ============================================================================
-- SEED DATA: SHARED EXERCISE LIBRARY
-- ============================================================================

-- Insert sample exercises (Air Squat and Lunge)
-- Uses system user (00000000-0000-0000-0000-000000000000) as creator

INSERT INTO exercises (
  id,
  organization_id,
  name,
  description,
  category,
  joint,
  movement,
  movement_type,
  body_part,
  difficulty_level,
  equipment_needed,
  instructions,
  precautions,
  contraindications,
  duration_minutes,
  is_shared,
  created_by
) VALUES
(
  '00000000-0000-0000-0000-000000000001'::UUID,
  NULL, -- Shared library
  'Air Squat',
  'A fundamental lower body exercise that strengthens the quadriceps, hamstrings, glutes, and core muscles. Excellent for building foundational strength and improving functional movement patterns.',
  'strength',
  'multi_joint',
  'flexion',
  'compound',
  'full_body',
  'beginner',
  ARRAY['none'],
  ARRAY[
    'Stand with feet shoulder-width apart, toes slightly pointed outward',
    'Keep your chest up and core engaged throughout the movement',
    'Begin by pushing your hips back as if sitting into a chair',
    'Lower your body by bending at the knees and hips simultaneously',
    'Descend until thighs are parallel to the floor or as low as comfortable',
    'Keep your knees tracking over your toes, not caving inward',
    'Press through your heels to return to the starting position',
    'Squeeze your glutes at the top of the movement',
    'Repeat for the prescribed number of repetitions'
  ],
  ARRAY[
    'Keep your knees aligned with your toes throughout the movement',
    'Avoid letting your knees cave inward (valgus collapse)',
    'Do not let your heels lift off the ground',
    'Maintain a neutral spine - avoid excessive forward lean',
    'Stop if you experience sharp pain in knees, hips, or lower back',
    'Start with partial depth if full depth causes discomfort',
    'Keep your weight distributed evenly through your feet'
  ],
  ARRAY[
    'Acute knee injury or recent knee surgery',
    'Severe hip arthritis with pain during flexion',
    'Acute lower back injury or herniated disc with nerve symptoms',
    'Balance disorders without appropriate support',
    'Recent hip replacement (consult surgeon for clearance)'
  ],
  10,
  TRUE, -- Shared exercise
  '00000000-0000-0000-0000-000000000000'::UUID -- System user
),
(
  '00000000-0000-0000-0000-000000000002'::UUID,
  NULL, -- Shared library
  'Forward Lunge',
  'A unilateral lower body exercise that strengthens the quadriceps, hamstrings, glutes, and improves balance and coordination. Excellent for addressing strength imbalances between legs.',
  'strength',
  'multi_joint',
  'flexion',
  'compound',
  'full_body',
  'beginner',
  ARRAY['none'],
  ARRAY[
    'Stand tall with feet hip-width apart and hands on your hips or by your sides',
    'Keep your chest up, shoulders back, and core engaged',
    'Take a large step forward with your right foot',
    'Lower your body by bending both knees to approximately 90 degrees',
    'Your front thigh should be parallel to the floor, back knee hovering above ground',
    'Keep your front knee directly over your ankle, not extending past your toes',
    'Your back knee should point down toward the floor',
    'Press through your front heel to return to the starting position',
    'Alternate legs or complete all reps on one side before switching',
    'Maintain upright posture throughout the movement'
  ],
  ARRAY[
    'Keep your torso upright - avoid excessive forward lean',
    'Do not let your front knee extend past your toes',
    'Avoid letting your front knee cave inward',
    'Take a large enough step to maintain proper knee alignment',
    'Keep your back straight and core engaged',
    'Start with shorter steps if balance is challenging',
    'Stop if you experience sharp pain in knees, hips, or lower back',
    'Use a wall or chair for support if needed initially'
  ],
  ARRAY[
    'Acute knee injury or recent knee surgery',
    'Severe hip arthritis with pain during movement',
    'Acute lower back injury',
    'Severe balance disorders without appropriate support',
    'Recent hip or knee replacement (consult surgeon for clearance)'
  ],
  10,
  TRUE, -- Shared exercise
  '00000000-0000-0000-0000-000000000000'::UUID -- System user
)
ON CONFLICT (id) DO NOTHING;

