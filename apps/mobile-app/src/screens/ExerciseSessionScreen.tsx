import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useMutation, useQuery } from '@apollo/client';
import { LOG_SESSION, GET_EXERCISES, GET_SESSIONS } from '../lib/queries';
import { useAuth } from '../lib/auth-context';
import { CameraView } from '../components/CameraView';
import { FormFeedbackPanel, FormFeedback } from '../components/FormFeedbackPanel';
import { CameraService } from '../services/CameraService';
import { Pose } from '../services/poseDetectionService';
import { calculateKneeAngle, calculateHipAngle, calculateBackAngle, validateSquatForm } from '../utils/angleCalculations';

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
  const [isActive, setIsActive] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<FormFeedback[]>([]);
  const [formScore, setFormScore] = useState<number | undefined>(undefined);
  const [cameraService] = useState(() => new CameraService()); // Use real camera on device, mock on simulator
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
  const exercise = exercisesData?.exercises?.find((ex: { id: string; name: string }) => ex.id === exerciseId);
  const exerciseName = exercise?.name || 'Unknown Exercise';

  // Handle pose detection updates
  const handlePoseDetected = (pose: Pose | null) => {
    if (!pose || !isActive) {
      setFeedback([]);
      setFormScore(undefined);
      return;
    }

    // For now, use basic keypoints - this will be refined based on exercise type
    const keypoints = pose.keypoints;

    // Calculate angles (adjust based on exercise)
    const leftHip = keypoints[11];
    const leftKnee = keypoints[13];
    const leftAnkle = keypoints[15];
    const leftShoulder = keypoints[5];

    if (!leftHip || !leftKnee || !leftAnkle || !leftShoulder) {
      setFeedback([{ type: 'warning', message: 'Stand in frame - cannot see full body' }]);
      return;
    }

    const kneeAngle = calculateKneeAngle(leftHip, leftKnee, leftAnkle);
    const hipAngle = calculateHipAngle(leftShoulder, leftHip, leftKnee);
    const backAngle = calculateBackAngle(leftShoulder, leftHip);

    // Validate form
    const validation = validateSquatForm(kneeAngle, hipAngle, backAngle);

    // Convert feedback to FormFeedback format
    const formFeedback: FormFeedback[] = validation.feedback.map(msg => {
      if (msg.toLowerCase().includes('good') || msg.toLowerCase().includes('great')) {
        return { type: 'success', message: msg };
      } else if (msg.toLowerCase().includes('watch') || msg.toLowerCase().includes('try')) {
        return { type: 'warning', message: msg };
      } else {
        return { type: 'error', message: msg };
      }
    });

    setFeedback(formFeedback);
    setFormScore(validation.score);

    // Simple rep counting: detect squat bottom (knee angle < 100°)
    // This is basic - will be refined with proper state machine
    if (kneeAngle && kneeAngle < 100 && validation.isValid) {
      // TODO: Add debouncing and state tracking for proper rep counting
    }
  };

  const handleStartStop = () => {
    setIsActive(!isActive);
    if (!isActive) {
      // Start exercise and track time
      setStartTime(Date.now());
      setRepCount(0);
      setFeedback([]);
      setFormScore(undefined);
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

    // Use real form score and feedback from pose detection
    const averageFormScore = formScore || 75;
    const feedbackMessages = feedback.map(f => f.message);

    try {
      const { data } = await logSession({
        variables: {
          input: {
            exerciseId,
            repCount,
            averageFormScore,
            jointMetrics: [], // Will be populated by pose detection
            feedback: feedbackMessages,
            duration,
          },
        },
      });

      if (data?.logSession) {
        // Pass session data to summary screen
        onComplete({
          exerciseName,
          repCount,
          averageFormScore,
          feedback: feedbackMessages,
          duration,
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save session');
      console.error('Failed to log session:', error);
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

      {/* Camera View with Pose Detection */}
      <View style={styles.cameraWrapper}>
        <CameraView
          cameraService={cameraService}
          onPoseDetected={handlePoseDetected}
          showSkeleton={true}
        />
      </View>

      {/* Feedback Panel */}
      <View style={styles.feedbackContainer}>
        <FormFeedbackPanel
          feedback={feedback}
          repCount={repCount}
          formScore={formScore}
        />
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, isActive && styles.controlButtonActive]}
          onPress={handleStartStop}
        >
          <Text style={styles.controlButtonText}>
            {isActive ? '⏸ Pause' : '▶ Start'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.manualRepButton}
          onPress={handleIncrementRep}
        >
          <Text style={styles.manualRepButtonText}>+1 Rep</Text>
        </TouchableOpacity>

        {repCount > 0 && (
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
  feedbackContainer: {
    height: 220,
    backgroundColor: '#fff',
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

