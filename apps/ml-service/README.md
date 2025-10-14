# Physio AI ML Service

FastAPI-based microservice for pose detection and exercise form analysis using MediaPipe Pose.

## Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Start server
python -m uvicorn src.main:app --host 0.0.0.0 --port 8000

# Or use the helper script
cd apps/ml-service
python src/main.py
```

Server will be available at:
- API: `http://localhost:8000`
- Docs: `http://localhost:8000/docs`
- Health: `http://localhost:8000/health`

## Architecture

```
src/
├── main.py              # FastAPI app & endpoints
├── pose_utils.py        # Pose processing (angles, keypoints)
├── video_utils.py       # Video analysis (adaptive quality, rep detection)
├── rep_detection.py     # Movement analysis (depth, tempo, symmetry)
└── form_evaluation.py   # Form scoring & feedback (mock)
```

### Module Responsibilities

| Module | Purpose | Key Functions |
|--------|---------|---------------|
| `main.py` | API layer | Endpoints, request/response handling |
| `pose_utils.py` | Pose processing | `calculate_angle()`, `calculate_squat_angles()`, `extract_keypoints()` |
| `video_utils.py` | Video analysis | `detect_reps_from_video()`, `calculate_adaptive_quality()` |
| `rep_detection.py` | Movement analysis | `analyze_squat_depth()`, `analyze_tempo()`, `analyze_symmetry()` |
| `form_evaluation.py` | Form scoring | `evaluate_squat_form()`, `generate_squat_feedback()` |

## API Endpoints

### 1. `/analyze-video` ⭐ **RECOMMENDED**
**Best for**: Production use, accurate rep detection, optimized payloads

```python
POST /analyze-video
{
  "video_data": "base64_encoded_h264_video",
  "exercise_type": "squat",
  "duration": 30
}

Response:
{
  "detected_reps": 10,
  "overall_score": 85.3,
  "summary_feedback": ["Excellent depth!", "Good tempo"],
  "keyframe_moments": [
    {
      "timestamp": 1.5,
      "frame_image": "base64_jpeg",
      "keypoints": [{x, y, z, visibility}, ...],
      "moment_type": "REP_BOTTOM",
      "form_score": 87.5,
      "feedback": ["Good knee depth"]
    },
    ...
  ]
}
```

**Features**:
- Temporal rep detection (Gaussian smoothing + peak detection)
- Adaptive keyframe quality (720p @ Q85 → 270p @ Q55)
- Movement quality analysis
- Optimized response size

---

### 2. `/analyze-simple` (Deprecated)
**Best for**: Legacy frame-based uploads

```python
POST /analyze-simple
{
  "frames": ["base64_frame1", "base64_frame2", ...],
  "exercise_type": "squat",
  "rep_count": 10
}

Response:
{
  "session_id": "session_1",
  "overall_score": 82.0,
  "detected_reps": 9,
  "user_reported_reps": 10,
  "frame_analyses": [...],
  "rep_analyses": [...],
  "summary_feedback": [...]
}
```

---

### 3. `/analyze` (Deprecated)
**Best for**: Testing/debugging only

```python
POST /analyze
{
  "sessionId": "session_123",
  "frames": [
    {
      "base64Data": "...",
      "width": 720,
      "height": 1280,
      "timestamp": 0.0
    },
    ...
  ]
}
```

---

### 4. `/health`
System health check

```python
GET /health

Response:
{
  "status": "healthy",
  "mediapipe": {
    "version": "0.10.8",
    "model_loaded": true
  },
  "dependencies": {
    "opencv": "4.8.1",
    "numpy": "1.24.3"
  }
}
```

## Tech Stack

- **FastAPI** - Web framework
- **MediaPipe** - Pose detection (33 keypoints)
- **OpenCV** - Video processing
- **NumPy** - Numerical operations
- **SciPy** - Signal processing (rep detection)

## Key Features

### 1. Adaptive Quality
Automatically adjusts keyframe resolution/quality based on session length:

| Keyframes | Resolution | Quality | Size/Frame |
|-----------|------------|---------|------------|
| ≤20 | 720p | 85% | ~30 KB |
| 21-50 | 540p | 75% | ~20 KB |
| 51-100 | 360p | 65% | ~12 KB |
| >100 | 270p | 55% | ~8 KB |

### 2. Temporal Rep Detection
Uses Gaussian smoothing + peak detection on hip height:
- Smoothing: σ = FPS × 0.5
- Peak distance: FPS × 1.5s (prevents double-counting)
- Detects: Rep start, bottom, end timestamps

### 3. Movement Analysis
**Depth** (50% weight):
- Knee angle at bottom (ideal: 80-100°)
- Hip depth relative to standing

**Tempo** (25% weight):
- Descent/ascent duration
- Ideal: 1-1.5s down, 1-1.5s up

**Symmetry** (25% weight):
- Left vs right knee angle difference
- Flag: >15° asymmetry

## Development

### Adding New Exercises

1. **Add angle calculations** in `pose_utils.py`:
```python
def calculate_deadlift_angles(landmarks) -> dict:
    # Implement exercise-specific angles
    pass
```

2. **Add form evaluation** in `form_evaluation.py`:
```python
def evaluate_deadlift_form(angles: dict, exercise_type: str) -> tuple[float, list[str]]:
    # Implement scoring logic
    pass
```

3. **Update endpoints** in `main.py`:
```python
# Use exercise_type to route to correct evaluation
if request.exercise_type == "deadlift":
    score, feedback = evaluate_deadlift_form(angles, exercise_type)
```

### Testing Locally

```bash
# Test video analysis
curl -X POST http://localhost:8000/analyze-video \
  -H "Content-Type: application/json" \
  -d '{
    "video_data": "<base64_video>",
    "exercise_type": "squat",
    "duration": 30
  }'

# Health check
curl http://localhost:8000/health
```

## Performance

- **Video processing**: ~1-2 FPS (MediaPipe Pose)
- **Rep detection**: <100ms for 30s video
- **Keyframe extraction**: ~50ms per keyframe
- **Total latency**: ~2-5s for 30s video (10 reps, 30 keyframes)

## Upgrading to Production ML

Currently uses mock heuristic scoring in `form_evaluation.py`. To upgrade:

1. Train ML model (LSTM, Transformer) - see `documentation/ml_upgrade_blueprint.md`
2. Replace `evaluate_squat_form()` with model inference
3. Keep same interface: `(angles, exercise_type) → (score, feedback)`
4. No changes needed to API layer or video processing

## Troubleshooting

### Import Errors
```bash
# Ensure you're running from the ml-service directory
cd apps/ml-service
python -m uvicorn src.main:app
```

### MediaPipe Model Loading
```python
# Check model is loaded
curl http://localhost:8000/health
# Should show: "model_loaded": true
```

### Video Analysis Fails
- Check video is H.264 encoded
- Ensure base64 encoding is correct
- Verify person is visible in frame (full body, side view for squats)

## Documentation

- **Refactoring Guide**: `documentation/ML_SERVICE_REFACTORING.md`
- **ML Upgrade Plan**: `documentation/ml_upgrade_blueprint.md`
- **Video Architecture**: `documentation/VideoArchitecturePivot.md`

## License

Proprietary - Physio AI
