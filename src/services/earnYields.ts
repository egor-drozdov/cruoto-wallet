/**
 * Optional live APY for a few TON pools from the public DefiLlama yields API (no key).
 * Needs https://yields.llama.fi in the CSP connect-src; without it the card shows "see site".
 * Numbers are never invented: anything that cannot be fetched or looks stale is dropped.
 */
export interface YieldInfo {
  apy: number;
  /** Timestamp (ms) of the data point. */
  at: number;
}

const CACHE_KEY = 'cruoto_earn_yields_v1';
const TTL = 60 * 60 * 1000;
const MAX_AGE = 14 * 24 * 60 * 60 * 1000;

export function parseLlamaChart(json: unknown, now: number = Date.now()): YieldInfo | null {
  const data = (json as { data?: unknown } | null)?.data;
  if (!Array.isArray(data) || data.length === 0) return null;
  const last = data[data.length - 1] as { apy?: unknown; timestamp?: unknown };
  const apy = typeof last?.apy === 'number' ? last.apy : NaN;
  const at = typeof last?.timestamp === 'string' ? Date.parse(last.timestamp) : NaN;
  if (!Number.isFinite(apy) || !Number.isFinite(at)) return null;
  if (apy < 0 || apy > 300 || now - at > MAX_AGE) return null;
  return { apy, at };
}

function readCache(): { at: number; data: Record<string, YieldInfo> } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function fetchYields(poolIds: string[]): Promise<Record<string, YieldInfo>> {
  const cached = readCache();
  if (cached && Date.now() - cached.at < TTL) return cached.data;
  const out: Record<string, YieldInfo> = {};
  await Promise.all(
    poolIds.map(async (id) => {
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 8000);
        const res = await fetch(`https://yields.llama.fi/chart/${id}`, { signal: ctl.signal });
        clearTimeout(timer);
        if (!res.ok) return;
        const info = parseLlamaChart(await res.json());
        if (info) out[id] = info;
      } catch {
        /* offline or blocked: show "see site" */
      }
    })
  );
  if (Object.keys(out).length > 0) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: out }));
    } catch {
      /* ignore */
    }
    return out;
  }
  return cached?.data ?? {};
}
