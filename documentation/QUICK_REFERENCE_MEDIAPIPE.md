# MediaPipe Quick Reference

## 33 Landmarks Map

```
FACE (0-10):
0: nose               7: left_ear
1: left_eye_inner     8: right_ear
2: left_eye           9: mouth_left
3: left_eye_outer    10: mouth_right
4: right_eye_inner
5: right_eye
6: right_eye_outer

UPPER BODY (11-22):
11: left_shoulder    17: left_pinky     21: left_thumb
12: right_shoulder   18: right_pinky    22: right_thumb
13: left_elbow       19: left_index
14: right_elbow      20: right_index
15: left_wrist
16: right_wrist

LOWER BODY (23-32):
23: left_hip         29: left_heel
24: right_hip        30: right_heel
25: left_knee        31: left_foot_index
26: right_knee       32: right_foot_index
27: left_ankle
28: right_ankle
```

## Squat Analysis - Which Landmarks?

```python
# Essential for squats (10 landmarks):
SQUAT_LANDMARKS = {
    'hip': [23, 24],           # Hip hinge, depth
    'knee': [25, 26],          # Knee angle, tracking
    'ankle': [27, 28],         # Knee-over-toes check
    'shoulder': [11, 12],      # Back angle
    'heel': [29, 30]           # Weight distribution
}

# Knee angle calculation:
knee_angle = calculate_angle(
    hip[23],    # Point 1
    knee[25],   # Vertex
    ankle[27]   # Point 3
)
```

## Coordinate System

```
X-axis: 0 (left) → 1 (right)
Y-axis: 0 (top) → 1 (bottom) 
Z-axis: negative (toward camera) ↔ positive (away)

Example:
landmark.x = 0.5  → 50% across image width
landmark.y = 0.7  → 70% down from top
landmark.z = -0.05 → 5% of image width toward camera (relative to hip)
```

## Accuracy by View

| View | Knee Angle | Hip Depth | Back Angle | Symmetry |
|------|-----------|-----------|------------|----------|
| **Side** | ⭐⭐⭐⭐⭐ 95% | ⭐⭐⭐⭐⭐ 95% | ⭐⭐⭐⭐⭐ 95% | ⭐⭐ Poor |
| **Front** | ⭐⭐⭐ 80% | ⭐⭐⭐ 80% | ⭐⭐⭐ 85% | ⭐⭐⭐⭐ Good |
| **45°** | ⭐⭐⭐⭐ 90% | ⭐⭐⭐⭐ 90% | ⭐⭐⭐⭐ 90% | ⭐⭐⭐ Fair |

**Recommendation**: Side view for squats/deadlifts, Front for presses

## Camera Setup by Exercise

```
SQUAT / DEADLIFT / LUNGE:
- Angle: Side (90° to user)
- Distance: 6 feet
- Height: Waist level
- Accuracy: 95%+

BENCH / OVERHEAD PRESS:
- Angle: Front (facing user)
- Distance: 8 feet  
- Height: Bench/chest level
- Accuracy: 85%+

ROW / PULL:
- Angle: Side or 45°
- Distance: 6 feet
- Height: Shoulder level
- Accuracy: 90%+
```

## Z-Coordinate Cheat Sheet

**What Z IS**:
- ✅ Relative depth (compared to hip center)
- ✅ Normalized by image width
- ✅ Good for pose comparison
- ✅ Useful for front/back detection

**What Z is NOT**:
- ❌ Absolute distance in meters
- ❌ Calibrated to camera distance  
- ❌ Accurate for small movements (<5cm)
- ❌ Reliable for out-of-plane angles

**Use Cases**:
```python
# GOOD: Detect if arms are forward or back
if wrist.z < elbow.z:
    print("Arms extended forward")

# BAD: Measure exact distance
distance_cm = abs(wrist.z - elbow.z) * 100  # ❌ Wrong! Not in cm
```

## Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| Low visibility scores | Poor lighting, occlusion | Improve lighting, adjust angle |
| Jittery landmarks | Camera shake, compression | Smooth with `gaussian_filter1d` |
| Missing landmarks | Body parts out of frame | Zoom out, adjust camera |
| Wrong angles | Camera not perpendicular | Side view: both hips should align vertically |

## Code Snippets

### Get landmark coordinates
```python
# MediaPipe gives normalized coordinates
left_knee = results.pose_landmarks.landmark[25]

# Convert to pixels
knee_x_px = left_knee.x * image_width
knee_y_px = left_knee.y * image_height

# Check visibility
if left_knee.visibility > 0.7:
    # Reliable detection
    pass
```

### Calculate angle (2D, side view)
```python
def calculate_knee_angle_side_view(hip, knee, ankle):
    # Only use x, y (ignore z for side view)
    angle = calculate_angle(
        (hip.x, hip.y),
        (knee.x, knee.y),  # vertex
        (ankle.x, ankle.y)
    )
    return angle  # Accurate within ±2°
```

### Detect squat depth
```python
def get_squat_depth(knee_angle):
    if knee_angle < 90:
        return "below_parallel"  # Deep
    elif knee_angle < 110:
        return "parallel"  # Good
    else:
        return "partial"  # Too shallow
```

## Resources

- [MediaPipe Pose Docs](https://developers.google.com/mediapipe/solutions/vision/pose_landmarker)
- `documentation/MEDIAPIPE_DEEP_DIVE.md` - Full technical breakdown
- `documentation/REP_DETECTION_LOGIC.md` - Our custom logic vs libraries

