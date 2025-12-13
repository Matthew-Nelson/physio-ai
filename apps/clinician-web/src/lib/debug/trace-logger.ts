/**
 * Client-Side Trace Logger
 *
 * Structured logging for debugging ROM capture and other features.
 *
 * Features:
 * - Enable/disable via localStorage or URL param
 * - Log levels: trace, debug, info, warn, error
 * - Component/module filtering
 * - Timestamped entries
 * - Log buffer for export
 * - Performance timing
 *
 * Usage:
 *   import { trace, debug, info, warn, error } from '@/lib/debug/trace-logger';
 *
 *   trace('CaptureScreen', 'Frame processed', { angle: 45, confidence: 0.92 });
 *   debug('MediaPipe', 'Pose detected', { landmarks: 33 });
 *
 * Enable logging:
 *   - localStorage.setItem('DEBUG_ROM', 'true')
 *   - Add ?debug=rom to URL
 *   - localStorage.setItem('DEBUG_LEVEL', 'trace') // trace|debug|info|warn|error
 *   - localStorage.setItem('DEBUG_FILTER', 'MediaPipe,CaptureScreen') // comma-separated
 */

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  component: string;
  message: string;
  data?: unknown;
  duration?: number;
}

// Log level priority (lower = more verbose)
const LOG_LEVELS: Record<LogLevel, number> = {
  trace: 0,
  debug: 1,
  info: 2,
  warn: 3,
  error: 4,
};

// Configuration
let isEnabled = false;
let minLevel: LogLevel = 'debug';
let componentFilter: string[] = [];
let logBuffer: LogEntry[] = [];
const MAX_BUFFER_SIZE = 1000;

// Timing map for performance tracking
const timings: Map<string, number> = new Map();

/**
 * Initialize logger from localStorage/URL params
 */
function initLogger() {
  if (typeof window === 'undefined') return;

  // Check URL param
  const urlParams = new URLSearchParams(window.location.search);
  const debugParam = urlParams.get('debug');

  // Check localStorage
  const debugStorage = localStorage.getItem('DEBUG_ROM');
  const levelStorage = localStorage.getItem('DEBUG_LEVEL') as LogLevel | null;
  const filterStorage = localStorage.getItem('DEBUG_FILTER');

  // Enable if URL param or localStorage is set
  isEnabled = debugParam === 'rom' || debugParam === 'true' || debugStorage === 'true';

  // Set level
  if (levelStorage && LOG_LEVELS[levelStorage] !== undefined) {
    minLevel = levelStorage;
  }

  // Set filter
  if (filterStorage) {
    componentFilter = filterStorage.split(',').map((s) => s.trim().toLowerCase());
  }

  if (isEnabled) {
    console.log(
      '%c🔍 ROM Debug Logger Enabled',
      'background: #3b82f6; color: white; padding: 4px 8px; border-radius: 4px;',
      { level: minLevel, filter: componentFilter.length > 0 ? componentFilter : 'all' }
    );
  }
}

// Initialize on load
if (typeof window !== 'undefined') {
  initLogger();
}

/**
 * Check if logging should occur for this component/level
 */
function shouldLog(level: LogLevel, component: string): boolean {
  if (!isEnabled) return false;
  if (LOG_LEVELS[level] < LOG_LEVELS[minLevel]) return false;
  if (componentFilter.length > 0) {
    const compLower = component.toLowerCase();
    if (!componentFilter.some((f) => compLower.includes(f))) return false;
  }
  return true;
}

/**
 * Format timestamp
 */
function formatTimestamp(): string {
  const now = new Date();
  return now.toISOString().split('T')[1].slice(0, -1); // HH:MM:SS.mmm
}

/**
 * Get console style for log level
 */
function getStyle(level: LogLevel): string {
  const styles: Record<LogLevel, string> = {
    trace: 'color: #9ca3af;', // gray
    debug: 'color: #60a5fa;', // blue
    info: 'color: #34d399;', // green
    warn: 'color: #fbbf24;', // yellow
    error: 'color: #f87171; font-weight: bold;', // red
  };
  return styles[level];
}

/**
 * Core logging function
 */
function log(level: LogLevel, component: string, message: string, data?: unknown, duration?: number) {
  if (!shouldLog(level, component)) return;

  const timestamp = formatTimestamp();
  const entry: LogEntry = { timestamp, level, component, message, data, duration };

  // Add to buffer
  logBuffer.push(entry);
  if (logBuffer.length > MAX_BUFFER_SIZE) {
    logBuffer.shift();
  }

  // Console output
  const prefix = `[${timestamp}] [${level.toUpperCase()}] [${component}]`;
  const style = getStyle(level);

  if (duration !== undefined) {
    console.log(`%c${prefix} ${message} (${duration.toFixed(1)}ms)`, style, data ?? '');
  } else if (data !== undefined) {
    console.log(`%c${prefix} ${message}`, style, data);
  } else {
    console.log(`%c${prefix} ${message}`, style);
  }
}

// Public logging functions
export function trace(component: string, message: string, data?: unknown) {
  log('trace', component, message, data);
}

export function debug(component: string, message: string, data?: unknown) {
  log('debug', component, message, data);
}

export function info(component: string, message: string, data?: unknown) {
  log('info', component, message, data);
}

export function warn(component: string, message: string, data?: unknown) {
  log('warn', component, message, data);
}

export function error(component: string, message: string, data?: unknown) {
  log('error', component, message, data);
}

/**
 * Start a performance timing
 */
export function timeStart(label: string) {
  if (!isEnabled) return;
  timings.set(label, performance.now());
}

/**
 * End a performance timing and log it
 */
export function timeEnd(component: string, label: string, data?: unknown) {
  if (!isEnabled) return;
  const start = timings.get(label);
  if (start) {
    const duration = performance.now() - start;
    timings.delete(label);
    log('debug', component, label, data, duration);
  }
}

/**
 * Log a frame with common frame data
 */
export function logFrame(
  component: string,
  frameNumber: number,
  data: {
    angle?: number | null;
    confidence?: number;
    isStable?: boolean;
    landmarks?: number;
    [key: string]: unknown;
  }
) {
  // Only log every 10th frame at trace level to avoid spam
  if (frameNumber % 10 !== 0) return;
  trace(component, `Frame #${frameNumber}`, data);
}

/**
 * Log phase transition
 */
export function logPhase(component: string, from: string, to: string, data?: unknown) {
  info(component, `Phase: ${from} → ${to}`, data);
}

/**
 * Log readiness check
 */
export function logReadiness(
  component: string,
  data: {
    isReady: boolean;
    positionValid: boolean;
    signalDetected: boolean;
    message: string;
  }
) {
  const level = data.isReady ? 'info' : 'debug';
  log(level, component, 'Readiness check', data);
}

/**
 * Get all logged entries
 */
export function getLogBuffer(): LogEntry[] {
  return [...logBuffer];
}

/**
 * Clear log buffer
 */
export function clearLogBuffer() {
  logBuffer = [];
}

/**
 * Export logs as JSON string
 */
export function exportLogs(): string {
  return JSON.stringify(logBuffer, null, 2);
}

/**
 * Download logs as file
 */
export function downloadLogs(filename?: string) {
  const data = exportLogs();
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `rom-debug-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Enable logging programmatically
 */
export function enableLogging(level: LogLevel = 'debug', filter?: string[]) {
  isEnabled = true;
  minLevel = level;
  if (filter) componentFilter = filter.map((s) => s.toLowerCase());

  if (typeof window !== 'undefined') {
    localStorage.setItem('DEBUG_ROM', 'true');
    localStorage.setItem('DEBUG_LEVEL', level);
    if (filter) localStorage.setItem('DEBUG_FILTER', filter.join(','));
  }

  console.log(
    '%c🔍 ROM Debug Logger Enabled',
    'background: #3b82f6; color: white; padding: 4px 8px; border-radius: 4px;',
    { level, filter: filter || 'all' }
  );
}

/**
 * Disable logging programmatically
 */
export function disableLogging() {
  isEnabled = false;

  if (typeof window !== 'undefined') {
    localStorage.removeItem('DEBUG_ROM');
    localStorage.removeItem('DEBUG_LEVEL');
    localStorage.removeItem('DEBUG_FILTER');
  }

  console.log(
    '%c🔍 ROM Debug Logger Disabled',
    'background: #6b7280; color: white; padding: 4px 8px; border-radius: 4px;'
  );
}

/**
 * Check if logging is enabled
 */
export function isLoggingEnabled(): boolean {
  return isEnabled;
}

// Expose to window for console access
if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).romDebug = {
    enable: enableLogging,
    disable: disableLogging,
    export: exportLogs,
    download: downloadLogs,
    clear: clearLogBuffer,
    getBuffer: getLogBuffer,
    isEnabled: isLoggingEnabled,
  };
}
