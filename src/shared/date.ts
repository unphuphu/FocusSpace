/** Local calendar date as 'YYYY-MM-DD' (NOT UTC). */
export function localDateKey(d: Date = new Date()): string {
  return d.toLocaleDateString('en-CA');
}

/** Milliseconds until the next local midnight. */
export function msUntilNextMidnight(now: Date = new Date()): number {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now.getTime();
}
