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
import tempfile
import os

# Import utility functions
from .form_evaluation import evaluate_squat_form, generate_squat_feedback, generate_frame_feedback
from .pose_utils import calculate_angle, calculate_squat_angles, extract_keypoints
from .video_utils import calculate_adaptive_quality, detect_reps_from_video
from .rep_detection import (
    detect_squat_reps,
    analyze_squat_depth,
    analyze_tempo,
    analyze_symmetry,
    calculate_rep_score
)

# Initialize FastAPI app
app = FastAPI(
    title="Physio AI ML Service",
    description="Pose detection and exercise form analysis using MediaPipe",
    version="1.0.0"
)

# CORS middleware for Node.js backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4000",  # Node.js backend (local)
        "http://localhost:3000",  # Alternative port
        "http://127.0.0.1:4000",
        "http://127.0.0.1:3000",
        "https://physio-ai-backend.onrender.com",  # ✅ Production backend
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

# ============================================================================
# PYDANTIC MODELS
# ============================================================================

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
    detected_reps: int
    user_reported_reps: int
    frame_analyses: List[SimplifiedFrameAnalysis]
    rep_analyses: List[RepAnalysis]
    summary_feedback: List[str]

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
    frame_width: int      # NEW: Actual frame width in pixels
    frame_height: int     # NEW: Actual frame height in pixels
    keypoints: List[VideoKeypoint]
    moment_type: str
    form_score: float
    feedback: List[str]

class VideoAnalyzeResponse(BaseModel):
    detected_reps: int
    overall_score: float
    summary_feedback: List[str]
    keyframe_moments: List[VideoKeyframeMoment]

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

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


def calculate_frame_score(angles: dict) -> float:
    """Calculate overall form score for a single frame"""
    if not angles:
        return 0.0

    scores = []

    # Knee angle scoring (ideal: 90° at bottom)
    for knee in ['left_knee', 'right_knee']:
        if angles.get(knee):
            angle = angles[knee]
            if 80 <= angle <= 100:
                scores.append(100)
            elif 70 <= angle <= 110:
                scores.append(80)
            elif 60 <= angle <= 120:
                scores.append(60)
            else:
                scores.append(40)

    # Hip angle scoring
    for hip in ['left_hip', 'right_hip']:
        if angles.get(hip):
            angle = angles[hip]
            if 70 <= angle <= 110:
                scores.append(100)
            elif 60 <= angle <= 120:
                scores.append(75)
            else:
                scores.append(50)

    # Back angle scoring (should stay relatively straight)
    if angles.get('back'):
        back_angle = angles['back']
        if back_angle < 20:
            scores.append(100)
        elif back_angle < 30:
            scores.append(80)
        else:
            scores.append(60)

    return sum(scores) / len(scores) if scores else 0.0

# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "Physio AI ML Service",
        "status": "running",
        "version": "1.0.0",
        "endpoints": ["/analyze", "/analyze-simple", "/analyze-video", "/health"]
    }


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


@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_session(data: SessionData):
    """
    Analyze exercise session frames using MediaPipe Pose
    Returns pose keypoints, angles, and feedback for each frame

    DEPRECATED: Use /analyze-video for better accuracy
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
                            x=landmark.x * frame_input.width,
                            y=landmark.y * frame_input.height,
                            z=landmark.z,
                            visibility=landmark.visibility
                        ))

                # Calculate angles
                angles = calculate_squat_angles(landmarks)

                # Generate feedback
                feedback = generate_frame_feedback(angles)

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

        return AnalysisResponse(
            sessionId=data.sessionId,
            frames=frame_analyses,
            overallScore=round(overall_score, 1)
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.post("/analyze-simple")
async def analyze_exercise_simple(data: SimplifiedAnalyzeRequest):
    """
    Simplified analyze endpoint for Node.js backend
    Accepts base64 frames without metadata and returns analyzed results

    DEPRECATED: Use /analyze-video for better accuracy with temporal analysis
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
                feedback = generate_frame_feedback(angles)
                all_feedback.extend(feedback)

                # Calculate score
                score = calculate_frame_score(angles)

                frame_results.append(SimplifiedFrameAnalysis(
                    frame_number=idx,
                    timestamp=idx * 0.2,  # Assuming 5 FPS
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

        # Rep-level analysis
        print(f"🔬 [ML-SERVICE] Starting rep-level movement analysis...")

        frame_dicts = []
        for fr in frame_results:
            frame_dicts.append({
                'frame_number': fr.frame_number,
                'angles': fr.angles,
                'keypoints': fr.keypoints,
                'timestamp': fr.timestamp
            })

        detected_reps = detect_squat_reps(frame_dicts)

        rep_analyses = []
        for i, rep in enumerate(detected_reps):
            print(f"  📊 Analyzing rep {i + 1}...")

            rep_frames = frame_dicts[rep['start_frame']:rep['end_frame']+1]

            depth_analysis = analyze_squat_depth(rep_frames)
            tempo_analysis = analyze_tempo(rep_frames)
            symmetry_analysis = analyze_symmetry(rep_frames)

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
                min_knee_angle=depth_analysis.get('min_knee_angle', 0),
                descent_time=tempo_analysis.get('descent_time', 0),
                ascent_time=tempo_analysis.get('ascent_time', 0)
            ))

        # Calculate overall score
        if rep_analyses:
            overall_score = sum(r.overall_score for r in rep_analyses) / len(rep_analyses)
        else:
            scores = [fr.score for fr in frame_results if fr.score > 0]
            overall_score = sum(scores) / len(scores) if scores else 0

        # Summary feedback
        summary_feedback = []
        if rep_analyses:
            avg_depth = sum(r.depth_score for r in rep_analyses) / len(rep_analyses)
            avg_tempo = sum(r.tempo_score for r in rep_analyses) / len(rep_analyses)
            avg_symmetry = sum(r.symmetry_score for r in rep_analyses) / len(rep_analyses)

            if avg_depth >= 90:
                summary_feedback.append(f"Excellent depth across all {len(rep_analyses)} reps!")
            elif avg_depth >= 75:
                summary_feedback.append(f"Good depth - try going deeper")
            else:
                summary_feedback.append(f"Work on full range of motion")

            if avg_symmetry < 70:
                summary_feedback.append("Asymmetry detected - may indicate imbalance")

            if avg_tempo < 75:
                summary_feedback.append("Work on tempo - controlled descent, explosive ascent")
        else:
            summary_feedback = ["No complete reps detected"]

        print(f"✅ [ML-SERVICE] Analysis complete!")
        print(f"📈 [ML-SERVICE] Overall score: {overall_score:.1f}")
        print(f"🎯 [ML-SERVICE] Detected reps: {len(detected_reps)}")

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


@app.post("/analyze-video", response_model=VideoAnalyzeResponse)
async def analyze_video(request: VideoAnalyzeRequest):
    """
    Analyze exercise video using temporal processing
    Returns keyframe moments with adaptive quality

    This is the RECOMMENDED endpoint for production use
    """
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
        original_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        original_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

        print(f"📹 [ML-SERVICE] Video: {fps} FPS, {total_frames} frames")
        print(f"📐 [ML-SERVICE] Original dimensions: {original_width}x{original_height}")

        # 3. Process all frames to extract pose data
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
                keypoints = extract_keypoints(results.pose_landmarks.landmark)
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

        # 4. Detect reps using temporal analysis
        reps = detect_reps_from_video(hip_heights, timestamps, fps)
        print(f"🎯 [ML-SERVICE] Detected {len(reps)} reps")

        # 5. Calculate adaptive quality settings
        total_keyframes = len(reps) * 3  # 3 moments per rep
        quality_settings = calculate_adaptive_quality(total_keyframes, original_width, original_height)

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
                        # Extract keypoints and convert to pixel coordinates
                        frame_width, frame_height = quality_settings['resolution']
                        keypoints = []
                        for landmark in results.pose_landmarks.landmark:
                            keypoints.append({
                                'x': landmark.x * frame_width,   # Convert normalized to pixels
                                'y': landmark.y * frame_height,  # Convert normalized to pixels
                                'z': landmark.z,
                                'visibility': landmark.visibility
                            })

                        # Calculate angles
                        angles = calculate_squat_angles(results.pose_landmarks.landmark)

                        # Score this frame
                        score, feedback = evaluate_squat_form(angles, request.exercise_type)

                        # Encode frame as JPEG with adaptive quality
                        _, buffer = cv2.imencode(
                            '.jpg',
                            frame_resized,
                            [cv2.IMWRITE_JPEG_QUALITY, quality_settings['quality']]
                        )
                        frame_base64 = base64.b64encode(buffer).decode('utf-8')

                        keyframe_moment = {
                            'timestamp': time,
                            'frame_image': frame_base64,
                            'frame_width': frame_width,     # Add actual dimensions
                            'frame_height': frame_height,   # Add actual dimensions
                            'keypoints': keypoints,
                            'moment_type': moment_type,
                            'form_score': score,
                            'feedback': feedback
                        }
                        keyframe_moments.append(keyframe_moment)

                        # Log keyframe details
                        print(f"  🖼️ [ML-SERVICE] Keyframe added: t={time:.1f}s, type={moment_type}, "
                              f"dims={frame_width}x{frame_height}, kp={len(keypoints)}, score={score:.1f}")

        cap.release()

        # 7. Cleanup temp file
        os.unlink(video_path)

        # 8. Calculate overall score
        if keyframe_moments:
            overall_score = sum(m['form_score'] for m in keyframe_moments) / len(keyframe_moments)
        else:
            overall_score = 0

        # 9. Generate summary feedback
        summary_feedback = generate_squat_feedback(keyframe_moments)

        # Log actual payload size
        actual_size_kb = sum(len(m['frame_image']) * 3/4/1024 for m in keyframe_moments)
        print(f"📦 [ML-SERVICE] Actual payload: {actual_size_kb:.2f} KB ({len(keyframe_moments)} keyframes)")
        print(f"📈 [ML-SERVICE] Overall score: {overall_score:.1f}")

        # Log sample keyframe before returning
        if keyframe_moments:
            sample = keyframe_moments[0]
            print(f"🔍 [ML-SERVICE] Sample keyframe keys: {list(sample.keys())}")
            print(f"🔍 [ML-SERVICE] Sample has frame_width: {'frame_width' in sample}")
            print(f"🔍 [ML-SERVICE] Sample has frame_height: {'frame_height' in sample}")
            print(f"🔍 [ML-SERVICE] Sample frame_width value: {sample.get('frame_width')}")
            print(f"🔍 [ML-SERVICE] Sample frame_height value: {sample.get('frame_height')}")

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
    port = int(os.environ.get("PORT", 8000))  # ✅ Use PORT env var for production
    print("🚀 Starting Physio AI ML Service...")
    print(f"📍 Server will be available at http://0.0.0.0:{port}")
    print(f"📚 API docs at http://0.0.0.0:{port}/docs")
    uvicorn.run(app, host="0.0.0.0", port=port)
