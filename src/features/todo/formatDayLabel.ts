const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** 'YYYY-MM-DD' (local) → "Tue, Dec 8". */
export function formatDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = y && m && d ? new Date(y, m - 1, d) : new Date();
  return dateFormat.format(date);
}
