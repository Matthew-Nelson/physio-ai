# ML Service - Pose Detection & Analysis

Python-based ML service for analyzing exercise form using MediaPipe.

> **⚠️ Important:** This service requires **Python 3.12**. MediaPipe 0.10.14 does not support Python 3.13 yet.

## Setup

### Install Dependencies (Nx way)
```bash
nx run ml-service:install
```

Or manually:
```bash
cd apps/ml-service
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Development

### Start Development Server (Nx way)
```bash
nx run ml-service:start
```

Or manually:
```bash
cd apps/ml-service
source venv/bin/activate
uvicorn src.main:app --reload --port 8000
```

The API will be available at: http://localhost:8000

### API Documentation
Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Production

### Start Production Server
```bash
nx run ml-service:start-prod
```

## API Endpoints

### POST /analyze
Analyzes exercise frames and returns pose data.

**Request:**
```json
{
  "sessionId": "uuid",
  "frames": [
    {
      "base64Data": "...",
      "width": 640,
      "height": 480,
      "timestamp": 1234567890
    }
  ]
}
```

**Response:**
```json
{
  "sessionId": "uuid",
  "frames": [
    {
      "timestamp": 1234567890,
      "keypoints": [...],
      "angles": {
        "knee": 90.5,
        "hip": 85.2,
        "back": 10.1
      },
      "feedback": ["Good form!", "Keep back straight"]
    }
  ],
  "overallScore": 85.5
}
```

## Tech Stack

- **FastAPI**: Web framework
- **MediaPipe**: Pose detection (33 keypoints)
- **OpenCV**: Image processing
- **NumPy**: Numerical computations
- **Uvicorn**: ASGI server

