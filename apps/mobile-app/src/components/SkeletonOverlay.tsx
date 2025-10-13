import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Pose, KeypointIndex } from '../services/poseDetectionService';

interface SkeletonOverlayProps {
  pose: Pose | null;
  imageWidth: number; // Display width
  imageHeight: number; // Display height
  originalImageWidth?: number; // Original image width from TensorFlow
  originalImageHeight?: number; // Original image height from TensorFlow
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
  originalImageWidth,
  originalImageHeight,
  minConfidence = 0.3,
}) => {
  console.log('🦴 SkeletonOverlay rendered with:', {
    hasPose: !!pose,
    imageWidth,
    imageHeight,
    originalImageWidth,
    originalImageHeight,
    keypointCount: pose?.keypoints.length,
  });

  if (!pose) {
    console.log('⚠️  SkeletonOverlay: No pose provided');
    return null;
  }

  const { keypoints } = pose;

  // Get original dimensions (from pose or props)
  const origWidth = originalImageWidth || (pose as any).originalWidth || imageWidth;
  const origHeight = originalImageHeight || (pose as any).originalHeight || imageHeight;

  // Calculate scaling factors
  const scaleX = imageWidth / origWidth;
  const scaleY = imageHeight / origHeight;

  console.log('📊 Scaling factors:', {
    origWidth,
    origHeight,
    displayWidth: imageWidth,
    displayHeight: imageHeight,
    scaleX: scaleX.toFixed(3),
    scaleY: scaleY.toFixed(3),
  });

  // Scale keypoint positions
  const scaledKeypoints = keypoints.map((kp) => ({
    ...kp,
    position: {
      x: kp.position.x * scaleX,
      y: kp.position.y * scaleY,
    },
  }));

  // Filter keypoints by confidence
  const validKeypoints = scaledKeypoints.filter((kp) => kp.score >= minConfidence);

  console.log('🔍 SkeletonOverlay keypoint analysis:', {
    totalKeypoints: keypoints.length,
    validKeypoints: validKeypoints.length,
    minConfidence,
    sampleOriginal: keypoints[0] ? {
      position: keypoints[0].position,
      score: keypoints[0].score,
    } : 'none',
    sampleScaled: validKeypoints[0] ? {
      position: validKeypoints[0].position,
      score: validKeypoints[0].score,
    } : 'none',
  });

  // Get color based on confidence score
  const getKeypointColor = (score: number): string => {
    if (score >= 0.7) return '#00ff00'; // Green - high confidence
    if (score >= 0.5) return '#ffff00'; // Yellow - medium confidence
    return '#ff9900'; // Orange - low confidence
  };

  console.log('✏️  About to render SVG with dimensions:', { imageWidth, imageHeight });

  return (
    <View style={[styles.container, { width: imageWidth, height: imageHeight }]}>
      <Svg width={imageWidth} height={imageHeight} style={styles.svg}>
        {/* Draw skeleton lines */}
        {SKELETON_CONNECTIONS.map(([startIdx, endIdx], index) => {
          const startKeypoint = scaledKeypoints[startIdx];
          const endKeypoint = scaledKeypoints[endIdx];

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

