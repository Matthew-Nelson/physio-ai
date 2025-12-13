/**
 * ROM (Range of Motion) Components
 *
 * Components for the AI-assisted, clinician-controlled ROM assessment feature.
 */

export { AngleDisplay } from './AngleDisplay';
export type { AngleDisplayProps } from './AngleDisplay';

export { CaptureControls } from './CaptureControls';
export type { CaptureControlsProps } from './CaptureControls';

// CaptureScreen - Multi-phase capture workflow with MediaPipe Tasks Vision API
export { CaptureScreenV2 } from './CaptureScreenV2';
export type {
  CaptureScreenV2Props,
  CapturedMovement as CapturedMovementV2,
  CapturePhase,
  MovementSelection,
} from './CaptureScreenV2';

// Legacy alias for backwards compatibility (points to V2)
export { CaptureScreenV2 as CaptureScreen } from './CaptureScreenV2';
export type { CapturedMovement as CapturedMovement } from './CaptureScreenV2';

export { ReviewScreen } from './ReviewScreen';
export type { ReviewScreenProps, CapturedMeasurement, SOAPNotes } from './ReviewScreen';

// Reference media components
export { ReferenceImage } from './ReferenceImage';
export type { ReferenceImageProps } from './ReferenceImage';

export { ReferenceMedia, getMediaType, hasVideo, MOVEMENT_MEDIA } from './ReferenceMedia';
export type { ReferenceMediaProps, ReferenceMediaConfig, MediaType } from './ReferenceMedia';

// Countdown timer
export { CountdownTimer, useCountdown } from './CountdownTimer';
export type { CountdownTimerProps } from './CountdownTimer';

export { ROMHistorySection } from './ROMHistorySection';
export type { default as ROMHistorySectionDefault } from './ROMHistorySection';

export { ROMReplayModal } from './ROMReplayModal';
export type { ROMReplayModalProps } from './ROMReplayModal';
