# ROM Analysis - Implementation Guide

## 🎯 **Goal**
Build a **single-camera, HIPAA-compliant ROM analysis feature** that captures 3D pose keyframes, computes joint angles client-side, encrypts data, and stores it for later replay—**without transmitting raw video**.

---

## 📋 **Implementation Checklist**

### **Phase 1: Database & Schema (1-2 days)**
- [ ] Create `003_add_rom_keyframes_table.sql` migration
- [ ] Add `rom_keyframes` table with JSONB payload column
- [ ] Update GraphQL schema with `ROMKeyframe` type
- [ ] Create GraphQL mutations: `createROMKeyframes`, `getROMKeyframes`
- [ ] Update `rom_sessions` resolvers to include keyframes

### **Phase 2: Client Dependencies (1 day)**
- [ ] Install `@mediapipe/pose` for pose estimation
- [ ] Install `three` and `@react-three/fiber` for 3D rendering
- [ ] Install `tweetnacl` or use Web Crypto API for encryption
- [ ] Install `recharts` for ROM progress charts

### **Phase 3: ROM Capture UI (3-4 days)**
- [ ] Create `apps/clinician-web/src/components/rom/ROMCaptureModal.tsx`
  - Webcam initialization with `getUserMedia()`
  - Camera permission handling
  - Calibration UI (distance, lighting checks)
- [ ] Create `apps/clinician-web/src/lib/mediapipe/pose-detector.ts`
  - Initialize MediaPipe Pose model
  - Process video frames at 15-30 FPS
  - Extract 33 landmarks with confidence scores
- [ ] Create `apps/clinician-web/src/lib/rom/angle-calculator.ts`
  - Biomechanical formulas for knee flexion/extension
  - Hip, shoulder angle calculations (for future)
  - Quality assessment logic
- [ ] Create real-time skeleton overlay on video feed
  - Canvas drawing of landmarks and connections
  - Live angle display
  - Confidence score indicators

### **Phase 4: Encryption & Transmission (2-3 days)**
- [ ] Create `apps/clinician-web/src/lib/encryption/aes-gcm.ts`
  - AES-256-GCM encryption utilities
  - Key generation and management
  - Symmetric encryption for keyframes
- [ ] Implement keyframe buffering (every 2 seconds)
  - Batch landmarks, angles, and quality metrics
  - Encrypt batch client-side
- [ ] Create `apps/clinician-web/src/lib/api/keyframes.ts`
  - API client for uploading encrypted keyframes
  - Progress tracking and error handling
  - Retry logic for failed uploads

### **Phase 5: Server API & Storage (2-3 days)**
- [ ] Create `apps/clinician-web/src/app/api/keyframes/route.ts`
  - Accept POST requests with encrypted payloads
  - Validate payload size and structure
  - Rate limiting per organization
- [ ] Create `apps/backend/src/services/keyframe-service.ts`
  - Decrypt keyframes using server-side key
  - Validate landmark data structure
  - Store in PostgreSQL JSONB column
  - Associate with `rom_session_id` and `patient_id`
- [ ] Create `apps/backend/src/resolvers/rom-keyframe-resolvers.ts`
  - `createROMKeyframes` mutation
  - `getROMKeyframes(sessionId)` query
  - Authorization checks (clinician can only access their org's data)

### **Phase 6: Skeleton Replay & Visualization (3-4 days)**
- [ ] Create `apps/clinician-web/src/components/rom/SkeletonReplay.tsx`
  - Three.js setup with camera controls
  - Render 3D skeleton from keyframe landmarks
  - Play/pause/scrub controls
  - Timeline with angle annotations
- [ ] Implement frame interpolation for smooth motion
  - Linear interpolation between keyframes
  - Configurable playback speed
- [ ] Create `apps/clinician-web/src/components/rom/ROMAnalysis.tsx`
  - Display ROM measurements (flexion/extension ranges)
  - Normal range comparison
  - Deviation indicators
  - Quality metrics

### **Phase 7: Integration with Patient Detail Page (1-2 days)**
- [ ] Add "Capture ROM" button to patient detail page
- [ ] Display ROM sessions with skeleton replay
- [ ] Show ROM progress charts over time
- [ ] Link ROM sessions to cases (episodes of care)

### **Phase 8: Testing & Validation (2-3 days)**
- [ ] Accuracy testing vs manual goniometer
- [ ] Performance testing (frame rate, encryption overhead)
- [ ] Security audit (encryption, data transmission)
- [ ] Browser compatibility testing
- [ ] Mock data generation for ROM sessions

---

## 🔧 **Technical Architecture**

### **Data Flow**
```
Browser Webcam
    ↓ (getUserMedia)
MediaPipe Pose (WebAssembly)
    ↓ (33 landmarks @ 15-30 FPS)
Angle Calculator (client-side JS)
    ↓ (knee flexion: 89.3°)
Keyframe Buffer (every 2s)
    ↓ (batch landmarks + angles)
AES-256-GCM Encryption (client-side)
    ↓ (encrypted payload)
HTTPS POST to /api/keyframes
    ↓
Next.js API Route
    ↓ (validate + decrypt)
GraphQL Mutation
    ↓
PostgreSQL JSONB Storage
    ↓
Three.js Skeleton Replay
```

### **Key Technologies**
- **@mediapipe/pose**: BlazePose model for real-time pose estimation
- **Three.js**: 3D rendering for skeleton visualization
- **Web Crypto API / tweetnacl**: AES-256-GCM encryption
- **PostgreSQL JSONB**: Flexible keyframe storage
- **Next.js API Routes**: Serverless keyframe ingestion

---

## 🔒 **Security Checklist**

- [ ] No raw video transmitted to server
- [ ] AES-256-GCM encryption for all keyframes
- [ ] TLS/HTTPS for all API requests
- [ ] Server-side decryption key stored in environment variable
- [ ] Payload size limits enforced (max 10MB per batch)
- [ ] Rate limiting per organization (max 100 requests/min)
- [ ] Audit logging for all keyframe writes
- [ ] Role-based access (only assigned clinician can view)
- [ ] Data retention policy (delete keyframes after N days)

---

## 📊 **Database Schema**

```sql
-- Migration: 003_add_rom_keyframes_table.sql
CREATE TABLE rom_keyframes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_session_id UUID NOT NULL REFERENCES rom_sessions(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- Encrypted keyframe data
  payload JSONB NOT NULL,
  
  -- Metadata
  frame_count INTEGER NOT NULL,
  duration_seconds DECIMAL(10,3) NOT NULL,
  avg_confidence DECIMAL(3,2) NOT NULL,
  calibration_metadata JSONB,
  
  -- Security
  encrypted BOOLEAN DEFAULT true,
  encryption_version VARCHAR(10) DEFAULT 'AES256-GCM-v1',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_by UUID NOT NULL REFERENCES users(id)
);

CREATE INDEX idx_rom_keyframes_session ON rom_keyframes(rom_session_id);
CREATE INDEX idx_rom_keyframes_patient ON rom_keyframes(patient_id);
```

---

## 🚀 **Getting Started**

### **Step 1: Database Migration**
```bash
# Create the migration file
touch apps/backend/migrations/003_add_rom_keyframes_table.sql

# Add the schema from above

# Run migration
node apps/backend/migrate-database.js
```

### **Step 2: Install Dependencies**
```bash
# Client-side dependencies
npm install @mediapipe/pose three @react-three/fiber @react-three/drei tweetnacl recharts

# Types
npm install --save-dev @types/three
```

### **Step 3: Start Building**
Start with `rom-1` from the TODO list and work through sequentially!

---

## 📖 **Resources**

- **MediaPipe Pose Docs**: https://google.github.io/mediapipe/solutions/pose.html
- **BlazePose Paper**: https://arxiv.org/abs/2006.10204
- **Three.js Docs**: https://threejs.org/docs/
- **Web Crypto API**: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto

---

## 🎓 **Biomechanical Formulas**

### **Knee Flexion/Extension**
```typescript
// Landmarks: 25 (knee), 23 (hip), 27 (ankle)
function calculateKneeAngle(hip: Point3D, knee: Point3D, ankle: Point3D): number {
  const v1 = { x: hip.x - knee.x, y: hip.y - knee.y, z: hip.z - knee.z };
  const v2 = { x: ankle.x - knee.x, y: ankle.y - knee.y, z: ankle.z - knee.z };
  
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2 + v1.z ** 2);
  const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2 + v2.z ** 2);
  
  const angle = Math.acos(dot / (mag1 * mag2));
  return (angle * 180) / Math.PI; // Convert to degrees
}
```

---

## ⚠️ **Common Pitfalls**

1. **MediaPipe CORS Issues**: Serve models from same origin or configure CORS
2. **WebGL Context Loss**: Handle context restoration in Three.js
3. **Encryption Key Management**: Never hardcode keys, use environment variables
4. **Payload Size**: Compress/batch keyframes to stay under API limits
5. **Browser Compatibility**: Test Safari carefully (limited WebGL support)
6. **Landmark Confidence**: Filter out low-confidence frames (<0.5)

---

**Ready to build?** Start with TODO `rom-1` and let's get the database ready! 🚀

