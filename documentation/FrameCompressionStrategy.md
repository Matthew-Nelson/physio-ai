# Frame Compression & Upload Strategy

## Current Implementation (MVP)

### Approach: Base64 Encoding
We are using **base64 encoding** for the MVP to transfer frames from the mobile app to the backend.

### Why Base64 for MVP?
1. **Simplicity**: No need for S3, presigned URLs, or complex file management
2. **GraphQL Compatible**: Works directly with GraphQL mutations
3. **Fast to Implement**: Minimal setup required
4. **Good for Testing**: Easy to debug and inspect frame data

### Frame Processing Flow

#### Mobile App (React Native)
```typescript
// 1. Capture frames at 5 FPS
onFrameCaptured={(frame: CameraFrame) => {
  setCapturedFrames(prev => [...prev, frame]);
}}

// 2. Convert to base64 before upload
const base64 = await FileSystem.readAsStringAsync(frame.uri, {
  encoding: FileSystem.EncodingType.Base64,
});

// 3. Send via GraphQL mutation
await logSession({
  variables: {
    input: {
      // ... other fields
      frames: base64Frames,
    },
  },
});
```

#### Backend (Node.js)
```typescript
// Receive frames in GraphQL resolver
logSession: async (_parent, { input }, context) => {
  if (input.frames && input.frames.length > 0) {
    // Forward to ML service
    const mlResult = await mlServiceClient.analyzeExercise(
      input.frames,
      exerciseType,
      input.repCount
    );
    // Use ML results...
  }
}
```

#### ML Service (Python)
```python
# Decode base64 to OpenCV image
img_data = base64.b64decode(base64_string)
nparr = np.frombuffer(img_data, np.uint8)
img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
```

## Frame Size Analysis

### Typical Frame Sizes (iPhone camera at 5 FPS)
- **Compressed JPEG**: ~80-150 KB per frame
- **Base64 encoded**: ~110-200 KB per frame (33% larger due to base64)
- **10-second session**: ~30 frames = 3-6 MB total

### Upload Size Considerations
- **Good Form Session (10s)**: ~3-6 MB
- **Longer Session (30s)**: ~9-18 MB
- **Poor Network**: May timeout on large uploads

## Data Usage Concerns

### User Data Costs
✅ **For MVP, this is acceptable:**
- Most users have unlimited data or WiFi
- 3-6 MB per session is reasonable (similar to 1-2 photos)
- Can add WiFi-only setting in future

### GraphQL Payload Limits
- Apollo Server default: 4 MB (can increase to 50MB)
- Current setup: Works fine for 10-20 second sessions
- For longer sessions, need S3 migration (Phase 2)

## Compression Settings

### Current Settings
```typescript
// expo-camera takePictureAsync
{
  quality: 0.8,        // 80% JPEG quality (good balance)
  base64: false,       // Don't auto-encode (we do it manually)
  skipProcessing: true // Skip EXIF processing for speed
}
```

### Why 80% Quality?
- **0.5 (50%)**: Too blurry, pose detection accuracy drops
- **0.7 (70%)**: Acceptable but keypoints less accurate
- **0.8 (80%)**: ✅ Optimal - good quality, reasonable size
- **1.0 (100%)**: Unnecessary, 2x larger with minimal quality gain

## Future Optimizations (Phase 2+)

### Option 1: S3 Direct Upload (Recommended for Production)
```
Mobile → S3 (presigned URL) → Backend (S3 key only) → ML Service (download from S3)
```
**Benefits:**
- Handles any file size
- Faster GraphQL responses
- Automatic cleanup with S3 lifecycle rules
- Better for HIPAA (encrypted at rest)

**Tradeoffs:**
- More complex setup
- S3 costs (~$0.023/GB storage + $0.09/GB transfer)
- Requires presigned URL generation

### Option 2: WebP Format
```typescript
// Convert JPEG → WebP (25-35% smaller)
quality: 0.8,
format: 'webp'  // If expo-camera supports it
```

### Option 3: Client-Side Resize
```typescript
// Resize to max 720p before upload
const resized = await manipulateAsync(
  frame.uri,
  [{ resize: { width: 1280 } }],
  { compress: 0.8, format: SaveFormat.JPEG }
);
```

### Option 4: Selective Frames
```typescript
// Upload every 2nd frame (2.5 FPS instead of 5 FPS)
if (frameIndex % 2 === 0) {
  capturedFrames.push(frame);
}
```

## Monitoring & Logging

### Current Logging
```typescript
// Mobile app logs
📊 Total frames captured: 30
📸 Processing frame 1/30
📦 Frame 0 size: 145.23 KB
📦 Total upload size: 4356.90 KB

// Backend logs
🎬 [GRAPHQL] Frames received: 30
📦 [GRAPHQL] Frame sizes: Frame 0: 145.23 KB, Frame 1: 147.89 KB...
🚀 [GRAPHQL] Sending frames to ML service...

// ML Service logs
🎬 [ML-SERVICE] Simplified analysis request received
🖼️ [ML-SERVICE] Frames: 30
📦 [ML-SERVICE] Frame 0 - Size: 145.23 KB, Dimensions: 1920x1080
✅ [ML-SERVICE] Analysis complete!
```

### Metrics to Track
- Average frame size
- Total upload size per session
- Upload duration
- ML processing time
- Network errors/timeouts

## Recommendations

### For MVP (Current)
✅ Keep base64 encoding
✅ Use 80% JPEG quality
✅ Limit sessions to 30 seconds max
✅ Add logging for upload sizes
✅ Show progress indicator during upload

### For Phase 2 (Production)
📌 Migrate to S3 direct upload
📌 Add WiFi-only option
📌 Implement client-side resize (max 720p)
📌 Add upload retry logic
📌 Consider WebP if quality is maintained

### For Phase 3 (Scale)
📌 Adaptive quality based on network speed
📌 Progressive upload (upload while recording)
📌 Video upload instead of individual frames
📌 Edge processing (on-device ML for instant feedback)

## Cost Estimates

### Current (Base64)
- **Bandwidth**: Included in Render free tier
- **Storage**: None (frames processed, not stored)
- **Total**: $0 for MVP

### S3 Migration (Phase 2)
- **Storage**: $0.023/GB/month × 10GB = $0.23/month
- **Uploads**: $0.005/1000 requests × 1000 sessions = $5/month
- **Downloads**: $0.09/GB × 10GB = $0.90/month
- **Total**: ~$6/month for 1000 sessions

### At Scale (10,000 sessions/month)
- **S3**: ~$60/month
- **Alternative**: CloudFlare R2 (no egress fees) = ~$15/month

