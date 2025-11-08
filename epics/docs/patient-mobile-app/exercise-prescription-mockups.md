# Exercise Prescription Mobile Mockups

**Status**: Draft Wireframes
**Created**: 2025-11-08
**Designer**: Frontend Architect Team

## Overview

These wireframes show the exercise prescription viewing and logging experience in the patient mobile app.

## Screen Flow

### 1. Home Screen (Exercise List)
```
┌─────────────────────────┐
│  ☰  Today's Exercises  🔔│
├─────────────────────────┤
│                         │
│  📅 Tuesday, Nov 8      │
│  3 of 5 exercises done  │
│  ▓▓▓▓▓▓▓▓▓░░░░░ 60%    │
│                         │
│  ✅ Shoulder External   │
│     Rotation            │
│     3 sets × 10 reps    │
│     Completed 2:30 PM   │
│                         │
│  ⬜ Shoulder Flexion    │
│     3 sets × 12 reps    │
│     [Start Exercise]    │
│                         │
│  ✅ Scapular Squeeze    │
│     3 sets × 15 reps    │
│     Completed 2:45 PM   │
│                         │
│  ⬜ Pendulum Stretch    │
│     2 minutes           │
│     [Start Exercise]    │
│                         │
│  ⬜ Wall Slides         │
│     3 sets × 8 reps     │
│     [Start Exercise]    │
│                         │
└─────────────────────────┘
```

### 2. Exercise Detail Screen
```
┌─────────────────────────┐
│  ← Shoulder Flexion     │
├─────────────────────────┤
│                         │
│  ┌───────────────────┐  │
│  │                   │  │
│  │   [Video Player]  │  │
│  │       ▶           │  │
│  │                   │  │
│  └───────────────────┘  │
│                         │
│  📋 Instructions        │
│  1. Stand with feet    │
│     shoulder-width     │
│  2. Raise arm forward  │
│     to shoulder level  │
│  3. Hold for 2 seconds │
│  4. Slowly lower       │
│                         │
│  🎯 Prescription        │
│  • 3 sets              │
│  • 12 reps per set     │
│  • 2x daily            │
│                         │
│  📝 Clinician Notes     │
│  "Focus on controlled  │
│   movement. Stop if    │
│   pain exceeds 4/10"   │
│                         │
│  [Mark Complete]        │
│                         │
└─────────────────────────┘
```

### 3. Quick Log Modal
```
┌─────────────────────────┐
│  Log Exercise           │
├─────────────────────────┤
│                         │
│  Shoulder Flexion       │
│  3 sets × 12 reps       │
│                         │
│  Sets completed:        │
│  ○ 1  ○ 2  ○ 3         │
│                         │
│  Pain level (optional): │
│  ┌───────────────────┐  │
│  │ 1  2  3  4  5  6  │  │
│  │ 7  8  9  10       │  │
│  └───────────────────┘  │
│  │     └─ Selected    │  │
│                         │
│  Difficulty:            │
│  ( ) Too Easy           │
│  (•) Just Right         │
│  ( ) Too Hard           │
│                         │
│  Notes (optional):      │
│  ┌───────────────────┐  │
│  │                   │  │
│  └───────────────────┘  │
│                         │
│  [Cancel]  [Submit]     │
│                         │
└─────────────────────────┘
```

### 4. Progress Chart Screen
```
┌─────────────────────────┐
│  ←  Your Progress      │
├─────────────────────────┤
│                         │
│  Week of Nov 5-11       │
│                         │
│  Completion Rate        │
│  ▲                      │
│  │         ▄▄▄          │
│  │    ▄▄▄ █ █ ▄▄▄      │
│  │   █ █ █ █ █ █ █     │
│  └───────────────────► │
│    M T W T F S S       │
│                         │
│  ROM Measurements       │
│  Shoulder Flexion       │
│  ┌───────────────────┐  │
│  │ 120° ▲             │  │
│  │      │  ╱          │  │
│  │ 100° │ ╱           │  │
│  │      │╱            │  │
│  │  80° ┴───────────► │  │
│  │     Nov 1    Nov 8 │  │
│  └───────────────────┘  │
│  Target: 135°           │
│  +15° since last week!  │
│                         │
│  Pain Trends            │
│  Average: 3.2/10 ↓      │
│  (Down from 4.8)        │
│                         │
└─────────────────────────┘
```

### 5. Appointment Screen
```
┌─────────────────────────┐
│  ←  Appointments        │
├─────────────────────────┤
│                         │
│  Upcoming               │
│                         │
│  ┌─────────────────────┐│
│  │ Thursday, Nov 10    ││
│  │ 2:00 PM - 3:00 PM   ││
│  │                     ││
│  │ 📍 Main Street      ││
│  │    Physical Therapy ││
│  │                     ││
│  │ 👤 Dr. Sarah Chen   ││
│  │                     ││
│  │ [Get Directions]    ││
│  │ [Reschedule]        ││
│  └─────────────────────┘│
│                         │
│  Past Appointments      │
│                         │
│  Nov 3 - Follow-up      │
│  Oct 27 - Initial Eval  │
│  Oct 20 - Consultation  │
│                         │
└─────────────────────────┘
```

## Design Tokens

### Colors
- **Primary**: #667eea (Purple gradient)
- **Success**: #4caf50 (Green)
- **Warning**: #ff9800 (Orange)
- **Error**: #f44336 (Red)
- **Text Primary**: #333333
- **Text Secondary**: #666666
- **Background**: #FFFFFF
- **Surface**: #F5F5F5

### Typography
- **Headings**: SF Pro Display (iOS), Roboto (Android)
- **Body**: SF Pro Text (iOS), Roboto (Android)
- **Sizes**: 28pt (H1), 20pt (H2), 16pt (Body), 14pt (Small)

### Spacing
- **Base Unit**: 8px
- **Small**: 8px
- **Medium**: 16px
- **Large**: 24px
- **XLarge**: 32px

## Interaction Patterns

### Exercise Completion
1. Tap "Start Exercise" → Opens detail screen
2. Watch video (optional) → Read instructions
3. Tap "Mark Complete" → Quick log modal
4. Fill pain/difficulty (optional) → Tap "Submit"
5. Returns to list with exercise marked ✅

### Pull to Refresh
- Pull down on exercise list → Syncs latest data
- Shows sync timestamp

### Swipe Actions
- Swipe right on exercise → Quick mark complete
- Swipe left on exercise → View history

## Accessibility

- **VoiceOver/TalkBack**: All interactive elements have labels
- **Dynamic Type**: Supports iOS/Android font scaling
- **Color Contrast**: Minimum 4.5:1 ratio for text
- **Touch Targets**: Minimum 44×44pt (iOS), 48×48dp (Android)

## Technical Notes

### Offline Behavior
- Exercise list cached locally
- Videos cached on first view
- Logs queued and synced when online
- "Offline" indicator in header when disconnected

### Video Format
- **Container**: MP4
- **Codec**: H.264
- **Resolution**: 720p (1280×720)
- **Max Duration**: 60 seconds
- **File Size**: < 5MB per video

## Open Questions

1. Should we show calendar view or list view by default?
2. How to handle exercise substitutions (e.g., clinician swaps exercise)?
3. What happens if prescription changes while user is offline?
4. Should we allow users to skip exercises? (Compliance vs. honesty)

## Next Steps

- [ ] User testing with 5 patients (wireframes)
- [ ] High-fidelity mockups in Figma
- [ ] Motion/animation prototypes
- [ ] Accessibility audit
- [ ] Developer handoff documentation
