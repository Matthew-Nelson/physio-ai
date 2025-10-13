import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Pose, KeypointIndex } from '../services/poseDetectionService';

interface SkeletonOverlayProps {
  pose: Pose | null;
  imageWidth: number;
  imageHeight: number;
  minConfidence?: number; // Minimum confidence to display keypoint
}

// Define skeleton connections (which keypoints to connect with lines)
const SKELETON_CONNECTIONS = [
  // Torso
  [KeypointIndex.LEFT_SHOULDER, KeypointIndex.RIGHT_SHOULDER],
  [KeypointIndex.LEFT_SHOULDER, KeypointIndex.LEFT_HIP],
  [KeypointIndex.RIGHT_SHOULDER, KeypointIndex.RIGHT_HIP],
  [KeypointIndex.LEFT_HIP, KeypointIndex.RIGHT_HIP],

  // Left arm
  [KeypointIndex.LEFT_SHOULDER, KeypointIndex.LEFT_ELBOW],
  [KeypointIndex.LEFT_ELBOW, KeypointIndex.LEFT_WRIST],

  // Right arm
  [KeypointIndex.RIGHT_SHOULDER, KeypointIndex.RIGHT_ELBOW],
  [KeypointIndex.RIGHT_ELBOW, KeypointIndex.RIGHT_WRIST],

  // Left leg
  [KeypointIndex.LEFT_HIP, KeypointIndex.LEFT_KNEE],
  [KeypointIndex.LEFT_KNEE, KeypointIndex.LEFT_ANKLE],

  // Right leg
  [KeypointIndex.RIGHT_HIP, KeypointIndex.RIGHT_KNEE],
  [KeypointIndex.RIGHT_KNEE, KeypointIndex.RIGHT_ANKLE],
];

export const SkeletonOverlay: React.FC<SkeletonOverlayProps> = ({
  pose,
  imageWidth,
  imageHeight,
  minConfidence = 0.3,
}) => {
  if (!pose) {
    return null;
  }

  const { keypoints } = pose;

  // Filter keypoints by confidence
  const validKeypoints = keypoints.filter((kp) => kp.score >= minConfidence);

  // Get color based on confidence score
  const getKeypointColor = (score: number): string => {
    if (score >= 0.7) return '#00ff00'; // Green - high confidence
    if (score >= 0.5) return '#ffff00'; // Yellow - medium confidence
    return '#ff9900'; // Orange - low confidence
  };

  return (
    <View style={[styles.container, { width: imageWidth, height: imageHeight }]}>
      <Svg width={imageWidth} height={imageHeight} style={styles.svg}>
        {/* Draw skeleton lines */}
        {SKELETON_CONNECTIONS.map(([startIdx, endIdx], index) => {
          const startKeypoint = keypoints[startIdx];
          const endKeypoint = keypoints[endIdx];

          // Only draw line if both keypoints are valid
          if (
            startKeypoint.score >= minConfidence &&
            endKeypoint.score >= minConfidence
          ) {
            return (
              <Line
                key={`line-${index}`}
                x1={startKeypoint.position.x}
                y1={startKeypoint.position.y}
                x2={endKeypoint.position.x}
                y2={endKeypoint.position.y}
                stroke="#00ffff"
                strokeWidth="3"
                opacity={0.8}
              />
            );
          }
          return null;
        })}

        {/* Draw keypoints as circles */}
        {validKeypoints.map((keypoint, index) => (
          <Circle
            key={`keypoint-${index}`}
            cx={keypoint.position.x}
            cy={keypoint.position.y}
            r="6"
            fill={getKeypointColor(keypoint.score)}
            stroke="#ffffff"
            strokeWidth="2"
            opacity={0.9}
          />
        ))}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  svg: {
    position: 'absolute',
  },
});

