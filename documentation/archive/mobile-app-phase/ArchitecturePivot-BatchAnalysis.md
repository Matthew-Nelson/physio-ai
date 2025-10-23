# Architecture Pivot: Real-time to Batch Analysis

**Date**: October 13, 2025  
**Status**: Approved - Pending Implementation  
**Impact**: High - Changes core pose detection architecture

---

## 📊 Executive Summary

We are pivoting from **real-time on-device pose analysis** to **batch server-side analysis**. This change simplifies the mobile app, improves reliability, enables more sophisticated analysis, and provides a better foundation for future ML improvements.

---

## 🎯 Why This Pivot?

### Technical Challenges with Real-time Approach

1. **Performance Issues**
   - TensorFlow.js on mobile is CPU/battery intensive
   - Running pose detection every second (1 FPS) drains battery
   - Causes device heating during extended sessions

2. **Reliability Problems**
   - `expo-camera`'s `takePictureAsync()` API causing crashes on iOS
   - Frame capture conflicts with camera session management
   - Difficult to debug native camera issues

3. **Limited Analysis Capabilities**
   - On-device can only do basic angle calculations
   - No trend analysis across reps
   - Can't detect fatigue patterns or form degradation
   - Limited by mobile device compute power

4. **Maintenance Burden**
   - Model updates require app store releases
   - Can't A/B test different analysis algorithms
   - Hard to improve without user updates

### Benefits of Batch Analysis Approach

1. **Simpler Mobile App**
   - Just capture frames/video - no heavy processing
   - More reliable (fewer moving parts)
   - Better battery life
   - Faster development

2. **Superior Analysis**
   - Leverage powerful backend ML infrastructure
   - Analyze trends across entire set
   - Detect patterns: fatigue, form breakdown, consistency
   - Compare to population benchmarks
   - Provide richer, more actionable feedback

3. **Scalability & Iteration**
   - Improve models without app updates
   - A/B test different algorithms
   - Add new exercises easily
   - Train custom models on user data
   - Leverage latest ML research

4. **Industry Alignment**
   - Tempo, Tonal, Form all use server-side analysis
   - Users expect 5-10 second processing time
   - Proven UX pattern

---

## 🏗️ Architecture Comparison

### Before: Real-time On-Device Analysis

```
┌─────────────────────────────────────────┐
│         Mobile App (React Native)       │
├─────────────────────────────────────────┤
│                                         │
│  1. Camera captures frame (1 FPS)      │
│  2. TensorFlow.js loads (~10s init)    │
│  3. PoseNet detects keypoints (~1s)    │
│  4. Calculate angles (~10ms)           │
│  5. Validate form (~10ms)              │
│  6. Display feedback (instant)         │
│                                         │
│  Repeat every second...                │
│                                         │
└─────────────────────────────────────────┘
         │
         │ (Only sends final results)
         ▼
┌─────────────────────────────────────────┐
│         Backend (GraphQL)               │
├─────────────────────────────────────────┤
│                                         │
│  - Store session metadata              │
│  - Store aggregated scores             │
│  - No video/frame processing           │
│                                         │
└─────────────────────────────────────────┘
```

**Problems:**
- ❌ Heavy client-side processing
- ❌ Battery drain
- ❌ Crashes from camera API
- ❌ Limited analysis depth
- ❌ Can't improve without app updates

---

### After: Batch Server-Side Analysis

```
┌─────────────────────────────────────────┐
│         Mobile App (React Native)       │
├─────────────────────────────────────────┤
│                                         │
│  1. Camera preview (live)              │
│  2. Capture keyframes (0.5 FPS)        │
│     - Store in memory                  │
│     - ~20 frames per set               │
│  3. User completes set                 │
│  4. Upload frames to backend           │
│  5. Show "Analyzing..." spinner        │
│  6. Receive & display results          │
│                                         │
└─────────────────────────────────────────┘
         │
         │ (Uploads frames batch)
         ▼
┌─────────────────────────────────────────┐
│         Backend (GraphQL + ML)          │
├─────────────────────────────────────────┤
│                                         │
│  1. Receive frames                     │
│  2. Run TensorFlow/PyTorch             │
│  3. Detect poses in all frames         │
│  4. Identify rep boundaries            │
│  5. Calculate angles per rep           │
│  6. Analyze trends across set          │
│  7. Generate comprehensive feedback    │
│  8. Return results to client           │
│                                         │
└─────────────────────────────────────────┘
```

**Benefits:**
- ✅ Light client-side processing
- ✅ Better battery life
- ✅ No camera crashes
- ✅ Deep analysis with trends
- ✅ Easy to improve backend models

---

## 📱 User Experience Changes

### Before (Real-time)
```
1. User starts exercise
2. Camera opens
3. Skeleton overlay appears (after 10s TensorFlow init)
4. Real-time feedback as they squat
5. User finishes set
6. Results saved
```

**UX Issues:**
- Long initialization wait (10 seconds)
- Distracting real-time feedback
- Limited feedback depth

---

### After (Batch)
```
1. User starts exercise
2. Camera opens instantly
3. User performs set (10 reps)
4. User taps "Finish"
5. "Analyzing your form..." (5-10 seconds)
6. Detailed results screen:
   - Overall score
   - Per-rep breakdown
   - Trend analysis
   - Specific recommendations
```

**UX Improvements:**
- ✅ Instant camera start
- ✅ No distractions during exercise
- ✅ Richer, more actionable feedback
- ✅ Acceptable wait time (users expect processing)

---

## 🔄 Migration Plan

### Phase 1: Remove Real-time Processing (Week 1)
**Client Changes:**
- ❌ Remove TensorFlow.js dependencies
- ❌ Remove PoseNet model loading
- ❌ Remove real-time angle calculations
- ❌ Remove skeleton overlay during exercise
- ✅ Keep camera preview
- ✅ Keep manual rep counter

**Backend Changes:**
- None yet (existing session logging still works)

**Result:** Stable app with camera preview, no crashes

---

### Phase 2: Implement Keyframe Capture (Week 1-2)
**Client Changes:**
- ✅ Add frame capture every 0.5 seconds
- ✅ Store frames in memory during set
- ✅ Upload frames batch on set completion
- ✅ Add "Analyzing..." loading state

**Backend Changes:**
- ✅ Create `analyzeExerciseSet` mutation
- ✅ Accept frames upload (multipart/form-data)
- ✅ Store frames temporarily for processing
- ✅ Return placeholder results (stub)

**Result:** End-to-end flow working with stub analysis

---

### Phase 3: Backend ML Analysis (Week 2-3)
**Backend Changes:**
- ✅ Set up Python ML service (TensorFlow/PyTorch)
- ✅ Implement pose detection on frames
- ✅ Implement rep detection algorithm
- ✅ Implement angle calculations
- ✅ Implement form validation
- ✅ Implement trend analysis
- ✅ Generate comprehensive feedback

**Client Changes:**
- ✅ Display detailed analysis results
- ✅ Show per-rep breakdown
- ✅ Show trend visualizations

**Result:** Full batch analysis working

---

### Phase 4: Optimization (Week 3-4)
- ✅ Optimize frame upload size
- ✅ Add video compression
- ✅ Implement caching
- ✅ Add retry logic
- ✅ Improve feedback quality
- ✅ Add exercise-specific analysis

**Result:** Production-ready batch analysis

---

## 📊 Technical Specifications

### Frame Capture
- **Rate**: 2 FPS (0.5 second intervals)
- **Quality**: 0.5 (medium quality)
- **Format**: JPEG
- **Resolution**: 640x480 (downscaled for upload)
- **Storage**: In-memory during set, cleared after upload

### Upload
- **Method**: GraphQL mutation with multipart/form-data
- **Batch Size**: ~20 frames per set (10 reps × 5 seconds)
- **File Size**: ~2-5MB per set
- **Timeout**: 30 seconds
- **Retry**: 3 attempts with exponential backoff

### Backend Processing
- **Service**: Python FastAPI + TensorFlow
- **Model**: MoveNet or MediaPipe (server-side)
- **Processing Time**: 5-10 seconds per set
- **Scaling**: Horizontal (multiple workers)
- **Caching**: Results cached for 24 hours

### Analysis Output
```typescript
interface SetAnalysis {
  overallScore: number; // 0-100
  reps: RepAnalysis[];
  trends: string[];
  recommendations: string[];
  processingTime: number;
}

interface RepAnalysis {
  repNumber: number;
  score: number;
  depth: number; // degrees
  kneeAngle: { min: number; max: number };
  hipAngle: { min: number; max: number };
  backAngle: { min: number; max: number };
  feedback: string[];
  timestamp: number;
}
```

---

## 📈 Success Metrics

### Technical Metrics
- ✅ App crash rate < 0.1%
- ✅ Battery drain < 5% per 30-minute session
- ✅ Analysis processing time < 10 seconds
- ✅ Upload success rate > 99%

### User Experience Metrics
- ✅ User satisfaction with feedback quality > 4.5/5
- ✅ Session completion rate > 95%
- ✅ Feedback actionability score > 4/5

### Business Metrics
- ✅ User retention improved
- ✅ Session frequency increased
- ✅ Feature adoption > 80%

---

## 🚨 Risks & Mitigations

### Risk 1: Network Dependency
**Risk**: Users in poor network areas can't get analysis  
**Mitigation**: 
- Implement offline queue
- Retry uploads when network improves
- Show cached results from previous sessions

### Risk 2: Processing Latency
**Risk**: Backend processing takes too long  
**Mitigation**:
- Optimize ML models
- Use GPU acceleration
- Implement caching
- Set expectations (progress bar)

### Risk 3: Upload Costs
**Risk**: Large uploads consume user data  
**Mitigation**:
- Compress frames aggressively
- Only upload on WiFi (user setting)
- Show data usage warnings

### Risk 4: Backend Costs
**Risk**: ML processing is expensive  
**Mitigation**:
- Optimize model inference
- Use spot instances
- Implement rate limiting
- Consider usage-based pricing

---

## 🎯 Decision Rationale

### Why Now?
1. Current approach has hit technical limits (crashes)
2. Users need better feedback than basic angle checks
3. Backend infrastructure is ready
4. Industry has proven this pattern works

### Why This Approach?
1. **Proven**: Tempo, Tonal, Form use server-side analysis
2. **Scalable**: Easy to improve without app updates
3. **Reliable**: Fewer client-side failure points
4. **Better UX**: Richer feedback worth the wait
5. **Future-proof**: Foundation for advanced ML features

---

## 📚 References

- [Tempo Fitness Architecture](https://tempo.fit)
- [Tonal Technical Blog](https://www.tonal.com/blog)
- [Form Lift Technical Overview](https://www.getform.com)
- [MediaPipe Pose Detection](https://google.github.io/mediapipe/solutions/pose)
- [TensorFlow Lite for Mobile](https://www.tensorflow.org/lite)

## 🔒 Related Documentation

- **HIPAA Compliance**: See `HIPAA-Privacy-Plan.md` for privacy and de-identification strategy
- **Skeleton Overlay**: See `SkeletonOverlayDecision.md` for UI/UX approach
- **Deployment**: See `iOSDeploymentWorkflow.md` for build and deployment processes

---

## ✅ Approval & Next Steps

**Approved By**: Product Team  
**Date**: October 13, 2025  
**Next Action**: Begin Phase 1 implementation

**Implementation Owner**: Development Team  
**Timeline**: 3-4 weeks to full production  
**First Milestone**: Phase 1 complete (stable camera, no crashes)

