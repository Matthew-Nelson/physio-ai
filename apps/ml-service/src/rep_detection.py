"""
Rep Detection and Movement Analysis
Handles rep detection, depth analysis, tempo analysis, and symmetry checks
"""

from typing import List
import numpy as np


def detect_squat_reps(frame_analyses: List) -> List[dict]:
    """
    Detect individual squat reps from frame analyses

    Args:
        frame_analyses: List of frame analysis results

    Returns:
        List of detected reps with frame ranges

    NOTE: This is the old frame-based detection (less accurate than video-based)
    Consider deprecating in favor of detect_reps_from_video
    """
    if not frame_analyses:
        return []

    reps = []
    in_rep = False
    rep_start_frame = 0

    # Track knee angles to detect squat phases
    for i, analysis in enumerate(frame_analyses):
        angles = analysis.get('angles', {})
        knee_angle = angles.get('left_knee') or angles.get('right_knee')

        if knee_angle:
            # Start of rep: knee angle starts decreasing (going down)
            if not in_rep and knee_angle < 140:
                in_rep = True
                rep_start_frame = i

            # End of rep: knee angle returns to standing (going up)
            elif in_rep and knee_angle > 150:
                reps.append({
                    'rep_number': len(reps) + 1,
                    'start_frame': rep_start_frame,
                    'end_frame': i,
                    'frame_count': i - rep_start_frame
                })
                in_rep = False

    return reps


def analyze_squat_depth(rep_frames: List) -> dict:
    """
    Analyze squat depth for a single rep

    Args:
        rep_frames: List of frame analyses for this rep

    Returns:
        Dictionary with depth score and feedback
    """
    if not rep_frames:
        return {'score': 0, 'feedback': 'No data available'}

    # Find minimum knee angle (deepest point)
    min_knee_angle = float('inf')
    for frame in rep_frames:
        angles = frame.get('angles', {})
        knee_angle = angles.get('left_knee') or angles.get('right_knee')
        if knee_angle and knee_angle < min_knee_angle:
            min_knee_angle = knee_angle

    # Score based on depth
    if min_knee_angle < 90:
        return {
            'score': 100,
            'feedback': 'Excellent depth - below parallel',
            'min_knee_angle': min_knee_angle
        }
    elif min_knee_angle < 100:
        return {
            'score': 85,
            'feedback': 'Good depth - at parallel',
            'min_knee_angle': min_knee_angle
        }
    elif min_knee_angle < 110:
        return {
            'score': 70,
            'feedback': 'Moderate depth - slightly above parallel',
            'min_knee_angle': min_knee_angle
        }
    else:
        return {
            'score': 50,
            'feedback': 'Shallow squat - work on depth',
            'min_knee_angle': min_knee_angle
        }


def analyze_tempo(rep_frames: List) -> dict:
    """
    Analyze movement tempo (speed of descent and ascent)

    Args:
        rep_frames: List of frame analyses for this rep

    Returns:
        Dictionary with tempo score and feedback
    """
    if len(rep_frames) < 3:
        return {'score': 50, 'feedback': 'Insufficient data for tempo analysis'}

    # Calculate descent and ascent times (based on frame count)
    # Assuming 5 FPS, each frame = 0.2 seconds
    total_time = len(rep_frames) * 0.2

    # Ideal tempo: 2-3 seconds total (1-1.5s down, 1-1.5s up)
    if 2.0 <= total_time <= 3.0:
        return {
            'score': 100,
            'feedback': 'Perfect tempo - controlled movement',
            'descent_time': total_time / 2,
            'ascent_time': total_time / 2
        }
    elif 1.5 <= total_time <= 4.0:
        return {
            'score': 80,
            'feedback': 'Good tempo',
            'descent_time': total_time / 2,
            'ascent_time': total_time / 2
        }
    elif total_time < 1.5:
        return {
            'score': 60,
            'feedback': 'Too fast - slow down for better control',
            'descent_time': total_time / 2,
            'ascent_time': total_time / 2
        }
    else:
        return {
            'score': 70,
            'feedback': 'Slow tempo - maintain consistent speed',
            'descent_time': total_time / 2,
            'ascent_time': total_time / 2
        }


def analyze_symmetry(rep_frames: List) -> dict:
    """
    Analyze left/right symmetry during the rep

    Args:
        rep_frames: List of frame analyses for this rep

    Returns:
        Dictionary with symmetry score and feedback
    """
    if not rep_frames:
        return {'score': 50, 'feedback': 'No data for symmetry analysis'}

    # Calculate average difference between left and right knee angles
    asymmetries = []
    for frame in rep_frames:
        angles = frame.get('angles', {})
        left_knee = angles.get('left_knee')
        right_knee = angles.get('right_knee')

        if left_knee and right_knee:
            asymmetries.append(abs(left_knee - right_knee))

    if not asymmetries:
        return {'score': 50, 'feedback': 'Insufficient data'}

    avg_asymmetry = np.mean(asymmetries)

    if avg_asymmetry < 5:
        return {
            'score': 100,
            'feedback': 'Excellent symmetry',
            'avg_asymmetry': avg_asymmetry
        }
    elif avg_asymmetry < 10:
        return {
            'score': 85,
            'feedback': 'Good symmetry',
            'avg_asymmetry': avg_asymmetry
        }
    elif avg_asymmetry < 15:
        return {
            'score': 70,
            'feedback': 'Slight asymmetry detected',
            'avg_asymmetry': avg_asymmetry
        }
    else:
        return {
            'score': 50,
            'feedback': 'Significant asymmetry - check form',
            'avg_asymmetry': avg_asymmetry
        }


def calculate_rep_score(depth_analysis: dict, tempo_analysis: dict, symmetry_analysis: dict) -> float:
    """
    Calculate overall rep score from individual analyses

    Args:
        depth_analysis: Depth analysis results
        tempo_analysis: Tempo analysis results
        symmetry_analysis: Symmetry analysis results

    Returns:
        Overall rep score (0-100)
    """
    depth_score = depth_analysis.get('score', 0)
    tempo_score = tempo_analysis.get('score', 0)
    symmetry_score = symmetry_analysis.get('score', 0)

    # Weighted average: depth is most important for squats
    overall_score = (
        depth_score * 0.5 +      # 50% weight on depth
        tempo_score * 0.25 +     # 25% weight on tempo
        symmetry_score * 0.25    # 25% weight on symmetry
    )

    return round(overall_score, 1)

