# ROM Assessment Feature Audit

**Date**: 2025-12-03
**Author**: Claude Code (AI-assisted development)
**Status**: Audit Complete - New Epic Created

## Executive Summary

The original ROM epic (`rom-overhaul-video-capture.json`) was architecturally sound but strategically misaligned. It prioritized video capture infrastructure over fixing fundamental UX problems. This audit led to a complete redesign with a new epic: **ROM Assessment 2.0 - Clinician-Controlled Capture**.

## Original Problems Identified

### Epic Misalignment

The original 5 stories focused on video capture (S3, uploads, playback) while ignoring the 6 major UX problems listed in the epic description:

| Problem | Was Addressed? |
|---------|---------------|
| Modal too small (max-w-6xl) | No |
| Recording too short (10 frames = 0.33s) | No |
| No manual controls | No |
| No sequential movement queue | No |
| Only shoulder flexion tested | No |
| No video recording | Yes (all 5 stories) |

### UX Problems in Existing Code

1. **Automatic State Machine**: 10 frames at 30fps = 0.33 seconds to detect "ready" - too fast
2. **No Manual Override**: System misinterprets small movements as "go"
3. **No Retry**: Must close modal and start over if capture fails
4. **Single Movement Workflow**: Inefficient for 6-12 movement assessments
5. **Small Modal**: max-w-6xl (1152px) is cramped for clinical use
6. **No Live Angle Feedback**: Debug panel was commented out

## What Works Well (Preserved)

| Component | Location | Status |
|-----------|----------|--------|
| MediaPipe Pose Hook | `use-pose-detector.ts` | Excellent - 33 landmarks, quality scoring |
| Angle Calculator | `angle-calculator.ts` | Solid - 3D vector math |
| Movement Config | `movement-config.ts` | Well-designed - 9 movements, extensible |
| Encryption | `keyframe-encryption.ts` | HIPAA-compliant - AES-256-GCM |
| Clinical Ranges | In movement-config.ts | Accurate reference values |

## New Design Philosophy

**"AI-Assisted, Clinician-Controlled"**

- AI detects pose and calculates angles in real-time
- Clinician decides when to start/stop recording
- Clinician confirms captured angle before saving
- System suggests clinical interpretation, clinician can override

## New UX Flow

```
1. SETUP PHASE
   - Select patient
   - Choose movements (checkboxes or presets)
   - Click "Start Assessment"

2. CAPTURE PHASE (Fullscreen)
   - Live video with skeleton overlay
   - Real-time angle display with target range
   - Manual [Capture] [Redo] [Skip] controls
   - Progress indicator (1 of 3)

3. REVIEW PHASE
   - Table of all captured measurements
   - Edit angles inline
   - Redo specific movements
   - Add SOAP notes
   - Save or cancel
```

## Key Design Changes

| Aspect | Old Design | New Design |
|--------|------------|------------|
| Container | Modal (1152px) | Fullscreen |
| Control | Auto start/stop | Manual buttons |
| Workflow | Single movement | Multi-movement queue |
| Feedback | Hidden debug panel | Prominent angle display |
| Review | None | Edit before save |
| Retry | Close and restart | [Redo] button |

## New Epic Structure

12 stories organized by priority:

1. Assessment Setup Page (Foundation)
2. Real-time Angle Display (UX Critical)
3. Manual Capture Controls (UX Critical)
4. Fullscreen Capture Screen (Core Feature)
5. Review & Edit Screen (Quality Control)
6. Reference Images (User Guidance)
7. Backend Observations Domain (Data Layer)
8. Backend MediaAttachments Domain (Data Layer)
9. Frontend-Backend Integration (Wiring)
10. Patient Detail ROM History (Visibility)
11. ROM Replay Visualization (Nice-to-have)
12. Video Recording (Optional, from old epic)

## Estimated Timeline

- **Phase 1** (Stories 1-3): 2 weeks - Core components
- **Phase 2** (Stories 4-6): 2 weeks - Capture flow
- **Phase 3** (Stories 7-9): 2 weeks - Backend + integration
- **Phase 4** (Stories 10-12): 2 weeks - History, replay, video

**Total: 6-8 weeks** (vs. original 2-week estimate for incomplete solution)

## Migration Notes

### Archived
- `epics/active/rom-overhaul-video-capture.json` → `epics/archive/`

### Preserved Code (No Changes Needed)
- `apps/clinician-web/src/lib/mediapipe/use-pose-detector.ts`
- `apps/clinician-web/src/lib/rom/angle-calculator.ts`
- `apps/clinician-web/src/lib/rom/movement-config.ts`
- `apps/clinician-web/src/lib/encryption/keyframe-encryption.ts`

### To Be Rebuilt
- `apps/clinician-web/src/components/archive/rom-v1/ROMCaptureModal.tsx` - Replace entirely
- `apps/clinician-web/src/app/rom-analysis/page.tsx` - Replace with new setup page

### New Files to Create
- `apps/clinician-web/src/app/patients/[id]/rom-assessment/page.tsx`
- `apps/clinician-web/src/app/patients/[id]/rom-assessment/capture/page.tsx`
- `apps/clinician-web/src/components/rom/AngleDisplay.tsx`
- `apps/clinician-web/src/components/rom/CaptureControls.tsx`
- `apps/backend/src/domains/observations/` (full domain)
- `apps/backend/src/domains/media-attachments/` (full domain)

## Appendix: Competitive Analysis

| Competitor | ROM Feature | Our Advantage |
|------------|-------------|---------------|
| WebPT | Manual entry only | AI-assisted measurement |
| TheraOffice | Manual entry only | AI-assisted measurement |
| HENO | Manual entry only | AI-assisted measurement |
| SimplePractice | No ROM feature | Full ROM tracking |

AI-assisted ROM measurement is a key differentiator. Getting the UX right is critical for adoption.
