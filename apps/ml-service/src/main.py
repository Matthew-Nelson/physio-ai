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
# Local development: allow localhost on common ports
# Production: Update to specific backend URL
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4000",  # Node.js backend (local)
        "http://localhost:3000",  # Alternative port
        "http://127.0.0.1:4000",
        "http://127.0.0.1:3000",
    ],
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


# ============================================================================
# REP DETECTION & MOVEMENT ANALYSIS
# ============================================================================

def detect_squat_reps(frame_analyses: List) -> List[dict]:
    """
    Detect individual squat reps using knee angle pattern analysis

    A rep is defined as: standing → descent → bottom → ascent → standing
    """
    reps = []
    current_rep = None
    DESCENT_THRESHOLD = 160  # Knee angle below this = descent
    ASCENT_THRESHOLD = 160   # Knee angle above this = standing

    print(f"🔍 [REP-DETECTION] Starting rep detection...")

    for frame in frame_analyses:
        # Get average knee angle (use left or right, or average of both)
        left_knee = frame.get('angles', {}).get('left_knee')
        right_knee = frame.get('angles', {}).get('right_knee')

        if left_knee and right_knee:
            knee_angle = (left_knee + right_knee) / 2
        elif left_knee:
            knee_angle = left_knee
        elif right_knee:
            knee_angle = right_knee
        else:
            continue  # Skip frame if no knee angle

        frame_num = frame.get('frame_number', 0)

        # Detect descent (rep start)
        if knee_angle < DESCENT_THRESHOLD and current_rep is None:
            current_rep = {
                'start_frame': frame_num,
                'min_knee_angle': knee_angle,
                'bottom_frame': frame_num,
                'frames': [frame]
            }
            print(f"  🏃 Rep started at frame {frame_num} (knee: {knee_angle:.1f}°)")

        # Track minimum (bottom of squat)
        elif current_rep and knee_angle < current_rep['min_knee_angle']:
            current_rep['min_knee_angle'] = knee_angle
            current_rep['bottom_frame'] = frame_num
            current_rep['frames'].append(frame)

        # Continue tracking frames in rep
        elif current_rep and knee_angle < ASCENT_THRESHOLD:
            current_rep['frames'].append(frame)

        # Detect ascent completion (rep end)
        elif current_rep and knee_angle >= ASCENT_THRESHOLD:
            current_rep['end_frame'] = frame_num
            current_rep['frames'].append(frame)
            reps.append(current_rep)
            print(f"  ✅ Rep completed at frame {frame_num} (depth: {current_rep['min_knee_angle']:.1f}°)")
            current_rep = None

    print(f"🎯 [REP-DETECTION] Detected {len(reps)} reps")
    return reps


def analyze_squat_depth(rep_frames: List) -> dict:
    """Analyze the depth of a squat rep"""
    min_knee_angle = min(
        f.get('angles', {}).get('left_knee', 180) or 180
        for f in rep_frames
    )
    min_knee_angle = min(min_knee_angle, min(
        f.get('angles', {}).get('right_knee', 180) or 180
        for f in rep_frames
    ))

    if min_knee_angle < 90:
        return {
            'score': 100,
            'min_angle': min_knee_angle,
            'feedback': f'Excellent depth! ({min_knee_angle:.0f}° - below parallel)'
        }
    elif min_knee_angle < 100:
        return {
            'score': 85,
            'min_angle': min_knee_angle,
            'feedback': f'Good depth ({min_knee_angle:.0f}°), try going slightly deeper'
        }
    elif min_knee_angle < 110:
        return {
            'score': 70,
            'min_angle': min_knee_angle,
            'feedback': f'Moderate depth ({min_knee_angle:.0f}°), aim for 90° or less'
        }
    else:
        return {
            'score': 50,
            'min_angle': min_knee_angle,
            'feedback': f'Partial rep ({min_knee_angle:.0f}°) - go deeper for full ROM'
        }


def analyze_tempo(rep_frames: List) -> dict:
    """Analyze the tempo/speed of the rep"""
    duration = len(rep_frames) * 0.2  # seconds (5 FPS)

    # Find bottom frame (minimum knee angle)
    knee_angles = []
    for f in rep_frames:
        left = f.get('angles', {}).get('left_knee', 180)
        right = f.get('angles', {}).get('right_knee', 180)
        knee_angles.append(min(left or 180, right or 180))

    bottom_idx = knee_angles.index(min(knee_angles))

    descent_time = bottom_idx * 0.2
    ascent_time = (len(rep_frames) - bottom_idx) * 0.2

    # Ideal: 1.5-3s descent, 0.5-2s ascent
    if 1.5 <= descent_time <= 3 and 0.5 <= ascent_time <= 2:
        return {
            'score': 100,
            'descent_time': descent_time,
            'ascent_time': ascent_time,
            'feedback': f'Perfect tempo ({descent_time:.1f}s down, {ascent_time:.1f}s up)'
        }
    elif descent_time < 1:
        return {
            'score': 70,
            'descent_time': descent_time,
            'ascent_time': ascent_time,
            'feedback': f'Too fast on descent ({descent_time:.1f}s) - slow down for control'
        }
    elif descent_time > 4:
        return {
            'score': 80,
            'descent_time': descent_time,
            'ascent_time': ascent_time,
            'feedback': f'Very slow descent ({descent_time:.1f}s) - good for strength training'
        }
    else:
        return {
            'score': 85,
            'descent_time': descent_time,
            'ascent_time': ascent_time,
            'feedback': f'Good tempo ({descent_time:.1f}s down, {ascent_time:.1f}s up)'
        }


def analyze_symmetry(rep_frames: List) -> dict:
    """Analyze left vs right symmetry throughout the rep"""
    differences = []

    for frame in rep_frames:
        left_knee = frame.get('angles', {}).get('left_knee')
        right_knee = frame.get('angles', {}).get('right_knee')

        if left_knee and right_knee:
            differences.append(abs(left_knee - right_knee))

    if not differences:
        return {
            'score': 0,
            'avg_diff': 0,
            'feedback': 'Unable to analyze symmetry'
        }

    avg_diff = sum(differences) / len(differences)
    max_diff = max(differences)

    if avg_diff < 5 and max_diff < 10:
        return {
            'score': 100,
            'avg_diff': avg_diff,
            'max_diff': max_diff,
            'feedback': f'Excellent symmetry (avg diff: {avg_diff:.1f}°)'
        }
    elif avg_diff < 10 and max_diff < 15:
        return {
            'score': 85,
            'avg_diff': avg_diff,
            'max_diff': max_diff,
            'feedback': f'Good symmetry (avg diff: {avg_diff:.1f}°)'
        }
    elif avg_diff < 15:
        return {
            'score': 70,
            'avg_diff': avg_diff,
            'max_diff': max_diff,
            'feedback': f'Minor asymmetry detected ({avg_diff:.1f}° difference)'
        }
    else:
        return {
            'score': 50,
            'avg_diff': avg_diff,
            'max_diff': max_diff,
            'feedback': f'Significant asymmetry ({avg_diff:.1f}° difference) - check form'
        }


def calculate_rep_score(depth_analysis: dict, tempo_analysis: dict, symmetry_analysis: dict) -> float:
    """Calculate overall rep score from individual metrics"""
    # Weighted average: depth (40%), tempo (30%), symmetry (30%)
    score = (
        depth_analysis['score'] * 0.4 +
        tempo_analysis['score'] * 0.3 +
        symmetry_analysis['score'] * 0.3
    )
    return round(score, 1)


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
    print(f"🎬 [ML-SERVICE] Received analysis request")
    print(f"📋 [ML-SERVICE] Session ID: {data.sessionId}")
    print(f"🖼️ [ML-SERVICE] Frames to analyze: {len(data.frames)}")

    try:
        frame_analyses = []

        for idx, frame_input in enumerate(data.frames):
            print(f"🔍 [ML-SERVICE] Processing frame {idx + 1}/{len(data.frames)}")

            # Log frame info
            frame_size_kb = len(frame_input.base64Data) * 3 / 4 / 1024
            print(f"📦 [ML-SERVICE] Frame {idx} - Size: {frame_size_kb:.2f} KB, Dimensions: {frame_input.width}x{frame_input.height}")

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

        print(f"✅ [ML-SERVICE] Analysis complete!")
        print(f"📈 [ML-SERVICE] Overall score: {overall_score:.1f}")
        print(f"🎯 [ML-SERVICE] Frames analyzed: {len(frame_analyses)}")
        print(f"💬 [ML-SERVICE] Total feedback items: {sum(len(fa.feedback) for fa in frame_analyses)}")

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


# Simplified endpoint for Node.js backend (no frame metadata needed)
class SimplifiedAnalyzeRequest(BaseModel):
    frames: List[str]  # Just base64 strings
    exercise_type: str
    rep_count: int

class SimplifiedFrameAnalysis(BaseModel):
    frame_number: int
    timestamp: float
    keypoints: List[dict]
    angles: dict
    score: float
    feedback: List[str]

class RepAnalysis(BaseModel):
    rep_number: int
    start_frame: int
    end_frame: int
    depth_score: float
    tempo_score: float
    symmetry_score: float
    overall_score: float
    depth_feedback: str
    tempo_feedback: str
    symmetry_feedback: str
    min_knee_angle: float
    descent_time: float
    ascent_time: float

class SimplifiedAnalyzeResponse(BaseModel):
    session_id: str
    overall_score: float
    detected_reps: int  # Actually detected from movement
    user_reported_reps: int  # What user said they did
    frame_analyses: List[SimplifiedFrameAnalysis]
    rep_analyses: List[RepAnalysis]  # NEW: Per-rep analysis
    summary_feedback: List[str]


@app.post("/analyze-simple")
async def analyze_exercise_simple(data: SimplifiedAnalyzeRequest):
    """
    Simplified analyze endpoint for Node.js backend
    Accepts base64 frames without metadata and returns analyzed results
    """
    print(f"🎬 [ML-SERVICE] Simplified analysis request received")
    print(f"🏋️ [ML-SERVICE] Exercise type: {data.exercise_type}")
    print(f"🖼️ [ML-SERVICE] Frames: {len(data.frames)}")
    print(f"🔢 [ML-SERVICE] Rep count: {data.rep_count}")

    try:
        frame_results = []
        all_feedback = []

        for idx, base64_frame in enumerate(data.frames):
            print(f"🔍 [ML-SERVICE] Processing frame {idx + 1}/{len(data.frames)}")

            # Decode image
            img = decode_base64_image(base64_frame)
            height, width = img.shape[:2]

            # Log frame info
            frame_size_kb = len(base64_frame) * 3 / 4 / 1024
            print(f"📦 [ML-SERVICE] Frame {idx} - Size: {frame_size_kb:.2f} KB, Dimensions: {width}x{height}")

            # Convert BGR to RGB
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

            # Run pose detection
            results = pose.process(img_rgb)

            if results.pose_landmarks:
                landmarks = results.pose_landmarks.landmark

                # Extract keypoints as simple dicts
                keypoints = []
                for i, landmark in enumerate(landmarks):
                    keypoints.append({
                        "x": landmark.x * width,
                        "y": landmark.y * height,
                        "z": landmark.z,
                        "visibility": landmark.visibility
                    })

                # Calculate angles
                angles = calculate_squat_angles(landmarks)

                # Generate feedback
                feedback = generate_squat_feedback(angles)
                all_feedback.extend(feedback)

                # Calculate score
                score = calculate_frame_score(angles)

                frame_results.append(SimplifiedFrameAnalysis(
                    frame_number=idx,
                    timestamp=idx * 0.2,  # Assuming 5 FPS (0.2s between frames)
                    keypoints=keypoints,
                    angles=angles,
                    score=score,
                    feedback=feedback
                ))
            else:
                print(f"⚠️ [ML-SERVICE] No pose detected in frame {idx}")
                frame_results.append(SimplifiedFrameAnalysis(
                    frame_number=idx,
                    timestamp=idx * 0.2,
                    keypoints=[],
                    angles={},
                    score=0,
                    feedback=["No pose detected - ensure full body is visible"]
                ))

        # ============================================================================
        # REP-LEVEL ANALYSIS (The Critical Part!)
        # ============================================================================

        print(f"🔬 [ML-SERVICE] Starting rep-level movement analysis...")

        # Convert frame_results to dict format for rep detection
        frame_dicts = []
        for fr in frame_results:
            frame_dicts.append({
                'frame_number': fr.frame_number,
                'angles': fr.angles,
                'keypoints': fr.keypoints,
                'timestamp': fr.timestamp
            })

        # Detect reps from movement pattern
        detected_reps = detect_squat_reps(frame_dicts)

        # Analyze each rep
        rep_analyses = []
        for i, rep in enumerate(detected_reps):
            print(f"  📊 Analyzing rep {i + 1}...")

            # Get frames for this rep
            rep_frames = rep['frames']

            # Perform movement analysis
            depth_analysis = analyze_squat_depth(rep_frames)
            tempo_analysis = analyze_tempo(rep_frames)
            symmetry_analysis = analyze_symmetry(rep_frames)

            # Calculate overall rep score
            rep_score = calculate_rep_score(depth_analysis, tempo_analysis, symmetry_analysis)

            rep_analyses.append(RepAnalysis(
                rep_number=i + 1,
                start_frame=rep['start_frame'],
                end_frame=rep['end_frame'],
                depth_score=depth_analysis['score'],
                tempo_score=tempo_analysis['score'],
                symmetry_score=symmetry_analysis['score'],
                overall_score=rep_score,
                depth_feedback=depth_analysis['feedback'],
                tempo_feedback=tempo_analysis['feedback'],
                symmetry_feedback=symmetry_analysis['feedback'],
                min_knee_angle=depth_analysis['min_angle'],
                descent_time=tempo_analysis['descent_time'],
                ascent_time=tempo_analysis['ascent_time']
            ))

            print(f"    ✅ Rep {i + 1} score: {rep_score:.1f} (depth: {depth_analysis['score']}, tempo: {tempo_analysis['score']}, symmetry: {symmetry_analysis['score']})")

        # Calculate overall session score from reps (not frames!)
        if rep_analyses:
            overall_score = sum(r.overall_score for r in rep_analyses) / len(rep_analyses)
        else:
            # Fallback to frame-based scoring if no reps detected
            scores = [fr.score for fr in frame_results if fr.score > 0]
            overall_score = sum(scores) / len(scores) if scores else 0

        # Generate summary feedback from rep analyses
        summary_feedback = []
        if rep_analyses:
            # Average metrics across all reps
            avg_depth = sum(r.depth_score for r in rep_analyses) / len(rep_analyses)
            avg_tempo = sum(r.tempo_score for r in rep_analyses) / len(rep_analyses)
            avg_symmetry = sum(r.symmetry_score for r in rep_analyses) / len(rep_analyses)

            # Add top-level feedback
            if avg_depth >= 90:
                summary_feedback.append(f"Excellent depth across all {len(rep_analyses)} reps!")
            elif avg_depth >= 75:
                summary_feedback.append(f"Good depth - try going deeper for better gains")
            else:
                summary_feedback.append(f"Partial reps detected - focus on full range of motion")

            if avg_symmetry >= 90:
                summary_feedback.append("Great symmetry - balanced movement")
            elif avg_symmetry < 70:
                summary_feedback.append("Asymmetry detected - may indicate imbalance or injury risk")

            if avg_tempo >= 90:
                summary_feedback.append("Perfect tempo - controlled and explosive")
            elif avg_tempo < 75:
                summary_feedback.append("Work on tempo - slow down descent, explode up")
        else:
            summary_feedback = ["No complete reps detected - ensure you complete full range of motion"]

        print(f"✅ [ML-SERVICE] Rep-level analysis complete!")
        print(f"📈 [ML-SERVICE] Overall session score: {overall_score:.1f}")
        print(f"🎯 [ML-SERVICE] Detected reps: {len(detected_reps)} (user reported: {data.rep_count})")
        print(f"💬 [ML-SERVICE] Summary feedback: {summary_feedback}")

        return SimplifiedAnalyzeResponse(
            session_id=f"session_{idx}",
            overall_score=round(overall_score, 1),
            detected_reps=len(detected_reps),
            user_reported_reps=data.rep_count,
            frame_analyses=frame_results,
            rep_analyses=rep_analyses,
            summary_feedback=summary_feedback
        )

    except Exception as e:
        print(f"❌ [ML-SERVICE] Analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


# Video Analysis Models
class VideoAnalyzeRequest(BaseModel):
    video_data: str
    exercise_type: str
    duration: int

class VideoKeypoint(BaseModel):
    x: float
    y: float
    z: float
    visibility: float

class VideoKeyframeMoment(BaseModel):
    timestamp: float
    frame_image: str
    keypoints: List[VideoKeypoint]
    moment_type: str
    form_score: float
    feedback: List[str]

class VideoAnalyzeResponse(BaseModel):
    detected_reps: int
    overall_score: float
    summary_feedback: List[str]
    keyframe_moments: List[VideoKeyframeMoment]


def calculate_adaptive_quality(total_keyframes: int) -> dict:
    """Dynamically adjust quality to keep payload reasonable"""
    if total_keyframes <= 20:
        return {
            'quality': 85,
            'resolution': (1280, 720),  # 720p
            'expected_size_kb': 30
        }
    elif total_keyframes <= 50:
        return {
            'quality': 75,
            'resolution': (960, 540),   # 540p
            'expected_size_kb': 20
        }
    elif total_keyframes <= 100:
        return {
            'quality': 65,
            'resolution': (640, 360),   # 360p
            'expected_size_kb': 12
        }
    else:
        return {
            'quality': 55,
            'resolution': (480, 270),   # 270p
            'expected_size_kb': 8
        }


def detect_reps_from_video(hip_heights: List[float], timestamps: List[float], fps: float) -> List[dict]:
    """Detect reps using temporal smoothing and peak detection"""
    from scipy.ndimage import gaussian_filter1d
    from scipy.signal import find_peaks

    # Smooth the hip height signal
    smoothed = gaussian_filter1d(hip_heights, sigma=fps*0.5)

    # Find peaks (standing) and valleys (bottom of squat)
    peaks, _ = find_peaks(smoothed, distance=fps*1.5)  # At least 1.5s apart
    valleys, _ = find_peaks(-smoothed, distance=fps*1.5)

    reps = []
    for valley_idx in valleys:
        # Find surrounding peaks
        prev_peaks = peaks[peaks < valley_idx]
        next_peaks = peaks[peaks > valley_idx]

        if len(prev_peaks) > 0 and len(next_peaks) > 0:
            start_idx = prev_peaks[-1]
            end_idx = next_peaks[0]

            reps.append({
                'start_frame': int(start_idx),
                'start_time': timestamps[start_idx],
                'bottom_frame': int(valley_idx),
                'bottom_time': timestamps[valley_idx],
                'end_frame': int(end_idx),
                'end_time': timestamps[end_idx],
                'depth': hip_heights[start_idx] - hip_heights[valley_idx]
            })

    return reps


@app.post("/analyze-video", response_model=VideoAnalyzeResponse)
async def analyze_video(request: VideoAnalyzeRequest):
    """
    Analyze exercise video using temporal processing
    Returns keyframe moments with adaptive quality
    """
    import tempfile
    import os
    from scipy.ndimage import gaussian_filter1d

    print(f"🎥 [ML-SERVICE] Video analysis request received")
    print(f"📊 [ML-SERVICE] Exercise type: {request.exercise_type}")
    print(f"⏱️ [ML-SERVICE] Duration: {request.duration}s")

    try:
        # 1. Save video to temp file
        video_data = base64.b64decode(request.video_data)
        with tempfile.NamedTemporaryFile(delete=False, suffix='.mp4') as tmp_video:
            tmp_video.write(video_data)
            video_path = tmp_video.name

        print(f"💾 [ML-SERVICE] Video saved: {len(video_data)/1024:.2f} KB")

        # 2. Open video with OpenCV
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

        print(f"📹 [ML-SERVICE] Video: {fps} FPS, {total_frames} frames")

        # 3. Process all frames
        all_keypoints = []
        timestamps = []
        hip_heights = []
        frame_idx = 0

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            # Convert to RGB for MediaPipe
            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            results = pose.process(frame_rgb)

            if results.pose_landmarks:
                # Extract keypoints
                keypoints = []
                for landmark in results.pose_landmarks.landmark:
                    keypoints.append({
                        'x': landmark.x,
                        'y': landmark.y,
                        'z': landmark.z,
                        'visibility': landmark.visibility
                    })

                all_keypoints.append(keypoints)
                timestamps.append(frame_idx / fps)

                # Track hip height for rep detection
                left_hip = results.pose_landmarks.landmark[mp_pose.PoseLandmark.LEFT_HIP]
                right_hip = results.pose_landmarks.landmark[mp_pose.PoseLandmark.RIGHT_HIP]
                hip_y = (left_hip.y + right_hip.y) / 2
                hip_heights.append(hip_y)

            frame_idx += 1

        cap.release()
        print(f"✅ [ML-SERVICE] Processed {len(all_keypoints)} frames with pose data")

        # 4. Detect reps
        reps = detect_reps_from_video(hip_heights, timestamps, fps)
        print(f"🎯 [ML-SERVICE] Detected {len(reps)} reps")

        # 5. Calculate adaptive quality settings
        total_keyframes = len(reps) * 3  # 3 moments per rep
        quality_settings = calculate_adaptive_quality(total_keyframes)

        print(f"📊 [ML-SERVICE] Adaptive quality: {quality_settings['resolution']} @ Q{quality_settings['quality']}")
        print(f"📦 [ML-SERVICE] Expected payload: ~{total_keyframes * quality_settings['expected_size_kb']} KB")

        # 6. Extract keyframes at critical moments
        keyframe_moments = []
        cap = cv2.VideoCapture(video_path)

        for rep_idx, rep in enumerate(reps):
            critical_times = [
                (rep['start_time'], 'REP_START'),
                (rep['bottom_time'], 'REP_BOTTOM'),
                (rep['end_time'], 'REP_TOP')
            ]

            for time, moment_type in critical_times:
                # Seek to timestamp
                cap.set(cv2.CAP_PROP_POS_MSEC, time * 1000)
                ret, frame = cap.read()

                if ret:
                    # Resize frame to adaptive resolution
                    frame_resized = cv2.resize(frame, quality_settings['resolution'])

                    # Run MediaPipe on this frame
                    frame_rgb = cv2.cvtColor(frame_resized, cv2.COLOR_BGR2RGB)
                    results = pose.process(frame_rgb)

                    if results.pose_landmarks:
                        # Extract keypoints
                        keypoints = []
                        for landmark in results.pose_landmarks.landmark:
                            keypoints.append({
                                'x': landmark.x,
                                'y': landmark.y,
                                'z': landmark.z,
                                'visibility': landmark.visibility
                            })

                        # Calculate angles
                        angles = calculate_squat_angles(results.pose_landmarks)

                        # Score this frame
                        score, feedback = evaluate_squat_form(angles, request.exercise_type)

                        # Encode frame as JPEG with adaptive quality
                        _, buffer = cv2.imencode(
                            '.jpg',
                            frame_resized,
                            [cv2.IMWRITE_JPEG_QUALITY, quality_settings['quality']]
                        )
                        frame_base64 = base64.b64encode(buffer).decode('utf-8')

                        keyframe_moments.append({
                            'timestamp': time,
                            'frame_image': frame_base64,
                            'keypoints': keypoints,
                            'moment_type': moment_type,
                            'form_score': score,
                            'feedback': feedback
                        })

        cap.release()

        # 7. Cleanup temp file
        os.unlink(video_path)

        # 8. Calculate overall score
        if keyframe_moments:
            overall_score = sum(m['form_score'] for m in keyframe_moments) / len(keyframe_moments)
        else:
            overall_score = 0

        # 9. Generate summary feedback
        summary_feedback = []
        if len(reps) == 0:
            summary_feedback.append("No reps detected - ensure full body is visible")
        elif len(reps) < request.duration / 5:  # Expect ~1 rep per 5 seconds
            summary_feedback.append(f"Only {len(reps)} reps detected - may have missed some")

        if overall_score >= 90:
            summary_feedback.append("Excellent form!")
        elif overall_score >= 75:
            summary_feedback.append("Good form with minor issues")
        elif overall_score >= 60:
            summary_feedback.append("Form needs improvement")
        else:
            summary_feedback.append("Significant form issues detected")

        # Log actual payload size
        actual_size_kb = sum(len(m['frame_image']) * 3/4/1024 for m in keyframe_moments)
        print(f"📦 [ML-SERVICE] Actual payload: {actual_size_kb:.2f} KB ({len(keyframe_moments)} keyframes)")
        print(f"📈 [ML-SERVICE] Overall score: {overall_score:.1f}")

        return VideoAnalyzeResponse(
            detected_reps=len(reps),
            overall_score=overall_score,
            summary_feedback=summary_feedback,
            keyframe_moments=[VideoKeyframeMoment(**m) for m in keyframe_moments]
        )

    except Exception as e:
        print(f"❌ [ML-SERVICE] Video analysis failed: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Video analysis failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

