import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@apollo/client';
import { useAuth } from '../lib/auth-context';
import { GET_EXERCISES, GET_SESSIONS } from '../lib/queries';

interface HomeScreenProps {
  onNavigateToExercise: (exerciseId: string) => void;
  onNavigateToSessions: () => void;
  onNavigateToProfile: () => void;
  onNavigateToPoseTest?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToExercise,
  onNavigateToSessions,
  onNavigateToProfile,
  onNavigateToPoseTest,
}) => {
  const { user } = useAuth();
  const { data: exercisesData, loading: exercisesLoading } = useQuery(GET_EXERCISES);
  const { data: sessionsData, loading: sessionsLoading } = useQuery(GET_SESSIONS, {
    variables: { userId: user?.id },
  });
  console.log("sessionsData ::", sessionsData);

  const exercises = exercisesData?.exercises || [];
  const sessions = sessionsData?.sessions || [];
  const recentSessions = sessions.slice(0, 3);

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name}!</Text>
          <Text style={styles.subGreeting}>
            {user?.role === 'PATIENT' ? 'Ready to exercise?' : 'Patient Dashboard'}
          </Text>
        </View>
        <TouchableOpacity style={styles.profileButton} onPress={onNavigateToProfile}>
          <Text style={styles.profileButtonText}>
            {user?.name?.charAt(0).toUpperCase()}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stats Card */}
      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{sessions.length}</Text>
          <Text style={styles.statLabel}>Total Sessions</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {sessions.length > 0
              ? Math.round(
                  sessions.reduce((sum: number, s: any) => sum + s.averageFormScore, 0) / sessions.length
                )
              : 0}
          </Text>
          <Text style={styles.statLabel}>Avg Score</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {sessions.reduce((sum: number, s: any) => sum + s.repCount, 0)}
          </Text>
          <Text style={styles.statLabel}>Total Reps</Text>
        </View>
      </View>

      {/* Developer: Pose Detection Test */}
      {onNavigateToPoseTest && (
        <View style={styles.devSection}>
          <TouchableOpacity
            style={styles.devButton}
            onPress={onNavigateToPoseTest}
          >
            <Text style={styles.devButtonIcon}>🧪</Text>
            <Text style={styles.devButtonText}>Test Pose Detection</Text>
            <Text style={styles.devButtonSubtext}>Developer Tools</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Available Exercises */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Available Exercises</Text>
        {exercisesLoading ? (
          <ActivityIndicator size="large" color="#143055" />
        ) : (
          exercises.map((exercise: any) => (
            <TouchableOpacity
              key={exercise.id}
              style={styles.exerciseCard}
              onPress={() => onNavigateToExercise(exercise.id)}
            >
              <View style={styles.exerciseIcon}>
                <Text style={styles.exerciseIconText}>🏋️</Text>
              </View>
              <View style={styles.exerciseInfo}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseDescription} numberOfLines={2}>
                  {exercise.description}
                </Text>
              </View>
              <Text style={styles.exerciseArrow}>→</Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Recent Sessions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Sessions</Text>
          <TouchableOpacity onPress={onNavigateToSessions}>
            <Text style={styles.viewAllButton}>View All</Text>
          </TouchableOpacity>
        </View>
        {sessionsLoading ? (
          <ActivityIndicator size="large" color="#143055" />
        ) : recentSessions.length > 0 ? (
          recentSessions.map((session: any) => (
            <View key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <Text style={styles.sessionDate}>
                  {new Date(session.performedAt).toLocaleDateString()}
                </Text>
                <View style={styles.scoreContainer}>
                  <Text style={styles.scoreLabel}>Score:</Text>
                  <Text style={styles.scoreValue}>
                    {Math.round(session.averageFormScore)}
                  </Text>
                </View>
              </View>
              <Text style={styles.sessionReps}>{session.repCount} reps</Text>
              {session.feedback && session.feedback.length > 0 && (
                <Text style={styles.sessionFeedback} numberOfLines={2}>
                  {session.feedback[0]}
                </Text>
              )}
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No sessions yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Start your first exercise to track progress
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingTop: 48,
    backgroundColor: '#fff',
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#143055',
  },
  subGreeting: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#143055',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#143055',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#ddd',
  },
  section: {
    padding: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#143055',
    marginBottom: 16,
  },
  viewAllButton: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
  exerciseCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  exerciseIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  exerciseIconText: {
    fontSize: 28,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#143055',
    marginBottom: 4,
  },
  exerciseDescription: {
    fontSize: 14,
    color: '#666',
  },
  exerciseArrow: {
    fontSize: 24,
    color: '#143055',
  },
  sessionCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sessionDate: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 4,
  },
  scoreValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#143055',
  },
  sessionReps: {
    fontSize: 16,
    color: '#143055',
    fontWeight: '500',
    marginBottom: 8,
  },
  sessionFeedback: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  devSection: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  devButton: {
    backgroundColor: '#FFF3CD',
    borderWidth: 2,
    borderColor: '#FFC107',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  devButtonIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  devButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 4,
  },
  devButtonSubtext: {
    fontSize: 12,
    color: '#856404',
    opacity: 0.7,
  },
});

