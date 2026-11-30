/**
 * Barrel module re-exporting modular RPC services (D23).
 */
export { RPC_TIMEOUT_MS, getRpcHealthSnapshot, areAllRpcNodesDown } from './rpc/shared';
export { callEvmRpcWithFailover, fetchLiveGasStatus } from './rpc/evm';
export {
  fetchTonBalanceWithFailover,
  resolveWeb3Domain,
  fetchRealSwapQuote,
  computeMultiDexQuotes,
  type SwapQuoteResult,
} from './rpc/ton';
export { scanAddressRiskGoPlus, type AddressRiskResult } from './rpc/security';
export {
  CURRENCY_RATES,
  formatCurrency,
  DEFAULT_TOKENS,
  fetchLiveMarketPrices,
  EARN_PROTOCOLS,
  VERIFIED_ECOSYSTEM_DAPPS,
  formatTvl,
  generateAnchoredOhlc,
  type OhlcPoint,
} from './rpc/prices';

import { callEvmRpcWithFailover } from './rpc/evm';
import { fetchTonBalanceWithFailover } from './rpc/ton';

export async function fetchAllRealBalances(tonAddress: string, evmAddress: string): Promise<{
  ton: number;
  ethMainnet: number;
  ethBase: number;
  ethArbitrum: number;
}> {
  const [ton, ethHex, baseHex, arbHex] = await Promise.all([
    fetchTonBalanceWithFailover(tonAddress),
    callEvmRpcWithFailover('ETHEREUM', 'eth_getBalance', [evmAddress, 'latest']),
    callEvmRpcWithFailover('BASE', 'eth_getBalance', [evmAddress, 'latest']),
    callEvmRpcWithFailover('ARBITRUM', 'eth_getBalance', [evmAddress, 'latest']),
  ]);

  const hexToEth = (hex: unknown): number => {
    if (typeof hex !== 'string' || !hex.startsWith('0x')) return 0;
    try {
      return Number(BigInt(hex)) / 1e18;
    } catch {
      return 0;
    }
  };

  return {
    ton,
    ethMainnet: hexToEth(ethHex),
    ethBase: hexToEth(baseHex),
    ethArbitrum: hexToEth(arbHex),
  };
}

export {
  MARKET_COINS,
  FEATURED_SYMBOLS,
  coinIconUrl,
  getLatestSnapshot,
  getFxRate,
  type MarketCoin,
  type MarketSnapshot,
  type PriceQuote,
} from './rpc/market';
