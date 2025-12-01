/**
 * Date/Time Utilities
 *
 * Centralized date and time handling for the Physio AI platform.
 * Handles timezone conversions, date formatting, and prevents common timezone bugs.
 *
 * Key Principles:
 * 1. DATE columns (PostgreSQL) = Calendar dates with NO timezone (e.g., date_of_birth)
 * 2. TIMESTAMPTZ columns = Specific moments in time WITH timezone (e.g., appointments)
 * 3. Always store in UTC, display in user's/location's timezone
 */

/**
 * Format a PostgreSQL DATE column value to YYYY-MM-DD string
 *
 * PostgreSQL DATE columns have no timezone and should represent calendar dates.
 * When pg returns a Date object, we must extract date components WITHOUT timezone conversion.
 *
 * Use for: date_of_birth, medication dates, case start/end dates, etc.
 *
 * @example
 * // PostgreSQL returns Date object for DATE column
 * const dbDate = new Date('2024-01-15T00:00:00Z');
 * formatCalendarDate(dbDate); // '2024-01-15' (no timezone shift)
 */
export function formatCalendarDate(date: Date | string | null | undefined): string | undefined {
  if (!date) return undefined;
  if (typeof date === 'string') return date; // Already formatted

  // Use local date components (no UTC conversion)
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse a YYYY-MM-DD string to a Date object at midnight local time
 *
 * Use when you need to work with a calendar date as a Date object.
 * Creates date at midnight in local timezone (no UTC conversion).
 *
 * @example
 * parseCalendarDate('2024-01-15'); // Date object at 2024-01-15 00:00:00 local
 */
export function parseCalendarDate(dateString: string): Date {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Format a TIMESTAMPTZ (Date object from PostgreSQL) to ISO 8601 string
 *
 * Use for: created_at, updated_at, appointment_date, audit timestamps
 *
 * @example
 * const timestamp = new Date();
 * formatTimestamp(timestamp); // '2024-01-15T22:30:45.123Z'
 */
export function formatTimestamp(date: Date | string | null | undefined): string | undefined {
  if (!date) return undefined;
  if (typeof date === 'string') return date;
  return date.toISOString();
}

/**
 * IANA timezone validation
 *
 * Common US timezones for healthcare clinics:
 * - America/New_York (Eastern)
 * - America/Chicago (Central)
 * - America/Denver (Mountain)
 * - America/Phoenix (Arizona - no DST)
 * - America/Los_Angeles (Pacific)
 * - America/Anchorage (Alaska)
 * - Pacific/Honolulu (Hawaii)
 */
export const COMMON_US_TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Phoenix',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
] as const;

export type CommonUSTimezone = typeof COMMON_US_TIMEZONES[number];

/**
 * Validate IANA timezone string
 *
 * @example
 * isValidTimezone('America/Los_Angeles'); // true
 * isValidTimezone('PST'); // false (use IANA names)
 */
export function isValidTimezone(timezone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Get current timestamp as ISO string (UTC)
 *
 * Use for: setting created_at, updated_at, recorded_date in application code
 */
export function nowUTC(): string {
  return new Date().toISOString();
}

/**
 * Format duration in milliseconds to human-readable string
 *
 * @example
 * formatDuration(3661000); // '1h 1m 1s'
 */
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

/**
 * Calculate age from date of birth
 *
 * @example
 * calculateAge('1990-01-15'); // 34 (as of 2024)
 */
export function calculateAge(dateOfBirth: string | Date): number {
  const dob = typeof dateOfBirth === 'string'
    ? parseCalendarDate(dateOfBirth)
    : dateOfBirth;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }

  return age;
}

/**
 * Check if a date is in the past
 */
export function isPast(date: string | Date): boolean {
  const compareDate = typeof date === 'string'
    ? parseCalendarDate(date)
    : date;
  return compareDate < new Date();
}

/**
 * Check if a date is in the future
 */
export function isFuture(date: string | Date): boolean {
  const compareDate = typeof date === 'string'
    ? parseCalendarDate(date)
    : date;
  return compareDate > new Date();
}

/**
 * Add days to a date (returns new date)
 */
export function addDays(date: string | Date, days: number): string {
  const baseDate = typeof date === 'string'
    ? parseCalendarDate(date)
    : new Date(date);

  const newDate = new Date(baseDate);
  newDate.setDate(newDate.getDate() + days);

  return formatCalendarDate(newDate)!;
}

/**
 * Format appointment date for display
 *
 * Note: For now, formats in UTC. Will be enhanced with timezone support
 * when Migration 002 adds timezone column to appointments.
 *
 * @example
 * formatAppointmentForDisplay(new Date('2024-01-15T22:00:00Z'));
 * // 'Monday, January 15, 2024 at 10:00 PM'
 */
export function formatAppointmentForDisplay(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  return d.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
