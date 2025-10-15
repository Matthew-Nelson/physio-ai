# Deploying ML Service to Production

**Date**: October 14, 2025  
**Goal**: Deploy Python ML service to production alongside Node.js backend

## Option 2: Deploy ML Service to Production 🚀

### Current Production Setup

```
Render.com:
├─ Backend (Node.js):  https://physio-ai-backend.onrender.com
├─ PostgreSQL:         (Render managed database)
└─ ML Service:         ❌ NOT YET DEPLOYED
```

---

## Deployment Options

### Option A: Render.com (Recommended) ✅

**Pros**:
- ✅ Same platform as backend (easy management)
- ✅ Free tier available
- ✅ Auto-deploy from GitHub
- ✅ Built-in HTTPS
- ✅ Environment variables
- ✅ Logs and monitoring

**Cons**:
- ⚠️ Free tier spins down after inactivity (cold starts)
- ⚠️ Limited resources on free tier

---

### Option B: Railway.app

**Pros**:
- ✅ Better free tier than Render
- ✅ Faster cold starts
- ✅ Easy Python support

**Cons**:
- ⚠️ Different platform from backend

---

### Option C: Fly.io

**Pros**:
- ✅ Good free tier
- ✅ Global edge deployment
- ✅ Docker-based (flexible)

**Cons**:
- ⚠️ Requires Dockerfile
- ⚠️ More complex setup

---

## Recommended: Deploy to Render.com

### Step 1: Prepare ML Service for Production

**Create `render.yaml`** in project root:

```yaml
# render.yaml
services:
  # Existing backend service
  - type: web
    name: physio-ai-backend
    env: node
    buildCommand: cd apps/backend && npm install
    startCommand: cd apps/backend && npm start
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: physio-ai-db
          property: connectionString
      - key: NODE_ENV
        value: production

  # NEW: ML Service
  - type: web
    name: physio-ai-ml-service
    env: python
    buildCommand: cd apps/ml-service && pip install -r requirements.txt
    startCommand: cd apps/ml-service && python -m src.main
    envVars:
      - key: PYTHON_VERSION
        value: 3.12
      - key: PORT
        value: 8000
```

---

### Step 2: Update ML Service for Production

**Update `apps/ml-service/src/main.py`**:

```python
import os
from fastapi import FastAPI
import uvicorn

# ... existing imports

app = FastAPI(
    title="Physio AI ML Service",
    description="Pose detection and exercise form analysis using MediaPipe",
    version="1.0.0"
)

# CORS middleware - ADD PRODUCTION URL
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4000",  # Local dev
        "http://localhost:3000",
        "http://127.0.0.1:4000",
        "https://physio-ai-backend.onrender.com",  # ✅ ADD THIS
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ... rest of code

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))  # ✅ Use PORT env var
    uvicorn.run(app, host="0.0.0.0", port=port)
```

---

### Step 3: Update Backend to Use Production ML Service

**Update `apps/backend/src/ml-client.ts`**:

```typescript
export class MLServiceClient {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    // Use environment variable or default
    this.baseUrl = baseUrl || process.env.ML_SERVICE_URL || 'http://localhost:8000';
    console.log(`🔧 [ML-CLIENT] Using ML service at: ${this.baseUrl}`);
  }

  // ... rest of methods
}

// Export singleton with environment-based URL
export const mlServiceClient = new MLServiceClient(
  process.env.ML_SERVICE_URL || 'http://localhost:8000'
);
```

**Update `apps/backend/src/schema.ts`**:

```typescript
import { mlServiceClient } from './ml-client';

// mlServiceClient will automatically use correct URL based on env
```

---

### Step 4: Set Environment Variables on Render

**For Backend Service**:
1. Go to Render Dashboard → physio-ai-backend
2. Environment → Add Environment Variable
3. Add:
   ```
   ML_SERVICE_URL=https://physio-ai-ml-service.onrender.com
   ```

**For ML Service** (auto-configured by Render):
- `PORT` - Render sets this automatically
- `PYTHON_VERSION` - Set to `3.12` in render.yaml

---

### Step 5: Deploy

> **⚠️ Python Version Requirement**: MediaPipe 0.10.21+ supports Python 3.9-3.12. Python 3.13+ is not supported. The `.python-version` file in the repo root specifies Python 3.12 for compatibility.

**Option A: Auto-deploy from GitHub** (Recommended)

1. Commit changes:
   ```bash
   git add .
   git commit -m "Add ML service production deployment"
   git push origin main
   ```

2. Render will automatically:
   - Detect new service in `render.yaml`
   - Build ML service
   - Deploy to production
   - Assign URL: `https://physio-ai-ml-service.onrender.com`

**Option B: Manual Deploy**

1. Go to Render Dashboard
2. Click "New +" → "Web Service"
3. Connect GitHub repo
4. Settings:
   - Name: `physio-ai-ml-service`
   - Environment: `Python 3`
   - Build Command: `cd apps/ml-service && pip install -r requirements.txt`
   - Start Command: `cd apps/ml-service && python -m src.main`
   - Plan: Free
   - **Environment Variables:**
     - `PYTHON_VERSION`: `3.12` (MediaPipe compatibility)

---

### Step 6: Verify Deployment

**Test ML Service Health**:
```bash
curl https://physio-ai-ml-service.onrender.com/health

# Should return:
{
  "status": "healthy",
  "mediapipe": {
    "version": "0.10.9",
    "model_loaded": true
  },
  "dependencies": {
    "opencv": "4.8.1",
    "numpy": "1.26.2"
  }
}
```

**Test from Backend**:
```bash
# Your backend should now call ML service successfully
# Check backend logs on Render for:
🔧 [ML-CLIENT] Using ML service at: https://physio-ai-ml-service.onrender.com
🎥 [ML-CLIENT] Calling ML service for video analysis...
✅ [ML-CLIENT] Video analysis complete!
```

---

## Production Architecture

```
┌─────────────────────────────────────────────────┐
│  Mobile App (Expo)                              │
│  - Development: Expo Go                         │
│  - Production: Standalone build                 │
└────────────┬────────────────────────────────────┘
             │ HTTPS
             ▼
┌─────────────────────────────────────────────────┐
│  Backend (Node.js)                              │
│  https://physio-ai-backend.onrender.com         │
│  - Receives video uploads                       │
│  - Calls ML service                             │
│  - Stores results in PostgreSQL                 │
└────────────┬────────────────────────────────────┘
             │ HTTPS (internal)
             ▼
┌─────────────────────────────────────────────────┐
│  ML Service (Python/FastAPI)                    │
│  https://physio-ai-ml-service.onrender.com      │
│  - MediaPipe pose detection                     │
│  - Rep detection                                │
│  - Form evaluation                              │
│  - Returns keyframe moments                     │
└─────────────────────────────────────────────────┘
```

---

## Cost Estimate

### Render.com Free Tier

**Backend**:
- ✅ Free (750 hours/month)
- ⚠️ Spins down after 15 min inactivity
- ⚠️ 512 MB RAM

**ML Service**:
- ✅ Free (750 hours/month)
- ⚠️ Spins down after 15 min inactivity
- ⚠️ 512 MB RAM
- ⚠️ Cold start: 30-60 seconds

**Database**:
- ✅ Free PostgreSQL (90 days, then $7/mo)

**Total**: $0/month (first 90 days), then $7/month

---

### Render.com Paid Tier (Recommended for Production)

**Backend**: $7/month
- ✅ Always on (no cold starts)
- ✅ 512 MB RAM
- ✅ Custom domain

**ML Service**: $7/month
- ✅ Always on
- ✅ 512 MB RAM
- ⚠️ May need upgrade for heavy video processing

**Database**: $7/month
- ✅ Persistent PostgreSQL
- ✅ 1 GB storage
- ✅ Automated backups

**Total**: $21/month

---

## Performance Considerations

### Free Tier Limitations

**Cold Starts**:
- First request after inactivity: 30-60 seconds
- Subsequent requests: <1 second

**Memory**:
- 512 MB may be tight for video processing
- MediaPipe + OpenCV + video = ~300-400 MB
- Risk of OOM (Out of Memory) errors

**Recommendation**:
- ✅ Start with free tier for testing
- ⚠️ Upgrade ML service to $7/mo if you see OOM errors
- ⚠️ Upgrade backend to $7/mo for better UX (no cold starts)

---

### Optimization Tips

**1. Reduce Memory Usage**:
```python
# In main.py, after processing video
import gc
gc.collect()  # Force garbage collection
```

**2. Compress Videos Client-Side**:
- Already documented in `VideoCompressionStrategy.md`
- Reduces upload time and ML processing time

**3. Cache MediaPipe Model**:
```python
# MediaPipe model is already cached in memory
# No changes needed
```

---

## Monitoring

### Render Dashboard

**Metrics to Watch**:
- ✅ Response time (should be <5s for video analysis)
- ⚠️ Memory usage (should stay <400 MB)
- ⚠️ Error rate (should be <1%)

**Logs**:
- Backend logs: Check for ML service call errors
- ML service logs: Check for MediaPipe errors

---

## Rollback Plan

**If deployment fails**:

1. **Revert Backend**:
   ```bash
   git revert HEAD
   git push origin main
   ```

2. **Use Local ML Service**:
   - Remove `ML_SERVICE_URL` env var from Render
   - Backend will fall back to `localhost:8000`
   - Won't work in production, but won't crash

3. **Disable ML Features**:
   ```typescript
   // In schema.ts, wrap ML call in try/catch
   if (input.videoData && process.env.ML_SERVICE_URL) {
     try {
       const mlResult = await mlServiceClient.analyzeVideo(...);
     } catch (error) {
       console.error('ML service unavailable, using fallback');
       // Use manual scoring
     }
   }
   ```

---

## Testing Production Deployment

### 1. Update Mobile App

**File**: `apps/mobile-app/src/lib/apollo-client.ts`

```typescript
const httpLink = createHttpLink({
  uri: 'https://physio-ai-backend.onrender.com/graphql', // Production
});
```

### 2. Build and Test

```bash
# Test in Expo Go (development)
npx expo start

# Or build standalone app
eas build --platform ios --profile preview
```

### 3. Record Session

1. Record a video
2. Check it uploads successfully
3. View session in history
4. Tap on session
5. Verify skeleton overlay appears

---

## Summary

### Quick Deploy Checklist

- [ ] Update `main.py` with production CORS
- [ ] Update `ml-client.ts` to use env variable
- [ ] Create `render.yaml` (or use Render dashboard)
- [ ] Set `ML_SERVICE_URL` env var on backend
- [ ] Push to GitHub (auto-deploy) OR manual deploy
- [ ] Test ML service health endpoint
- [ ] Test end-to-end: record session → view history → see skeleton
- [ ] Monitor logs for errors

### Recommendation

**For immediate iPhone testing**: Use **Option 1** (local network)
- ✅ Faster iteration
- ✅ No deployment needed
- ✅ Free

**For production**: Deploy ML service to Render
- ✅ Always available
- ✅ HTTPS
- ✅ Scalable
- 💰 $0-7/month

**Next Steps**: Start with local testing, deploy to production when stable!

