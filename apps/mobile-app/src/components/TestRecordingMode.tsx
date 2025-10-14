import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';

/**
 * Test Recording Mode
 *
 * This component provides a way to test the recording workflow locally
 * without needing to deploy to a physical device.
 *
 * Usage:
 * 1. Record exercise videos on your iPhone
 * 2. Extract frames using ffmpeg
 * 3. Place frames in assets/test-videos/[exercise-name]/
 * 4. Use this component to simulate recording
 */

interface TestRecordingModeProps {
  onUseTestRecording: () => void;
  onUseRealCamera: () => void;
}

export const TestRecordingMode: React.FC<TestRecordingModeProps> = ({
  onUseTestRecording,
  onUseRealCamera,
}) => {
  const [isSimulator, setIsSimulator] = useState(false);

  useEffect(() => {
    // Detect if running on simulator
    // On simulator, Platform.OS === 'ios' but isDevice === false
    import('expo-constants').then((Constants) => {
      setIsSimulator(!Constants.default.isDevice);
    });
  }, []);

  if (!isSimulator) {
    // On real device, skip this screen
    onUseRealCamera();
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Development Mode</Text>
      <Text style={styles.subtitle}>
        You're running on the iOS Simulator
      </Text>

      <View style={styles.optionsContainer}>
        {/* Option 1: Test Recording */}
        <TouchableOpacity
          style={styles.optionCard}
          onPress={onUseTestRecording}
        >
          <Text style={styles.optionIcon}>🎬</Text>
          <Text style={styles.optionTitle}>Test Recording</Text>
          <Text style={styles.optionDescription}>
            Use pre-recorded video frames to test the complete workflow
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Recommended</Text>
          </View>
        </TouchableOpacity>

        {/* Option 2: Mock Camera */}
        <TouchableOpacity
          style={[styles.optionCard, styles.optionCardSecondary]}
          onPress={onUseRealCamera}
        >
          <Text style={styles.optionIcon}>📸</Text>
          <Text style={styles.optionTitle}>Mock Camera</Text>
          <Text style={styles.optionDescription}>
            Cycles through test images (limited functionality)
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>
        💡 Tip: Use "Test Recording" to test the full upload → analyze → results flow
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
  },
  optionsContainer: {
    gap: 16,
  },
  optionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    borderWidth: 2,
    borderColor: '#007AFF',
    position: 'relative',
  },
  optionCardSecondary: {
    borderColor: '#e0e0e0',
  },
  optionIcon: {
    fontSize: 48,
    textAlign: 'center',
    marginBottom: 12,
  },
  optionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    textAlign: 'center',
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#34C759',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  hint: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 20,
  },
});

