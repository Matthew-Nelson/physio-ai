# Stereo Camera Baseline Distance Analysis

**Date**: October 14, 2025  
**Question**: Is 12-18 inches between cameras good enough for 3D reconstruction?

## TL;DR: Yes, but with limitations! ✅⚠️

**Short Answer**: 
- ✅ **Still better than single camera** (especially for nearby subjects)
- ⚠️ **Depth accuracy degrades with distance**
- ✅ **Perfect for clinical ROM at 6 feet** (acceptable accuracy)
- ❌ **Not ideal for 10+ feet** (depth becomes unreliable)

---

## Stereo Vision: The Math

### Baseline Distance Fundamentals

**Baseline (B)**: Distance between two camera centers

**Depth Formula**:
```
Depth (Z) = (Focal_length × Baseline) / Disparity

Where:
- Focal_length: Camera lens property (~1000 pixels for typical webcam)
- Baseline: Distance between cameras (your 12-18 inches)
- Disparity: Pixel difference of same point in both images
```

**Key Insight**: **Depth accuracy is proportional to baseline**

---

### Your Setup: 12-18 inch Baseline

**Scenario 1: Patient 6 feet away (clinical ROM typical)**

```python
# Parameters
baseline = 18 inches = 0.457 meters
focal_length = 1000 pixels (typical webcam)
subject_distance = 6 feet = 1.83 meters

# Calculate depth error
depth_uncertainty = (Z² × pixel_error) / (focal_length × baseline)

# With 1 pixel disparity error (typical for MediaPipe landmarks)
depth_error = (1.83² × 1) / (1000 × 0.457)
depth_error = 3.35 / 457
depth_error ≈ 0.007 meters = 7mm

# ROM angle error from 7mm depth error at shoulder joint
angle_error ≈ 7mm / 400mm (shoulder-elbow distance) × 57.3° (radians to degrees)
angle_error ≈ 1.0°
```

**Result at 6 feet**: ±1° angle error ✅ **Excellent for clinical ROM!**

---

**Scenario 2: Patient 10 feet away**

```python
subject_distance = 10 feet = 3.05 meters

depth_error = (3.05² × 1) / (1000 × 0.457)
depth_error = 9.3 / 457
depth_error ≈ 0.020 meters = 20mm

angle_error ≈ 20mm / 400mm × 57.3°
angle_error ≈ 2.9°
```

**Result at 10 feet**: ±3° angle error ⚠️ **Marginal for clinical**

---

**Scenario 3: Patient 3 feet away**

```python
subject_distance = 3 feet = 0.91 meters

depth_error = (0.91² × 1) / (1000 × 0.457)
depth_error = 0.83 / 457
depth_error ≈ 0.002 meters = 2mm

angle_error ≈ 2mm / 400mm × 57.3°
angle_error ≈ 0.3°
```

**Result at 3 feet**: ±0.3° angle error ⭐ **Excellent!**

---

### Comparison Table

| Baseline | Patient Distance | Depth Error | ROM Angle Error | Clinical Acceptable? |
|----------|------------------|-------------|-----------------|---------------------|
| **18 inches** | 3 feet | 2mm | ±0.3° | ✅ Excellent |
| **18 inches** | 6 feet | 7mm | ±1.0° | ✅ Very Good |
| **18 inches** | 10 feet | 20mm | ±3.0° | ⚠️ Marginal |
| **18 inches** | 15 feet | 45mm | ±6.5° | ❌ Poor |
| | | | |
| **12 inches** | 6 feet | 10mm | ±1.4° | ✅ Good |
| **12 inches** | 10 feet | 30mm | ±4.3° | ❌ Poor |
| | | | |
| **36 inches** (3ft apart) | 6 feet | 3.5mm | ±0.5° | ⭐ Excellent |
| **36 inches** | 10 feet | 10mm | ±1.4° | ✅ Very Good |

**Clinical Standard**: ±2° is acceptable for ROM measurement

---

## Practical Implications

### ✅ What Works Well with 12-18" Baseline

**Ideal Use Cases**:
1. **Clinical ROM assessment at 6 feet** ✅
   - Depth error: ~7mm
   - Angle error: ~1°
   - **Verdict**: Clinically acceptable!

2. **Close-range exercises (3-4 feet)** ⭐
   - Depth error: 2-4mm
   - Angle error: <0.5°
   - **Verdict**: Excellent accuracy!

3. **Upper body ROM** (shoulders, elbows) ✅
   - Smaller movements, closer to camera
   - Baseline sufficient for good triangulation

**Examples**:
- Shoulder flexion/abduction assessment
- Elbow ROM
- Neck rotation
- Wrist/hand movements

---

### ⚠️ What Struggles with 12-18" Baseline

**Challenging Use Cases**:
1. **Far away subjects (10+ feet)** ❌
   - Depth error: 20-30mm
   - Angle error: 3-5°
   - **Verdict**: Too much error for clinical use

2. **Full-body exercises requiring distance** ⚠️
   - Squats, lunges (need 8-10 feet to see full body)
   - Depth ambiguity increases

3. **Small movements at distance** ❌
   - Ankle dorsiflexion from 10 feet
   - Fine motor assessment

---

## Comparison: 12-18" vs 36" (3 feet) Baseline

### Setup Comparison

**12-18" Baseline (both on monitor)**:
```
┌─────────────────────┐
│  [Cam1]    [Cam2]   │  Monitor top
│                     │
│     Screen          │
└─────────────────────┘
        ↓ 6 feet
      Patient
```

**Pros**:
- ✅ Convenient (both on one monitor)
- ✅ Easy setup (no tripods)
- ✅ Small footprint
- ✅ Good for 3-6 foot range

**Cons**:
- ⚠️ Limited depth accuracy at distance
- ⚠️ Narrower 3D reconstruction volume

---

**36" Baseline (separated cameras)**:
```
[Cam1]                    [Cam2]
  ↓                          ↓
  ←-------- 3 feet -------→
            ↓ 6 feet
          Patient
```

**Pros**:
- ✅ Better depth accuracy (3x better)
- ✅ Works well at 6-12 feet
- ✅ Larger 3D volume

**Cons**:
- ⚠️ Requires tripods/mounts
- ⚠️ More setup time
- ⚠️ Larger footprint

---

## Recommendation for Your Use Case

### For Clinical ROM Assessment: 12-18" is FINE! ✅

**Why it works**:
1. **Standard patient distance**: 6 feet (optimal for 18" baseline)
2. **ROM tolerance**: ±2° is clinically acceptable
3. **Your baseline gives**: ±1° at 6 feet ✅
4. **Convenience**: Both cameras on monitor = easy setup

**Setup Guide**:
```
Equipment:
- 2x Logitech C920 webcams
- Monitor top mounts (or tape them to monitor)
- Space them 18" apart (edge to edge of monitor)

Patient positioning:
- 6 feet from monitor (optimal)
- 5-8 feet range acceptable
- <5 feet: excellent accuracy (but may be too close for full body)
```

---

### When to Upgrade to Wider Baseline

**Scenarios where 36" baseline is better**:
1. Patients farther than 8 feet (large assessment room)
2. Full-body exercises requiring 10+ feet
3. Research/validation (need sub-degree accuracy)
4. Small joint movements at distance

**Cost**: +$30 for tripods, more space needed

---

## Real-World Accuracy Comparison

### Single Camera (Current MVP)
- **Accuracy**: ±5-8° (MediaPipe z estimate)
- **Planes**: Only camera plane (sagittal OR frontal, not both)
- **Cost**: $50 (1 webcam)

### Dual Camera 12-18" Baseline
- **Accuracy**: ±1-2° at 6 feet (triangulation)
- **Planes**: Both planes (sagittal AND frontal)
- **Cost**: $100 (2 webcams)
- **Improvement**: **3-4x better** ✅

### Dual Camera 36" Baseline  
- **Accuracy**: ±0.5-1° at 6 feet (better triangulation)
- **Planes**: Both planes
- **Cost**: $130 (2 webcams + tripods)
- **Improvement**: **5-8x better** ⭐

### Stereo Depth Camera (Intel RealSense)
- **Accuracy**: ±0.5° (dedicated depth sensor)
- **Planes**: All planes (true 3D)
- **Cost**: $300
- **Improvement**: **8-10x better** 🏆

---

## The Human Eye Comparison

**Fun fact**: Your eyes are ~2.5 inches apart (65mm baseline)

**How you see depth**:
- Nearby objects (1-3 feet): Excellent depth perception
- Medium distance (3-10 feet): Good depth perception  
- Far distance (50+ feet): Depth perception fades

**Your 18" baseline webcams**:
- ~7x wider than human eyes
- Better depth perception than human eyes at 6+ feet!
- Limitation: Pixel resolution, not baseline

---

## Practical Setup Tips

### Camera Placement (12-18" baseline on monitor)

**Option 1: Side by side on monitor top**
```
[Cam1] ←--18"--→ [Cam2]
━━━━━━━━━━━━━━━━━━━━━━━
|    Monitor Screen     |
```

**Option 2: Corners of monitor**
```
[Cam1]              [Cam2]
━━━━━━━━━━━━━━━━━━━━━━━━━━
|    Monitor Screen      |
```

**Recommendation**: Option 1 (horizontal baseline)
- Better for vertical movements (shoulder flexion, hip flexion)
- Matches stereo vision paradigm

---

### Calibration with 12-18" Baseline

**Does it work?** ✅ Yes, same process:

```python
# Calibration works with ANY baseline
# Calibration tells you:
# 1. Where cameras are (baseline distance measured automatically)
# 2. How they're rotated relative to each other
# 3. Lens distortion parameters

# Your 12-18" baseline will be detected during calibration
calibration_result = {
    'baseline': 0.457,  # meters (18 inches, auto-detected)
    'rotation': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],  # Parallel cameras
    'camera1_matrix': [...],
    'camera2_matrix': [...]
}
```

**Calibration checkerboard**: Use 8x6 pattern (same as wider baseline)

---

## Decision Matrix

| Your Requirement | 12-18" Baseline | 36" Baseline | Single Camera |
|-----------------|-----------------|--------------|---------------|
| **Shoulder ROM at 6ft** | ⭐⭐⭐⭐ (±1°) | ⭐⭐⭐⭐⭐ (±0.5°) | ⭐⭐ (±5°) |
| **Hip ROM at 6ft** | ⭐⭐⭐⭐ (±1°) | ⭐⭐⭐⭐⭐ (±0.5°) | ⭐⭐ (±5°) |
| **Full body at 10ft** | ⭐⭐ (±3°) | ⭐⭐⭐⭐ (±1.5°) | ⭐ (±8°) |
| **Setup convenience** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Space required** | ⭐⭐⭐⭐⭐ (compact) | ⭐⭐⭐ (3ft width) | ⭐⭐⭐⭐⭐ |
| **Cost** | ⭐⭐⭐⭐ ($100) | ⭐⭐⭐ ($130) | ⭐⭐⭐⭐⭐ ($50) |

---

## Final Verdict

### 12-18" Baseline: ✅ **YES, Use It!**

**For clinical ROM at 6 feet**:
- Accuracy: ±1-1.4° (clinically acceptable)
- 3-4x better than single camera
- Convenient setup (both on monitor)
- $100 total cost

**When to consider wider baseline (36")**:
- Patients >8 feet away
- Need <1° accuracy (research)
- Large assessment room (have space)

**Bottom line**: **Start with 12-18" on monitor. Upgrade later if needed.** 

You'll get 80% of the benefit for 100% less hassle! 🎯

---

## Code Impact

**Good news**: Baseline distance doesn't change your code!

```python
# Calibration auto-detects baseline
calibration = calibrate_dual_cameras()  # Works with any baseline!

# Triangulation uses calibration data
point_3d = triangulate_landmark(
    front_point, side_point,
    calibration['front_matrix'],
    calibration['side_matrix']
)  # Automatically accounts for 12" or 36" baseline

# Accuracy degrades gracefully with distance
# No code changes needed - just math reality
```

**Action**: No changes required to support 12-18" baseline! ✅

