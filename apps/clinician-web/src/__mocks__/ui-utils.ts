/**
 * Mock for @physio-ai/ui/lib/utils
 *
 * Used in tests to avoid importing the actual UI library utilities.
 */

export const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(' ');
};
