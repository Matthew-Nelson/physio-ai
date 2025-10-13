import React, { useState, useEffect } from 'react';
import { View, Image, StyleSheet, Text, Dimensions } from 'react-native';
import { Camera } from 'expo-camera';
import { CameraService, CameraFrame } from '../services/CameraService';
import { poseDetectionService, Pose } from '../services/poseDetectionService';
import { SkeletonOverlay } from './SkeletonOverlay';

interface CameraViewProps {
  cameraService: CameraService;
  onPoseDetected?: (pose: Pose | null) => void;
  showSkeleton?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAMERA_ASPECT_RATIO = 4 / 3; // Standard camera ratio
const CAMERA_HEIGHT = SCREEN_WIDTH / CAMERA_ASPECT_RATIO;

export const CameraView: React.FC<CameraViewProps> = ({
  cameraService,
  onPoseDetected,
  showSkeleton = true,
}) => {
  const [currentFrame, setCurrentFrame] = useState<CameraFrame | null>(null);
  const [currentPose, setCurrentPose] = useState<Pose | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [containerDimensions, setContainerDimensions] = useState({
    width: SCREEN_WIDTH,
    height: CAMERA_HEIGHT,
  });

  useEffect(() => {
    console.log('📹 CameraView mounted');
    initializeAll();

    return () => {
      console.log('📹 CameraView unmounting - stopping camera');
      cameraService.stopCamera();
    };
  }, []);

  const initializeAll = async () => {
    try {
      // Initialize pose detection first
      console.log('🤖 Initializing pose detection...');
      await poseDetectionService.initialize();
      console.log('✅ Pose detection initialized');

      // Then initialize camera
      await initializeCamera();
    } catch (error) {
      console.error('❌ Failed to initialize:', error);
    }
  };

  const initializeCamera = async () => {
    try {
      // Request permissions
      const hasPermission = await cameraService.requestPermissions();
      if (!hasPermission) {
        console.error('❌ Camera permissions denied');
        return;
      }

      // Start camera with frame callback
      await cameraService.startCamera(handleFrame);
      console.log('✅ Camera started successfully');
    } catch (error) {
      console.error('❌ Failed to initialize camera:', error);
    }
  };

  const handleFrame = async (frame: CameraFrame) => {
    // Update current frame for display
    setCurrentFrame(frame);

    // Skip processing if already processing a frame
    if (isProcessing) {
      return;
    }

    try {
      setIsProcessing(true);

      // Detect pose from frame
      const pose = await poseDetectionService.detectPoseFromImage(frame.uri);

      // Update pose state
      setCurrentPose(pose);

      // Notify parent component
      if (onPoseDetected) {
        onPoseDetected(pose);
      }

      if (pose) {
        console.log('✅ Pose detected with confidence:', pose.score.toFixed(2));
      }
    } catch (error) {
      console.error('❌ Pose detection error:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Get original image dimensions for scaling
  const getOriginalDimensions = () => {
    if (!currentPose) {
      return { width: containerDimensions.width, height: containerDimensions.height };
    }

    const poseWithDims = currentPose as unknown as {
      originalWidth?: number;
      originalHeight?: number;
    };

    return {
      width: poseWithDims.originalWidth || containerDimensions.width,
      height: poseWithDims.originalHeight || containerDimensions.height,
    };
  };

  const originalDimensions = getOriginalDimensions();

  // Render mock camera (cycling images)
  if (cameraService.isMockMode()) {
    return (
      <View style={styles.container}>
        <View
          style={styles.cameraContainer}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setContainerDimensions({ width, height });
          }}
        >
          {currentFrame && (
            <>
              <Image
                source={typeof currentFrame.uri === 'number' ? currentFrame.uri : { uri: currentFrame.uri }}
                style={styles.cameraImage}
                resizeMode="cover"
              />
              {showSkeleton && currentPose && (
                <SkeletonOverlay
                  pose={currentPose}
                  imageWidth={containerDimensions.width}
                  imageHeight={containerDimensions.height}
                  originalImageWidth={originalDimensions.width}
                  originalImageHeight={originalDimensions.height}
                />
              )}
            </>
          )}
          <View style={styles.mockBadge}>
            <Text style={styles.mockBadgeText}>🧪 MOCK CAMERA</Text>
          </View>
        </View>
      </View>
    );
  }

  // Render real camera
  return (
    <View style={styles.container}>
      <View
        style={styles.cameraContainer}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setContainerDimensions({ width, height });
        }}
      >
        <Camera
          style={styles.camera}
          facing="back"
          onCameraReady={() => {
            console.log('📹 Real camera ready');
          }}
        >
          {showSkeleton && currentPose && (
            <SkeletonOverlay
              pose={currentPose}
              imageWidth={containerDimensions.width}
              imageHeight={containerDimensions.height}
              originalImageWidth={originalDimensions.width}
              originalImageHeight={originalDimensions.height}
            />
          )}
        </Camera>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraContainer: {
    width: SCREEN_WIDTH,
    height: CAMERA_HEIGHT,
    position: 'relative',
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraImage: {
    width: '100%',
    height: '100%',
  },
  mockBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 193, 7, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  mockBadgeText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '600',
  },
});

