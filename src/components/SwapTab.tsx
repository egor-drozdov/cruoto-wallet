import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  ChevronDown,
  Info,
  X,
  ArrowRight,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { fetchRealSwapQuote, formatCurrency, type SwapQuoteResult } from '../services/blockchainRpc';
import { formatChangePct } from '../utils/format';
import { t as tr, L } from '../i18n';
import { TokenPicker } from './TokenPicker';
import { CoinIcon } from './CoinIcon';
import { Portal } from './ui/Portal';

type SwapMode = 'instant' | 'bridge' | 'limit' | 'dust';

const limitLabel = (k: 'LIMIT' | 'TAKE_PROFIT' | 'STOP_LOSS') =>
  k === 'LIMIT' ? L('Limit') : k === 'TAKE_PROFIT' ? L('Take profit') : L('Stop loss');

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
  const [flips, setFlips] = useState(0);
  const [showInfo, setShowInfo] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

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

  const flipPair = () => {
    if (mode === 'dust') return;
    setFlips((n) => n + 1);
    setFromId(toId);
    setToId(fromId);
  };

  const rate = quote && amountNum > 0 ? quote.amountOut / amountNum : 0;
  const rateText = (n: number) => (n >= 1 ? n.toFixed(4) : n.toPrecision(4));
  const sameTon = fromToken.chain === 'TON' && toToken.chain === 'TON';

  const handleSwapModeChange = (m: SwapMode) => {
    setMode(m);
    if (m === 'bridge') {
      setFromId('usdt-ton');
      setToId('usdc-base');
    } else if (m === 'dust') {
      setFromId('not-ton');
      setToId('cru-ton');
    } else if (mode === 'bridge' || mode === 'dust') {
      // Leaving the bridge preview or dust mode: back to a pair that a normal swap can quote.
      setFromId('ton-native');
      setToId('usdt-ton');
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
        dexRoute: quote.isLiveQuote ? `${quote.dex} (${L('live quote')})` : quote.dex,
        interfaceFeeUsd: amountNum * fromToken.priceUsd * (feeTier.swapFeePct / 100),
      });
      claimQuest('first-swap');
      showToast(L('Simulated swap preview ({id}): no on-chain funds moved.', { id: simId }));
    });
  };

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-center justify-between gap-3 text-[13px] py-1.5">
      <span style={{ color: 'var(--tx2)' }}>{label}</span>
      <span className="font-semibold tabular-nums text-right">{value}</span>
    </div>
  );

  return (
    <div className="space-y-3 -mt-1">
      <style>{`
        @keyframes swFlow{to{stroke-dashoffset:-24}}
        @keyframes swFloat{0%,100%{transform:translate(0,0)}50%{transform:translate(8px,-6px)}}
        @keyframes swIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .sw-flow{stroke-dasharray:4 8;animation:swFlow 1.2s linear infinite}
        .sw-orb{animation:swFloat 7s ease-in-out infinite}
        .sw-in{animation:swIn .35s ease-out both}
        @media (prefers-reduced-motion: reduce){.sw-flow,.sw-orb,.sw-in{animation:none}}
      `}</style>

      {/* Hero: gradient stage with the swap card */}
      <div
        className="relative overflow-hidden rounded-[28px] p-3.5 space-y-2.5"
        style={{
          background:
            'linear-gradient(145deg, color-mix(in srgb, var(--ac2) 22%, var(--bg)) 0%, color-mix(in srgb, var(--ac) 16%, var(--bg)) 100%)',
        }}
      >
        <span
          aria-hidden
          className="sw-orb absolute -top-10 -right-8 w-36 h-36 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--ac) 55%, transparent), transparent 70%)' }}
        />
        <span
          aria-hidden
          className="sw-orb absolute -bottom-12 -left-10 w-40 h-40 rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle, color-mix(in srgb, var(--ac2) 45%, transparent), transparent 70%)',
            animationDelay: '-3s',
          }}
        />

        <div className="relative flex items-center justify-between">
          <h1 className="text-[24px] font-bold tracking-[-0.02em]">{tr('swap.title')}</h1>
          <div className="flex items-center gap-1.5">
            <span
              className="text-[12px] font-semibold px-2.5 h-8 inline-flex items-center rounded-full"
              style={{ backgroundColor: 'color-mix(in srgb, var(--bg) 70%, transparent)', color: 'var(--tx2)' }}
            >
              {L('Fee')} {feeTier.swapFeePct.toFixed(2)}%
            </span>
            <button
              onClick={() => setShowInfo(true)}
              aria-label={L('About swaps')}
              className="tap w-8 h-8 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'color-mix(in srgb, var(--bg) 70%, transparent)', color: 'var(--tx2)' }}
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative flex gap-1 overflow-x-auto no-scrollbar">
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
                className="tap flex-1 shrink-0 px-3 h-8 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors"
                style={
                  active
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { backgroundColor: 'color-mix(in srgb, var(--bg) 55%, transparent)', color: 'var(--tx2)' }
                }
              >
                {lbl}
                {k === 'bridge' && <span className="ml-1 text-[9px] font-bold opacity-70">{tr('swap.soon')}</span>}
              </button>
            );
          })}
        </div>

        {mode === 'bridge' && (
          <div className="relative px-3.5 py-2.5 rounded-[16px] sw-in text-[13px] font-semibold flex items-center gap-2"
            style={{ backgroundColor: 'color-mix(in srgb, var(--bg) 78%, transparent)' }}>
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--ac2)' }} />
            <span className="flex-1">{tr('swap.bridgeSoonTitle')}</span>
          </div>
        )}

        {/* You pay */}
        <div className="relative cru-card p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
            <span className="font-medium">{tr('swap.youSend')}</span>
            <span className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAmountIn(fromToken.balance > 0 ? String(fromToken.balance) : '10')}
                className="font-medium tabular-nums"
              >
                {fromToken.balance.toFixed(4)} {fromToken.symbol}
              </button>
              <button
                type="button"
                onClick={() => setAmountIn(fromToken.balance > 0 ? String(fromToken.balance) : '10')}
                className="tap px-2 h-5 rounded-full text-[10px] font-bold"
                style={{ backgroundColor: 'var(--t1)', color: 'var(--tx)' }}
              >
                {L('Max')}
              </button>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <TokenPicker compact tokens={pickable} value={fromId} onChange={setFromId} currency={currency} />
            <div className="flex-1 min-w-0 text-right">
              <input
                type="number"
                inputMode="decimal"
                value={amountIn}
                onChange={(e) => setAmountIn(e.target.value)}
                placeholder="0.00"
                className="w-full text-right bg-transparent text-[30px] leading-[34px] font-bold tracking-[-0.02em] outline-none"
              />
              <div className="text-[12px] tabular-nums" style={{ color: 'var(--tx2)' }}>
                {formatCurrency(amountNum * fromToken.priceUsd, currency)}
              </div>
            </div>
          </div>
        </div>

        {/* Flip */}
        <div className="relative flex justify-center -my-[22px] z-10">
          <button
            onClick={flipPair}
            aria-label={L('Swap pair direction')}
            className="tap w-11 h-11 rounded-full flex items-center justify-center shadow-md"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)', border: '4px solid var(--bg)' }}
          >
            <ArrowDownUp
              className="w-4 h-4 stroke-[2.4]"
              style={{ transform: `rotate(${flips * 180}deg)`, transition: 'transform 0.45s cubic-bezier(0.34,1.4,0.64,1)' }}
            />
          </button>
        </div>

        {/* You get */}
        <div className="relative cru-card p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
            <span className="font-medium">{mode === 'dust' ? L('Converted into $CRU') : tr('swap.youGet')}</span>
            {quote && (
              <span key={quote.usdOut.toFixed(2)} className="sw-in font-semibold tabular-nums" style={{ color: 'var(--ok)' }}>
                ≈ {formatCurrency(quote.usdOut, currency)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <TokenPicker compact showBalances={false} disabled={mode === 'dust'} tokens={pickable} value={mode === 'dust' ? 'cru-ton' : toId} onChange={setToId} currency={currency} />
            <div className="flex-1 min-w-0 text-right flex items-center justify-end min-h-[34px]">
              {loadingQuote ? (
                <div className="h-8 w-28 rounded-[10px] sk" aria-label={L('Loading quote')} />
              ) : quote ? (
                <span key={quote.amountOut.toFixed(4)} className="sw-in text-[30px] leading-[34px] font-bold tracking-[-0.02em] tabular-nums truncate">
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

        {/* Route visual */}
        {quote && mode !== 'bridge' && (
          <div
            className="relative sw-in rounded-[18px] px-3 py-2.5 flex items-center gap-2"
            style={{ backgroundColor: 'color-mix(in srgb, var(--bg) 78%, transparent)' }}
            aria-label={L('Route')}
          >
            <CoinIcon symbol={fromToken.symbol} verified={fromToken.verified} size={26} />
            <svg className="flex-1 h-3 min-w-[16px]" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden>
              <line x1="0" y1="6" x2="100" y2="6" stroke="var(--ac2)" strokeWidth="2" strokeLinecap="round" className="sw-flow" />
            </svg>
            <span
              className="px-2.5 h-7 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 max-w-[120px]"
              style={
                quote.isLiveQuote
                  ? { backgroundColor: 'var(--t1)', color: 'var(--tx)' }
                  : { backgroundColor: 'color-mix(in srgb, var(--warn) 16%, transparent)', color: 'var(--warn)' }
              }
            >
              {quote.isLiveQuote && <CheckCircle2 className="w-3 h-3 shrink-0" style={{ color: 'var(--ok)' }} />}
              <span className="truncate">{quote.dex}</span>
            </span>
            <svg className="flex-1 h-3 min-w-[16px]" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden>
              <line x1="0" y1="6" x2="100" y2="6" stroke="var(--ac2)" strokeWidth="2" strokeLinecap="round" className="sw-flow" />
            </svg>
            <ArrowRight className="w-3.5 h-3.5 -ml-1.5 shrink-0" style={{ color: 'var(--ac2)' }} />
            <CoinIcon symbol={toToken.symbol} verified={toToken.verified} size={26} />
          </div>
        )}
      </div>

      {/* Rate row + details accordion */}
      {quote && mode !== 'bridge' && (
        <div className="cru-card px-3.5 py-2.5 sw-in">
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            aria-expanded={showDetails}
            className="tap w-full flex items-center justify-between gap-2 text-[13px]"
          >
            <span key={rateText(rate)} className="sw-in font-semibold tabular-nums truncate">
              1 {fromToken.symbol} ≈ {rateText(rate)} {toToken.symbol}
            </span>
            <span className="inline-flex items-center gap-1.5 shrink-0" style={{ color: 'var(--tx2)' }}>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md"
                style={quote.isLiveQuote ? { backgroundColor: 'var(--t1)', color: 'var(--ok)' } : { backgroundColor: 'color-mix(in srgb, var(--warn) 16%, transparent)', color: 'var(--warn)' }}>
                {quote.isLiveQuote ? L('LIVE') : 'SPOT'}
              </span>
              <ChevronDown className="w-4 h-4" style={{ transform: showDetails ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }} />
            </span>
          </button>
          {showDetails && (
            <div className="sw-in mt-1.5 pt-1.5 divide-y" style={{ borderTop: '1px solid var(--elev)' }}>
              {row(L('Interface fee'), `${feeTier.swapFeePct.toFixed(2)}% · ${feeTier.label}`)}
              {row(L('Network fee'), fromToken.chain === 'TON' ? '~0.3 TON' : L('Depends on the network'))}
              {quote.isLiveQuote && row(L('Price impact'), `${quote.priceImpactPct}%`)}
              {row(
                L('Slippage limit'),
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ok)' }} />
                  <span>{canLive ? '1%' : '0.5%'}</span>
                  <input
                    type="checkbox"
                    aria-label={L('Slippage Guard (0.5%)')}
                    checked={mevShield}
                    onChange={(e) => setMevShield(e.target.checked)}
                    className="w-4 h-4 accent-[#6f9400]"
                  />
                </label>
              )}
            </div>
          )}
        </div>
      )}

      {/* Trending movers */}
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
                className="tap shrink-0 pl-1.5 pr-3 h-10 rounded-full flex items-center gap-1.5 text-[12px] font-semibold tabular-nums"
                style={{ backgroundColor: 'var(--surf)' }}
              >
                <CoinIcon symbol={t.symbol} verified={t.verified} size={26} />
                <span>{t.symbol}</span>
                <span style={{ color: ch.color }}>{ch.text}</span>
              </button>
            );
          })}
        </div>
      )}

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

      {hasVault && (
        amountNum > fromToken.balance && (
          <div
            className="px-3.5 py-2.5 rounded-[14px] text-[12px] font-medium flex items-center gap-2"
            style={{ backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))', color: 'var(--warn)' }}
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
                {limitLabel(k)}
              </button>
            ))}
          </div>
          <p className="text-[12px] leading-[17px] font-medium" style={{ color: 'var(--warn)' }}>
            {L('Preview only: Cruoto does not watch the price and will not buy or sell anything by itself. The order is saved on this device as a reminder.')}
          </p>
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
                protocol: fromToken.chain === 'TON' ? 'STON.fi Conditional Preview' : L('Limit Order Preview'),
              });
              claimQuest('first-swap');
            })
          }
          className="tap w-full h-[56px] cru-btn-primary text-[16px]"
        >
          {L('Create order')}: {limitLabel(limitKind)}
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
                    {limitLabel(o.orderKind)} · {o.amountIn} {o.fromSymbol} → {o.toSymbol}
                  </div>
                  <div className="text-[12px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                    {L('Trigger')} ${o.triggerPriceUsd} · {L('reminder, not executed')}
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
      {showInfo && (
        <Portal><div
          className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center sm:p-4 anim-fade"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setShowInfo(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={L('About swaps')}
            className="w-full max-w-[430px] cru-sheet sheetin p-5 space-y-3 max-h-[85vh] overflow-y-auto text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-[20px] font-bold">{L('About swaps')}</div>
              <button onClick={() => setShowInfo(false)} aria-label={tr('common.close')} className="tap cru-icon-btn">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
              {sameTon ? tr('swap.routeTon') : fromToken.chain === toToken.chain ? tr('swap.routeEvm') : tr('swap.routeCross')}
            </p>
            <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
              {canLive ? tr('swap.liveNote') : tr('swap.previewNote')}
            </p>
            <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
              {quote?.isLiveQuote
                ? L('Live pool simulation from the STON.fi API.')
                : L('Indicative rate from market prices. A live quote is shown when the exchange answers.')}
            </p>
            <div className="text-[14px] font-bold pt-1">{tr('swap.bridgeSoonTitle')}</div>
            <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>{tr('swap.bridgeSoonBody')}</p>
          </div>
        </div></Portal>
      )}
    </div>
  );
};
