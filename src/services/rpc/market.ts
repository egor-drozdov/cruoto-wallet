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
  color: string;
}

export const MARKET_COINS: MarketCoin[] = [
  { cg: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', color: '#F7931A' },
  { cg: 'ethereum', symbol: 'ETH', name: 'Ethereum', color: '#627EEA' },
  { cg: 'tether', symbol: 'USDT', name: 'Tether', color: '#26A17B' },
  { cg: null, symbol: 'CRU', name: 'Cruoto', color: '#C8F03C' },
  { cg: 'the-open-network', symbol: 'TON', name: 'Toncoin', color: '#0098EA' },
  { cg: 'usd-coin', symbol: 'USDC', name: 'USD Coin', color: '#2775CA' },
  { cg: 'binancecoin', symbol: 'BNB', name: 'BNB', color: '#F3BA2F' },
  { cg: 'solana', symbol: 'SOL', name: 'Solana', color: '#9945FF' },
  { cg: 'tron', symbol: 'TRX', name: 'TRON', color: '#EB0029' },
  { cg: 'polygon-ecosystem-token', symbol: 'POL', name: 'Polygon', color: '#8247E5' },
  { cg: 'arbitrum', symbol: 'ARB', name: 'Arbitrum', color: '#28A0F0' },
  { cg: 'notcoin', symbol: 'NOT', name: 'Notcoin', color: '#64748B' },
  { cg: 'wrapped-bitcoin', symbol: 'WBTC', name: 'Wrapped Bitcoin', color: '#F7931A' },
  { cg: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', color: '#C2A633' },
  { cg: 'ripple', symbol: 'XRP', name: 'XRP', color: '#23292F' },
  { cg: 'cardano', symbol: 'ADA', name: 'Cardano', color: '#0033AD' },
  { cg: 'chainlink', symbol: 'LINK', name: 'Chainlink', color: '#2A5ADA' },
  { cg: 'uniswap', symbol: 'UNI', name: 'Uniswap', color: '#FF007A' },
  { cg: 'litecoin', symbol: 'LTC', name: 'Litecoin', color: '#345D9D' },
  { cg: 'dai', symbol: 'DAI', name: 'Dai', color: '#F5AC37' },
  { cg: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', color: '#E84142' },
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
  source: 'coingecko' | 'binance' | 'cache';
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

/** Binance public market-data mirror (CORS enabled, no key). Prices are in USDT, treated as USD. */
const BINANCE_PAIRS: Record<string, string> = {
  bitcoin: 'BTCUSDT',
  ethereum: 'ETHUSDT',
  'the-open-network': 'TONUSDT',
  'usd-coin': 'USDCUSDT',
  binancecoin: 'BNBUSDT',
  solana: 'SOLUSDT',
  tron: 'TRXUSDT',
  'polygon-ecosystem-token': 'POLUSDT',
  arbitrum: 'ARBUSDT',
  notcoin: 'NOTUSDT',
  dogecoin: 'DOGEUSDT',
  ripple: 'XRPUSDT',
  cardano: 'ADAUSDT',
  chainlink: 'LINKUSDT',
  uniswap: 'UNIUSDT',
  litecoin: 'LTCUSDT',
  'avalanche-2': 'AVAXUSDT',
};

async function fromBinance(): Promise<MarketSnapshot> {
  const symbols = encodeURIComponent(JSON.stringify(Object.values(BINANCE_PAIRS)));
  const res = await fetchWithTimeout(
    `https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${symbols}`,
    { method: 'GET' },
    RPC_TIMEOUT_MS
  );
  if (!res.ok) throw new Error(`Binance ${res.status}`);
  const rows = (await res.json()) as { symbol: string; lastPrice: string; priceChangePercent: string }[];
  const bySymbol = new Map(rows.map((r) => [r.symbol, r]));
  const prices: Record<string, PriceQuote> = {};
  for (const [cg, pair] of Object.entries(BINANCE_PAIRS)) {
    const r = bySymbol.get(pair);
    const usd = r ? Number(r.lastPrice) : NaN;
    if (r && Number.isFinite(usd) && usd > 0) {
      prices[cg] = { usd, change24h: Number(Number(r.priceChangePercent).toFixed(2)) };
    }
  }
  if (Object.keys(prices).length === 0) throw new Error('Binance empty');
  // Stablecoins and the wrapped BTC are pegged, so they follow their anchor.
  prices.tether = { usd: 1, change24h: 0 };
  prices.dai = { usd: 1, change24h: 0 };
  if (prices.bitcoin) prices['wrapped-bitcoin'] = { ...prices.bitcoin };
  // Binance has no fiat rates: keep the last known ones.
  return { prices, fx: { ...(latest?.fx ?? FALLBACK_FX) }, at: Date.now(), source: 'binance' };
}

/**
 * Loads live prices and fiat rates. CoinGecko is the primary source; when it is rate limited
 * or unreachable the Binance public data mirror is used. If both fail the last cached snapshot is returned.
 */
export async function refreshMarketSnapshot(): Promise<{ snapshot: MarketSnapshot | null; live: boolean }> {
  for (const source of [fromCoinGecko, fromBinance]) {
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
