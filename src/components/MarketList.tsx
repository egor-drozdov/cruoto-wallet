import React, { useMemo, useState } from 'react';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import {
  FEATURED_SYMBOLS,
  MARKET_COINS,
  formatCurrency,
  getLatestSnapshot,
  type MarketCoin,
} from '../services/blockchainRpc';
import { formatChangePct } from '../utils/format';
import { t as tr } from '../i18n';
import { CoinIcon } from './CoinIcon';
import type { CoinChain, TokenAsset } from '../types/wallet';

const COIN_CHAIN: Record<string, CoinChain> = {
  BTC: 'BITCOIN',
  ETH: 'ETHEREUM',
  USDT: 'TON',
  USDC: 'BASE',
  TON: 'TON',
  CRU: 'TON',
  BNB: 'BNB',
  TRX: 'TRON',
  POL: 'POLYGON',
  ARB: 'ARBITRUM',
  NOT: 'TON',
  WBTC: 'ETHEREUM',
  LINK: 'ETHEREUM',
  UNI: 'ETHEREUM',
  DAI: 'ETHEREUM',
};

/**
 * Live market list for the Explore screen: BTC, ETH, USDT, $CRU first, then the rest.
 * Shows 8 coins by default with an "All coins" view that has search.
 */
export const MarketList: React.FC = () => {
  const { tokens, currency, setSelectedToken, openModal, setActiveTab } = useWallet();
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState('');
  const snapshot = getLatestSnapshot();

  const rows = useMemo(() => {
    const quoteFor = (coin: MarketCoin) => {
      const q = coin.cg ? snapshot?.prices[coin.cg] : undefined;
      if (q) return q;
      const held = tokens.find((t) => t.symbol === coin.symbol && t.priceUsd > 0);
      return held ? { usd: held.priceUsd, change24h: held.change24h } : null;
    };
    const featured = FEATURED_SYMBOLS.map((s) => MARKET_COINS.find((c) => c.symbol === s)).filter(
      (c): c is MarketCoin => Boolean(c)
    );
    const base = showAll ? MARKET_COINS : featured;
    const q = query.trim().toLowerCase();
    const list = q
      ? base.filter((c) => c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
      : base;
    return list.map((coin) => ({ coin, quote: quoteFor(coin) }));
  }, [snapshot, tokens, showAll, query]);

  const openCoin = (coin: MarketCoin, quote: { usd: number; change24h: number } | null) => {
    if (coin.symbol === 'CRU') {
      setActiveTab('bonuses');
      return;
    }
    const held = tokens.find((t) => t.symbol === coin.symbol);
    const token: TokenAsset = held ?? {
      id: `market-${coin.symbol.toLowerCase()}`,
      symbol: coin.symbol,
      name: coin.name,
      chain: COIN_CHAIN[coin.symbol] ?? 'OTHER',
      contractAddress: '',
      decimals: 18,
      balance: 0,
      priceUsd: quote?.usd ?? 0,
      change24h: quote?.change24h ?? 0,
      verified: true,
      logoColor: coin.color,
      coingeckoId: coin.cg ?? undefined,
    };
    setSelectedToken({
      ...token,
      priceUsd: quote?.usd ?? token.priceUsd,
      change24h: quote?.change24h ?? token.change24h,
    });
    openModal('token-detail', false);
  };

  return (
    <div className="space-y-3">
      {showAll && (
        <div
          className="flex items-center gap-2 px-3.5 h-11 rounded-[14px]"
          style={{ backgroundColor: 'var(--surf)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--tx2)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('wallet.searchCoins')}
            className="flex-1 bg-transparent outline-none text-[14px]"
            style={{ color: 'var(--tx)' }}
          />
        </div>
      )}

      {rows.map(({ coin, quote }, i) => {
        const isCru = coin.symbol === 'CRU';
        const ch = formatChangePct(quote?.change24h ?? 0);
        return (
          <button
            key={coin.symbol}
            onClick={() => openCoin(coin, quote)}
            className="tap w-full cru-card p-3 flex items-center gap-3 text-left anim-pop"
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
          >
            <CoinIcon symbol={coin.symbol} size={46} />
            <div className="flex-1 min-w-0">
              <div className="text-[16px] font-semibold truncate">
                {isCru ? '$CRU' : coin.symbol}
                <span className="ml-1.5 text-[13px] font-medium" style={{ color: 'var(--tx2)' }}>
                  {coin.name}
                </span>
              </div>
              <div className="text-[12px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                {isCru ? tr('wallet.cruSoon') : tr('wallet.indicativeRate')}
              </div>
            </div>
            <div className="text-right tabular-nums">
              {isCru ? (
                <div
                  className="text-[12px] font-bold px-2.5 py-1 rounded-full"
                  style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                >
                  {tr('wallet.soon')}
                </div>
              ) : quote ? (
                <>
                  <div className="text-[16px] font-semibold">{formatCurrency(quote.usd, currency)}</div>
                  <div className="text-[13px] mt-0.5 font-medium" style={{ color: ch.color }}>
                    {ch.text}
                  </div>
                </>
              ) : (
                <div className="sk w-16 h-5 rounded-md" />
              )}
            </div>
          </button>
        );
      })}

      {rows.length === 0 && (
        <div className="text-center text-[13px] py-4" style={{ color: 'var(--tx2)' }}>
          {tr('wallet.noResults')}
        </div>
      )}

      <button
        onClick={() => {
          setShowAll((v) => !v);
          setQuery('');
        }}
        className="tap w-full h-11 rounded-[14px] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
        style={{ backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}
      >
        {showAll ? tr('wallet.showFewer') : tr('wallet.allCoins')}
        {showAll ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
    </div>
  );
};
