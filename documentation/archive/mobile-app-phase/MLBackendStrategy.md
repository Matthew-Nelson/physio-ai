# 🧠 ML Backend Strategy & Model Selection

## 📊 Executive Summary

**Current Decision Point:** We've pivoted to backend-focused pose analysis. Now we need to choose:
1. Which ML models to use
2. What frame rate is optimal
3. Backend architecture (Node.js vs Python)
4. Processing strategy (real-time vs batch)

---

## 🎯 Frame Rate Analysis: 2 FPS vs Higher

### Current: 2 FPS (500ms intervals)

**✅ Pros:**
- Lower data transfer (10-20 frames per 10-second set)
- Smaller payload (~1-4 MB per session)
- Less processing on backend
- Adequate for squat analysis (1-2 second rep cycle)
- Works on slower networks

**❌ Cons:**
- Might miss critical moments (e.g., bottom of squat)
- Less smooth for video playback
- Could miss rapid movements

### Option: 5 FPS (200ms intervals)

**✅ Pros:**
- Better coverage of movement phases
- Captures critical positions reliably
- Smoother playback for results screen
- Still reasonable data size (~2.5-10 MB per session)

**❌ Cons:**
- More frames to process (50 frames per 10 seconds)
- Larger uploads
- More backend processing time

### Option: 10 FPS (100ms intervals)

**✅ Pros:**
- Very smooth coverage
- Catches all critical moments
- Professional-grade analysis
- Great for video playback

**❌ Cons:**
- Large payload (~5-20 MB per session)
- Significant processing overhead
- Network issues on poor connections
- Overkill for slow movements like squats

### 📊 Recommendation: **5 FPS for MVP**

**Why:**
- Squat cycle: ~2 seconds (down + up)
- At 5 FPS = 10 frames per rep
- Captures: standing → quarter → half → full depth → half → quarter → standing
- Sweet spot for quality vs. performance

**Formula:**
```
Movement cycle duration: 2 seconds
Desired coverage: 8-10 frames per cycle
FPS needed: 5-6 FPS
```

---

## 🤖 ML Model Comparison

### Option 1: MediaPipe Pose (Google)

**Overview:** Google's lightweight pose detection model

**Tech Stack:**
- Python backend (required)
- MediaPipe library
- 33 keypoint landmarks (full body)
- Runs on CPU or GPU

**✅ Pros:**
- ⭐ **FREE & Open Source**
- ⭐ **Production-ready** (battle-tested by Google)
- ⭐ **Fast** (~30-50ms per frame on CPU)
- ⭐ **Accurate** for fitness applications
- ⭐ **Well-documented** with examples
- Works offline (no API costs)
- 33 keypoints (comprehensive)
- Includes visibility scores per keypoint
- Built-in smoothing/filtering

**❌ Cons:**
- Requires Python backend (can't use Node.js directly)
- Slightly less accurate than paid models for edge cases
- CPU-intensive for high-volume

**Code Example:**
```python
import mediapipe as mp
import cv2

mp_pose = mp.solutions.pose
pose = mp_pose.Pose(
    static_image_mode=True,
    model_complexity=2,  # 0=lite, 1=full, 2=heavy
    enable_segmentation=False,
    min_detection_confidence=0.5
)

# Process frame
results = pose.process(frame)
if results.pose_landmarks:
    # Extract 33 keypoints
    keypoints = results.pose_landmarks.landmark
    # Calculate angles, analyze form
```

**Cost:** $0 (Free forever)

---

### Option 2: OpenPose (CMU)

**Overview:** Carnegie Mellon's pose estimation

**✅ Pros:**
- Very accurate (research-grade)
- Multi-person detection
- 18 or 25 keypoints
- Open source

**❌ Cons:**
- ⚠️ **Slow** (~200-500ms per frame on CPU)
- Requires GPU for real-time
- Complex setup
- Heavyweight (large model)
- Less maintained than MediaPipe

**Verdict:** ❌ Overkill for MVP, too slow

---

### Option 3: PoseNet (TensorFlow)

**Overview:** TensorFlow's lightweight pose model

**✅ Pros:**
- Lightweight
- Runs in browser or backend
- 17 keypoints
- Can run on Node.js (TensorFlow.js)

**❌ Cons:**
- Less accurate than MediaPipe
- Fewer keypoints (17 vs 33)
- TensorFlow.js on Node.js is slower than Python
- We already tried this client-side (had issues)

**Verdict:** ❌ MediaPipe is superior

---

### Option 4: Cloud APIs (Paid Services)

#### 4a. **Google Cloud Vision API**
- **Pros:** Highly accurate, scalable, managed
- **Cons:** $1.50 per 1,000 images = **$0.03-0.075 per session** (20-50 frames)
- **Annual cost (1000 users, 100 sessions each):** $3,000-$7,500/year

#### 4b. **AWS Rekognition**
- **Pros:** AWS ecosystem, accurate
- **Cons:** Similar pricing to Google
- **Cost:** $0.001 per image = **$0.02-0.05 per session**

#### 4c. **Azure Computer Vision**
- **Pros:** Microsoft ecosystem
- **Cons:** Similar pricing
- **Cost:** $1.00 per 1,000 images

**Verdict:** ⚠️ Good for scale, but unnecessary cost for MVP

---

### Option 5: OpenAI Vision API (GPT-4 Vision)

**Overview:** Use GPT-4V to analyze exercise form from images

**✅ Pros:**
- Natural language feedback (amazing UX!)
- No custom ML training needed
- Contextual analysis ("Your knee is caving in because...")
- Can improve over time with prompt engineering

**❌ Cons:**
- ⚠️ **EXPENSIVE:** $0.01-0.03 per image
- **Cost per session (20 frames):** $0.20-$0.60
- **Annual cost (1000 users × 100 sessions):** $20,000-$60,000
- No structured keypoints (would need to parse text)
- API latency (~1-3 seconds per request)
- Rate limits

**Verdict:** 💡 Interesting for *feedback generation* after pose detection, not for primary analysis

---

## 🏆 Recommended Solution: Hybrid Approach

### **Primary: MediaPipe Pose (Free, Fast, Accurate)**

Use MediaPipe for pose detection and angle calculation:

```python
# Python Backend Service
import mediapipe as mp
import numpy as np

def analyze_exercise_session(frames):
    results = []
    
    for frame in frames:
        # 1. Detect pose (MediaPipe)
        pose_landmarks = detect_pose(frame)
        
        # 2. Calculate angles
        knee_angle = calculate_angle(
            pose_landmarks['hip'],
            pose_landmarks['knee'], 
            pose_landmarks['ankle']
        )
        
        # 3. Rule-based analysis
        feedback = analyze_form(knee_angle, hip_angle, back_angle)
        
        results.append({
            'keypoints': pose_landmarks,
            'angles': { 'knee': knee_angle, ... },
            'feedback': feedback
        })
    
    return results
```

### **Enhancement: GPT-4 Vision for Feedback (Optional)**

Use GPT-4V to generate personalized feedback on 1-2 key frames:

```python
# Only send worst frame(s) to GPT-4 for detailed feedback
worst_frame = find_worst_form_frame(results)

gpt_feedback = openai.chat.completions.create(
    model="gpt-4-vision-preview",
    messages=[{
        "role": "user",
        "content": [
            {"type": "text", "text": f"Analyze this squat. Knee angle: {worst_frame.knee_angle}°. Provide feedback."},
            {"type": "image_url", "image_url": worst_frame.image}
        ]
    }]
)

# Cost: $0.01-0.03 per session (only 1-2 frames)
```

**Best of Both Worlds:**
- MediaPipe: Fast, free pose detection
- GPT-4V: Premium feedback on key frames only
- **Total cost:** $0.01-0.03 per session (affordable!)

---

## 🏗️ Backend Architecture Options

### Option A: Node.js + Python Microservice (Recommended for MVP)

**Architecture:**
```
Mobile App → Node.js API → Python ML Service → Database
              ↓ (frames)      ↓ (analysis)
              GraphQL        MediaPipe
```

**✅ Pros:**
- Keep existing Node.js GraphQL API
- Add lightweight Python service for ML only
- Can run Python locally or as Lambda function
- Gradual migration path

**❌ Cons:**
- Two services to maintain
- Inter-service communication overhead

**Tech Stack:**
- Node.js + Express + Apollo (existing)
- Python + FastAPI (new ML service)
- MediaPipe
- Docker for deployment

**Code Example:**

```typescript
// Node.js GraphQL Resolver
logSession: async (_, { input }) => {
  const { frames, ...sessionData } = input;
  
  // 1. Save session to DB
  const session = await createSession(sessionData);
  
  // 2. Call Python ML service
  const mlResults = await fetch('http://ml-service:8000/analyze', {
    method: 'POST',
    body: JSON.stringify({
      sessionId: session.id,
      frames: frames
    })
  });
  
  // 3. Update session with results
  await updateSession(session.id, mlResults);
  
  return session;
}
```

```python
# Python ML Service (FastAPI)
from fastapi import FastAPI
import mediapipe as mp

app = FastAPI()

@app.post("/analyze")
async def analyze_session(data: SessionData):
    results = []
    
    for frame in data.frames:
        # Decode base64
        img = decode_base64_image(frame.base64Data)
        
        # Run MediaPipe
        pose_results = pose.process(img)
        
        # Calculate angles & feedback
        analysis = analyze_form(pose_results)
        results.append(analysis)
    
    return {
        'sessionId': data.sessionId,
        'analysis': results,
        'overallScore': calculate_score(results)
    }
```

---

### Option B: Full Python Backend

**Rewrite entire backend in Python:**

**✅ Pros:**
- Single codebase
- Optimal for ML workloads
- Better ML ecosystem

**❌ Cons:**
- ⚠️ **Major rewrite** (2-3 weeks)
- Lose existing Node.js code
- GraphQL in Python (Strawberry/Graphene)
- Not recommended for MVP

---

### Option C: Serverless ML (AWS Lambda / Cloud Functions)

**Architecture:**
```
Mobile App → Node.js API → AWS Lambda (Python) → S3
              ↓              ↓
              GraphQL        MediaPipe
```

**✅ Pros:**
- Pay per use (cheap for MVP)
- Auto-scaling
- No server management
- Keep Node.js API

**❌ Cons:**
- Cold start latency (~1-3 seconds)
- Lambda timeout limits (15 min max)
- More complex deployment

---

## 💰 Cost Comparison (1000 users, 100 sessions/year each)

| Solution | Setup Cost | Per Session | Annual Cost | Notes |
|----------|-----------|-------------|-------------|-------|
| **MediaPipe (Python)** | $0 | $0 | **$0** | ⭐ Free forever |
| **MediaPipe + GPT-4V (Hybrid)** | $0 | $0.01-0.03 | **$1,000-3,000** | Premium feedback |
| **Google Cloud Vision** | $0 | $0.03-0.075 | **$3,000-7,500** | Managed service |
| **OpenAI Vision Only** | $0 | $0.20-0.60 | **$20,000-60,000** | Too expensive |
| **Full Python Rewrite** | 80-120 hours | $0 | **$8,000-15,000** | Upfront dev cost |

---

## 🎯 Final Recommendation

### **Recommended Stack:**

```
📱 Mobile (React Native)
   ↓ (5 FPS frames, base64)
🟢 Node.js + GraphQL (Existing)
   ↓ (HTTP request with frames)
🐍 Python FastAPI Service (New)
   ↓ (MediaPipe pose detection)
💾 PostgreSQL (Existing)
```

### **Phase 1: MVP (This Sprint)**

1. ✅ **Keep Node.js GraphQL API** (no rewrite)
2. ✅ **Add Python FastAPI microservice** (1-2 days)
3. ✅ **Install MediaPipe** (free, fast, accurate)
4. ✅ **5 FPS frame capture** (optimal quality/size)
5. ✅ **Base64 upload** (simple, works now)
6. ✅ **Rule-based feedback** (angles + thresholds)

**Implementation Time:** 2-3 days  
**Cost:** $0  
**Quality:** Production-ready  

### **Phase 2: Enhanced Feedback (Next Sprint)**

1. ✅ **Add GPT-4 Vision** for 1-2 key frames per session
2. ✅ **Migrate to S3** for frame storage (scalability)
3. ✅ **Add worker queue** (Bull/BullMQ) for async processing
4. ✅ **HIPAA compliance** (face blurring with MediaPipe)

**Added Cost:** $0.01-0.03 per session  
**Annual (1000 users):** $1,000-3,000  

### **Phase 3: Scale (Production)**

1. ✅ **Move Python to AWS Lambda** or **Cloud Run**
2. ✅ **Add caching** for processed sessions
3. ✅ **Monitoring** (Sentry, DataDog)
4. ✅ **Load testing** and optimization

---

## 📋 Immediate Next Steps

### 1. Set Up Python ML Service (2-3 hours)

```bash
# Create Python service
mkdir apps/ml-service
cd apps/ml-service

# Initialize Python project
python -m venv venv
source venv/bin/activate

# Install dependencies
pip install fastapi uvicorn mediapipe opencv-python numpy

# Create main.py (see code below)
```

**`apps/ml-service/main.py`:**
```python
from fastapi import FastAPI
from pydantic import BaseModel
import mediapipe as mp
import cv2
import numpy as np
import base64

app = FastAPI()

mp_pose = mp.solutions.pose
pose = mp_pose.Pose(
    static_image_mode=True,
    model_complexity=2,
    min_detection_confidence=0.5
)

class Frame(BaseModel):
    base64Data: str
    width: int
    height: int
    timestamp: float

class SessionData(BaseModel):
    sessionId: str
    frames: list[Frame]

@app.post("/analyze")
async def analyze_session(data: SessionData):
    results = []
    
    for frame in data.frames:
        # Decode base64 to image
        img_data = base64.b64decode(frame.base64Data)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        # Convert BGR to RGB
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        
        # Run MediaPipe
        pose_results = pose.process(img_rgb)
        
        if pose_results.pose_landmarks:
            # Extract keypoints
            landmarks = pose_results.pose_landmarks.landmark
            
            # Calculate angles (example: knee)
            knee_angle = calculate_knee_angle(landmarks)
            
            # Generate feedback
            feedback = analyze_form(knee_angle)
            
            results.append({
                'timestamp': frame.timestamp,
                'keypoints': landmarks_to_dict(landmarks),
                'angles': {'knee': knee_angle},
                'feedback': feedback
            })
    
    return {
        'sessionId': data.sessionId,
        'frames': results,
        'overallScore': calculate_overall_score(results)
    }

def calculate_knee_angle(landmarks):
    # Get hip, knee, ankle
    hip = landmarks[mp_pose.PoseLandmark.LEFT_HIP.value]
    knee = landmarks[mp_pose.PoseLandmark.LEFT_KNEE.value]
    ankle = landmarks[mp_pose.PoseLandmark.LEFT_ANKLE.value]
    
    # Calculate angle
    angle = calculate_angle_from_points(
        (hip.x, hip.y),
        (knee.x, knee.y),
        (ankle.x, ankle.y)
    )
    return angle

# More helper functions...
```

### 2. Update Node.js Backend (1 hour)

```typescript
// apps/backend/src/resolvers/session.ts

import fetch from 'node-fetch';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

export const sessionResolvers = {
  Mutation: {
    logSession: async (_, { input }, { user }) => {
      const { frames, ...sessionData } = input;
      
      // 1. Create session record
      const session = await sessionRepository.create({
        ...sessionData,
        userId: user.id,
        processingStatus: 'processing'
      });
      
      // 2. Send to ML service for analysis
      try {
        const mlResponse = await fetch(`${ML_SERVICE_URL}/analyze`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: session.id,
            frames: frames
          })
        });
        
        const mlResults = await mlResponse.json();
        
        // 3. Update session with results
        await sessionRepository.update(session.id, {
          averageFormScore: mlResults.overallScore,
          feedback: mlResults.frames.map(f => f.feedback),
          poseData: mlResults.frames,
          processingStatus: 'completed'
        });
        
        return sessionRepository.findById(session.id);
      } catch (error) {
        // Mark as failed
        await sessionRepository.update(session.id, {
          processingStatus: 'failed'
        });
        throw error;
      }
    }
  }
};
```

### 3. Update Mobile App (1 hour)

Already covered in previous implementation plan - add frames to mutation.

---

## ✅ Decision Matrix

| Criteria | MediaPipe | Cloud API | GPT-4V | Node.js Only |
|----------|-----------|-----------|--------|--------------|
| **Cost** | ⭐⭐⭐⭐⭐ Free | ⭐⭐⭐ $3-7k/yr | ⭐ $20-60k/yr | ⭐⭐⭐⭐⭐ Free |
| **Accuracy** | ⭐⭐⭐⭐ Excellent | ⭐⭐⭐⭐⭐ Best | ⭐⭐⭐⭐ Good | ⭐⭐ Limited |
| **Speed** | ⭐⭐⭐⭐⭐ 30-50ms | ⭐⭐⭐ 200-500ms | ⭐⭐ 1-3s | ⭐⭐⭐⭐ Fast |
| **Setup** | ⭐⭐⭐⭐ Easy | ⭐⭐⭐⭐⭐ Easiest | ⭐⭐⭐⭐⭐ Easiest | ⭐⭐⭐ Moderate |
| **Scalability** | ⭐⭐⭐⭐ Good | ⭐⭐⭐⭐⭐ Best | ⭐⭐⭐ Rate limited | ⭐⭐⭐⭐ Good |
| **Feedback Quality** | ⭐⭐⭐ Technical | ⭐⭐⭐ Technical | ⭐⭐⭐⭐⭐ Natural | ⭐⭐ Basic |

---

## 🎯 Final Answer: What Should We Do?

### **Go with MediaPipe + Python Microservice**

**Why:**
1. ✅ **Free forever** (critical for bootstrapped MVP)
2. ✅ **Production-ready** (used by millions via Google)
3. ✅ **Fast enough** (30-50ms per frame)
4. ✅ **Accurate enough** (33 keypoints, visibility scores)
5. ✅ **Easy to implement** (2-3 days total)
6. ✅ **Scalable** (can add GPT-4V later for premium feedback)
7. ✅ **Keep Node.js** (no rewrite, add Python for ML only)

**Frame Rate:** 5 FPS (sweet spot for quality vs. data size)

**Architecture:**
```
React Native (5 FPS capture)
    ↓
Node.js GraphQL API
    ↓
Python FastAPI + MediaPipe
    ↓
PostgreSQL
```

**Timeline:**
- Day 1: Set up Python service + MediaPipe
- Day 2: Integrate with Node.js backend
- Day 3: Test and refine

**Cost:** $0 for MVP, option to add GPT-4V ($1-3k/year) later for premium feedback

---

**Ready to implement? I can start setting up the Python ML service now!** 🚀

