# Range of Motion (ROM) Analysis

## 🎯 **Feature Overview**

AI-powered range of motion analysis using pose estimation to quantify joint angles, track progress, and provide clinical insights for physical therapy assessments.

## 🏗️ **Technical Architecture**

### **Frontend Components**
- **ROM Assessment Interface** (`apps/clinician-web/src/components/rom/`)
  - Camera setup and calibration
  - Real-time pose visualization
  - Assessment workflow (joint selection, measurement, recording)
  - Results display and comparison charts

### **Backend Services**
- **ROM Service** (`apps/backend/src/services/rom-service.ts`)
  - Pose estimation processing
  - Joint angle calculations
  - Normal range comparisons
  - Progress tracking algorithms

### **Database Schema**
```sql
-- ROM Assessments
CREATE TABLE rom_assessments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  clinician_id UUID NOT NULL REFERENCES users(id),
  appointment_id UUID REFERENCES appointments(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  started_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  status rom_assessment_status NOT NULL DEFAULT 'IN_PROGRESS',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Joint Measurements
CREATE TABLE joint_measurements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_assessment_id UUID NOT NULL REFERENCES rom_assessments(id),
  joint VARCHAR(50) NOT NULL, -- 'left_knee', 'right_hip', etc.
  angle DECIMAL(5,2) NOT NULL,
  timestamp DECIMAL(10,3) NOT NULL, -- seconds from start
  quality DECIMAL(3,2) NOT NULL, -- 0.0-1.0 confidence score
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ROM Results
CREATE TABLE rom_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_assessment_id UUID NOT NULL REFERENCES rom_assessments(id),
  joint VARCHAR(50) NOT NULL,
  flexion DECIMAL(5,2),
  extension DECIMAL(5,2),
  range_of_motion DECIMAL(5,2) NOT NULL,
  normal_range_min DECIMAL(5,2) NOT NULL,
  normal_range_max DECIMAL(5,2) NOT NULL,
  deviation DECIMAL(5,2), -- from normal range
  grade rom_grade NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI Analysis
CREATE TABLE ai_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_assessment_id UUID NOT NULL REFERENCES rom_assessments(id),
  summary TEXT NOT NULL,
  insights TEXT[] NOT NULL,
  recommendations TEXT[] NOT NULL,
  confidence DECIMAL(3,2) NOT NULL,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🤖 **AI/ML Integration**

### **Pose Estimation Pipeline**
1. **Real-time Processing** - WebRTC camera feed → MediaPipe/TensorFlow.js
2. **Joint Detection** - 33 keypoints for full body pose
3. **Angle Calculation** - Biomechanical formulas for each joint
4. **Quality Assessment** - Confidence scoring for measurements

### **Normal Range Database**
- **Population Norms** - Age/gender/activity level specific ranges
- **Patient Baselines** - Pre-injury measurements for comparison
- **Clinical Standards** - AHA/APTA recommended ranges

## 📊 **Key Features**

### **Assessment Workflow**
1. **Joint Selection** - Clinician selects joints to assess
2. **Camera Setup** - Side/front/angled view calibration
3. **Measurement** - Real-time angle tracking during movement
4. **Analysis** - AI comparison against norms and baselines
5. **Documentation** - Auto-generated clinical notes

### **Progress Tracking**
- **Trend Analysis** - Session-over-session improvements
- **Visual Charts** - ROM progress graphs
- **Goal Setting** - Target ranges and milestones
- **Compliance Tracking** - Patient adherence to exercises

### **Clinical Insights**
- **Deviation Alerts** - Significant changes from baseline
- **Recovery Predictions** - AI-powered prognosis
- **Exercise Recommendations** - Targeted ROM exercises
- **Progress Reports** - Automated clinical summaries

## 🔒 **HIPAA Compliance**

### **Data Protection**
- **Encryption** - All video/measurement data encrypted at rest
- **Access Controls** - Role-based access to patient ROM data
- **Audit Logging** - All ROM assessments logged
- **Data Retention** - Configurable retention policies

### **Privacy Considerations**
- **Video Processing** - Local processing when possible
- **Data Minimization** - Only essential measurements stored
- **Patient Consent** - Clear consent for video recording
- **Secure Sharing** - Encrypted data sharing with referring physicians

## 🚀 **Implementation Phases**

### **Phase 1: Basic ROM (MVP)**
- Single joint measurement (knee flexion/extension)
- Manual joint selection
- Basic normal range comparison
- Simple progress charts

### **Phase 2: Multi-Joint Assessment**
- Multiple joints per session
- Automated joint detection
- Advanced biomechanical calculations
- Comprehensive reporting

### **Phase 3: AI Enhancement**
- Predictive analytics
- Automated exercise recommendations
- Integration with exercise prescription
- Advanced clinical insights

## 📱 **User Experience**

### **Clinician Interface**
- **Assessment Dashboard** - Patient list with ROM status
- **Measurement Tool** - Real-time angle display
- **Results View** - Charts, comparisons, insights
- **Documentation** - Auto-generated SOAP notes

### **Patient Experience**
- **Progress Visualization** - Personal ROM charts
- **Goal Tracking** - Milestone achievements
- **Exercise Integration** - ROM-specific exercises
- **Session Summaries** - Progress reports

## 🔧 **Technical Requirements**

### **Hardware**
- **Camera** - 1080p minimum, 60fps preferred
- **Lighting** - Consistent, well-lit environment
- **Space** - Adequate room for full-body movement

### **Software**
- **Pose Estimation** - MediaPipe or TensorFlow.js
- **Real-time Processing** - WebRTC for video streaming
- **Data Storage** - PostgreSQL for measurements
- **Analytics** - Chart.js or D3.js for visualizations

## 📈 **Success Metrics**

- **Accuracy** - ±2° measurement precision
- **Speed** - <5 seconds per joint measurement
- **Adoption** - 80% of assessments use ROM analysis
- **Outcomes** - Measurable improvement in patient ROM
- **Efficiency** - 50% reduction in assessment time

## 🔮 **Future Enhancements**

- **3D Analysis** - Multi-camera triangulation
- **Gait Analysis** - Walking pattern assessment
- **Balance Testing** - Postural stability measurements
- **Integration** - EMR and billing system connections
- **Mobile App** - Patient self-assessment capabilities
