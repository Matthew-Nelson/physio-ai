"""
Pose Utilities
Handles pose landmark processing, angle calculations, and coordinate transformations
"""

import math
import numpy as np
import mediapipe as mp

# Initialize MediaPipe Pose landmarks
mp_pose = mp.solutions.pose


def calculate_angle(point1: tuple, point2: tuple, point3: tuple) -> float:
    """
    Calculate angle between three points

    Args:
        point1: First point (x, y)
        point2: Vertex point (x, y)
        point3: Third point (x, y)

    Returns:
        Angle in degrees
    """
    # Calculate vectors
    vector1 = np.array([point1[0] - point2[0], point1[1] - point2[1]])
    vector2 = np.array([point3[0] - point2[0], point3[1] - point2[1]])

    # Calculate angle using dot product
    cosine_angle = np.dot(vector1, vector2) / (np.linalg.norm(vector1) * np.linalg.norm(vector2))
    angle = np.arccos(np.clip(cosine_angle, -1.0, 1.0))

    return math.degrees(angle)


def calculate_squat_angles(landmarks) -> dict:
    """
    Calculate relevant angles for squat analysis

    Args:
        landmarks: MediaPipe pose landmarks

    Returns:
        Dictionary of angles (knee, hip, back)
    """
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

    # Right knee angle (hip-knee-ankle)
    if landmarks[RIGHT_HIP].visibility > 0.5 and landmarks[RIGHT_KNEE].visibility > 0.5 and landmarks[RIGHT_ANKLE].visibility > 0.5:
        angles['right_knee'] = calculate_angle(
            (landmarks[RIGHT_HIP].x, landmarks[RIGHT_HIP].y),
            (landmarks[RIGHT_KNEE].x, landmarks[RIGHT_KNEE].y),
            (landmarks[RIGHT_ANKLE].x, landmarks[RIGHT_ANKLE].y)
        )
    else:
        angles['right_knee'] = None

    # Left hip angle (shoulder-hip-knee)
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

    # Back angle (approximate using shoulder-hip line)
    if (landmarks[LEFT_SHOULDER].visibility > 0.5 and landmarks[LEFT_HIP].visibility > 0.5 and
        landmarks[RIGHT_SHOULDER].visibility > 0.5 and landmarks[RIGHT_HIP].visibility > 0.5):

        # Average shoulder and hip positions
        shoulder_x = (landmarks[LEFT_SHOULDER].x + landmarks[RIGHT_SHOULDER].x) / 2
        shoulder_y = (landmarks[LEFT_SHOULDER].y + landmarks[RIGHT_SHOULDER].y) / 2
        hip_x = (landmarks[LEFT_HIP].x + landmarks[RIGHT_HIP].x) / 2
        hip_y = (landmarks[LEFT_HIP].y + landmarks[RIGHT_HIP].y) / 2

        # Calculate angle relative to vertical
        dx = shoulder_x - hip_x
        dy = shoulder_y - hip_y
        back_angle = abs(math.degrees(math.atan2(dx, dy)))
        angles['back'] = back_angle
    else:
        angles['back'] = None

    return angles


def extract_keypoints(landmarks) -> list:
    """
    Extract keypoints from MediaPipe landmarks

    Args:
        landmarks: MediaPipe pose landmarks

    Returns:
        List of keypoint dictionaries
    """
    keypoints = []
    for landmark in landmarks:
        keypoints.append({
            'x': landmark.x,
            'y': landmark.y,
            'z': landmark.z,
            'visibility': landmark.visibility
        })
    return keypoints

