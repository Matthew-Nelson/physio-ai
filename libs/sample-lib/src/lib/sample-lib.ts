export function sampleLib(): string {
  return 'sample-lib';
}

export function addNumbers(a: number, b: number): number {
  return a + b;
}

export function getCurrentTime(): string {
  return new Date().toISOString();
}
