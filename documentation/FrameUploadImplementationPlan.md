# 📸 Frame Upload & Batch Analysis Implementation Plan

## 🎯 Overview

This document outlines the implementation plan for uploading exercise frames from the mobile app to the backend for batch analysis.

**Current State:** ❌ Frames captured but NOT sent to backend  
**Goal State:** ✅ Frames uploaded → Backend analyzes → Results returned

---

## 📊 Current Data Flow (What's Happening Now)

### Mobile App (Client)=
1. ✅ Camera captures frames at 2 FPS during recording
2. ✅ Frames stored locally in `capturedFrames` array
3. ❌ Frames are **NOT** sent to backend
4. ✅ Only metadata sent: `repCount`, `duration`, placeholder `averageFormScore`

### Backend
1. ✅ Receives metadata only
2. ✅ Creates session record in database
3. ❌ **NO** frame storage
4. ❌ **NO** pose analysis
5. ✅ Returns session ID

### Current GraphQL Mutation:
```graphql
mutation LogSession($input: LogSessionInput!) {
  logSession(input: $input) {
    id
    exerciseId
    repCount
    averageFormScore  # Placeholder: 75
    feedback          # Generic messages
    duration
  }
}
```

### Current Input:
```typescript
{
  exerciseId: "1",
  repCount: 10,
  averageFormScore: 75,      // ← Placeholder
  jointMetrics: [],          // ← Empty
  feedback: [
    "Session recorded successfully",
    "Captured 15 frames",    // ← No actual frames sent
    "Full analysis will be available after backend implementation"
  ],
  duration: 8
}
```

---

## 🚀 Implementation Plan

### Option A: Upload Frames as Base64 (Simpler, MVP)

**Pros:**
- ✅ Works with existing GraphQL
- ✅ No file upload infrastructure needed
- ✅ Simple to implement

**Cons:**
- ❌ Large payload size (~2-5MB per session)
- ❌ Slower API calls
- ❌ Not scalable

**Implementation:**

#### 1. Update GraphQL Schema (Backend)

```graphql
input LogSessionInput {
  exerciseId: ID!
  repCount: Int!
  averageFormScore: Float!
  jointMetrics: [JointMetricInput!]
  feedback: [String!]
  duration: Int
  frames: [FrameInput!]!  # NEW: Array of frames
}

input FrameInput {
  base64Data: String!     # Base64 encoded image
  width: Int!
  height: Int!
  timestamp: Float!
}
```

#### 2. Update Mobile App (Client)

```typescript
// Convert frames to base64
const framesBase64 = await Promise.all(
  capturedFrames.map(async (frame) => ({
    base64Data: await FileSystem.readAsStringAsync(frame.uri, {
      encoding: FileSystem.EncodingType.Base64,
    }),
    width: frame.width,
    height: frame.height,
    timestamp: frame.timestamp,
  }))
);

// Send to backend
await logSession({
  variables: {
    input: {
      exerciseId,
      repCount,
      frames: framesBase64,  // NEW
      // ... other fields
    },
  },
});
```

#### 3. Backend Processing

```typescript
// In resolvers
logSession: async (_, { input }, { user }) => {
  const { frames, ...sessionData } = input;
  
  // 1. Save session to database
  const session = await sessionRepository.create(sessionData);
  
  // 2. Process frames asynchronously
  processFramesInBackground(session.id, frames);
  
  // 3. Return session immediately
  return session;
}

async function processFramesInBackground(sessionId, frames) {
  // TODO: Implement
  // 1. Decode base64 frames
  // 2. Run pose detection (MediaPipe/TensorFlow)
  // 3. Calculate angles
  // 4. Generate feedback
  // 5. Update session with results
}
```

---

### Option B: Upload to S3, Send URLs (Production-Ready)

**Pros:**
- ✅ Small GraphQL payload (just URLs)
- ✅ Scalable
- ✅ Can reuse frames for historical analysis
- ✅ HIPAA-compliant (with encryption)

**Cons:**
- ❌ More infrastructure (S3, presigned URLs)
- ❌ More complex implementation
- ❌ Additional costs (S3 storage)

**Implementation:**

#### 1. Update GraphQL Schema (Backend)

```graphql
input LogSessionInput {
  exerciseId: ID!
  repCount: Int!
  duration: Int
  frameUrls: [String!]!  # NEW: S3 URLs or local file paths
}

# New mutation for getting upload URLs
type Mutation {
  getFrameUploadUrls(count: Int!): [PresignedUploadUrl!]!
}

type PresignedUploadUrl {
  uploadUrl: String!
  fileKey: String!
}
```

#### 2. Two-Step Upload Process (Client)

**Step 1: Get presigned URLs**
```typescript
const { data } = await client.mutate({
  mutation: GET_FRAME_UPLOAD_URLS,
  variables: { count: capturedFrames.length }
});

const uploadUrls = data.getFrameUploadUrls;
```

**Step 2: Upload frames to S3**
```typescript
const frameKeys = await Promise.all(
  capturedFrames.map(async (frame, i) => {
    const response = await fetch(uploadUrls[i].uploadUrl, {
      method: 'PUT',
      body: await fetch(frame.uri).then(r => r.blob()),
      headers: { 'Content-Type': 'image/jpeg' },
    });
    return uploadUrls[i].fileKey;
  })
);
```

**Step 3: Send frame keys to backend**
```typescript
await logSession({
  variables: {
    input: {
      exerciseId,
      repCount,
      frameKeys,  // S3 object keys
      duration,
    },
  },
});
```

#### 3. Backend Processing

```typescript
logSession: async (_, { input }, { user }) => {
  const { frameKeys, ...sessionData } = input;
  
  // 1. Save session
  const session = await sessionRepository.create(sessionData);
  
  // 2. Queue for ML processing
  await mlQueue.add({
    sessionId: session.id,
    frameKeys,
    exerciseId: input.exerciseId,
  });
  
  return session;
}

// Worker process (separate service)
async function processMlJob(job) {
  const { sessionId, frameKeys } = job.data;
  
  // 1. Download frames from S3
  const frames = await downloadFrames(frameKeys);
  
  // 2. Run pose detection
  const poseData = await runPoseDetection(frames);
  
  // 3. Analyze form
  const analysis = await analyzeForm(poseData);
  
  // 4. Update session
  await updateSession(sessionId, {
    averageFormScore: analysis.score,
    feedback: analysis.feedback,
    poseData: analysis.keypoints,
  });
}
```

---

## 🗄️ Database Schema Updates

### New Table: `session_frames`

```sql
CREATE TABLE IF NOT EXISTS session_frames (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES exercise_sessions(id) ON DELETE CASCADE,
  frame_index INTEGER NOT NULL,
  frame_url TEXT,           -- S3 URL or local path
  width INTEGER,
  height INTEGER,
  timestamp BIGINT,
  keypoints JSONB,          -- Pose keypoints from ML
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_frames_session ON session_frames(session_id);
```

### Update: `exercise_sessions`

```sql
ALTER TABLE exercise_sessions
ADD COLUMN processing_status VARCHAR(50) DEFAULT 'pending' 
  CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
ADD COLUMN pose_data JSONB,  -- Full pose analysis results
ADD COLUMN processed_at TIMESTAMP;
```

---

## 📱 Mobile App Updates Needed

### 1. Install Dependencies

```bash
npm install expo-file-system
# Already installed, but ensure it's in mobile-app package.json
```

### 2. Update Queries

```typescript
// apps/mobile-app/src/lib/queries.ts

export const LOG_SESSION = gql`
  mutation LogSession($input: LogSessionInput!) {
    logSession(input: $input) {
      id
      exerciseId
      repCount
      duration
      processingStatus  # NEW
    }
  }
`;

export const GET_SESSION_RESULTS = gql`
  query GetSessionResults($id: ID!) {
    session(id: $id) {
      id
      processingStatus
      averageFormScore
      feedback
      poseData  # Full pose analysis
      frames {
        id
        frameUrl
        keypoints
      }
    }
  }
`;
```

### 3. Update ExerciseSessionScreen

```typescript
// Convert frames to base64 before upload
import * as FileSystem from 'expo-file-system';

const handleComplete = async () => {
  // Convert captured frames to base64
  const framesData = await Promise.all(
    capturedFrames.map(async (frame) => ({
      base64Data: await FileSystem.readAsStringAsync(frame.uri, {
        encoding: FileSystem.EncodingType.Base64,
      }),
      width: frame.width,
      height: frame.height,
      timestamp: frame.timestamp,
    }))
  );

  await logSession({
    variables: {
      input: {
        exerciseId,
        repCount,
        frames: framesData,  // NEW
        duration,
      },
    },
  });
};
```

---

## 🔄 Recommended Approach for MVP

### **Use Option A (Base64) for MVP, Plan for Option B**

**Phase 1: MVP (Current Sprint)**
1. ✅ Update GraphQL schema to accept `frames: [FrameInput!]`
2. ✅ Mobile app sends base64 frames
3. ✅ Backend saves frames to local filesystem temporarily
4. ✅ Return session with `processingStatus: 'pending'`
5. 🔄 Add basic frame processing (store, but don't analyze yet)

**Phase 2: ML Integration (Next Sprint)**
1. ✅ Add Python ML service (MediaPipe/TensorFlow)
2. ✅ Process frames and extract pose keypoints
3. ✅ Calculate joint angles
4. ✅ Update session with results

**Phase 3: Production (Future)**
1. ✅ Migrate to S3 storage
2. ✅ Add presigned URL flow
3. ✅ Implement worker queue
4. ✅ Add HIPAA compliance (face blurring)

---

## 🎯 Next Immediate Steps

### 1. Update Backend Schema
- [ ] Add `frames: [FrameInput!]` to `LogSessionInput`
- [ ] Add `processingStatus` to `ExerciseSession` type
- [ ] Create `FrameInput` input type

### 2. Update Backend Resolver
- [ ] Accept frames in `logSession` mutation
- [ ] Save frames to local filesystem (temp)
- [ ] Return session with status

### 3. Update Mobile App
- [ ] Install `expo-file-system` in mobile-app
- [ ] Convert frames to base64 before upload
- [ ] Update `LOG_SESSION` mutation to include frames

### 4. Test
- [ ] Verify frames are uploaded
- [ ] Check backend receives all frames
- [ ] Confirm session is created

---

## 📊 Data Size Estimates

### Per Frame:
- Image size: ~50-200 KB (JPEG, 640x480)
- Base64 size: ~70-270 KB (33% larger)

### Per Session (20 frames at 2 FPS for 10 seconds):
- Raw images: 1-4 MB
- Base64: 1.4-5.4 MB

### With S3 URLs (Phase 3):
- GraphQL payload: ~2 KB (just URLs)
- S3 storage: 1-4 MB (same as raw)

---

## 🔐 Security Considerations

1. **HIPAA Compliance** (Phase 3)
   - Encrypt frames at rest (S3 encryption)
   - Blur faces before storage
   - Remove metadata

2. **Authentication**
   - Only authenticated users can upload
   - Validate user owns the session

3. **Rate Limiting**
   - Limit frames per session (max 100)
   - Limit upload frequency

---

## ✅ Success Criteria

**MVP Complete When:**
- [x] Client captures frames
- [ ] Client uploads frames to backend
- [ ] Backend stores frames (temp or S3)
- [ ] Backend creates session record
- [ ] Backend returns session with processingStatus
- [ ] Client can retrieve session results

**Production Ready When:**
- [ ] S3 storage implemented
- [ ] ML processing working
- [ ] Results returned to client
- [ ] SessionResultsScreen displays analysis
- [ ] HIPAA compliance implemented

---

**Status:** 🔴 Ready to implement - Starting with Option A (Base64) for MVP
**Next Action:** Update backend GraphQL schema

