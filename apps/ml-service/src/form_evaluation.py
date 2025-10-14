"""
Form Evaluation Module
Handles exercise form scoring and feedback generation

TODO: Replace mock evaluation with actual ML model in production
"""

from typing import List, Tuple


def evaluate_squat_form(angles: dict, exercise_type: str) -> Tuple[float, List[str]]:
    """
    Mock form evaluation - returns hardcoded scores and feedback

    Args:
        angles: Dictionary of joint angles (knee, hip, back)
        exercise_type: Type of exercise (e.g., 'squat')

    Returns:
        Tuple of (score: float, feedback: List[str])

    TODO: Replace with actual ML model in production
    """
    # Mock scoring based on angle ranges
    score = 0
    feedback = []

    # Check knee angles (should be 80-100 degrees at bottom)
    if angles.get('left_knee') is not None:
        if 80 <= angles['left_knee'] <= 100:
            score += 25
        elif 70 <= angles['left_knee'] <= 110:
            score += 15
            feedback.append("Left knee angle slightly off - aim for 90°")
        else:
            score += 5
            feedback.append("Left knee angle needs improvement")

    if angles.get('right_knee') is not None:
        if 80 <= angles['right_knee'] <= 100:
            score += 25
        elif 70 <= angles['right_knee'] <= 110:
            score += 15
            feedback.append("Right knee angle slightly off - aim for 90°")
        else:
            score += 5
            feedback.append("Right knee angle needs improvement")

    # Check hip angles (should be 70-110 degrees)
    if angles.get('left_hip') is not None:
        if 70 <= angles['left_hip'] <= 110:
            score += 25
        else:
            score += 10
            feedback.append("Hip depth could be improved")

    if angles.get('right_hip') is not None:
        if 70 <= angles['right_hip'] <= 110:
            score += 25
        else:
            score += 10
            feedback.append("Hip depth could be improved")

    # Add positive feedback for good form
    if score >= 90:
        feedback = ["Excellent form!"] + feedback
    elif score >= 75:
        feedback = ["Good form with minor issues"] + feedback
    elif score >= 60:
        if not feedback:
            feedback.append("Form needs improvement")
    else:
        if not feedback:
            feedback.append("Significant form issues detected")

    return (score, feedback)


def generate_squat_feedback(keyframe_moments: List[dict]) -> List[str]:
    """
    Generate summary feedback from keyframe moments

    Args:
        keyframe_moments: List of keyframe moment dictionaries with form_score and feedback

    Returns:
        List of summary feedback strings
    """
    if not keyframe_moments:
        return ["No keyframe moments available for feedback."]

    summary_feedback = []

    # Calculate average score
    total_score = sum(m.get('form_score', 0) for m in keyframe_moments)
    average_score = total_score / len(keyframe_moments)

    # Overall performance feedback
    if average_score >= 90:
        summary_feedback.append("Overall excellent performance!")
    elif average_score >= 75:
        summary_feedback.append("Good session, keep up the great work!")
    elif average_score >= 60:
        summary_feedback.append("Focus on improving your form for better results.")
    else:
        summary_feedback.append("Significant form issues detected. Review your technique.")

    # Analyze common issues across keyframes
    all_feedback_items = []
    for moment in keyframe_moments:
        all_feedback_items.extend(moment.get('feedback', []))

    # Count feedback mentions
    knee_issues = sum(1 for f in all_feedback_items if 'knee' in f.lower())
    hip_issues = sum(1 for f in all_feedback_items if 'hip' in f.lower())
    back_issues = sum(1 for f in all_feedback_items if 'back' in f.lower() or 'lean' in f.lower())

    # Add specific recommendations based on common issues
    if knee_issues > len(keyframe_moments) / 2:
        summary_feedback.append("Pay attention to your knee alignment throughout the exercise.")
    if hip_issues > len(keyframe_moments) / 2:
        summary_feedback.append("Ensure you are reaching adequate hip depth on each rep.")
    if back_issues > len(keyframe_moments) / 2:
        summary_feedback.append("Focus on keeping your back neutral and chest up.")

    return summary_feedback


def generate_frame_feedback(angles: dict) -> List[str]:
    """
    Generate detailed feedback based on squat angles for a single frame

    Args:
        angles: Dictionary of joint angles

    Returns:
        List of feedback strings

    NOTE: Used for single-frame analysis only. For session summaries, use generate_squat_feedback()
    """
    feedback = []

    # Knee angle feedback (ideal: 80-100 degrees at bottom)
    knee_angle = angles.get('left_knee') or angles.get('right_knee')
    if knee_angle:
        if knee_angle < 70:
            feedback.append("Squat deeper - knees should bend to ~90°")
        elif knee_angle > 110:
            feedback.append("Good depth, but could go slightly deeper")

    # Hip angle feedback
    hip_angle = angles.get('left_hip') or angles.get('right_hip')
    if hip_angle:
        if hip_angle < 60:
            feedback.append("Excellent hip depth!")
        elif hip_angle > 120:
            feedback.append("Hips not low enough - work on depth")

    # Back angle feedback (should be relatively upright, ~70-90 degrees)
    if angles.get('back'):
        if angles['back'] < 60:
            feedback.append("Leaning too far forward - keep chest up")
        elif angles['back'] > 100:
            feedback.append("Good upright posture!")

    # Symmetry check
    if angles.get('left_knee') and angles.get('right_knee'):
        knee_diff = abs(angles['left_knee'] - angles['right_knee'])
        if knee_diff > 15:
            feedback.append("Uneven squat - check left/right symmetry")

    if not feedback:
        feedback.append("Form looks good!")

    return feedback


# Future ML model integration would go here
# Example:
# def ml_evaluate_form(keypoints: List[dict], exercise_type: str) -> Tuple[float, List[str]]:
#     """
#     Use trained ML model to evaluate form
#
#     This would integrate with:
#     - TensorFlow/PyTorch model
#     - Computer vision pipeline
#     - Temporal analysis for movement quality
#     """
#     pass

