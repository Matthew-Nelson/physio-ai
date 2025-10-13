# Skeleton Overlay Debugging - Issue & Solution

## 🐛 The Problem

The skeleton overlay wasn't visible on test images despite pose detection working correctly.

## 🔍 Root Cause

**Coordinate Scaling Mismatch**

PoseNet returns keypoint coordinates in the **original image pixel space**. For example:
- Original image: 3024x4032 pixels
- Keypoint at: (1512, 2016) - center of image
- Display container: 300x400 pixels

Without scaling, the keypoint at (1512, 2016) would be drawn way outside the 300x400 display area, making the skeleton invisible!

## ✅ The Solution

### 1. **Capture Original Image Dimensions**
Modified `poseDetectionService.ts` to store original image dimensions:

```typescript
const rawImageData = decodeJpeg(imageData, { useTArray: true });
console.log(`📏 Original image dimensions: ${rawImageData.width}x${rawImageData.height}`);

// Store dimensions in pose object
(pose as any).originalWidth = rawImageData.width;
(pose as any).originalHeight = rawImageData.height;
```

### 2. **Calculate Scaling Factors**
Updated `SkeletonOverlay.tsx` to scale keypoints:

```typescript
// Get original dimensions
const origWidth = originalImageWidth || (pose as any).originalWidth || imageWidth;
const origHeight = originalImageHeight || (pose as any).originalHeight || imageHeight;

// Calculate scaling factors
const scaleX = imageWidth / origWidth;  // e.g., 300 / 3024 = 0.099
const scaleY = imageHeight / origHeight; // e.g., 400 / 4032 = 0.099

// Scale all keypoints
const scaledKeypoints = keypoints.map((kp) => ({
  ...kp,
  position: {
    x: kp.position.x * scaleX,  // 1512 * 0.099 = 150 (center of 300px)
    y: kp.position.y * scaleY,  // 2016 * 0.099 = 200 (center of 400px)
  },
}));
```

### 3. **Pass Dimensions Through Props**
Updated `PoseDetectionTestScreen.tsx` to pass original dimensions:

```typescript
<SkeletonOverlay
  pose={selectedResult.pose}
  imageWidth={imageDimensions.width}        // Display: 300
  imageHeight={imageDimensions.height}      // Display: 400
  originalImageWidth={selectedResult.originalImageWidth}   // Original: 3024
  originalImageHeight={selectedResult.originalImageHeight} // Original: 4032
/>
```

## 📊 Debugging Logs Added

The following emoji-tagged logs help debug the issue:

| Emoji | Location | Purpose |
|-------|----------|---------|
| 📏 | `poseDetectionService.ts` | Original image dimensions from JPEG decoder |
| 📍 | `poseDetectionService.ts` | First keypoint position (unscaled) |
| 📐 | `PoseDetectionTestScreen.tsx` | Container dimensions from layout |
| 🎯 | `PoseDetectionTestScreen.tsx` | Data passed to SkeletonOverlay |
| 🦴 | `SkeletonOverlay.tsx` | Component render with props |
| 📊 | `SkeletonOverlay.tsx` | Calculated scaling factors |
| 🔍 | `SkeletonOverlay.tsx` | Keypoint analysis (original vs scaled) |
| ✏️ | `SkeletonOverlay.tsx` | SVG render dimensions |

## 🎨 How to Debug in React Native

### Quick Checks (In Order):

1. **Check Console Logs**
   ```bash
   # Look for these in your Metro bundler terminal:
   📏 Original image dimensions: 3024x4032
   📐 Image container dimensions: { width: 300, height: 400 }
   📊 Scaling factors: { scaleX: '0.099', scaleY: '0.099' }
   🔍 sampleOriginal: { position: { x: 1512, y: 2016 }, score: 0.99 }
   🔍 sampleScaled: { position: { x: 150, y: 200 }, score: 0.99 }
   ```

2. **Use Element Inspector**
   - Shake device or press `Cmd+D` (iOS) / `Cmd+M` (Android)
   - Select "Toggle Element Inspector"
   - Tap on the image area
   - Verify SVG is rendered with correct dimensions

3. **Remote Debugging (Chrome DevTools)**
   - Shake device → "Debug Remote JS"
   - Opens Chrome with debugger
   - Set breakpoints in `SkeletonOverlay.tsx`
   - Inspect `scaledKeypoints` array

4. **Visual Debug Trick**
   Add colored borders to see layout:
   ```typescript
   <View style={{ borderWidth: 2, borderColor: 'red', ...styles.imageContainer }}>
   ```

## 🔧 Testing the Fix

### Expected Behavior:
1. Run any individual test or "Run All Tests"
2. Tap a result card to view detailed view
3. **You should now see:**
   - Cyan lines connecting body joints
   - Colored circles at keypoints:
     - 🟢 Green: High confidence (>0.7)
     - 🟡 Yellow: Medium confidence (0.5-0.7)
     - 🟠 Orange: Low confidence (<0.5)

### Verify Scaling in Logs:
```
📏 Original image dimensions: 3024x4032
📐 Image container dimensions: { width: 343, height: 400 }
📊 Scaling factors: { scaleX: '0.113', scaleY: '0.099' }
🔍 sampleOriginal: { x: 1512, y: 2016 }
🔍 sampleScaled: { x: 171, y: 200 }  ← Should be within display bounds!
```

## 🎯 Key Takeaways

1. **Always scale coordinates** when image display size ≠ processed size
2. **Log extensively** during debugging (remove later for production)
3. **Use emoji tags** to make logs searchable and scannable
4. **React Native debugging** is different from web - use the right tools:
   - Element Inspector for UI hierarchy
   - Console logs for data flow
   - Remote debugging for breakpoints

## 📚 Related Files

- `/apps/mobile-app/src/components/SkeletonOverlay.tsx` - Overlay component with scaling
- `/apps/mobile-app/src/services/poseDetectionService.ts` - Dimension capture
- `/apps/mobile-app/src/screens/PoseDetectionTestScreen.tsx` - Test UI with logging
- `/documentation/ReactNativeDebugging.md` - Full debugging guide

---

**Note**: The extensive logging added is for debugging. In production, consider removing or using a debug flag to conditionally show logs.

