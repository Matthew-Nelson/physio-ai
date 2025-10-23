# Patient Calendar / Dashboard

## 🎯 **Feature Overview**

Patient-facing calendar and dashboard providing access to upcoming sessions, assigned exercise schedules, progress visualization, and adherence tracking for enhanced patient engagement and self-management.

## 🏗️ **Technical Architecture**

### **Frontend Components**
- **Patient Portal** (`apps/clinician-web/src/components/patient-portal/`)
  - Personal dashboard
  - Calendar view
  - Exercise schedule
  - Progress charts
  - Communication center

### **Backend Services**
- **Patient Portal Service** (`apps/backend/src/services/patient-portal-service.ts`)
  - Patient data aggregation
  - Progress calculation
  - Exercise tracking
  - Communication management

### **Database Schema**
```sql
-- Patient Portal Settings
CREATE TABLE patient_portal_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  email_notifications BOOLEAN DEFAULT TRUE,
  sms_notifications BOOLEAN DEFAULT FALSE,
  push_notifications BOOLEAN DEFAULT TRUE,
  reminder_frequency VARCHAR(20) DEFAULT 'daily', -- 'none', 'daily', 'weekly'
  preferred_contact_method VARCHAR(20) DEFAULT 'email',
  timezone VARCHAR(50) DEFAULT 'UTC',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Patient Exercise Schedule
CREATE TABLE patient_exercise_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  exercise_id UUID NOT NULL REFERENCES exercises(id),
  prescription_id UUID NOT NULL REFERENCES exercise_prescriptions(id),
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  status VARCHAR(20) DEFAULT 'scheduled', -- 'scheduled', 'completed', 'skipped', 'rescheduled'
  completion_notes TEXT,
  pain_level INTEGER CHECK (pain_level >= 1 AND pain_level <= 10),
  difficulty_rating INTEGER CHECK (difficulty_rating >= 1 AND difficulty_rating <= 5),
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Patient Progress Goals
CREATE TABLE patient_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  goal_type VARCHAR(50) NOT NULL, -- 'rom_improvement', 'pain_reduction', 'strength_gain', 'functional'
  goal_description TEXT NOT NULL,
  target_value DECIMAL(10,2),
  current_value DECIMAL(10,2),
  unit VARCHAR(20), -- 'degrees', 'pain_scale', 'reps', 'minutes'
  target_date DATE,
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'achieved', 'missed', 'modified'
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Patient Communications
CREATE TABLE patient_communications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  clinician_id UUID REFERENCES users(id),
  communication_type VARCHAR(20) NOT NULL, -- 'message', 'reminder', 'alert', 'summary'
  subject VARCHAR(200),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  sent_via VARCHAR(20) NOT NULL, -- 'email', 'sms', 'portal', 'push'
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP
);
```

## 📊 **Key Features**

### **Personal Dashboard**

#### **Overview Widgets**
- **Upcoming Appointments** - Next 3 appointments
- **Exercise Streak** - Consecutive days of exercise
- **Progress Summary** - Key improvement metrics
- **Recent Achievements** - Milestones and goals reached
- **Messages** - Unread communications from clinic

#### **Quick Actions**
- **Log Exercise** - Quick exercise completion logging
- **Reschedule Appointment** - Easy appointment changes
- **Message Clinic** - Send questions or concerns
- **View Progress** - Access detailed progress charts
- **Update Profile** - Manage personal information

### **Calendar Integration**

#### **Calendar Views**
- **Month View** - Monthly appointment and exercise schedule
- **Week View** - Weekly detailed schedule
- **Day View** - Daily agenda with exercises
- **Agenda View** - List of upcoming activities

#### **Schedule Management**
- **Appointment Details** - Time, location, clinician
- **Exercise Schedule** - Daily exercise assignments
- **Reminders** - Customizable notification settings
- **Conflict Resolution** - Handle scheduling conflicts

### **Exercise Tracking**

#### **Exercise Schedule**
- **Daily Assignments** - Prescribed exercises for each day
- **Exercise Library** - Access to exercise videos and instructions
- **Progress Logging** - Record completed exercises
- **Adherence Tracking** - Visual progress indicators

#### **Exercise Features**
- **Video Demonstrations** - How to perform exercises
- **Step-by-Step Instructions** - Written exercise guidance
- **Modifications** - Alternative exercise options
- **Safety Notes** - Important precautions and warnings

### **Progress Visualization**

#### **Progress Charts**
- **ROM Progress** - Range of motion improvements
- **Pain Level Trends** - Subjective pain tracking
- **Strength Gains** - Measurable strength improvements
- **Functional Improvements** - Daily activity progress
- **Goal Achievement** - Progress toward treatment goals

#### **Achievement System**
- **Streaks** - Consecutive days of exercise
- **Milestones** - Significant progress markers
- **Badges** - Achievement recognition
- **Goals** - Personal and treatment goals

### **Communication Center**

#### **Clinic Messages**
- **Appointment Reminders** - Upcoming appointment notifications
- **Exercise Reminders** - Daily exercise prompts
- **Progress Updates** - Session summary delivery
- **General Messages** - Clinic announcements and updates

#### **Patient Support**
- **Ask Questions** - Send messages to clinicians
- **Report Concerns** - Share pain or difficulty issues
- **Request Changes** - Reschedule or modify appointments
- **Emergency Contact** - Urgent communication options

## 🔒 **HIPAA Compliance**

### **Patient Data Protection**
- **Encryption** - All patient data encrypted at rest
- **Access Controls** - Patients only see their own data
- **Audit Logging** - All portal access logged
- **Session Management** - Secure session handling

### **Communication Security**
- **Secure Messaging** - Encrypted patient-clinic communication
- **Authentication** - Strong patient authentication
- **Data Minimization** - Only necessary information shared
- **Consent Management** - Clear communication preferences

## 🚀 **Implementation Phases**

### **Phase 1: Basic Portal (MVP)**
- Simple dashboard with appointments
- Basic exercise schedule
- Progress charts
- Message center

### **Phase 2: Advanced Features**
- Calendar integration
- Exercise video library
- Achievement system
- Mobile optimization

### **Phase 3: Full Integration**
- Real-time updates
- Advanced analytics
- Social features
- Mobile app integration

## 📱 **User Experience**

### **Patient Interface**
- **Intuitive Navigation** - Easy-to-use interface
- **Mobile Responsive** - Works on all devices
- **Accessibility** - ADA-compliant design
- **Personalization** - Customizable dashboard

### **Key User Flows**
1. **Login** - Secure patient authentication
2. **Dashboard** - Overview of appointments and exercises
3. **Exercise Logging** - Record completed exercises
4. **Progress Review** - View improvement charts
5. **Communication** - Send messages to clinic

## 🔧 **Technical Requirements**

### **Frontend Technology**
- **React Components** - Reusable UI components
- **Chart.js** - Interactive progress charts
- **Calendar Library** - Full-featured calendar
- **Responsive Design** - Mobile-first approach

### **Backend Services**
- **API Endpoints** - RESTful patient portal APIs
- **Real-time Updates** - WebSocket for live data
- **File Storage** - Secure exercise video storage
- **Notification Service** - Email/SMS/Push notifications

## 📈 **Success Metrics**

- **Patient Engagement** - 80%+ monthly active users
- **Exercise Adherence** - 70%+ exercise completion rate
- **Portal Usage** - 5+ minutes average session time
- **Patient Satisfaction** - 4.5+ star rating
- **Communication** - 90%+ message response rate

## 🔮 **Future Enhancements**

### **Advanced Features**
- **Wearable Integration** - Fitness tracker data sync
- **Social Features** - Patient support groups
- **Gamification** - Exercise challenges and competitions
- **AI Coaching** - Personalized exercise recommendations

### **Mobile App**
- **Native Mobile App** - iOS and Android applications
- **Offline Capability** - Exercise access without internet
- **Push Notifications** - Real-time exercise reminders
- **Health App Integration** - Apple Health, Google Fit

## 💡 **Clinical Value**

### **Patient Engagement**
- **Self-Management** - Empowered patient participation
- **Adherence** - Improved exercise compliance
- **Communication** - Better patient-clinic interaction
- **Education** - Enhanced patient understanding

### **Clinical Outcomes**
- **Better Results** - Improved treatment outcomes
- **Faster Recovery** - More engaged patients recover faster
- **Reduced No-Shows** - Better appointment adherence
- **Patient Satisfaction** - Higher patient satisfaction scores

### **Practice Efficiency**
- **Reduced Calls** - Fewer phone calls for basic questions
- **Better Preparation** - Patients arrive prepared
- **Data Collection** - Automated progress tracking
- **Communication** - Streamlined patient communication
