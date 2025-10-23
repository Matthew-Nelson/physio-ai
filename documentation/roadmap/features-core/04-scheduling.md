# Scheduling

## 🎯 **Feature Overview**

Comprehensive scheduling system for managing clinician and patient calendars, appointment booking, automated reminders, and calendar synchronization with external systems.

## 🏗️ **Technical Architecture**

### **Frontend Components**
- **Calendar Interface** (`apps/clinician-web/src/components/scheduling/`)
  - Calendar views (day, week, month)
  - Appointment booking interface
  - Availability management
  - Reminder settings

### **Backend Services**
- **Scheduling Service** (`apps/backend/src/services/scheduling-service.ts`)
  - Appointment CRUD operations
  - Availability management
  - Conflict detection
  - Reminder processing

### **Database Schema**
```sql
-- Appointments
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  clinician_id UUID NOT NULL REFERENCES users(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  scheduled_at TIMESTAMP NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  status VARCHAR(50) NOT NULL DEFAULT 'scheduled', -- 'scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'
  appointment_type VARCHAR(50) NOT NULL, -- 'initial', 'follow_up', 'assessment', 'treatment'
  location VARCHAR(200),
  room_number VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Clinician Availability
CREATE TABLE clinician_availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinician_id UUID NOT NULL REFERENCES users(id),
  day_of_week INTEGER NOT NULL, -- 0=Sunday, 1=Monday, etc.
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Appointment Reminders
CREATE TABLE appointment_reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id),
  reminder_type VARCHAR(20) NOT NULL, -- 'email', 'sms', 'push'
  scheduled_for TIMESTAMP NOT NULL,
  sent_at TIMESTAMP,
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'sent', 'failed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Calendar Integration
CREATE TABLE calendar_integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  provider VARCHAR(20) NOT NULL, -- 'google', 'outlook', 'apple'
  access_token_encrypted TEXT NOT NULL,
  refresh_token_encrypted TEXT,
  calendar_id VARCHAR(200),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 📊 **Key Features**

### **Appointment Management**

#### **Booking System**
- **Patient Selection** - Choose from existing patients
- **Clinician Assignment** - Assign to available clinicians
- **Time Slot Selection** - Available time slots
- **Appointment Types** - Different session types
- **Recurring Appointments** - Series booking
- **Waitlist Management** - Overflow appointment handling

#### **Calendar Views**
- **Day View** - Detailed daily schedule
- **Week View** - Weekly overview
- **Month View** - Monthly calendar
- **Agenda View** - List of upcoming appointments
- **Resource View** - Room and equipment scheduling

### **Availability Management**

#### **Clinician Schedules**
- **Working Hours** - Set regular availability
- **Time Off** - Vacation and sick time
- **Break Times** - Lunch and break periods
- **Overtime** - Extended availability
- **Recurring Patterns** - Weekly schedule templates

#### **Resource Scheduling**
- **Room Management** - Treatment room scheduling
- **Equipment Booking** - Specialized equipment
- **Staff Allocation** - Support staff scheduling
- **Facility Hours** - Building operating hours

### **Reminder System**

#### **Automated Reminders**
- **Email Reminders** - 24-48 hours before appointment
- **SMS Notifications** - Text message reminders
- **Push Notifications** - Mobile app alerts
- **Phone Calls** - Automated voice reminders
- **Customizable Timing** - Flexible reminder schedules

#### **Reminder Types**
- **Appointment Confirmation** - Initial booking confirmation
- **Upcoming Reminders** - Pre-appointment notifications
- **Reschedule Alerts** - Appointment change notifications
- **No-Show Follow-up** - Missed appointment follow-up
- **Payment Reminders** - Outstanding balance notifications

### **Calendar Integration**

#### **External Calendar Sync**
- **Google Calendar** - Two-way synchronization
- **Outlook Calendar** - Microsoft integration
- **Apple Calendar** - iCloud synchronization
- **CalDAV Support** - Standard calendar protocol
- **Conflict Resolution** - Handle scheduling conflicts

#### **HIPAA Compliance for Integration**
- **BAA Requirements** - Business Associate Agreements
- **Data Encryption** - Encrypted calendar data
- **Access Controls** - Limited calendar access
- **Audit Logging** - Calendar access tracking

## 🔒 **HIPAA Compliance**

### **Data Protection**
- **Encryption** - All scheduling data encrypted
- **Access Controls** - Role-based appointment access
- **Audit Logging** - All scheduling activities logged
- **Data Minimization** - Only necessary information stored

### **Calendar Integration Security**
- **Secure Tokens** - Encrypted access tokens
- **Limited Scope** - Minimal calendar permissions
- **Regular Rotation** - Token refresh and rotation
- **Monitoring** - Unusual access pattern detection

## 🚀 **Implementation Phases**

### **Phase 1: Basic Scheduling (MVP)**
- Simple appointment booking
- Basic calendar views
- Email reminders
- Clinician availability

### **Phase 2: Advanced Features**
- Calendar integration
- SMS reminders
- Recurring appointments
- Resource scheduling

### **Phase 3: Full Integration**
- Mobile app integration
- Advanced conflict resolution
- Automated rescheduling
- Analytics and reporting

## 📱 **User Experience**

### **Clinician Interface**
- **Dashboard View** - Today's appointments overview
- **Calendar Navigation** - Easy date and time selection
- **Patient Information** - Quick access to patient details
- **Schedule Management** - Availability and time-off management

### **Patient Interface** (Future)
- **Online Booking** - Self-service appointment scheduling
- **Appointment History** - Past and upcoming appointments
- **Rescheduling** - Easy appointment changes
- **Reminder Preferences** - Customize notification settings

## 🔧 **Technical Requirements**

### **Calendar Integration**
- **OAuth 2.0** - Secure authentication
- **API Integration** - Google Calendar, Outlook APIs
- **Sync Engine** - Real-time calendar synchronization
- **Conflict Resolution** - Handle scheduling conflicts

### **Reminder System**
- **Email Service** - SMTP or email API integration
- **SMS Gateway** - Text message delivery
- **Push Notifications** - Mobile app notifications
- **Queue Management** - Reliable reminder delivery

## 📈 **Success Metrics**

- **Booking Efficiency** - <2 minutes to book appointment
- **Reminder Delivery** - 99%+ successful delivery rate
- **No-Show Reduction** - 30% reduction in no-shows
- **Calendar Sync** - 99.9% synchronization accuracy
- **User Satisfaction** - 4.5+ star rating

## 🔮 **Future Enhancements**

### **AI-Powered Features**
- **Smart Scheduling** - AI-optimized appointment times
- **Predictive Analytics** - No-show prediction
- **Demand Forecasting** - Peak time identification
- **Automated Rescheduling** - AI-powered conflict resolution

### **Advanced Features**
- **Video Consultations** - Telehealth integration
- **Group Appointments** - Class and workshop scheduling
- **Resource Optimization** - Equipment and room efficiency
- **Mobile App** - Full mobile scheduling capabilities

## 💡 **Clinical Value**

### **Efficiency Gains**
- **Time Savings** - Automated scheduling and reminders
- **Reduced No-Shows** - Better appointment adherence
- **Resource Optimization** - Efficient use of facilities
- **Staff Productivity** - Streamlined scheduling process

### **Patient Experience**
- **Convenience** - Easy appointment booking
- **Reliability** - Consistent reminder system
- **Flexibility** - Easy rescheduling options
- **Transparency** - Clear appointment information

### **Practice Management**
- **Revenue Optimization** - Maximize appointment utilization
- **Capacity Planning** - Better resource allocation
- **Performance Tracking** - Scheduling metrics and analytics
- **Compliance** - Automated regulatory compliance
