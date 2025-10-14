"""
Video Processing Utilities
Handles video processing, adaptive quality, and keyframe extraction
"""

import cv2
from typing import List


def calculate_adaptive_quality(total_keyframes: int) -> dict:
    """
    Dynamically adjust quality to keep payload reasonable

    Args:
        total_keyframes: Total number of keyframes to extract

    Returns:
        Dictionary with quality, resolution, and expected size
    """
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
    """
    Detect reps using temporal smoothing and peak detection

    Args:
        hip_heights: List of hip y-coordinates over time
        timestamps: List of timestamps for each frame
        fps: Frames per second of the video

    Returns:
        List of detected reps with start/bottom/end times
    """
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

