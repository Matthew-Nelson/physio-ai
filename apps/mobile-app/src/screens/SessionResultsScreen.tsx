import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { SkeletonOverlay, Keypoint } from '../components/SkeletonOverlay';
import { CameraFrame } from '../services/CameraService';

// Backend analysis response types
interface PoseDataPerFrame {
  frameIndex: number;
  timestamp: number;
  keypoints: Keypoint[];
  angles: {
    left_knee: number;
    right_knee: number;
    left_hip: number;
    right_hip: number;
    back: number;
  };
  originalWidth: number;
  originalHeight: number;
}

interface RepAnalysis {
  repNumber: number;
  startFrame: number;
  endFrame: number;
  score: number;
  feedback: string[];
  keyFrame: number; // Best frame to show (e.g., bottom of squat)
}

interface AnalysisResult {
  sessionId: string;
  overallScore: number;
  frames: PoseDataPerFrame[];
  reps: RepAnalysis[];
  trends: string[];
  recommendations: string[];
}

interface SessionResultsScreenProps {
  frames: CameraFrame[];       // Original frames stored locally
  analysisResult: AnalysisResult; // From backend
  exerciseName: string;
  onBack: () => void;
  onContinue: () => void;
}

export const SessionResultsScreen: React.FC<SessionResultsScreenProps> = ({
  frames,
  analysisResult,
  exerciseName,
  onBack,
  onContinue,
}) => {
  const { overallScore, reps, trends, recommendations } = analysisResult;

  // Get score color based on value
  const getScoreColor = (score: number) => {
    if (score >= 80) return '#34C759'; // Green
    if (score >= 60) return '#FF9500'; // Orange
    return '#FF3B30'; // Red
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Session Results</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Overall Score */}
        <View style={styles.overallSection}>
          <Text style={styles.exerciseName}>{exerciseName}</Text>
          <View
            style={[
              styles.scoreCircle,
              { borderColor: getScoreColor(overallScore) },
            ]}
          >
            <Text
              style={[styles.scoreText, { color: getScoreColor(overallScore) }]}
            >
              {overallScore}%
            </Text>
            <Text style={styles.scoreLabel}>Overall Score</Text>
          </View>
          <Text style={styles.repsCompleted}>{reps.length} Reps Completed</Text>
        </View>

        {/* Rep-by-Rep Analysis */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rep Analysis</Text>
          {reps.map((rep) => {
            const frame = frames[rep.keyFrame];
            const poseData = analysisResult.frames[rep.keyFrame];

            return (
              <View key={rep.repNumber} style={styles.repCard}>
                {/* Rep Header */}
                <View style={styles.repHeader}>
                  <Text style={styles.repNumber}>Rep {rep.repNumber}</Text>
                  <Text
                    style={[
                      styles.repScore,
                      { color: getScoreColor(rep.score) },
                    ]}
                  >
                    {rep.score}%
                  </Text>
                </View>

                {/* Image with Skeleton Overlay */}
                <View style={styles.imageContainer}>
                  <Image
                    source={
                      typeof frame.uri === 'number'
                        ? frame.uri
                        : { uri: frame.uri }
                    }
                    style={styles.image}
                    resizeMode="cover"
                  />
                  {poseData && (
                    <SkeletonOverlay
                      keypoints={poseData.keypoints}
                      imageWidth={300}
                      imageHeight={400}
                      originalWidth={poseData.originalWidth}
                      originalHeight={poseData.originalHeight}
                      color={getScoreColor(rep.score)}
                    />
                  )}
                </View>

                {/* Feedback */}
                <View style={styles.feedbackContainer}>
                  {rep.feedback.map((fb, index) => (
                    <View key={index} style={styles.feedbackItem}>
                      <Text style={styles.feedbackBullet}>•</Text>
                      <Text style={styles.feedbackText}>{fb}</Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>

        {/* Trends & Insights */}
        {trends.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trends</Text>
            {trends.map((trend, index) => (
              <View key={index} style={styles.insightCard}>
                <Text style={styles.insightText}>{trend}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recommendations</Text>
            {recommendations.map((rec, index) => (
              <View key={index} style={styles.recommendationCard}>
                <Text style={styles.recommendationIcon}>💡</Text>
                <Text style={styles.recommendationText}>{rec}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Continue Button */}
        <TouchableOpacity style={styles.continueButton} onPress={onContinue}>
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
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
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  placeholder: {
    width: 60,
  },
  scrollView: {
    flex: 1,
  },
  overallSection: {
    backgroundColor: '#fff',
    padding: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  exerciseName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreText: {
    fontSize: 36,
    fontWeight: '700',
  },
  scoreLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  repsCompleted: {
    fontSize: 16,
    color: '#666',
  },
  section: {
    marginTop: 16,
    backgroundColor: '#fff',
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  repCard: {
    marginBottom: 24,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  repHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  repNumber: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  repScore: {
    fontSize: 20,
    fontWeight: '700',
  },
  imageContainer: {
    width: '100%',
    height: 400,
    backgroundColor: '#000',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  feedbackContainer: {
    padding: 12,
  },
  feedbackItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  feedbackBullet: {
    fontSize: 16,
    color: '#666',
    marginRight: 8,
    marginTop: 2,
  },
  feedbackText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  insightCard: {
    padding: 12,
    backgroundColor: '#f0f8ff',
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  insightText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  recommendationCard: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#fff8e1',
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  recommendationIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  recommendationText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  continueButton: {
    margin: 16,
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});

