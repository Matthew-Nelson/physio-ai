import React, { useState, useEffect } from 'react';
import { SafeAreaView, StyleSheet, StatusBar, ActivityIndicator, View, Text, TouchableOpacity } from 'react-native';
import { ApolloProvider } from '@apollo/client';
import { apolloClient } from '../lib/apollo-client';
import { AuthProvider, useAuth } from '../lib/auth-context';
import { LoginScreen } from '../screens/LoginScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ExerciseDetailScreen } from '../screens/ExerciseDetailScreen';
import { ExerciseSessionScreen } from '../screens/ExerciseSessionScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SessionSummaryScreen } from '../screens/SessionSummaryScreen';
import { SessionHistoryScreen } from '../screens/SessionHistoryScreen';
import { PoseDetectionTestScreen } from '../screens/PoseDetectionTestScreen';

// Screen types for navigation
type Screen =
  | { type: 'home' }
  | { type: 'exercise-detail'; exerciseId: string }
  | { type: 'exercise-session'; exerciseId: string }
  | { type: 'profile' }
  | { type: 'sessions' }
  | { type: 'session-summary'; sessionData: SessionData }
  | { type: 'session-detail'; sessionId: string }
  | { type: 'pose-test' };

// Session data type for summary screen
type SessionData = {
  exerciseName: string;
  repCount: number;
  averageFormScore: number;
  feedback: string[];
  duration: number;
};

// Main app content with navigation
const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<Screen>({ type: 'home' });

  // Reset to home screen when user logs in
  useEffect(() => {
    if (isAuthenticated) {
      setCurrentScreen({ type: 'home' });
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#143055" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  // Navigation handlers
  const navigateToHome = () => setCurrentScreen({ type: 'home' });
  const navigateToExercise = (exerciseId: string) =>
    setCurrentScreen({ type: 'exercise-detail', exerciseId });
  const navigateToSession = (exerciseId: string) =>
    setCurrentScreen({ type: 'exercise-session', exerciseId });
  const navigateToProfile = () => setCurrentScreen({ type: 'profile' });
  const navigateToSessions = () => setCurrentScreen({ type: 'sessions' });
  const navigateToSessionSummary = (sessionData: SessionData) =>
    setCurrentScreen({ type: 'session-summary', sessionData });
  const navigateToSessionDetail = (sessionId: string) =>
    setCurrentScreen({ type: 'session-detail', sessionId });
  const navigateToPoseTest = () => setCurrentScreen({ type: 'pose-test' });

  // Render current screen
  const renderScreen = () => {
    switch (currentScreen.type) {
      case 'home':
        return (
          <HomeScreen
            onNavigateToExercise={navigateToExercise}
            onNavigateToSessions={navigateToSessions}
            onNavigateToProfile={navigateToProfile}
            onNavigateToPoseTest={navigateToPoseTest}
          />
        );
      case 'exercise-detail':
        return (
          <ExerciseDetailScreen
            exerciseId={currentScreen.exerciseId}
            onStartExercise={() => navigateToSession(currentScreen.exerciseId)}
            onBack={navigateToHome}
          />
        );
      case 'exercise-session':
        return (
          <ExerciseSessionScreen
            exerciseId={currentScreen.exerciseId}
            onComplete={(sessionData) => navigateToSessionSummary(sessionData)}
            onCancel={navigateToHome}
          />
        );
      case 'profile':
        return <ProfileScreen onBack={navigateToHome} />;
      case 'sessions':
        return (
          <SessionHistoryScreen
            onBack={navigateToHome}
            onViewSession={navigateToSessionDetail}
          />
        );
      case 'session-summary':
        return (
          <SessionSummaryScreen
            sessionData={currentScreen.sessionData}
            onContinue={navigateToHome}
          />
        );
      case 'session-detail':
        return (
          <View style={styles.placeholderScreen}>
            <TouchableOpacity style={styles.backButtonPlaceholder} onPress={navigateToSessions}>
              <Text style={styles.backButtonPlaceholderText}>← Back to Sessions</Text>
            </TouchableOpacity>
            <Text style={styles.placeholderText}>Session Detail</Text>
            <Text style={styles.placeholderSubtext}>ID: {currentScreen.sessionId}</Text>
            <Text style={styles.placeholderSubtext}>(Coming soon)</Text>
          </View>
        );
      case 'pose-test':
        return <PoseDetectionTestScreen onBack={navigateToHome} />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      {renderScreen()}
    </SafeAreaView>
  );
};

// Main App export with providers
export const App = () => {
  return (
    <ApolloProvider client={apolloClient}>
      <AuthProvider apolloClient={apolloClient}>
        <AppContent />
      </AuthProvider>
    </ApolloProvider>
  );
};

export default App;

// Styles for the app
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  placeholderScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  placeholderSubtext: {
    fontSize: 16,
    color: '#666',
  },
  backButtonPlaceholder: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 12,
    zIndex: 10,
  },
  backButtonPlaceholderText: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: '600',
  },
});
