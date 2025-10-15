# Pose Detection Implementation Plan

## Overview
This document outlines the phased approach to implementing pose detection in the Physio AI mobile app, from initial mock-based development to full production deployment.

## Camera Angle Strategy

### Design Decision: Exercise-Specific Camera Angles

**Rationale**: PoseNet/MoveNet detect 2D keypoints (x, y coordinates) without depth information. Different exercises require different camera angles to accurately measure joint angles:

- **Squats/Lunges**: SIDE_VIEW - Required to measure knee flexion, hip angle, and squat depth
- **Planks/Push-ups**: SIDE_VIEW - Needed for body alignment and elbow angle
- **Shoulder Raises**: FRONT_VIEW - Best for detecting left/right symmetry
- **Single-leg Balance**: FRONT_VIEW - Optimal for stability assessment

### Implementation

Each exercise in the database includes:
```typescript
{
  cameraAngle: 'SIDE_VIEW' | 'FRONT_VIEW' | 'ANGLED_VIEW',
  setupInstructions: 'Place your phone to your side at hip height...'
}
```

### User Flow

1. **Setup Screen** (before exercise):
   - Show visual diagram of camera placement
   - Display `setupInstructions` text
   - Provide distance guide (6-8 feet recommended)
   - Show example photo of correct setup

2. **Angle Validation** (before starting):
   - Auto-detect if pose is visible
   - Check if both shoulders visible (for side view)
   - Warn user if wrong angle detected
   - Allow override for flexibility

3. **During Exercise**:
   - Maintain angle throughout session
   - Alert if user moves out of frame
   - Provide real-time angle feedback

### Future Enhancements (Post-MVP)

- **Multi-angle fusion**: Combine 2+ angles for 3D reconstruction
- **Smart angle detection**: Auto-adjust based on detected pose orientation  
- **MediaPipe 3D**: Upgrade to 3D pose estimation when available
- **AR guides**: Use AR to show ideal camera placement

---

## Phase 1: Foundation with Mock Data (Week 2 - Current)
**Goal**: Build core pose detection logic that works in iOS Simulator without requiring a camera.

### 1.1 Setup Dependencies
**Status**: 🔄 In Progress

Install required packages:
```bash
npm install @tensorflow/tfjs @tensorflow/tfjs-react-native @tensorflow-models/posenet
npm install expo-gl expo-gl-cpp
npm install @react-native-async-storage/async-storage
npm install jpeg-js
```

**Why these packages?**
- `@tensorflow/tfjs`: Core TensorFlow.js library
- `@tensorflow/tfjs-react-native`: React Native bindings for TensorFlow
- `@tensorflow-models/posenet`: Pre-trained pose detection model
- `expo-gl`: Required for TensorFlow.js to work with Expo
- `jpeg-js`: Image processing for test images

### 1.2 Create Pose Detection Service
**Status**: ⏳ Pending

Create `apps/mobile-app/src/services/poseDetectionService.ts`:
- Initialize TensorFlow.js
- Load PoseNet model
- Process static images
- Extract keypoints (17 body joints)
- Calculate joint angles

**Key Functions**:
```typescript
- initializePoseDetection(): Promise<void>
- detectPose(imageUri: string): Promise<Pose>
- calculateJointAngle(point1, point2, point3): number
- getSquatKeypoints(pose): SquatKeypoints
```

### 1.3 Add Test Images
**Status**: ⏳ Pending

Create `apps/mobile-app/assets/test-poses/`:
- `squat-good-form.jpg`: Proper squat form
- `squat-knees-forward.jpg`: Knees past toes
- `squat-shallow.jpg`: Not deep enough
- `squat-back-rounded.jpg`: Poor back posture

These images will be used for testing pose detection without a camera.

### 1.4 Build Skeleton Overlay Component
**Status**: ⏳ Pending

Create `apps/mobile-app/src/components/SkeletonOverlay.tsx`:
- Display detected keypoints as circles
- Draw lines connecting joints
- Color-code joints based on form quality
- Overlay on image or camera feed

### 1.5 Implement Joint Angle Calculations
**Status**: ⏳ Pending

Create `apps/mobile-app/src/utils/angleCalculations.ts`:
- Calculate knee angle (hip-knee-ankle)
- Calculate hip angle (shoulder-hip-knee)
- Calculate back angle (shoulder-hip-vertical)
- Determine if angles are within acceptable ranges

### 1.6 Test with Mock Data
**Status**: ⏳ Pending

Update `ExerciseSessionScreen` to:
- Load test images
- Run pose detection
- Display skeleton overlay
- Show joint angles
- Generate feedback based on angles

**Success Criteria**:
- ✅ Pose detection works on static images
- ✅ Skeleton overlay displays correctly
- ✅ Joint angles are calculated accurately
- ✅ Can test entire flow in iOS Simulator

---

## Phase 2: Camera Integration (Week 2-3)
**Goal**: Connect pose detection to live camera feed on a real device.

### 2.1 Setup Camera Access
**Status**: ⏳ Pending

Install camera package:
```bash
npm install expo-camera
```

Add permissions to `app.json`:
```json
{
  "expo": {
    "plugins": [
      [
        "expo-camera",
        {
          "cameraPermission": "Allow Physio AI to access your camera for exercise tracking."
        }
      ]
    ]
  }
}
```

### 2.2 Create Camera Component
**Status**: ⏳ Pending

Create `apps/mobile-app/src/components/PoseCamera.tsx`:
- Request camera permissions
- Display camera preview
- Capture frames at intervals (e.g., every 100ms)
- Pass frames to pose detection service
- Overlay skeleton on live feed

### 2.3 Optimize Frame Processing
**Status**: ⏳ Pending

Implement frame throttling:
- Process every 3rd frame (to maintain ~10 FPS)
- Resize frames to 257x257 (PoseNet input size)
- Use lower-resolution model for speed

### 2.4 Update ExerciseSessionScreen
**Status**: ⏳ Pending

Replace mock image loading with:
- Live camera feed
- Real-time pose detection
- Continuous joint angle monitoring
- Live feedback display

### 2.5 Test on Real Device
**Status**: ⏳ Pending

**Requirements**:
- Physical iPhone or iPad
- Expo Go app OR custom development build
- Good lighting conditions
- Stable phone mount/tripod

**Testing Checklist**:
- [ ] Camera permissions work
- [ ] Camera feed displays correctly
- [ ] Pose detection runs smoothly (target: 10+ FPS)
- [ ] Skeleton overlay aligns with body
- [ ] Joint angles update in real-time
- [ ] Feedback is accurate and timely

---

## Phase 3: Squat-Specific Form Evaluation (Week 3)
**Goal**: Implement heuristic rules for evaluating squat form.

### 3.1 Define Squat Form Rules
**Status**: ⏳ Pending

Create `apps/mobile-app/src/services/squatEvaluationService.ts`:

**Form Rules**:
1. **Knee Alignment**: Knees should not go past toes
   - Check: knee.x < ankle.x + threshold
2. **Depth**: Hips should go below knee level
   - Check: hip.y > knee.y
3. **Back Angle**: Back should stay relatively straight
   - Check: shoulder-hip angle within 70-110 degrees
4. **Hip Drive**: Hips should rise at same rate as shoulders
   - Track: hip.y and shoulder.y over time

### 3.2 Implement Rep Counting
**Status**: ⏳ Pending

Add rep detection logic:
- Track vertical position of hips
- Detect "down" phase (hip descends)
- Detect "up" phase (hip ascends)
- Count complete rep when full cycle detected
- Prevent double-counting with cooldown period

### 3.3 Generate Real-Time Feedback
**Status**: ⏳ Pending

Feedback system:
- Check form rules every frame
- Accumulate violations
- Display immediate feedback ("Knees too far forward!")
- Calculate form score (0-100) based on violations
- Store feedback for post-session summary

### 3.4 Calculate Form Score
**Status**: ⏳ Pending

Scoring algorithm:
```typescript
formScore = 100 - (violations * penaltyPerViolation)
violations = {
  kneeAlignment: count,
  depth: count,
  backAngle: count,
  hipDrive: count
}
```

### 3.5 Test Accuracy
**Status**: ⏳ Pending

Validation process:
- Record 10 squat videos with known form issues
- Run through detection system
- Compare detected issues with actual issues
- Target: >80% accuracy on form detection

---

## Phase 4: Performance Optimization (Week 4)
**Goal**: Ensure smooth performance on target devices.

### 4.1 Profile Performance
**Status**: ⏳ Pending

Measure:
- FPS (frames per second)
- Frame processing time
- Memory usage
- Battery consumption
- CPU/GPU utilization

### 4.2 Optimize Model Selection
**Status**: ⏳ Pending

Test different models:
- **PoseNet MobileNet v1** (faster, less accurate)
- **PoseNet ResNet50** (slower, more accurate)
- **MoveNet Lightning** (fastest)
- **MoveNet Thunder** (most accurate)

Choose based on device capabilities.

### 4.3 Implement Adaptive Quality
**Status**: ⏳ Pending

Dynamic adjustments:
- Start with high quality
- If FPS drops below 10, reduce quality
- If device heats up, throttle processing
- If battery low, suggest stopping

### 4.4 Add Performance Monitoring
**Status**: ⏳ Pending

Create `apps/mobile-app/src/utils/performanceMonitor.ts`:
- Track FPS
- Log slow frames
- Alert user if performance degrades
- Collect analytics for optimization

### 4.5 Optimize Memory Usage
**Status**: ⏳ Pending

Memory management:
- Dispose of TensorFlow tensors properly
- Clear old frames from memory
- Limit pose history buffer
- Use object pooling for frequent allocations

---

## Phase 5: Enhanced Features (Week 5+)
**Goal**: Add advanced features for better user experience.

### 5.1 Multi-Exercise Support
**Status**: ⏳ Future

Extend beyond squats:
- Lunges
- Push-ups
- Planks
- Shoulder exercises

Each exercise needs:
- Specific keypoints
- Custom form rules
- Unique rep counting logic

### 5.2 Video Recording
**Status**: ⏳ Future

Add ability to:
- Record exercise sessions
- Review form in slow motion
- Share videos with therapist
- Compare side-by-side with ideal form

### 5.3 Advanced Analytics
**Status**: ⏳ Future

Enhanced metrics:
- Range of motion tracking
- Velocity analysis
- Symmetry detection (left vs right)
- Fatigue detection (form degradation over time)

### 5.4 Offline Mode
**Status**: ⏳ Future

Enable offline functionality:
- Download models to device
- Process locally without internet
- Queue sessions for upload when online
- Cache exercise data

### 5.5 AR Guidance
**Status**: ⏳ Future

Augmented reality features:
- Overlay ideal form skeleton
- Show target positions
- Real-time form correction arrows
- 3D visualization of movement

---

## Phase 6: ML Model Upgrade (Post-MVP)
**Goal**: Replace heuristic rules with machine learning model.

### 6.1 Data Collection
**Status**: ⏳ Future

Collect training data:
- Record 1000+ squat sessions
- Label with therapist feedback
- Include various body types
- Cover common form issues

### 6.2 Model Training
**Status**: ⏳ Future

Train custom model:
- Use collected pose data
- Predict form score (regression)
- Classify form issues (classification)
- Validate on test set

### 6.3 Model Deployment
**Status**: ⏳ Future

Deploy to production:
- Convert to TensorFlow Lite
- Optimize for mobile
- A/B test vs heuristic approach
- Gradual rollout

### 6.4 Continuous Learning
**Status**: ⏳ Future

Improve over time:
- Collect user feedback
- Retrain model monthly
- Track accuracy improvements
- Personalize to individual users

---

## Technical Decisions & Rationale

### Why PoseNet for MVP?
- **Pros**: Well-documented, proven in production, good accuracy
- **Cons**: Slower than MoveNet, requires more resources
- **Decision**: Start with PoseNet, migrate to MoveNet if needed

### Why Heuristic Rules First?
- **Pros**: Explainable, debuggable, no training data needed
- **Cons**: Less flexible, may miss edge cases
- **Decision**: Validate concept with rules, upgrade to ML later

### Why Mock Data First?
- **Pros**: Develop without device, faster iteration, easier debugging
- **Cons**: Doesn't test camera integration
- **Decision**: Build foundation first, add camera when ready

### Camera vs Video File?
- **MVP**: Live camera only (simpler)
- **Future**: Support video uploads for therapist review

---

## Success Metrics by Phase

### Phase 1 (Mock Data)
- ✅ Pose detection works on 5+ test images
- ✅ Joint angles calculated with <5° error
- ✅ Skeleton overlay displays correctly
- ✅ Can complete full flow in simulator

### Phase 2 (Camera)
- ✅ Achieves 10+ FPS on iPhone 11 or newer
- ✅ Pose detection accuracy >90% (keypoint detection)
- ✅ Camera permissions work smoothly
- ✅ No crashes during 5-minute session

### Phase 3 (Form Evaluation)
- ✅ Rep counting accuracy >95%
- ✅ Form issue detection accuracy >80%
- ✅ Feedback is relevant and timely
- ✅ Form score correlates with therapist assessment

### Phase 4 (Optimization)
- ✅ Maintains 10+ FPS for 10-minute session
- ✅ Battery drain <10% per 5-minute session
- ✅ Memory usage stable (no leaks)
- ✅ Works on iPhone 8 or newer

### Phase 5 (Enhanced)
- ✅ Supports 3+ exercise types
- ✅ Video recording works smoothly
- ✅ Advanced metrics are accurate
- ✅ User satisfaction >4/5 stars

### Phase 6 (ML)
- ✅ ML model outperforms heuristics by 10%
- ✅ Model inference time <100ms
- ✅ Handles edge cases better
- ✅ Personalizes to user over time

---

## Risk Mitigation

### Risk: Poor Performance on Older Devices
**Mitigation**:
- Test on iPhone 8 (oldest supported)
- Implement adaptive quality
- Provide "low performance mode"
- Clear device requirements in app store

### Risk: Inaccurate Pose Detection
**Mitigation**:
- Test in various lighting conditions
- Require good lighting (show warning)
- Allow manual calibration
- Collect failure cases for improvement

### Risk: User Privacy Concerns
**Mitigation**:
- Process video locally on device
- Don't store raw video (only keypoints)
- Clear privacy policy
- Optional video sharing with therapist

### Risk: Camera Access Denied
**Mitigation**:
- Clear permission request messaging
- Provide manual entry fallback
- Show helpful error messages
- Link to settings for permission change

---

## Development Environment Setup

### For Phase 1 (Simulator)
- ✅ iOS Simulator on Mac
- ✅ Test images in assets
- ✅ No special hardware needed

### For Phase 2+ (Real Device)
- 📱 iPhone 8 or newer (recommended: iPhone 11+)
- 🔌 USB cable or WiFi connection
- 💡 Good lighting setup
- 📐 Phone mount/tripod
- 🏋️ Space to perform exercises

### Recommended Test Setup
```
[Phone on tripod]
    ↓ (2-3 meters)
[User performing squat]
    ↓ (good lighting)
[Well-lit room]
```

---

## Next Steps

### Immediate (Today)
1. ✅ Read and understand this document
2. 🔄 Install Phase 1 dependencies
3. 🔄 Create pose detection service
4. 🔄 Add test images
5. 🔄 Build skeleton overlay

### This Week
1. Complete Phase 1 implementation
2. Test thoroughly in simulator
3. Validate joint angle calculations
4. Prepare for Phase 2 (order phone mount if needed)

### Next Week
1. Begin Phase 2 (camera integration)
2. Test on real device
3. Start Phase 3 (form evaluation)
4. Implement rep counting

---

## Questions & Decisions Needed

### Before Phase 2
- [ ] Do you have access to a physical iOS device?
- [ ] Do you have a phone mount/tripod?
- [ ] What's your target device (iPhone model)?

### Before Phase 3
- [ ] Should we support exercises other than squats in MVP?
- [ ] What's the minimum acceptable form score?
- [ ] How strict should form evaluation be?

### Before Phase 4
- [ ] What's the oldest device we need to support?
- [ ] What's acceptable battery drain per session?
- [ ] Should we support landscape orientation?

---

## Resources & References

### Documentation
- [TensorFlow.js React Native Guide](https://www.tensorflow.org/js/tutorials/setup#react_native)
- [PoseNet Model Card](https://github.com/tensorflow/tfjs-models/tree/master/posenet)
- [Expo Camera Documentation](https://docs.expo.dev/versions/latest/sdk/camera/)

### Example Projects
- [TensorFlow.js Pose Detection Demo](https://github.com/tensorflow/tfjs-models/tree/master/pose-detection)
- [React Native Pose Detection Example](https://github.com/tensorflow/tfjs-examples/tree/master/react-native)

### Research Papers
- PoseNet: [Real-time Human Pose Estimation](https://arxiv.org/abs/1803.08225)
- MoveNet: [Next Generation Pose Detection](https://blog.tensorflow.org/2021/05/next-generation-pose-detection-with-movenet-and-tensorflowjs.html)

---

**Last Updated**: October 12, 2025
**Current Phase**: Phase 1 - Foundation with Mock Data
**Status**: 🔄 In Progress

