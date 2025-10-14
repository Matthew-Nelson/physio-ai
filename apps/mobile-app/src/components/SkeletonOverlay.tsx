import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

// Keypoint from backend pose detection
export interface Keypoint {
  name: string;
  x: number;
  y: number;
  confidence: number;
}

export interface SkeletonOverlayProps {
  keypoints: Keypoint[];
  imageWidth: number;
  imageHeight: number;
  originalWidth: number;
  originalHeight: number;
  color?: string;
  lineWidth?: number;
  pointRadius?: number;
  minConfidence?: number;
}

// Skeleton connections (which joints to connect)
const SKELETON_CONNECTIONS = [
  // Head
  ['nose', 'left_eye'],
  ['nose', 'right_eye'],
  ['left_eye', 'left_ear'],
  ['right_eye', 'right_ear'],
  
  // Torso
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  
  // Arms
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  
  // Legs
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle'],
];

export const SkeletonOverlay: React.FC<SkeletonOverlayProps> = ({
  keypoints,
  imageWidth,
  imageHeight,
  originalWidth,
  originalHeight,
  color = '#00ff00',
  lineWidth = 2,
  pointRadius = 5,
  minConfidence = 0.5,
}) => {
  // Scale keypoints from original image size to display size
  const scaleX = imageWidth / originalWidth;
  const scaleY = imageHeight / originalHeight;
  
  // Create a map for quick keypoint lookup
  const keypointMap = new Map(
    keypoints.map(kp => [kp.name, kp])
  );
  
  return (
    <Svg
      width={imageWidth}
      height={imageHeight}
      style={StyleSheet.absoluteFill}
    >
      {/* Draw connections (lines) first so they appear behind points */}
      {SKELETON_CONNECTIONS.map(([start, end], index) => {
        const startPoint = keypointMap.get(start);
        const endPoint = keypointMap.get(end);
        
        // Skip if either point is missing or has low confidence
        if (!startPoint || !endPoint) return null;
        if (startPoint.confidence < minConfidence || endPoint.confidence < minConfidence) {
          return null;
        }
        
        return (
          <Line
            key={`line-${index}`}
            x1={startPoint.x * scaleX}
            y1={startPoint.y * scaleY}
            x2={endPoint.x * scaleX}
            y2={endPoint.y * scaleY}
            stroke={color}
            strokeWidth={lineWidth}
            opacity={0.8}
          />
        );
      })}
      
      {/* Draw keypoints (circles) on top of lines */}
      {keypoints.map((kp, index) => {
        // Skip low-confidence keypoints
        if (kp.confidence < minConfidence) return null;
        
        return (
          <Circle
            key={`point-${index}`}
            cx={kp.x * scaleX}
            cy={kp.y * scaleY}
            r={pointRadius}
            fill={color}
            stroke="#ffffff"
            strokeWidth={1.5}
            opacity={0.9}
          />
        );
      })}
    </Svg>
  );
};

