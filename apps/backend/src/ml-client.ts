/**
 * ML Service Client
 * Handles communication with the Python ML service for pose analysis
 */

interface AnalyzeRequest {
  frames: string[]; // Base64 encoded images
  exercise_type: string;
  rep_count: number;
}

interface KeypointData {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

interface FrameAnalysis {
  frame_number: number;
  timestamp: number;
  keypoints: KeypointData[];
  angles: {
    left_knee: number;
    right_knee: number;
    left_hip: number;
    right_hip: number;
    back: number;
  };
  score: number;
  feedback: string[];
}

interface RepAnalysis {
  rep_number: number;
  start_frame: number;
  end_frame: number;
  depth_score: number;
  tempo_score: number;
  symmetry_score: number;
  overall_score: number;
  depth_feedback: string;
  tempo_feedback: string;
  symmetry_feedback: string;
  min_knee_angle: number;
  descent_time: number;
  ascent_time: number;
}

interface AnalyzeResponse {
  session_id: string;
  overall_score: number;
  detected_reps: number;
  user_reported_reps: number;
  frame_analyses: FrameAnalysis[];
  rep_analyses: RepAnalysis[];
  summary_feedback: string[];
}

interface VideoAnalyzeRequest {
  video_data: string; // Base64 encoded video
  exercise_type: string;
  duration: number;
}

interface KeyframeMoment {
  timestamp: number;
  frame_image: string; // Base64 JPEG
  frame_width?: number;
  frame_height?: number;
  keypoints: KeypointData[];
  moment_type: 'REP_START' | 'REP_BOTTOM' | 'REP_TOP';
  form_score: number;
  feedback: string[];
}

interface VideoAnalyzeResponse {
  detected_reps: number;
  overall_score: number;
  summary_feedback: string[];
  keyframe_moments: KeyframeMoment[];
}

export class MLServiceClient {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    // Use environment variable or default
    this.baseUrl = baseUrl || process.env.ML_SERVICE_URL || 'http://localhost:8000';
    // Only log if ML_SERVICE_URL is explicitly set
    if (process.env.ML_SERVICE_URL) {
      console.log(`🔧 [ML-CLIENT] Using ML service at: ${this.baseUrl}`);
    }
  }

  /**
   * Analyze exercise frames using the ML service
   */
  async analyzeExercise(
    frames: string[],
    exerciseType: string,
    repCount: number
  ): Promise<AnalyzeResponse> {
    const startTime = Date.now();
    console.log('🤖 [ML-CLIENT] Calling ML service...');
    console.log('📊 [ML-CLIENT] Frames to analyze:', frames.length);
    console.log('🏋️ [ML-CLIENT] Exercise type:', exerciseType);
    console.log('🔢 [ML-CLIENT] Rep count:', repCount);

    try {
      const request: AnalyzeRequest = {
        frames,
        exercise_type: exerciseType,
        rep_count: repCount,
      };

      // Log frame sizes
      const frameSizes = frames.map(frame => {
        const sizeInBytes = (frame.length * 3) / 4; // Base64 to bytes approximation
        const sizeInKB = (sizeInBytes / 1024).toFixed(2);
        return sizeInKB;
      });
      console.log('📦 [ML-CLIENT] Frame sizes (KB):', frameSizes);
      const totalSizeKB = frameSizes.reduce((sum, size) => sum + parseFloat(size), 0);
      console.log(`📦 [ML-CLIENT] Total upload size: ${totalSizeKB.toFixed(2)} KB`);

      const response = await fetch(`${this.baseUrl}/analyze-simple`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ [ML-CLIENT] ML service error:', response.status, errorText);
        throw new Error(`ML service error: ${response.status} - ${errorText}`);
      }

      const result = await response.json() as AnalyzeResponse;
      const duration = Date.now() - startTime;

      console.log('✅ [ML-CLIENT] ML analysis complete!');
      console.log(`⏱️ [ML-CLIENT] Analysis duration: ${duration}ms`);
      console.log('📈 [ML-CLIENT] Overall score:', result.overall_score);
      console.log(`🎯 [ML-CLIENT] Detected reps: ${result.detected_reps} (user reported: ${result.user_reported_reps})`);
      console.log('💬 [ML-CLIENT] Feedback items:', result.summary_feedback.length);

      // Log rep-level details
      if (result.rep_analyses && result.rep_analyses.length > 0) {
        console.log('📊 [ML-CLIENT] Per-rep analysis:');
        result.rep_analyses.forEach(rep => {
          console.log(`  Rep ${rep.rep_number}: ${rep.overall_score.toFixed(1)} (depth: ${rep.depth_score}, tempo: ${rep.tempo_score}, symmetry: ${rep.symmetry_score})`);
        });
      }

      return result;
    } catch (error) {
      console.error('❌ [ML-CLIENT] Failed to analyze exercise:', error);
      throw error;
    }
  }

  /**
   * Analyze exercise video using the ML service
   */
  async analyzeVideo(
    videoData: string,
    exerciseType: string,
    duration: number
  ): Promise<VideoAnalyzeResponse> {
    const startTime = Date.now();
    console.log('🎥 [ML-CLIENT] Calling ML service for video analysis...');
    console.log('🏋️ [ML-CLIENT] Exercise type:', exerciseType);
    console.log('⏱️ [ML-CLIENT] Duration:', duration, 'seconds');

    try {
      const request: VideoAnalyzeRequest = {
        video_data: videoData,
        exercise_type: exerciseType,
        duration,
      };

      // Log video size
      const sizeInBytes = (videoData.length * 3) / 4;
      const sizeInKB = (sizeInBytes / 1024).toFixed(2);
      const sizeInMB = (sizeInBytes / 1024 / 1024).toFixed(2);
      console.log(`📦 [ML-CLIENT] Video size: ${sizeInKB} KB (${sizeInMB} MB)`);

      const response = await fetch(`${this.baseUrl}/analyze-video`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ [ML-CLIENT] ML service error:', response.status, errorText);
        throw new Error(`ML service error: ${response.status} - ${errorText}`);
      }

      const result = await response.json() as VideoAnalyzeResponse;
      const analysisDuration = Date.now() - startTime;

      console.log('✅ [ML-CLIENT] Video analysis complete!');
      console.log(`⏱️ [ML-CLIENT] Analysis duration: ${analysisDuration}ms`);
      console.log('📈 [ML-CLIENT] Overall score:', result.overall_score);
      console.log(`🎯 [ML-CLIENT] Detected reps: ${result.detected_reps}`);
      console.log('🎬 [ML-CLIENT] Keyframe moments:', result.keyframe_moments.length);
      console.log('💬 [ML-CLIENT] Feedback items:', result.summary_feedback.length);

      // Log keyframe moments
      if (result.keyframe_moments && result.keyframe_moments.length > 0) {
        console.log('📸 [ML-CLIENT] Keyframe breakdown:');
        const momentCounts = result.keyframe_moments.reduce((acc, m) => {
          acc[m.moment_type] = (acc[m.moment_type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        console.log('  ', momentCounts);

        // Log sample keyframe data
        const sample = result.keyframe_moments[0];
        console.log('🔍 [ML-CLIENT] Sample keyframe received:');
        console.log('   timestamp:', sample.timestamp);
        console.log('   moment_type:', sample.moment_type);
        console.log('   frame_width:', sample.frame_width);
        console.log('   frame_height:', sample.frame_height);
        console.log('   keypoints count:', sample.keypoints?.length);
        console.log('   frame_image length:', sample.frame_image?.length);
      }

      return result;
    } catch (error) {
      console.error('❌ [ML-CLIENT] Failed to analyze video:', error);
      throw error;
    }
  }

  /**
   * Health check for ML service
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      return response.ok;
    } catch (error) {
      console.error('❌ [ML-CLIENT] Health check failed:', error);
      return false;
    }
  }
}

// Singleton instance with environment-based URL
export const mlServiceClient = new MLServiceClient(
  process.env.ML_SERVICE_URL || 'http://localhost:8000'
);

