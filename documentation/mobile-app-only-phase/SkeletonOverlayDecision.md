# Skeleton Overlay UX Decision

**Date**: October 13, 2025  
**Status**: Approved  
**Decision**: Hybrid Approach - Skeleton in Results, Not During Exercise

---

## 🎯 Decision Summary

We will implement a **hybrid approach** for skeleton visualization:
- **During Exercise**: Simple visual indicators (recording badge, position guide, pulsing border)
- **After Exercise**: Full skeleton overlay on recorded frames in results screen

This provides the best user experience while avoiding technical issues.

---

## 🤔 The Question

**User Request**: "Would it be cool to show a skeleton overlay in real-time to indicate we're recording and analyzing their form?"

**Answer**: Yes, but not during exercise - show it in the results instead!

---

## 📊 Options Considered

### Option A: Hybrid Approach (SELECTED) ⭐

**During Exercise:**
- Recording indicator (⚫ REC)
- Frame counter (shows progress)
- Position guide (body in frame or not)
- Pulsing border (active state)

**After Exercise:**
- Full skeleton overlay on recorded frames
- Rep-by-rep playback with skeleton
- Detailed form analysis with visuals

**Pros:**
- ✅ Clear feedback during exercise
- ✅ No distractions while exercising
- ✅ Full skeleton visualization when studying form
- ✅ No technical issues (crashes, battery drain)
- ✅ Better learning experience
- ✅ Can replay and study
- ✅ Industry standard (Tempo, Tonal)

**Cons:**
- None significant

---

### Option B: Real-time Skeleton (REJECTED)

**Description:**
- Show skeleton overlay during exercise
- Requires TensorFlow.js on client
- Real-time pose detection

**Pros:**
- ✅ "Cool factor" during exercise
- ✅ Immediate visual feedback

**Cons:**
- ❌ Keeps TensorFlow.js (the crashing part)
- ❌ 10-second initialization wait
- ❌ Battery drain
- ❌ CPU intensive
- ❌ Distracting during exercise
- ❌ Can't study form (gone after rep)

---

### Option C: No Skeleton (REJECTED)

**Description:**
- Only simple indicators
- No skeleton at all

**Pros:**
- ✅ Simplest implementation

**Cons:**
- ❌ Misses opportunity for visual feedback
- ❌ Less engaging
- ❌ Harder to understand form issues

---

## 🎨 User Experience Design

### During Exercise Screen

```
┌─────────────────────────────────────┐
│ ← Cancel          Squat             │
├─────────────────────────────────────┤
│                                     │
│  ⚫ REC  📸 18 frames captured      │ ← Recording indicator
│                                     │
│                                     │
│     [Live Camera Feed]              │
│                                     │
│   ┌─────────────────────────┐      │
│   │                         │      │ ← Pulsing border
│   │    User performing      │      │   (animated)
│   │    exercise here        │      │
│   │                         │      │
│   └─────────────────────────┘      │
│                                     │
│   ✓ Position good                  │ ← Position feedback
│   ✓ Full body visible              │
│                                     │
├─────────────────────────────────────┤
│  Reps: 5  |  Form: 85%             │ ← Live stats
├─────────────────────────────────────┤
│  [▶ Start]  [+1 Rep]  [✓ Finish]   │
└─────────────────────────────────────┘
```

**Key Elements:**
1. **Recording Badge**: Shows active recording
2. **Frame Counter**: Proves system is capturing
3. **Pulsing Border**: Visual "active" indicator
4. **Position Guide**: Helps user stay in frame
5. **Live Stats**: Rep count and form score

**User Perception:**
- "The app is watching me" ✓
- "I'm in the right position" ✓
- "It's recording my form" ✓
- "I can focus on my exercise" ✓

---

### Results Screen (After Exercise)

```
┌─────────────────────────────────────┐
│ ← Back         Session Results      │
├─────────────────────────────────────┤
│                                     │
│  Overall Score: 85% 🎉              │
│  10 reps • 2:45 duration            │
│                                     │
├─────────────────────────────────────┤
│  Rep 1 - Score: 90% ⭐              │
│  ┌─────────────────────────┐       │
│  │                         │       │
│  │   [Frame with full      │       │ ← Skeleton overlay
│  │    skeleton overlay     │       │   from backend
│  │    showing joints       │       │
│  │    and angles]          │       │
│  │                         │       │
│  └─────────────────────────┘       │
│                                     │
│  ✓ Excellent depth (95°)            │
│  ⚠️ Watch knee alignment            │
│  ✓ Good back position               │
│                                     │
│  [▶ Watch Full Rep]                 │
│                                     │
├─────────────────────────────────────┤
│  Rep 2 - Score: 82%                 │
│  ┌─────────────────────────┐       │
│  │   [Frame with skeleton] │       │
│  └─────────────────────────┘       │
│  ...                                │
├─────────────────────────────────────┤
│  Trend Analysis                     │
│  📉 Form degraded after rep 7       │
│  💡 Try shorter sets initially      │
└─────────────────────────────────────┘
```

**Key Elements:**
1. **Overall Score**: Summary of set
2. **Per-Rep Cards**: Each rep with skeleton
3. **Skeleton Overlay**: Full pose visualization
4. **Angle Annotations**: Show specific angles
5. **Feedback**: Specific, actionable advice
6. **Playback**: Watch full rep with skeleton
7. **Trends**: Analysis across all reps

**User Perception:**
- "I can see exactly what I did" ✓
- "I understand my form issues" ✓
- "I can study and improve" ✓
- "This is actually useful" ✓

---

## 🔬 Why This is Better Than Real-time

### 1. Focus During Exercise
**Problem with real-time skeleton:**
- User watches screen instead of focusing on form
- Distracted by moving skeleton
- Trying to "match" the skeleton instead of feeling the movement

**Solution with post-exercise skeleton:**
- User focuses on exercise
- Gets position feedback only (in frame or not)
- Studies skeleton AFTER when they can learn

---

### 2. Better Learning
**Problem with real-time skeleton:**
- Skeleton disappears after rep
- Can't study what went wrong
- Hard to remember specific issues

**Solution with post-exercise skeleton:**
- Can replay problematic reps
- Study skeleton in detail
- Compare good vs. bad reps
- Take time to understand

---

### 3. Technical Reliability
**Problem with real-time skeleton:**
- Requires TensorFlow.js on device
- 10-second initialization
- Battery drain
- Crashes on iOS

**Solution with post-exercise skeleton:**
- Backend generates skeleton
- No client-side ML
- No crashes
- Better quality (backend has more power)

---

### 4. Better Skeleton Quality
**Client-side (real-time):**
- Lower quality model (mobile constraints)
- Lower frame rate (battery concerns)
- Jittery skeleton (processing delays)

**Backend (post-exercise):**
- High quality model
- Process all frames
- Smooth skeleton
- Better accuracy

---

## 🏭 Industry Precedent

### Tempo Fitness
- Shows simple indicators during exercise
- Full skeleton in results
- Rep playback with skeleton overlay

### Tonal
- Live camera feed with position guide
- Detailed form analysis after set
- Video playback with annotations

### Form Lift
- Recording indicator during lift
- Slow-motion replay with skeleton
- Angle measurements in results

**All successful fitness tech companies use post-exercise skeleton visualization.**

---

## 🎯 Implementation Details

### Phase 1: During Exercise Indicators

#### Recording Badge Component
```typescript
interface RecordingBadgeProps {
  isRecording: boolean;
  framesCaptured: number;
}

<RecordingBadge 
  isRecording={true}
  framesCaptured={18}
/>
```

**Visual:**
- Red dot (⚫) when recording
- Frame count updates in real-time
- Positioned top-left of camera view

---

#### Position Guide Component
```typescript
interface PositionGuideProps {
  bodyInFrame: boolean;
  message: string;
}

<PositionGuide 
  bodyInFrame={true}
  message="✓ Position good"
/>
```

**Logic:**
- Use simple image analysis (brightness, motion)
- Or iOS Vision framework (body bounding box)
- Show: "Move closer", "Step back", "Good position"

---

#### Pulsing Border Component
```typescript
<Animated.View 
  style={[
    styles.cameraBorder,
    { opacity: pulseAnimation }
  ]}
/>
```

**Animation:**
- Pulse every 1 second
- Subtle (opacity 0.3 → 0.8)
- Shows "active" state

---

### Phase 2: Results Screen with Skeleton

#### Backend Response
```typescript
interface SetAnalysis {
  overallScore: number;
  reps: RepAnalysis[];
  trends: string[];
}

interface RepAnalysis {
  repNumber: number;
  score: number;
  keyFrame: string;           // Frame URL
  poseData: PoseKeypoints;    // Skeleton data from backend
  angles: {
    knee: { min: number; max: number };
    hip: { min: number; max: number };
    back: number;
  };
  feedback: string[];
}

interface PoseKeypoints {
  keypoints: Array<{
    x: number;
    y: number;
    confidence: number;
    name: string;  // "left_knee", "right_hip", etc.
  }>;
  connections: Array<[number, number]>;  // Which keypoints connect
}
```

---

#### Skeleton Overlay Component
```typescript
interface SkeletonOverlayProps {
  imageUri: string;
  poseData: PoseKeypoints;
  showAngles?: boolean;
}

<SkeletonOverlay 
  imageUri={rep.keyFrame}
  poseData={rep.poseData}
  showAngles={true}
/>
```

**Renders:**
- Image with skeleton drawn on top
- Keypoints as circles
- Connections as lines
- Angle annotations (optional)

---

#### Rep Card Component
```typescript
<RepCard 
  rep={rep}
  onPlayback={() => playRep(rep)}
>
  <SkeletonOverlay 
    imageUri={rep.keyFrame}
    poseData={rep.poseData}
  />
  <RepFeedback feedback={rep.feedback} />
  <AngleDisplay angles={rep.angles} />
</RepCard>
```

---

## 📈 Success Metrics

### User Engagement
- **Target**: 80% of users view results screen
- **Target**: 60% replay at least one rep
- **Target**: 4.5/5 satisfaction with feedback

### Technical Performance
- **Target**: 0% crashes during exercise
- **Target**: <5% battery drain per session
- **Target**: <10 seconds analysis time

### Learning Effectiveness
- **Target**: Users improve form score by 10% over 5 sessions
- **Target**: 70% of users understand their form issues
- **Target**: 4/5 actionability score for feedback

---

## 🔄 Future Enhancements

### Phase 3 (Optional)
1. **Side-by-side comparison**
   - Compare current rep to ideal form
   - Show differences highlighted

2. **3D skeleton visualization**
   - Rotate and view from different angles
   - Better understanding of form

3. **Slow-motion playback**
   - Watch rep frame-by-frame
   - Study specific moments

4. **Form progression**
   - Compare to previous sessions
   - Show improvement over time

---

## ✅ Decision Rationale

### Why Hybrid Approach Wins:

1. **User Experience**: Better learning, less distraction
2. **Technical**: No crashes, better performance
3. **Quality**: Better skeleton from backend
4. **Industry**: Proven pattern
5. **Flexibility**: Can enhance results screen without app updates

### Key Insight:
**Users don't need real-time skeleton - they need to understand their form AFTER the exercise when they can study it.**

---

## 📚 References

- [Tempo Fitness UX Patterns](https://tempo.fit)
- [Tonal Form Feedback](https://www.tonal.com)
- [Form Lift Analysis](https://www.getform.com)
- [iOS Vision Framework](https://developer.apple.com/documentation/vision)
- [MediaPipe Pose](https://google.github.io/mediapipe/solutions/pose)

---

**Approved By**: Product Team  
**Date**: October 13, 2025  
**Implementation**: Phase 1 starting immediately

