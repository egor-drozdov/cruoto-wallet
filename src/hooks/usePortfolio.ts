import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DerivedAccount, GasStatus, NftAsset, RpcHealthStatus, TokenAsset, WatchOnlyAccount } from '../types/wallet';
import {
  DEFAULT_TOKENS,
  areAllRpcNodesDown,
  fetchAllRealBalances,
  fetchLiveGasStatus,
  fetchLiveMarketPrices,
  getRpcHealthSnapshot,
} from '../services/blockchainRpc';
import { usePersistedState } from './usePersistedState';

const STALE_DATA_MS = 5 * 60 * 1000;

export function usePortfolio(params: {
  activeAccount: DerivedAccount | null;
  isUnlocked: boolean;
  activeWatchOnly: WatchOnlyAccount | null;
  onQuotaError: () => void;
}) {
  const { activeAccount, isUnlocked, activeWatchOnly, onQuotaError } = params;

  const [tokens, setTokens] = usePersistedState<TokenAsset[]>(
    'cruoto_portfolio_cache_v1',
    DEFAULT_TOKENS,
    onQuotaError
  );
  const [nfts] = useState<NftAsset[]>([]);
  const [gasStatus, setGasStatus] = useState<GasStatus>({
    level: 'low',
    tonFeeUsd: 0.003,
    evmGwei: 11,
    baseFeeUsd: 0.002,
  });
  const [rpcHealth, setRpcHealth] = useState<RpcHealthStatus[]>(getRpcHealthSnapshot());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pricesStale, setPricesStale] = useState(false);
  const [networkUnavailable, setNetworkUnavailable] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);

  const totalPortfolioUsd = useMemo(() => {
    if (activeWatchOnly) return activeWatchOnly.cachedUsdValue;
    return tokens.reduce((sum, t) => sum + t.balance * t.priceUsd, 0);
  }, [tokens, activeWatchOnly]);

  const refreshLiveData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [priceRes, gas] = await Promise.all([fetchLiveMarketPrices(), fetchLiveGasStatus()]);
      const now = Date.now();
      if (priceRes.ok) {
        setLastUpdatedAt(now);
        setPricesStale(false);
      } else {
        setPricesStale(true);
      }
      setGasStatus(gas);

      let realBalances: { ton: number; ethMainnet: number; ethBase: number; ethArbitrum: number } | null = null;
      if (activeAccount && isUnlocked && !activeWatchOnly) {
        realBalances = await fetchAllRealBalances(activeAccount.tonAddress, activeAccount.evmAddress);
      }

      setTokens((prev) =>
        prev.map((t) => {
          const livePrice = t.coingeckoId ? priceRes.prices[t.coingeckoId] : undefined;
          let updatedBalance = t.balance;
          if (realBalances) {
            if (t.id === 'ton-native') updatedBalance = realBalances.ton;
            if (t.id === 'eth-base') updatedBalance = realBalances.ethBase;
          }
          return {
            ...t,
            priceUsd: livePrice ? livePrice.usd : t.priceUsd,
            change24h: livePrice ? livePrice.change24h : t.change24h,
            balance: updatedBalance,
          };
        })
      );
      setRpcHealth(getRpcHealthSnapshot());
      setNetworkUnavailable(areAllRpcNodesDown() || (!priceRes.ok && !navigator.onLine));
    } finally {
      setIsRefreshing(false);
    }
  }, [activeAccount, isUnlocked, activeWatchOnly, setTokens]);

  useEffect(() => {
    refreshLiveData();
    const interval = setInterval(refreshLiveData, 45_000);
    return () => clearInterval(interval);
  }, [refreshLiveData]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (lastUpdatedAt && Date.now() - lastUpdatedAt > STALE_DATA_MS) {
        setPricesStale(true);
      }
    }, 30_000);
    return () => clearInterval(timer);
  }, [lastUpdatedAt]);

  const addCustomToken = useCallback(
    (t: TokenAsset) => {
      setTokens((prev) => [...prev, t]);
    },
    [setTokens]
  );

  return {
    tokens,
    nfts,
    gasStatus,
    rpcHealth,
    isRefreshing,
    pricesStale,
    networkUnavailable,
    lastUpdatedAt,
    totalPortfolioUsd,
    refreshLiveData,
    addCustomToken,
  };
}
