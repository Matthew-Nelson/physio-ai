# ROM v1 Components (Archived)

**Status:** ⚠️ **NON-FUNCTIONAL** - Archived pending Week 11 refactor

**Last Updated:** November 13, 2025

---

## Why These Components Are Archived

These ROM (Range of Motion) capture and replay components are from the original implementation (v1) and are **temporarily non-functional** due to database schema changes in Migration 006.

### What Changed (Migration 006 - November 2025)

**Old Schema (v1):**
- `rom_sessions` table - Dedicated ROM session tracking
- `rom_keyframes` table - Pose keyframe storage
- Direct GraphQL queries: `GET_ROM_KEYFRAMES`, `CREATE_ROM_SESSION`, `CREATE_ROM_KEYFRAMES`

**New Schema (Migration 006):**
- ROM data migrated to FHIR-aligned structures:
  - `observations` table - Clinical observations (ROM measurements as coded observations)
  - `media_attachments` table - Encrypted pose keyframe storage
- Generic GraphQL queries for observations and media

### Why We Kept These Files

1. **Reference Implementation** - Contains working MediaPipe pose detection logic
2. **UI/UX Patterns** - Capture flow and replay visualization are well-designed
3. **Encryption Logic** - Client-side encryption implementation is solid
4. **Week 11 Refactor** - Will be adapted to new schema (not rewritten from scratch)

---

## Components in This Directory

### `ROMCaptureModal.tsx`
- **Purpose:** Live ROM capture using MediaPipe Pose (webcam-based)
- **Features:** Real-time angle calculation, movement detection, keyframe recording
- **Status:** Non-functional (missing GraphQL mutations, import paths broken)
- **Dependencies:**
  - `use-pose-detector` hook (MediaPipe integration)
  - `movement-config` (joint angle configs)
  - `keyframe-encryption` (AES-256-GCM encryption)

### `ROMReplayModal.tsx`
- **Purpose:** 3D skeleton visualization of captured ROM sessions
- **Features:** Three.js skeleton, angle overlays, playback controls
- **Status:** Non-functional (missing GraphQL queries, import paths broken)
- **Dependencies:**
  - `GET_ROM_KEYFRAMES` query (archived)
  - `keyframe-encryption` (decryption for replay)

---

## Known Issues

### Broken Imports
```typescript
// These imports fail because files were moved/refactored
import { usePoseDetector } from '../../lib/mediapipe/use-pose-detector';
import { getMovementConfig } from '../../lib/rom/movement-config';
import { encryptKeyframes } from '../../lib/encryption/keyframe-encryption';
```

**Fix:** Update paths to point to current locations (if still exist) or wait for Week 11 refactor.

### Missing GraphQL Operations
```typescript
// These mutations/queries no longer exist in schema
createROMSession(...)    // Replaced by createObservation
createROMKeyframes(...)  // Replaced by createMediaAttachment
GET_ROM_KEYFRAMES        // Replaced by GET_MEDIA_ATTACHMENTS
```

**Fix:** Adapt to new schema in Week 11 refactor.

### TypeScript Errors
- 51 TypeScript errors in `ROMCaptureModal.tsx`
- Implicit `any` types, undefined variables
- **Not fixed** - Components are archived, no need to maintain

---

## Week 11 Refactor Plan

### Goal
Integrate ROM capture/replay with new FHIR-aligned schema while preserving core functionality.

### Approach

1. **Update GraphQL Integration**
   - Replace `CREATE_ROM_SESSION` → `CREATE_OBSERVATION` (category: "rom-analysis")
   - Replace `CREATE_ROM_KEYFRAMES` → `CREATE_MEDIA_ATTACHMENT` (encrypted pose data)
   - Replace `GET_ROM_KEYFRAMES` → `GET_MEDIA_ATTACHMENTS` (filtered by observation)

2. **Preserve Core Logic**
   - Keep MediaPipe pose detection (use-pose-detector)
   - Keep angle calculation (movement-config, angle-calculator)
   - Keep client-side encryption (keyframe-encryption)

3. **Update Data Model**
   ```typescript
   // OLD (v1)
   ROMSession {
     id, patientId, movementType, flexionDegrees, ...
     hasKeyframes, keyframeCount
   }

   // NEW (v2 - FHIR-aligned)
   Observation {
     id, patientId, category: "rom-analysis", code: "flexion"
     valueQuantity: { value: 120, unit: "degrees" }
     component: [{ code: "max-flexion", value: 120 }, ...]
     derivedFrom: [{ reference: "MediaAttachment/123" }]  // Link to keyframes
   }

   MediaAttachment {
     id, encryptedData, contentType: "application/json+encrypted"
     title: "ROM Keyframes - Shoulder Flexion"
   }
   ```

4. **UI Updates**
   - Update patient detail page to query observations (category: "rom-analysis")
   - Update replay modal to fetch media attachments via observation link
   - Maintain existing capture/replay UX (minimize changes)

5. **Testing**
   - End-to-end ROM capture flow
   - Encryption/decryption round-trip
   - Replay visualization accuracy
   - Multi-tenancy isolation (organizationId filtering)

### Estimated Effort
- **Backend:** 4-6 hours (GraphQL resolvers, repository methods)
- **Frontend:** 6-8 hours (component updates, query changes)
- **Testing:** 3-4 hours (manual + automated)
- **Total:** 2-3 days

---

## Do Not Use These Components

❌ **Do not import or use these components in production code**

They will cause runtime errors due to:
- Missing GraphQL operations
- Broken import paths
- Incompatible data schema

**Wait for Week 11 refactor** or use new FHIR-aligned approach.

---

## Questions?

- **When will ROM be re-enabled?** Week 11 of 20-week implementation timeline (see `20-WEEK-IMPLEMENTATION-STRATEGY.md`)
- **Can I use these as reference?** Yes! The logic is sound, just needs schema updates.
- **Should I fix the TypeScript errors?** No, components will be refactored in Week 11.

---

**For more context:**
- See `EMR-BASELINE-DATA-STRUCTURES-GAP-ANALYSIS.md` (Migration 006 rationale)
- See `documentation/20-WEEK-IMPLEMENTATION-STRATEGY.md` (Week 11 ROM integration)
- See `apps/clinician-web/FRONTEND-CLEANUP-ROADMAP.md` (cleanup strategy)
