# Camera Ready State Fix - UPDATED

## Issue
When testing on a physical iPhone, users were experiencing `ERR_CAMERA_OUTPUT_NOT_READY` errors when trying to start recording, even though the camera preview was visible and permissions were granted.

```
Error: Camera is not ready yet. Wait for 'onCameraReady' callback
code: 'ERR_CAMERA_OUTPUT_NOT_READY'
```

## Root Causes

### 1. Missing Permissions (FIXED)
We were never requesting camera and microphone permissions at runtime!

### 2. Unreliable `onCameraReady` Callback (FIXED)
Even after fixing permissions, the `onCameraReady` callback does not fire reliably on physical iOS devices. We need to use a fixed delay instead.

## Solution Implemented

### 1. Added Microphone Permission to app.json

```json
"infoPlist": {
  "NSCameraUsageDescription": "This app needs camera access to analyze your exercise form in real-time.",
  "NSMicrophoneUsageDescription": "This app needs microphone access to record exercise videos.",
  "NSPhotoLibraryUsageDescription": "This app needs photo library access to save exercise session images."
}
```

### 2. Added Permission Hooks

```typescript
import { 
  CameraView as ExpoCamera, 
  CameraType,
  useCameraPermissions,
  useMicrophonePermissions
} from 'expo-camera';

// Inside component:
const [cameraPermission, requestCameraPermission] = useCameraPermissions();
const [microphonePermission, requestMicrophonePermission] = useMicrophonePermissions();
```

### 3. Request Permissions on Mount

```typescript
// Request permissions on mount (for real device only)
useEffect(() => {
  if (!useTestRecording) {
    console.log('🔐 [PERMISSIONS] Requesting camera and microphone permissions...');
    
    const requestPermissions = async () => {
      // Request camera permission
      if (!cameraPermission?.granted) {
        const camResult = await requestCameraPermission();
        if (!camResult.granted) {
          Alert.alert('Camera Permission Required', '...');
          return;
        }
      }
      
      // Request microphone permission
      if (!microphonePermission?.granted) {
        const micResult = await requestMicrophonePermission();
        if (!micResult.granted) {
          Alert.alert('Microphone Permission Required', '...');
          return;
        }
      }
      
      console.log('✅ [PERMISSIONS] All permissions granted');
    };
    
    requestPermissions();
  }
}, [...]);
```

### 4. Enable Recording Immediately + Auto-Retry

**KEY CHANGE:** Instead of waiting for a fixed delay, we enable recording immediately and use an auto-retry mechanism:

```typescript
// Enable recording immediately after permissions are granted (no delay)
useEffect(() => {
  if (!useTestRecording && cameraPermission?.granted && microphonePermission?.granted) {
    console.log('✅ [CAMERA] Permissions granted - enabling recording immediately (no delay)');
    setIsCameraReady(true);
  }
}, [useTestRecording, cameraPermission?.granted, microphonePermission?.granted]);
```

Then in `handleStartRecording`, we retry up to 5 times with 2-second delays:

```typescript
const attemptRecording = async (attemptNumber = 1): Promise<void> => {
  const maxAttempts = 5;
  const delayMs = 2000; // 2 seconds between attempts

  try {
    console.log(`🎥 [CAMERA] Recording attempt ${attemptNumber}/${maxAttempts}`);
    
    const video = await cameraRef.current?.recordAsync({
      maxDuration: 60,
    });
    
    // Success! Process video...
  } catch (error) {
    const err = error as { code?: string; message?: string };
    
    // If camera not ready and we have attempts left, retry after delay
    if (err?.code === 'ERR_CAMERA_OUTPUT_NOT_READY' && attemptNumber < maxAttempts) {
      console.log(`⏳ [CAMERA] Waiting ${delayMs}ms before attempt ${attemptNumber + 1}...`);
      setIsRecording(false);
      
      await new Promise(resolve => setTimeout(resolve, delayMs));
      return attemptRecording(attemptNumber + 1);
    }
    
    // Out of attempts - show error
    Alert.alert('Recording Error', '...');
  }
};
```

### 5. Removed `onCameraReady` Prop

Since the callback doesn't fire reliably, we removed it entirely:

```typescript
<ExpoCamera
  ref={cameraRef}
  style={styles.camera}
  facing={cameraType}
  // NO onCameraReady prop - we use fixed delay instead
>
```

## CORS Configuration (Bonus)
Confirmed that the backend already supports iPhone testing on local network:

```typescript
// Allow any http://192.168.*.* URLs (for local network testing)
if (/^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin)) {
  return callback(null, true);
}
```

No additional CORS configuration needed for iPhone development testing.

## Testing Instructions

### On iPhone (Development Build)

**IMPORTANT: You need to rebuild the app for these changes to take effect!**

1. **Rebuild the app** with the new permissions:
   ```bash
   npx expo prebuild --clean
   npx expo run:ios
   ```

2. Navigate to an exercise session

3. **You'll see permission prompts**:
   - First: "Physio AI would like to access the camera" - **Grant this**
   - Second: "Physio AI would like to access the microphone" - **Grant this**

4. **Button becomes enabled immediately** - You'll see "▶ Start" as soon as permissions are granted

5. Press "Start" to begin recording

6. **The app will automatically retry** if the camera isn't ready yet (up to 5 attempts with 2-second delays)

### Expected Logs

**If it works on first try:**
```
🔐 [PERMISSIONS] Requesting camera and microphone permissions...
📷 [PERMISSIONS] Camera permission: GRANTED
🎤 [PERMISSIONS] Microphone permission: GRANTED
✅ [PERMISSIONS] All permissions granted
✅ [CAMERA] Permissions granted - enabling recording immediately (no delay)
🎥 [CAMERA] Recording attempt 1/5
✅ Video recorded: file://...
```

**If it needs retries (expected on some devices):**
```
🔐 [PERMISSIONS] Requesting camera and microphone permissions...
📷 [PERMISSIONS] Camera permission: GRANTED
🎤 [PERMISSIONS] Microphone permission: GRANTED
✅ [PERMISSIONS] All permissions granted
✅ [CAMERA] Permissions granted - enabling recording immediately (no delay)
🎥 [CAMERA] Recording attempt 1/5
❌ Recording attempt 1 failed: ERR_CAMERA_OUTPUT_NOT_READY
⏳ [CAMERA] Waiting 2000ms before attempt 2...
🎥 [CAMERA] Recording attempt 2/5
❌ Recording attempt 2 failed: ERR_CAMERA_OUTPUT_NOT_READY
⏳ [CAMERA] Waiting 2000ms before attempt 3...
🎥 [CAMERA] Recording attempt 3/5
✅ Video recorded: file://...
```

## If Issues Still Persist

If you still get `ERR_CAMERA_OUTPUT_NOT_READY` after all 5 retry attempts:

### Option 1: Increase retry attempts or delay

In `ExerciseSessionScreen.tsx`, change:
```typescript
const maxAttempts = 10; // Changed from 5 to 10
const delayMs = 3000;    // Changed from 2000 to 3000 (3 seconds)
```

### Option 2: Device-specific troubleshooting

1. **Restart your iPhone** - Sometimes iOS gets into a bad state
2. **Delete the app completely** - Settings > General > iPhone Storage > PhysioAI > Delete App
3. **Reinstall fresh** - Run `npx expo run:ios` again
4. **Check iOS version** - Update to the latest iOS if possible
5. **Try a different iPhone** - Test if it's device-specific
6. **Check available storage** - Low storage can cause camera issues

### Option 3: expo-camera is buggy on your device

This appears to be a known issue with `expo-camera` on certain iOS devices. The camera hardware works (preview shows), but the recording output never initializes properly.

**Workarounds:**
1. **File a bug report with Expo** - Include your device model and iOS version
2. **Migrate to `react-native-vision-camera`** - More reliable but requires:
   - Custom development client (can't use Expo Go)
   - More complex setup
   - Better long-term solution if expo-camera continues to have issues

### Option 4: Use simulator for development

If the issue is device-specific, you can continue development using the simulator which uses mock videos. Test on a physical device periodically or use a different iPhone.
