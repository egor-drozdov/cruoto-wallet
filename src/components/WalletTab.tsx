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
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Lock,
  Binoculars,
  Clock,
  ChevronRight,
  Target,
  Trash2,
  BookUser,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatCurrency } from '../services/blockchainRpc';
import { formatAmount, formatChangePct } from '../utils/format';
import { t as tr, L } from '../i18n';
import { networkLabel } from '../services/chains/networks';
import { CoinIcon } from './CoinIcon';
import { ExploreHome } from './home/ExploreHome';
import { WalletStatus } from './WalletStatus';
import { PINNED_TOKEN_IDS } from '../services/chains/catalog';
import { fetchChainHistory } from '../services/chains/history';
import { watchAsAccount } from '../services/chains/balances';
import { classifyAddress, addressChecksumOk } from '../services/addressing';
import type { TxRecord } from '../types/wallet';
import { useSavingsGoals } from '../hooks/useSavingsGoals';
import { totalEarmarked } from '../services/goals';
import { HistorySheet } from './wallet/HistorySheet';
import { GiftsPanel } from './wallet/GiftsPanel';
import { TxRow } from './wallet/TxRow';
import { mergeActivity } from './wallet/historyUtils';


/** Network history per account for this session, so returning to the tab shows it at once instead of reloading. */
const historyCache = new Map<string, TxRecord[]>();

export const WalletTab: React.FC = () => {
  const {
    hasVault,
    isUnlocked,
    activeAccount,
    activeWatchOnly,
    watchOnlyAccounts,
    addWatchOnly,
    selectWatchOnly,
    tokens: ownTokens,
    watchTokens,
    removeWatchOnly,
    nfts,
    txs,
    totalPortfolioUsd,
    currency,
    privacyMode,
    questCruBalance,
    balancesReady,
    pricesStale,
    networkUnavailable,
    openModal,
    setActiveTab,
    setSelectedToken,
    setSelectedTx,
    claimQuest,
    addCustomToken,
    showToast,
  } = useWallet();

  // While watching someone else's address, every number on this screen is about that address.
  const tokens = activeWatchOnly ? watchTokens : ownTokens;
  // First balance request for this account still running and nothing known yet: placeholders, not $0.00.
  const firstLoad = !balancesReady && totalPortfolioUsd === 0;
  const historyAccount = useMemo(
    () => (activeWatchOnly ? watchAsAccount(activeWatchOnly) : isUnlocked ? activeAccount : null),
    [activeWatchOnly, activeAccount, isUnlocked]
  );
  const [view, setView] = useState<'tokens' | 'nfts' | 'whales'>('tokens');
  const historyKey = historyAccount ? `${historyAccount.tonAddress}|${historyAccount.evmAddress}|${historyAccount.btcAddress ?? ''}` : '';
  const [chainTxs, setChainTxs] = useState<TxRecord[]>(() => historyCache.get(historyKey) ?? []);
  // True until the first network answer for this account (cached rows show at once on a return visit).
  const [historyLoading, setHistoryLoading] = useState(() => !!historyAccount && !historyCache.has(historyKey));
  const [historyOpen, setHistoryOpen] = useState(false);
  const { goals } = useSavingsGoals();
  useEffect(() => {
    setChainTxs(historyCache.get(historyKey) ?? []);
    setHistoryLoading(!!historyAccount && !historyCache.has(historyKey));
    if (!historyAccount) return;
    let stopped = false;
    const load = async () => {
      try {
        const rows = await fetchChainHistory(historyAccount);
        if (stopped) return;
        const mapped = rows.map((r) => ({ ...r, id: `chain-${r.chain}-${r.hash}-${r.symbol}` }));
        historyCache.set(historyKey, mapped);
        setChainTxs(mapped);
      } finally {
        if (!stopped) setHistoryLoading(false);
      }
    };
    load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [historyAccount, historyKey]);
  const activity = useMemo(() => mergeActivity(activeWatchOnly ? [] : txs, chainTxs), [txs, chainTxs, activeWatchOnly]);

  const [showMoreTools, setShowMoreTools] = useState(false);
  const [showCustomImport, setShowCustomImport] = useState(false);
  const [whaleLabel, setWhaleLabel] = useState('');
  const [whaleAddr, setWhaleAddr] = useState('');
  const [customContract, setCustomContract] = useState('');

  /** Send, Receive and Swap always act on the user's own wallet: leave watch mode first and say so. */
  const ownWallet = (fn: () => void) => {
    if (activeWatchOnly) {
      selectWatchOnly(null);
      showToast(L('Back to your wallet. Watched addresses are view-only.'));
    }
    fn();
  };

  const addWhale = () => {
    const address = whaleAddr.trim();
    const chain = classifyAddress(address);
    if (!chain || !addressChecksumOk(address)) {
      showToast(L('This does not look like a TON, EVM, TRON or Bitcoin address.'));
      return;
    }
    if (watchOnlyAccounts.some((w) => w.address.toLowerCase() === address.toLowerCase())) {
      showToast(L('This address is already on your list.'));
      return;
    }
    addWatchOnly({ label: whaleLabel.trim().slice(0, 40), address, chain, cachedUsdValue: 0 });
    setWhaleLabel('');
    setWhaleAddr('');
    showToast(L('Added to Watch-Only Whale Watcher.'));
  };

  const handleInstallShortcut = () => {
    const tg = (window as unknown as { Telegram?: { WebApp?: { addToHomeScreen?: () => void } } }).Telegram?.WebApp;
    if (tg?.addToHomeScreen) tg.addToHomeScreen();
    claimQuest('home-screen');
  };

  // === EXPLORE MODE (s-Explore) when no local vault exists yet ===
  if (!hasVault) return <ExploreHome />;

  // Weighted 24h portfolio change
  const delta24hUsd = tokens.reduce(
    (sum, t) => sum + t.balance * t.priceUsd * (t.change24h / 100),
    0
  );
  const setAsideUsd = goals.length
    ? tokens.reduce((sum, t) => sum + Math.min(t.balance, totalEarmarked(goals, t.id)) * t.priceUsd, 0)
    : 0;
  const delta24hPct = totalPortfolioUsd > 0 ? (delta24hUsd / totalPortfolioUsd) * 100 : 0;

  return (
    <div className="space-y-5">
      {/* Locked Vault Prompt Banner */}
      {hasVault && !isUnlocked && (
        <button
          onClick={() => openModal('onboarding', true)}
          className="tap w-full p-4 rounded-[18px] flex items-center justify-between gap-3 text-left"
          style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(0,0,0,0.12)' }}
            >
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-bold">{tr('ui.vaultLocked')}</div>
              <div className="text-[12px] opacity-80">{tr('ui.tapUnlock')}</div>
            </div>
          </div>
          {/* On very narrow phones the whole card is the button; the pill would squeeze the text. */}
          <span
            className="hidden min-[360px]:inline-block px-3 py-1.5 rounded-xl text-[12px] font-bold shrink-0"
            style={{ backgroundColor: 'var(--cta-dark-bg)', color: 'var(--cta-dark-fg)' }}
          >
            {tr('ui.unlock')}
          </span>
        </button>
      )}

      {/* Centered Portfolio Hero (matches s-Wallet) */}
      <div className="text-center pt-2">
        <div className="text-[14px] font-medium flex items-center justify-center gap-1.5" style={{ color: 'var(--tx2)' }}>
          <span>{activeWatchOnly ? `${tr('ui.watchOnly')} · ${activeWatchOnly.label || L('Tracked wallet')}` : tr('wallet.totalBalance')}</span>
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
        {firstLoad ? (
          <div className="flex justify-center mt-1" aria-busy="true" aria-label={L('Loading balances')}>
            <div className="h-[46px] w-[190px] rounded-[14px] sk" />
          </div>
        ) : (
          <div className="text-[42px] leading-[1.1] font-bold tracking-[-0.02em] mt-1 anim-fade">
            {formatCurrency(totalPortfolioUsd, currency, privacyMode)}
          </div>
        )}
        <div className="text-[13px] font-semibold mt-1.5 flex items-center justify-center gap-1.5 tabular-nums">
          {firstLoad ? (
            <span className="h-4 w-24 rounded-md sk" />
          ) : (() => {
            const ch = formatChangePct(delta24hPct);
            return (
              <>
                <span style={{ color: ch.tone === 'neutral' ? 'var(--tx2)' : 'var(--ac2)' }}>
                  {ch.tone === 'neutral'
                    ? formatCurrency(0, currency, privacyMode)
                    : `${delta24hUsd >= 0 ? '+' : '−'}${formatCurrency(Math.abs(delta24hUsd), currency, privacyMode)}`}
                </span>
                <span style={{ color: ch.color }}>{ch.text}</span>
              </>
            );
          })()}
        </div>
        {setAsideUsd > 0 && (
          <button
            onClick={() => setActiveTab('earn')}
            className="tap chip-in mt-2 inline-flex items-center gap-1.5 px-3 h-7 rounded-full text-[12px] font-semibold tabular-nums"
            style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
          >
            <Target className="w-3.5 h-3.5" />
            {L('{set} set aside in goals · {free} available', {
              set: formatCurrency(setAsideUsd, currency, privacyMode),
              free: formatCurrency(Math.max(0, totalPortfolioUsd - setAsideUsd), currency, privacyMode),
            })}
          </button>
        )}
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
          { label: tr('wallet.send'), icon: ArrowUpRight, action: () => ownWallet(() => openModal('send', true)) },
          { label: tr('wallet.receive'), icon: ArrowDownLeft, action: () => ownWallet(() => openModal('receive', false)) },
          { label: tr('wallet.swap'), icon: ArrowLeftRight, action: () => ownWallet(() => setActiveTab('swap')) },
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
            { label: L('Fragment / TG Stars'), icon: Star, bg: 'var(--t1)', fg: 'var(--ok)', action: () => openModal('fragment', true) },
            { label: L('Crypto check'), icon: Gift, bg: 'var(--t3)', fg: 'var(--ac2)', action: () => openModal('gift', true) },
            { label: L('Split Bill'), icon: Users, bg: 'var(--t2)', fg: '#1aa37a', action: () => openModal('split', true) },
            { label: L('Multi-Send'), icon: Layers, bg: 'var(--t3)', fg: 'var(--ac2)', action: () => openModal('multisender', true) },
            { label: L('Address book'), icon: BookUser, bg: 'var(--t2)', fg: '#0098ea', action: () => openModal('contacts', false) },
            { label: L('Dust to $CRU'), icon: Sparkles, bg: 'var(--t1)', fg: 'var(--ok)', action: () => setActiveTab('swap') },
            { label: L('Add to Home +50'), icon: Smartphone, bg: 'var(--t2)', fg: '#0098ea', action: handleInstallShortcut },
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
          {firstLoad || tokens.length === 0 ? (
            <div className="space-y-2.5" aria-busy="true" aria-label={L('Loading balances')}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="cru-card p-3 flex items-center gap-3">
                  <div className="w-[46px] h-[46px] rounded-full sk shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-16 rounded-md sk" />
                    <div className="h-3 w-24 rounded-md sk" />
                  </div>
                  <div className="space-y-2 flex flex-col items-end">
                    <div className="h-3.5 w-14 rounded-md sk" />
                    <div className="h-3 w-10 rounded-md sk" />
                  </div>
                </div>
              ))}
            </div>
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
                          {L('+{n} from quests', { n: questCruBalance })}
                        </span>
                      )}
                    </div>
                    <div className="text-[13px] mt-0.5 truncate tabular-nums" style={{ color: 'var(--tx2)' }}>
                      {privacyMode
                        ? '•••'
                        : `${t.balance > 0 ? formatAmount(t.balance) : '0.00'} ${t.symbol}`}{' '}
                      · {networkLabel(t.chain)}
                    </div>
                    {totalEarmarked(goals, t.id) > 0 && !privacyMode && (
                      <div className="text-[11px] mt-0.5 font-semibold truncate tabular-nums" style={{ color: 'var(--ac2)' }}>
                        {L('{n} set aside', { n: `${Number(Math.min(t.balance, totalEarmarked(goals, t.id)).toPrecision(5))} ${t.symbol}` })}
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-[15px] font-semibold">
                      {t.symbol === 'CRU' && t.priceUsd === 0
                        ? L('Before launch')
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
                  className="flex-1 min-w-0 cru-input px-3 h-10 text-[12px] font-mono"
                />
                <button
                  onClick={() => {
                    if (!customContract.trim()) return;
                    addCustomToken({
                      id: `custom-${Date.now()}`,
                      symbol: 'USDT*',
                      name: L('Unverified custom token'),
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
      {view === 'nfts' && <GiftsPanel nfts={nfts} />}

      {/* === WHALES (matches s-Empty-States) === */}
      {view === 'whales' && (
        <div className="space-y-3">
          {activeWatchOnly && (
            <button
              onClick={() => selectWatchOnly(null)}
              className="tap w-full h-11 rounded-[14px] text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
            >
              ← {L('Back to my wallet')}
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
              <div key={w.id} className="flex items-stretch gap-2">
              <button
                onClick={() => selectWatchOnly(w.id)}
                className="tap flex-1 min-w-0 cru-card p-3.5 flex items-center justify-between text-left"
                style={
                  activeWatchOnly?.id === w.id
                    ? { boxShadow: 'inset 0 0 0 1.5px var(--ac2)' }
                    : undefined
                }
              >
                <div>
                  <div className="text-[15px] font-semibold">{w.label || L('Tracked wallet')}</div>
                  <div className="text-[12px] font-mono mt-0.5" style={{ color: 'var(--tx2)' }}>
                    {w.address.slice(0, 6)}…{w.address.slice(-4)} · {w.chain}
                  </div>
                </div>
                <div className="text-[14px] font-bold" style={{ color: 'var(--ac2)' }}>
                  {/* The value is known only after the address was opened once; until then "—", not a fake $0.00. */}
                  {w.cachedUsdValue > 0 ? formatCurrency(w.cachedUsdValue, currency) : '—'}
                </div>
              </button>
              <button
                onClick={() => removeWatchOnly(w.id)}
                aria-label={L('Stop watching')}
                className="tap cru-card w-11 shrink-0 flex items-center justify-center"
                style={{ color: 'var(--tx2)' }}
              >
                <Trash2 className="w-4 h-4" />
              </button>
              </div>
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
                placeholder={L('TON, EVM, TRON or Bitcoin address')}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
                className="flex-1 min-w-0 cru-input px-3 h-11 text-[13px] font-mono"
              />
              <button
                onClick={addWhale}
                disabled={!whaleAddr.trim()}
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
        <button
          onClick={() => activity.length > 0 && setHistoryOpen(true)}
          className="tap w-full flex items-center justify-between px-1 text-left"
          aria-label={L('All transactions')}
        >
          <span className="text-[14px] font-semibold">{tr('wallet.recentActivity')}</span>
          {activity.length > 0 && (
            <span className="text-[12px] font-medium inline-flex items-center gap-0.5" style={{ color: 'var(--tx2)' }}>
              {tr('act.count', { n: activity.length })}
              <ChevronRight className="w-4 h-4" />
            </span>
          )}
        </button>

        {activity.length === 0 && historyLoading ? (
          <div className="space-y-2.5" aria-busy="true" aria-label={L('Loading history')}>
            {[0, 1].map((i) => (
              <div key={i} className="cru-card p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full sk shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-20 rounded-md sk" />
                  <div className="h-3 w-28 rounded-md sk" />
                </div>
                <div className="h-3.5 w-14 rounded-md sk" />
              </div>
            ))}
          </div>
        ) : activity.length === 0 ? (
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
          activity.slice(0, 5).map((tx, i) => (
            <TxRow
              key={tx.id}
              tx={tx}
              index={i}
              onOpen={(x) => {
                setSelectedTx(x);
                openModal('explorer', false);
              }}
            />
          ))
        )}
        {activity.length > 0 && (
          <button
            onClick={() => setHistoryOpen(true)}
            className="tap w-full h-11 rounded-[12px] text-[13px] font-bold inline-flex items-center justify-center gap-1"
            style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
          >
            {L('All transactions')} <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {historyOpen && (
        <HistorySheet
          activity={activity}
          onClose={() => setHistoryOpen(false)}
          onOpenTx={(x) => {
            setSelectedTx(x);
            openModal('explorer', false);
          }}
        />
      )}
    </div>
  );
};
