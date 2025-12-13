'use client';

import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@physio-ai/ui';
import { Play, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';

/**
 * Media type priority: Video > Lottie > SVG
 * System automatically uses highest quality available
 */
export type MediaType = 'video' | 'lottie' | 'svg';

export interface ReferenceMediaConfig {
  /** Video URL (highest priority if available) */
  videoUrl?: string;
  /** Lottie animation JSON URL (medium priority) */
  lottieUrl?: string;
  /** SVG component (always available as fallback) */
  svgComponent: React.ReactNode;
  /** Poster image for video (shown before play) */
  posterUrl?: string;
}

/**
 * Media configuration for each movement
 *
 * To upgrade a movement from SVG to video:
 * 1. Add videoUrl to the movement's config
 * 2. Optionally add posterUrl for thumbnail
 *
 * To upgrade to Lottie animation:
 * 1. Add lottieUrl to the movement's config
 */
export const MOVEMENT_MEDIA: Record<string, ReferenceMediaConfig> = {
  'shoulder-flexion': {
    // videoUrl: '/videos/rom/shoulder-flexion.mp4', // Uncomment when video available
    // lottieUrl: '/animations/rom/shoulder-flexion.json', // Uncomment when Lottie available
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="50" r="20" fill="#94a3b8" />
        <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="130" x2="80" y2="180" stroke="#64748b" strokeWidth="3" />
        <line x1="100" y1="130" x2="120" y2="180" stroke="#64748b" strokeWidth="3" />
        <line x1="100" y1="80" x2="60" y2="120" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="100" y1="80" x2="100" y2="30" stroke="#22c55e" strokeWidth="4" />
        <circle cx="100" cy="25" r="5" fill="#22c55e" />
        <path d="M65 100 Q50 60 85 35" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />
          </marker>
        </defs>
      </svg>
    ),
  },
  'shoulder-abduction': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="50" r="20" fill="#94a3b8" />
        <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="130" x2="80" y2="180" stroke="#64748b" strokeWidth="3" />
        <line x1="100" y1="130" x2="120" y2="180" stroke="#64748b" strokeWidth="3" />
        <line x1="100" y1="80" x2="60" y2="110" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="100" y1="80" x2="40" y2="60" stroke="#22c55e" strokeWidth="4" />
        <circle cx="35" cy="58" r="5" fill="#22c55e" />
        <path d="M55 105 Q30 90 38 65" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
  'shoulder-external-rotation': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="50" r="20" fill="#94a3b8" />
        <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="80" x2="50" y2="80" stroke="#64748b" strokeWidth="4" />
        <line x1="50" y1="80" x2="50" y2="130" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="50" y1="80" x2="50" y2="30" stroke="#22c55e" strokeWidth="4" />
        <circle cx="50" cy="25" r="5" fill="#22c55e" />
        <path d="M55 120 Q70 80 55 40" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
  'shoulder-internal-rotation': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="50" r="20" fill="#94a3b8" />
        <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="80" x2="50" y2="80" stroke="#64748b" strokeWidth="4" />
        <line x1="50" y1="80" x2="50" y2="30" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="50" y1="80" x2="50" y2="130" stroke="#22c55e" strokeWidth="4" />
        <circle cx="50" cy="135" r="5" fill="#22c55e" />
        <path d="M55 40 Q70 80 55 120" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
  'elbow-flexion': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="50" r="20" fill="#94a3b8" />
        <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="80" x2="60" y2="100" stroke="#64748b" strokeWidth="4" />
        <line x1="60" y1="100" x2="20" y2="120" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="60" y1="100" x2="70" y2="60" stroke="#22c55e" strokeWidth="4" />
        <circle cx="72" cy="55" r="5" fill="#22c55e" />
        <path d="M30 115 Q50 90 65 65" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
  'knee-flexion': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="30" r="15" fill="#94a3b8" />
        <line x1="100" y1="45" x2="100" y2="90" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="90" x2="100" y2="180" stroke="#64748b" strokeWidth="3" />
        <line x1="100" y1="90" x2="70" y2="130" stroke="#64748b" strokeWidth="3" />
        <line x1="70" y1="130" x2="70" y2="180" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="70" y1="130" x2="100" y2="160" stroke="#22c55e" strokeWidth="4" />
        <circle cx="105" cy="165" r="5" fill="#22c55e" />
        <path d="M72 170 Q85 155 100 155" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
  'knee-extension': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="60" cy="50" r="15" fill="#94a3b8" />
        <line x1="60" y1="65" x2="60" y2="100" stroke="#64748b" strokeWidth="4" />
        <line x1="60" y1="100" x2="120" y2="100" stroke="#64748b" strokeWidth="4" />
        <line x1="120" y1="100" x2="120" y2="160" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="120" y1="100" x2="180" y2="100" stroke="#22c55e" strokeWidth="4" />
        <circle cx="185" cy="100" r="5" fill="#22c55e" />
        <rect x="40" y="105" width="40" height="60" fill="none" stroke="#94a3b8" strokeWidth="2" />
        <path d="M125 150 Q150 130 175 105" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
  'hip-flexion': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="30" r="15" fill="#94a3b8" />
        <line x1="100" y1="45" x2="100" y2="90" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="90" x2="100" y2="180" stroke="#64748b" strokeWidth="3" />
        <line x1="100" y1="90" x2="70" y2="180" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="100" y1="90" x2="50" y2="100" stroke="#22c55e" strokeWidth="4" />
        <line x1="50" y1="100" x2="30" y2="130" stroke="#22c55e" strokeWidth="3" />
        <circle cx="25" cy="135" r="5" fill="#22c55e" />
        <path d="M75 150 Q50 130 35 110" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
  'hip-abduction': {
    svgComponent: (
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <circle cx="100" cy="30" r="15" fill="#94a3b8" />
        <line x1="100" y1="45" x2="100" y2="90" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="90" x2="120" y2="180" stroke="#64748b" strokeWidth="3" />
        <line x1="100" y1="90" x2="80" y2="180" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
        <line x1="100" y1="90" x2="30" y2="140" stroke="#22c55e" strokeWidth="4" />
        <circle cx="25" cy="145" r="5" fill="#22c55e" />
        <path d="M75 160 Q50 150 35 135" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      </svg>
    ),
  },
};

export interface ReferenceMediaProps {
  /** Movement ID to display media for */
  movementId: string;
  /** Whether to autoplay video (default: true) */
  autoplay?: boolean;
  /** Whether to loop video/animation (default: true) */
  loop?: boolean;
  /** Whether to show playback controls for video */
  showControls?: boolean;
  /** Callback when video/animation completes (useful for flow control) */
  onComplete?: () => void;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg' | 'fullscreen';
  /** Optional className */
  className?: string;
}

/**
 * ReferenceMedia Component
 *
 * Displays movement reference media with automatic fallback:
 * 1. Video (if videoUrl configured) - Best quality
 * 2. Lottie animation (if lottieUrl configured) - Good quality, small size
 * 3. SVG illustration (always available) - Fallback
 *
 * To upgrade a movement's media, simply add videoUrl or lottieUrl
 * to MOVEMENT_MEDIA config - no component changes needed.
 */
export function ReferenceMedia({
  movementId,
  autoplay = true,
  loop = true,
  showControls = false,
  onComplete,
  size = 'md',
  className,
}: ReferenceMediaProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [isMuted, setIsMuted] = useState(true);
  const [currentMediaType, setCurrentMediaType] = useState<MediaType>('svg');

  // Get media config for this movement
  const mediaConfig = MOVEMENT_MEDIA[movementId];

  // Determine which media type to use (priority: video > lottie > svg)
  useEffect(() => {
    if (mediaConfig?.videoUrl) {
      setCurrentMediaType('video');
    } else if (mediaConfig?.lottieUrl) {
      setCurrentMediaType('lottie');
    } else {
      setCurrentMediaType('svg');
    }
  }, [mediaConfig]);

  // Handle video end
  const handleVideoEnd = () => {
    if (!loop) {
      setIsPlaying(false);
      onComplete?.();
    }
  };

  // Video controls
  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const restartVideo = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  // Size classes
  const sizeClasses = {
    sm: 'h-32',
    md: 'h-48',
    lg: 'h-64',
    fullscreen: 'h-full w-full',
  };

  // Fallback SVG if movement not found
  const fallbackSvg = (
    <div className="flex items-center justify-center h-full text-gray-400">
      <span className="text-sm">No reference available</span>
    </div>
  );

  return (
    <div
      className={cn(
        'relative bg-gray-100 rounded-lg overflow-hidden',
        sizeClasses[size],
        className
      )}
    >
      {/* Video Player */}
      {currentMediaType === 'video' && mediaConfig?.videoUrl && (
        <>
          <video
            ref={videoRef}
            src={mediaConfig.videoUrl}
            poster={mediaConfig.posterUrl}
            autoPlay={autoplay}
            loop={loop}
            muted={isMuted}
            playsInline
            onEnded={handleVideoEnd}
            className="w-full h-full object-contain"
          />

          {/* Video Controls */}
          {showControls && (
            <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2 bg-black/50 rounded-lg p-2">
              <button
                onClick={togglePlay}
                className="text-white hover:text-blue-400 transition-colors"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </button>
              <button
                onClick={restartVideo}
                className="text-white hover:text-blue-400 transition-colors"
                aria-label="Restart"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={toggleMute}
                className="text-white hover:text-blue-400 transition-colors ml-auto"
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
            </div>
          )}
        </>
      )}

      {/* Lottie Animation (placeholder for future) */}
      {currentMediaType === 'lottie' && mediaConfig?.lottieUrl && (
        <div className="flex items-center justify-center h-full">
          {/*
            TODO: Implement Lottie player when needed
            Options:
            - lottie-react: https://www.npmjs.com/package/lottie-react
            - @lottiefiles/react-lottie-player

            Example:
            <Lottie
              animationData={lottieData}
              loop={loop}
              autoplay={autoplay}
              onComplete={onComplete}
            />
          */}
          <span className="text-sm text-gray-500">
            Lottie animation: {mediaConfig.lottieUrl}
          </span>
        </div>
      )}

      {/* SVG Illustration (fallback) */}
      {currentMediaType === 'svg' && (
        <div className="flex items-center justify-center h-full p-4">
          {mediaConfig?.svgComponent || fallbackSvg}
        </div>
      )}

      {/* Media Type Badge (dev mode indicator) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="absolute top-1 right-1 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded">
          {currentMediaType.toUpperCase()}
        </div>
      )}
    </div>
  );
}

/**
 * Get the currently active media type for a movement
 * Useful for conditional logic in parent components
 */
export function getMediaType(movementId: string): MediaType {
  const config = MOVEMENT_MEDIA[movementId];
  if (config?.videoUrl) return 'video';
  if (config?.lottieUrl) return 'lottie';
  return 'svg';
}

/**
 * Check if a movement has video available
 */
export function hasVideo(movementId: string): boolean {
  return !!MOVEMENT_MEDIA[movementId]?.videoUrl;
}

export default ReferenceMedia;
