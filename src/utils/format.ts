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

/**
 * Coin amount for display: thousands grouped with thin spaces, fewer decimals for big numbers,
 * up to `maxDecimals` for small ones. 42998395.0416 -> "42 998 395.04", 0.000152 -> "0.000152".
 */
export function formatAmount(n: number, maxDecimals = 6): string {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  const decimals = abs >= 1_000_000 ? 2 : abs >= 1 ? 4 : maxDecimals;
  const fixed = Number(n.toFixed(decimals)).toString();
  const plain = /e/i.test(fixed) ? n.toFixed(decimals) : fixed;
  const [int, frac] = plain.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return frac ? `${grouped}.${frac}` : grouped;
}
