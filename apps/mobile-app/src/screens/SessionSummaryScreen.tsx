import React from 'react';
import { SessionResultsScreen } from './SessionResultsScreen';

interface SessionSummaryScreenProps {
  sessionData: {
    exerciseName: string;
    repCount: number;
    averageFormScore: number;
    feedback: string[];
    duration: number; // in seconds
    keyframeMoments?: Array<{
      timestamp: number;
      frameImage: string;
      frameWidth: number;
      frameHeight: number;
      keypoints: Array<{ x: number; y: number; z: number; visibility: number }>;
      momentType: string;
      formScore: number;
      feedback: string[];
    }>;
  };
  onContinue: () => void;
}

/**
 * SessionSummaryScreen - Wrapper component
 * Delegates to SessionResultsScreen for skeleton overlay visualization
 */
export const SessionSummaryScreen: React.FC<SessionSummaryScreenProps> = ({
  sessionData,
  onContinue,
}) => {
  // Dummy onBack handler (not used in summary flow)
  const handleBack = () => {
    onContinue();
  };

  return (
    <SessionResultsScreen
      sessionData={sessionData}
      onBack={handleBack}
      onContinue={onContinue}
    />
  );
};

