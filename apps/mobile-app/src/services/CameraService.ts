import { Camera } from 'expo-camera';
import { Platform } from 'react-native';

// Test images for mock camera (cycling through your test poses)
const MOCK_CAMERA_FRAMES = [
  require('../../assets/test-poses/squat-standing-side.jpeg'),
  require('../../assets/test-poses/squat-mid-descent-side.jpeg'),
  require('../../assets/test-poses/squat-bottom-good-side.jpeg'),
  require('../../assets/test-poses/squat-mid-descent-side.jpeg'),
  require('../../assets/test-poses/squat-standing-side.jpeg'),
];

export interface CameraFrame {
  uri: string | number; // URI for real camera, require() number for mock
  width: number;
  height: number;
  timestamp: number;
}

export interface CameraConfig {
  useMock?: boolean; // Force mock mode (default: auto-detect)
  frameRate?: number; // FPS for mock camera (default: 10)
  cameraType?: 'front' | 'back'; // Front or back camera
}

export class CameraService {
  private useMock: boolean;
  private frameRate: number;
  private cameraType: 'front' | 'back';
  private mockFrameIndex: number = 0;
  private mockIntervalId: NodeJS.Timeout | null = null;
  private onFrameCallback: ((frame: CameraFrame) => void) | null = null;

  constructor(config: CameraConfig = {}) {
    // Auto-detect: use mock on simulator or if explicitly requested
    this.useMock = config.useMock ?? (Platform.OS === 'ios' && !Platform.isPad);
    this.frameRate = config.frameRate ?? 10; // 10 FPS for mock
    this.cameraType = config.cameraType ?? 'back';

    console.log('📹 CameraService initialized:', {
      mode: this.useMock ? 'MOCK' : 'REAL',
      platform: Platform.OS,
      frameRate: this.frameRate,
    });
  }

  /**
   * Request camera permissions
   * Returns true if granted, false otherwise
   */
  async requestPermissions(): Promise<boolean> {
    if (this.useMock) {
      console.log('📹 Mock mode: Skipping camera permissions');
      return true;
    }

    try {
      const { status } = await Camera.requestCameraPermissionsAsync();
      console.log('📹 Camera permission status:', status);
      return status === 'granted';
    } catch (error) {
      console.error('❌ Failed to request camera permissions:', error);
      return false;
    }
  }

  /**
   * Check if camera permissions are granted
   */
  async hasPermissions(): Promise<boolean> {
    if (this.useMock) {
      return true;
    }

    try {
      const { status } = await Camera.getCameraPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('❌ Failed to check camera permissions:', error);
      return false;
    }
  }

  /**
   * Start camera and begin emitting frames
   * @param onFrame - Callback called for each camera frame
   */
  async startCamera(onFrame: (frame: CameraFrame) => void): Promise<void> {
    this.onFrameCallback = onFrame;

    if (this.useMock) {
      return this.startMockCamera();
    }

    return this.startRealCamera();
  }

  /**
   * Stop camera and cleanup
   */
  async stopCamera(): Promise<void> {
    if (this.useMock) {
      this.stopMockCamera();
    } else {
      this.stopRealCamera();
    }

    this.onFrameCallback = null;
  }

  /**
   * Toggle between mock and real camera
   */
  toggleMockMode(): void {
    this.useMock = !this.useMock;
    console.log('📹 Camera mode switched to:', this.useMock ? 'MOCK' : 'REAL');
  }

  /**
   * Check if currently using mock camera
   */
  isMockMode(): boolean {
    return this.useMock;
  }

  // ========================================
  // MOCK CAMERA IMPLEMENTATION
  // ========================================

  private startMockCamera(): void {
    console.log('📹 Starting MOCK camera (cycling through test images)');
    console.log(`📹 Frame rate: ${this.frameRate} FPS`);

    // Reset frame index
    this.mockFrameIndex = 0;

    // Calculate interval from frame rate
    const intervalMs = 1000 / this.frameRate;

    // Start emitting frames
    this.mockIntervalId = setInterval(() => {
      this.emitMockFrame();
    }, intervalMs);

    // Emit first frame immediately
    this.emitMockFrame();
  }

  private stopMockCamera(): void {
    console.log('📹 Stopping MOCK camera');

    if (this.mockIntervalId) {
      clearInterval(this.mockIntervalId);
      this.mockIntervalId = null;
    }
  }

  private emitMockFrame(): void {
    if (!this.onFrameCallback) {
      return;
    }

    // Get current frame
    const frameImage = MOCK_CAMERA_FRAMES[this.mockFrameIndex];

    // Create frame object
    const frame: CameraFrame = {
      uri: frameImage, // require() returns a number
      width: 640, // Mock dimensions (will be adjusted by Image component)
      height: 480,
      timestamp: Date.now(),
    };

    // Emit frame
    this.onFrameCallback(frame);

    // Move to next frame (loop)
    this.mockFrameIndex = (this.mockFrameIndex + 1) % MOCK_CAMERA_FRAMES.length;
  }

  // ========================================
  // REAL CAMERA IMPLEMENTATION
  // ========================================

  private async startRealCamera(): Promise<void> {
    console.log('📹 Starting REAL camera');

    // Check permissions first
    const hasPermission = await this.hasPermissions();
    if (!hasPermission) {
      throw new Error('Camera permissions not granted');
    }

    // Real camera implementation will be handled by the Camera component
    // We'll emit frames from the Camera component's onCameraReady callback
    console.log('📹 Real camera ready - frames will be emitted from Camera component');
  }

  private stopRealCamera(): void {
    console.log('📹 Stopping REAL camera');
    // Cleanup handled by Camera component unmount
  }

  /**
   * Emit a frame from the real camera (called by Camera component)
   * This is used when we capture frames from the expo-camera
   */
  emitRealFrame(uri: string, width: number, height: number): void {
    if (!this.onFrameCallback) {
      return;
    }

    const frame: CameraFrame = {
      uri,
      width,
      height,
      timestamp: Date.now(),
    };

    this.onFrameCallback(frame);
  }
}

// Export singleton instance (can be configured before use)
export const cameraService = new CameraService();

