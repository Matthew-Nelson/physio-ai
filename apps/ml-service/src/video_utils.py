"""
Video Processing Utilities
Handles video processing, adaptive quality, and keyframe extraction
"""

import cv2
from typing import List


def calculate_adaptive_quality(total_keyframes: int, original_width: int = 1920, original_height: int = 1080) -> dict:
    """
    Dynamically adjust quality while preserving aspect ratio
    
    Args:
        total_keyframes: Total number of keyframes to extract
        original_width: Original video width
        original_height: Original video height
    
    Returns:
        Dictionary with quality, resolution, and expected size
    """
    # Determine max dimension based on keyframe count
    if total_keyframes <= 20:
        max_dim = 720
        quality = 85
        expected_kb = 30
    elif total_keyframes <= 50:
        max_dim = 540
        quality = 75
        expected_kb = 20
    elif total_keyframes <= 100:
        max_dim = 360
        quality = 65
        expected_kb = 12
    else:
        max_dim = 270
        quality = 55
        expected_kb = 8
    
    # Calculate aspect ratio
    aspect_ratio = original_width / original_height
    
    # Preserve aspect ratio based on orientation
    if original_width > original_height:
        # Landscape: constrain width
        width = max_dim
        height = int(max_dim / aspect_ratio)
        orientation = "landscape"
    else:
        # Portrait: constrain height
        height = max_dim
        width = int(max_dim * aspect_ratio)
        orientation = "portrait"
    
    print(f"📐 [VIDEO-UTILS] Adaptive quality calculation:")
    print(f"   Original: {original_width}x{original_height} ({orientation})")
    print(f"   Target max dimension: {max_dim}px")
    print(f"   Calculated: {width}x{height} (aspect ratio {aspect_ratio:.2f})")
    print(f"   Quality: {quality}%")
    
    return {
        'quality': quality,
        'resolution': (width, height),
        'expected_size_kb': expected_kb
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

