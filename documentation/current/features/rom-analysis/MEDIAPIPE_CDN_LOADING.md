# MediaPipe CDN Loading Strategy

## Problem

MediaPipe Pose from npm (`@mediapipe/pose`) is not designed to work as an ES module in webpack/Next.js environments. The library expects to be loaded via script tags and accessed through the global `window` object.

### Error Encountered
```
TypeError: Pose is not a constructor
```

## Solution

**Load MediaPipe dynamically from CDN** instead of importing from npm packages.

### Implementation

1. **Remove npm imports**: Don't use `import { Pose } from '@mediapipe/pose'`
2. **Load scripts dynamically**: Inject script tags into the document head
3. **Access via window object**: Use `window.Pose` and `window.Camera` after scripts load
4. **Define types manually**: Create TypeScript interfaces to maintain type safety

### Code Structure

```typescript
// Load scripts from CDN
await loadMediaPipeScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');
await loadMediaPipeScript('https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js');

// Access via window object
const pose = new window.Pose({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
});

const camera = new window.Camera(videoElement, { ... });
```

### Files Updated

- **`apps/clinician-web/src/lib/mediapipe/use-pose-detector.ts`**
  - Refactored to load MediaPipe from CDN
  - Added `loadMediaPipeScript()` helper function
  - Defined TypeScript interfaces for `window.Pose` and `window.Camera`
  - Removed npm package imports

- **`apps/clinician-web/src/components/rom/ROMCaptureModal.tsx`**
  - No changes needed - hook interface remains the same

### Benefits

1. **✅ No webpack bundling issues**: MediaPipe assets loaded directly from CDN
2. **✅ Smaller bundle size**: MediaPipe not included in webpack bundle
3. **✅ Better caching**: CDN assets cached independently
4. **✅ Type safety maintained**: Manual TypeScript definitions provide IntelliSense
5. **✅ Recommended approach**: Follows MediaPipe's official browser integration pattern

### Potential npm Package Removal

The following npm packages can potentially be removed (optional):
- `@mediapipe/pose`
- `@mediapipe/camera_utils`

However, keeping them installed doesn't hurt and provides type definitions via `index.d.ts`.

### CDN Resources

- **Camera Utils**: https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js
- **Pose**: https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js
- **Pose Assets**: https://cdn.jsdelivr.net/npm/@mediapipe/pose/[file]

### Testing

To verify the fix:
1. Open ROM Capture Modal
2. Should see "Initializing AI model..." (scripts loading)
3. "Start Camera" button should become enabled
4. Click "Start Camera" - webcam should activate
5. MediaPipe should detect pose landmarks and draw skeleton overlay

### Troubleshooting

If scripts fail to load:
- **Check internet connection**: Scripts load from CDN
- **Check browser console**: Look for CORS or network errors
- **Clear browser cache**: Old script versions might be cached
- **Check CDN availability**: Visit https://cdn.jsdelivr.net manually

### Future Considerations

- **Offline support**: Consider hosting MediaPipe assets locally for offline use
- **Version pinning**: Consider pinning specific MediaPipe version (e.g., `@0.5.1675469404`)
- **Loading indicator**: Show loading state while scripts download
- **Error handling**: Retry logic if CDN is temporarily unavailable

