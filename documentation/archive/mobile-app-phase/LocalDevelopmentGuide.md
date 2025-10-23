# Local Development Guide - Testing Without iPhone

**Date**: October 13, 2025  
**Purpose**: Enable full workflow testing on iOS Simulator  
**Status**: Ready to use

---

## 🎯 Goal

Test the **complete exercise workflow** on your Mac simulator without deploying to iPhone:

```
Record Exercise → Capture Frames → Upload to Backend → Analyze → Display Results
```

---

## 📦 Setup: One-Time

### Step 1: Record Exercise Videos on Your iPhone

**What to record:**
- 10 squats with good form (side view)
- 10 squats with poor form (side view)
- Any other exercises you want to test

**Tips:**
- Use side view (profile) for best pose detection
- Ensure full body is visible
- Good lighting
- Keep iPhone steady (use tripod if possible)
- 10-15 seconds per video

**Save videos to your Mac:**
- AirDrop, or
- iCloud Photos, or
- USB transfer

---

### Step 2: Extract Frames from Videos

**Install ffmpeg** (if not already installed):
```bash
brew install ffmpeg
```

**Extract frames at 2 FPS** (1 frame every 0.5 seconds):
```bash
# Navigate to your workspace
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app

# Create test-videos directory
mkdir -p assets/test-videos/squat-good-form
mkdir -p assets/test-videos/squat-poor-form

# Extract frames from good form video
ffmpeg -i ~/Desktop/squat_good.mov \
  -vf fps=2 \
  assets/test-videos/squat-good-form/frame_%03d.jpg

# Extract frames from poor form video
ffmpeg -i ~/Desktop/squat_poor.mov \
  -vf fps=2 \
  assets/test-videos/squat-poor-form/frame_%03d.jpg
```

**Result:**
```
assets/test-videos/
├── squat-good-form/
│   ├── frame_001.jpg
│   ├── frame_002.jpg
│   ├── frame_003.jpg
│   └── ... (20-30 frames for 10-15 second video)
└── squat-poor-form/
    ├── frame_001.jpg
    ├── frame_002.jpg
    └── ...
```

---

### Step 3: Update TestRecordingService

**File**: `apps/mobile-app/src/services/TestRecordingService.ts`

**Update the TEST_RECORDINGS array:**
```typescript
export const TEST_RECORDINGS: TestRecording[] = [
  {
    name: 'Good Form Squats',
    type: 'squat-good-form',
    description: '10 reps with excellent form',
    frames: [
      // Add ALL your frames here
      require('../../assets/test-videos/squat-good-form/frame_001.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_002.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_003.jpg'),
      // ... continue for all frames
      require('../../assets/test-videos/squat-good-form/frame_020.jpg'),
    ],
    frameCount: 20, // Update to match actual count
  },
  {
    name: 'Poor Form Squats',
    type: 'squat-poor-form',
    description: '10 reps with common issues',
    frames: [
      require('../../assets/test-videos/squat-poor-form/frame_001.jpg'),
      require('../../assets/test-videos/squat-poor-form/frame_002.jpg'),
      // ... etc
    ],
    frameCount: 18, // Update to match actual count
  },
];
```

**Helper Script** (optional - to generate require() statements):
```bash
# In assets/test-videos/squat-good-form/
ls frame_*.jpg | awk '{printf "require('\''../../assets/test-videos/squat-good-form/%s'\''),\n", $1}'
```

---

## 🚀 Usage: Daily Development

### Start the App

```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo start --clear
# Press 'i' for iOS simulator
```

---

### Test Recording Workflow

1. **Start App** → You'll see dev mode selector (simulator only)

2. **Select "Test Recording"** → Choose a recording to test with

3. **Start Session** → Tap "Start" button

4. **Watch Playback** → Frames play back at 2 FPS (just like real recording)

5. **Stop Recording** → Tap "Stop" when done

6. **Upload Frames** → Tap "Finish" to upload to backend

7. **View Results** → See analysis with skeleton overlays (when backend ready)

---

## 🎨 Current Workflow (MVP)

### Phase 1: Client-Side Only (Current)

```
1. Select test recording
2. "Record" exercise (playback frames)
3. Manual rep counting
4. Save session with placeholder analysis
5. View session summary
```

**Backend**: Not yet implemented  
**Analysis**: Placeholder data

---

### Phase 2: With Backend (Next)

```
1. Select test recording
2. "Record" exercise (playback frames)
3. Manual rep counting
4. Upload frames to backend
5. Backend runs pose detection
6. Backend returns analysis
7. View results with skeleton overlay
```

**Backend**: Python ML service  
**Analysis**: Real pose data

---

## 📁 File Structure

```
apps/mobile-app/
├── assets/
│   ├── test-poses/              # Single images (already exists)
│   │   ├── squat-standing-side.jpeg
│   │   └── ...
│   └── test-videos/             # NEW: Video frame sequences
│       ├── squat-good-form/
│       │   ├── frame_001.jpg
│       │   ├── frame_002.jpg
│       │   └── ...
│       └── squat-poor-form/
│           └── ...
├── src/
│   ├── components/
│   │   └── TestRecordingMode.tsx  # NEW: Dev mode selector
│   └── services/
│       ├── TestRecordingService.ts  # NEW: Loads test frames
│       └── CameraService.ts         # Existing
```

---

## 🔧 Integration with ExerciseSessionScreen

**Option 1: Automatic (Recommended)**

Detect simulator and automatically use test recording:

```typescript
// ExerciseSessionScreen.tsx
const [cameraService] = useState(() => {
  // Auto-detect: use test recording on simulator
  if (Platform.OS === 'ios' && !Constants.isDevice) {
    return new TestRecordingService();
  }
  return new CameraService();
});
```

**Option 2: Manual Selection**

Show dev mode selector first:

```typescript
// App.tsx - add new screen type
type Screen = 
  | { type: 'dev-mode-select' }  // NEW
  | { type: 'exercise-session'; exerciseId: string; useTestRecording?: boolean }
  | ...

// ExerciseSessionScreen.tsx
const [cameraService] = useState(() => {
  if (useTestRecording) {
    const service = new TestRecordingService();
    service.loadRecording('squat-good-form');
    return service;
  }
  return new CameraService();
});
```

---

## 🎯 Testing Scenarios

### Scenario 1: Test Frame Capture
**Purpose**: Verify frames are captured correctly

```
1. Start test recording
2. Verify frame count increases
3. Verify "Stop" button appears
4. Stop recording
5. Check frame count matches expected
```

### Scenario 2: Test Upload Flow
**Purpose**: Verify frames are prepared for upload

```
1. Complete test recording
2. Tap "Finish"
3. Verify frames are converted to upload format
4. (When backend ready) Verify upload succeeds
```

### Scenario 3: Test Results Display
**Purpose**: Verify skeleton overlay renders correctly

```
1. Complete test recording
2. Mock backend response with pose data
3. View results screen
4. Verify skeleton overlay appears on frames
5. Verify feedback displays correctly
```

---

## 🐛 Troubleshooting

### Issue: "No frames loaded"
**Solution**: Check `TEST_RECORDINGS` array in `TestRecordingService.ts`
- Verify `require()` paths are correct
- Verify `frameCount` matches actual number of frames

### Issue: "Images not showing in simulator"
**Solution**: Restart Metro bundler
```bash
# Kill existing Metro
# Press 'r' in Expo to reload
# Or restart with --clear flag
npx expo start --clear
```

### Issue: "Frames playing too fast/slow"
**Solution**: Adjust FPS in `TestRecordingService.ts`
```typescript
// Line ~100
this.playbackIntervalId = setInterval(() => {
  // ...
}, 500); // Change this: 500 = 2 FPS, 1000 = 1 FPS, 250 = 4 FPS
```

---

## 💡 Tips & Best Practices

### Frame Count

**Recommended:** 20-30 frames per exercise set
- 10-second video at 2 FPS = 20 frames
- 15-second video at 2 FPS = 30 frames

**Why 2 FPS?**
- Good balance between file size and smoothness
- Captures key positions of each rep
- Manageable upload size (~1-2 MB)

### Video Quality

**Resolution:** 720p or 1080p is fine
**Format:** Any (ffmpeg handles it)
**Duration:** 10-15 seconds optimal

### Frame Naming

**Consistent naming** helps:
```
frame_001.jpg  ✓ (3 digits, zero-padded)
frame_1.jpg    ✗ (sorting issues)
squat-1.jpg    ✗ (harder to batch process)
```

---

## 📊 Comparison: Dev Methods

| Method | Setup Time | Realism | Backend Testing | iPhone Needed |
|--------|------------|---------|-----------------|---------------|
| **Test Recording** | 30 min (one-time) | ⭐⭐⭐⭐⭐ | ✅ Full | ❌ No |
| **Mock Camera** | 0 min | ⭐⭐ | ⚠️ Limited | ❌ No |
| **Real Camera** | 10 min (each time) | ⭐⭐⭐⭐⭐ | ✅ Full | ✅ Yes |

**Recommendation**: Use **Test Recording** for daily development, **Real Camera** for final testing before release.

---

## 🎬 Quick Start Script

Create a helper script to extract frames faster:

**File**: `tools/scripts/extract-frames.sh`

```bash
#!/bin/bash

# Extract frames from video for test recordings
# Usage: ./extract-frames.sh input.mov output-folder-name

if [ $# -ne 2 ]; then
    echo "Usage: $0 <input-video> <output-folder-name>"
    echo "Example: $0 squat-good.mov squat-good-form"
    exit 1
fi

INPUT_VIDEO=$1
OUTPUT_FOLDER=$2
BASE_DIR="apps/mobile-app/assets/test-videos"

# Create output directory
mkdir -p "$BASE_DIR/$OUTPUT_FOLDER"

# Extract frames at 2 FPS
echo "Extracting frames from $INPUT_VIDEO..."
ffmpeg -i "$INPUT_VIDEO" \
  -vf fps=2 \
  "$BASE_DIR/$OUTPUT_FOLDER/frame_%03d.jpg"

# Count frames
FRAME_COUNT=$(ls -1 "$BASE_DIR/$OUTPUT_FOLDER"/frame_*.jpg | wc -l)
echo "✓ Extracted $FRAME_COUNT frames to $BASE_DIR/$OUTPUT_FOLDER/"

# Generate require() statements
echo ""
echo "Add these to TestRecordingService.ts:"
echo "frames: ["
ls -1 "$BASE_DIR/$OUTPUT_FOLDER"/frame_*.jpg | awk -v folder="$OUTPUT_FOLDER" '{
  gsub(/.*\//, "", $1);
  printf "  require('\''../../assets/test-videos/%s/%s'\''),\n", folder, $1
}'
echo "],"
echo "frameCount: $FRAME_COUNT,"
```

**Make it executable:**
```bash
chmod +x tools/scripts/extract-frames.sh
```

**Usage:**
```bash
./tools/scripts/extract-frames.sh ~/Desktop/squat-good.mov squat-good-form
```

---

## ✅ Next Steps

1. **Record videos on iPhone** (10-15 seconds each)
2. **Transfer to Mac**
3. **Extract frames** using ffmpeg or script
4. **Update TestRecordingService.ts** with frame paths
5. **Test on simulator** using test recordings
6. **Iterate quickly** without iPhone rebuilds

---

## 📚 Related Documentation

- **Pivot Summary**: `PIVOT_IMPLEMENTATION_Summary.md`
- **Skeleton Rendering**: `SkeletonRenderingDecision.md`
- **iOS Deployment**: `iOSDeploymentWorkflow.md`
- **Architecture**: `ArchitecturePivot-BatchAnalysis.md`

---

**Version**: 1.0  
**Last Updated**: October 13, 2025  
**Status**: Ready for Use

