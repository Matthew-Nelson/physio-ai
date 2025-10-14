import { CameraFrame } from './CameraService';
import { Asset } from 'expo-asset';

/**
 * Test Recording Service
 *
 * Loads pre-recorded video frames for local development testing.
 *
 * Directory structure:
 * assets/test-videos/
 *   squat-good-form/
 *     frame_001.jpg
 *     frame_002.jpg
 *     ...
 *   squat-poor-form/
 *     frame_001.jpg
 *     ...
 */

// Test recordings available
export type TestRecordingType = 'squat-good-form' | 'squat-poor-form' | 'custom';

interface TestRecording {
  name: string;
  type: TestRecordingType;
  description: string;
  frames: any[]; // require() returns number for local assets
  frameCount: number;
}

// Define your test recordings here
// After you extract frames from videos, add them here
export const TEST_RECORDINGS: TestRecording[] = [
  {
    name: 'Good Form Squats',
    type: 'squat-good-form',
    description: 'Real exercise recording - 10+ reps',
    frames: [
      require('../../assets/test-videos/squat-good-form/frame_001.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_002.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_003.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_004.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_005.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_006.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_007.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_008.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_009.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_010.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_011.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_012.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_013.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_014.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_015.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_016.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_017.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_018.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_019.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_020.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_021.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_022.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_023.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_024.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_025.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_026.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_027.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_028.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_029.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_030.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_031.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_032.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_033.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_034.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_035.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_036.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_037.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_038.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_039.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_040.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_041.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_042.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_043.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_044.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_045.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_046.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_047.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_048.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_049.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_050.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_051.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_052.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_053.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_054.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_055.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_056.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_057.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_058.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_059.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_060.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_061.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_062.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_063.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_064.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_065.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_066.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_067.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_068.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_069.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_070.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_071.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_072.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_073.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_074.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_075.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_076.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_077.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_078.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_079.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_080.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_081.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_082.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_083.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_084.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_085.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_086.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_087.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_088.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_089.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_090.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_091.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_092.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_093.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_094.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_095.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_096.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_097.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_098.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_099.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_100.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_101.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_102.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_103.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_104.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_105.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_106.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_107.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_108.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_109.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_110.jpg'),
      require('../../assets/test-videos/squat-good-form/frame_111.jpg'),
    ],
    frameCount: 43,
  },
  {
    name: 'Poor Form Squats',
    type: 'squat-poor-form',
    description: '10 reps with common form issues (placeholder)',
    frames: [
      // Placeholder - add real poor form frames when you have them
      require('../../assets/test-poses/squat-standing-side.jpeg'),
      require('../../assets/test-poses/squat-back-rounded-side.jpg'),
      require('../../assets/test-poses/squat-knees-forward-side.jpg'),
      require('../../assets/test-poses/squat-shallow-side.jpeg'),
      require('../../assets/test-poses/squat-standing-side.jpeg'),
    ],
    frameCount: 5,
  },
];

export class TestRecordingService {
  private currentRecording: TestRecording | null = null;
  private currentFrameIndex: number = 0;
  private isPlaying: boolean = false;
  private playbackIntervalId: NodeJS.Timeout | null = null;
  private onFrameCallback: ((frame: CameraFrame) => void) | null = null;

  /**
   * Get list of available test recordings
   */
  getAvailableRecordings(): TestRecording[] {
    return TEST_RECORDINGS;
  }

  /**
   * Load a test recording
   */
  loadRecording(type: TestRecordingType): TestRecording | null {
    const recording = TEST_RECORDINGS.find(r => r.type === type);
    if (recording) {
      this.currentRecording = recording;
      this.currentFrameIndex = 0;
      return recording;
    }
    return null;
  }

  /**
   * Start playback of loaded recording
   * Simulates recording at 5 FPS (1 frame every 200ms) - matches real camera
   */
  startPlayback(onFrame: (frame: CameraFrame) => void): void {
    if (!this.currentRecording) {
      throw new Error('No recording loaded. Call loadRecording() first.');
    }

    this.onFrameCallback = onFrame;
    this.isPlaying = true;
    this.currentFrameIndex = 0;

    // Emit first frame immediately
    this.emitCurrentFrame();

    // Emit subsequent frames at 5 FPS (every 200ms) - matches real camera
    this.playbackIntervalId = setInterval(() => {
      if (!this.isPlaying) {
        return;
      }

      this.currentFrameIndex++;

      if (this.currentFrameIndex >= this.currentRecording!.frameCount) {
        // Recording finished
        this.stopPlayback();
        return;
      }

      this.emitCurrentFrame();
    }, 200); // 5 FPS - matches real camera
  }

  /**
   * Stop playback
   */
  stopPlayback(): void {
    this.isPlaying = false;
    if (this.playbackIntervalId) {
      clearInterval(this.playbackIntervalId);
      this.playbackIntervalId = null;
    }
  }

  /**
   * Get all frames as file URIs for ML analysis
   * Converts bundled assets to downloadable file URIs
   */
  async getAllFramesAsFileURIs(): Promise<CameraFrame[]> {
    if (!this.currentRecording) {
      return [];
    }

    console.log('📥 Converting test recording assets to file URIs...');
    const framePromises = this.currentRecording.frames.map(async (frameAsset, index) => {
      try {
        // Convert require() asset to Asset object and download
        const asset = Asset.fromModule(frameAsset);
        await asset.downloadAsync();

        if (!asset.localUri) {
          throw new Error(`Failed to download asset ${index}`);
        }

        const frame: CameraFrame = {
          uri: asset.localUri, // File URI (string) - CameraFrame allows string | number
          width: asset.width || 1920,
          height: asset.height || 1080,
          timestamp: index * 200, // 200ms apart (5 FPS)
        };

        return frame;
      } catch (error) {
        console.error(`❌ Failed to convert frame ${index}:`, error);
        return null;
      }
    });

    const frames = await Promise.all(framePromises);
    const validFrames = frames.filter((f): f is CameraFrame => f !== null);

    console.log(`✅ Converted ${validFrames.length}/${frames.length} test frames to file URIs`);
    return validFrames;
  }

  /**
   * Get all frames from current recording (legacy - returns asset IDs)
   * @deprecated Use getAllFramesAsFileURIs() for ML analysis
   */
  getAllFrames(): CameraFrame[] {
    if (!this.currentRecording) {
      return [];
    }

    return this.currentRecording.frames.map((frameAsset, index) => ({
      uri: frameAsset, // require() number
      width: 640, // Mock dimensions
      height: 480,
      timestamp: index * 200, // 200ms apart (5 FPS)
    }));
  }

  /**
   * Check if currently playing
   */
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Get current progress (0-1)
   */
  getProgress(): number {
    if (!this.currentRecording || this.currentRecording.frameCount === 0) {
      return 0;
    }
    return this.currentFrameIndex / this.currentRecording.frameCount;
  }

  /**
   * Get current recording info
   */
  getCurrentRecording(): TestRecording | null {
    return this.currentRecording;
  }

  private emitCurrentFrame(): void {
    if (!this.onFrameCallback || !this.currentRecording) {
      return;
    }

    const frameAsset = this.currentRecording.frames[this.currentFrameIndex];
    const frame: CameraFrame = {
      uri: frameAsset,
      width: 640,
      height: 480,
      timestamp: Date.now(),
    };

    this.onFrameCallback(frame);
  }
}

// Singleton instance
export const testRecordingService = new TestRecordingService();

