import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SkeletonOverlay, Keypoint } from '../components/SkeletonOverlay';

// Keyframe moment from backend (video analysis)
interface KeyframeMoment {
  timestamp: number;
  frameImage: string; // Base64 JPEG
  frameWidth: number;  // Actual pixel width from ML service
  frameHeight: number; // Actual pixel height from ML service
  keypoints: Keypoint[];
  momentType: 'REP_START' | 'REP_BOTTOM' | 'REP_TOP';
  formScore: number;
  feedback: string[];
}

// Session data from backend
interface SessionData {
  exerciseName: string;
  repCount: number;
  averageFormScore: number;
  feedback: string[];
  duration: number;
  keyframeMoments?: KeyframeMoment[];
}

interface SessionResultsScreenProps {
  sessionData: SessionData;
  onBack: () => void;
  onContinue: () => void;
}

export const SessionResultsScreen: React.FC<SessionResultsScreenProps> = ({
  sessionData,
  onBack,
  onContinue,
}) => {
  const {
    exerciseName,
    repCount,
    averageFormScore,
    feedback,
    keyframeMoments = [],
  } = sessionData;

  const screenWidth = Dimensions.get('window').width;
  const imageWidth = screenWidth - 32; // Account for padding
  const imageHeight = (imageWidth * 4) / 3; // 4:3 aspect ratio

  // Get score color based on value
  const getScoreColor = (score: number) => {
    if (score >= 80) return '#34C759'; // Green
    if (score >= 60) return '#FF9500'; // Orange
    return '#FF3B30'; // Red
  };

  // Get moment type label
  const getMomentLabel = (type: string) => {
    switch (type) {
      case 'REP_START':
        return '🔵 Start';
      case 'REP_BOTTOM':
        return '🔴 Bottom';
      case 'REP_TOP':
        return '🟢 Top';
      default:
        return type;
    }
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
              { borderColor: getScoreColor(averageFormScore) },
            ]}
          >
            <Text
              style={[
                styles.scoreText,
                { color: getScoreColor(averageFormScore) },
              ]}
            >
              {Math.round(averageFormScore)}
            </Text>
            <Text style={styles.scoreLabel}>Overall Score</Text>
          </View>
          <Text style={styles.repsCompleted}>{repCount} Reps Completed</Text>
        </View>

        {/* Overall Feedback */}
        {feedback && feedback.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Summary Feedback</Text>
            {feedback.map((fb, index) => (
              <View key={index} style={styles.feedbackItem}>
                <Text style={styles.feedbackBullet}>•</Text>
                <Text style={styles.feedbackText}>{fb}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Keyframe Moments - TESTING: Show only first one */}
        {keyframeMoments && keyframeMoments.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Keyframe Test (showing 1/{keyframeMoments.length})
            </Text>
            {(() => {
              const moment = keyframeMoments.find(m => m !== null); // Find first non-null keyframe

              if (!moment) {
                return (
                  <View style={{ padding: 20, backgroundColor: '#ffebee' }}>
                    <Text style={{ color: '#c62828', fontSize: 16, fontWeight: '600' }}>
                      ⚠️ No valid keyframe moments received
                    </Text>
                    <Text style={{ color: '#666', fontSize: 14, marginTop: 8 }}>
                      Backend may need to be restarted. Check console logs.
                    </Text>
                  </View>
                );
              }
              const debugInfo = {
                keypointsCount: moment.keypoints?.length || 0,
                firstKeypoint: moment.keypoints?.[0] || null,
                timestamp: moment.timestamp,
                momentType: moment.momentType,
              };

              console.log('🔍 [DEBUG] Keyframe moment:', debugInfo);
              console.log('🔍 [DEBUG] Image URI length:', moment.frameImage?.length || 0);
              console.log('🔍 [DEBUG] Display dimensions:', { imageWidth, imageHeight });

              return (
                <View key={0} style={styles.keyframeCard}>
                  {/* Moment Header */}
                  <View style={styles.momentHeader}>
                    <Text style={styles.momentLabel}>
                      {getMomentLabel(moment.momentType)}
                    </Text>
                    <Text style={styles.momentTime}>
                      {moment.timestamp.toFixed(1)}s
                    </Text>
                    <Text
                      style={[
                        styles.momentScore,
                        { color: getScoreColor(moment.formScore) },
                      ]}
                    >
                      {Math.round(moment.formScore)}
                    </Text>
                  </View>

                  {/* Debug Info */}
                  <View style={{ padding: 12, backgroundColor: '#f0f0f0' }}>
                    <Text style={{ fontSize: 12, fontFamily: 'monospace' }}>
                      📊 Keypoints: {moment.keypoints?.length || 0}
                    </Text>
                    <Text style={{ fontSize: 12, fontFamily: 'monospace' }}>
                      🖼️ Image: {moment.frameImage ? `${(moment.frameImage.length / 1024).toFixed(1)} KB` : 'N/A'}
                    </Text>
                    <Text style={{ fontSize: 12, fontFamily: 'monospace' }}>
                      📐 Frame: {moment.frameWidth} x {moment.frameHeight}
                    </Text>
                    <Text style={{ fontSize: 12, fontFamily: 'monospace' }}>
                      📱 Display: {imageWidth} x {imageHeight}
                    </Text>
                    {moment.keypoints?.[0] && (
                      <Text style={{ fontSize: 12, fontFamily: 'monospace' }}>
                        🎯 Sample KP: ({moment.keypoints[0].x.toFixed(1)}, {moment.keypoints[0].y.toFixed(1)})
                      </Text>
                    )}
                  </View>

                  {/* Image with Skeleton Overlay */}
                  <View
                    style={[
                      styles.imageContainer,
                      { width: imageWidth, height: imageHeight },
                    ]}
                  >
                    <Image
                      source={{ uri: `data:image/jpeg;base64,${moment.frameImage}` }}
                      style={styles.image}
                      resizeMode="contain"
                      onLoad={(e) => {
                        console.log('✅ [DEBUG] Image loaded:', e.nativeEvent);
                      }}
                      onError={(e) => {
                        console.error('❌ [DEBUG] Image load error:', e.nativeEvent.error);
                      }}
                    />
                    {moment.keypoints && moment.keypoints.length > 0 && (
                      <SkeletonOverlay
                        keypoints={moment.keypoints.map((kp, index) => {
                          // MediaPipe Pose has 33 landmarks in specific order
                          const landmarkNames = [
                            'nose', 'left_eye_inner', 'left_eye', 'left_eye_outer',
                            'right_eye_inner', 'right_eye', 'right_eye_outer',
                            'left_ear', 'right_ear', 'mouth_left', 'mouth_right',
                            'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
                            'left_wrist', 'right_wrist', 'left_pinky', 'right_pinky',
                            'left_index', 'right_index', 'left_thumb', 'right_thumb',
                            'left_hip', 'right_hip', 'left_knee', 'right_knee',
                            'left_ankle', 'right_ankle', 'left_heel', 'right_heel',
                            'left_foot_index', 'right_foot_index'
                          ];

                          return {
                            name: landmarkNames[index] || `point_${index}`,
                            x: kp.x,  // Already in pixels from ML service
                            y: kp.y,  // Already in pixels from ML service
                            z: kp.z || 0,
                            confidence: kp.visibility || 0,
                          };
                        })}
                        imageWidth={imageWidth}
                        imageHeight={imageHeight}
                        originalWidth={moment.frameWidth}   // Use actual frame dimensions
                        originalHeight={moment.frameHeight} // Use actual frame dimensions
                        color={getScoreColor(moment.formScore)}
                      />
                    )}
                  </View>

                  {/* Moment Feedback */}
                  {moment.feedback && moment.feedback.length > 0 && (
                    <View style={styles.feedbackContainer}>
                      {moment.feedback.map((fb, fbIndex) => (
                        <View key={fbIndex} style={styles.feedbackItem}>
                          <Text style={styles.feedbackBullet}>•</Text>
                          <Text style={styles.feedbackText}>{fb}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })()}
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
  keyframeCard: {
    marginBottom: 24,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  momentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  momentLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  momentTime: {
    fontSize: 14,
    color: '#666',
    marginRight: 12,
  },
  momentScore: {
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

