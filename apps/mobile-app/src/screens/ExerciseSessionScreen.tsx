import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useMutation, useQuery } from '@apollo/client';
import {
  CameraView as ExpoCamera,
  CameraType,
  useCameraPermissions,
  useMicrophonePermissions
} from 'expo-camera';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import { LOG_SESSION, GET_EXERCISES, GET_SESSIONS } from '../lib/queries';
import { useAuth } from '../lib/auth-context';
import { VideoRecordingService } from '../services/VideoRecordingService';

interface SessionData {
  exerciseName: string;
  repCount: number;
  averageFormScore: number;
  feedback: string[];
  duration: number;
  keyframeMoments?: Array<{
    timestamp: number;
    frameImage: string;
    frameWidth: number;
    frameHeight: number;
    keypoints: Array<{ x: number; y: number; z: number; visibility: number }>;
    momentType: string;
    formScore: number;
    feedback: string[];
  }>;
}

interface ExerciseSessionScreenProps {
  exerciseId: string;
  onComplete: (sessionData: SessionData) => void;
  onCancel: () => void;
}

export const ExerciseSessionScreen: React.FC<ExerciseSessionScreenProps> = ({
  exerciseId,
  onComplete,
  onCancel,
}) => {
  const cameraRef = useRef<ExpoCamera>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [recordedVideoUri, setRecordedVideoUri] = useState<string | null>(null);
  const [videoSizeKB, setVideoSizeKB] = useState<number>(0);
  const [cameraType, setCameraType] = useState<CameraType>('back');
  const [isUploading, setIsUploading] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);

  // Camera and microphone permissions
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [microphonePermission, requestMicrophonePermission] = useMicrophonePermissions();

  const [useTestRecording] = useState(() => {
    // Auto-detect: use test recording on simulator, real camera on device
    const deviceName = Constants.deviceName || '';
    console.log('🔍 [DEBUG] Device name ::', deviceName);
    const isSimulator =
      deviceName.toLowerCase().includes('simulator') ||
      deviceName.toLowerCase().includes('iphone simulator')
    return isSimulator;
  });

  const { user } = useAuth();

  // Configure mutation to refetch sessions after logging
  const [logSession] = useMutation(LOG_SESSION, {
    refetchQueries: [
      {
        query: GET_SESSIONS,
        variables: { userId: user?.id },
      },
    ],
    awaitRefetchQueries: true,
  });

  // Fetch exercise data to get the name
  const { data: exercisesData } = useQuery(GET_EXERCISES);
  const exercise = exercisesData?.exercises?.find(
    (ex: { id: string; name: string }) => ex.id === exerciseId
  );
  const exerciseName = exercise?.name || 'Unknown Exercise';

  // Request permissions on mount (for real device only)
  useEffect(() => {
    if (!useTestRecording) {
      console.log('🔐 [PERMISSIONS] Requesting camera and microphone permissions...');

      const requestPermissions = async () => {
        // Request camera permission
        if (!cameraPermission?.granted) {
          const camResult = await requestCameraPermission();
          console.log('📷 [PERMISSIONS] Camera permission:', camResult.granted ? 'GRANTED' : 'DENIED');

          if (!camResult.granted) {
            Alert.alert(
              'Camera Permission Required',
              'Please grant camera access to record your exercise sessions.',
              [{ text: 'OK' }]
            );
            return;
          }
        }

        // Request microphone permission
        if (!microphonePermission?.granted) {
          const micResult = await requestMicrophonePermission();
          console.log('🎤 [PERMISSIONS] Microphone permission:', micResult.granted ? 'GRANTED' : 'DENIED');

          if (!micResult.granted) {
            Alert.alert(
              'Microphone Permission Required',
              'Please grant microphone access to record exercise videos.',
              [{ text: 'OK' }]
            );
            return;
          }
        }

        console.log('✅ [PERMISSIONS] All permissions granted');
      };

      requestPermissions();
    }
  }, [useTestRecording, cameraPermission, microphonePermission, requestCameraPermission, requestMicrophonePermission]);

  // Log camera ready state changes
  useEffect(() => {
    console.log(`🔍 [CAMERA] Ready state: ${isCameraReady}, useTestRecording: ${useTestRecording}`);
  }, [isCameraReady, useTestRecording]);

  // Camera ready callback - even if unreliable, we need it for the camera to initialize properly
  const handleCameraReady = () => {
    console.log('✅ [CAMERA] onCameraReady callback fired!');
    setIsCameraReady(true);
  };

  // Fallback: If callback doesn't fire within 5 seconds, enable anyway
  useEffect(() => {
    if (!useTestRecording && cameraPermission?.granted && microphonePermission?.granted && !isCameraReady) {
      console.log('⏳ [CAMERA] Permissions granted, waiting for onCameraReady callback (5s timeout)...');
      const timeout = setTimeout(() => {
        if (!isCameraReady) {
          console.log('⚠️ [CAMERA] onCameraReady did not fire after 5s, enabling anyway');
          setIsCameraReady(true);
        }
      }, 5000);

      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [useTestRecording, cameraPermission?.granted, microphonePermission?.granted, isCameraReady]);

  const handleStartRecording = async () => {
    if (useTestRecording) {
      // Simulator: use mock video file
      console.log('🎬 Starting mock video recording...');
      setIsRecording(true);
      setStartTime(Date.now());

      try {
        // Load and convert bundled video asset to file URI
        const { Asset } = await import('expo-asset');
        const mockVideoAsset = require('../../assets/test-videos/squat-good-form/squat-video.mp4');
        const asset = Asset.fromModule(mockVideoAsset);
        await asset.downloadAsync();

        if (!asset.localUri) {
          throw new Error('Failed to load mock video');
        }

        console.log('✅ Mock video loaded:', asset.localUri);
        setRecordedVideoUri(asset.localUri);

        // Get file size for display
        const fileInfo = await FileSystem.getInfoAsync(asset.localUri);
        if (fileInfo.exists && 'size' in fileInfo) {
          const sizeKB = Math.round(fileInfo.size / 1024);
          setVideoSizeKB(sizeKB);
          console.log(
            `📦 Mock video size: ${sizeKB} KB (${(sizeKB / 1024).toFixed(
              2
            )} MB)`
          );
        }
      } catch (error) {
        console.error('❌ Failed to load mock video:', error);
        Alert.alert('Error', 'Failed to load test video');
        setIsRecording(false);
      }

      return;
    }

    // Real device: record actual video with auto-retry
    if (!cameraRef.current) {
      Alert.alert('Error', 'Camera not ready');
      return;
    }

    const attemptRecording = async (attemptNumber = 1): Promise<void> => {
      const maxAttempts = 5;
      const delayMs = 2000; // 2 seconds between attempts

      try {
        console.log(`🎥 [CAMERA] Recording attempt ${attemptNumber}/${maxAttempts}`);
        console.log('🎥 [CAMERA] Camera ref exists:', !!cameraRef.current);

        setIsRecording(true);
        setStartTime(Date.now());

        const video = await cameraRef.current?.recordAsync({
          maxDuration: 60, // 1 minute max
          // Note: expo-camera doesn't expose quality control in recordAsync
          // Video is recorded at device's default quality
          // For compression, see documentation/VideoCompressionStrategy.md (Option 2)
        });

        if (!video) {
          throw new Error('Failed to record video');
        }

        console.log('✅ Video recorded:', video.uri);
        setRecordedVideoUri(video.uri);

        // Get video file size and warn if too large
        const fileInfo = await FileSystem.getInfoAsync(video.uri);
        if (fileInfo.exists && 'size' in fileInfo) {
          const sizeKB = Math.round(fileInfo.size / 1024);
          const sizeMB = (sizeKB / 1024).toFixed(2);
          setVideoSizeKB(sizeKB);
          console.log(`📦 Video size: ${sizeKB} KB (${sizeMB} MB)`);

          // Warn if video is large (native recording can be 15-45 MB for 30s)
          if (sizeKB / 1024 > 20) {
            Alert.alert(
              'Large Video',
              `Video is ${sizeMB} MB. Upload may take longer. Consider recording shorter sessions.`
            );
          }
        }
      } catch (error) {
        const err = error as { code?: string; message?: string };
        console.error(`❌ Recording attempt ${attemptNumber} failed:`, error);
        console.error('❌ Error code:', err?.code);
        console.error('❌ Error message:', err?.message);

        // If camera not ready and we have attempts left, retry after delay
        if (err?.code === 'ERR_CAMERA_OUTPUT_NOT_READY' && attemptNumber < maxAttempts) {
          console.log(`⏳ [CAMERA] Waiting ${delayMs}ms before attempt ${attemptNumber + 1}...`);
          setIsRecording(false);

          await new Promise(resolve => setTimeout(resolve, delayMs));
          return attemptRecording(attemptNumber + 1);
        }

        // Out of attempts or different error
        const errorMessage = err?.code === 'ERR_CAMERA_OUTPUT_NOT_READY'
          ? `Camera failed to initialize after ${maxAttempts} attempts. This appears to be an expo-camera bug on your device. Try:\n\n1. Restart your iPhone\n2. Delete and reinstall the app\n3. Check for iOS updates`
          : `Failed to record video: ${err?.message || 'Unknown error'}`;

        Alert.alert('Recording Error', errorMessage);
        setIsRecording(false);
      }
    };

    await attemptRecording();
  };

  const getOptimalRecordingConfig = () => {
    console.log('🎬 [RECORDING] Getting optimal recording configuration...');

    // Estimate recording duration (30 seconds for exercise sets)
    const estimatedDuration = 30;

    // Get recommended quality based on available space
    const recommendedQuality = VideoRecordingService.getRecommendedQuality(10, estimatedDuration); // 10MB target
    console.log(`🎛️ [RECORDING] Recommended quality: ${recommendedQuality}`);

    // Get recording configuration
    const config = VideoRecordingService.getRecordingConfig({
      quality: "low",
      maxSizeMB: 10,
    }, estimatedDuration);

    console.log('📊 [RECORDING] Final recording config:', config);
    return config;
  };

  const handleStopRecording = async () => {
    if (useTestRecording) {
      console.log('⏹️ Mock video stopped');
      setIsRecording(false);
      return;
    }

    if (!cameraRef.current) {
      return;
    }

    try {
      console.log('⏹️ Stopping video recording...');
      cameraRef.current.stopRecording();
      setIsRecording(false);
    } catch (error) {
      console.error('❌ Failed to stop recording:', error);
      setIsRecording(false);
    }
  };

  const handleStartStop = () => {
    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };

  const handleComplete = async () => {
    if (!recordedVideoUri) {
      Alert.alert(
        'No Video',
        'No video was recorded. Please record your exercise first.'
      );
      return;
    }

    const duration = startTime
      ? Math.floor((Date.now() - startTime) / 1000)
      : 0;

    console.log('🎬 Starting video upload...');
    console.log('📊 Video URI:', recordedVideoUri);
    console.log(`⏱️ Duration: ${duration}s`);

    setIsUploading(true);

    try {
      // Read video as base64 (no compression needed - recorded at optimal quality)
      console.log('📤 Reading video as base64...');
      const videoBase64 = await FileSystem.readAsStringAsync(recordedVideoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const sizeKB = (videoBase64.length * 3) / 4 / 1024;
      const sizeMB = (sizeKB / 1024).toFixed(2);
      console.log(`📦 Final upload size: ${sizeKB.toFixed(2)} KB (${sizeMB} MB)`);

      console.log('🚀 Uploading video to backend...');

      const { data } = await logSession({
        variables: {
          input: {
            exerciseId,
            repCount: 0, // ML service will detect actual reps
            averageFormScore: 0, // Will be overwritten by ML service
            jointMetrics: [],
            feedback: [],
            duration,
            videoData: videoBase64,
          },
        },
      });

      console.log('✅ Session save response:', data);

      if (data?.logSession) {
        onComplete({
          exerciseName,
          repCount: data.logSession.repCount, // Use ML-detected rep count
          averageFormScore: data.logSession.averageFormScore,
          feedback: data.logSession.feedback,
          duration,
          keyframeMoments: data.logSession.keyframeMoments, // Include keyframe moments
        });
        console.log(
          '🔍 [DEBUG] Keyframe moments:',
          data.logSession.keyframeMoments
        );
      } else {
        console.warn('⚠️ No session data returned from backend');
        onComplete({
          exerciseName,
          repCount: 0,
          averageFormScore: 0,
          feedback: ['Session saved but analysis unavailable'],
          duration,
          keyframeMoments: [],
        });
      }
    } catch (error) {
      console.error('❌ Failed to log session:', error);
      Alert.alert(
        'Error',
        'Failed to save session. Check console for details.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const toggleCamera = () => {
    setCameraType((current) => (current === 'back' ? 'front' : 'back'));
  };

  return (
    <View style={styles.container}>
      {/* Camera View - Full screen */}
      <View style={styles.cameraWrapper}>
        {useTestRecording ? (
          // Test recording mode - show placeholder
          <View style={styles.testRecordingContainer}>
            <View style={styles.placeholderView}>
              <Text style={styles.placeholderText}>
                {isRecording
                  ? '🎥 Recording mock video...'
                  : '📹 Press Start to record'}
              </Text>
              {recordedVideoUri && (
                <Text style={styles.placeholderSubtext}>
                  ✓ Video ready for upload
                </Text>
              )}
            </View>
            <View style={styles.testBadge}>
              <Text style={styles.testBadgeText}>SIMULATOR MODE</Text>
            </View>
            {isRecording && (
              <View style={styles.recordingIndicator}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingText}>REC</Text>
              </View>
            )}
          </View>
        ) : (
          // Real camera mode
          <ExpoCamera
            ref={cameraRef}
            style={styles.camera}
            facing={cameraType}
            mode="video"
            onCameraReady={handleCameraReady}
          >
            {isRecording && (
              <View style={styles.recordingIndicator}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingText}>REC</Text>
              </View>
            )}
            <TouchableOpacity style={styles.flipButton} onPress={toggleCamera}>
              <Text style={styles.flipButtonText}>🔄</Text>
            </TouchableOpacity>
          </ExpoCamera>
        )}
      </View>

      {/* Simple Status Panel */}
      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Duration</Text>
            <Text style={styles.statusValue}>
              {startTime && isRecording
                ? `${Math.floor((Date.now() - startTime) / 1000)}s`
                : '0s'}
            </Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Size</Text>
            <Text style={styles.statusValue}>
              {videoSizeKB > 0 ? `${(videoSizeKB / 1024).toFixed(1)} MB` : '-'}
            </Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Quality</Text>
            <Text style={styles.statusValue}>720p</Text>
          </View>
        </View>
                <Text style={styles.statusHint}>
                  {isRecording
                    ? '🎥 Recording optimized video... Press Stop when done'
                    : recordedVideoUri
                    ? '✓ Video ready - Press Finish & Analyze'
                    : '📹 Press Start to begin recording your set'}
                </Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[
            styles.controlButton,
            isRecording && styles.controlButtonActive,
            (!isCameraReady && !useTestRecording) && styles.controlButtonDisabled,
          ]}
          onPress={handleStartStop}
          disabled={!isCameraReady && !useTestRecording}
        >
          <Text style={styles.controlButtonText}>
            {isRecording
              ? '⏹ Stop'
              : (!isCameraReady && !useTestRecording)
                ? '⏳ Initializing camera...'
                : '▶ Start'}
          </Text>
        </TouchableOpacity>

                {!isRecording && recordedVideoUri && (
                  <TouchableOpacity
                    style={[
                      styles.finishButton,
                      isUploading && styles.finishButtonDisabled,
                    ]}
                    onPress={handleComplete}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <View style={styles.buttonContent}>
                        <ActivityIndicator color="#fff" style={styles.spinner} />
                        <Text style={styles.finishButtonText}>Analyzing...</Text>
                      </View>
                    ) : (
                      <Text style={styles.finishButtonText}>✓ Finish & Analyze</Text>
                    )}
                  </TouchableOpacity>
                )}
      </View>

      {/* Header - Overlay on top */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel} style={styles.cancelButton}>
          <Text style={styles.cancelButtonText}>← Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{exerciseName}</Text>
        <View style={styles.placeholder} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    zIndex: 100,
  },
  cancelButton: {
    padding: 8,
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  placeholder: {
    width: 60,
  },
  cameraWrapper: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  cameraLoadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
    fontWeight: '600',
  },
  flipButton: {
    position: 'absolute',
    top: 70,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  flipButtonText: {
    fontSize: 24,
  },
  statusContainer: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  statusItem: {
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '500',
  },
  statusValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
  },
  testRecordingContainer: {
    flex: 1,
    backgroundColor: '#000',
    position: 'relative',
  },
  placeholderView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  placeholderText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  placeholderSubtext: {
    color: '#34C759',
    fontSize: 14,
  },
  testBadge: {
    position: 'absolute',
    top: 70,
    right: 10,
    backgroundColor: 'rgba(255, 193, 7, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    zIndex: 10,
  },
  testBadgeText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '600',
  },
  recordingIndicator: {
    position: 'absolute',
    top: 70,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    zIndex: 10,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    marginRight: 6,
  },
  recordingText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statusHint: {
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  controls: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    backgroundColor: '#fff',
  },
  controlButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  controlButtonActive: {
    backgroundColor: '#FF9500',
  },
  controlButtonDisabled: {
    backgroundColor: '#A0A0A0',
    opacity: 0.6,
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  finishButton: {
    flex: 1,
    backgroundColor: '#34C759',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  finishButtonDisabled: {
    backgroundColor: '#A0A0A0',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spinner: {
    marginRight: 8,
  },
  finishButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
