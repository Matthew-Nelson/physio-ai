"""
FastAPI ML Service for Pose Detection and Exercise Analysis
Uses MediaPipe Pose for 33-keypoint detection
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import base64
import cv2
import numpy as np
import mediapipe as mp
import math

# Initialize FastAPI app
app = FastAPI(
    title="Physio AI ML Service",
    description="Pose detection and exercise form analysis using MediaPipe",
    version="1.0.0"
)

# CORS middleware for Node.js backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize MediaPipe Pose
mp_pose = mp.solutions.pose
pose = mp_pose.Pose(
    static_image_mode=True,
    model_complexity=2,  # 0=lite, 1=full, 2=heavy (most accurate)
    enable_segmentation=False,
    min_detection_confidence=0.5
)

# Pydantic models for request/response
class FrameInput(BaseModel):
    base64Data: str
    width: int
    height: int
    timestamp: float

class SessionData(BaseModel):
    sessionId: str
    frames: List[FrameInput]

class Keypoint(BaseModel):
    name: str
    x: float
    y: float
    z: float
    visibility: float

class FrameAnalysis(BaseModel):
    timestamp: float
    keypoints: List[Keypoint]
    angles: dict
    feedback: List[str]
    originalWidth: int
    originalHeight: int

class AnalysisResponse(BaseModel):
    sessionId: str
    frames: List[FrameAnalysis]
    overallScore: float


# Helper functions
def decode_base64_image(base64_string: str) -> np.ndarray:
    """Decode base64 string to OpenCV image"""
    try:
        # Remove data URL prefix if present
        if ',' in base64_string:
            base64_string = base64_string.split(',')[1]

        # Decode base64
        img_data = base64.b64decode(base64_string)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise ValueError("Failed to decode image")

        return img
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to decode image: {str(e)}")


def calculate_angle(point1: tuple, point2: tuple, point3: tuple) -> float:
    """Calculate angle between three points (in degrees)"""
    x1, y1 = point1
    x2, y2 = point2
    x3, y3 = point3

    # Calculate vectors
    vector1 = (x1 - x2, y1 - y2)
    vector2 = (x3 - x2, y3 - y2)

    # Calculate angle using dot product
    dot_product = vector1[0] * vector2[0] + vector1[1] * vector2[1]
    magnitude1 = math.sqrt(vector1[0]**2 + vector1[1]**2)
    magnitude2 = math.sqrt(vector2[0]**2 + vector2[1]**2)

    if magnitude1 == 0 or magnitude2 == 0:
        return 0

    cos_angle = dot_product / (magnitude1 * magnitude2)
    cos_angle = max(-1, min(1, cos_angle))  # Clamp to [-1, 1]

    angle = math.acos(cos_angle)
    return math.degrees(angle)


def calculate_squat_angles(landmarks) -> dict:
    """Calculate relevant angles for squat analysis"""
    angles = {}

    # Get landmark indices (MediaPipe Pose landmarks)
    LEFT_HIP = mp_pose.PoseLandmark.LEFT_HIP.value
    RIGHT_HIP = mp_pose.PoseLandmark.RIGHT_HIP.value
    LEFT_KNEE = mp_pose.PoseLandmark.LEFT_KNEE.value
    RIGHT_KNEE = mp_pose.PoseLandmark.RIGHT_KNEE.value
    LEFT_ANKLE = mp_pose.PoseLandmark.LEFT_ANKLE.value
    RIGHT_ANKLE = mp_pose.PoseLandmark.RIGHT_ANKLE.value
    LEFT_SHOULDER = mp_pose.PoseLandmark.LEFT_SHOULDER.value
    RIGHT_SHOULDER = mp_pose.PoseLandmark.RIGHT_SHOULDER.value

    # Left knee angle (hip-knee-ankle)
    if landmarks[LEFT_HIP].visibility > 0.5 and landmarks[LEFT_KNEE].visibility > 0.5 and landmarks[LEFT_ANKLE].visibility > 0.5:
        angles['left_knee'] = calculate_angle(
            (landmarks[LEFT_HIP].x, landmarks[LEFT_HIP].y),
            (landmarks[LEFT_KNEE].x, landmarks[LEFT_KNEE].y),
            (landmarks[LEFT_ANKLE].x, landmarks[LEFT_ANKLE].y)
        )
    else:
        angles['left_knee'] = None

    # Right knee angle
    if landmarks[RIGHT_HIP].visibility > 0.5 and landmarks[RIGHT_KNEE].visibility > 0.5 and landmarks[RIGHT_ANKLE].visibility > 0.5:
        angles['right_knee'] = calculate_angle(
            (landmarks[RIGHT_HIP].x, landmarks[RIGHT_HIP].y),
            (landmarks[RIGHT_KNEE].x, landmarks[RIGHT_KNEE].y),
            (landmarks[RIGHT_ANKLE].x, landmarks[RIGHT_ANKLE].y)
        )
    else:
        angles['right_knee'] = None

    # Hip angle (shoulder-hip-knee) - average of both sides
    if landmarks[LEFT_SHOULDER].visibility > 0.5 and landmarks[LEFT_HIP].visibility > 0.5 and landmarks[LEFT_KNEE].visibility > 0.5:
        left_hip_angle = calculate_angle(
            (landmarks[LEFT_SHOULDER].x, landmarks[LEFT_SHOULDER].y),
            (landmarks[LEFT_HIP].x, landmarks[LEFT_HIP].y),
            (landmarks[LEFT_KNEE].x, landmarks[LEFT_KNEE].y)
        )
        angles['left_hip'] = left_hip_angle
    else:
        angles['left_hip'] = None

    if landmarks[RIGHT_SHOULDER].visibility > 0.5 and landmarks[RIGHT_HIP].visibility > 0.5 and landmarks[RIGHT_KNEE].visibility > 0.5:
        right_hip_angle = calculate_angle(
            (landmarks[RIGHT_SHOULDER].x, landmarks[RIGHT_SHOULDER].y),
            (landmarks[RIGHT_HIP].x, landmarks[RIGHT_HIP].y),
            (landmarks[RIGHT_KNEE].x, landmarks[RIGHT_KNEE].y)
        )
        angles['right_hip'] = right_hip_angle
    else:
        angles['right_hip'] = None

    # Back angle (simplified - vertical alignment check)
    if landmarks[LEFT_SHOULDER].visibility > 0.5 and landmarks[LEFT_HIP].visibility > 0.5:
        # Calculate back lean (deviation from vertical)
        dx = landmarks[LEFT_SHOULDER].x - landmarks[LEFT_HIP].x
        dy = landmarks[LEFT_SHOULDER].y - landmarks[LEFT_HIP].y
        back_angle = abs(math.degrees(math.atan2(dx, dy)))
        angles['back'] = back_angle
    else:
        angles['back'] = None

    return angles


def generate_squat_feedback(angles: dict) -> List[str]:
    """Generate feedback based on squat angles"""
    feedback = []

    # Knee angle feedback (ideal: 80-100 degrees at bottom)
    knee_angle = angles.get('left_knee') or angles.get('right_knee')
    if knee_angle:
        if knee_angle < 80:
            feedback.append("Going too deep - knee angle is too acute")
        elif knee_angle > 100:
            feedback.append("Not deep enough - try to squat lower")
        else:
            feedback.append("Good squat depth!")

    # Hip angle feedback (ideal: 70-110 degrees)
    hip_angle = angles.get('left_hip') or angles.get('right_hip')
    if hip_angle:
        if hip_angle < 70:
            feedback.append("Hips too low - maintain proper hip hinge")
        elif hip_angle > 110:
            feedback.append("Keep hips lower during squat")
        else:
            feedback.append("Good hip position!")

    # Back angle feedback (ideal: < 15 degrees from vertical)
    back_angle = angles.get('back')
    if back_angle:
        if back_angle > 15:
            feedback.append("Keep your back more upright")
        else:
            feedback.append("Good back alignment!")

    if not feedback:
        feedback.append("Unable to analyze form - ensure full body is visible")

    return feedback


def calculate_frame_score(angles: dict) -> float:
    """Calculate a score (0-100) for a single frame"""
    score = 100.0

    # Deduct points for poor form
    knee_angle = angles.get('left_knee') or angles.get('right_knee')
    if knee_angle:
        if knee_angle < 80:
            score -= abs(80 - knee_angle) * 0.5
        elif knee_angle > 100:
            score -= abs(knee_angle - 100) * 0.5

    hip_angle = angles.get('left_hip') or angles.get('right_hip')
    if hip_angle:
        if hip_angle < 70:
            score -= abs(70 - hip_angle) * 0.5
        elif hip_angle > 110:
            score -= abs(hip_angle - 110) * 0.5

    back_angle = angles.get('back')
    if back_angle and back_angle > 15:
        score -= (back_angle - 15) * 1.0

    return max(0, min(100, score))


# API Endpoints
@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "service": "Physio AI ML Service",
        "status": "running",
        "mediapipe_version": mp.__version__
    }


@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_session(data: SessionData):
    """
    Analyze exercise session frames using MediaPipe Pose

    Returns pose keypoints, angles, and feedback for each frame
    """
    try:
        frame_analyses = []

        for frame_input in data.frames:
            # Decode image
            img = decode_base64_image(frame_input.base64Data)

            # Convert BGR to RGB (MediaPipe expects RGB)
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

            # Run MediaPipe pose detection
            results = pose.process(img_rgb)

            if results.pose_landmarks:
                landmarks = results.pose_landmarks.landmark

                # Extract keypoints
                keypoints = []
                landmark_names = [name for name in dir(mp_pose.PoseLandmark) if not name.startswith('_')]

                for i, landmark in enumerate(landmarks):
                    if i < len(landmark_names):
                        keypoints.append(Keypoint(
                            name=landmark_names[i].lower(),
                            x=landmark.x * frame_input.width,  # Convert normalized to pixel coords
                            y=landmark.y * frame_input.height,
                            z=landmark.z,
                            visibility=landmark.visibility
                        ))

                # Calculate angles
                angles = calculate_squat_angles(landmarks)

                # Generate feedback
                feedback = generate_squat_feedback(angles)

                # Add frame analysis
                frame_analyses.append(FrameAnalysis(
                    timestamp=frame_input.timestamp,
                    keypoints=keypoints,
                    angles=angles,
                    feedback=feedback,
                    originalWidth=frame_input.width,
                    originalHeight=frame_input.height
                ))
            else:
                # No pose detected
                frame_analyses.append(FrameAnalysis(
                    timestamp=frame_input.timestamp,
                    keypoints=[],
                    angles={},
                    feedback=["No pose detected - ensure full body is visible"],
                    originalWidth=frame_input.width,
                    originalHeight=frame_input.height
                ))

        # Calculate overall score
        scores = [calculate_frame_score(fa.angles) for fa in frame_analyses if fa.angles]
        overall_score = sum(scores) / len(scores) if scores else 0

        return AnalysisResponse(
            sessionId=data.sessionId,
            frames=frame_analyses,
            overallScore=round(overall_score, 1)
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "mediapipe": {
            "version": mp.__version__,
            "model_loaded": True
        },
        "dependencies": {
            "opencv": cv2.__version__,
            "numpy": np.__version__
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

