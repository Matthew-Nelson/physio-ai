import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import * as posenet from '@tensorflow-models/posenet';
import { decode as decodeJpeg } from 'jpeg-js';
import { Asset } from 'expo-asset';
import { decode as atobPolyfill } from 'base-64';

// PoseNet keypoint indices
export enum KeypointIndex {
  NOSE = 0,
  LEFT_EYE = 1,
  RIGHT_EYE = 2,
  LEFT_EAR = 3,
  RIGHT_EAR = 4,
  LEFT_SHOULDER = 5,
  RIGHT_SHOULDER = 6,
  LEFT_ELBOW = 7,
  RIGHT_ELBOW = 8,
  LEFT_WRIST = 9,
  RIGHT_WRIST = 10,
  LEFT_HIP = 11,
  RIGHT_HIP = 12,
  LEFT_KNEE = 13,
  RIGHT_KNEE = 14,
  LEFT_ANKLE = 15,
  RIGHT_ANKLE = 16,
}

// Keypoint type
export interface Keypoint {
  position: {
    x: number;
    y: number;
  };
  score: number; // Confidence score (0-1)
  part: string; // Body part name
}

// Pose type
export interface Pose {
  keypoints: Keypoint[];
  score: number; // Overall pose confidence
}

// Squat-specific keypoints
export interface SquatKeypoints {
  leftShoulder: Keypoint;
  rightShoulder: Keypoint;
  leftHip: Keypoint;
  rightHip: Keypoint;
  leftKnee: Keypoint;
  rightKnee: Keypoint;
  leftAnkle: Keypoint;
  rightAnkle: Keypoint;
}

class PoseDetectionService {
  private model: posenet.PoseNet | null = null;
  private isInitialized = false;
  private isInitializing = false;

  /**
   * Initialize TensorFlow.js and load PoseNet model
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('PoseNet already initialized');
      return;
    }

    if (this.isInitializing) {
      console.log('PoseNet initialization in progress...');
      // Wait for initialization to complete
      while (this.isInitializing) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return;
    }

    try {
      this.isInitializing = true;
      console.log('Initializing TensorFlow.js...');

      // Wait for TensorFlow.js React Native to be ready
      await tf.ready();

      console.log('TensorFlow.js backend:', tf.getBackend());
      console.log('TensorFlow.js version:', tf.version.tfjs);

      // Load PoseNet model
      console.log('Loading PoseNet model...');
      this.model = await posenet.load({
        architecture: 'MobileNetV1',
        outputStride: 16,
        inputResolution: { width: 257, height: 257 },
        multiplier: 0.75, // 0.50, 0.75, or 1.0 (higher = more accurate but slower)
      });

      this.isInitialized = true;
      console.log('✅ PoseNet initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize PoseNet:', error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  /**
   * Detect pose from an image URI
   * @param imageUri - Local file path or require() asset
   */
  async detectPoseFromImage(imageUri: string | number): Promise<Pose | null> {
    if (!this.isInitialized || !this.model) {
      throw new Error('PoseNet not initialized. Call initialize() first.');
    }

    try {
      console.log('Loading image...');

      // Load image as asset
      let asset;
      if (typeof imageUri === 'number') {
        // It's a require() asset
        asset = Asset.fromModule(imageUri);
      } else {
        // It's a URI string
        asset = Asset.fromURI(imageUri);
      }

      await asset.downloadAsync();

      if (!asset.localUri) {
        throw new Error('Failed to load image asset');
      }

      // Load image data - use XMLHttpRequest as it's available in React Native
      const imageData = await new Promise<Uint8Array>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', asset.localUri, true);
        xhr.responseType = 'arraybuffer';

        xhr.onload = () => {
          if (xhr.status === 200) {
            const arrayBuffer = xhr.response;
            resolve(new Uint8Array(arrayBuffer));
          } else {
            reject(new Error(`Failed to load image: ${xhr.status}`));
          }
        };

        xhr.onerror = () => reject(new Error('Network error loading image'));
        xhr.send();
      });

      // Decode JPEG
      const rawImageData = decodeJpeg(imageData, { useTArray: true });

      // Convert to tensor
      const imageTensor = tf.tensor3d(
        rawImageData.data,
        [rawImageData.height, rawImageData.width, 4]
      );

      // Remove alpha channel (RGBA -> RGB)
      const rgbTensor = imageTensor.slice([0, 0, 0], [-1, -1, 3]);

      console.log('Running pose detection...');
      console.log(`📏 Original image dimensions: ${rawImageData.width}x${rawImageData.height}`);

      const pose = await this.model.estimateSinglePose(rgbTensor, {
        flipHorizontal: false,
      });

      // Store original image dimensions in the pose object for scaling
      (pose as any).originalWidth = rawImageData.width;
      (pose as any).originalHeight = rawImageData.height;

      // Clean up tensors
      imageTensor.dispose();
      rgbTensor.dispose();

      console.log(`✅ Pose detected with confidence: ${pose.score.toFixed(2)}`);
      console.log(`📍 First keypoint position: (${pose.keypoints[0]?.position.x}, ${pose.keypoints[0]?.position.y})`);
      return pose as Pose;
    } catch (error) {
      console.error('❌ Failed to detect pose:', error);
      return null;
    }
  }

  /**
   * Detect pose from a camera frame (tensor)
   * @param imageTensor - TensorFlow.js tensor from camera
   */
  async detectPoseFromTensor(imageTensor: tf.Tensor3D): Promise<Pose | null> {
    if (!this.isInitialized || !this.model) {
      throw new Error('PoseNet not initialized. Call initialize() first.');
    }

    try {
      const pose = await this.model.estimateSinglePose(imageTensor, {
        flipHorizontal: false,
      });

      return pose as Pose;
    } catch (error) {
      console.error('❌ Failed to detect pose from tensor:', error);
      return null;
    }
  }

  /**
   * Extract squat-specific keypoints from a pose
   */
  getSquatKeypoints(pose: Pose): SquatKeypoints | null {
    const keypoints = pose.keypoints;

    // Check if all required keypoints are detected with sufficient confidence
    const requiredIndices = [
      KeypointIndex.LEFT_SHOULDER,
      KeypointIndex.RIGHT_SHOULDER,
      KeypointIndex.LEFT_HIP,
      KeypointIndex.RIGHT_HIP,
      KeypointIndex.LEFT_KNEE,
      KeypointIndex.RIGHT_KNEE,
      KeypointIndex.LEFT_ANKLE,
      KeypointIndex.RIGHT_ANKLE,
    ];

    const minConfidence = 0.3; // Minimum confidence threshold
    for (const index of requiredIndices) {
      if (keypoints[index].score < minConfidence) {
        console.warn(`Keypoint ${keypoints[index].part} has low confidence: ${keypoints[index].score}`);
        return null;
      }
    }

    return {
      leftShoulder: keypoints[KeypointIndex.LEFT_SHOULDER],
      rightShoulder: keypoints[KeypointIndex.RIGHT_SHOULDER],
      leftHip: keypoints[KeypointIndex.LEFT_HIP],
      rightHip: keypoints[KeypointIndex.RIGHT_HIP],
      leftKnee: keypoints[KeypointIndex.LEFT_KNEE],
      rightKnee: keypoints[KeypointIndex.RIGHT_KNEE],
      leftAnkle: keypoints[KeypointIndex.LEFT_ANKLE],
      rightAnkle: keypoints[KeypointIndex.RIGHT_ANKLE],
    };
  }

  /**
   * Check if the service is ready to use
   */
  isReady(): boolean {
    return this.isInitialized && this.model !== null;
  }

  /**
   * Dispose of the model and free up memory
   */
  dispose(): void {
    if (this.model) {
      this.model.dispose();
      this.model = null;
      this.isInitialized = false;
      console.log('PoseNet model disposed');
    }
  }
}

// Export singleton instance
export const poseDetectionService = new PoseDetectionService();

