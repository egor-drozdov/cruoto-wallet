/**
 * C19: Format price percentage change.
 * When |change| < 0.05%, returns "0.0%" with neutral tone (no sign, no red/green).
 */
export function formatChangePct(pct: number, decimals = 1): {
  text: string;
  tone: 'positive' | 'negative' | 'neutral';
  color: string;
} {
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.05) {
    return { text: '0.0%', tone: 'neutral', color: 'var(--tx2)' };
  }
  const sign = pct > 0 ? '+' : '';
  return {
    text: `${sign}${pct.toFixed(decimals)}%`,
    tone: pct > 0 ? 'positive' : 'negative',
    color: pct > 0 ? 'var(--ok)' : 'var(--bad)',
  };
}

/**
 * C20: Truncate a URL or address cleanly in the middle while preserving start and suffix.
 */
export function truncateMiddle(str: string, head = 24, tail = 10): string {
  if (!str || str.length <= head + tail + 1) return str;
  return `${str.slice(0, head)}…${str.slice(-tail)}`;
}
