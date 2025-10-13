# Camera Angle Strategy - Design Decision

**Date**: October 13, 2025  
**Status**: ✅ Implemented  
**Decision**: Exercise-specific camera angles with strong UX guidance

---

## Problem Statement

PoseNet and similar 2D pose detection libraries provide keypoint coordinates in screen space (x, y) without depth information (z). This creates a fundamental limitation: **different exercises require different camera angles to accurately measure joint angles and assess form.**

## Options Considered

### Option A: Single Consistent Angle (e.g., Front-Facing)
**Pros:**
- Better UX - users don't need to think about camera placement
- Easier to implement - one code path
- More natural for selfie-style recording
- Can detect left/right asymmetries

**Cons:**
- Limited depth perception
- Cannot measure knee/hip flexion well
- Some exercises impossible to evaluate accurately (squats, lunges)
- Cannot assess critical angles for many movements

### Option B: Exercise-Specific Angles ✅ **SELECTED**
**Pros:**
- Accurate angle measurements for ALL exercises
- Better form feedback quality
- Professional PT-level assessment
- Matches clinical assessment standards

**Cons:**
- More complex UX - users must reposition camera
- Higher initial friction
- Need clear instructions per exercise
- Additional development work

### Option C: Multi-Angle Fusion (Future)
**Pros:**
- Best of both worlds
- 3D reconstruction possible
- Most accurate measurements

**Cons:**
- Requires 2+ devices or complex setup
- Significantly more complex implementation
- Post-MVP feature

## Decision

**We chose Option B: Exercise-Specific Angles** for the MVP.

### Rationale

1. **Accuracy is our core value proposition**
   - Bad angle = bad feedback = user stops using app
   - Physical therapists ALWAYS position patients correctly for assessment
   - Users will tolerate repositioning if feedback is valuable

2. **Technical limitation of 2D pose detection**
   - Side view required for: squats, lunges, push-ups, planks
   - Front view required for: shoulder raises, lateral movements, balance
   - No single angle works for all exercises

3. **Research-backed**
   - Clinical PT assessments use 2+ angles
   - Sagittal plane (side): best for flexion/extension
   - Frontal plane (front): best for lateral movements
   - One well-chosen angle provides 80%+ value

## Implementation

### Schema Changes

Added to Exercise type:
```graphql
type Exercise {
  # ... existing fields
  cameraAngle: CameraAngle
  setupInstructions: String
}

enum CameraAngle {
  SIDE_VIEW
  FRONT_VIEW
  ANGLED_VIEW
}
```

### Database Changes

Updated `exercises` table:
```sql
ALTER TABLE exercises ADD COLUMN camera_angle VARCHAR(50) 
  CHECK (camera_angle IN ('SIDE_VIEW', 'FRONT_VIEW', 'ANGLED_VIEW'));
ALTER TABLE exercises ADD COLUMN setup_instructions TEXT;
```

### Exercise-Specific Angles

| Exercise Type | Camera Angle | Reason |
|--------------|--------------|---------|
| Squats | SIDE_VIEW | Measure knee/hip flexion, squat depth |
| Lunges | SIDE_VIEW | Assess front knee angle, hip alignment |
| Push-ups | SIDE_VIEW | Check body alignment, elbow angle |
| Planks | SIDE_VIEW | Verify straight line from head to heels |
| Shoulder Raises | FRONT_VIEW | Detect left/right asymmetry |
| Single-leg Balance | FRONT_VIEW | Assess stability and alignment |
| Side Planks | FRONT_VIEW | Check body alignment |

### User Experience Flow

**1. Setup Screen** (before exercise):
- Show visual diagram of camera placement
- Display `setupInstructions` text
- Provide distance guide (6-8 feet recommended)
- Show example photo of correct setup
- Allow user to preview their camera angle

**2. Angle Validation** (optional, before starting):
- Auto-detect if pose is visible
- Check if expected keypoints are visible
  - Side view: both shoulders visible
  - Front view: symmetrical shoulders
- Warn user if wrong angle suspected
- Allow override for flexibility

**3. During Exercise**:
- Maintain angle throughout session
- Alert if user moves out of frame
- Provide real-time angle feedback
- Record which angle was used

## Files Modified

1. ✅ `apps/backend/src/schema.ts` - Added cameraAngle enum and fields
2. ✅ `apps/backend/src/database/schema.sql` - Updated exercises table
3. ✅ `apps/mobile-app/src/lib/queries.ts` - Added fields to GraphQL queries
4. ✅ `documentation/PoseDetectionImplementation.md` - Added camera angle section
5. ✅ `apps/mobile-app/assets/test-poses/README.md` - Detailed side-view guidance

## Test Image Requirements

For MVP (squats), all test images must be **SIDE VIEW**:
- `squat-standing-side.jpg` - Starting position
- `squat-bottom-good-side.jpg` - Perfect form at bottom
- `squat-mid-descent-side.jpg` - Halfway down
- `squat-shallow-side.jpg` - Form error: too shallow
- `squat-knees-forward-side.jpg` - Form error: knees past toes
- `squat-back-rounded-side.jpg` - Form error: rounded back

## Future Enhancements (Post-MVP)

1. **Multi-angle fusion**
   - Use 2 devices simultaneously
   - Combine front + side views
   - 3D pose reconstruction

2. **Smart angle detection**
   - Auto-detect user's orientation
   - Adapt feedback based on actual angle
   - Suggest camera repositioning

3. **MediaPipe 3D**
   - Upgrade to 3D pose estimation
   - Requires iOS 14+ and better hardware
   - Provides depth without multiple angles

4. **AR-guided setup**
   - Use ARKit to show ideal camera placement
   - Real-time visual guides
   - Gamified setup experience

## Success Metrics

We'll measure:
- **Setup completion rate**: % users who complete camera setup
- **Angle validation success**: % correct angles on first try
- **User feedback**: Surveys about setup difficulty
- **Session completion**: Do users finish exercises after setup?

## Rollback Plan

If users struggle with camera positioning:
1. Add video tutorial for each exercise
2. Simplify instructions with animated diagrams
3. Allow "skip setup" with warning
4. Fall back to front-view-only mode (degraded accuracy)

## References

- TensorFlow PoseNet documentation
- MediaPipe Pose documentation
- Physical therapy assessment standards (APTA)
- User testing results (when available)

---

**Decision made by**: AI Assistant with user approval  
**Approved by**: User (Matthew)  
**Next review**: After MVP user testing

