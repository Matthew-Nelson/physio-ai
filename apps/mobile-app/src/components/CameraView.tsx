import React, { useState, useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Text, Dimensions, TouchableOpacity, Animated } from 'react-native';
import { CameraView as ExpoCamera } from 'expo-camera';
import { CameraService, CameraFrame } from '../services/CameraService';
import { logger } from '../utils/logger';

interface CameraViewProps {
  cameraService: CameraService;
  onFrameCaptured?: (frame: CameraFrame) => void;
  isRecording?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAMERA_ASPECT_RATIO = 4 / 3; // Standard camera ratio
const CAMERA_HEIGHT = SCREEN_WIDTH / CAMERA_ASPECT_RATIO;

export const CameraView: React.FC<CameraViewProps> = ({
  cameraService,
  onFrameCaptured,
  isRecording = false,
}) => {
  const [currentFrame, setCurrentFrame] = useState<CameraFrame | null>(null);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front'); // Front camera for selfie
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cameraRef = useRef<any>(null);
  const captureIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Pulsing animation for recording indicator
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulsing animation effect
  useEffect(() => {
    if (isRecording) {
      // Start pulsing animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      // Stop pulsing
      pulseAnim.setValue(1);
    }
  }, [isRecording, pulseAnim]);

  useEffect(() => {
    logger.camera('CameraView mounted');

    const initialize = async () => {
      try {
        const hasPermission = await cameraService.requestPermissions();
        if (!hasPermission) {
          logger.error('Camera permissions denied');
          return;
        }

        await cameraService.startCamera(handleFrame);
        logger.camera('✅ Camera started successfully');
      } catch (error) {
        logger.error('Failed to initialize camera:', error);
      }
    };

    initialize();

    return () => {
      logger.camera('CameraView unmounting - stopping camera');
      const intervalRef = captureIntervalRef.current;
      if (intervalRef) {
        clearInterval(intervalRef);
      }
      cameraService.stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCamera = () => {
    const newFacing = cameraFacing === 'front' ? 'back' : 'front';
    setCameraFacing(newFacing);
    logger.camera('🔄 Camera flipped to:', newFacing);
  };

  const handleFrame = async (frame: CameraFrame) => {
    setCurrentFrame(frame);

    // Notify parent component of new frame
    if (onFrameCaptured) {
      onFrameCaptured(frame);
    }
  };

  // Render mock camera (cycling images)
  if (cameraService.isMockMode()) {
    return (
      <View style={styles.container}>
        <View
          style={[
            styles.cameraContainer,
            isRecording && styles.recordingBorder
          ]}
        >
          {currentFrame && (
            <Image
              source={typeof currentFrame.uri === 'number' ? currentFrame.uri : { uri: currentFrame.uri }}
              style={styles.cameraImage}
              resizeMode="cover"
            />
          )}

          {/* Recording indicator */}
          {isRecording && (
            <Animated.View
              style={[
                styles.recordingDot,
                { transform: [{ scale: pulseAnim }] }
              ]}
            >
              <View style={styles.recordingDotInner} />
            </Animated.View>
          )}

          {/* Mock camera badge */}
          <View style={styles.mockBadge}>
            <Text style={styles.mockBadgeText}>MOCK CAMERA</Text>
          </View>
        </View>
      </View>
    );
  }

  // Render real camera
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.cameraContainer,
          isRecording && styles.recordingBorder
        ]}
      >
        <ExpoCamera
          ref={cameraRef}
          style={styles.camera}
          facing={cameraFacing}
          onCameraReady={() => {
            logger.camera('📹 Real camera ready');
          }}
        >
          {/* Recording indicator */}
          {isRecording && (
            <Animated.View
              style={[
                styles.recordingDot,
                { transform: [{ scale: pulseAnim }] }
              ]}
            >
              <View style={styles.recordingDotInner} />
            </Animated.View>
          )}

          {/* Camera flip button */}
          <TouchableOpacity style={styles.flipButton} onPress={toggleCamera}>
            <Text style={styles.flipButtonText}>⟲</Text>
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
  recordingBorder: {
    borderWidth: 4,
    borderColor: '#ff3b30',
  },
  camera: {
    flex: 1,
  },
  cameraImage: {
    width: '100%',
    height: '100%',
  },
  recordingDot: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 59, 48, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  recordingDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ff3b30',
  },
  mockBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 193, 7, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    zIndex: 10,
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

