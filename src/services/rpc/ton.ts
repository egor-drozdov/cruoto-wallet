import { BRAND_CONFIG } from '../../config/brand';
import type { TokenAsset } from '../../types/wallet';
import { fetchWithTimeout, RPC_TIMEOUT_MS, rpcState } from './shared';

export async function fetchTonBalanceWithFailover(tonAddress: string): Promise<number> {
  const endpoints = BRAND_CONFIG.RPC_POOLS.TON;
  for (let i = 0; i < endpoints.length; i++) {
    const url = endpoints[i];
    const start = performance.now();
    try {
      let balanceNano = 0;
      if (url.includes('tonapi.io')) {
        const res = await fetchWithTimeout(`${url}/accounts/${encodeURIComponent(tonAddress)}`, { method: 'GET' });
        if (!res.ok) throw new Error('HTTP error');
        const json = (await res.json()) as { balance?: number };
        balanceNano = Number(json.balance ?? 0);
      } else {
        const res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 1, jsonrpc: '2.0', method: 'getAddressBalance', params: { address: tonAddress } }),
        });
        if (!res.ok) throw new Error('HTTP error');
        const json = (await res.json()) as { result?: string };
        balanceNano = Number(json.result ?? 0);
      }
      rpcState.TON = {
        chain: 'TON',
        activeUrl: url,
        latencyMs: Math.max(5, Math.round(performance.now() - start)),
        failoverCount: rpcState.TON.failoverCount + (i > 0 ? 1 : 0),
        healthy: true,
      };
      return Number.isFinite(balanceNano) ? balanceNano / 1e9 : 0;
    } catch {
      rpcState.TON.failoverCount += 1;
    }
  }
  rpcState.TON.healthy = false;
  return 0;
}

export async function resolveWeb3Domain(input: string): Promise<string | null> {
  const cleaned = input.trim().toLowerCase();
  if (cleaned.endsWith('.ton')) {
    try {
      const res = await fetchWithTimeout(
        `https://tonapi.io/v2/dns/${encodeURIComponent(cleaned)}/resolve`,
        { method: 'GET' },
        RPC_TIMEOUT_MS
      );
      if (res.ok) {
        const json = (await res.json()) as { wallet?: { address?: string } };
        if (json.wallet?.address) return json.wallet.address;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export interface SwapQuoteResult {
  dex: string;
  amountOut: number;
  usdOut: number;
  priceImpactPct: number;
  isLiveQuote: boolean;
  feeRecipientParam: string | null;
  note: string;
}

export async function fetchRealSwapQuote(
  fromToken: TokenAsset,
  toToken: TokenAsset,
  amountIn: number,
  interfaceFeePct: number
): Promise<SwapQuoteResult | null> {
  if (!amountIn || amountIn <= 0) return null;

  const isTonPair =
    fromToken.chain === 'TON' &&
    toToken.chain === 'TON' &&
    fromToken.contractAddress !== 'Pre-Launch' &&
    toToken.contractAddress !== 'Pre-Launch';

  if (isTonPair) {
    try {
      const units = BigInt(Math.max(1, Math.floor(amountIn * 10 ** fromToken.decimals))).toString();
      const url = `https://api.ston.fi/v1/swap/simulate?offer_address=${encodeURIComponent(
        fromToken.contractAddress
      )}&ask_address=${encodeURIComponent(toToken.contractAddress)}&units=${units}&slippage_tolerance=0.005`;
      const res = await fetchWithTimeout(url, { method: 'POST' }, RPC_TIMEOUT_MS);
      if (res.ok) {
        const data = (await res.json()) as { ask_units?: string; price_impact?: string };
        if (data.ask_units) {
          const rawOut = Number(data.ask_units) / 10 ** toToken.decimals;
          const netOut = rawOut * (1 - interfaceFeePct / 100);
          return {
            dex: 'STON.fi (Live API Quote)',
            amountOut: netOut,
            usdOut: netOut * toToken.priceUsd,
            priceImpactPct: Number((Number(data.price_impact ?? 0) * 100).toFixed(2)),
            isLiveQuote: true,
            feeRecipientParam: BRAND_CONFIG.FEE_RECIPIENT_TON,
            note: 'Live on-chain pool simulation fetched directly from api.ston.fi',
          };
        }
      }
    } catch {
      // Fall through to honest reference rate below
    }
  }

  if (!fromToken.priceUsd || !toToken.priceUsd) return null;
  const grossUsd = amountIn * fromToken.priceUsd;
  const netUsd = grossUsd * (1 - interfaceFeePct / 100);
  const amountOut = netUsd / toToken.priceUsd;
  const isCrossChain = fromToken.chain !== toToken.chain;

  return {
    dex: isCrossChain ? 'LI.FI / Cross-Chain Reference Rate' : isTonPair ? 'STON.fi Reference Rate' : '1inch / 0x Reference Rate',
    amountOut,
    usdOut: netUsd,
    priceImpactPct: 0,
    isLiveQuote: false,
    feeRecipientParam: fromToken.chain === 'TON' ? BRAND_CONFIG.FEE_RECIPIENT_TON : BRAND_CONFIG.FEE_RECIPIENT_EVM,
    note: 'Indicative CoinGecko spot rate (connect live DEX router API key for executable orderbook quote)',
  };
}

export function computeMultiDexQuotes(
  fromToken: TokenAsset,
  toToken: TokenAsset,
  amountIn: number,
  interfaceFeePct: number
): { dex: string; amountOut: number; usdOut: number; priceImpactPct: number; isBest: boolean; savingsUsd: number; feeRecipientParam: string | null }[] {
  if (!amountIn || amountIn <= 0 || !fromToken.priceUsd || !toToken.priceUsd) return [];
  const grossUsd = amountIn * fromToken.priceUsd;
  const netUsd = Math.max(0, grossUsd * (1 - interfaceFeePct / 100));
  const isTonPair = fromToken.chain === 'TON' && toToken.chain === 'TON';
  const isCrossChain = fromToken.chain !== toToken.chain;
  return [
    {
      dex: isCrossChain ? 'LI.FI Bridge Reference' : isTonPair ? 'STON.fi Reference' : '1inch / 0x Reference',
      amountOut: netUsd / toToken.priceUsd,
      usdOut: netUsd,
      priceImpactPct: 0,
      isBest: true,
      savingsUsd: 0,
      feeRecipientParam: fromToken.chain === 'TON' ? BRAND_CONFIG.FEE_RECIPIENT_TON : BRAND_CONFIG.FEE_RECIPIENT_EVM,
    },
  ];
}
