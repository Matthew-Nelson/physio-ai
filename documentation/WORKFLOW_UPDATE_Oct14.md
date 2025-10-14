# Workflow Update: Automatic Rep Detection

**Date:** October 14, 2025  
**Changes:** Removed manual rep counting, standardized to 5 FPS

---

## Changes Made

### 1. ✅ Removed Manual Rep Counting

**Before:**
- User had to manually click "+1 Rep" button during exercise
- Required rep count > 0 to submit session
- User-reported rep count sent to backend

**After:**
- ML service automatically detects reps from movement
- No manual counting required
- Backend uses ML-detected rep count

---

### 2. ✅ Standardized Frame Rate to 5 FPS

**Updated:**
- Test recording service: 5 FPS (200ms intervals)
- Real camera: 5 FPS (already configured)
- UI labels: Show "5 FPS" explicitly
- Documentation: Consistent 5 FPS references

---

## UI Changes

### Status Panel (Before)
```
┌─────────────────────┐
│ Reps    Frames  Status │
│  3       15     REC    │
└─────────────────────┘
```

### Status Panel (After)
```
┌────────────────────────┐
│ Duration  Frames  FPS  │
│  10s      50      5    │
└────────────────────────┘
```

### Controls (Before)
```
[▶ Start]  [+1 Rep]  [✓ Finish]
```

### Controls (After)
```
[▶ Start]  [✓ Finish & Analyze]
```

---

## Technical Implementation

### Frontend Changes

#### ExerciseSessionScreen.tsx

**Removed:**
- `repCount` state variable
- `handleIncrementRep` function
- Manual "+1 Rep" button
- Rep count validation on submit

**Added:**
- Estimated rep count calculation: `Math.floor(duration / 3)`
- Frame count validation
- Duration display in UI
- FPS indicator (5 FPS)

**Updated:**
```typescript
// OLD: Check manual rep count
if (repCount === 0) {
  Alert.alert('No Reps', 'Please complete at least one rep before finishing.');
  return;
}

// NEW: Check frames captured
if (capturedFrames.length === 0) {
  Alert.alert('No Frames', 'No frames were captured. Please record your exercise first.');
  return;
}

// Estimate reps for logging (ML will detect actual)
const estimatedReps = Math.max(1, Math.floor(duration / 3));
```

---

### Backend Changes

#### schema.ts

**Updated:**
- Accept estimated rep count from frontend
- Replace with ML-detected rep count after analysis
- Return actual detected rep count to frontend

```typescript
// Use ML-detected rep count
if (mlResult.detected_reps > 0) {
  input.repCount = mlResult.detected_reps;
  console.log(`🔄 [GRAPHQL] Updated rep count to ML-detected: ${mlResult.detected_reps}`);
}
```

---

### Test Recording Service

#### TestRecordingService.ts

**Updated:**
- Frame rate: 2 FPS → 5 FPS (200ms intervals)
- Matches real camera behavior
- Comments updated to reflect 5 FPS

```typescript
// OLD
}, 500); // 2 FPS

// NEW
}, 200); // 5 FPS - matches real camera
```

---

## Data Flow

### Old Workflow
```
1. User clicks Start
2. User performs exercise
3. User manually clicks "+1 Rep" after each rep
4. User clicks Finish
5. Frontend sends repCount (user-counted)
6. Backend saves user-counted reps
```

### New Workflow
```
1. User clicks Start
2. User performs exercise (no manual counting!)
3. Frames captured at 5 FPS automatically
4. User clicks "Finish & Analyze"
5. Frontend estimates reps (duration / 3)
6. Backend sends frames to ML service
7. ML service detects actual reps
8. Backend returns ML-detected rep count
9. Frontend shows actual detected reps
```

---

## Example Logs

### Frontend (Mobile App)
```
🎬 Starting frame processing...
📊 Total frames captured: 50
⏱️ Duration: 10s (estimated 3 reps)
✅ Successfully processed 50 frames
📦 Total upload size: 6234.56 KB
🚀 Uploading frames to backend...
✅ Session save response: {...}
```

### Backend
```
📝 [GRAPHQL] logSession called
🏋️ [GRAPHQL] Exercise ID: 1
🔢 [GRAPHQL] Rep count: 3 (estimated)
🎬 [GRAPHQL] Frames received: 50
🚀 [GRAPHQL] Sending frames to ML service...
✅ [GRAPHQL] ML analysis complete
🎯 [GRAPHQL] Detected reps: 5 (user estimated: 3)
🔄 [GRAPHQL] Updated rep count to ML-detected: 5
💾 [GRAPHQL] Session saved: 2
```

### ML Service
```
🔬 [ML-SERVICE] Starting rep-level movement analysis...
🔍 [REP-DETECTION] Starting rep detection...
  🏃 Rep started at frame 5 (knee: 158.2°)
  ✅ Rep completed at frame 22 (depth: 87.0°)
  // ... 4 more reps
🎯 [REP-DETECTION] Detected 5 reps
✅ [ML-SERVICE] Rep-level analysis complete!
📈 [ML-SERVICE] Overall session score: 87.5
```

---

## User Experience Improvements

### ✅ Simpler Workflow
- One less button to worry about
- No counting while exercising
- Focus on form, not counting

### ✅ More Accurate
- ML detects reps from actual movement
- No human counting errors
- Detects partial reps automatically

### ✅ Better Feedback
```
OLD: "You did 5 reps" (user counted)
NEW: "Detected 5 reps, 1 partial rep" (ML detected)
```

---

## Frame Rate Standardization

### Why 5 FPS?

**Rationale:**
- ✅ Captures enough detail for rep detection
- ✅ Manageable upload size (~6MB per 10s)
- ✅ Fast ML processing (2-5s)
- ✅ Matches exercise tempo (squats ~3s per rep = ~15 frames/rep)

**Tradeoffs:**

| FPS | Frames/10s | Upload Size | Pros | Cons |
|-----|-----------|-------------|------|------|
| 2 | 20 | ~2.5 MB | Small uploads | May miss movements |
| 5 | 50 | ~6 MB | ✅ Good balance | Moderate uploads |
| 10 | 100 | ~12 MB | Very detailed | Large uploads, slow |
| 30 | 300 | ~36 MB | Overkill detail | Too large for mobile |

### Consistency

**Now consistent across:**
- ✅ Real camera (CameraView.tsx): 5 FPS
- ✅ Test recording (TestRecordingService.ts): 5 FPS  
- ✅ ML service expectations: 5 FPS
- ✅ Documentation: 5 FPS

---

## Testing

### How to Test

#### Simulator
```bash
cd apps/mobile-app && npx expo start
# Press 'i' for iOS
```

**Expected:**
1. Start exercise
2. No manual rep button visible
3. Status shows: Duration, Frames, FPS (5)
4. Stop after 10s
5. Click "Finish & Analyze"
6. See estimated reps in logs
7. Session saved (test mode - no ML)

#### Physical Device
```bash
cd apps/mobile-app
npx expo run:ios --device --configuration Release
```

**Expected:**
1. Start exercise
2. Perform 5 squats (~15s)
3. Stop recording
4. Click "Finish & Analyze"
5. ML detects actual reps
6. Results show: "Detected 5 reps"

---

## Migration Notes

### For Existing Sessions
- Old sessions have user-counted reps (still valid)
- New sessions have ML-detected reps
- Both stored the same way in database

### For Documentation
- ✅ Updated all references to 5 FPS
- ✅ Updated workflow diagrams
- ✅ Removed manual counting instructions

---

## Files Modified

### Frontend
- `apps/mobile-app/src/screens/ExerciseSessionScreen.tsx`
  - Removed manual rep counting
  - Added estimated rep calculation
  - Updated UI to show Duration/FPS
  - Removed "+1 Rep" button

### Backend
- `apps/backend/src/schema.ts`
  - Use ML-detected rep count
  - Log rep count updates

### Services
- `apps/mobile-app/src/services/TestRecordingService.ts`
  - Updated to 5 FPS (200ms intervals)

### Documentation
- `WORKFLOW_UPDATE_Oct14.md` (this file)

---

## Summary

### What Changed
- ❌ Removed manual rep counting
- ✅ ML auto-detects reps from movement
- ✅ Standardized to 5 FPS everywhere
- ✅ Simpler, more accurate workflow

### Impact
- **User:** Easier workflow, no counting needed
- **Accuracy:** ML-detected reps more reliable
- **Performance:** Consistent 5 FPS = predictable upload sizes
- **Development:** Cleaner code, fewer states to manage

### Next Steps
- [ ] Test on physical device
- [ ] Validate ML rep detection accuracy
- [ ] Collect user feedback on new workflow
- [ ] Consider adding rep detection confidence score in UI

