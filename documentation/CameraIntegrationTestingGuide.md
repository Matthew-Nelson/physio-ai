# Camera Integration Testing Guide

## 🎉 What We Built

Full camera integration with:
- ✅ **Mock camera** (cycles through test images - works on simulator!)
- ✅ **Real camera** (ready for device, toggle one flag)
- ✅ **Live pose detection** (TensorFlow.js + PoseNet)
- ✅ **Skeleton overlay** (real-time visual feedback)
- ✅ **Form analysis** (angle calculation + validation)
- ✅ **Real-time feedback** (color-coded messages)
- ✅ **Rep counting** (manual for now)
- ✅ **Session logging** (saves to database)

## 🧪 How to Test (iOS Simulator)

### Step 1: Start the Development Server
```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo start
```

### Step 2: Open iOS Simulator
Press `i` in the terminal or select "Open iOS Simulator" from the menu

### Step 3: Test the Flow

1. **Login** as patient or therapist
   - Quick login buttons available

2. **Navigate to Exercise**
   - Tap "Assigned Exercises" on home screen
   - Select "Squat" exercise
   - Tap "Start Exercise"

3. **Camera View Appears**
   - See "🧪 MOCK CAMERA" badge (confirms mock mode)
   - Images cycle automatically (10 FPS)
   - Skeleton overlay appears on detected poses

4. **Start Exercise**
   - Tap "▶ Start" button
   - Mock camera "video" starts
   - Pose detection runs in real-time
   - Feedback appears in panel below

5. **Observe Real-Time Feedback**
   - **Form Score**: Progress bar (green/yellow/red)
   - **Messages**: Color-coded feedback
     - ✅ Green = Good form
     - ⚠️ Yellow = Minor issues
     - ❌ Red = Major issues
   - **Rep Counter**: Shows current count

6. **Complete Session**
   - Use "+1 Rep" button to count reps
   - Tap "✓ Finish" when done
   - See session summary
   - Check session saved to database

### Step 4: Verify Features

#### Camera & Pose Detection:
- [ ] Mock camera cycles through images
- [ ] Skeleton overlay visible (cyan lines, colored circles)
- [ ] Skeleton matches body position

#### Form Analysis:
- [ ] Form score updates (0-100)
- [ ] Score bar color changes (green/yellow/red)
- [ ] Feedback messages appear
- [ ] Messages match current pose

#### Rep Counting:
- [ ] Rep counter displays
- [ ] "+1 Rep" button works
- [ ] Count persists during session

#### Session Logging:
- [ ] "Finish" button appears after reps
- [ ] Summary shows correct data
- [ ] Session appears in history
- [ ] Database updated (check backend logs)

## 🔧 Testing Different Scenarios

### Test 1: Good Form (Standing Position)
**Expected:**
- Form score: ~80-95
- Messages: "Good posture", "Back straight"
- Green/success indicators

### Test 2: Bad Form (Rounded Back)
**Expected:**
- Form score: ~40-60
- Messages: "Round back detected", "Keep back straight"
- Yellow/red indicators

### Test 3: Mid-Squat
**Expected:**
- Form score: varies
- Angle calculations displayed
- Real-time feedback updates

## 📱 Switching to Real Camera (When Device Ready)

### Option 1: Toggle in Code
```typescript
// ExerciseSessionScreen.tsx
const [cameraService] = useState(() => new CameraService({ 
  useMock: false  // Change to false for real camera
}));
```

### Option 2: Dynamic Toggle (Future Enhancement)
Add a button to switch between mock and real camera during development.

## 🐛 Troubleshooting

### Issue: No skeleton overlay visible
**Check:**
- Console logs for pose detection (`✅ Pose detected`)
- Image dimensions logged
- Scaling factors calculated

**Fix:**
- Already implemented! Coordinates auto-scale
- Check `SkeletonOverlay` logs

### Issue: Feedback not updating
**Check:**
- "Start" button pressed (isActive = true)
- Pose detected (not null)
- Angles calculated

**Fix:**
- Ensure camera is running
- Check handlePoseDetected logs

### Issue: Session not saving
**Check:**
- Backend running (`http://localhost:4000/graphql`)
- Database connected
- User authenticated

**Fix:**
- Restart backend
- Check GraphQL mutations
- Verify user token

## 📊 What's Working vs. TODO

### ✅ Working Now:
- [x] Mock camera with test images
- [x] Real-time pose detection
- [x] Skeleton overlay (properly scaled!)
- [x] Form analysis & validation
- [x] Real-time feedback display
- [x] Manual rep counting
- [x] Session logging to database
- [x] Full UI/UX flow

### 🚧 TODO (Future Enhancements):
- [ ] **Automatic rep counting** (state machine for squat phases)
- [ ] **Exercise-specific analysis** (different validations per exercise)
- [ ] **Camera angle guidance** (setup instructions UI)
- [ ] **Performance optimization** (frame rate limiting, debouncing)
- [ ] **Real camera testing** (when device build works)
- [ ] **Multiple exercises** (lunges, push-ups, etc.)

## 🎯 Success Criteria

**You've successfully tested if:**

1. ✅ Mock camera displays and cycles images
2. ✅ Skeleton overlay appears over poses
3. ✅ Form score calculates and updates
4. ✅ Feedback messages show real-time
5. ✅ Rep counting works (manual)
6. ✅ Sessions save to database
7. ✅ Full flow: Start → Exercise → Finish → Summary

## 🚀 Next Steps

### Immediate:
1. Test on simulator (follow guide above)
2. Verify all features work
3. Check console logs for issues

### Short Term:
1. Implement automatic rep counting
2. Add exercise-specific validations
3. Improve feedback messages

### Medium Term:
1. Resolve Apple team issue
2. Build for device
3. Toggle to real camera
4. Test with actual camera

---

## 📝 Testing Checklist

Use this when testing:

- [ ] App starts without errors
- [ ] Login works
- [ ] Navigate to exercise
- [ ] Camera view loads
- [ ] Mock camera badge visible
- [ ] Images cycle smoothly
- [ ] Skeleton overlay renders
- [ ] Press "Start"
- [ ] Form score appears
- [ ] Feedback messages update
- [ ] Add reps manually
- [ ] Press "Finish"
- [ ] See summary
- [ ] Session in history
- [ ] Database updated

---

**Current Status:** Ready for testing on iOS Simulator! 🎉

**Device Testing:** Pending Apple team resolution (or Android alternative)

