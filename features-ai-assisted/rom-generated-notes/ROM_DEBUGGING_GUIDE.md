# ROM Debugging Guide

## 🐛 Issues Fixed

### 1. **Angle Calculation Not Implemented**
- **Problem**: The `computeAngles` function was just returning an empty object
- **Fix**: Implemented full 3D angle calculation using vector dot product
- **Result**: Now calculates both left and right shoulder flexion angles in real-time

### 2. **Wrong Angle Calculation Method** ⚠️ **CRITICAL FIX**
- **Problem**: Was measuring internal angle (hip → shoulder → elbow) instead of clinical flexion angle
- **Fix**: Now measuring angle between:
  - **Reference line**: Shoulder → Hip (vertical torso)
  - **Moving line**: Shoulder → Elbow (upper arm)
- **Clinical Standard**: 
  - **0°** = Arm at side (anatomical position)
  - **90°** = Arm forward horizontal
  - **180°** = Arm fully overhead
- **Explanation**: This matches AAOS/APTA goniometry standards for shoulder flexion

### 3. **Movement Detection Logic** ✅ **NOW CORRECT**
- **Fix**: Tracks when angle INCREASES (correct for clinical shoulder flexion)
  - Movement starts when angle exceeds 25° (arm begins to raise)
  - Peak is tracked as the MAXIMUM angle reached
  - Completion when angle reaches and stabilizes at 120°+ (good functional ROM)

### 4. **Which Arm to Track**
- **Decision**: Tracking **LEFT arm** (leftShoulderFlexion)
- **Rationale**: 
  - Easier to standardize on one side
  - Can expand to right arm or bilateral later
  - Clear instructions for patient positioning

### 5. **No Visual Feedback**
- **Problem**: No way to see what was being detected
- **Fix**: Added comprehensive debug panel showing:
  - Left shoulder angle in real-time
  - Right shoulder angle (for reference)
  - Confidence percentage
  - Target range (160-180°)
  - Current state (Waiting/Ready/Recording/Complete)
  - Peak angle reached during movement

## 📊 What You'll See Now

### Debug Panel (Real-time)
```
📊 Real-time Detection
Left Shoulder:  175.3°         Right Shoulder: 178.1°
Confidence:     92%             Target Range:   160-180°
State:          🟢 Ready
```

### State Transitions
1. **⚪ Waiting** - Stand with left arm hanging naturally
   - Skeleton: Gray
   - Looking for angle between 160-180°
   - Need to hold for 10 frames (~0.33s)

2. **🟢 Ready** - Starting pose detected!
   - Skeleton: Green
   - System armed and ready
   - Raise your arm to begin

3. **🔴 Recording** - Movement in progress
   - Skeleton: Red
   - Tracking minimum angle reached
   - System looking for peak and stability

4. **✅ Complete** - Movement captured!
   - Skeleton: Blue
   - All frames saved
   - Ready to save to server

## 🎯 Instructions for Patient

### Camera Setup
- **Distance**: 3-4 feet from camera
- **Position**: Face the camera directly
- **Lighting**: Ensure good lighting, avoid backlighting
- **Framing**: Full upper body visible (head to waist)

### Movement Instructions
1. **Start**: Stand with LEFT arm relaxed by your side
   - Wait for green skeleton (🟢 Ready)
   - Don't move until you see green

2. **Move**: Slowly raise your LEFT arm forward and up
   - Keep arm straight (don't bend elbow)
   - Move smoothly, not too fast
   - Go as high as comfortable

3. **Hold**: Hold at the highest point for 1-2 seconds
   - System needs to detect peak angle
   - Wait for blue skeleton (✅ Complete)

4. **Done**: Lower arm slowly
   - Click "Save Session" to store data

## 🔧 Technical Details

### Angle Calculation
```typescript
// Vector from hip to shoulder
v1 = shoulder - hip

// Vector from shoulder to elbow  
v2 = elbow - shoulder

// Angle between vectors
angle = arccos((v1 · v2) / (|v1| * |v2|)) * 180 / π
```

### Why These Thresholds?

| Position | Clinical Angle | Biomechanical Meaning |
|----------|---------------|----------------------|
| Arm down (resting) | 0-5° | Arm parallel to torso (vertical reference) |
| Arm at 45° forward | 40-50° | Early flexion |
| Arm at 90° forward | 85-95° | Horizontal, perpendicular to torso |
| Arm at 135° | 130-140° | High flexion, near overhead |
| Arm overhead | 175-180° | Maximum flexion, arm parallel to torso |

### Biomechanical Notes
- **Normal shoulder flexion ROM**: 0-180° (clinical standard)
- **Our measurement**: Angle between vertical torso line and upper arm
- **Direct relationship**: Larger angle = more flexion (clinically intuitive!)
- **Why this works**: Matches how clinicians use goniometers in practice

## 🐛 Troubleshooting

### "Waiting for starting pose" never goes green
**Check:**
- Is left shoulder angle showing ~0-20°?
- Is confidence above 70%?
- Is left arm truly relaxed by your side (not raised at all)?
- Are you facing the camera (not sideways)?
- Can system see shoulder, hip, and elbow clearly?

### Movement starts but never completes
**Check:**
- Did you raise arm high enough? (angle should reach 120°+)
- Did you hold at peak for 1-2 seconds?
- Is angle stable (not bouncing around)?
- Are you facing forward (not turning sideways)?

### Skeleton not detected
**Check:**
- Good lighting on your body
- Camera can see full upper body
- Not wearing baggy clothes that hide body shape
- Standing still (not moving around)

### Wrong arm being tracked
**Current:** System only tracks LEFT arm
**Workaround:** Mirror the video or have patient use left arm
**Future:** Add option to switch arms or track bilateral

## 📈 Next Steps

### Immediate (Testing Phase)
- [x] Implement angle calculation
- [x] Add debug output
- [x] Fix threshold values
- [x] Add instructions
- [ ] Test with real patients
- [ ] Validate against goniometer

### Near-term
- [ ] Implement encryption of keyframe data
- [ ] Create server API endpoint for keyframe storage
- [ ] Add database migration for rom_keyframes table
- [ ] Implement Three.js skeleton replay
- [ ] Add comparison view (before/after)

### Long-term
- [ ] Support for right arm / bilateral
- [ ] Multiple movement types (abduction, rotation, etc.)
- [ ] Automatic movement type detection
- [ ] AI-powered form analysis
- [ ] Progress tracking over time
- [ ] Export to PDF reports

## 💡 Tips for Best Results

### For Developers
1. Watch the debug panel - it tells you everything
2. Console logs show state transitions
3. Skeleton color indicates current state
4. If thresholds seem off, check the real-time angle values

### For Clinicians
1. Ensure patient understands which arm to use (LEFT)
2. Check camera framing before starting
3. Demonstrate the movement first
4. Encourage slow, controlled movements
5. Multiple attempts are OK - system will improve

### For Patients
1. Follow the on-screen instructions
2. Wait for green skeleton before moving
3. Move slowly and smoothly
4. Hold at the top for a moment
5. Don't worry if it takes a few tries

