import { BRAND_CONFIG } from '../../config/brand';
import type { DisplayCurrency, TokenAsset } from '../../types/wallet';
import { getFxRate, refreshMarketSnapshot } from './market';

export const CURRENCY_RATES: Record<DisplayCurrency, { symbol: string; rate: number; label: string }> = {
  // `rate` is the live number of units per 1 USD (see market.ts); fallback constants are used offline.
  USD: { symbol: '$', get rate() { return getFxRate('USD'); }, label: 'USD' },
  EUR: { symbol: '€', get rate() { return getFxRate('EUR'); }, label: 'EUR' },
  KZT: { symbol: '₸', get rate() { return getFxRate('KZT'); }, label: 'KZT' },
  TRY: { symbol: '₺', get rate() { return getFxRate('TRY'); }, label: 'TRY' },
  GBP: { symbol: '£', get rate() { return getFxRate('GBP'); }, label: 'GBP' },
};

export function formatCurrency(usdAmount: number, currency: DisplayCurrency, hide = false): string {
  if (hide) return '••••••';
  if (!Number.isFinite(usdAmount)) return `${CURRENCY_RATES[currency].symbol}0.00`;
  const cfg = CURRENCY_RATES[currency];
  const converted = usdAmount * cfg.rate;
  const abs = Math.abs(converted);
  const formatted =
    abs === 0
      ? '0.00'
      : abs >= 1000
      ? converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : abs >= 1
      ? converted.toFixed(2)
      : converted.toFixed(4);
  return `${cfg.symbol}${formatted}`;
}

export { DEFAULT_TOKENS } from '../chains/catalog';

export async function fetchLiveMarketPrices(): Promise<{
  prices: Record<string, { usd: number; change24h: number }>;
  ok: boolean;
}> {
  const { snapshot, live } = await refreshMarketSnapshot();
  return { prices: snapshot?.prices ?? {}, ok: live };
}

// Earn platforms and the ecosystem list live in src/config (TON-only, per Telegram's rules for Mini Apps).

export function formatTvl(billions: number): string {
  if (billions >= 1) return `$${billions.toFixed(1)}B`;
  return `$${Math.round(billions * 1000)}M`;
}

