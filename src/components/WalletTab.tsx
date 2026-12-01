import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Grid2x2,
  Star,
  Gift,
  Users,
  Layers,
  Sparkles,
  Smartphone,
  Plus,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Lock,
  Binoculars,
  PackageOpen,
  Clock,
  LineChart,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BRAND_CONFIG } from '../config/brand';
import { formatCurrency } from '../services/blockchainRpc';
import { formatChangePct } from '../utils/format';
import { t as tr, L } from '../i18n';
import { CoinIcon } from './CoinIcon';
import { MarketList } from './MarketList';
import { WalletStatus } from './WalletStatus';
import { PINNED_TOKEN_IDS } from '../services/chains/catalog';
import { fetchChainHistory } from '../services/chains/history';
import { networkLabel } from '../services/chains/networks';
import type { TxRecord } from '../types/wallet';

function getTokenTileStyle(symbol: string, verified: boolean): { bg: string; fg: string; glyph: string } {
  if (!verified) return { bg: 'color-mix(in srgb, var(--bad) 16%, transparent)', fg: 'var(--bad)', glyph: '?' };
  const s = symbol.toUpperCase();
  if (s === 'TON') return { bg: 'var(--t2)', fg: '#0098ea', glyph: 'T' };
  if (s === 'USDT' || s === 'USDC') return { bg: 'var(--t2)', fg: '#1aa37a', glyph: '$' };
  if (s === 'ETH') return { bg: 'var(--t3)', fg: 'var(--ac2)', glyph: 'E' };
  if (s === 'CRU') return { bg: 'var(--ac)', fg: 'var(--acfg)', glyph: 'C' };
  return { bg: 'var(--t1)', fg: 'var(--ok)', glyph: s.slice(0, 1) };
}

export const WalletTab: React.FC = () => {
  const {
    hasVault,
    isUnlocked,
    activeAccount,
    activeWatchOnly,
    watchOnlyAccounts,
    addWatchOnly,
    selectWatchOnly,
    tokens,
    nfts,
    txs,
    gasStatus,
    totalPortfolioUsd,
    currency,
    privacyMode,
    feeTier,
    questCruBalance,
    isRefreshing,
    pricesStale,
    networkUnavailable,
    weakPinWarning,
    dismissWeakPinWarning,
    refreshLiveData,
    openModal,
    setActiveTab,
    setSelectedToken,
    setSelectedTx,
    claimQuest,
    addCustomToken,
    showToast,
  } = useWallet();

  const [view, setView] = useState<'tokens' | 'nfts' | 'whales'>('tokens');
  const [chainTxs, setChainTxs] = useState<TxRecord[]>([]);
  const [showAllActivity, setShowAllActivity] = useState(false);
  useEffect(() => {
    if (!activeAccount || !isUnlocked) {
      setChainTxs([]);
      return;
    }
    let stopped = false;
    const load = async () => {
      const rows = await fetchChainHistory(activeAccount);
      if (!stopped) setChainTxs(rows.map((r) => ({ ...r, id: `chain-${r.chain}-${r.hash}-${r.symbol}` })));
    };
    load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [activeAccount, isUnlocked]);
  const activity = useMemo(() => {
    const local = new Set(txs.map((t) => t.hash));
    return [...txs, ...chainTxs.filter((c) => !local.has(c.hash))].sort((x, y) => y.timestamp - x.timestamp);
  }, [txs, chainTxs]);

  const [showMoreTools, setShowMoreTools] = useState(false);
  const [showCustomImport, setShowCustomImport] = useState(false);
  const [whaleLabel, setWhaleLabel] = useState('');
  const [whaleAddr, setWhaleAddr] = useState('');
  const [customContract, setCustomContract] = useState('');

  const handleInstallShortcut = () => {
    const tg = (window as unknown as { Telegram?: { WebApp?: { addToHomeScreen?: () => void } } }).Telegram?.WebApp;
    if (tg?.addToHomeScreen) tg.addToHomeScreen();
    claimQuest('home-screen');
  };

  // === EXPLORE MODE (s-Explore) when no local vault exists yet ===
  if (!hasVault) {
    return (
      <div className="space-y-5 pt-2">
        <div>
          <div className="text-[14px] font-medium" style={{ color: 'var(--tx2)' }}>
            {tr('wallet.market')}
          </div>
          <h1 className="text-[32px] leading-[38px] font-bold tracking-[-0.02em] mt-1">
            {tr('wallet.exploreHeadline1')}
            <br />
            {tr('wallet.exploreHeadline2')}
          </h1>
          <p className="mt-2 text-[14px] leading-[20px]" style={{ color: 'var(--tx2)' }}>
            {tr('wallet.exploreSub')}
          </p>
        </div>

        {/* What you can do before creating a wallet */}
        <div className="grid grid-cols-1 gap-2">
          {(
            [
              [LineChart, 'wallet.explore.f1.title', 'wallet.explore.f1.body', 'var(--t1)', 'var(--ok)'],
              [GraduationCap, 'wallet.explore.f2.title', 'wallet.explore.f2.body', 'var(--t3)', 'var(--ac2)'],
              [ShieldCheck, 'wallet.explore.f3.title', 'wallet.explore.f3.body', 'var(--t2)', '#1aa37a'],
            ] as const
          ).map(([Icon, title, body, tint, fg], i) => (
            <div
              key={title}
              className="cru-card p-3.5 flex items-start gap-3 anim-pop"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div
                className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                style={{ backgroundColor: tint, color: fg }}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[14px] font-semibold">{tr(title)}</div>
                <div className="text-[12px] leading-[17px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                  {tr(body)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Live market list: BTC, ETH, USDT, $CRU first (tap a coin for chart & paper trading) */}
        <MarketList />

        {/* Lime Onboarding Hero Banner (matches s-Explore + B7) */}
        <div
          className="p-5 rounded-[18px] space-y-4"
          style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
        >
          <div className="space-y-2">
            <div className="text-[20px] leading-[26px] font-bold">
              {tr('wallet.ctaTitle')}
            </div>
            <div
              className="inline-flex text-[12px] font-bold px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'rgba(0,0,0,0.12)' }}
            >
              {BRAND_CONFIG.IS_CRU_DEPLOYED
                ? tr('wallet.ctaRewardLive')
                : tr('wallet.ctaRewardPreLaunch')}
            </div>
          </div>
          <button
            onClick={() => openModal('onboarding', true)}
            className="tap w-full h-[52px] rounded-[16px] text-[16px] font-semibold flex items-center justify-center"
            style={{ backgroundColor: 'var(--cta-dark-bg)', color: 'var(--cta-dark-fg)' }}
          >
            {tr('wallet.getStarted')}
          </button>
        </div>
      </div>
    );
  }

  // Weighted 24h portfolio change
  const delta24hUsd = tokens.reduce(
    (sum, t) => sum + t.balance * t.priceUsd * (t.change24h / 100),
    0
  );
  const delta24hPct = totalPortfolioUsd > 0 ? (delta24hUsd / totalPortfolioUsd) * 100 : 0;
  const gasLabel =
    gasStatus.level === 'low' ? 'Gas Low' : gasStatus.level === 'normal' ? 'Gas Normal' : 'Gas High';

  return (
    <div className="space-y-5">
      {/* Locked Vault Prompt Banner */}
      {hasVault && !isUnlocked && (
        <button
          onClick={() => openModal('onboarding', true)}
          className="tap w-full p-4 rounded-[18px] flex items-center justify-between gap-3 text-left"
          style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(0,0,0,0.12)' }}
            >
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14px] font-bold">{tr('ui.vaultLocked')}</div>
              <div className="text-[12px] opacity-80">{tr('ui.tapUnlock')}</div>
            </div>
          </div>
          <span
            className="px-3 py-1.5 rounded-xl text-[12px] font-bold shrink-0"
            style={{ backgroundColor: 'var(--cta-dark-bg)', color: 'var(--cta-dark-fg)' }}
          >
            {tr('ui.unlock')}
          </span>
        </button>
      )}

      {/* Soft Weak-PIN Strengthening Prompt (A1) */}
      {isUnlocked && weakPinWarning && (
        <div
          className="p-3.5 rounded-[18px] flex items-start justify-between gap-3"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))',
            border: '1px solid color-mix(in srgb, var(--warn) 38%, transparent)',
          }}
        >
          <div className="space-y-1">
            <div className="text-[13px] font-bold">{tr('ui.strengthenPin')}</div>
            <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
              {tr('ui.strengthenBody')}
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => openModal('settings')}
                className="tap px-3 py-1 rounded-lg text-[12px] font-bold"
                style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
              >
                {tr('ui.updateInSettings')}
              </button>
              <button
                onClick={dismissWeakPinWarning}
                className="tap px-2.5 py-1 rounded-lg text-[12px] font-semibold"
                style={{ color: 'var(--tx2)' }}
              >
                {tr('ui.later')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Portfolio Hero (matches s-Wallet) */}
      <div className="text-center pt-2">
        <div className="text-[14px] font-medium flex items-center justify-center gap-1.5" style={{ color: 'var(--tx2)' }}>
          <span>{activeWatchOnly ? `${tr('ui.watchOnly')} · ${activeWatchOnly.label}` : tr('wallet.totalBalance')}</span>
          {(pricesStale || networkUnavailable) && (
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--warn) 15%, transparent)',
                color: 'var(--warn)',
              }}
            >
              {networkUnavailable ? tr('wallet.networkUnavailable') : tr('wallet.pricesStale')}
            </span>
          )}
        </div>
        <div className="text-[42px] leading-[1.1] font-bold tracking-[-0.02em] mt-1">
          {formatCurrency(totalPortfolioUsd, currency, privacyMode)}
        </div>
        <div className="text-[13px] font-semibold mt-1.5 flex items-center justify-center gap-1.5 tabular-nums">
          {(() => {
            const ch = formatChangePct(delta24hPct);
            return (
              <>
                <span style={{ color: ch.tone === 'neutral' ? 'var(--tx2)' : 'var(--ac2)' }}>
                  {ch.tone === 'neutral'
                    ? formatCurrency(0, currency, privacyMode)
                    : `${delta24hUsd >= 0 ? '+' : ''}${formatCurrency(delta24hUsd, currency, privacyMode)}`}
                </span>
                <span style={{ color: ch.color }}>{ch.text}</span>
              </>
            );
          })()}
        </div>
        <WalletStatus />
      </div>

      {/* Stale Prices Warning Banner (matches s-Wallet-Loading) */}
      {pricesStale && (
        <div
          className="flex items-start gap-3 p-3.5 rounded-[18px]"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))',
            border: '1px solid color-mix(in srgb, var(--warn) 38%, transparent)',
          }}
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--warn)' }} />
          <div>
            <div className="text-[14px] font-semibold">{tr('status.stale')}</div>
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--tx2)' }}>
              {tr('ui.staleBody')}
            </div>
          </div>
        </div>
      )}

      {/* 4 Signature Lime Squircle Action Tiles (Send / Receive / Swap / Tools) */}
      <div className="grid grid-cols-4 gap-2.5">
        {[
          { label: tr('wallet.send'), icon: ArrowUpRight, action: () => openModal('send', true) },
          { label: tr('wallet.receive'), icon: ArrowDownLeft, action: () => openModal('receive', false) },
          { label: tr('wallet.swap'), icon: ArrowLeftRight, action: () => setActiveTab('swap') },
          {
            label: showMoreTools ? tr('wallet.less') : tr('wallet.tools'),
            icon: Grid2x2,
            action: () => setShowMoreTools((v) => !v),
          },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className="tap flex flex-col items-center gap-2 text-[12px] font-medium"
            style={{ color: 'var(--tx2)' }}
          >
            <span
              className="w-[58px] h-[58px] rounded-[18px] flex items-center justify-center"
              style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
            >
              <item.icon className="w-6 h-6 stroke-[2.1]" />
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Collapsible Tools Grid (matches s-Wallet-Tools) */}
      {showMoreTools && (
        <div className="grid grid-cols-2 gap-2.5 sheetin">
          {[
            { label: 'Fragment / TG Stars', icon: Star, bg: 'var(--t1)', fg: 'var(--ok)', action: () => openModal('fragment', true) },
            { label: 'Gift Check', icon: Gift, bg: 'var(--t3)', fg: 'var(--ac2)', action: () => openModal('gift', true) },
            { label: 'Split Bill', icon: Users, bg: 'var(--t2)', fg: '#1aa37a', action: () => openModal('split', true) },
            { label: 'Multi-Send', icon: Layers, bg: 'var(--t3)', fg: 'var(--ac2)', action: () => openModal('multisender', true) },
            { label: 'Dust to $CRU', icon: Sparkles, bg: 'var(--t1)', fg: 'var(--ok)', action: () => setActiveTab('swap') },
            { label: 'Add to Home +50', icon: Smartphone, bg: 'var(--t2)', fg: '#0098ea', action: handleInstallShortcut },
          ].map((tool) => (
            <button
              key={tool.label}
              onClick={tool.action}
              className="tap cru-card p-3 flex items-center gap-2.5 text-left"
            >
              <span
                className="w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0"
                style={{ backgroundColor: tool.bg, color: tool.fg }}
              >
                <tool.icon className="w-4 h-4 stroke-[2]" />
              </span>
              <span className="text-[13px] font-semibold leading-tight">{tool.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Clean Underline Tabs (Tokens / NFTs & Gifts / Whales) */}
      <div className="flex gap-6 border-b" style={{ borderColor: 'var(--bd)' }}>
        {(
          [
            ['tokens', tr('wallet.tabTokens')],
            ['nfts', tr('wallet.tabNfts')],
            ['whales', tr('wallet.tabWhales')],
          ] as const
        ).map(([k, lbl]) => {
          const active = view === k;
          return (
            <button
              key={k}
              onClick={() => setView(k)}
              className="pb-2.5 text-[15px] transition"
              style={{
                fontWeight: active ? 700 : 500,
                color: active ? 'var(--tx)' : 'var(--tx2)',
                borderBottom: active ? '2px solid var(--ac)' : '2px solid transparent',
                marginBottom: '-1px',
              }}
            >
              {lbl}
            </button>
          );
        })}
      </div>

      {/* === TOKENS LIST === */}
      {view === 'tokens' && (
        <div className="space-y-2.5">
          {isRefreshing && tokens.length === 0 ? (
            <>
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-[70px] rounded-[18px] sk" />
              ))}
            </>
          ) : (
            tokens
              .filter((t) => t.balance > 0 || PINNED_TOKEN_IDS.has(t.id) || !t.coingeckoId)
              .map((t) => {
              const valUsd = t.balance * t.priceUsd;
              const ch = formatChangePct(t.change24h);
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedToken(t);
                    openModal('token-detail', false);
                  }}
                  className="tap w-full cru-card p-3 flex items-center gap-3 text-left"
                >
                  <CoinIcon symbol={t.symbol} verified={t.verified} size={46} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[16px] font-semibold truncate">
                        {t.symbol === 'CRU' ? '$CRU' : t.symbol}
                      </span>
                      {t.verified ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ok)' }} />
                      ) : (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                          style={{
                            color: 'var(--bad)',
                            backgroundColor: 'color-mix(in srgb, var(--bad) 15%, transparent)',
                          }}
                        >
                          FAKE
                        </span>
                      )}
                      {t.symbol === 'CRU' && questCruBalance > 0 && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                          style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
                        >
                          +{questCruBalance} quest
                        </span>
                      )}
                    </div>
                    <div className="text-[13px] mt-0.5 truncate tabular-nums" style={{ color: 'var(--tx2)' }}>
                      {privacyMode
                        ? '•••'
                        : `${t.balance.toFixed(t.balance > 0 ? 4 : 2)} ${t.symbol}`}{' '}
                      · {t.chain}
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-[15px] font-semibold">
                      {t.symbol === 'CRU' && t.priceUsd === 0
                        ? 'Pre-Launch'
                        : formatCurrency(valUsd, currency, privacyMode)}
                    </div>
                    {t.priceUsd > 0 && (
                      <div className="text-[13px] mt-0.5 font-medium" style={{ color: ch.color }}>
                        {ch.text}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}

          {/* Custom Token / Copycat Siren */}
          <div className="cru-card px-4 py-3">
            <button
              onClick={() => setShowCustomImport((v) => !v)}
              className="w-full flex items-center justify-between text-[13px] font-semibold"
              style={{ color: 'var(--tx2)' }}
            >
              <span className="flex items-center gap-2">
                <Plus className="w-4 h-4" /> {L('Import Custom Token (Copycat Siren)')}
              </span>
              {showCustomImport ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showCustomImport && (
              <div className="flex gap-2 mt-3">
                <input
                  value={customContract}
                  onChange={(e) => setCustomContract(e.target.value)}
                  placeholder={L('Contract address (0x... or EQ...)')}
                  className="flex-1 cru-input px-3 h-10 text-[12px] font-mono"
                />
                <button
                  onClick={() => {
                    if (!customContract.trim()) return;
                    addCustomToken({
                      id: `custom-${Date.now()}`,
                      symbol: 'USDT*',
                      name: 'Unverified Custom Token',
                      chain: customContract.startsWith('0x') ? 'BASE' : 'TON',
                      contractAddress: customContract.trim(),
                      decimals: 6,
                      balance: 0,
                      priceUsd: 0,
                      change24h: 0,
                      verified: false,
                      isFakeCopycat: true,
                      logoColor: '#c43737',
                    });
                    setCustomContract('');
                    showToast(L('FAKE COPYCAT TOKEN CONTRACT siren flagged!'));
                  }}
                  className="tap cru-btn-primary px-4 h-10 text-[13px]"
                >
                  {L('Add')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* === NFTs & TELEGRAM GIFTS (matches s-Empty-States) === */}
      {view === 'nfts' &&
        (nfts.length === 0 ? (
          <div className="cru-card p-6 text-center space-y-2">
            <div
              className="w-12 h-12 mx-auto rounded-[14px] flex items-center justify-center"
              style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
            >
              <PackageOpen className="w-6 h-6" />
            </div>
            <div className="text-[16px] font-semibold">{tr('wallet.noNfts')}</div>
            <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
              {L('Gifts you receive in Telegram will appear here.')}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {nfts.map((n) => (
              <div key={n.id} className="cru-card p-3.5 space-y-2">
                <div
                  className="h-24 rounded-[14px] flex items-center justify-center text-4xl"
                  style={{ backgroundColor: 'var(--t3)' }}
                >
                  {n.emoji}
                </div>
                <div className="text-[14px] font-semibold truncate">{n.name}</div>
                <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
                  <span>{n.collection}</span>
                  <span className="font-semibold" style={{ color: 'var(--ok)' }}>
                    ~${n.floorPriceUsd}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* === WHALES (matches s-Empty-States) === */}
      {view === 'whales' && (
        <div className="space-y-3">
          {activeWatchOnly && (
            <button
              onClick={() => selectWatchOnly(null)}
              className="tap w-full h-11 rounded-[14px] text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
            >
              ← Return to My Personal Wallet
            </button>
          )}

          {watchOnlyAccounts.length === 0 ? (
            <div className="cru-card p-6 text-center space-y-2">
              <div
                className="w-12 h-12 mx-auto rounded-[14px] flex items-center justify-center"
                style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
              >
                <Binoculars className="w-6 h-6" />
              </div>
              <div className="text-[16px] font-semibold">{tr('wallet.noWhales')}</div>
              <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
                {L('Add a wallet address to follow it in watch-only mode.')}
              </div>
            </div>
          ) : (
            watchOnlyAccounts.map((w) => (
              <button
                key={w.id}
                onClick={() => selectWatchOnly(w.id)}
                className="tap w-full cru-card p-3.5 flex items-center justify-between text-left"
                style={
                  activeWatchOnly?.id === w.id
                    ? { boxShadow: 'inset 0 0 0 1.5px var(--ac2)' }
                    : undefined
                }
              >
                <div>
                  <div className="text-[15px] font-semibold">{w.label}</div>
                  <div className="text-[12px] font-mono mt-0.5" style={{ color: 'var(--tx2)' }}>
                    {w.address.slice(0, 10)}...{w.address.slice(-6)} · {w.chain}
                  </div>
                </div>
                <div className="text-[14px] font-bold" style={{ color: 'var(--ac2)' }}>
                  {formatCurrency(w.cachedUsdValue, currency)}
                </div>
              </button>
            ))
          )}

          <div className="cru-card p-4 space-y-2.5">
            <div className="text-[14px] font-semibold">{L('Add address to watch')}</div>
            <input
              value={whaleLabel}
              onChange={(e) => setWhaleLabel(e.target.value)}
              placeholder={L('Label (e.g. TON Whale)')}
              className="w-full cru-input px-3 h-11 text-[13px]"
            />
            <div className="flex gap-2">
              <input
                value={whaleAddr}
                onChange={(e) => setWhaleAddr(e.target.value)}
                placeholder={L('TON or EVM address')}
                className="flex-1 cru-input px-3 h-11 text-[13px] font-mono"
              />
              <button
                onClick={() => {
                  if (!whaleAddr.trim()) return;
                  addWatchOnly({
                    label: whaleLabel.trim() || 'Tracked Whale',
                    address: whaleAddr.trim(),
                    chain: whaleAddr.startsWith('0x') ? 'EVM' : 'TON',
                    cachedUsdValue: 0,
                  });
                  setWhaleLabel('');
                  setWhaleAddr('');
                  showToast(L('Added to Watch-Only Whale Watcher.'));
                }}
                className="tap cru-btn-primary px-4 h-11 text-[13px]"
              >
                {L('Track')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === RECENT ACTIVITY: this app's transfers plus history read from the networks === */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-[14px] font-semibold">{tr('wallet.recentActivity')}</span>
          {activity.length > 0 && (
            <span className="text-[12px] font-medium" style={{ color: 'var(--tx2)' }}>
              {tr('act.count', { n: activity.length })}
            </span>
          )}
        </div>

        {activity.length === 0 ? (
          <div className="cru-card p-5 flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
            >
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14px] font-semibold">{tr('wallet.noActivity')}</div>
              <div className="text-[12px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                {tr('ui.activityBody')}
              </div>
            </div>
          </div>
        ) : (
          activity.slice(0, showAllActivity ? 30 : 6).map((tx) => {
            const incoming = tx.type === 'receive';
            const label =
              tx.type === 'receive' ? tr('act.received') : tx.type === 'send' ? tr('act.sent') : tx.type === 'swap' ? tr('act.swap') : tr('act.other');
            const statusLabel =
              tx.status === 'confirmed' ? tr('act.confirmed') : tx.status === 'pending' ? tr('act.pending') : tx.status === 'failed' ? tr('act.failed') : tr('act.simulated');
            const statusColor =
              tx.status === 'confirmed' ? 'var(--ok)' : tx.status === 'failed' ? 'var(--bad)' : 'var(--warn)';
            return (
              <button
                key={tx.id}
                onClick={() => {
                  setSelectedTx(tx);
                  openModal('explorer', false);
                }}
                className="tap w-full cru-card p-3.5 flex items-center gap-3 text-left"
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: incoming ? 'var(--t1)' : 'var(--elev)', color: incoming ? 'var(--ok)' : 'var(--tx)' }}
                >
                  {incoming ? <ArrowDownLeft className="w-5 h-5" /> : tx.type === 'swap' ? <ArrowLeftRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] font-semibold truncate">
                    {label} · {tx.symbol}
                  </div>
                  <div className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--tx2)' }}>
                    {networkLabel(tx.chain)} · {new Date(tx.timestamp).toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[14px] font-semibold tabular-nums" style={{ color: incoming ? 'var(--ok)' : undefined }}>
                    {incoming ? '+' : tx.type === 'send' ? '−' : ''}
                    {Number(tx.amount.toFixed(6))} {tx.symbol.includes('→') ? '' : tx.symbol}
                  </div>
                  <div className="text-[11px] font-semibold mt-0.5" style={{ color: statusColor }}>
                    {statusLabel}
                  </div>
                </div>
              </button>
            );
          })
        )}
        {activity.length > 6 && (
          <button
            onClick={() => setShowAllActivity((v) => !v)}
            className="tap w-full h-10 rounded-[12px] text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}
          >
            {showAllActivity ? tr('wallet.showFewer') : tr('act.showAll')}
          </button>
        )}
      </div>
    </div>
  );
};
