import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

export interface FormFeedback {
  type: 'success' | 'warning' | 'error';
  message: string;
}

interface FormFeedbackPanelProps {
  feedback: FormFeedback[];
  repCount?: number;
  formScore?: number;
}

export const FormFeedbackPanel: React.FC<FormFeedbackPanelProps> = ({
  feedback,
  repCount = 0,
  formScore,
}) => {
  const getStatusColor = () => {
    if (!formScore) return '#999';
    if (formScore >= 80) return '#4CAF50'; // Green
    if (formScore >= 60) return '#FF9800'; // Orange
    return '#F44336'; // Red
  };

  const getStatusText = () => {
    if (!formScore) return 'Detecting...';
    if (formScore >= 80) return 'Great Form! ✓';
    if (formScore >= 60) return 'Good - Minor Adjustments';
    return 'Needs Improvement';
  };

  return (
    <View style={styles.container}>
      {/* Rep Counter */}
      <View style={styles.repCounter}>
        <Text style={styles.repCountText}>{repCount}</Text>
        <Text style={styles.repLabel}>Reps</Text>
      </View>

      {/* Form Score */}
      {formScore !== undefined && (
        <View style={styles.scoreContainer}>
          <View style={styles.scoreBar}>
            <View
              style={[
                styles.scoreBarFill,
                {
                  width: `${formScore}%`,
                  backgroundColor: getStatusColor(),
                },
              ]}
            />
          </View>
          <Text style={[styles.scoreText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
        </View>
      )}

      {/* Feedback Messages */}
      <ScrollView style={styles.feedbackList} showsVerticalScrollIndicator={false}>
        {feedback.length === 0 ? (
          <Text style={styles.noFeedbackText}>Stand in frame to begin</Text>
        ) : (
          feedback.map((item, index) => (
            <View
              key={index}
              style={[
                styles.feedbackItem,
                item.type === 'success' && styles.feedbackSuccess,
                item.type === 'warning' && styles.feedbackWarning,
                item.type === 'error' && styles.feedbackError,
              ]}
            >
              <Text
                style={[
                  styles.feedbackIcon,
                  item.type === 'success' && styles.iconSuccess,
                  item.type === 'warning' && styles.iconWarning,
                  item.type === 'error' && styles.iconError,
                ]}
              >
                {item.type === 'success' ? '✓' : item.type === 'warning' ? '!' : '✗'}
              </Text>
              <Text style={styles.feedbackText}>{item.message}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  repCounter: {
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
  },
  repCountText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  repLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  scoreContainer: {
    marginBottom: 16,
  },
  scoreBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  feedbackList: {
    flex: 1,
  },
  noFeedbackText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    marginTop: 20,
  },
  feedbackItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  feedbackSuccess: {
    backgroundColor: '#E8F5E9',
  },
  feedbackWarning: {
    backgroundColor: '#FFF3E0',
  },
  feedbackError: {
    backgroundColor: '#FFEBEE',
  },
  feedbackIcon: {
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 8,
    marginTop: 2,
  },
  iconSuccess: {
    color: '#4CAF50',
  },
  iconWarning: {
    color: '#FF9800',
  },
  iconError: {
    color: '#F44336',
  },
  feedbackText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
});

