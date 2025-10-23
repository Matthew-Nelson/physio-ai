# Video Architecture Pivot - Decision Document

**Date:** October 14, 2025  
**Status:** APPROVED - Implementation in progress  
**Impact:** HIGH - Full stack architecture change

---

## 🎯 Executive Decision

**Pivot from discrete JPEG frames to H.264 video processing NOW** (before MVP launch).

### Why Now vs. Later?

| Factor | Frames (Current) | Video (New) | Winner |
|--------|------------------|-------------|--------|
| **Upload size** | 1.5 MB (compressed) | 0.5 MB | Video (3x) |
| **Download size** | 5 MB (all frames) | 0.5 MB (keyframes) | Video (10x) |
| **ML quality** | 5 FPS, no temporal data | 30 FPS, temporal analysis | Video |
| **Implementation** | Already done | 2-3 days | Frames |
| **Long-term cost** | High (scales poorly) | Low (efficient) | Video |
| **UX quality** | 150 random frames | 15 critical moments | Video |

**Decision:** Video wins 5 out of 6 factors. The 2-3 day delay is worth it.

---

## 📱 Mobile App Architecture

### Current (Frames):
```typescript
// Capture frames individually
const handleFrameCaptured = (frame: CameraFrame) => {
  setCapturedFrames(prev => [...prev, frame]);
};

// Upload array of compressed images
for (const frame of capturedFrames) {
  const compressed = await manipulateAsync(frame.uri, ...);
  base64Frames.push(await FileSystem.readAsStringAsync(compressed.uri));
}

await logSession({
  input: {
    frames: base64Frames  // 150 elements
  }
});
```

### New (Video):
```typescript
// Record video (simpler!)
const handleStartRecording = async () => {
  const video = await cameraRef.current.recordAsync({
    quality: Camera.Constants.VideoQuality['720p'],
    maxDuration: 60,
    codec: Camera.Constants.VideoCodec.H264
  });
  setRecordedVideoUri(video.uri);
};

// Upload single file
const videoBase64 = await FileSystem.readAsStringAsync(
  recordedVideoUri,
  { encoding: FileSystem.EncodingType.Base64 }
);

await logSession({
  input: {
    videoData: videoBase64  // Single field
  }
});
```

**Key Changes:**
- `camera.takePictureAsync()` → `camera.recordAsync()`
- Remove frame capture interval
- Remove frame compression loop
- Simpler state management (1 video URI vs. array of 150 frames)

---

## 🔧 Backend Changes

### GraphQL Schema:
```graphql
# OLD
input LogSessionInput {
  exerciseId: ID!
  duration: Int
  frames: [String!]  # 150 base64 images
}

# NEW
input LogSessionInput {
  exerciseId: ID!
  duration: Int
  videoData: String!  # Single base64 video
}

# NEW: Response includes keyframe moments
type KeyframeMoment {
  timestamp: Float!        # Seconds into video
  frameImage: String!      # Base64 JPEG
  keypoints: [Keypoint!]!  # MediaPipe landmarks
  momentType: String!      # "rep_start" | "rep_bottom" | "rep_top"
  formScore: Float!
  feedback: [String!]!
}

type Session {
  id: ID!
  # ... existing fields
  keyframeMoments: [KeyframeMoment!]!  # Only critical frames
}
```

### Resolver Changes:
```typescript
// apps/backend/src/schema.ts

Mutation: {
  logSession: async (_parent: unknown, { input }: LogSessionArgs, context: AuthContext) => {
    console.log('🎥 Video received:', (input.videoData.length * 3/4/1024).toFixed(2), 'KB');
    
    // 1. Save video temporarily
    const videoPath = `/tmp/${Date.now()}_exercise.mp4`;
    await fs.writeFile(videoPath, Buffer.from(input.videoData, 'base64'));
    
    // 2. Send to ML service
    const mlResult = await mlServiceClient.analyzeVideo(
      videoPath,
      input.exerciseId
    );
    
    // 3. Extract keyframes at critical moments
    const keyframeMoments = mlResult.keyframe_moments.map(moment => ({
      timestamp: moment.timestamp,
      frameImage: moment.frame_base64,
      keypoints: moment.keypoints,
      momentType: moment.moment_type,
      formScore: moment.form_score,
      feedback: moment.feedback
    }));
    
    // 4. Save session
    const newSession = {
      id: String(sessions.length + 1),
      userId: context.user.id,
      exerciseId: input.exerciseId,
      repCount: mlResult.detected_reps,
      averageFormScore: mlResult.overall_score,
      feedback: mlResult.summary_feedback,
      duration: input.duration,
      keyframeMoments,  // Only 15 frames, not 150
      createdAt: new Date().toISOString()
    };
    
    sessions.push(newSession);
    
    // 5. Cleanup temp video
    await fs.unlink(videoPath);
    
    return newSession;
  }
}
```

---

## 🤖 ML Service Architecture - THE BIG WIN

### Why Video Makes ML BETTER:

#### 1. **Temporal Context** (Impossible with discrete frames)
```python
# With video: Know exact timing between frames
cap = cv2.VideoCapture(video_path)
fps = cap.get(cv2.CAP_PROP_FPS)  # e.g., 30 FPS

# Process all frames
all_keypoints = []
timestamps = []

while cap.isOpened():
    ret, frame = cap.read()
    if not ret:
        break
    
    results = pose_landmarker.detect(frame)
    if results.pose_landmarks:
        keypoints = extract_keypoints(results.pose_landmarks[0])
        all_keypoints.append(keypoints)
        timestamps.append(cap.get(cv2.CAP_PROP_POS_MSEC) / 1000.0)

# Now we can calculate velocity, acceleration!
knee_angles = [calculate_knee_angle(kp) for kp in all_keypoints]
velocity = np.gradient(knee_angles, timestamps)  # deg/s
acceleration = np.gradient(velocity, timestamps)  # deg/s²
```

#### 2. **Better Rep Detection**
```python
def detect_squat_reps_video(keypoints_list, timestamps, fps):
    """
    Detect reps using temporal smoothing
    Current frame-based approach misses reps between frames!
    """
    # Extract hip height over time
    hip_heights = np.array([kp.hip_y for kp in keypoints_list])
    
    # Apply Gaussian smoothing (needs continuous data)
    from scipy.ndimage import gaussian_filter1d
    smoothed_heights = gaussian_filter1d(hip_heights, sigma=fps*0.5)
    
    # Find peaks (standing) and valleys (bottom)
    from scipy.signal import find_peaks
    peaks, _ = find_peaks(smoothed_heights, distance=fps*1.5)  # At least 1.5s apart
    valleys, _ = find_peaks(-smoothed_heights, distance=fps*1.5)
    
    # Match peaks to valleys for complete reps
    reps = []
    for i, valley_idx in enumerate(valleys):
        # Find surrounding peaks
        prev_peaks = peaks[peaks < valley_idx]
        next_peaks = peaks[peaks > valley_idx]
        
        if len(prev_peaks) > 0 and len(next_peaks) > 0:
            start_idx = prev_peaks[-1]
            end_idx = next_peaks[0]
            
            reps.append({
                'start_time': timestamps[start_idx],
                'bottom_time': timestamps[valley_idx],
                'end_time': timestamps[end_idx],
                'depth': hip_heights[start_idx] - hip_heights[valley_idx],
                'duration': timestamps[end_idx] - timestamps[start_idx]
            })
    
    return reps
```

#### 3. **Movement Quality Analysis** (NEW!)
```python
def analyze_movement_quality(keypoints, reps, fps):
    """
    Analyze tempo, smoothness, control
    Only possible with video's temporal data
    """
    feedback = []
    
    for rep in reps:
        # Extract this rep's keypoints
        start_frame = int(rep['start_time'] * fps)
        end_frame = int(rep['end_time'] * fps)
        rep_keypoints = keypoints[start_frame:end_frame]
        
        # 1. Tempo analysis
        descent_duration = rep['bottom_time'] - rep['start_time']
        ascent_duration = rep['end_time'] - rep['bottom_time']
        
        if descent_duration < 1.0:
            feedback.append(f"Rep {len(feedback)+1}: Descent too fast ({descent_duration:.1f}s)")
        
        # 2. Smoothness (jerk analysis)
        knee_angles = [calculate_knee_angle(kp) for kp in rep_keypoints]
        jerk = np.gradient(np.gradient(np.gradient(knee_angles)))
        
        if np.std(jerk) > 100:  # High jerk = jerky movement
            feedback.append(f"Rep {len(feedback)+1}: Movement is jerky - control better")
        
        # 3. Symmetry during movement
        left_knee = [calculate_left_knee_angle(kp) for kp in rep_keypoints]
        right_knee = [calculate_right_knee_angle(kp) for kp in rep_keypoints]
        asymmetry = np.mean(np.abs(np.array(left_knee) - np.array(right_knee)))
        
        if asymmetry > 15:
            feedback.append(f"Rep {len(feedback)+1}: Asymmetric - favor one leg")
    
    return feedback
```

#### 4. **Smart Keyframe Extraction**
```python
def extract_critical_keyframes(video_path, reps):
    """
    Extract frames only at critical moments
    Not all frames - just the important ones!
    """
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    
    keyframe_moments = []
    
    for rep_idx, rep in enumerate(reps):
        # Extract 3 frames per rep
        critical_times = [
            rep['start_time'],    # Starting position
            rep['bottom_time'],   # Deepest point (most important!)
            rep['end_time']       # Ending position
        ]
        
        for time, moment_type in zip(critical_times, ['rep_start', 'rep_bottom', 'rep_top']):
            # Seek to exact timestamp
            cap.set(cv2.CAP_PROP_POS_MSEC, time * 1000)
            ret, frame = cap.read()
            
            if ret:
                # Run MediaPipe on this frame
                results = pose_landmarker.detect(frame)
                
                if results.pose_landmarks:
                    # Encode frame as JPEG
                    _, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                    frame_base64 = base64.b64encode(buffer).decode('utf-8')
                    
                    keyframe_moments.append({
                        'timestamp': time,
                        'frame_base64': frame_base64,
                        'keypoints': extract_keypoints(results.pose_landmarks[0]),
                        'moment_type': moment_type,
                        'form_score': calculate_form_score(results.pose_landmarks[0])
                    })
    
    cap.release()
    return keyframe_moments  # 15 frames for 5 reps, not 900!
```

### Updated ML Endpoint:
```python
# apps/ml-service/src/main.py

from pydantic import BaseModel
from typing import List
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks

class VideoAnalyzeRequest(BaseModel):
    video_data: str  # Base64 encoded video
    exercise_type: str
    duration: int

class KeyframeMoment(BaseModel):
    timestamp: float
    frame_base64: str
    keypoints: List[dict]
    moment_type: str
    form_score: float
    feedback: List[str]

class VideoAnalyzeResponse(BaseModel):
    detected_reps: int
    overall_score: float
    summary_feedback: List[str]
    keyframe_moments: List[KeyframeMoment]

@app.post("/analyze-video", response_model=VideoAnalyzeResponse)
async def analyze_video(request: VideoAnalyzeRequest):
    print(f"🎥 Received video: {len(request.video_data) * 3/4/1024:.2f} KB")
    
    # 1. Save video temporarily
    video_path = f"/tmp/{uuid.uuid4()}.mp4"
    with open(video_path, "wb") as f:
        f.write(base64.b64decode(request.video_data))
    
    # 2. Process video
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    print(f"📹 Video: {fps} FPS")
    
    all_keypoints = []
    timestamps = []
    
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        
        # Convert to RGB for MediaPipe
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
        
        # Detect pose
        results = pose_landmarker.detect(mp_image)
        
        if results.pose_landmarks:
            keypoints = extract_keypoints(results.pose_landmarks[0])
            all_keypoints.append(keypoints)
            timestamps.append(cap.get(cv2.CAP_PROP_POS_MSEC) / 1000.0)
    
    cap.release()
    print(f"✅ Processed {len(all_keypoints)} frames")
    
    # 3. Detect reps with temporal smoothing
    reps = detect_squat_reps_video(all_keypoints, timestamps, fps)
    print(f"🎯 Detected {len(reps)} reps")
    
    # 4. Analyze movement quality
    quality_feedback = analyze_movement_quality(all_keypoints, reps, fps)
    
    # 5. Extract keyframes at critical moments
    keyframe_moments = extract_critical_keyframes(video_path, reps)
    print(f"📸 Extracted {len(keyframe_moments)} keyframes")
    
    # 6. Calculate overall score
    overall_score = np.mean([moment['form_score'] for moment in keyframe_moments])
    
    # 7. Cleanup
    os.remove(video_path)
    
    return VideoAnalyzeResponse(
        detected_reps=len(reps),
        overall_score=overall_score,
        summary_feedback=quality_feedback,
        keyframe_moments=[
            KeyframeMoment(**moment) for moment in keyframe_moments
        ]
    )
```

---

## 🎨 Frontend UX Changes

### Current (All Frames):
```typescript
// SessionResultsScreen.tsx - Shows ALL frames
{session.frames?.map((frame, idx) => (
  <View key={idx}>
    <Image source={{ uri: `data:image/jpeg;base64,${frame}` }} />
    <SkeletonOverlay keypoints={/* all keypoints */} />
  </View>
))}
// Problem: 150 images to scroll through - overwhelming!
```

### New (Keyframe Moments):
```typescript
// SessionResultsScreen.tsx - Shows CRITICAL moments
{session.keyframeMoments?.map((moment, idx) => (
  <View key={idx} style={styles.momentCard}>
    <Text style={styles.momentType}>
      {moment.momentType === 'rep_bottom' ? '🔽 Bottom Position' :
       moment.momentType === 'rep_start' ? '⬆️ Start Position' :
       '✅ End Position'}
    </Text>
    
    <Text>Timestamp: {moment.timestamp.toFixed(1)}s</Text>
    <Text>Form Score: {moment.formScore}/100</Text>
    
    {/* Image with skeleton at critical moment */}
    <View style={styles.frameContainer}>
      <Image 
        source={{ uri: `data:image/jpeg;base64,${moment.frameImage}` }}
        style={styles.frameImage}
      />
      <SkeletonOverlay 
        keypoints={moment.keypoints}
        width={300}
        height={400}
      />
    </View>
    
    {/* Feedback specific to this moment */}
    {moment.feedback.map((fb, fbIdx) => (
      <Text key={fbIdx} style={styles.feedback}>⚠️ {fb}</Text>
    ))}
  </View>
))}

// Benefits:
// - Only 15 images (5 reps × 3 moments)
// - Each image is MEANINGFUL
// - Feedback is moment-specific
// - User can focus on critical positions
```

---

## 📊 Data Flow Comparison

### Current (Frames):
```
Mobile (30s session):
  → Capture 150 frames @ 5 FPS
  → Compress each individually (JPEG 70%)
  → Upload 1.5 MB

Backend:
  → Receive 150 base64 strings
  → Decode all 150
  → Forward to ML service

ML Service:
  → Process 150 discrete frames
  → No temporal data
  → Guess at rep boundaries
  → Return 150 analyses

Backend:
  → Package all 150 frames
  → Return 5 MB to mobile

Mobile:
  → Render 150 skeleton overlays
  → User scrolls through 150 frames
```

### New (Video):
```
Mobile (30s session):
  → Record video @ 30 FPS
  → H.264 compression (hardware!)
  → Upload 0.5 MB

Backend:
  → Receive 1 video file
  → Save temporarily
  → Forward path to ML service

ML Service:
  → Open video with OpenCV
  → Process all 900 frames (30 FPS × 30s)
  → Use temporal data for rep detection
  → Analyze movement quality
  → Extract 15 keyframes at critical moments
  → Return 15 keyframes + analysis

Backend:
  → Package 15 keyframes
  → Return 0.5 MB to mobile

Mobile:
  → Render 15 skeleton overlays
  → User sees only critical moments
```

**Improvements:**
- Upload: 1.5 MB → 0.5 MB (3x faster)
- ML Quality: 5 FPS discrete → 30 FPS temporal (6x more data)
- Download: 5 MB → 0.5 MB (10x faster)
- UX: 150 frames → 15 critical moments (focused review)

---

## 🚀 Implementation Checklist

### Phase 1: Mobile App (Day 1)
- [ ] Update `ExerciseSessionScreen.tsx`:
  - [ ] Replace `takePictureAsync()` with `recordAsync()`
  - [ ] Remove frame capture interval logic
  - [ ] Update state: `capturedFrames` → `recordedVideoUri`
  - [ ] Add recording timer UI
- [ ] Update `LOG_SESSION` mutation in `queries.ts`:
  - [ ] Change `frames: [String!]` → `videoData: String!`
- [ ] Update `TestRecordingService.ts`:
  - [ ] Use mock video file instead of frame sequence
- [ ] Test on simulator with mock video

### Phase 2: Backend (Day 1-2)
- [ ] Update `apps/backend/src/schema.ts`:
  - [ ] Change `frames: [String!]` → `videoData: String!`
  - [ ] Add `KeyframeMoment` type to schema
  - [ ] Add `keyframeMoments: [KeyframeMoment!]!` to `Session` type
- [ ] Update `logSession` resolver:
  - [ ] Save video to `/tmp` or S3
  - [ ] Call `mlServiceClient.analyzeVideo()`
  - [ ] Store keyframe moments
- [ ] Update `ml-client.ts`:
  - [ ] Add `analyzeVideo()` method
  - [ ] Update response types for keyframe moments

### Phase 3: ML Service (Day 2-3)
- [ ] Update `apps/ml-service/requirements.txt`:
  - [ ] Add `scipy==1.11.4` (for signal processing)
- [ ] Add new functions to `main.py`:
  - [ ] `detect_squat_reps_video()` - temporal rep detection
  - [ ] `analyze_movement_quality()` - tempo/smoothness/symmetry
  - [ ] `extract_critical_keyframes()` - smart frame extraction
- [ ] Create `/analyze-video` endpoint:
  - [ ] Accept base64 video
  - [ ] Process with OpenCV VideoCapture
  - [ ] Return keyframe moments
- [ ] Update response models:
  - [ ] `KeyframeMoment` Pydantic model
  - [ ] `VideoAnalyzeResponse` model

### Phase 4: Results UI (Day 3)
- [ ] Update `SessionResultsScreen.tsx`:
  - [ ] Display keyframe moments instead of all frames
  - [ ] Show moment type (start/bottom/top)
  - [ ] Render skeleton on keyframes
  - [ ] Display moment-specific feedback
- [ ] Update `SkeletonOverlay.tsx`:
  - [ ] Ensure compatible with keyframe moments data

### Phase 5: Testing & Documentation (Day 3)
- [ ] Test full flow on simulator
- [ ] Test on physical iPhone
- [ ] Update `documentation/LocalDevelopmentGuide.md`
- [ ] Update `documentation/FullStackIntegrationGuide.md`
- [ ] Document video codec settings

---

## 🎯 Success Metrics

| Metric | Current (Frames) | Target (Video) | Status |
|--------|------------------|----------------|--------|
| Upload size | 1.5 MB | < 0.6 MB | 📋 Pending |
| Download size | 5 MB | < 0.6 MB | 📋 Pending |
| Frame resolution | 5 FPS | 30 FPS analysis | 📋 Pending |
| Keyframes shown | 150 | 15 critical | 📋 Pending |
| Rep detection | Threshold-based | Temporal smoothing | 📋 Pending |
| Movement analysis | Per-frame | Temporal quality | 📋 Pending |

---

## 🔮 Future Enhancements (Post-MVP)

1. **S3 Storage** (Week 4-5):
   - Upload video to S3 directly
   - Pass S3 URL to ML service
   - Store videos for review/training

2. **Advanced ML** (Week 6-8):
   - LSTM for movement pattern recognition
   - Auto-detect exercise type from video
   - Personalized form models

3. **Real-time Preview** (Week 8-10):
   - Show skeleton overlay during recording (simple)
   - Client-side pose detection for live feedback
   - Video analysis for detailed review

---

## ✅ Approval & Next Steps

**Approved by:** User (Matt)  
**Implementation start:** October 14, 2025  
**Expected completion:** October 16-17, 2025 (2-3 days)

**First step:** Update mobile app to record video instead of capturing frames.

Let's begin! 🚀

