# Session Persistence Fix - Database Migration

**Date**: October 14, 2025  
**Problem**: Sessions are lost when restarting backend (using in-memory storage)  
**Solution**: Migrate to PostgreSQL database with keyframe moments support

## The Problem

**Current State**:
- Backend uses `const sessions = [...]` in-memory array (line 184 of `schema.ts`)
- ❌ Sessions lost on backend restart
- ❌ Sessions lost when Expo restarts (may restart backend)
- ✅ SessionRepository exists but is NOT being used

**Root Cause**: `schema.ts` resolvers don't use the database

---

## The Solution

### Step 1: Create Keyframe Moments Table

**New Migration**: `apps/backend/src/database/migration-add-keyframe-moments.sql`

```sql
-- Create keyframe_moments table to store ML analysis results
CREATE TABLE IF NOT EXISTS keyframe_moments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES exercise_sessions(id) ON DELETE CASCADE,
  timestamp FLOAT NOT NULL,
  frame_image TEXT NOT NULL, -- Base64 encoded JPEG
  frame_width INTEGER NOT NULL,
  frame_height INTEGER NOT NULL,
  keypoints JSONB NOT NULL, -- Array of {x, y, z, visibility}
  moment_type VARCHAR(20) NOT NULL CHECK (moment_type IN ('REP_START', 'REP_BOTTOM', 'REP_TOP')),
  form_score FLOAT NOT NULL,
  feedback TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster session lookups
CREATE INDEX IF NOT EXISTS idx_keyframe_moments_session_id ON keyframe_moments(session_id);

-- Index for timestamp ordering
CREATE INDEX IF NOT EXISTS idx_keyframe_moments_timestamp ON keyframe_moments(session_id, timestamp);
```

---

### Step 2: Update SessionRepository

**File**: `apps/backend/src/database/repositories.ts`

Add these methods to `SessionRepository`:

```typescript
/**
 * Create session with keyframe moments
 */
async createWithKeyframes(
  userId: string,
  exerciseId: string,
  repCount: number,
  averageFormScore: number,
  feedback: string[],
  duration: number | undefined,
  keyframeMoments: Array<{
    timestamp: number;
    frameImage: string;
    frameWidth: number;
    frameHeight: number;
    keypoints: Array<{ x: number; y: number; z: number; visibility: number }>;
    momentType: string;
    formScore: number;
    feedback: string[];
  }>
): Promise<ExerciseSession> {
  // Start transaction
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create session
    const sessionResult = await client.query(
      `INSERT INTO exercise_sessions
       (user_id, exercise_id, rep_count, average_form_score, feedback, duration)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, exerciseId, repCount, averageFormScore, feedback, duration]
    );
    
    const session = sessionResult.rows[0];
    
    // Insert keyframe moments
    for (const moment of keyframeMoments) {
      await client.query(
        `INSERT INTO keyframe_moments
         (session_id, timestamp, frame_image, frame_width, frame_height, keypoints, moment_type, form_score, feedback)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          session.id,
          moment.timestamp,
          moment.frameImage,
          moment.frameWidth,
          moment.frameHeight,
          JSON.stringify(moment.keypoints),
          moment.momentType,
          moment.formScore,
          moment.feedback
        ]
      );
    }
    
    await client.query('COMMIT');
    return session;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
},

/**
 * Get keyframe moments for a session
 */
async getKeyframeMoments(sessionId: string): Promise<any[]> {
  const result = await query(
    `SELECT 
      timestamp,
      frame_image as "frameImage",
      frame_width as "frameWidth",
      frame_height as "frameHeight",
      keypoints,
      moment_type as "momentType",
      form_score as "formScore",
      feedback
     FROM keyframe_moments
     WHERE session_id = $1
     ORDER BY timestamp`,
    [sessionId]
  );
  
  return result.rows.map(row => ({
    ...row,
    keypoints: typeof row.keypoints === 'string' ? JSON.parse(row.keypoints) : row.keypoints
  }));
},

/**
 * Get session with keyframe moments
 */
async findByIdWithKeyframes(id: string): Promise<any> {
  const session = await SessionRepository.findById(id);
  if (!session) return null;
  
  const keyframeMoments = await SessionRepository.getKeyframeMoments(id);
  
  return {
    ...session,
    keyframeMoments
  };
},
```

---

### Step 3: Update schema.ts to Use Database

**File**: `apps/backend/src/schema.ts`

Replace the in-memory arrays and resolvers:

```typescript
import { SessionRepository, ExerciseRepository } from './database/repositories';

// REMOVE these in-memory arrays:
// const sessions = [...];  // DELETE THIS

// UPDATE Query resolvers:
export const resolvers = {
  Query: {
    // ... existing me, exercises resolvers
    
    sessions: async (_parent: unknown, { userId }: SessionArgs, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }
      
      // Therapists can see all or filter by userId
      if (context.user.role === 'THERAPIST') {
        if (userId) {
          return await SessionRepository.findByUser(userId);
        }
        return await SessionRepository.findAll();
      }
      
      // Patients only see their own
      return await SessionRepository.findByUser(context.user.id);
    },
    
    session: async (_parent: unknown, { id }: SessionByIdArgs, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }
      
      const session = await SessionRepository.findByIdWithKeyframes(id);
      if (!session) {
        throw new Error('Session not found');
      }
      
      // Access control
      if (context.user.role === 'PATIENT' && session.user_id !== context.user.id) {
        throw new Error('Access denied');
      }
      
      // Map database fields to GraphQL schema
      return {
        id: session.id,
        userId: session.user_id,
        exerciseId: session.exercise_id,
        performedAt: session.performed_at,
        repCount: session.rep_count,
        averageFormScore: session.average_form_score,
        feedback: session.feedback || [],
        duration: session.duration,
        keyframeMoments: session.keyframeMoments || [],
        createdAt: session.created_at,
      };
    },
  },
  
  Mutation: {
    // ... existing login, register
    
    logSession: async (_parent: unknown, { input }: LogSessionArgs, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }
      
      console.log('📝 [GRAPHQL] logSession called');
      
      let finalFeedback = input.feedback || [];
      let finalScore = input.averageFormScore;
      let keyframeMoments: any[] = [];
      
      // ML analysis (existing code)
      if (input.videoData && input.videoData.length > 0) {
        // ... existing ML service call code
        // Sets: finalScore, finalFeedback, input.repCount, keyframeMoments
      }
      
      // CREATE SESSION IN DATABASE
      const session = await SessionRepository.createWithKeyframes(
        context.user.id,
        input.exerciseId,
        input.repCount,
        finalScore,
        finalFeedback,
        input.duration,
        keyframeMoments
      );
      
      console.log('💾 [GRAPHQL] Session saved to database:', session.id);
      
      // Get keyframes for response
      const savedKeyframes = await SessionRepository.getKeyframeMoments(session.id);
      
      return {
        id: session.id,
        userId: session.user_id,
        exerciseId: session.exercise_id,
        performedAt: session.performed_at,
        repCount: session.rep_count,
        averageFormScore: session.average_form_score,
        feedback: session.feedback || [],
        duration: session.duration,
        keyframeMoments: savedKeyframes,
        createdAt: session.created_at,
      };
    },
  },
};
```

---

## Migration Steps

### Local Development

1. **Run Migration**:
   ```bash
   cd apps/backend
   
   # Connect to local database
   psql postgres://user:password@localhost:5432/physio_ai
   
   # Run migration
   \i src/database/migration-add-keyframe-moments.sql
   ```

2. **Update pool import in repositories.ts**:
   ```typescript
   import { query, pool } from './db';  // Add pool for transactions
   ```

3. **Restart backend**:
   ```bash
   npm run dev
   ```

4. **Test**: Record a session, restart backend, sessions should persist!

---

### Production (Render)

1. **Get Database Connection String**:
   - Render Dashboard → physio-ai-db → Info
   - Copy "External Database URL"

2. **Run Migration**:
   ```bash
   # On your Mac
   psql "postgresql://user:pass@dpg-xxx.oregon-postgres.render.com/physio_ai_db"
   
   # Run migration
   \i apps/backend/src/database/migration-add-keyframe-moments.sql
   ```

3. **Deploy Code**:
   ```bash
   git add .
   git commit -m "Add database persistence for sessions with keyframes"
   git push origin main
   ```

4. **Render auto-deploys** → Sessions now persist!

---

## Quick Fix (Temporary)

If you need sessions to persist immediately without full migration:

**Option A: Use localStorage on frontend** (quick hack):
```typescript
// In mobile app
const [cachedSessions, setCachedSessions] = useState([]);

useEffect(() => {
  AsyncStorage.getItem('sessions').then(data => {
    if (data) setCachedSessions(JSON.parse(data));
  });
}, []);

// After logging session
AsyncStorage.setItem('sessions', JSON.stringify([...cachedSessions, newSession]));
```

**Option B: Don't restart backend** (dev workaround):
- Keep backend running
- Only restart Expo when needed
- Sessions persist as long as backend runs

---

## Expected Behavior After Fix

### Before (Current):
```
1. Record session → saved to memory ✅
2. View sessions → shows session ✅
3. Restart backend → sessions lost ❌
4. View sessions → empty array ❌
```

### After (Fixed):
```
1. Record session → saved to PostgreSQL ✅
2. View sessions → shows session ✅
3. Restart backend → sessions in database ✅
4. View sessions → shows session ✅
```

---

## Files to Create/Modify

### Create:
- ✅ `apps/backend/src/database/migration-add-keyframe-moments.sql`

### Modify:
- ✅ `apps/backend/src/database/repositories.ts` - Add keyframe methods
- ✅ `apps/backend/src/database/db.ts` - Export `pool` for transactions
- ✅ `apps/backend/src/schema.ts` - Use SessionRepository instead of in-memory array

---

## Testing Checklist

- [ ] Create migration file
- [ ] Run migration locally
- [ ] Update repositories.ts
- [ ] Update schema.ts
- [ ] Restart backend
- [ ] Record a session
- [ ] Verify session appears in history
- [ ] Restart backend
- [ ] Verify session still appears ✅
- [ ] Deploy to production
- [ ] Run migration on production DB
- [ ] Test on production

---

**Summary**: The fix involves adding a `keyframe_moments` table and updating all resolvers to use the database instead of in-memory arrays. This ensures sessions persist across restarts.

