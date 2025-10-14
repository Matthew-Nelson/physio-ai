# Full Stack Integration Guide
## Mobile App → Node.js Backend → Python ML Service

This guide explains how to test the complete integration of frame upload and ML analysis.

---

## System Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Mobile App    │────→│  Node.js Backend│────→│  Python ML      │
│  (React Native) │     │  (GraphQL/Apollo)│    │  (FastAPI)      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
   5 FPS frames            Base64 frames          MediaPipe Pose
   (JPEG 80%)              GraphQL mutation       33 keypoints
                           ML client HTTP         Angle calculation
```

---

## Prerequisites

### 1. Node.js Backend Running
```bash
# Terminal 1
cd /Users/matthewnelson/Workspace/physio-ai
nx run backend:serve

# Should see:
# 🚀 Server ready at: http://localhost:4000/graphql
```

### 2. Python ML Service Running
```bash
# Terminal 2
cd /Users/matthewnelson/Workspace/physio-ai
nx run ml-service:start

# Should see:
# INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
# INFO:     Application startup complete.
```

### 3. Mobile App
- **Simulator**: Use test recording (automatic)
- **Physical Device**: Use real camera (automatic detection)

---

## Testing on Simulator (Test Recording Mode)

### Step 1: Start the App
```bash
# Terminal 3
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo start
# Press 'i' for iOS simulator
```

### Step 2: Perform Exercise
1. Login with test credentials
2. Select "Squat" exercise
3. Press **"▶ Start"** button
4. Watch test recording play (43 frames from your iPhone video)
5. Press **"⏹ Stop"** when done
6. Press **"✓ Finish"** button

### Step 3: Monitor Logs

**Mobile App Console (Metro bundler):**
```
🎬 Starting frame processing...
📊 Total frames captured: 43
📸 Processing frame 1/43
📦 Frame 0 size: 145.23 KB
📸 Processing frame 2/43
📦 Frame 1 size: 147.89 KB
...
✅ Successfully processed 43 frames
📦 Total upload size: 6234.56 KB
🚀 Uploading frames to backend...
✅ Session save response: { logSession: { ... } }
```

**Backend Console (Terminal 1):**
```
📝 [GRAPHQL] logSession called
👤 [GRAPHQL] User: 2 John Doe
🏋️ [GRAPHQL] Exercise ID: 1
🔢 [GRAPHQL] Rep count: 5
🎬 [GRAPHQL] Frames received: 43
📦 [GRAPHQL] Frame sizes: Frame 0: 145.23 KB, Frame 1: 147.89 KB...
🚀 [GRAPHQL] Sending frames to ML service...
🤖 [ML-CLIENT] Calling ML service...
📊 [ML-CLIENT] Frames to analyze: 43
🏋️ [ML-CLIENT] Exercise type: squat
📦 [ML-CLIENT] Total upload size: 6234.56 KB
✅ [ML-CLIENT] ML analysis complete!
⏱️ [ML-CLIENT] Analysis duration: 2345ms
📈 [ML-CLIENT] Overall score: 82.5
💬 [ML-CLIENT] Feedback items: 3
✅ [GRAPHQL] ML analysis complete
📈 [GRAPHQL] ML Score: 82.5
💾 [GRAPHQL] Session saved: 2
```

**ML Service Console (Terminal 2):**
```
🎬 [ML-SERVICE] Simplified analysis request received
🏋️ [ML-SERVICE] Exercise type: squat
🖼️ [ML-SERVICE] Frames: 43
🔢 [ML-SERVICE] Rep count: 5
🔍 [ML-SERVICE] Processing frame 1/43
📦 [ML-SERVICE] Frame 0 - Size: 145.23 KB, Dimensions: 1920x1080
🔍 [ML-SERVICE] Processing frame 2/43
📦 [ML-SERVICE] Frame 1 - Size: 147.89 KB, Dimensions: 1920x1080
...
✅ [ML-SERVICE] Analysis complete!
📈 [ML-SERVICE] Overall score: 82.5
🎯 [ML-SERVICE] Valid frames: 41/43
💬 [ML-SERVICE] Summary feedback: ['Good depth on most reps', 'Keep knees behind toes', 'Good back alignment!']
```

---

## Testing on Physical Device (Real Camera)

### Step 1: Deploy to iPhone
```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo run:ios --device --configuration Release
```

### Step 2: Ensure Backend Connectivity
- Mobile app is configured to use **production backend** by default
- For local testing, update `apps/mobile-app/src/lib/apollo-client.ts`:
  ```typescript
  const API_URL = 'http://192.168.1.XXX:4000/graphql'; // Your local IP
  ```

### Step 3: Perform Exercise
1. Position phone for side view (as per setup instructions)
2. Start recording
3. Perform squats
4. Stop and finish

### Step 4: Verify Frame Capture
- Should see real camera feed (no "TEST RECORDING" badge)
- Red recording indicator when active
- Frames captured at 5 FPS (200ms intervals)

---

## Troubleshooting

### ❌ "ML service failed" Error

**Symptom:** Backend logs show ML client error

**Check:**
```bash
# Test ML service health
curl http://localhost:8000/health

# Should return:
# {"status":"healthy","mediapipe":{"version":"0.10.14","model_loaded":true}}
```

**Fix:**
```bash
# Restart ML service
nx run ml-service:start
```

---

### ❌ CORS Error

**Symptom:** Backend → ML service fails with CORS error

**Check:** `apps/ml-service/src/main.py` CORS settings:
```python
allow_origins=[
    "http://localhost:4000",  # ✅ Must include Node.js backend
    "http://127.0.0.1:4000",
]
```

**Fix:** Ensure backend URL is in `allow_origins` list

---

### ❌ No Frames Captured (Physical Device)

**Symptom:** `capturedFrames.length` stays at 0

**Check:**
1. Camera permissions granted?
2. `isCameraReady` state set to `true`?
3. `isRecording` is `true`?

**Debug:**
```typescript
// Add to CameraView.tsx
useEffect(() => {
  console.log('📹 Recording state:', { isRecording, isCameraReady });
}, [isRecording, isCameraReady]);
```

---

### ❌ GraphQL Schema Error

**Symptom:** `Variable "$input" got invalid value... Field "frames" is not defined`

**Check:** Schema updated on backend?
```typescript
// apps/backend/src/schema.ts
input LogSessionInput {
  // ...
  frames: [String!] # ← This must be present
}
```

**Fix:** Restart backend after schema change

---

### ❌ Large Upload Timeout

**Symptom:** Request times out for long sessions

**Solutions:**
1. **Limit session duration** (currently 30s max recommended)
2. **Reduce frame rate** (change to 2 FPS in `CameraView.tsx`)
3. **Increase timeout** (Apollo Client config)
4. **Migrate to S3** (Phase 2)

---

## Data Flow Diagram

### 1. Frame Capture (Mobile App)
```typescript
// CameraView.tsx - every 200ms when recording
cameraRef.current.takePictureAsync({
  quality: 0.8,      // 80% JPEG
  base64: false,
  skipProcessing: true
}) → CameraFrame
```

### 2. Frame Storage (Mobile App)
```typescript
// ExerciseSessionScreen.tsx
onFrameCaptured={(frame) => {
  setCapturedFrames(prev => [...prev, frame]); // Store URI
}}
```

### 3. Base64 Conversion (Mobile App)
```typescript
// ExerciseSessionScreen.tsx - handleComplete()
const base64 = await FileSystem.readAsStringAsync(frame.uri, {
  encoding: FileSystem.EncodingType.Base64,
});
```

### 4. GraphQL Upload (Mobile App → Backend)
```graphql
mutation LogSession($input: LogSessionInput!) {
  logSession(input: {
    exerciseId: "1"
    repCount: 5
    frames: ["base64string1", "base64string2", ...] # ← Base64 frames
  })
}
```

### 5. ML Service Call (Backend → Python)
```typescript
// ml-client.ts
POST http://localhost:8000/analyze-simple
{
  "frames": ["base64string1", ...],
  "exercise_type": "squat",
  "rep_count": 5
}
```

### 6. Pose Detection (Python ML Service)
```python
# main.py
img = decode_base64_image(base64_string)
results = pose.process(img_rgb)
keypoints = extract_keypoints(results)
angles = calculate_squat_angles(keypoints)
feedback = generate_feedback(angles)
```

### 7. Response (Python → Backend → Mobile)
```json
{
  "overall_score": 82.5,
  "summary_feedback": [
    "Good depth on most reps",
    "Keep knees behind toes"
  ],
  "frame_analyses": [
    {
      "frame_number": 0,
      "keypoints": [...],
      "angles": { "left_knee": 95.2, ... },
      "score": 85.0,
      "feedback": ["Good knee angle!"]
    }
  ]
}
```

---

## Performance Benchmarks

### Expected Timings (10-second session, 43 frames)

| Stage | Duration | Notes |
|-------|----------|-------|
| Frame capture | 10s | Real-time (5 FPS) |
| Base64 conversion | 200-500ms | Mobile device |
| GraphQL upload | 500-2000ms | Depends on network |
| ML processing | 2-5s | MediaPipe inference |
| Total (user wait) | 3-6s | After pressing Finish |

### Frame Size Estimates

| Resolution | Quality | Size | Upload (43 frames) |
|------------|---------|------|-------------------|
| 1920×1080 | 80% | 120-150 KB | 5-6 MB |
| 1280×720 | 80% | 60-80 KB | 2.5-3.5 MB |
| 720×480 | 80% | 30-40 KB | 1.3-1.7 MB |

---

## Next Steps

### ✅ Completed
- [x] GraphQL schema accepts frames
- [x] Mobile app converts frames to base64
- [x] Backend forwards frames to ML service
- [x] ML service analyzes frames with MediaPipe
- [x] Results returned to mobile app
- [x] Full logging and traceability

### 🚧 Phase 2 (Next)
- [ ] Display skeleton overlay on results screen
- [ ] Store frame keypoints for replay
- [ ] Add progress indicator during upload/analysis
- [ ] Implement retry logic for failed uploads
- [ ] Add WiFi-only upload option
- [ ] Migrate to S3 for production

### 📌 Phase 3 (Future)
- [ ] Real-time skeleton overlay during recording
- [ ] Client-side frame resize (max 720p)
- [ ] Progressive upload (upload while recording)
- [ ] Video upload instead of individual frames
- [ ] HIPAA compliance (face blurring, encryption)

---

## Quick Reference Commands

### Start All Services
```bash
# Terminal 1 - Backend
nx run backend:serve

# Terminal 2 - ML Service
nx run ml-service:start

# Terminal 3 - Mobile App (Simulator)
cd apps/mobile-app && npx expo start

# Terminal 4 - Mobile App (Device)
cd apps/mobile-app && npx expo run:ios --device --configuration Release
```

### Stop Services
```bash
# Backend/Mobile - Press Ctrl+C in terminal

# ML Service
pkill -f "uvicorn src.main:app"
```

### Health Checks
```bash
# Backend
curl http://localhost:4000/graphql -d '{"query":"{ __typename }"}'

# ML Service
curl http://localhost:8000/health
```

### View Logs
- **Mobile**: Metro bundler terminal
- **Backend**: Terminal 1 output
- **ML Service**: Terminal 2 output

