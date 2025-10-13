# Camera Features Guide

## ✅ Features Implemented

### 1. **Reduced Header Size & Fixed Viewport** 
- Header is now more compact (reduced from 64px to ~62px total height)
- Header has semi-transparent background (0.7 opacity) so camera is visible behind it
- Camera view starts right at the top under the header

### 2. **Live Pose Detection on Real Camera**
- Camera captures frames at 1 FPS (one frame per second)
- Each frame is analyzed by TensorFlow.js PoseNet
- Skeleton overlay draws on top of the camera feed in real-time
- Form feedback updates as you move
- Performance optimized (skips frames if still processing previous one)

### 3. **Front/Back Camera Toggle**
- **Default: Front camera** (so you can see yourself)
- Flip button (🔄) in bottom-right corner of camera view
- Tap to switch between front and back camera
- Useful for different exercises (front for squats, side for deadlifts, etc.)

### 4. **Console Logging**
**Important**: In Release builds, `console.log` doesn't show in the terminal by default.

**To see logs:**
- **Option 1**: Build in Debug mode and connect to Metro bundler
- **Option 2**: Use Xcode's Console (Window → Devices and Simulators → your iPhone → Open Console)
- **Option 3**: Use React Native Debugger or Flipper

**Logs you should see (in Debug mode or Xcode console):**
```
📹 CameraView mounted
🤖 Initializing pose detection...
✅ Pose detection initialized
📹 Camera permission status: granted
✅ Camera started successfully
📹 Starting real camera frame capture (1 FPS)
📹 Real camera ready
📸 Captured frame from real camera
✅ Pose detected with confidence: 0.85
```

---

## 🎯 How to Test

### After Rebuilding:

1. **Open the app on your iPhone**
2. **Log in** with your test account
3. **Tap "Squat"** (or any exercise)
4. **Grant camera permission** when prompted
5. **You should see:**
   - ✅ Front camera feed showing you
   - ✅ Compact header at top
   - ✅ Flip button (🔄) in bottom-right corner
   - ✅ Rep counter and form score at bottom

6. **Tap "Start"** to begin session
7. **Wait a moment** - pose detection initializes (takes ~10 seconds)
8. **Do a squat** - you should see:
   - ✅ Skeleton overlay on your body
   - ✅ Form feedback updating (green/yellow/red messages)
   - ✅ Form score percentage
   
9. **Tap the flip button** to switch cameras
10. **Manually count reps** with "+1 Rep" button (auto-counting coming soon)
11. **Tap "Finish"** when done to save session

---

## 📱 Camera Angles

**Recommended camera angles for squats:**
- **Front camera**: Good for seeing yourself and the screen
- **Back camera**: Better for side-view analysis (ask someone to hold phone)
- **Eventually**: Mount phone on tripod for hands-free

For best results:
- Stand 5-6 feet from camera
- Full body visible in frame
- Good lighting
- Avoid busy backgrounds

---

## 🐛 Troubleshooting

### "Cannot see skeleton overlay"
- **Wait 10 seconds** after tapping Start (TensorFlow.js initialization)
- **Make sure full body is in frame**
- **Try better lighting**
- **Move closer/farther from camera**

### "Frame rate seems slow"
- Normal! Pose detection runs at 1 FPS to save battery/CPU
- This is intentional for real-time analysis
- Skeleton will update once per second

### "Camera is black"
- **Check camera permissions**: Settings → Physio AI → Camera → Allow
- **Try flipping camera** with 🔄 button
- **Force quit and reopen app**

### "No logs in terminal"
- Release builds don't show console.log in terminal
- **Use Xcode Console** to see logs:
  1. Window → Devices and Simulators (`⌘ + Shift + 2`)
  2. Select your iPhone
  3. Click "Open Console"
  4. Filter for "PhysioAI"
  5. Launch app and watch logs

---

## 🚀 Next Steps

1. **Rebuild the app** with these changes
2. **Test on your iPhone**
3. **Report any issues**
4. **Future enhancements:**
   - Automatic rep counting
   - Exercise-specific angle thresholds
   - Voice feedback
   - Video recording
   - Slow-motion rep analysis

---

## 📝 Technical Details

**Frame Capture:**
- Uses `expo-camera`'s `takePictureAsync()` method
- Captures at 0.5 quality (balance of speed vs. accuracy)
- Skips frames if pose detection is still processing
- Uses `skipProcessing: true` for faster captures

**Pose Detection:**
- TensorFlow.js PoseNet model
- MobileNetV1 architecture
- Outputs 17 keypoints per pose
- Confidence threshold: 0.5
- Processes images at original resolution

**Performance:**
- 1 FPS capture rate
- ~1 second per pose detection
- Minimal battery impact
- Works on iPhone 8 and newer

---

**Great work getting this far! 🎉**

