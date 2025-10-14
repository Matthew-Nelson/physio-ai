import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { useMutation, useQuery } from '@apollo/client';
import Constants from 'expo-constants';
import { LOG_SESSION, GET_EXERCISES, GET_SESSIONS } from '../lib/queries';
import { useAuth } from '../lib/auth-context';
import { CameraView } from '../components/CameraView';
import { CameraService, CameraFrame } from '../services/CameraService';
import { testRecordingService } from '../services/TestRecordingService';

interface SessionData {
  exerciseName: string;
  repCount: number;
  averageFormScore: number;
  feedback: string[];
  duration: number;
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
  const [repCount, setRepCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [capturedFrames, setCapturedFrames] = useState<CameraFrame[]>([]);
  const [currentFrame, setCurrentFrame] = useState<CameraFrame | null>(null);
  const [useTestRecording] = useState(() => {
    // Auto-detect: use test recording on simulator, real camera on device
    // Note: Constants.isDevice is unreliable in Release builds, so we check deviceName
    const deviceName = Constants.deviceName || '';
    const isSimulator = deviceName.toLowerCase().includes('simulator') ||
                       deviceName.toLowerCase().includes('iphone simulator');
    return isSimulator;
  });
  const [cameraService] = useState(() => new CameraService());
  const { user } = useAuth();

  // Load test recording if on simulator
  useEffect(() => {
    if (useTestRecording) {
      testRecordingService.loadRecording('squat-good-form');
      console.log('📹 Test recording mode enabled (simulator detected)');
    } else {
      console.log('📱 Real camera mode enabled (device detected)');
    }
  }, [useTestRecording]);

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
  const exercise = exercisesData?.exercises?.find((ex: { id: string; name: string }) => ex.id === exerciseId);
  const exerciseName = exercise?.name || 'Unknown Exercise';

  // Handle frame capture for batch analysis
  const handleFrameCaptured = (frame: CameraFrame) => {
    if (!isRecording) {
      return;
    }

    // Store frame for later upload to backend
    setCapturedFrames(prev => [...prev, frame]);
  };

  const handleStartStop = () => {
    setIsRecording(!isRecording);
    if (!isRecording) {
      // Start recording
      setStartTime(Date.now());
      setRepCount(0);
      setCapturedFrames([]);

      if (useTestRecording) {
        // Use test recording service
        console.log('🎬 Starting test recording playback...');
        testRecordingService.startPlayback((frame) => {
          setCapturedFrames(prev => [...prev, frame]);
          setCurrentFrame(frame); // Show current frame
        });
      }
    } else {
      // Stop recording
      if (useTestRecording) {
        testRecordingService.stopPlayback();
        console.log('⏹️ Test recording stopped. Captured frames:', capturedFrames.length);
      }
    }
  };

  const handleIncrementRep = () => {
    setRepCount(repCount + 1);
  };

  const handleComplete = async () => {
    if (repCount === 0) {
      Alert.alert('No Reps', 'Please complete at least one rep before finishing.');
      return;
    }

    // Calculate duration
    const duration = startTime ? Math.floor((Date.now() - startTime) / 1000) : 120;

    // TODO: Upload capturedFrames to backend for analysis
    // For now, use placeholder values until backend ML service is ready
    const averageFormScore = 75; // Will come from backend analysis
    const feedbackMessages = [
      'Session recorded successfully',
      `Captured ${capturedFrames.length} frames`,
      'Full analysis will be available after backend implementation'
    ];

    try {
      console.log('💾 Saving session with:', {
        exerciseId,
        repCount,
        averageFormScore,
        duration,
        framesCount: capturedFrames.length,
      });

      const { data } = await logSession({
        variables: {
          input: {
            exerciseId,
            repCount,
            averageFormScore,
            jointMetrics: [], // Will be populated by backend pose detection
            feedback: feedbackMessages,
            duration,
          },
        },
      });

      console.log('✅ Session save response:', data);

      if (data?.logSession) {
        // Pass session data to summary screen
        onComplete({
          exerciseName,
          repCount,
          averageFormScore,
          feedback: feedbackMessages,
          duration,
        });
      } else {
        console.warn('⚠️ No session data returned from backend');
        // Still show summary even if backend returns null
        onComplete({
          exerciseName,
          repCount,
          averageFormScore,
          feedback: feedbackMessages,
          duration,
        });
      }
    } catch (error) {
      console.error('❌ Failed to log session:', error);
      Alert.alert('Error', 'Failed to save session. Check console for details.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel} style={styles.cancelButton}>
          <Text style={styles.cancelButtonText}>← Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{exerciseName}</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Camera View */}
      <View style={styles.cameraWrapper}>
        {useTestRecording ? (
          // Test recording mode - show current frame
          <View style={styles.testRecordingContainer}>
            {currentFrame ? (
              <Image
                source={
                  typeof currentFrame.uri === 'number'
                    ? currentFrame.uri
                    : { uri: currentFrame.uri }
                }
                style={styles.testRecordingImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.placeholderView}>
                <Text style={styles.placeholderText}>
                  Press Start to begin test recording
                </Text>
              </View>
            )}
            <View style={styles.testBadge}>
              <Text style={styles.testBadgeText}>TEST RECORDING</Text>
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
          <CameraView
            cameraService={cameraService}
            onFrameCaptured={handleFrameCaptured}
            isRecording={isRecording}
          />
        )}
      </View>

      {/* Simple Status Panel */}
      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Reps</Text>
            <Text style={styles.statusValue}>{repCount}</Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Frames</Text>
            <Text style={styles.statusValue}>{capturedFrames.length}</Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Status</Text>
            <Text style={[styles.statusValue, isRecording && styles.recordingText]}>
              {isRecording ? '● REC' : 'READY'}
            </Text>
          </View>
        </View>
        <Text style={styles.statusHint}>
          {isRecording
            ? '🎥 Recording... Press Stop when done'
            : '📹 Press Start to begin recording your set'}
        </Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, isRecording && styles.controlButtonActive]}
          onPress={handleStartStop}
        >
          <Text style={styles.controlButtonText}>
            {isRecording ? '⏹ Stop' : '▶ Start'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.manualRepButton}
          onPress={handleIncrementRep}
          disabled={!isRecording}
        >
          <Text style={styles.manualRepButtonText}>+1 Rep</Text>
        </TouchableOpacity>

        {repCount > 0 && !isRecording && (
          <TouchableOpacity style={styles.finishButton} onPress={handleComplete}>
            <Text style={styles.finishButtonText}>✓ Finish</Text>
          </TouchableOpacity>
        )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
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
    marginTop: 74, // Height of header (50 + 12 + 12 for padding)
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
  testRecordingImage: {
    width: '100%',
    height: '100%',
  },
  placeholderView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  placeholderText: {
    color: '#666',
    fontSize: 16,
  },
  testBadge: {
    position: 'absolute',
    top: 10,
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
    top: 10,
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
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  manualRepButton: {
    flex: 1,
    backgroundColor: '#5856D6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  manualRepButtonText: {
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
  finishButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

