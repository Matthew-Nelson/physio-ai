/**
 * Custom logger with consistent prefixes for easier filtering in Xcode Console
 *
 * Usage:
 *   import { logger } from '../utils/logger';
 *   logger.camera('Camera started');
 *   logger.pose('Detected pose with confidence:', 0.85);
 *   logger.error('Failed to initialize:', error);
 *
 * In Xcode Console, filter by:
 *   - "[PHYSIO-CAM]" for camera logs
 *   - "[PHYSIO-POSE]" for pose detection logs
 *   - "[PHYSIO-ERR]" for errors
 *   - "[PHYSIO]" for all app logs
 */

const PREFIX = '[PHYSIO]';

export const logger = {
  /**
   * Camera-related logs (camera service, permissions, frames)
   */
  camera: (...args: any[]) => {
    console.log(`${PREFIX}[CAM]`, ...args);
  },

  /**
   * Pose detection logs (TensorFlow, PoseNet, keypoints)
   */
  pose: (...args: any[]) => {
    console.log(`${PREFIX}[POSE]`, ...args);
  },

  /**
   * Form analysis logs (angles, validation, feedback)
   */
  form: (...args: any[]) => {
    console.log(`${PREFIX}[FORM]`, ...args);
  },

  /**
   * Session logs (start, stop, save, reps)
   */
  session: (...args: any[]) => {
    console.log(`${PREFIX}[SESSION]`, ...args);
  },

  /**
   * Network/API logs (GraphQL, Apollo)
   */
  api: (...args: any[]) => {
    console.log(`${PREFIX}[API]`, ...args);
  },

  /**
   * Authentication logs (login, logout, token)
   */
  auth: (...args: any[]) => {
    console.log(`${PREFIX}[AUTH]`, ...args);
  },

  /**
   * UI/UX logs (navigation, screen changes)
   */
  ui: (...args: any[]) => {
    console.log(`${PREFIX}[UI]`, ...args);
  },

  /**
   * Info logs (general information)
   */
  info: (...args: any[]) => {
    console.log(`${PREFIX}[INFO]`, ...args);
  },

  /**
   * Warning logs
   */
  warn: (...args: any[]) => {
    console.warn(`${PREFIX}[WARN]`, ...args);
  },

  /**
   * Error logs
   */
  error: (...args: any[]) => {
    console.error(`${PREFIX}[ERR]`, ...args);
  },

  /**
   * Debug logs (verbose, for development only)
   */
  debug: (...args: any[]) => {
    if (__DEV__) {
      console.log(`${PREFIX}[DEBUG]`, ...args);
    }
  },

  /**
   * Performance/timing logs
   */
  perf: (label: string, startTime: number) => {
    const duration = Date.now() - startTime;
    console.log(`${PREFIX}[PERF] ${label}: ${duration}ms`);
  },
};

/**
 * Create a performance timer
 *
 * Usage:
 *   const timer = logger.startTimer('Pose Detection');
 *   // ... do work ...
 *   timer.end(); // Logs: [PHYSIO][PERF] Pose Detection: 234ms
 */
export const startTimer = (label: string) => {
  const startTime = Date.now();
  return {
    end: () => logger.perf(label, startTime),
  };
};

