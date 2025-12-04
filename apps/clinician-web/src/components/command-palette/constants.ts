/**
 * Command Palette Constants
 *
 * Configurable values for the command palette feature.
 * Adjust these values as needed without modifying component logic.
 */

/** Maximum number of recent patients to store and display */
export const MAX_RECENT_PATIENTS = 5;

/** Minimum characters required to trigger patient search */
export const MIN_SEARCH_LENGTH = 2;

/** Debounce delay for search input (milliseconds) */
export const SEARCH_DEBOUNCE_MS = 300;

/** Maximum number of search results to fetch */
export const SEARCH_RESULTS_LIMIT = 5;

/** LocalStorage key for recent patients */
export const RECENT_PATIENTS_STORAGE_KEY = 'physioai_recent_patients';

/**
 * Minimum time to display the skeleton loading state (milliseconds).
 * This ensures a smooth visual transition and prevents flickering.
 * Set to 0 to disable minimum display time.
 */
export const MIN_SKELETON_DISPLAY_MS = 400;
