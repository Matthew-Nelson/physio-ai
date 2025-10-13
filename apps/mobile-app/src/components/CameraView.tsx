import React, { useState, useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Text, Dimensions, TouchableOpacity } from 'react-native';
import { CameraView as ExpoCamera, CameraType } from 'expo-camera';
import { CameraService, CameraFrame } from '../services/CameraService';
import { poseDetectionService, Pose } from '../services/poseDetectionService';
import { SkeletonOverlay } from './SkeletonOverlay';
import { logger, startTimer } from '../utils/logger';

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
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front'); // Front camera for selfie
  const [containerDimensions, setContainerDimensions] = useState({
    width: SCREEN_WIDTH,
    height: CAMERA_HEIGHT,
  });
  const cameraRef = useRef<any>(null);
  const captureIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    logger.camera('CameraView mounted');
    initializeAll();

    return () => {
      logger.camera('CameraView unmounting - stopping camera');
      cameraService.stopCamera();
      if (captureIntervalRef.current) {
        clearInterval(captureIntervalRef.current);
      }
    };
  }, []);

  const initializeAll = async () => {
    const timer = startTimer('Full initialization');
    try {
      // Initialize pose detection first
      logger.pose('Initializing TensorFlow.js and PoseNet...');
      await poseDetectionService.initialize();
      logger.pose('✅ Pose detection initialized');

      // Then initialize camera
      await initializeCamera();
      timer.end();
    } catch (error) {
      logger.error('Failed to initialize:', error);
    }
  };

  const initializeCamera = async () => {
    try {
      // Request permissions
      const hasPermission = await cameraService.requestPermissions();
      if (!hasPermission) {
        logger.error('Camera permissions denied');
        return;
      }

      // Start camera with frame callback
      await cameraService.startCamera(handleFrame);
      logger.camera('✅ Camera started successfully');

      // For real camera, DON'T capture frames yet
      // The takePictureAsync API seems to be causing crashes
      // We'll need to use a different approach for real-time pose detection
      if (!cameraService.isMockMode()) {
        logger.warn('⚠️ Real camera pose detection temporarily disabled');
        logger.warn('Camera preview works, but frame capture needs different approach');
        // TODO: Implement using onLayout + snapshot or react-native-vision-camera
      }
    } catch (error) {
      logger.error('Failed to initialize camera:', error);
    }
  };

  const startRealCameraCapture = () => {
    logger.camera('Starting real camera frame capture (1 FPS)');

    // Wait a bit for camera to be fully ready
    setTimeout(() => {
      // Capture a frame every 2 seconds (0.5 FPS for safety)
      captureIntervalRef.current = setInterval(async () => {
        if (!cameraRef.current || isProcessing) {
          return;
        }

        try {
          // Check if camera is ready
          if (!cameraRef.current.takePictureAsync) {
            logger.warn('Camera not ready for picture capture');
            return;
          }

          logger.camera('Attempting frame capture...');

          const photo = await cameraRef.current.takePictureAsync({
            quality: 0.3, // Lower quality for speed
            base64: false,
            skipProcessing: true,
            exif: false, // Skip EXIF data
          });

          if (photo && photo.uri) {
            logger.camera('✅ Frame captured:', photo.uri.substring(0, 50) + '...');
            await handleFrame({
              uri: photo.uri,
              width: photo.width || 640,
              height: photo.height || 480,
              timestamp: Date.now(),
            });
          } else {
            logger.warn('Photo capture returned null/undefined');
          }
        } catch (error: any) {
          logger.error('Frame capture failed:', error.message || error);

          // If camera crashes repeatedly, stop trying
          if (error.message?.includes('Camera') || error.message?.includes('session')) {
            logger.error('Camera error detected, stopping capture');
            if (captureIntervalRef.current) {
              clearInterval(captureIntervalRef.current);
              captureIntervalRef.current = null;
            }
          }
        }
      }, 2000); // 2 seconds = 0.5 FPS (safer)
    }, 2000); // Wait 2 seconds before starting
  };

  const toggleCamera = () => {
    const newFacing = cameraFacing === 'front' ? 'back' : 'front';
    setCameraFacing(newFacing);
    logger.camera('🔄 Camera flipped to:', newFacing);
  };

  const handleFrame = async (frame: CameraFrame) => {
    // Update current frame for display
    setCurrentFrame(frame);

    // Skip processing if already processing a frame
    if (isProcessing) {
      return;
    }

    const timer = startTimer('Pose detection');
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
        logger.pose(`✅ Detected (confidence: ${pose.score.toFixed(2)})`);
        timer.end();
      } else {
        logger.pose('⚠️ No pose detected in frame');
      }
    } catch (error) {
      logger.error('Pose detection error:', error);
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
        <ExpoCamera
          ref={cameraRef}
          style={styles.camera}
          facing={cameraFacing}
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

          {/* Camera flip button */}
          <TouchableOpacity style={styles.flipButton} onPress={toggleCamera}>
            <Text style={styles.flipButtonText}>🔄</Text>
          </TouchableOpacity>
        </ExpoCamera>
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
  flipButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  flipButtonText: {
    fontSize: 28,
  },
});

