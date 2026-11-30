import type { DisplayCurrency } from '../../types/wallet';
import { fetchWithTimeout, RPC_TIMEOUT_MS } from './shared';

/**
 * Market catalogue: every coin the app can show a price and icon for.
 * Icons live in public/coins/<symbol>.png (bundled locally, no external image requests).
 */
export interface MarketCoin {
  /** CoinGecko id (null for the pre-launch $CRU). */
  cg: string | null;
  symbol: string;
  name: string;
  /** Symbol understood by the CryptoCompare fallback source. */
  ccSymbol: string | null;
  color: string;
}

export const MARKET_COINS: MarketCoin[] = [
  { cg: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', ccSymbol: 'BTC', color: '#F7931A' },
  { cg: 'ethereum', symbol: 'ETH', name: 'Ethereum', ccSymbol: 'ETH', color: '#627EEA' },
  { cg: 'tether', symbol: 'USDT', name: 'Tether', ccSymbol: 'USDT', color: '#26A17B' },
  { cg: null, symbol: 'CRU', name: 'Cruoto', ccSymbol: null, color: '#C8F03C' },
  { cg: 'the-open-network', symbol: 'TON', name: 'Toncoin', ccSymbol: 'TON', color: '#0098EA' },
  { cg: 'usd-coin', symbol: 'USDC', name: 'USD Coin', ccSymbol: 'USDC', color: '#2775CA' },
  { cg: 'binancecoin', symbol: 'BNB', name: 'BNB', ccSymbol: 'BNB', color: '#F3BA2F' },
  { cg: 'solana', symbol: 'SOL', name: 'Solana', ccSymbol: 'SOL', color: '#9945FF' },
  { cg: 'tron', symbol: 'TRX', name: 'TRON', ccSymbol: 'TRX', color: '#EB0029' },
  { cg: 'polygon-ecosystem-token', symbol: 'POL', name: 'Polygon', ccSymbol: 'POL', color: '#8247E5' },
  { cg: 'arbitrum', symbol: 'ARB', name: 'Arbitrum', ccSymbol: 'ARB', color: '#28A0F0' },
  { cg: 'notcoin', symbol: 'NOT', name: 'Notcoin', ccSymbol: 'NOT', color: '#64748B' },
  { cg: 'wrapped-bitcoin', symbol: 'WBTC', name: 'Wrapped Bitcoin', ccSymbol: 'WBTC', color: '#F7931A' },
  { cg: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', ccSymbol: 'DOGE', color: '#C2A633' },
  { cg: 'ripple', symbol: 'XRP', name: 'XRP', ccSymbol: 'XRP', color: '#23292F' },
  { cg: 'cardano', symbol: 'ADA', name: 'Cardano', ccSymbol: 'ADA', color: '#0033AD' },
  { cg: 'chainlink', symbol: 'LINK', name: 'Chainlink', ccSymbol: 'LINK', color: '#2A5ADA' },
  { cg: 'uniswap', symbol: 'UNI', name: 'Uniswap', ccSymbol: 'UNI', color: '#FF007A' },
  { cg: 'litecoin', symbol: 'LTC', name: 'Litecoin', ccSymbol: 'LTC', color: '#345D9D' },
  { cg: 'dai', symbol: 'DAI', name: 'Dai', ccSymbol: 'DAI', color: '#F5AC37' },
  { cg: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', ccSymbol: 'AVAX', color: '#E84142' },
];

/** First eight coins shown on the Explore screen (BTC, ETH, USDT, CRU first). */
export const FEATURED_SYMBOLS = ['BTC', 'ETH', 'USDT', 'CRU', 'TON', 'USDC', 'BNB', 'SOL'];

/** Symbols that have a bundled icon file in public/coins. */
const SVG_ICONS = new Set(['CRU', 'BASE']);

export function coinIconUrl(symbol: string): string {
  const s = symbol.toUpperCase();
  const base = import.meta.env.BASE_URL ?? './';
  return `${base}coins/${s.toLowerCase()}.${SVG_ICONS.has(s) ? 'svg' : 'png'}`;
}

export interface PriceQuote {
  usd: number;
  change24h: number;
}

export interface MarketSnapshot {
  prices: Record<string, PriceQuote>;
  /** Units of each display currency per 1 USD. */
  fx: Record<DisplayCurrency, number>;
  at: number;
  source: 'coingecko' | 'cryptocompare' | 'cache';
}

export const FALLBACK_FX: Record<DisplayCurrency, number> = {
  USD: 1,
  EUR: 0.92,
  KZT: 495,
  TRY: 34.8,
  GBP: 0.79,
};

const FIAT: DisplayCurrency[] = ['USD', 'EUR', 'KZT', 'TRY', 'GBP'];
const CACHE_KEY = 'cruoto_market_v1';

function readCache(): MarketSnapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarketSnapshot;
    if (!parsed || typeof parsed.at !== 'number' || !parsed.prices || !parsed.fx) return null;
    return { ...parsed, source: 'cache' };
  } catch {
    return null;
  }
}

function writeCache(s: MarketSnapshot): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(s));
  } catch {
    // storage unavailable or full: the next refresh just fetches again
  }
}

let latest: MarketSnapshot | null = readCache();

export function getLatestSnapshot(): MarketSnapshot | null {
  return latest;
}

export function getFxRate(currency: DisplayCurrency): number {
  const r = latest?.fx[currency];
  return typeof r === 'number' && Number.isFinite(r) && r > 0 ? r : FALLBACK_FX[currency];
}

async function fromCoinGecko(): Promise<MarketSnapshot> {
  const ids = MARKET_COINS.map((c) => c.cg).filter((x): x is string => Boolean(x));
  const vs = FIAT.map((f) => f.toLowerCase()).join(',');
  const res = await fetchWithTimeout(
    `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(',')}&vs_currencies=${vs}&include_24hr_change=true`,
    { method: 'GET' },
    RPC_TIMEOUT_MS
  );
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  const data = (await res.json()) as Record<string, Record<string, number>>;
  const prices: Record<string, PriceQuote> = {};
  for (const [id, row] of Object.entries(data)) {
    if (typeof row.usd === 'number' && row.usd > 0) {
      prices[id] = { usd: row.usd, change24h: Number((row.usd_24h_change ?? 0).toFixed(2)) };
    }
  }
  if (Object.keys(prices).length === 0) throw new Error('CoinGecko empty');
  // Fiat rates come from the same call: USDT priced in each currency divided by its USD price.
  const tether = data.tether;
  const fx = { ...FALLBACK_FX } as Record<DisplayCurrency, number>;
  if (tether && typeof tether.usd === 'number' && tether.usd > 0) {
    for (const f of FIAT) {
      const v = tether[f.toLowerCase()];
      if (typeof v === 'number' && v > 0) fx[f] = v / tether.usd;
    }
    fx.USD = 1;
  }
  return { prices, fx, at: Date.now(), source: 'coingecko' };
}

async function fromCryptoCompare(): Promise<MarketSnapshot> {
  const bySym = new Map<string, MarketCoin>();
  for (const c of MARKET_COINS) if (c.cg && c.ccSymbol) bySym.set(c.ccSymbol, c);
  const fsyms = [...bySym.keys()].join(',');
  const [full, fiat] = await Promise.all([
    fetchWithTimeout(
      `https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${fsyms}&tsyms=USD`,
      { method: 'GET' },
      RPC_TIMEOUT_MS
    ),
    fetchWithTimeout(
      `https://min-api.cryptocompare.com/data/price?fsym=USD&tsyms=${FIAT.filter((f) => f !== 'USD').join(',')}`,
      { method: 'GET' },
      RPC_TIMEOUT_MS
    ),
  ]);
  if (!full.ok) throw new Error(`CryptoCompare ${full.status}`);
  const raw = (await full.json()) as {
    RAW?: Record<string, { USD?: { PRICE?: number; CHANGEPCT24HOUR?: number } }>;
  };
  const prices: Record<string, PriceQuote> = {};
  for (const [sym, row] of Object.entries(raw.RAW ?? {})) {
    const coin = bySym.get(sym);
    const price = row.USD?.PRICE;
    if (coin?.cg && typeof price === 'number' && price > 0) {
      prices[coin.cg] = { usd: price, change24h: Number((row.USD?.CHANGEPCT24HOUR ?? 0).toFixed(2)) };
    }
  }
  if (Object.keys(prices).length === 0) throw new Error('CryptoCompare empty');
  const fx = { ...FALLBACK_FX } as Record<DisplayCurrency, number>;
  if (fiat.ok) {
    const f = (await fiat.json()) as Record<string, number>;
    for (const cur of FIAT) {
      if (cur !== 'USD' && typeof f[cur] === 'number' && f[cur] > 0) fx[cur] = f[cur];
    }
  }
  return { prices, fx, at: Date.now(), source: 'cryptocompare' };
}

/**
 * Loads live prices and fiat rates. CoinGecko is the primary source; when it is rate limited
 * or unreachable CryptoCompare is used. If both fail the last cached snapshot is returned.
 */
export async function refreshMarketSnapshot(): Promise<{ snapshot: MarketSnapshot | null; live: boolean }> {
  for (const source of [fromCoinGecko, fromCryptoCompare]) {
    try {
      const snap = await source();
      latest = snap;
      writeCache(snap);
      return { snapshot: snap, live: true };
    } catch {
      // try next source
    }
  }
  return { snapshot: latest, live: false };
}
