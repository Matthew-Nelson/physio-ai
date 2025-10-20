# Range of Motion (ROM) Analysis

## 🎯 **Feature Overview**

AI-powered range of motion analysis using **single-camera MediaPipe Pose** to capture 3D keyframe data, compute joint angles, and provide clinical insights for physical therapy assessments. **No raw video is transmitted to the server**, ensuring HIPAA-compliant design with encrypted keyframe storage and Three.js-based skeleton replay.

## 🏗️ **Technical Architecture**

### **Client-Side (Next.js Browser)**
- **ROM Assessment Interface** (`apps/clinician-web/src/components/rom/`)
  - Webcam capture and MediaPipe Pose initialization
  - Real-time 3D landmark extraction (33 keypoints at 15-30 FPS)
  - Client-side ROM angle computation (hip, knee, shoulder flexion/extension)
  - Keyframe buffering and AES-256-GCM encryption
  - Secure transmission to Next.js API (no raw video sent)
  - Real-time pose visualization and skeleton overlay

### **Server-Side (Next.js API + Backend)**
- **Keyframe API** (`apps/clinician-web/src/app/api/keyframes/route.ts`)
  - Accept encrypted keyframe payloads via POST
  - Server-side decryption and validation
  - Payload size and rate limiting
  - Forward to GraphQL backend for storage
  
- **ROM Service** (`apps/backend/src/services/rom-service.ts`)
  - Keyframe storage and retrieval
  - Quality assessment (confidence scoring, occlusion detection)
  - Normal range comparisons
  - Progress tracking algorithms

### **Visualization & Replay**
- **Skeleton Renderer** (`apps/clinician-web/src/components/rom/SkeletonReplay.tsx`)
  - Three.js 3D skeleton rendering from stored keyframes
  - Linear/cubic interpolation for smooth motion
  - No video playback required - pure keyframe animation
  - Side-by-side comparison views

### **Database Schema**
```sql
-- ROM Sessions (already exists in MVP schema)
-- Uses existing rom_sessions table with JSONB keyframe storage

-- Keyframes (encrypted 3D pose data)
CREATE TABLE rom_keyframes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_session_id UUID NOT NULL REFERENCES rom_sessions(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- Keyframe data (encrypted at rest)
  payload JSONB NOT NULL, -- { t, landmarks[], angles{}, quality{} }
  
  -- Metadata
  frame_count INTEGER NOT NULL,
  duration_seconds DECIMAL(10,3) NOT NULL,
  avg_confidence DECIMAL(3,2) NOT NULL,
  calibration_metadata JSONB, -- { cameraId, resolution, fps, viewAngle }
  
  -- Security
  encrypted BOOLEAN DEFAULT true,
  encryption_version VARCHAR(10) DEFAULT 'AES256-GCM-v1',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id)
);

CREATE INDEX idx_rom_keyframes_session ON rom_keyframes(rom_session_id);
CREATE INDEX idx_rom_keyframes_patient ON rom_keyframes(patient_id);

-- Keyframe data structure (JSONB payload example):
-- [
--   {
--     "t": 1697801234567,  -- epoch milliseconds
--     "landmarks": [
--       { "i": 0, "x": 0.5, "y": 0.4, "z": -0.05, "c": 0.98 },
--       ...  -- 33 total landmarks from MediaPipe Pose
--     ],
--     "angles": {
--       "leftHipFlexion": 34.2,
--       "rightHipFlexion": 36.1,
--       "leftKneeFlexion": 89.3,
--       "rightKneeFlexion": 88.7,
--       "leftShoulderFlexion": 45.1,
--       "rightShoulderFlexion": 46.3
--     },
--     "quality": {
--       "avgConfidence": 0.95,
--       "occlusionFlag": false,
--       "frameQuality": "EXCELLENT"
--     }
--   }
-- ]
```

## 🤖 **AI/ML Integration**

### **Pose Estimation Pipeline (Client-Side)**
1. **Webcam Capture** - getUserMedia() API at 15-30 FPS
2. **MediaPipe Pose** - Real-time 3D landmark detection (33 keypoints)
   - BlazePose model running in WebAssembly/WebGL
   - Normalized coordinates (x, y, z) with confidence scores
   - No server processing required - runs entirely in browser
3. **Angle Calculation** - Biomechanical formulas computed client-side
   - Hip flexion/extension (landmarks 23, 25, 27)
   - Knee flexion/extension (landmarks 25, 27, 31)
   - Shoulder flexion/extension (landmarks 11, 13, 15)
4. **Quality Assessment** - Real-time confidence scoring
   - Average landmark confidence (0.0-1.0)
   - Occlusion detection (low-confidence keypoints)
   - Frame quality classification (EXCELLENT/GOOD/POOR)
5. **Encryption** - AES-256-GCM before transmission
   - Client-side symmetric key encryption
   - Keyframes encrypted in 2-second batches
   - TLS/HTTPS for secure transport

### **Normal Range Database**
- **Population Norms** - Age/gender/activity level specific ranges
- **Patient Baselines** - Pre-injury measurements for comparison
- **Clinical Standards** - APTA/AHA recommended ranges

## 📊 **Key Features**

### **Assessment Workflow**
1. **Session Setup** - Select patient and case, choose joints to assess
2. **Camera Calibration** - Single webcam positioning (side, front, or angled view)
   - Distance calibration (recommended 6-8 feet)
   - Lighting check (adequate for landmark detection)
3. **Capture & Measurement** 
   - Real-time skeleton overlay on video feed
   - Live angle computation displayed on screen
   - Keyframe buffering every 2 seconds
   - Visual quality indicators (confidence scores)
4. **Secure Upload** - Encrypted keyframes transmitted to server
   - No raw video sent
   - Progress indicator for upload
5. **Analysis & Review** 
   - Three.js skeleton replay from stored keyframes
   - Comparison against norms and baselines
   - ROM measurements with deviation indicators
6. **Documentation** - Clinical notes added to rom_sessions table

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
- **No Raw Video Transmission** - Only encrypted keyframes sent to server
- **Encryption at Rest** - AES-256-GCM for all stored keyframes
- **Encryption in Transit** - TLS 1.3+ (HTTPS) for all API calls
- **Access Controls** - Role-based access to patient ROM data
- **Audit Logging** - All ROM assessments and keyframe access logged
- **Data Retention** - Configurable retention policies per organization
- **Payload Limits** - Max frame count and size validation to prevent abuse

### **Privacy Considerations**
- **Client-Side Processing** - MediaPipe Pose runs entirely in browser
- **Data Minimization** - Only 3D landmarks stored (no pixel data)
- **Patient Consent** - Clear consent for pose capture (not video recording)
- **Pseudonymization** - Optional patient/device ID pseudonymization
- **Secure Sharing** - Encrypted keyframe data for referring physicians
- **BAA Compliance** - Business Associate Agreement with cloud provider

## 🚀 **Implementation Phases**

### **Phase 1: Single-Camera MVP (Current)**
- **Client-Side Capture**
  - MediaPipe Pose integration
  - Webcam initialization and calibration
  - Real-time skeleton overlay
  - Single joint measurement (knee flexion/extension)
- **Keyframe Processing**
  - Client-side angle computation
  - AES-256-GCM encryption
  - Batch transmission (every 2 seconds)
- **Storage & Replay**
  - Next.js API for keyframe ingestion
  - JSONB storage in PostgreSQL
  - Basic Three.js skeleton replay
- **UI Components**
  - ROM capture interface
  - Real-time angle display
  - Quality indicators

### **Phase 2: Multi-Joint & Enhanced Visualization**
- Multiple joints per session (hip, knee, shoulder, ankle)
- Side-by-side comparison (left vs right limb)
- Advanced Three.js rendering with camera controls
- Interpolation for smoother replay
- Normal range overlays on visualization
- Progress charts and trend analysis

### **Phase 3: Advanced Features**
- Multi-camera triangulation (future)
- Gait analysis
- Automated exercise recommendations based on ROM deficits
- Integration with exercise prescription workflow
- Predictive analytics for recovery timelines
- Mobile client support (React Native with same architecture)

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

### **Hardware (Client-Side)**
- **Camera** - 720p minimum, 1080p recommended, 30 FPS
- **Device** - Desktop/Laptop with modern browser (Chrome/Edge recommended)
- **GPU** - Dedicated GPU recommended for WebGL acceleration (MediaPipe)
- **Lighting** - Consistent, well-lit environment for landmark detection
- **Space** - 6-8 feet distance from camera, adequate room for movement

### **Software Stack**
- **Client-Side**
  - `@mediapipe/pose` - BlazePose model for landmark detection
  - `tweetnacl` or Web Crypto API - AES-256-GCM encryption
  - `three.js` - 3D skeleton rendering and replay
  - `chart.js` or `recharts` - ROM progress visualizations
- **Server-Side**
  - Next.js API Routes - Keyframe ingestion endpoint
  - PostgreSQL with JSONB - Keyframe storage
  - GraphQL - Data queries and mutations
- **Browser Support**
  - Chrome 90+ (recommended)
  - Edge 90+
  - Safari 15+ (limited WebGL support)
  - Firefox 88+ (experimental)

## 📈 **Success Metrics**

- **Accuracy** - ±2-3° measurement precision (validated against goniometer)
- **Latency** - <100ms frame processing time (client-side)
- **Confidence** - >90% average landmark confidence for valid measurements
- **Adoption** - 80% of assessments use ROM analysis within 6 months
- **Outcomes** - Measurable improvement in patient ROM tracking
- **Efficiency** - 50% reduction in manual goniometry time
- **Upload Success** - >95% successful keyframe transmission rate
- **Storage** - <1MB per minute of captured keyframes

## 🔮 **Future Enhancements**

### **Near-Term (6-12 months)**
- Multi-joint assessments per session
- Advanced Three.js visualization with camera controls
- Normal range comparison overlays
- Progress charts and trend analysis
- Export reports (PDF) for insurance/referring physicians

### **Long-Term (12+ months)**
- **Multi-Camera Triangulation** - Improved 3D accuracy
- **Gait Analysis** - Walking pattern assessment
- **Balance Testing** - Postural stability measurements
- **Mobile App** - React Native patient self-assessment
- **EMR Integration** - HL7 FHIR data exchange
- **Billing Integration** - CPT code automation (97161-97164)
- **AI Predictive Models** - Recovery timeline estimation
