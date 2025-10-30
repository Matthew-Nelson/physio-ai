# Exercise Prescription

## 🎯 **Feature Overview**

Comprehensive exercise prescription system for creating, assigning, and tracking therapeutic exercises with video demonstrations, progress monitoring, and adherence tracking.

## 🏗️ **Technical Architecture**

### **Frontend Components**
- **Exercise Library** (`apps/clinician-web/src/components/exercises/`)
  - Exercise catalog and search
  - Video demonstration player
  - Prescription creation interface
  - Progress tracking dashboard

### **Backend Services**
- **Exercise Service** (`apps/backend/src/services/exercise-service.ts`)
  - Exercise CRUD operations
  - Prescription management
  - Progress tracking
  - Adherence analytics

### **Database Schema**
```sql
-- Exercise Library (Shared + Organization-specific)
CREATE TABLE exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id), -- NULL = shared library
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
  -- Note: No video/image storage for MVP - text-based only
  duration_minutes INTEGER,
  is_shared BOOLEAN DEFAULT FALSE, -- TRUE = available to all organizations
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Exercise Prescriptions
CREATE TABLE exercise_prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  clinician_id UUID NOT NULL REFERENCES users(id),
  treatment_plan_id UUID REFERENCES treatment_plans(id),
  prescription_name VARCHAR(200) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'completed', 'cancelled'
  frequency_per_week INTEGER NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Prescribed Exercises
CREATE TABLE prescribed_exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prescription_id UUID NOT NULL REFERENCES exercise_prescriptions(id),
  exercise_id UUID REFERENCES exercises(id), -- NULL for free-form exercises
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
  clinician_notes TEXT, -- "try and keep your feet pointed in like we talked about on tuesday!"
  progression_notes TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Exercise Sessions (Patient Logs)
CREATE TABLE exercise_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prescribed_exercise_id UUID NOT NULL REFERENCES prescribed_exercises(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  session_date DATE NOT NULL,
  -- Simple completion tracking for MVP
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  -- Optional detailed tracking (for future expansion)
  sets_completed INTEGER,
  reps_completed INTEGER,
  duration_completed_seconds INTEGER,
  pain_level INTEGER CHECK (pain_level >= 1 AND pain_level <= 10),
  -- Borg Rate of Perceived Exertion (6-20 scale)
  perceived_exertion INTEGER CHECK (perceived_exertion >= 6 AND perceived_exertion <= 20),
  notes TEXT,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Exercise Progress
CREATE TABLE exercise_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prescribed_exercise_id UUID NOT NULL REFERENCES prescribed_exercises(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  week_number INTEGER NOT NULL,
  adherence_percentage DECIMAL(5,2) NOT NULL,
  average_pain_level DECIMAL(3,1),
  average_perceived_exertion DECIMAL(3,1), -- Borg RPE scale
  improvements_noted TEXT[],
  concerns_raised TEXT[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 📊 **Key Features**

### **Exercise Library**

#### **Shared vs. Organization Libraries**
- **Shared Library** - Available to all organizations (curated by Physio AI)
- **Organization Library** - Custom exercises created by clinic staff
- **Hybrid Approach** - Clinicians can use both shared and custom exercises

#### **Exercise Categories**
- **Strength Training** - Resistance and weight-bearing exercises
- **Flexibility** - Stretching and range of motion exercises
- **Balance & Coordination** - Stability and proprioception exercises
- **Cardiovascular** - Aerobic and endurance exercises
- **Functional** - Daily activity simulation exercises
- **Other** - Custom categories for unique exercises

#### **Exercise Classification System**
- **Joint** - hip, knee, shoulder, ankle, spine, multi_joint
- **Movement** - extension, flexion, rotation, abduction, adduction
- **Movement Type** - single_joint, compound, functional
- **Body Part** - Specific anatomical regions
- **Difficulty Level** - beginner, intermediate, advanced

#### **Exercise Details (Text-Based for MVP)**
- **Step-by-Step Instructions** - Clear, written instructions
- **Equipment Requirements** - What patients need
- **Safety Precautions** - Important safety information
- **Contraindications** - When not to perform exercise
- **Duration Guidelines** - Suggested time per exercise

#### **Search & Filtering**
- **Joint & Movement** - Filter by specific joint and movement pattern
- **Movement Type** - Single joint vs. compound exercises
- **Body Part** - Filter by affected body area
- **Difficulty Level** - Beginner to advanced
- **Equipment** - Filter by available equipment
- **Category** - Exercise type filtering
- **Keywords** - Text search functionality
- **Library Source** - Shared vs. organization-specific

### **Prescription Management**

#### **Prescription Creation**
- **Exercise Selection** - Choose from shared library, organization library, or create free-form
- **Free-Form Exercises** - Clinicians can create custom exercises on-the-fly
- **Dosage Setting** - Sets, reps, duration, frequency (optional for MVP)
- **Patient-Specific Notes** - Custom instructions for individual patients
- **Progression Planning** - How to advance difficulty
- **Follow-up Schedule** - When to reassess

#### **Flexible Exercise Assignment**
- **Library Exercises** - Select from curated exercise database
- **Custom Exercises** - Create unique exercises for specific patient needs
- **Hybrid Approach** - Mix library and custom exercises in same prescription
- **Clinician Notes** - Add personalized instructions per patient
  - Example: "Try and keep your feet pointed in like we talked about on Tuesday!"
  - Example: "Focus on the eccentric phase - count to 3 on the way down"
  - Example: "Stop if you feel any sharp pain in your lower back"

#### **Future Enhancement: Prescription Templates**
- **Condition-Specific** - Pre-built for common conditions (Future Phase)
- **Recovery Phase** - Acute, subacute, chronic phases (Future Phase)
- **Patient Population** - Age and ability-specific templates (Future Phase)
- **Custom Templates** - Clinician-created templates (Future Phase)

### **Progress Tracking**

#### **Patient Logging (Simplified for MVP)**
- **Session Recording** - Simple completed/not completed tracking
- **Pain Assessment** - 1-10 pain scale
- **Perceived Exertion** - Borg Rate of Perceived Exertion (6-20 scale)
- **Notes** - Patient feedback and observations
- **Future Enhancement** - Photo/video progress documentation (not in MVP)

#### **Adherence Analytics**
- **Completion Rates** - Percentage of prescribed exercises completed
- **Consistency Tracking** - Regular exercise performance
- **Progress Trends** - Improvement over time
- **Pain & Exertion Trends** - Track pain and effort levels over time

## 🔒 **HIPAA Compliance**

### **Data Protection**
- **Encryption** - All exercise data encrypted at rest
- **Access Controls** - Role-based access to patient exercises
- **Audit Logging** - All exercise access and modifications logged
- **Data Minimization** - Only necessary exercise data stored

### **Media Security (Future State)**
- **Text-Based MVP** - No patient videos/images in initial phases
- **Exercise Library Media** - Future enhancement for demonstration videos
- **Patient Progress Media** - Future enhancement for progress documentation
- **Security Requirements** - When implemented, will follow same security standards as document storage

## 🚀 **Implementation Phases**

### **Phase 1: Basic Prescription (MVP)**
- **Shared Exercise Library** - Curated exercises available to all organizations
- **Free-Form Exercise Creation** - Clinicians can create custom exercises
- **Simple Prescription Creation** - Mix library and custom exercises
- **Patient-Specific Notes** - Personalized instructions per patient
- **Basic Patient Logging** - Completed/not completed tracking
- **Borg RPE Scale** - Rate of perceived exertion (6-20)
- **Pain Assessment** - 1-10 pain scale
- **Text-Based Instructions** - No videos/images in MVP

### **Phase 2: Organization Libraries (3-6 months)**
- **Custom Exercise Libraries** - Organization-specific exercise collections
- **Exercise Sharing** - Share custom exercises within organization
- **Advanced Filtering** - Joint, movement, and movement type filters
- **Enhanced Analytics** - Detailed adherence and progress tracking
- **Mobile App Integration** - Patient mobile interface

### **Phase 3: Media & Templates (6-12 months)**
- **Exercise Demonstration Videos** - Professional exercise videos in library
- **Prescription Templates** - Pre-built exercise programs
- **Advanced Progress Tracking** - Sets, reps, weights tracking
- **Photo/Video Progress** - Patient progress documentation

### **Phase 4: AI Enhancement (12+ months)**
- **AI-Powered Recommendations** - Smart exercise suggestions
- **Automated Progression** - AI-driven difficulty adjustments
- **Predictive Adherence** - Machine learning compliance modeling
- **Personalized Modifications** - AI-customized exercise variations

## 📱 **User Experience**

### **Clinician Interface**
1. **Exercise Search** - Find appropriate exercises
2. **Prescription Creation** - Set up exercise program
3. **Progress Monitoring** - Track patient adherence
4. **Program Adjustment** - Modify based on progress
5. **Outcome Assessment** - Measure treatment effectiveness

### **Patient Interface** (MVP - Web Portal)
- ✅ **Exercise Dashboard** - View active exercise prescriptions
- ✅ **Exercise Logging** - Record completed sessions with details
- ✅ **Session History** - View and edit past logged sessions
- ✅ **Exercise Instructions** - View clinician notes and exercise instructions
- ✅ **Progress Tracking** - See completion status and session history
- 📋 **Progress Charts** - Visual progress tracking (Future)
- 📋 **Reminders** - Exercise notifications (Future)
- 📋 **Mobile App** - Future mobile app implementation

## 🔧 **Technical Requirements**

### **Exercise Library Management**
- **Shared Library** - Curated exercises available to all organizations
- **Organization Libraries** - Custom exercises per clinic
- **Exercise Classification** - Joint, movement, and movement type tagging
- **Search & Filtering** - Advanced filtering capabilities
- **Free-Form Creation** - On-the-fly custom exercise creation

### **Prescription System**
- **Flexible Assignment** - Mix library and custom exercises
- **Patient-Specific Notes** - Personalized instructions per patient
- **Dosage Parameters** - Sets, reps, duration, frequency (optional for MVP)
- **Progression Tracking** - Difficulty advancement over time

### **Patient Logging (MVP)**
- **Simple Completion** - Completed/not completed tracking
- **Pain Assessment** - 1-10 pain scale
- **Borg RPE Scale** - Rate of perceived exertion (6-20)
- **Notes** - Patient feedback and observations

### **Future Media Management (Phase 3+)**
- **Video Storage** - Encrypted video file storage (future)
- **Streaming** - Secure video streaming service (future)
- **Compression** - Efficient video compression (future)
- **Mobile Optimization** - Responsive video player (future)

### **Analytics Engine**
- **Progress Calculation** - Adherence and improvement metrics
- **Trend Analysis** - Long-term progress tracking
- **Reporting** - Clinician and patient reports
- **Predictive Modeling** - Future AI enhancements

## 📈 **Success Metrics**

- **Exercise Completion** - 80%+ adherence rate
- **Patient Engagement** - 90%+ patient satisfaction
- **Clinical Outcomes** - Measurable improvement in ROM/function
- **Efficiency** - 50% reduction in prescription creation time
- **Compliance** - 100% HIPAA compliance

## 🔮 **Future Enhancements**

### **AI Integration**
- **Smart Recommendations** - AI-powered exercise selection
- **Adaptive Progression** - Automatic difficulty adjustment
- **Form Analysis** - Video-based exercise form checking
- **Outcome Prediction** - Recovery timeline predictions

### **Advanced Features**
- **Wearable Integration** - Fitness tracker data integration
- **Social Features** - Patient support groups
- **Gamification** - Achievement badges and rewards
- **Telehealth** - Remote exercise supervision

## 💡 **Clinical Value**

### **Flexible Exercise Assignment**
- **Foundation + Customization** - Start with proven exercises, customize as needed
- **No Constraints** - Clinicians not limited to predefined exercise library
- **Patient-Specific Care** - Personalized instructions for each patient
- **Rapid Adaptation** - Create custom exercises on-the-fly for unique cases

### **Treatment Effectiveness**
- **Standardized Foundation** - Consistent base of proven exercises
- **Customized Application** - Tailored to individual patient needs
- **Progress Tracking** - Objective measurement of improvement
- **Adherence Monitoring** - Identify compliance issues early
- **Outcome Measurement** - Quantifiable treatment results

### **Patient Engagement**
- **Clear Instructions** - Step-by-step written guidance
- **Personalized Notes** - Clinician-specific cues and reminders
- **Progress Tracking** - Simple completion and effort tracking
- **Motivation** - Visual progress and achievement recognition
- **Accountability** - Regular logging and monitoring

### **Clinical Efficiency**
- **Time Savings** - Pre-built exercise library as starting point
- **Flexibility** - Not constrained by rigid templates
- **Documentation** - Automatic progress tracking
- **Communication** - Better patient-clinician interaction
- **Scalability** - Organization-specific exercise libraries

### **Key Benefits of This Approach**
1. **Clinician Empowerment** - Freedom to create custom exercises
2. **Patient Personalization** - Specific notes and instructions per patient
3. **Scalable Foundation** - Shared library grows over time
4. **No Constraints** - Not limited to predefined exercise sets
5. **HIPAA Compliance** - Text-based approach reduces security risks
6. **Simple Implementation** - No complex media management in MVP
