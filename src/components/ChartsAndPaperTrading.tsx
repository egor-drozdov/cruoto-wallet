import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  TrendingUp,
  ShieldCheck,
  ExternalLink,
  GraduationCap,
  Clock,
  Share2,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatCurrency, fetchPriceHistory, type HistoryPoint } from '../services/blockchainRpc';
import { downloadPnlShareCard } from '../services/soundAndExport';
import { formatChangePct } from '../utils/format';
import type { ChartStyle, ChartTimeframe } from '../types/wallet';
import { L } from '../i18n';
import { Portal } from './ui/Portal';
import { setSendDraft } from '../services/sendDraft';

const TIMEFRAMES: ChartTimeframe[] = ['24H', '1W', '1M', '3M', '6M', '1Y'];

export const TokenDetailAndPaperModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    selectedToken,
    currency,
    privacyMode,
    paperVirtualCashUsd,
    paperPositions,
    openPaperPosition,
    closePaperPosition,
    activeAccount,
    feeTier,
    openModal,
    setActiveTab,
  } = useWallet();

  const [tf, setTf] = useState<ChartTimeframe>('1M');
  const [style, setStyle] = useState<ChartStyle>('line');
  const [whatIfUsd, setWhatIfUsd] = useState('500');
  const [paperSide, setPaperSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [paperSize, setPaperSize] = useState('250');
  const [paperTp, setPaperTp] = useState('');
  const [paperSl, setPaperSl] = useState('');

  // Real candles from the exchange; null means "no history for this coin", never invented data.
  const [history, setHistory] = useState<HistoryPoint[] | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  useEffect(() => {
    if (!selectedToken) return;
    let cancelled = false;
    setHistoryLoading(true);
    fetchPriceHistory(selectedToken.coingeckoId, tf).then((h) => {
      if (cancelled) return;
      setHistory(h);
      setHistoryLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch only when the coin or timeframe changes
  }, [selectedToken?.coingeckoId, tf]);
  const candles: HistoryPoint[] = useMemo(() => {
    if (!history || !selectedToken) return [];
    // Pin the last candle to the live price so the chart ends where the header starts.
    const out = history.slice();
    const last = out[out.length - 1];
    out[out.length - 1] = {
      ...last,
      close: selectedToken.priceUsd || last.close,
      high: Math.max(last.high, selectedToken.priceUsd || last.close),
      low: Math.min(last.low, selectedToken.priceUsd || last.close),
    };
    return out;
  }, [history, selectedToken]);

  if (activeModal !== 'token-detail' || !selectedToken) return null;

  const hasHistory = candles.length > 1;
  const minLow = hasHistory ? Math.min(...candles.map((c) => c.low)) : selectedToken.priceUsd;
  const maxHigh = hasHistory ? Math.max(...candles.map((c) => c.high)) : selectedToken.priceUsd;
  const range = Math.max(maxHigh - minLow, selectedToken.priceUsd * 0.001);
  const firstOpen = candles[0]?.open ?? selectedToken.priceUsd;
  const periodChangePct = firstOpen > 0 ? ((selectedToken.priceUsd - firstOpen) / firstOpen) * 100 : 0;
  const periodDeltaUsd = selectedToken.priceUsd - firstOpen;
  const periodCh = formatChangePct(periodChangePct, 2);

  const whatIfNum = Math.max(0, Number(whatIfUsd) || 0);
  const whatIfValueNow = whatIfNum * (1 + periodChangePct / 100);
  const whatIfDelta = whatIfValueNow - whatIfNum;

  const openPositionsForToken = paperPositions.filter(
    (p) => p.symbol === selectedToken.symbol && p.status === 'open'
  );

  const w = 360;
  const h = 150;
  const toY = (val: number) => h - 12 - ((val - minLow) / range) * (h - 24);
  const stepX = (w - 20) / Math.max(1, candles.length - 1);

  return (
    <Portal><div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={closeModal}
    >
      <div
        className="w-full max-w-[430px] h-sheet sm:h-auto sm:max-h-sheet cru-sheet sheetin flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar (matches s-Token-Detail) */}
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2 shrink-0">
          <button onClick={closeModal} aria-label={L('Back')} className="tap cru-icon-btn">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-[17px] font-semibold">{selectedToken.name}</div>
          <button
            onClick={() =>
              downloadPnlShareCard({
                title: `${selectedToken.symbol} (${tf})`,
                subtitle: `${L('Live Price')}: $${selectedToken.priceUsd.toFixed(4)} · Cruoto Wallet`,
                pnlPct: `${periodChangePct >= 0 ? '+' : ''}${periodChangePct.toFixed(2)}%`,
                valueText: `${L('Holdings')}: ${privacyMode ? L('Hidden') : `${selectedToken.balance.toFixed(4)} ${selectedToken.symbol}`}`,
                referralUrl: `${window.location.origin}/?ref=${activeAccount?.tonAddress ?? 'CRUOTO'}`,
                isVipGold: feeTier.vip,
              })
            }
            aria-label={L('Share PnL Card')}
            title={L('Download PnL Share Card')}
            className="tap cru-icon-btn"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 pb-5 space-y-4">
          {/* Price Header */}
          <div className="text-center pt-1">
            <div className="text-[36px] leading-[42px] font-bold tracking-[-0.02em]">
              {formatCurrency(selectedToken.priceUsd, currency)}
            </div>
            <div className="text-[13px] font-semibold mt-1 flex items-center justify-center gap-2 tabular-nums">
              {hasHistory && (<>
              <span style={{ color: periodCh.tone === 'neutral' ? 'var(--tx2)' : 'var(--ac2)' }}>
                {periodCh.tone === 'neutral'
                  ? formatCurrency(0, currency)
                  : `${periodDeltaUsd >= 0 ? '+' : '−'}${formatCurrency(Math.abs(periodDeltaUsd), currency)}`}
              </span>
              <span style={{ color: periodCh.color }}>
                {periodCh.text} ({tf})
              </span>
              </>)}
            </div>
          </div>

          {/* Multi-Mode SVG Chart */}
          <div className="cru-card p-3 space-y-3">
            {historyLoading && !hasHistory ? (
              <div className="w-full h-36 rounded-[12px] sk" aria-label={L('Loading price history')} />
            ) : !hasHistory ? (
              <div className="w-full h-36 flex items-center justify-center text-center text-[13px] px-4" style={{ color: 'var(--tx2)' }}>
                {L('Price history is not available for this coin.')}
              </div>
            ) : (
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36">
              {style === 'line' && (
                <polyline
                  fill="none"
                  stroke="var(--chart)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={candles.map((c, i) => `${10 + i * stepX},${toY(c.close)}`).join(' ')}
                />
              )}
              {style === 'candles' &&
                candles.map((c, i) => {
                  const x = 10 + i * stepX;
                  const up = c.close >= c.open;
                  const color = up ? 'var(--ok)' : 'var(--bad)';
                  const top = toY(Math.max(c.open, c.close));
                  const bottom = toY(Math.min(c.open, c.close));
                  return (
                    <g key={i}>
                      <line x1={x} y1={toY(c.high)} x2={x} y2={toY(c.low)} stroke={color} strokeWidth="1.2" />
                      <rect
                        x={x - 3.5}
                        y={top}
                        width="7"
                        height={Math.max(2, bottom - top)}
                        fill={color}
                        rx="1.5"
                      />
                    </g>
                  );
                })}
              {style === 'ohlc' &&
                candles.map((c, i) => {
                  const x = 10 + i * stepX;
                  const up = c.close >= c.open;
                  const color = up ? 'var(--ok)' : 'var(--bad)';
                  return (
                    <g key={i}>
                      <line x1={x} y1={toY(c.high)} x2={x} y2={toY(c.low)} stroke={color} strokeWidth="1.5" />
                      <line x1={x - 4} y1={toY(c.open)} x2={x} y2={toY(c.open)} stroke={color} strokeWidth="1.5" />
                      <line x1={x} y1={toY(c.close)} x2={x + 4} y2={toY(c.close)} stroke={color} strokeWidth="1.5" />
                    </g>
                  );
                })}
            </svg>
            )}

            {/* Timeframes */}
            <div className="flex items-center justify-between gap-1">
              {TIMEFRAMES.map((t) => (
                <button
                  key={t}
                  onClick={() => setTf(t)}
                  className="tap flex-1 py-1.5 rounded-[10px] text-[12px] font-semibold"
                  style={
                    tf === t
                      ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                      : { color: 'var(--tx2)' }
                  }
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Chart Style Toggle */}
            <div className="flex gap-1.5">
              {(['line', 'candles', 'ohlc'] as ChartStyle[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  className="tap flex-1 py-1.5 rounded-[10px] text-[11px] font-semibold"
                  style={
                    style === s
                      ? { backgroundColor: 'var(--ac2)', color: '#ffffff' }
                      : { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                  }
                >
                  {s === 'ohlc' ? 'OHLC' : s === 'line' ? L('Line') : L('Candles')}
                </button>
              ))}
            </div>
          </div>

          {/* Dedicated $CRU On-Chain Security & Fair-Launch Proof Card */}
          {selectedToken.symbol === 'CRU' && (
            <div
              className="p-4 rounded-[18px] space-y-2.5"
              style={{ backgroundColor: 'var(--t1)', color: 'var(--acfg)' }}
            >
              <div className="flex items-center gap-2 font-bold text-[14px]">
                <ShieldCheck className="w-4 h-4" />
                {L('$CRU On-Chain Security & Fair-Launch Proof')}
              </div>
              <div className="text-[12px] space-y-1 opacity-90">
                <div>• {L('Mint Authority: Permanently Revoked (0:000...000)')}</div>
                <div>• {L('Liquidity Pool (STON.fi): 80% LP Tokens Permanently Burned')}</div>
                <div>• {L('Owner / Admin Freeze Backdoors: None (Immutable TEP-74)')}</div>
                <div>• {L('Utility Only: Interface Fee Discounts (0.50% → 0.25% → 0.00%)')}</div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { label: 'DexScreener', url: 'https://dexscreener.com/ton' },
                  { label: 'GeckoTerminal', url: 'https://www.geckoterminal.com/ton/pools' },
                  { label: 'Tonviewer', url: 'https://tonviewer.com' },
                ].map((l) => (
                  <a
                    key={l.label}
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1"
                    style={{ backgroundColor: 'rgba(0,0,0,0.12)' }}
                  >
                    {l.label} <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* What-If calculator: only from real price history */}
          {hasHistory && (
          <div className="cru-card p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[13px] font-semibold">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" style={{ color: 'var(--ac2)' }} /> {L('If you had bought earlier')} ({tf})
              </span>
              <span style={{ color: whatIfDelta >= 0 ? 'var(--ok)' : 'var(--bad)' }}>
                {whatIfDelta >= 0 ? '+' : '−'}
                {formatCurrency(Math.abs(whatIfDelta), currency)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[13px]">
              <span style={{ color: 'var(--tx2)' }}>{L('Amount then, $')}</span>
              <input
                type="number"
                value={whatIfUsd}
                onChange={(e) => setWhatIfUsd(e.target.value)}
                className="w-24 cru-input px-2.5 h-9 font-mono text-[13px]"
              />
              <span style={{ color: 'var(--tx2)' }}>→</span>
              <strong style={{ color: 'var(--tx)' }}>{formatCurrency(whatIfValueNow, currency)}</strong>
            </div>
            <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>{L('Based on real past prices. Past results do not predict the future.')}</div>
          </div>
          )}

          {/* Paper Trading Simulator */}
          <div className="cru-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[14px] font-semibold">
                <GraduationCap className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
                {L('Paper Trading Sandbox')}
              </div>
              <span className="text-[12px] font-bold" style={{ color: 'var(--ok)' }}>
                {L('${n} virtual', { n: paperVirtualCashUsd.toFixed(0) })}
              </span>
            </div>
            <p
              className="text-[11px] px-3 py-2 rounded-[12px]"
              style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
            >
              {L('Local practice sandbox with virtual play credits only (zero real funds).')}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPaperSide('LONG')}
                className="tap py-2 rounded-[12px] text-[13px] font-semibold"
                style={
                  paperSide === 'LONG'
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                }
              >
                {L('Virtual LONG')}
              </button>
              <button
                onClick={() => setPaperSide('SHORT')}
                className="tap py-2 rounded-[12px] text-[13px] font-semibold"
                style={
                  paperSide === 'SHORT'
                    ? { backgroundColor: 'var(--bad)', color: '#ffffff' }
                    : { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                }
              >
                {L('Virtual SHORT')}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value)}
                placeholder={L('Size $')}
                className="cru-input px-2.5 h-10 text-[12px]"
              />
              <input
                type="number"
                value={paperTp}
                onChange={(e) => setPaperTp(e.target.value)}
                placeholder={L('TP Price')}
                className="cru-input px-2.5 h-10 text-[12px]"
              />
              <input
                type="number"
                value={paperSl}
                onChange={(e) => setPaperSl(e.target.value)}
                placeholder={L('SL Price')}
                className="cru-input px-2.5 h-10 text-[12px]"
              />
            </div>

            <button
              onClick={() => {
                const sz = Number(paperSize) || 0;
                if (sz <= 0) return;
                openPaperPosition({
                  symbol: selectedToken.symbol,
                  side: paperSide,
                  orderType: 'MARKET',
                  entryPrice: selectedToken.priceUsd,
                  sizeUsd: sz,
                  takeProfit: paperTp ? Number(paperTp) : undefined,
                  stopLoss: paperSl ? Number(paperSl) : undefined,
                });
              }}
              className="tap w-full h-11 rounded-[14px] text-[13px] font-semibold flex items-center justify-center gap-1.5"
              style={{ backgroundColor: 'var(--ac2)', color: '#ffffff' }}
            >
              <TrendingUp className="w-4 h-4" /> {L('Open virtual {side} at ${price}', { side: paperSide, price: selectedToken.priceUsd.toFixed(4) })}
            </button>

            {openPositionsForToken.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {openPositionsForToken.map((pos) => {
                  const pnl =
                    pos.sizeUsd *
                    ((selectedToken.priceUsd - pos.entryPrice) / pos.entryPrice) *
                    (pos.side === 'LONG' ? 1 : -1);
                  return (
                    <div
                      key={pos.id}
                      className="flex items-center justify-between px-3 py-2 rounded-[12px] text-[12px]"
                      style={{ backgroundColor: 'var(--elev)' }}
                    >
                      <div>
                        <span
                          className="font-bold"
                          style={{ color: pos.side === 'LONG' ? 'var(--ok)' : 'var(--bad)' }}
                        >
                          {pos.side}
                        </span>{' '}
                        ${pos.sizeUsd} @ ${pos.entryPrice.toFixed(4)}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className="font-semibold"
                          style={{ color: pnl >= 0 ? 'var(--ok)' : 'var(--bad)' }}
                        >
                          {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}
                        </span>
                        <button
                          onClick={() => closePaperPosition(pos.id, selectedToken.priceUsd)}
                          className="tap px-2 py-1 rounded-lg text-[11px] font-semibold"
                          style={{ backgroundColor: 'var(--surf)', color: 'var(--tx)' }}
                        >
                          {L('Close')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Dual CTA Bar (Swap / Send from s-Token-Detail) */}
        <div
          className="px-4 pt-3 pb-5 shrink-0 grid grid-cols-2 gap-2.5 border-t"
          style={{ borderColor: 'var(--bd)' }}
        >
          <button
            onClick={() => {
              closeModal();
              setActiveTab('swap');
            }}
            className="tap h-12 cru-btn-secondary text-[15px]"
          >
            {L('Swap')}
          </button>
          <button
            onClick={() => {
              setSendDraft({ tokenId: selectedToken.id });
              openModal('send', true);
            }}
            className="tap h-12 cru-btn-primary text-[15px]"
          >
            {L('Send')}
          </button>
        </div>
      </div>
    </div></Portal>
  );
};
