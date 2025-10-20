/**
 * Drawing utilities for pose landmarks
 * (Currently handled inline in the component, but this file is here for future enhancements)
 */

import { PoseFrame } from './pose-detector';

export function drawPoseLandmarks(frame: PoseFrame, canvas: HTMLCanvasElement) {
  // Placeholder - drawing is currently handled in ROMCaptureModal component
  // This can be extracted here if we want to reuse drawing logic elsewhere
  console.log('Draw pose landmarks', frame);
}

