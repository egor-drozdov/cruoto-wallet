import React, { useEffect, useState } from 'react';
import { RefreshCw, X, ChevronRight, Activity, Gauge, LineChart, Award, FlaskConical } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BRAND_CONFIG } from '../config/brand';
import { getLatestSnapshot } from '../services/blockchainRpc';
import { t as tr, L } from '../i18n';
import { CoinIcon } from './CoinIcon';
import { NETWORKS } from '../services/chains/networks';
import {
  checkAllNetworks,
  getCachedHealth,
  HEALTH_CHAINS,
  summarizeHealth,
  type NetLevel,
  type NetworkHealth,
} from '../services/rpc/health';
import { Portal } from './ui/Portal';

type Level = 'live' | 'stale' | 'offline';

const LEVEL_COLOR: Record<Level, string> = {
  live: 'var(--ok)',
  stale: 'var(--warn)',
  offline: 'var(--bad)',
};

const NET_COLOR: Record<NetLevel, string> = { up: 'var(--ok)', degraded: 'var(--warn)', down: 'var(--bad)' };

function formatBlock(n: number | null): string {
  return n === null ? '' : `#${n.toLocaleString('en-US').replace(/,/g, ' ')}`;
}

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function NetChip({ chain, h, index }: { chain: (typeof HEALTH_CHAINS)[number]; h: NetworkHealth | undefined; index: number }) {
  const net = NETWORKS[chain];
  const color = h ? NET_COLOR[h.level] : 'var(--tx2)';
  const animate = h?.level === 'up' && !reduceMotion();
  return (
    <div
      className="flex items-center gap-2 p-2 rounded-[14px] anim-pop min-w-0"
      style={{ backgroundColor: 'var(--elev)', animationDelay: `${index * 45}ms` }}
    >
      <CoinIcon symbol={net.iconSymbol} size={28} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-[12px] font-bold truncate">{net.label}</div>
        <div className="text-[10px] tabular-nums truncate" style={{ color: 'var(--tx2)' }}>
          {!h ? L('Checking...') : h.level === 'down' ? L('Not responding') : `${h.latencyMs} ms ${formatBlock(h.block)}`}
        </div>
      </div>
      <span className="relative w-2.5 h-2.5 shrink-0" aria-label={h ? h.level : 'checking'}>
        {animate && (
          <span
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: color, animation: 'cruPing 1.8s ease-out infinite' }}
          />
        )}
        <span
          className={`absolute inset-0 rounded-full ${h ? '' : 'sk'}`}
          style={{ backgroundColor: color }}
        />
      </span>
    </div>
  );
}

function relativeTime(ts: number | null): string {
  if (!ts) return tr('status.never');
  const sec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m`;
  return `${Math.round(min / 60)}h`;
}

/**
 * The pill under the total balance: connection state, network fees and fee tier at a glance.
 * Tapping it opens a short sheet that explains each part.
 */
export const WalletStatus: React.FC = () => {
  const {
    gasStatus,
    feeTier,
    pricesStale,
    networkUnavailable,
    isRefreshing,
    refreshLiveData,
    lastUpdatedAt,
    setActiveTab,
  } = useWallet();
  const [open, setOpen] = useState(false);
  const [health, setHealth] = useState<NetworkHealth[] | null>(getCachedHealth());
  const [checking, setChecking] = useState(false);

  const runChecks = (force: boolean) => {
    setChecking(true);
    checkAllNetworks(force)
      .then(setHealth)
      .catch(() => undefined)
      .finally(() => setChecking(false));
  };

  useEffect(() => {
    if (open) runChecks(false);
  }, [open]);

  const summary = health ? summarizeHealth(health) : null;

  const level: Level = networkUnavailable ? 'offline' : pricesStale ? 'stale' : 'live';
  const gasWord =
    gasStatus.level === 'low'
      ? tr('status.gas.low')
      : gasStatus.level === 'normal'
      ? tr('status.gas.normal')
      : tr('status.gas.high');
  const snapshot = getLatestSnapshot();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const section = (i: number) => ({ animationDelay: `${80 + i * 70}ms` });

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="tap inline-flex items-center gap-2 text-[12px] font-medium mt-2 pl-3 pr-2.5 py-1.5 rounded-full"
        style={{ color: 'var(--tx2)', backgroundColor: 'var(--surf)' }}
      >
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: LEVEL_COLOR[level], boxShadow: `0 0 0 3px color-mix(in srgb, ${LEVEL_COLOR[level]} 25%, transparent)` }}
        />
        <span>
          {tr(`status.${level}`)} · {tr('status.fees')} {gasWord} · {feeTier.label} {feeTier.swapFeePct.toFixed(2)}%
        </span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>

      {open && (
        <Portal><div
          className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center sm:p-4 anim-fade"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tr('status.title')}
            className="w-full max-w-[430px] cru-sheet sheetin p-5 space-y-4 max-h-[88vh] overflow-y-auto text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <style>{`@keyframes cruPing{0%{transform:scale(1);opacity:.55}100%{transform:scale(2.6);opacity:0}}`}</style>
            <div className="flex items-center justify-between">
              <div className="text-[20px] font-bold">{tr('status.title')}</div>
              <button onClick={() => setOpen(false)} aria-label={tr('common.close')} className="tap cru-icon-btn">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="cru-card p-3.5 space-y-2 anim-pop" style={section(0)}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14px] font-semibold">
                  <Activity className="w-4 h-4" style={{ color: summary ? NET_COLOR[summary.overall] : LEVEL_COLOR[level] }} />
                  {tr('status.connection')}
                </div>
                <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--tx2)' }}>
                  {summary ? `${summary.up + summary.degraded}/${summary.total} ${L('online')}` : L('Checking...')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {HEALTH_CHAINS.map((c, i) => (
                  <NetChip key={c} chain={c} index={i} h={health?.find((n) => n.chain === c)} />
                ))}
              </div>
            </div>

            <div className="cru-card p-3.5 space-y-1 anim-pop" style={section(1)}>
              <div className="flex items-center gap-2 text-[14px] font-semibold">
                <LineChart className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
                {tr('status.prices')}
              </div>
              <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                {tr('status.source', { src: snapshot?.source ?? '—' })} · {tr('status.updated', { ago: relativeTime(lastUpdatedAt) })}
              </div>
            </div>

            <div className="cru-card p-3.5 space-y-1 anim-pop" style={section(2)}>
              <div className="flex items-center gap-2 text-[14px] font-semibold">
                <Gauge className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
                {tr('status.fees')}: {gasWord}
              </div>
              <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                {tr('status.feesBody', { gwei: gasStatus.evmGwei, ton: gasStatus.tonFeeUsd.toFixed(3) })}
              </div>
            </div>

            <div className="cru-card p-3.5 space-y-2 anim-pop" style={section(3)}>
              <div className="flex items-center gap-2 text-[14px] font-semibold">
                <Award className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
                {tr('status.tier')}: {feeTier.label}
              </div>
              <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                {tr('status.tierBody', { pct: feeTier.swapFeePct.toFixed(2) })}
              </div>
              <button
                onClick={() => {
                  setOpen(false);
                  setActiveTab('bonuses');
                }}
                className="tap text-[12px] font-bold inline-flex items-center gap-1"
                style={{ color: 'var(--ac2)' }}
              >
                {tr('status.openBonuses')} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {!BRAND_CONFIG.IS_CRU_DEPLOYED && (
              <div
                className="p-3.5 rounded-[18px] flex gap-3 anim-pop"
                style={{ ...section(4), backgroundColor: 'var(--t1)' }}
              >
                <FlaskConical className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--ok)' }} />
                <div>
                  <div className="text-[14px] font-semibold">{tr('status.preview')}</div>
                  <div className="text-[12px] leading-[17px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                    {tr('status.previewBody')}
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                refreshLiveData();
                runChecks(true);
              }}
              className="tap w-full h-12 cru-btn-secondary text-[14px] font-semibold inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing || checking ? 'animate-spin' : ''}`} />
              {tr('status.refresh')}
            </button>
          </div>
        </div></Portal>
      )}
    </>
  );
};
