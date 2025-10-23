# Exercise Prescription Schema for MVP

**Date**: October 19, 2025  
**Context**: Adding exercise prescription to MVP  
**Strategy**: Add 3 new tables without modifying existing 5 tables

---

## 🎯 **New Tables Needed**

### **1. Exercises Library**

```sql
CREATE TABLE exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Exercise details
  name VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- Media
  video_url TEXT,
  thumbnail_url TEXT,
  demo_image_urls TEXT[], -- Array of image URLs
  
  -- Instructions
  instructions TEXT NOT NULL,
  
  -- Categorization
  body_part VARCHAR(50) NOT NULL, -- 'knee', 'shoulder', 'hip', 'ankle', 'elbow', 'back', 'neck'
  exercise_type VARCHAR(50), -- 'stretching', 'strengthening', 'balance', 'rom', 'cardiovascular'
  difficulty_level VARCHAR(20), -- 'beginner', 'intermediate', 'advanced'
  
  -- Equipment
  equipment_needed TEXT[], -- ['resistance_band', 'chair', 'wall', 'none']
  
  -- Defaults (clinician can override when prescribing)
  default_sets INTEGER,
  default_reps INTEGER,
  default_duration_seconds INTEGER,
  default_frequency VARCHAR(100), -- '2x per day', '3x per week'
  
  -- Search/filtering
  tags TEXT[], -- ['acl_rehab', 'post_op', 'geriatric', etc.]
  
  -- Ownership (org-specific or shared library)
  organization_id UUID REFERENCES organizations(id), -- NULL = shared library
  is_public BOOLEAN DEFAULT false, -- Can other orgs see it?
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id)
);

CREATE INDEX idx_exercises_body_part ON exercises(body_part);
CREATE INDEX idx_exercises_org ON exercises(organization_id);
CREATE INDEX idx_exercises_public ON exercises(is_public) WHERE is_public = true;
CREATE INDEX idx_exercises_tags ON exercises USING GIN(tags); -- For tag searching
```

**Seed Data Strategy:**
- Ship with 50-100 common exercises in "shared library" (`organization_id = NULL`, `is_public = true`)
- Clinics can create custom exercises
- Eventually: marketplace where clinics share exercises

---

### **2. Exercise Prescriptions (Assigned to Patients)**

```sql
CREATE TABLE exercise_prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Who and what
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id),
  clinician_id UUID NOT NULL REFERENCES users(id),
  
  -- Prescription details (overrides exercise defaults)
  sets INTEGER NOT NULL,
  reps INTEGER,
  duration_seconds INTEGER,
  frequency VARCHAR(100) NOT NULL, -- '3x per day', '2x per week', 'daily'
  
  -- Schedule
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE, -- NULL = indefinite
  
  -- Instructions
  special_instructions TEXT,
  precautions TEXT, -- 'Stop if pain exceeds 4/10', etc.
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  discontinued_reason TEXT, -- If made inactive, why?
  discontinued_at TIMESTAMP,
  discontinued_by UUID REFERENCES users(id),
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id),
  organization_id UUID NOT NULL REFERENCES organizations(id)
);

CREATE INDEX idx_prescriptions_patient ON exercise_prescriptions(patient_id);
CREATE INDEX idx_prescriptions_active ON exercise_prescriptions(patient_id, is_active) WHERE is_active = true;
CREATE INDEX idx_prescriptions_clinician ON exercise_prescriptions(clinician_id);
CREATE INDEX idx_prescriptions_org ON exercise_prescriptions(organization_id);
CREATE INDEX idx_prescriptions_dates ON exercise_prescriptions(start_date, end_date);
```

---

### **3. Exercise Logs (Patient Compliance - Phase 2)**

**Note:** This table is for Phase 2 when patients log completion. Include in schema now for easier migration later.

```sql
CREATE TABLE exercise_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- What was done
  prescription_id UUID NOT NULL REFERENCES exercise_prescriptions(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  
  -- When
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  scheduled_date DATE, -- Which day was it supposed to be done?
  
  -- How much
  sets_completed INTEGER,
  reps_completed INTEGER,
  duration_seconds INTEGER,
  
  -- Feedback (optional)
  pain_level INTEGER CHECK (pain_level BETWEEN 0 AND 10),
  difficulty_level INTEGER CHECK (difficulty_level BETWEEN 1 AND 5), -- 1=very easy, 5=very hard
  notes TEXT,
  
  -- Video upload (Phase 3 - ML analysis)
  video_url TEXT,
  video_analysis JSONB, -- ML analysis results
  
  -- Logged by
  logged_by UUID NOT NULL REFERENCES users(id), -- Patient or clinician
  
  -- Audit
  organization_id UUID NOT NULL REFERENCES organizations(id)
);

CREATE INDEX idx_logs_prescription ON exercise_logs(prescription_id);
CREATE INDEX idx_logs_patient ON exercise_logs(patient_id, completed_at DESC);
CREATE INDEX idx_logs_date ON exercise_logs(scheduled_date);
CREATE INDEX idx_logs_org ON exercise_logs(organization_id);
```

---

## 📋 **Migration Strategy**

### **Option 1: Add to Existing Migration (Recommended)**

Add these 3 tables to `001_fresh_mvp_schema.sql` so MVP includes exercises from the start.

**Pros:**
- ✅ Single migration
- ✅ Fresh databases get everything
- ✅ Cleaner history

**Cons:**
- ⚠️ Need to re-run migration locally
- ⚠️ Need to re-generate mock data

---

### **Option 2: Create New Migration**

Create `002_add_exercise_prescription.sql` as a separate migration.

**Pros:**
- ✅ Doesn't break existing data
- ✅ Can run incrementally

**Cons:**
- ❌ More complex migration runner logic
- ❌ Need versioning system

**For MVP, use Option 1** (you have no production data yet).

---

## 🎯 **Updated Mock Data Generator**

Add to `scripts/generate-mvp-mock-data.js`:

```javascript
// After creating patients...

// 5. Create Exercise Library
console.log('5/7 Creating exercise library...');

const exercises = [
  {
    name: 'Straight Leg Raises',
    description: 'Strengthen quadriceps while lying down',
    body_part: 'knee',
    exercise_type: 'strengthening',
    difficulty_level: 'beginner',
    instructions: '1. Lie on back\n2. Keep one leg bent, other straight\n3. Lift straight leg 6-12 inches\n4. Hold 3-5 seconds\n5. Lower slowly',
    default_sets: 3,
    default_reps: 10,
    default_frequency: '2x per day',
    equipment_needed: ['none'],
    tags: ['acl_rehab', 'post_op', 'knee_pain'],
    is_public: true
  },
  {
    name: 'Pendulum Exercise',
    description: 'Gentle shoulder mobilization',
    body_part: 'shoulder',
    exercise_type: 'rom',
    difficulty_level: 'beginner',
    instructions: '1. Lean forward, support with good arm\n2. Let affected arm hang freely\n3. Make small circles\n4. 10 circles each direction',
    default_sets: 2,
    default_reps: 10,
    default_frequency: '3x per day',
    equipment_needed: ['table', 'chair'],
    tags: ['frozen_shoulder', 'rotator_cuff', 'post_op'],
    is_public: true
  },
  {
    name: 'Hip Bridges',
    description: 'Strengthen glutes and hamstrings',
    body_part: 'hip',
    exercise_type: 'strengthening',
    difficulty_level: 'beginner',
    instructions: '1. Lie on back, knees bent\n2. Lift hips toward ceiling\n3. Squeeze glutes at top\n4. Hold 3 seconds\n5. Lower slowly',
    default_sets: 3,
    default_reps: 12,
    default_frequency: '2x per day',
    equipment_needed: ['none'],
    tags: ['hip_replacement', 'low_back_pain', 'post_op'],
    is_public: true
  }
];

for (const ex of exercises) {
  await client.query(`
    INSERT INTO exercises (
      name, description, body_part, exercise_type, difficulty_level,
      instructions, default_sets, default_reps, default_frequency,
      equipment_needed, tags, is_public, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
  `, [
    ex.name, ex.description, ex.body_part, ex.exercise_type, ex.difficulty_level,
    ex.instructions, ex.default_sets, ex.default_reps, ex.default_frequency,
    ex.equipment_needed, ex.tags, ex.is_public, clinician.id
  ]);
}

console.log(`   ✅ Created ${exercises.length} exercises`);

// 6. Create Exercise Prescriptions
console.log('6/7 Creating exercise prescriptions...');

// Get exercise IDs
const exerciseResult = await client.query('SELECT id, name FROM exercises');
const exerciseMap = {};
exerciseResult.rows.forEach(row => {
  exerciseMap[row.name] = row.id;
});

// Prescribe to Jane (knee patient)
await client.query(`
  INSERT INTO exercise_prescriptions (
    patient_id, exercise_id, clinician_id,
    sets, reps, frequency, start_date,
    special_instructions, is_active,
    created_by, organization_id
  ) VALUES ($1, $2, $3, 3, 10, '2x per day', CURRENT_DATE, $4, true, $3, $5)
`, [
  patientIds[0], // Jane
  exerciseMap['Straight Leg Raises'],
  clinician.id,
  'Progress to resistance band when able to complete 3 sets easily',
  orgId
]);

// Prescribe to Robert (shoulder patient)
await client.query(`
  INSERT INTO exercise_prescriptions (
    patient_id, exercise_id, clinician_id,
    sets, reps, frequency, start_date,
    precautions, is_active,
    created_by, organization_id
  ) VALUES ($1, $2, $3, 2, 10, '3x per day', CURRENT_DATE, $4, true, $3, $5)
`, [
  patientIds[1], // Robert
  exerciseMap['Pendulum Exercise'],
  clinician.id,
  'Stop if pain exceeds 4/10',
  orgId
]);

// Prescribe to Maria (hip patient)
await client.query(`
  INSERT INTO exercise_prescriptions (
    patient_id, exercise_id, clinician_id,
    sets, reps, frequency, start_date,
    is_active, created_by, organization_id
  ) VALUES ($1, $2, $3, 3, 12, '2x per day', CURRENT_DATE, true, $3, $4)
`, [
  patientIds[2], // Maria
  exerciseMap['Hip Bridges'],
  clinician.id,
  orgId
]);

console.log('   ✅ Created 3 exercise prescriptions');
```

---

## ✅ **Summary**

**Add 3 tables:**
1. `exercises` - Library of exercises (shared + custom)
2. `exercise_prescriptions` - What's assigned to each patient
3. `exercise_logs` - Patient compliance (Phase 2, but include schema now)

**Total tables:** 8 (was 5, now 8)

**Migration approach:** Add to existing `001_fresh_mvp_schema.sql`

**Next steps:**
1. Update migration SQL
2. Update mock data generator
3. Re-run migration locally
4. Test with your backend

**Want me to update the migration file now?** 🚀

