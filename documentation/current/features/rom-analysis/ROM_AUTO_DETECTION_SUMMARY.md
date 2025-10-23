# ROM Automatic Start/End Detection - Implementation Summary

## 🎉 **What We Built**

A **fully automatic ROM capture system** with intelligent start/end detection for **shoulder flexion** assessment. No manual buttons needed - the system automatically detects when the patient is in the starting pose, tracks the movement, and stops recording when the movement is complete.

---

## ✅ **Key Features Implemented**

### **1. Automatic State Machine**
The system progresses through 4 distinct states:

#### **State 1: Waiting** (Gray skeleton)
- System watches for starting pose
- Patient must hold arm at side (0-15°) for 10 consecutive frames (~0.33s)
- Visual indicator: "⏳ Waiting for Starting Pose"

#### **State 2: Ready** (Green skeleton)
- Starting pose detected and stable
- System is armed and waiting for movement to begin
- Visual indicator: "✓ Ready - Begin Movement"

#### **State 3: Recording** (Red skeleton, pulsing)
- Movement detected (angle > 15° + 5° threshold)
- All frames automatically captured in memory
- Tracks maximum angle reached
- Visual indicator: "🔴 Recording" + frame count + max angle

#### **State 4: Complete** (Blue skeleton)
- Peak angle detected (>140° for shoulder flexion)
- System waits for stability (5 consecutive frames within 3° of peak)
- Recording automatically stops
- Visual indicator: "✅ Complete" + final stats

---

## 🎯 **Movement Focus: Shoulder Flexion**

**Why shoulder flexion for MVP?**
- ✅ Clear starting pose (arm at side)
- ✅ Clear ending pose (arm overhead)
- ✅ Large ROM (~170°) - easy to detect
- ✅ Natural position (standing, side view)
- ✅ Common PT assessment

**Thresholds:**
- **Starting Pose:** 0-15°
- **Movement Threshold:** 20° (starts recording)
- **Completion Minimum:** 140°
- **Stability Frames:** 5 frames (~0.17s at 30fps)

---

## 🎨 **Visual Feedback System**

### **Skeleton Colors** (State-Based)
- **Gray** - Waiting for starting pose
- **Green** - Ready to begin
- **Red** - Recording movement
- **Blue** - Movement complete
- **Yellow** - Low confidence (poor lighting/occlusion)

### **Status Badges**
- **Movement State** - Large badge at top-left (Waiting/Ready/Recording/Complete)
- **Signal Quality** - Confidence percentage (green >80%, yellow >60%, red <60%)
- **Frame Count** - Shows during recording
- **Max Angle** - Shows peak angle reached

### **Instructions**
- Clear step-by-step instructions shown before starting
- Success message shown after completion

---

## 📦 **Data Captured**

### **Full Recording in Memory** (No Batching)
- All frames stored in browser memory
- Upload happens once at the end
- Typical recording: ~150-450 frames (5-15 seconds)
- Memory usage: ~1 MB per recording

### **Frame Structure**
Each frame contains:
```json
{
  "t": 1697801234567,
  "landmarks": [33 landmarks with x, y, z, confidence],
  "angles": {
    "leftShoulderFlexion": 145.3,
    "rightShoulderFlexion": 12.1,
    // ... other joints
  },
  "quality": {
    "avgConfidence": 0.93,
    "occlusionFlag": false,
    "frameQuality": "EXCELLENT"
  }
}
```

---

## 🧪 **How to Test**

### **Setup**
1. Start dev server: `npm run dev`
2. Navigate to any patient detail page
3. Click "Capture ROM" button in header

### **Test Procedure**
1. **Click "Start Camera"**
   - Grant camera permission if prompted
   - Position yourself in frame (6-8 feet away)
   - Side view works best for shoulder flexion

2. **Get in Starting Pose**
   - Stand with left arm relaxed at your side
   - Wait for skeleton to turn **GREEN**
   - You'll see "✓ Ready - Begin Movement"

3. **Perform Movement**
   - Raise your left arm overhead (forward flexion)
   - Recording starts automatically when you begin moving
   - Skeleton turns **RED** and pulses
   - Keep raising until arm is overhead

4. **Hold at Peak**
   - Hold arm overhead for 1-2 seconds
   - System detects stability
   - Recording automatically stops
   - Skeleton turns **BLUE**
   - See "✅ Complete" message

5. **Save Session**
   - Click "Save Session" button
   - Check browser console for captured data

### **Expected Console Output**
```
✅ Starting pose detected, ready to record
🎬 Recording started
✅ Movement complete! {maxAngle: 168.4, frames: 187}
💾 Saving ROM session {patientId: "...", frameCount: 187, duration: 6.2}
📊 Sample frame data: {...}
```

---

## 🎛️ **Configuration**

### **Thresholds (in ROMCaptureModal.tsx)**
```typescript
const STARTING_POSE_THRESHOLDS = {
  'shoulder-flexion': {
    minAngle: 0,      // Min angle for starting pose
    maxAngle: 15,     // Max angle for starting pose
    side: 'left',     // Which side to track
    angleName: 'leftShoulderFlexion',
  },
};

const MOVEMENT_COMPLETION_THRESHOLDS = {
  'shoulder-flexion': {
    minAngle: 140,           // Minimum angle to consider "complete"
    stabilityFrames: 5,      // Frames to hold at peak
    maxAngle: 180,           // Maximum possible angle
  },
};
```

### **Detection Logic**
- **Ready Frames Required:** 10 frames (~0.33s)
- **Movement Start Threshold:** +5° from max starting angle
- **Peak Detection Tolerance:** ±3°
- **Minimum Confidence:** 70%

---

## 🚀 **Next Steps**

### **Immediate**
1. **Test the system!** Try capturing shoulder flexion
2. **Tune thresholds** if needed based on testing
3. **Add other movements** (knee flexion, hip flexion)

### **Short-Term**
1. **Encryption** - AES-256-GCM before upload
2. **Server API** - `/api/keyframes` endpoint
3. **Database storage** - `rom_keyframes` table
4. **GraphQL mutations** - Save/retrieve keyframes

### **Medium-Term**
1. **Three.js replay** - Visualize stored movements
2. **ROM analysis** - Compare to normal ranges
3. **Progress tracking** - Session-over-session trends

---

## 🐛 **Troubleshooting**

### **System Won't Detect Starting Pose**
- ✅ Ensure arm is truly at side (0-15°)
- ✅ Hold pose steady for at least 0.5 seconds
- ✅ Check signal quality is >70%
- ✅ Improve lighting if needed

### **Recording Won't Stop**
- ✅ Raise arm fully overhead (>140°)
- ✅ Hold position steady for 1-2 seconds
- ✅ Angle must stabilize within 3° for 5 frames

### **Poor Signal Quality**
- ✅ Improve lighting (avoid backlighting)
- ✅ Move closer to camera (but not too close)
- ✅ Ensure full body is in frame
- ✅ Remove occlusions (furniture, other people)

### **Skeleton Not Visible**
- ✅ Check camera is working
- ✅ Ensure MediaPipe loaded (check console)
- ✅ Try refreshing page

---

## 📊 **Performance Metrics**

### **Target Metrics**
- ✅ **Latency:** <100ms per frame
- ✅ **Confidence:** >90% average
- ✅ **Accuracy:** ±3° vs goniometer
- ✅ **Duration:** 5-15 seconds per movement
- ✅ **Memory:** <2 MB per recording

### **Actual Performance** (to be measured)
- **FPS:** 15-30 (depends on device)
- **Detection Delay:** ~0.33s (10 frames)
- **Stop Delay:** ~0.17s (5 frames)

---

## 🎓 **Design Decisions**

### **Why Full-Recording Upload?**
- ✅ Simpler client/server logic
- ✅ Short recordings (<15s) fit easily in memory
- ✅ No risk of partial data loss
- ✅ Single encryption/upload operation
- ✅ Easier to debug

### **Why Automatic Detection?**
- ✅ More professional UX
- ✅ Consistent starting conditions
- ✅ Reduces user error
- ✅ Cleaner data (no pre/post movement frames)
- ✅ Enables unattended operation (future)

### **Why Shoulder Flexion First?**
- ✅ Most reliable landmarks (shoulder, hip, elbow)
- ✅ Largest ROM for easier detection
- ✅ Common clinical assessment
- ✅ Easy for patient to perform
- ✅ Clear start/end poses

---

**Ready to test!** 🚀 Try capturing your first shoulder flexion assessment!

