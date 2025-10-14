import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery } from '@apollo/client';
import { GET_SESSION } from '../lib/queries';
import { SessionResultsScreen } from './SessionResultsScreen';

interface SessionDetailScreenProps {
  sessionId: string;
  onBack: () => void;
}

export const SessionDetailScreen: React.FC<SessionDetailScreenProps> = ({
  sessionId,
  onBack,
}) => {
  const { data, loading, error } = useQuery(GET_SESSION, {
    variables: { id: sessionId },
  });

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading session details...</Text>
      </View>
    );
  }

  if (error || !data?.session) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Failed to load session</Text>
        <Text style={styles.errorDetail}>{error?.message || 'Session not found'}</Text>
      </View>
    );
  }

  const session = data.session;

  // Map session data to SessionResultsScreen format
  const sessionData = {
    exerciseName: `Exercise #${session.exerciseId}`, // TODO: Get exercise name from exercise query
    repCount: session.repCount,
    averageFormScore: session.averageFormScore,
    feedback: session.feedback || [],
    duration: session.duration || 0,
    keyframeMoments: session.keyframeMoments || [],
  };

  return (
    <SessionResultsScreen
      sessionData={sessionData}
      onBack={onBack}
      onContinue={onBack} // Same as back for detail view
    />
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F44336',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorDetail: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

