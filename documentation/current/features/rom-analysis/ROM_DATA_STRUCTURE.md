# ROM Data Structure - MediaPipe Pose Output

## 📊 **What We Built**

We've successfully implemented the frontend ROM capture system with:
- ✅ MediaPipe Pose integration (33 3D landmarks)
- ✅ Real-time skeleton overlay on webcam feed
- ✅ Angle calculation for all major joints (knee, hip, shoulder, elbow)
- ✅ Quality assessment (confidence scoring, occlusion detection)
- ✅ Frame-by-frame data capture
- ✅ UI integration in patient detail page

---

## 🎯 **MediaPipe Pose Data Structure**

### **PoseFrame Interface** (What We Capture Every Frame)

```typescript
interface PoseFrame {
  t: number;                        // Timestamp (epoch milliseconds)
  landmarks: Landmark[];            // 33 3D landmarks
  angles: Record<string, number>;   // Computed joint angles
  quality: {
    avgConfidence: number;          // Average confidence (0.0-1.0)
    occlusionFlag: boolean;         // Any landmarks occluded?
    frameQuality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  };
}
```

### **Landmark Structure** (33 per frame)

```typescript
interface Landmark {
  i: number;      // Landmark index (0-32)
  x: number;      // Normalized horizontal coordinate (0-1)
  y: number;      // Normalized vertical coordinate (0-1)
  z: number;      // Relative depth (MediaPipe pseudo-3D)
  c: number;      // Confidence/visibility score (0-1)
}
```

### **Example Raw Data** (Single Frame)

```json
{
  "t": 1697801234567,
  "landmarks": [
    { "i": 0, "x": 0.502, "y": 0.234, "z": -0.012, "c": 0.98 },  // NOSE
    { "i": 1, "x": 0.485, "y": 0.228, "z": -0.015, "c": 0.96 },  // LEFT_EYE_INNER
    { "i": 2, "x": 0.475, "y": 0.230, "z": -0.018, "c": 0.95 },  // LEFT_EYE
    // ... 30 more landmarks
    { "i": 23, "x": 0.478, "y": 0.653, "z": -0.045, "c": 0.92 }, // LEFT_HIP
    { "i": 24, "x": 0.522, "y": 0.655, "z": -0.042, "c": 0.93 }, // RIGHT_HIP
    { "i": 25, "x": 0.472, "y": 0.812, "z": -0.052, "c": 0.90 }, // LEFT_KNEE
    { "i": 26, "x": 0.528, "y": 0.815, "z": -0.048, "c": 0.91 }, // RIGHT_KNEE
    { "i": 27, "x": 0.468, "y": 0.965, "z": -0.058, "c": 0.88 }, // LEFT_ANKLE
    { "i": 28, "x": 0.532, "y": 0.968, "z": -0.055, "c": 0.89 }, // RIGHT_ANKLE
    // ... remaining landmarks
  ],
  "angles": {
    "leftKneeFlexion": 89.3,
    "rightKneeFlexion": 88.7,
    "leftHipFlexion": 34.2,
    "rightHipFlexion": 36.1,
    "leftShoulderFlexion": 45.1,
    "rightShoulderFlexion": 46.3,
    "leftElbowFlexion": 102.4,
    "rightElbowFlexion": 98.6
  },
  "quality": {
    "avgConfidence": 0.93,
    "occlusionFlag": false,
    "frameQuality": "EXCELLENT"
  }
}
```

---

## 🗂️ **MediaPipe 33 Landmark Indices**

```typescript
// Face (0-10)
0:  NOSE
1:  LEFT_EYE_INNER
2:  LEFT_EYE
3:  LEFT_EYE_OUTER
4:  RIGHT_EYE_INNER
5:  RIGHT_EYE
6:  RIGHT_EYE_OUTER
7:  LEFT_EAR
8:  RIGHT_EAR
9:  MOUTH_LEFT
10: MOUTH_RIGHT

// Upper Body (11-22)
11: LEFT_SHOULDER
12: RIGHT_SHOULDER
13: LEFT_ELBOW
14: RIGHT_ELBOW
15: LEFT_WRIST
16: RIGHT_WRIST
17: LEFT_PINKY
18: RIGHT_PINKY
19: LEFT_INDEX
20: RIGHT_INDEX
21: LEFT_THUMB
22: RIGHT_THUMB

// Lower Body (23-32)
23: LEFT_HIP
24: RIGHT_HIP
25: LEFT_KNEE
26: RIGHT_KNEE
27: LEFT_ANKLE
28: RIGHT_ANKLE
29: LEFT_HEEL
30: RIGHT_HEEL
31: LEFT_FOOT_INDEX
32: RIGHT_FOOT_INDEX
```

---

## 📐 **Angle Calculations**

### **Knee Flexion/Extension**
**Landmarks Used:** Hip (23/24) → Knee (25/26) → Ankle (27/28)

```typescript
// Example: Left knee
const hip = landmarks[23];
const knee = landmarks[25];
const ankle = landmarks[27];

// Calculate angle using dot product
const angle = calculateAngle(hip, knee, ankle);
// Result: 89.3° (bent knee)
```

### **Hip Flexion/Extension**
**Landmarks Used:** Shoulder (11/12) → Hip (23/24) → Knee (25/26)

### **Shoulder Flexion/Extension**
**Landmarks Used:** Hip (23/24) → Shoulder (11/12) → Elbow (13/14)

### **Elbow Flexion/Extension**
**Landmarks Used:** Shoulder (11/12) → Elbow (13/14) → Wrist (15/16)

---

## 💾 **Storage Requirements**

### **Per Frame**
- **33 landmarks** × 5 fields (i, x, y, z, c) × 4 bytes = **660 bytes**
- **8 angles** × 4 bytes = **32 bytes**
- **Quality metadata** ≈ **20 bytes**
- **Total per frame** ≈ **712 bytes**

### **Per Minute** (30 FPS)
- 30 frames/sec × 60 sec = **1,800 frames**
- 1,800 × 712 bytes = **1.28 MB/minute** (uncompressed)
- With JSONB compression: **~500 KB/minute**

### **Per 2-Second Batch** (Our Upload Interval)
- 60 frames × 712 bytes = **42.7 KB**
- Encrypted with AES-256-GCM: **~45 KB** (overhead minimal)

---

## 🔧 **What's Next?**

### **✅ Completed**
1. MediaPipe Pose integration
2. Real-time landmark detection
3. Angle calculation for all major joints
4. Quality assessment
5. Webcam capture UI
6. Skeleton overlay visualization
7. Patient detail page integration

### **🚧 Remaining for MVP**
1. **Keyframe buffering** - Batch frames every 2 seconds
2. **AES-256-GCM encryption** - Client-side encryption before upload
3. **Next.js API route** - `/api/keyframes` for ingestion
4. **Database schema** - `rom_keyframes` table with JSONB
5. **GraphQL mutations** - `createROMKeyframes`, `getROMKeyframes`
6. **Three.js replay** - Skeleton visualization from stored data

---

## 🎯 **Recommended Database Schema** (Based on Real Data)

```sql
CREATE TABLE rom_keyframes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rom_session_id UUID NOT NULL REFERENCES rom_sessions(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- Keyframe data (array of PoseFrame objects)
  payload JSONB NOT NULL,
  
  -- Metadata
  frame_count INTEGER NOT NULL,                    -- Number of frames in this batch
  duration_seconds DECIMAL(10,3) NOT NULL,         -- Duration of capture
  avg_confidence DECIMAL(3,2) NOT NULL,            -- Overall quality (0.0-1.0)
  calibration_metadata JSONB,                      -- Camera settings, view angle, etc.
  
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

## 📝 **Sample Console Output**

When you click "Capture ROM" in the patient detail page, you'll see:

```
✅ MediaPipe Pose initialized {modelComplexity: 1, smoothLandmarks: true, ...}
📹 Camera started
Frame #1: avgConfidence=0.93, quality=EXCELLENT, angles={leftKnee: 89.3°, rightKnee: 88.7°, ...}
Frame #2: avgConfidence=0.94, quality=EXCELLENT, angles={leftKnee: 91.2°, rightKnee: 90.1°, ...}
Frame #3: avgConfidence=0.92, quality=EXCELLENT, angles={leftKnee: 93.5°, rightKnee: 92.8°, ...}
...
💾 Saving ROM session {patientId: "...", frameCount: 1800, duration: 60}
📊 Sample frame data: {t: 1697801234567, landmarks: [...], angles: {...}, quality: {...}}
📹 Camera stopped
🧹 PoseDetector disposed
```

---

## 🚀 **Try It Out!**

1. Start the development server: `npm run dev`
2. Navigate to any patient detail page
3. Click **"Capture ROM"** button in the header
4. Allow camera access
5. Click **"Start Capture"** to begin recording
6. Perform ROM movements (e.g., bend knee)
7. Watch real-time skeleton overlay and angle measurements
8. Click **"Save Session"** to see the captured data in console

The data structure is now well-defined and ready for storage! 🎉

