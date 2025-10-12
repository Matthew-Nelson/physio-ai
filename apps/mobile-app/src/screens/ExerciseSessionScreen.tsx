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

  const handleStartStop = () => {
    setIsActive(!isActive);
    if (!isActive) {
      // Start exercise and track time
      setStartTime(Date.now());
      Alert.alert('Exercise Started', 'Begin your exercise now!');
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

    // Placeholder data for MVP (will be replaced with real pose detection data)
    const averageFormScore = 75 + Math.random() * 20; // Random score between 75-95
    const feedback = [
      'Good effort!',
      'Keep your back straight',
      'Try to go a bit deeper on the next set',
    ];

    try {
      const { data } = await logSession({
        variables: {
          input: {
            exerciseId,
            repCount,
            averageFormScore,
            jointMetrics: [], // Will be populated by pose detection
            feedback,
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
          feedback,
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
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Exercise Session</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Camera Preview Placeholder */}
      <View style={styles.cameraContainer}>
        <View style={styles.cameraPlaceholder}>
          <Text style={styles.cameraPlaceholderText}>📹</Text>
          <Text style={styles.cameraPlaceholderSubtext}>
            Camera + Pose Detection
          </Text>
          <Text style={styles.placeholderNote}>
            (To be implemented in Week 2)
          </Text>
        </View>

        {/* Skeleton Overlay Placeholder */}
        <View style={styles.skeletonOverlay}>
          <Text style={styles.overlayText}>Skeleton overlay will appear here</Text>
        </View>
      </View>

      {/* Rep Counter */}
      <View style={styles.repCounter}>
        <Text style={styles.repLabel}>Reps</Text>
        <Text style={styles.repCount}>{repCount}</Text>
        <TouchableOpacity style={styles.manualButton} onPress={handleIncrementRep}>
          <Text style={styles.manualButtonText}>+1 (Manual)</Text>
        </TouchableOpacity>
      </View>

      {/* Feedback Area */}
      <View style={styles.feedbackArea}>
        <Text style={styles.feedbackText}>
          {isActive
            ? '✅ Form looks good!'
            : 'Press Start to begin exercise'}
        </Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, isActive && styles.controlButtonActive]}
          onPress={handleStartStop}
        >
          <Text style={styles.controlButtonText}>
            {isActive ? 'Pause' : 'Start'}
          </Text>
        </TouchableOpacity>

        {repCount > 0 && (
          <TouchableOpacity style={styles.finishButton} onPress={handleComplete}>
            <Text style={styles.finishButtonText}>Finish</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Note */}
      <Text style={styles.note}>
        Note: Pose detection and real-time feedback will be implemented in Week 2-3
      </Text>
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
    padding: 16,
    paddingTop: 48,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  cameraPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  cameraPlaceholderText: {
    fontSize: 64,
    marginBottom: 16,
  },
  cameraPlaceholderSubtext: {
    color: '#fff',
    fontSize: 18,
    marginBottom: 8,
  },
  placeholderNote: {
    color: '#999',
    fontSize: 14,
  },
  skeletonOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -100 }, { translateY: -20 }],
  },
  overlayText: {
    color: '#00ff00',
    fontSize: 12,
    textAlign: 'center',
  },
  repCounter: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  repLabel: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 8,
  },
  repCount: {
    color: '#fff',
    fontSize: 64,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  manualButton: {
    backgroundColor: '#143055',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
  },
  manualButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  feedbackArea: {
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
  },
  feedbackText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    padding: 24,
    gap: 12,
  },
  controlButton: {
    flex: 1,
    backgroundColor: '#143055',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  controlButtonActive: {
    backgroundColor: '#ff9500',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  finishButton: {
    flex: 1,
    backgroundColor: '#34c759',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  finishButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  note: {
    color: '#999',
    fontSize: 12,
    textAlign: 'center',
    padding: 16,
  },
});

