import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DerivedAccount, GasStatus, NftAsset, RpcHealthStatus, TokenAsset, WatchOnlyAccount } from '../types/wallet';
import {
  DEFAULT_TOKENS,
  areAllRpcNodesDown,
  fetchLiveGasStatus,
  fetchLiveMarketPrices,
  getRpcHealthSnapshot,
} from '../services/blockchainRpc';
import { usePersistedState } from './usePersistedState';
import { fetchBalances, watchAsAccount, type BalanceMap } from '../services/chains/balances';
import { chainFamily } from '../services/addressing';
import { mergeWithCatalog } from '../services/chains/catalog';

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
  // Bring older stored portfolios up to date with the token catalogue once at startup
  useEffect(() => {
    setTokens((prev) => mergeWithCatalog(prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;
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
  // Which account's balances have been asked from the network at least once (success or not).
  // Until then the UI shows placeholders instead of a misleading $0.00.
  const balanceKey = activeWatchOnly
    ? `w:${activeWatchOnly.id}`
    : activeAccount && isUnlocked
    ? `a:${activeAccount.tonAddress}:${activeAccount.evmAddress}`
    : null;
  const [loadedBalanceKey, setLoadedBalanceKey] = useState<string | null>(null);
  const balancesReady = balanceKey === null || loadedBalanceKey === balanceKey;

  // Balances of the watched (read-only) address, read from the network. Never mixed into the user's own tokens.
  const [watchBalances, setWatchBalances] = useState<{ id: string; balances: BalanceMap } | null>(null);
  const watchTokens = useMemo<TokenAsset[]>(() => {
    if (!activeWatchOnly) return [];
    const bal = watchBalances?.id === activeWatchOnly.id ? watchBalances.balances : {};
    return tokens
      .filter((t) => chainFamily(t.chain) === activeWatchOnly.chain && t.contractAddress !== 'Pre-Launch')
      .map((t) => ({ ...t, balance: bal[t.id] ?? 0 }))
      .sort((a, b) => b.balance * b.priceUsd - a.balance * a.priceUsd);
  }, [activeWatchOnly, watchBalances, tokens]);

  const totalPortfolioUsd = useMemo(() => {
    if (activeWatchOnly) return watchTokens.reduce((sum, t) => sum + t.balance * t.priceUsd, 0);
    return tokens.reduce((sum, t) => sum + t.balance * t.priceUsd, 0);
  }, [tokens, activeWatchOnly, watchTokens]);

  const refreshLiveData = useCallback(async () => {
    setIsRefreshing(true);
    const key = balanceKey;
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

      let realBalances: BalanceMap | null = null;
      if (activeAccount && isUnlocked && !activeWatchOnly) {
        realBalances = await fetchBalances(activeAccount, tokensRef.current);
      }
      if (activeWatchOnly) {
        const wb = await fetchBalances(watchAsAccount(activeWatchOnly), tokensRef.current);
        // A network that did not answer this time keeps its last known balance instead of dropping to 0.
        setWatchBalances((prev) => ({
          id: activeWatchOnly.id,
          balances: { ...(prev?.id === activeWatchOnly.id ? prev.balances : {}), ...wb },
        }));
      }

      setTokens((prev) =>
        prev.map((t) => {
          const livePrice = t.coingeckoId ? priceRes.prices[t.coingeckoId] : undefined;
          let updatedBalance = t.balance;
          if (realBalances && typeof realBalances[t.id] === 'number') updatedBalance = realBalances[t.id];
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
      setLoadedBalanceKey(key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- balanceKey is derived from these same inputs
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
    watchTokens,
    nfts,
    gasStatus,
    rpcHealth,
    isRefreshing,
    balancesReady,
    pricesStale,
    networkUnavailable,
    lastUpdatedAt,
    totalPortfolioUsd,
    refreshLiveData,
    addCustomToken,
  };
}
