# Video Compression Strategy

**Current Status:** ✅ Option 1 Implemented (Native Quality Control)  
**Post-MVP:** 📋 Option 2 Available (FFmpeg Advanced Compression)

---

## 🎯 Current Implementation (MVP)

### Option 1: Native Camera Quality Control

**Implementation:** `VideoQuality['480p']` in `recordAsync()`

**File:** `apps/mobile-app/src/screens/ExerciseSessionScreen.tsx`

```typescript
const video = await cameraRef.current.recordAsync({
  maxDuration: 60,
  quality: VideoQuality['480p'], // ← Compression happens during recording
});
```

**Results:**
- 15s session: ~3 MB → ~4 MB base64
- 30s session: ~6 MB → ~8 MB base64
- 60s session: ~12 MB → ~16 MB base64

**Backend Limit:** 25 MB (supports up to 90s sessions)

**Pros:**
- ✅ Zero processing delay
- ✅ No additional dependencies
- ✅ Native performance
- ✅ Works on all devices
- ✅ Good quality for ML analysis

**Cons:**
- ❌ Limited control (preset quality levels only)
- ❌ Larger files than possible with post-processing
- ❌ No custom bitrate/CRF control

---

## 🚀 Post-MVP Enhancement (Option 2)

### FFmpeg-Kit Advanced Compression

**When to Implement:**
- Users frequently hit size limits
- Upload times become an issue
- Server bandwidth costs increase
- Need <3 MB uploads for 30s videos

### Implementation Guide

#### 1. Install Dependencies

```bash
cd apps/mobile-app
npm install ffmpeg-kit-react-native --save
cd ios && pod install && cd ..
```

**Package size:** ~2 MB added to app

#### 2. Create Compression Service

**File:** `apps/mobile-app/src/services/VideoCompressionService.ts`

```typescript
import { FFmpegKit, ReturnCode } from 'ffmpeg-kit-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert } from 'react-native';

interface CompressionOptions {
  quality?: number;      // CRF value (18-32, lower = better quality)
  maxWidth?: number;     // Max width in pixels
  maxHeight?: number;    // Max height in pixels
  fps?: number;          // Target frame rate
  preset?: 'ultrafast' | 'fast' | 'medium' | 'slow';
}

export class VideoCompressionService {
  /**
   * Compress video for optimal upload
   * 
   * @param inputUri - Path to input video
   * @param options - Compression options
   * @returns Path to compressed video
   */
  static async compressVideo(
    inputUri: string,
    options: CompressionOptions = {}
  ): Promise<string> {
    const {
      quality = 28,        // CRF 28 = good quality, small size
      maxWidth = 720,      // 720p width (portrait becomes 720x1280)
      fps = 30,            // 30 FPS
      preset = 'ultrafast' // Fast encoding (mobile device)
    } = options;

    console.log('🗜️ [COMPRESSION] Starting...');
    console.log('📊 [COMPRESSION] Input:', inputUri);

    // Output path in cache directory
    const outputUri = `${FileSystem.cacheDirectory}compressed_${Date.now()}.mp4`;

    // FFmpeg command
    // - Preserves aspect ratio
    // - Limits width (height auto-calculated)
    // - Removes audio (not needed for exercise analysis)
    // - Optimizes for streaming (faststart)
    const command = `-i ${inputUri} \
      -c:v libx264 \
      -preset ${preset} \
      -crf ${quality} \
      -vf "scale='min(${maxWidth},iw)':'min(${maxWidth}*16/9,ih)':force_original_aspect_ratio=decrease" \
      -r ${fps} \
      -an \
      -movflags +faststart \
      ${outputUri}`;

    try {
      const session = await FFmpegKit.execute(command);
      const returnCode = await session.getReturnCode();

      if (ReturnCode.isSuccess(returnCode)) {
        // Log compression stats
        const inputInfo = await FileSystem.getInfoAsync(inputUri);
        const outputInfo = await FileSystem.getInfoAsync(outputUri);

        const inputMB = (inputInfo.size / 1024 / 1024).toFixed(2);
        const outputMB = (outputInfo.size / 1024 / 1024).toFixed(2);
        const reduction = ((1 - outputInfo.size / inputInfo.size) * 100).toFixed(1);

        console.log(`✅ [COMPRESSION] Success!`);
        console.log(`📦 [COMPRESSION] ${inputMB} MB → ${outputMB} MB (${reduction}% reduction)`);

        return outputUri;
      } else {
        const logs = await session.getOutput();
        console.error('❌ [COMPRESSION] Failed:', logs);
        throw new Error('Video compression failed');
      }
    } catch (error) {
      console.error('❌ [COMPRESSION] Error:', error);
      throw error;
    }
  }

  /**
   * Validate video size before upload
   */
  static async validateVideoSize(
    uri: string,
    maxSizeMB: number = 10
  ): Promise<{ valid: boolean; sizeMB: number }> {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    const sizeMB = fileInfo.size / 1024 / 1024;

    return {
      valid: sizeMB <= maxSizeMB,
      sizeMB: parseFloat(sizeMB.toFixed(2))
    };
  }

  /**
   * Get video metadata
   */
  static async getVideoInfo(uri: string): Promise<{
    duration: number;
    width: number;
    height: number;
    fps: number;
    sizeMB: number;
  }> {
    const session = await FFmpegKit.execute(`-i ${uri}`);
    const output = await session.getOutput();
    
    // Parse ffmpeg output for metadata
    // Duration: 00:00:30.00, bitrate: 1234 kb/s
    // Stream #0:0: Video: h264, yuv420p, 720x1280, 30 fps
    
    const durationMatch = output.match(/Duration: (\d{2}):(\d{2}):(\d{2}\.\d{2})/);
    const resolutionMatch = output.match(/(\d+)x(\d+)/);
    const fpsMatch = output.match(/(\d+\.?\d*) fps/);
    
    const fileInfo = await FileSystem.getInfoAsync(uri);
    
    return {
      duration: durationMatch 
        ? parseInt(durationMatch[1]) * 3600 + parseInt(durationMatch[2]) * 60 + parseFloat(durationMatch[3])
        : 0,
      width: resolutionMatch ? parseInt(resolutionMatch[1]) : 0,
      height: resolutionMatch ? parseInt(resolutionMatch[2]) : 0,
      fps: fpsMatch ? parseFloat(fpsMatch[1]) : 30,
      sizeMB: parseFloat((fileInfo.size / 1024 / 1024).toFixed(2))
    };
  }

  /**
   * Cleanup temporary files
   */
  static async cleanup(uri: string): Promise<void> {
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
      console.log('🗑️ [COMPRESSION] Cleaned up:', uri);
    } catch (error) {
      console.warn('⚠️ [COMPRESSION] Cleanup failed:', error);
    }
  }
}
```

#### 3. Update ExerciseSessionScreen

```typescript
// apps/mobile-app/src/screens/ExerciseSessionScreen.tsx
import { VideoCompressionService } from '../services/VideoCompressionService';

const handleComplete = async () => {
  if (!recordedVideoUri) {
    Alert.alert('No Video', 'No video was recorded.');
    return;
  }

  try {
    let videoToUpload = recordedVideoUri;
    
    // Check if compression is needed
    const { valid, sizeMB } = await VideoCompressionService.validateVideoSize(
      recordedVideoUri,
      10 // 10 MB threshold
    );
    
    if (!valid) {
      // Show compression progress
      Alert.alert('Processing', `Compressing ${sizeMB} MB video...`);
      
      console.log('🗜️ Video too large, compressing...');
      const compressedUri = await VideoCompressionService.compressVideo(
        recordedVideoUri,
        {
          quality: 28,     // CRF 28
          maxWidth: 720,   // 720p
          fps: 30          // 30 FPS
        }
      );
      
      videoToUpload = compressedUri;
      
      // Validate compressed video
      const { valid: compressedValid, sizeMB: compressedSize } = 
        await VideoCompressionService.validateVideoSize(compressedUri, 10);
      
      if (!compressedValid) {
        Alert.alert(
          'Video Too Large',
          `Even after compression (${compressedSize} MB), the video is too large. Please record a shorter session.`
        );
        await VideoCompressionService.cleanup(compressedUri);
        return;
      }
    }
    
    // Upload video
    console.log('📤 Uploading video...');
    const videoBase64 = await FileSystem.readAsStringAsync(
      videoToUpload,
      { encoding: FileSystem.EncodingType.Base64 }
    );
    
    const { data } = await logSession({
      variables: {
        input: {
          exerciseId,
          videoData: videoBase64,
          duration,
          // ... other fields
        }
      }
    });
    
    // Cleanup compressed file if created
    if (videoToUpload !== recordedVideoUri) {
      await VideoCompressionService.cleanup(videoToUpload);
    }
    
    if (data?.logSession) {
      onComplete({
        exerciseName,
        repCount: data.logSession.repCount,
        averageFormScore: data.logSession.averageFormScore,
        feedback: data.logSession.feedback,
        duration,
      });
    }
  } catch (error) {
    console.error('❌ Failed to process video:', error);
    Alert.alert('Error', 'Failed to process video. Please try again.');
  }
};
```

#### 4. Update Backend (if needed)

```typescript
// apps/backend/src/main.ts
express.json({ limit: '15mb' }), // With FFmpeg compression, can reduce to 15 MB
```

---

## 📊 Compression Comparison

### 30-Second Portrait Video (720x1280)

| Method | File Size | Base64 Size | Quality | Processing Time | Dependencies |
|--------|-----------|-------------|---------|-----------------|--------------|
| **Native (no compression)** | 45 MB | 60 MB | Excellent | 0s | None |
| **Native 720p** | 15 MB | 20 MB | Very Good | 0s | None |
| **Native 480p (CURRENT)** | 6 MB | 8 MB | Good | 0s | None ✅ |
| **FFmpeg CRF 23** | 8 MB | 10.7 MB | Very Good | 3-5s | ffmpeg-kit |
| **FFmpeg CRF 28** | 4 MB | 5.3 MB | Good | 3-5s | ffmpeg-kit |
| **FFmpeg CRF 32** | 2 MB | 2.7 MB | Acceptable | 2-3s | ffmpeg-kit |

---

## 🎯 Decision Matrix

### When to Stick with Option 1 (Current)
- ✅ MVP/early stage
- ✅ Upload speeds are acceptable
- ✅ Server costs are manageable
- ✅ File sizes < 10 MB
- ✅ Want minimal complexity

### When to Upgrade to Option 2 (FFmpeg)
- ⚠️ Users complain about upload times
- ⚠️ Server bandwidth costs increase
- ⚠️ Need to support longer sessions (>90s)
- ⚠️ Want maximum compression (2-3 MB for 30s)
- ⚠️ Need exact control over bitrate/quality

---

## 🚀 Migration Path

### Step 1: Implement Service (1 day)
- Create `VideoCompressionService.ts`
- Add unit tests
- Test on various devices

### Step 2: Gradual Rollout (1 week)
- A/B test: 50% users get compression
- Monitor upload times, success rates
- Gather user feedback

### Step 3: Full Deployment (1 day)
- Enable for all users
- Update backend limits
- Monitor performance

### Step 4: Optimization (ongoing)
- Tune CRF based on analytics
- Adjust resolution for different exercises
- Add adaptive compression (auto-detect device performance)

---

## 📝 Cost/Benefit Analysis

### Option 1 (Current - Native 480p)
**Costs:**
- Bandwidth: ~8 MB upload per 30s session
- Storage: ~6 MB per video (if stored)

**Benefits:**
- Zero implementation cost ✅
- No processing delay ✅
- No added dependencies ✅

### Option 2 (FFmpeg)
**Costs:**
- Development: 1-2 days
- App size: +2 MB
- Processing time: 3-5s per video
- Battery: Minimal (modern codecs)

**Benefits:**
- Bandwidth: ~5 MB upload per 30s (37% reduction)
- Storage: ~4 MB per video (33% reduction)
- Better control
- Higher quality at same size

**ROI Calculation:**
- 1000 users × 10 sessions/month × 8 MB = 80 GB/month (current)
- 1000 users × 10 sessions/month × 5 MB = 50 GB/month (with FFmpeg)
- **Savings: 30 GB/month = ~$3-5/month in bandwidth costs**
- Break-even: After ~6 months (considering dev time)

---

## ✅ Recommendation

**For MVP:** Stick with Option 1 ✅ (CURRENT)
- Simple, fast, good enough
- Revisit when you have 1000+ users

**For Scale:** Upgrade to Option 2
- Implement when bandwidth costs > $50/month
- Or when user feedback indicates slow uploads
- Expected timeline: 3-6 months post-launch

---

## 📚 Related Documentation

- `documentation/VideoArchitecturePivot.md` - Video architecture decision
- `documentation/VIDEO_PIVOT_IMPLEMENTATION.md` - Implementation details
- `apps/mobile-app/src/screens/ExerciseSessionScreen.tsx` - Current implementation

---

## 🔗 External Resources

- [FFmpeg-Kit React Native](https://github.com/arthenica/ffmpeg-kit/tree/main/react-native)
- [H.264 Encoding Guide](https://trac.ffmpeg.org/wiki/Encode/H.264)
- [CRF Guide](https://slhck.info/video/2017/02/24/crf-guide.html)
- [Expo Camera API](https://docs.expo.dev/versions/latest/sdk/camera/)

