import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  ChevronDown,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { fetchRealSwapQuote, formatCurrency, type SwapQuoteResult } from '../services/blockchainRpc';
import { formatChangePct } from '../utils/format';
import { t as tr, L } from '../i18n';
import { TokenPicker } from './TokenPicker';

type SwapMode = 'instant' | 'bridge' | 'limit' | 'dust';

export const SwapTab: React.FC = () => {
  const {
    hasVault,
    tokens,
    currency,
    feeTier,
    activeAccount,
    openModal,
    requestWalletAction,
    recordTx,
    claimQuest,
    limitOrders,
    addLimitOrder,
    cancelLimitOrder,
    showToast,
    beta,
    executeTonSwap,
    setSelectedTx,
  } = useWallet();

  const [mode, setMode] = useState<SwapMode>('instant');
  const [confirmLive, setConfirmLive] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [fromId, setFromId] = useState('ton-native');
  const [toId, setToId] = useState('usdt-ton');
  const [amountIn, setAmountIn] = useState('10');
  const [mevShield, setMevShield] = useState(true);
  const [limitKind, setLimitKind] = useState<'LIMIT' | 'TAKE_PROFIT' | 'STOP_LOSS'>('LIMIT');
  const [triggerPrice, setTriggerPrice] = useState('5.80');
  const [quote, setQuote] = useState<SwapQuoteResult | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  const pickable = useMemo(() => tokens.filter((t) => t.chain !== 'OTHER'), [tokens]);
  const fromToken = tokens.find((t) => t.id === fromId) ?? tokens[0];
  const toToken = tokens.find((t) => t.id === toId) ?? tokens[1];
  const amountNum = Number(amountIn) || 0;
  // A real swap needs the Beta switch, two different TON assets, enough balance and a live STON.fi quote.
  const canLive =
    beta.LIVE_TON_SWAPS &&
    mode === 'instant' &&
    fromToken.chain === 'TON' &&
    toToken.chain === 'TON' &&
    fromToken.id !== toToken.id &&
    fromToken.contractAddress !== 'Pre-Launch' &&
    toToken.contractAddress !== 'Pre-Launch' &&
    amountNum > 0 &&
    fromToken.balance >= amountNum &&
    Boolean(hasVault);

  useEffect(() => {
    setConfirmLive(false);
  }, [fromId, toId, amountIn, mode]);

  useEffect(() => {
    let cancelled = false;
    if (amountNum <= 0) {
      setQuote(null);
      return;
    }
    setLoadingQuote(true);
    const t = setTimeout(async () => {
      const q = await fetchRealSwapQuote(fromToken, toToken, amountNum, feeTier.swapFeePct);
      if (!cancelled) {
        setQuote(q);
        setLoadingQuote(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [fromToken, toToken, amountNum, feeTier.swapFeePct]);

  const trendingMovers = useMemo(
    () =>
      [...tokens]
        .filter((t) => t.priceUsd > 0)
        .sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h))
        .slice(0, 5),
    [tokens]
  );

  const handleSwapModeChange = (m: SwapMode) => {
    setMode(m);
    if (m === 'bridge') {
      setFromId('usdt-ton');
      setToId('usdc-base');
    } else if (m === 'dust') {
      setFromId('not-ton');
      setToId('cru-ton');
    }
  };

  const executeLiveSwap = () => {
    requestWalletAction(async () => {
      if (!confirmLive) {
        setConfirmLive(true);
        return;
      }
      setSwapping(true);
      try {
        const res = await executeTonSwap({ from: fromToken, to: toToken, amount: amountNum });
        claimQuest('first-swap');
        showToast(
          L('Swap sent. You receive at least {min} {symbol}; otherwise your funds are refunded.', {
            min: res.minOut.toFixed(4),
            symbol: toToken.symbol,
          })
        );
        setConfirmLive(false);
        setSelectedTx(res.tx);
        openModal('explorer');
      } catch (err) {
        showToast(`${L('Swap failed')}: ${err instanceof Error ? err.message : 'error'}`);
      } finally {
        setSwapping(false);
      }
    });
  };

  const executeSwap = () => {
    if (canLive) {
      executeLiveSwap();
      return;
    }
    requestWalletAction(() => {
      if (!quote || amountNum <= 0) return;
      const simId = `SIM-SWAP-${Date.now().toString(36).toUpperCase()}`;
      recordTx({
        hash: simId,
        type: 'swap',
        chain: fromToken.chain,
        status: 'simulated',
        from: fromToken.chain === 'TON' ? activeAccount?.tonAddress ?? '' : activeAccount?.evmAddress ?? '',
        to: quote.dex,
        symbol: `${fromToken.symbol}→${toToken.symbol}`,
        amount: amountNum,
        usdValue: amountNum * fromToken.priceUsd,
        networkFeeNative: 0,
        networkFeeSymbol: fromToken.chain === 'TON' ? 'TON' : 'ETH',
        networkFeeUsd: 0,
        dexRoute: `${quote.dex} (${quote.isLiveQuote ? 'Live Quote' : 'Reference Rate'})`,
        interfaceFeeUsd: amountNum * fromToken.priceUsd * (feeTier.swapFeePct / 100),
      });
      claimQuest('first-swap');
      showToast(L('Simulated swap preview ({id}): no on-chain funds moved.', { id: simId }));
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">{tr('swap.title')}</h1>
        <span
          className="text-[12px] font-semibold px-2.5 py-1 rounded-full"
          style={{ backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}
        >
          {L('Fee')} {feeTier.swapFeePct.toFixed(2)}%
        </span>
      </div>

      {/* C17: 4 Sub-Mode Pills fitting cleanly on 375px without clipping */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            ['instant', tr('swap.modeInstant')],
            ['bridge', tr('swap.modeBridge')],
            ['limit', tr('swap.modeLimit')],
            ['dust', tr('swap.modeDust')],
          ] as const
        ).map(([k, lbl]) => {
          const active = mode === k;
          return (
            <button
              key={k}
              onClick={() => handleSwapModeChange(k)}
              className="tap px-1.5 h-9 rounded-[12px] text-[12px] font-semibold whitespace-nowrap truncate"
              style={
                active
                  ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                  : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }
              }
            >
              {lbl}
              {k === 'bridge' && (
                <span className="ml-1 text-[9px] font-bold opacity-70">{tr('swap.soon')}</span>
              )}
            </button>
          );
        })}
      </div>

      {mode === 'bridge' && (
        <div className="cru-card p-4 space-y-1.5 anim-pop">
          <div className="text-[15px] font-bold">{tr('swap.bridgeSoonTitle')}</div>
          <div className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
            {tr('swap.bridgeSoonBody')}
          </div>
        </div>
      )}

      {/* 24h Market Movers Strip (C19) */}
      {trendingMovers.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {trendingMovers.map((t) => {
            const ch = formatChangePct(t.change24h);
            return (
              <button
                key={t.id}
                onClick={() => {
                  setToId(t.id);
                  if (fromId === t.id) setFromId('usdt-ton');
                  setMode('instant');
                }}
                className="tap shrink-0 px-3 h-9 rounded-[12px] flex items-center gap-1.5 text-[12px] font-semibold tabular-nums"
                style={{ backgroundColor: 'var(--surf)' }}
              >
                <span>{t.symbol}</span>
                <span style={{ color: ch.color }}>{ch.text}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* You Send / You Get Pair Cards */}
      <div className="space-y-2.5 relative">
        {/* You Send */}
        <div className="cru-card p-4 space-y-2">
          <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
            <span className="font-medium">{tr('swap.youSend')}</span>
            <button
              type="button"
              onClick={() => setAmountIn(fromToken.balance > 0 ? String(fromToken.balance) : '10')}
              className="font-medium hover:underline"
            >
              {L('Balance')}: {fromToken.balance.toFixed(4)} {fromToken.symbol}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <TokenPicker compact tokens={pickable} value={fromId} onChange={setFromId} currency={currency} />
            <input
              type="number"
              value={amountIn}
              onChange={(e) => setAmountIn(e.target.value)}
              placeholder="0.00"
              className="flex-1 min-w-0 text-right bg-transparent text-[28px] font-bold tracking-[-0.02em] outline-none"
            />
          </div>
        </div>

        {/* Floating Swap Flip Button */}
        <div className="flex justify-center -my-4 relative z-10">
          <button
            onClick={() => {
              if (mode === 'dust') return;
              const tmp = fromId;
              setFromId(toId);
              setToId(tmp);
            }}
            aria-label={L('Swap pair direction')}
            className="tap w-10 h-10 rounded-full flex items-center justify-center shadow-md"
            style={{
              backgroundColor: 'var(--ac)',
              color: 'var(--acfg)',
              border: '3px solid var(--bg)',
            }}
          >
            <ArrowDownUp className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>

        {/* You Get */}
        <div className="cru-card p-4 space-y-2">
          <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
            <span className="font-medium">
              {mode === 'dust' ? L('Converted into $CRU') : tr('swap.youGet')}
            </span>
            {quote && (
              <span className="font-semibold" style={{ color: 'var(--ok)' }}>
                ≈ {formatCurrency(quote.usdOut, currency)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <TokenPicker compact showBalances={false} disabled={mode === 'dust'} tokens={pickable} value={mode === 'dust' ? 'cru-ton' : toId} onChange={setToId} currency={currency} />
            {/* C16: Shimmer skeleton while loading, explicit message when quote unavailable */}
            <div className="flex-1 min-w-0 text-right flex items-center justify-end">
              {loadingQuote ? (
                <div className="h-8 w-28 rounded-[10px] sk" aria-label={L('Loading quote')} />
              ) : quote ? (
                <span className="text-[28px] font-bold tracking-[-0.02em] tabular-nums truncate">
                  {quote.amountOut.toFixed(4)}
                </span>
              ) : (
                <span className="text-[12px] font-semibold leading-tight" style={{ color: 'var(--tx2)' }}>
                  {L('Quote unavailable · Indicative rate')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {canLive && confirmLive && quote && (
        <div className="cru-card p-4 text-[13px] space-y-1.5 anim-pop">
          <div className="font-bold">{L('Check before you sign')}</div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>{L('You pay')}</span>
            <span className="font-semibold tabular-nums">{amountNum} {fromToken.symbol}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>{L('You receive about')}</span>
            <span className="font-semibold tabular-nums">{quote.amountOut.toFixed(4)} {toToken.symbol}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>{L('Slippage limit')}</span>
            <span className="font-semibold">1%</span>
          </div>
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('Network gas for a swap is about 0.3 TON and is taken from your TON balance. Keep some TON.')}
          </div>
        </div>
      )}

      {/* How this swap is priced and executed, in plain words */}
      {quote && mode !== 'bridge' && (
        <div className="px-1 text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          {fromToken.chain === 'TON' && toToken.chain === 'TON'
            ? tr('swap.routeTon')
            : fromToken.chain === toToken.chain
            ? tr('swap.routeEvm')
            : tr('swap.routeCross')}{' '}
          {canLive ? tr('swap.liveNote') : tr('swap.previewNote')}
        </div>
      )}

      {/* C15: Explore Mode vs Demo / Simulation Warning */}
      {!hasVault ? (
        <div
          className="px-4 py-3 rounded-[16px] flex items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--surf)' }}
        >
          <span className="text-[13px] font-semibold">{tr('swap.createWalletPrompt')}</span>
          <button
            onClick={() => openModal('onboarding', true)}
            className="tap px-3.5 h-9 rounded-[12px] text-[12px] font-bold shrink-0"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
          >
            {tr('swap.createWalletBtn')}
          </button>
        </div>
      ) : (
        amountNum > fromToken.balance && (
          <div
            className="px-3.5 py-2.5 rounded-[14px] text-[12px] font-medium flex items-center gap-2"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))',
              color: 'var(--warn)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{L('Demo / Simulation Mode: Insufficient balance (0 real funds moved)')}</span>
          </div>
        )
      )}

      {/* Limit / TP / SL Controls */}
      {mode === 'limit' && (
        <div className="cru-card p-4 space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            {(['LIMIT', 'TAKE_PROFIT', 'STOP_LOSS'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setLimitKind(k)}
                className="tap py-2 rounded-[12px] text-[11px] font-semibold"
                style={
                  limitKind === k
                    ? { backgroundColor: 'var(--ac2)', color: '#ffffff' }
                    : { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                }
              >
                {k.replace('_', ' ')}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span style={{ color: 'var(--tx2)' }}>{L('Trigger Price (USD)')}</span>
            <input
              type="number"
              value={triggerPrice}
              onChange={(e) => setTriggerPrice(e.target.value)}
              className="w-32 cru-input px-3 h-10 text-right font-semibold"
            />
          </div>
        </div>
      )}

      {/* Quote Status Pill (matches s-Swap LIVE pill) */}
      {quote && (
        <div className="cru-card px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0"
                style={
                  quote.isLiveQuote
                    ? { backgroundColor: 'var(--t1)', color: 'var(--ok)' }
                    : {
                        backgroundColor: 'color-mix(in srgb, var(--warn) 16%, transparent)',
                        color: 'var(--warn)',
                      }
                }
              >
                {quote.isLiveQuote ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" /> {L('LIVE')}
                  </>
                ) : (
                  'SPOT'
                )}
              </span>
              <span className="font-semibold truncate">{quote.dex}</span>
            </div>
            {quote.isLiveQuote && (
              <span className="font-semibold shrink-0" style={{ color: 'var(--ok)' }}>
                {L('Price impact')} {quote.priceImpactPct}%
              </span>
            )}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
            {quote.isLiveQuote ? L('Live pool simulation from the STON.fi API.') : L('Indicative rate from market prices. A live quote is shown when the exchange answers.')}
          </div>
        </div>
      )}

      {/* Slippage Guard Row */}
      <label className="cru-card px-4 py-3 flex items-center justify-between cursor-pointer text-[13px]">
        <span className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ok)' }} />
          {L('Slippage Guard (0.5%)')}
        </span>
        <input
          type="checkbox"
          checked={mevShield}
          onChange={(e) => setMevShield(e.target.checked)}
          className="w-4 h-4 accent-[#6f9400]"
        />
      </label>

      {/* Primary Action Button */}
      {mode === 'limit' ? (
        <button
          onClick={() =>
            requestWalletAction(() => {
              addLimitOrder({
                fromSymbol: fromToken.symbol,
                toSymbol: toToken.symbol,
                amountIn: amountNum,
                triggerPriceUsd: Number(triggerPrice) || toToken.priceUsd,
                orderKind: limitKind,
                protocol: fromToken.chain === 'TON' ? 'STON.fi Conditional Preview' : '1inch Limit Order Preview',
              });
              claimQuest('first-swap');
            })
          }
          className="tap w-full h-[56px] cru-btn-primary text-[16px]"
        >
          {L('Create order')}: {limitKind.replace('_', ' ')}
        </button>
      ) : (
        <button
          disabled={!quote || mode === 'bridge' || swapping}
          onClick={executeSwap}
          className="tap w-full h-[56px] cru-btn-primary text-[16px] flex items-center justify-center gap-2 disabled:opacity-40"
        >
          {mode === 'dust' && <Sparkles className="w-4 h-4" />}
          {mode === 'dust'
            ? L('Sweep dust to $CRU')
            : canLive
            ? swapping
              ? L('Signing and sending...')
              : confirmLive
              ? L('Sign and swap')
              : L('Review swap')
            : `${tr('swap.title')} (${quote?.isLiveQuote ? L('Live quote') : L('Preview')})`}
        </button>
      )}

      {/* Active Preview Orders */}
      {limitOrders.filter((o) => o.status === 'active').length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-[13px] font-semibold px-1" style={{ color: 'var(--tx2)' }}>
            {L('Active Preview Orders')}
          </div>
          {limitOrders
            .filter((o) => o.status === 'active')
            .map((o) => (
              <div key={o.id} className="cru-card p-3.5 flex items-center justify-between text-[13px]">
                <div>
                  <div className="font-semibold">
                    {o.orderKind} · {o.amountIn} {o.fromSymbol} → {o.toSymbol}
                  </div>
                  <div className="text-[12px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                    Trigger ${o.triggerPriceUsd} · {o.protocol}
                  </div>
                </div>
                <button
                  onClick={() => cancelLimitOrder(o.id)}
                  aria-label={L('Cancel limit order')}
                  className="tap p-2 rounded-xl"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--bad) 12%, transparent)',
                    color: 'var(--bad)',
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
