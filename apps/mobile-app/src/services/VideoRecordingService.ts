import * as FileSystem from 'expo-file-system/legacy';
import { Camera, VideoFile, VideoCodec, VideoStabilizationMode } from 'react-native-vision-camera';

export interface RecordingOptions {
  quality: 'low' | 'medium' | 'high';
  maxSizeMB: number;
}

export interface RecordingConfig {
  videoBitRate: number;
  videoCodec: VideoCodec;
  videoStabilizationMode: VideoStabilizationMode;
  resolution: { width: number; height: number };
  fps: number;
  estimatedSizePerMinuteMB: number;
}

export interface CompressionResult {
  success: boolean;
  compressedUri?: string;
  originalSizeMB: number;
  compressedSizeMB?: number;
  compressionRatio?: number;
  error?: string;
}

export class VideoRecordingService {
  private static readonly QUALITY_PRESETS = {
    low: {
      videoBitRate: 500000, // 500kbps
      resolution: { width: 480, height: 640 }, // Portrait orientation
      fps: 15,
      estimatedSizePerMinuteMB: 3.75, // ~3.75MB per minute
    },
    medium: {
      videoBitRate: 1000000, // 1Mbps
      resolution: { width: 540, height: 720 },
      fps: 24,
      estimatedSizePerMinuteMB: 7.5, // ~7.5MB per minute
    },
    high: {
      videoBitRate: 2000000, // 2Mbps
      resolution: { width: 720, height: 1280 },
      fps: 30,
      estimatedSizePerMinuteMB: 15, // ~15MB per minute
    },
  };

  /**
   * Get optimal recording configuration for react-native-vision-camera
   * 
   * This approach records at the desired quality from the start, eliminating
   * the need for post-recording compression. Much more efficient!
   * 
   * @param options - Recording quality options
   * @param maxDurationSeconds - Maximum recording duration to calculate optimal settings
   * @returns Recording configuration for vision-camera
   */
  static getRecordingConfig(
    options: RecordingOptions = { quality: 'medium', maxSizeMB: 10 },
    maxDurationSeconds: number = 60
  ): RecordingConfig {
    console.log('🎬 [RECORDING] Getting optimal recording configuration...');
    console.log('⚙️ [RECORDING] Options:', options);
    console.log(`⏱️ [RECORDING] Max duration: ${maxDurationSeconds}s`);

    // Get base preset
    const preset = this.QUALITY_PRESETS[options.quality];
    console.log('🎛️ [RECORDING] Base preset:', preset);

    // Calculate if we need to reduce quality to stay under size limit
    const estimatedSizeMB = (preset.estimatedSizePerMinuteMB * maxDurationSeconds) / 60;
    console.log(`📦 [RECORDING] Estimated size: ${estimatedSizeMB.toFixed(2)}MB (target: ${options.maxSizeMB}MB)`);

    let finalConfig: RecordingConfig;

    if (estimatedSizeMB <= options.maxSizeMB) {
      // Use preset as-is
      finalConfig = {
        videoBitRate: preset.videoBitRate,
        videoCodec: 'h264' as VideoCodec,
        videoStabilizationMode: 'standard' as VideoStabilizationMode,
        resolution: preset.resolution,
        fps: preset.fps,
        estimatedSizePerMinuteMB: preset.estimatedSizePerMinuteMB,
      };
      console.log('✅ [RECORDING] Using preset quality - no adjustment needed');
    } else {
      // Calculate reduced bitrate to meet size target
      const sizeRatio = options.maxSizeMB / estimatedSizeMB;
      const adjustedBitRate = Math.floor(preset.videoBitRate * sizeRatio);
      
      finalConfig = {
        videoBitRate: adjustedBitRate,
        videoCodec: 'h264' as VideoCodec,
        videoStabilizationMode: 'standard' as VideoStabilizationMode,
        resolution: preset.resolution,
        fps: preset.fps,
        estimatedSizePerMinuteMB: preset.estimatedSizePerMinuteMB * sizeRatio,
      };
      
      console.log(`🔧 [RECORDING] Reduced bitrate: ${preset.videoBitRate} → ${adjustedBitRate} (${(sizeRatio * 100).toFixed(1)}%)`);
    }

    console.log('📊 [RECORDING] Final configuration:', finalConfig);
    return finalConfig;
  }

  /**
   * Estimate final video size for given recording parameters
   */
  static estimateVideoSize(config: RecordingConfig, durationSeconds: number): number {
    return (config.estimatedSizePerMinuteMB * durationSeconds) / 60;
  }

  /**
   * Get recording quality recommendation based on available storage/bandwidth
   */
  static getRecommendedQuality(availableMB: number, durationSeconds: number): 'low' | 'medium' | 'high' {
    const sizePerMinute = availableMB * 60 / durationSeconds;
    
    if (sizePerMinute >= 10) return 'high';
    if (sizePerMinute >= 5) return 'medium';
    return 'low';
  }
}
