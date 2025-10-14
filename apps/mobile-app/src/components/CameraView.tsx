import React, { useState, useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Text, TouchableOpacity, Animated } from 'react-native';
import { CameraView as ExpoCamera } from 'expo-camera';
import { CameraService, CameraFrame } from '../services/CameraService';
import { logger } from '../utils/logger';

interface CameraViewProps {
  cameraService: CameraService;
  onFrameCaptured?: (frame: CameraFrame) => void;
  isRecording?: boolean;
}

// Camera will fill all available space (no fixed height)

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
  const [isCameraReady, setIsCameraReady] = useState(false);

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

  // Start/stop real camera frame capture based on recording state
  useEffect(() => {
    if (!cameraService.isMockMode() && isCameraReady && isRecording) {
      // Start capturing frames at 2 FPS
      logger.camera('🎥 Starting frame capture (2 FPS)');
      const intervalMs = 500; // 2 FPS = 500ms interval

      const captureInterval = setInterval(async () => {
        if (cameraRef.current) {
          try {
            // Take a picture without sound or animation
            const photo = await cameraRef.current.takePictureAsync({
              quality: 0.8,
              base64: false,
              skipProcessing: true,
            });

            // Emit frame
            const frame: CameraFrame = {
              uri: photo.uri,
              width: photo.width,
              height: photo.height,
              timestamp: Date.now(),
            };

            handleFrame(frame);
          } catch (error) {
            logger.error('Failed to capture frame:', error);
          }
        }
      }, intervalMs);

      captureIntervalRef.current = captureInterval;

      return () => {
        if (captureIntervalRef.current) {
          clearInterval(captureIntervalRef.current);
          captureIntervalRef.current = null;
          logger.camera('⏹️ Stopped frame capture');
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording, isCameraReady]);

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
                    setIsCameraReady(true);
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
    flex: 1,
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

