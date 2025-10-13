import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { poseDetectionService, Pose } from '../services/poseDetectionService';
import { calculateKneeAngle, calculateHipAngle, calculateBackAngle, validateSquatForm } from '../utils/angleCalculations';
import { SkeletonOverlay } from '../components/SkeletonOverlay';

// Test images
const TEST_IMAGES = [
  {
    name: 'Standing Position',
    path: require('../../assets/test-poses/squat-standing-side.jpeg'),
    description: 'Starting position - should show good posture',
  },
  {
    name: 'Good Form Bottom',
    path: require('../../assets/test-poses/squat-bottom-good-side.jpeg'),
    description: 'Perfect squat - knees aligned, good depth',
  },
  {
    name: 'Mid Descent',
    path: require('../../assets/test-poses/squat-mid-descent-side.jpeg'),
    description: 'Halfway down - progressive movement',
  },
  {
    name: 'Too Shallow',
    path: require('../../assets/test-poses/squat-shallow-side.jpeg'),
    description: 'Form error: not deep enough',
  },
  {
    name: 'Knees Forward',
    path: require('../../assets/test-poses/squat-knees-forward-side.jpg'),
    description: 'Form error: knees past toes',
  },
  {
    name: 'Rounded Back',
    path: require('../../assets/test-poses/squat-back-rounded-side.jpg'),
    description: 'Form error: poor back posture',
  },
];

interface TestResult {
  image: any;
  name: string;
  pose: Pose | null;
  kneeAngle: number | null;
  hipAngle: number | null;
  backAngle: number | null;
  feedback: string[];
  error?: string;
}

export const PoseDetectionTestScreen = ({ onBack }: { onBack: () => void }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);

  useEffect(() => {
    initializePoseDetection();
  }, []);

  const initializePoseDetection = async () => {
    try {
      setIsLoading(true);
      await poseDetectionService.initialize();
      setIsInitialized(true);
    } catch (error) {
      console.error('Failed to initialize pose detection:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runTest = async (index: number) => {
    const testImage = TEST_IMAGES[index];
    setIsLoading(true);

    try {
      // Detect pose from image
      const pose = await poseDetectionService.detectPoseFromImage(testImage.path);

      if (!pose || pose.keypoints.length === 0) {
        setTestResults(prev => [...prev, {
          image: testImage.path,
          name: testImage.name,
          pose: null,
          kneeAngle: null,
          hipAngle: null,
          backAngle: null,
          feedback: ['No pose detected'],
          error: 'Failed to detect pose in image',
        }]);
        return;
      }

      // Extract keypoints for angle calculations
      const squatKeypoints = poseDetectionService.getSquatKeypoints(pose);

      if (!squatKeypoints) {
        setTestResults(prev => [...prev, {
          image: testImage.path,
          name: testImage.name,
          pose,
          kneeAngle: null,
          hipAngle: null,
          backAngle: null,
          feedback: ['Could not detect all required keypoints for squat analysis'],
          error: 'Insufficient keypoint confidence',
        }]);
        return;
      }

      // Calculate angles
      const kneeAngle = calculateKneeAngle(
        squatKeypoints.leftHip,
        squatKeypoints.leftKnee,
        squatKeypoints.leftAnkle
      );

      const hipAngle = calculateHipAngle(
        squatKeypoints.leftShoulder,
        squatKeypoints.leftHip,
        squatKeypoints.leftKnee
      );

      const backAngle = calculateBackAngle(
        squatKeypoints.leftShoulder,
        squatKeypoints.leftHip
      );

      // Validate form
      const formValidation = validateSquatForm(kneeAngle, hipAngle, backAngle);

      const result: TestResult = {
        image: testImage.path,
        name: testImage.name,
        pose,
        kneeAngle,
        hipAngle,
        backAngle,
        feedback: formValidation.feedback,
      };

      setTestResults(prev => [...prev, result]);
      setSelectedResult(result);
    } catch (error: any) {
      console.error(`Test failed for ${testImage.name}:`, error);
      setTestResults(prev => [...prev, {
        image: testImage.path,
        name: testImage.name,
        pose: null,
        kneeAngle: null,
        hipAngle: null,
        backAngle: null,
        feedback: [],
        error: error.message || 'Unknown error',
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const runAllTests = async () => {
    setTestResults([]);
    setSelectedResult(null);

    for (let i = 0; i < TEST_IMAGES.length; i++) {
      setCurrentTestIndex(i);
      await runTest(i);
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  };

  if (!isInitialized) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Pose Detection Test</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Initializing TensorFlow.js and PoseNet...</Text>
          <Text style={styles.loadingSubtext}>This may take 10-15 seconds</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Pose Detection Test</Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={runAllTests}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Testing...' : 'Run All Tests'}
          </Text>
        </TouchableOpacity>

        {isLoading && (
          <View style={styles.progressContainer}>
            <ActivityIndicator size="small" color="#007AFF" />
            <Text style={styles.progressText}>
              Testing: {TEST_IMAGES[currentTestIndex]?.name}
            </Text>
          </View>
        )}
      </View>

      {testResults.length > 0 && (
        <View style={styles.resultsSection}>
          <Text style={styles.sectionTitle}>Test Results ({testResults.length}/{TEST_IMAGES.length})</Text>

          {testResults.map((result, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.resultCard,
                selectedResult === result && styles.resultCardSelected,
              ]}
              onPress={() => setSelectedResult(result)}
            >
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>{result.name}</Text>
                <Text style={result.error ? styles.resultStatusError : styles.resultStatusSuccess}>
                  {result.error ? '❌' : '✅'}
                </Text>
              </View>

              {result.error && (
                <Text style={styles.errorText}>{result.error}</Text>
              )}

              {!result.error && (
                <View style={styles.resultAngles}>
                  <Text style={styles.angleText}>Knee: {result.kneeAngle?.toFixed(1)}°</Text>
                  <Text style={styles.angleText}>Hip: {result.hipAngle?.toFixed(1)}°</Text>
                  <Text style={styles.angleText}>Back: {result.backAngle?.toFixed(1)}°</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {selectedResult && !selectedResult.error && (
        <View style={styles.detailSection}>
          <Text style={styles.sectionTitle}>Detailed View: {selectedResult.name}</Text>

          <View style={styles.imageContainer}>
            <Image source={selectedResult.image} style={styles.image} resizeMode="contain" />
            {selectedResult.pose && (
              <SkeletonOverlay
                pose={selectedResult.pose}
                imageWidth={300}
                imageHeight={400}
              />
            )}
          </View>

          <View style={styles.metricsContainer}>
            <Text style={styles.metricsTitle}>Joint Angles</Text>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>Knee Angle:</Text>
              <Text style={styles.metricValue}>{selectedResult.kneeAngle?.toFixed(1)}°</Text>
              <Text style={styles.metricRange}>(Target: 80-100°)</Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>Hip Angle:</Text>
              <Text style={styles.metricValue}>{selectedResult.hipAngle?.toFixed(1)}°</Text>
              <Text style={styles.metricRange}>(Target: 70-110°)</Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>Back Angle:</Text>
              <Text style={styles.metricValue}>{selectedResult.backAngle?.toFixed(1)}°</Text>
              <Text style={styles.metricRange}>(Target: 70-110°)</Text>
            </View>
          </View>

          <View style={styles.feedbackContainer}>
            <Text style={styles.feedbackTitle}>Form Feedback</Text>
            {selectedResult.feedback.map((item, index) => (
              <View key={index} style={styles.feedbackItem}>
                <Text style={styles.feedbackBullet}>•</Text>
                <Text style={styles.feedbackText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Testing pose detection with {TEST_IMAGES.length} sample images
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#007AFF',
    padding: 20,
    paddingTop: 60,
  },
  backButton: {
    marginBottom: 10,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#333',
  },
  loadingSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  controls: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    justifyContent: 'center',
  },
  progressText: {
    marginLeft: 8,
    color: '#666',
  },
  resultsSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  resultCardSelected: {
    borderColor: '#007AFF',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  resultStatusSuccess: {
    fontSize: 20,
  },
  resultStatusError: {
    fontSize: 20,
  },
  resultAngles: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  angleText: {
    fontSize: 14,
    color: '#666',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
  },
  detailSection: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    marginTop: 12,
  },
  imageContainer: {
    height: 400,
    backgroundColor: '#000',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 20,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  metricsContainer: {
    marginBottom: 20,
  },
  metricsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  metricLabel: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginRight: 8,
  },
  metricRange: {
    fontSize: 12,
    color: '#999',
  },
  feedbackContainer: {
    backgroundColor: '#F8F8F8',
    padding: 16,
    borderRadius: 8,
  },
  feedbackTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  feedbackItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  feedbackBullet: {
    marginRight: 8,
    color: '#007AFF',
    fontSize: 16,
  },
  feedbackText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
  },
});

