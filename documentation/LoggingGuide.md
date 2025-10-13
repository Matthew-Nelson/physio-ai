# Logging Guide for Physio AI

## 📋 Overview

We use a custom logger with **consistent prefixes** to make it easy to filter logs in Xcode Console.

All logs are prefixed with `[PHYSIO]` followed by a category tag.

---

## 🏷️ Log Categories

| Category | Prefix | Usage |
|----------|--------|-------|
| Camera | `[PHYSIO][CAM]` | Camera service, permissions, frame capture |
| Pose Detection | `[PHYSIO][POSE]` | TensorFlow.js, PoseNet, keypoint detection |
| Form Analysis | `[PHYSIO][FORM]` | Angle calculations, form validation, feedback |
| Session | `[PHYSIO][SESSION]` | Start/stop session, rep counting, save |
| API | `[PHYSIO][API]` | GraphQL queries/mutations, network requests |
| Auth | `[PHYSIO][AUTH]` | Login, logout, token management |
| UI | `[PHYSIO][UI]` | Navigation, screen changes |
| Performance | `[PHYSIO][PERF]` | Timing measurements |
| Errors | `[PHYSIO][ERR]` | All errors |
| Warnings | `[PHYSIO][WARN]` | Warnings |

---

## 🔍 Filtering in Xcode Console

### Step 1: Open Xcode Console

1. In Xcode: **Window → Devices and Simulators** (`⌘ + Shift + 2`)
2. Select your iPhone in the left sidebar
3. Click **"Open Console"** button at the bottom
4. Your iPhone's system logs will appear

### Step 2: Filter for Physio AI Logs

In the **search box** at the top right, enter one of these filters:

**Filter all Physio AI logs:**
```
[PHYSIO]
```

**Filter camera logs only:**
```
[PHYSIO][CAM]
```

**Filter pose detection logs only:**
```
[PHYSIO][POSE]
```

**Filter errors only:**
```
[PHYSIO][ERR]
```

**Filter performance logs only:**
```
[PHYSIO][PERF]
```

### Step 3: Save Filter Presets

Xcode Console allows you to save filter presets:
1. Set up your filter
2. Click the filter dropdown
3. Click "Save Current Configuration As..."
4. Name it (e.g., "Physio Camera Logs")

---

## 💻 Usage in Code

### Import the Logger

```typescript
import { logger, startTimer } from '../utils/logger';
```

### Basic Logging

```typescript
// Camera logs
logger.camera('Camera started');
logger.camera('Captured frame:', frameNumber);

// Pose detection logs
logger.pose('Initializing TensorFlow.js...');
logger.pose('Detected pose with confidence:', 0.85);

// Form analysis logs
logger.form('Knee angle:', 95, 'degrees');
logger.form('Form validation:', validationResult);

// Session logs
logger.session('Session started');
logger.session('Rep count:', repCount);

// Errors
logger.error('Failed to initialize camera:', error);

// Warnings
logger.warn('Low confidence pose:', pose.score);
```

### Performance Timing

```typescript
// Option 1: Manual timing
const startTime = Date.now();
// ... do work ...
logger.perf('Pose Detection', startTime);
// Output: [PHYSIO][PERF] Pose Detection: 234ms

// Option 2: Timer helper
const timer = startTimer('Full Initialization');
await initializePoseDetection();
await initializeCamera();
timer.end();
// Output: [PHYSIO][PERF] Full Initialization: 1523ms
```

---

## 📊 Example Log Output

When you run the app and start an exercise session, you'll see logs like this:

```
[PHYSIO][CAM] CameraView mounted
[PHYSIO][POSE] Initializing TensorFlow.js and PoseNet...
[PHYSIO][POSE] ✅ Pose detection initialized
[PHYSIO][CAM] ✅ Camera started successfully
[PHYSIO][CAM] Starting real camera frame capture (1 FPS)
[PHYSIO][PERF] Full initialization: 8234ms
[PHYSIO][CAM] 📸 Captured frame
[PHYSIO][POSE] ✅ Detected (confidence: 0.87)
[PHYSIO][PERF] Pose detection: 892ms
[PHYSIO][FORM] Knee angle: 95°
[PHYSIO][FORM] Form score: 85%
[PHYSIO][CAM] 🔄 Camera flipped to: back
```

---

## 🎯 Common Debugging Scenarios

### "Camera not working"

Filter by: `[PHYSIO][CAM]`

Look for:
- ✅ `Camera started successfully`
- ❌ `Camera permissions denied`
- ❌ `Failed to initialize camera`

### "Pose detection not running"

Filter by: `[PHYSIO][POSE]`

Look for:
- ✅ `Pose detection initialized`
- ✅ `Detected (confidence: ...)`
- ❌ `No pose detected in frame`
- Check `[PERF]` logs - if pose detection takes >2 seconds, it might be slow

### "Form feedback not updating"

Filter by: `[PHYSIO][FORM]`

Look for:
- Form validation logs
- Angle calculations
- Check if pose confidence is too low

### "Session not saving"

Filter by: `[PHYSIO][SESSION]` and `[PHYSIO][API]`

Look for:
- Session start/stop logs
- API mutation logs
- Error logs

---

## 🛠️ Advanced: Combine Filters

You can use multiple filters with Xcode's search operators:

**Camera OR Pose logs:**
```
[PHYSIO][CAM] OR [PHYSIO][POSE]
```

**Only errors:**
```
[PHYSIO][ERR]
```

**Errors AND camera-related:**
```
[PHYSIO][ERR] AND camera
```

**Exclude certain logs:**
```
[PHYSIO] NOT [DEBUG]
```

---

## 📝 Best Practices

1. **Use specific categories**: Don't use `console.log` directly, use `logger.camera()`, `logger.pose()`, etc.
2. **Be concise**: Logs should be readable at a glance
3. **Include context**: Log relevant data (frame numbers, IDs, counts)
4. **Use emojis sparingly**: They help but can clutter
5. **Time expensive operations**: Use `startTimer()` for anything >100ms
6. **Don't log sensitive data**: Never log passwords, tokens, or personal info

---

## 🔄 Migrating Existing Code

Replace old console.log calls with logger calls:

**Before:**
```typescript
console.log('📹 Camera started');
console.error('Failed to detect pose:', error);
```

**After:**
```typescript
logger.camera('Camera started');
logger.error('Failed to detect pose:', error);
```

---

## ✅ Quick Reference Card

```typescript
logger.camera()   // Camera, permissions, frames
logger.pose()     // TensorFlow, PoseNet
logger.form()     // Angles, validation
logger.session()  // Start, stop, reps
logger.api()      // GraphQL, network
logger.auth()     // Login, tokens
logger.ui()       // Navigation
logger.info()     // General info
logger.warn()     // Warnings
logger.error()    // Errors
logger.debug()    // Dev only (stripped in production)
logger.perf()     // Performance timing
startTimer()      // Performance helper
```

**Happy debugging! 🐛**

