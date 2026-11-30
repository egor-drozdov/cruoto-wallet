import React, { useState } from 'react';
import {
  AlignLeft,
  TrendingUp,
  Lock,
  Settings,
  ChevronDown,
  Plus,
  Check,
  Binoculars,
  Eye,
  EyeOff,
  QrCode,
  Crown,
  X,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { AVAILABLE_LOCALES, t } from '../i18n';
import { CURRENCY_RATES } from '../services/blockchainRpc';
import { formatHighlightedAddress } from '../services/cryptoCore';
import type { DisplayCurrency, ThemeMode } from '../types/wallet';

const CURRENCIES: DisplayCurrency[] = ['USD', 'EUR', 'KZT', 'TRY', 'GBP'];
const THEMES: { id: ThemeMode; label: string; vip?: boolean }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'auto', label: 'Auto' },
  { id: 'vip-gold', label: 'VIP Gold', vip: true },
  { id: 'vip-neon', label: 'Cyber Neon', vip: true },
];

export const Header: React.FC = () => {
  const {
    hasVault,
    isUnlocked,
    accounts,
    activeAccount,
    activeAccountIndex,
    switchAccount,
    createSubAccount,
    watchOnlyAccounts,
    activeWatchOnly,
    selectWatchOnly,
    feeTier,
    currency,
    setCurrency,
    privacyMode,
    togglePrivacyMode,
    theme,
    setTheme,
    locale,
    setLocale,
    openModal,
    lockWallet,
    activeTab,
  } = useWallet();

  const [showDrawer, setShowDrawer] = useState(false);
  const [newAccName, setNewAccName] = useState('');

  const currentLabel = activeWatchOnly
    ? activeWatchOnly.label
    : hasVault && !isUnlocked
    ? 'Vault Locked'
    : activeAccount
    ? activeAccount.name
    : 'Explore Mode';

  const handleLockClick = () => {
    if (hasVault && isUnlocked) {
      lockWallet();
    } else {
      openModal('onboarding', true);
    }
  };

  return (
    <>
      <header
        className="sticky top-0 z-30 backdrop-blur-md"
        style={{ backgroundColor: 'color-mix(in srgb, var(--bg) 88%, transparent)' }}
      >
        <div className="max-w-[430px] mx-auto px-4 pt-3 pb-2">
          {/* C12: Unified top bar — Explore Mode shows ONLY logo, badge & gear on ALL tabs */}
          <div className="flex items-center justify-between">
            {!hasVault ? (
              <div className="flex items-center gap-2 text-[18px] font-bold">
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[16px] font-bold"
                  style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                >
                  C
                </span>
                <span>{t('header.brand')}</span>
              </div>
            ) : (
              <button
                onClick={() => setShowDrawer(true)}
                aria-label="Account menu"
                className="tap cru-icon-btn"
              >
                <AlignLeft className="w-5 h-5 stroke-[1.9]" />
              </button>
            )}

            {!hasVault ? (
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                  style={{
                    color: 'var(--tx2)',
                    backgroundColor: 'var(--surf)',
                  }}
                >
                  {t('header.exploreMode')}
                </span>
                <button
                  onClick={() => openModal('settings')}
                  aria-label="Settings"
                  className="tap cru-icon-btn"
                >
                  <Settings className="w-5 h-5 stroke-[1.9]" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openModal('analytics')}
                  aria-label="Analytics"
                  title="Portfolio Analytics"
                  className="tap cru-icon-btn"
                >
                  <TrendingUp className="w-5 h-5 stroke-[1.9]" />
                </button>
                <button
                  onClick={handleLockClick}
                  aria-label={hasVault && isUnlocked ? 'Lock wallet' : 'Unlock wallet'}
                  title={hasVault && isUnlocked ? 'Lock wallet' : 'Unlock or Create wallet'}
                  className="tap cru-icon-btn"
                >
                  <Lock className="w-5 h-5 stroke-[1.9]" />
                </button>
                <button
                  onClick={() => openModal('settings')}
                  aria-label="Settings"
                  title="Settings"
                  className="tap cru-icon-btn"
                >
                  <Settings className="w-5 h-5 stroke-[1.9]" />
                </button>
              </div>
            )}
          </div>

          {/* Centered Account Pill on Wallet Tab (when vault exists or unlocked) */}
          {activeTab === 'wallet' && hasVault && (
            <div className="flex justify-center pt-2.5">
              <button
                onClick={() => setShowDrawer(true)}
                className={`tap inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold ${
                  feeTier.id === 'VIP_GOLD' ? 'vip-gold-border' : ''
                }`}
                style={{ backgroundColor: 'var(--surf)', color: 'var(--tx)' }}
              >
                {activeWatchOnly && <Binoculars className="w-3.5 h-3.5" style={{ color: 'var(--ac2)' }} />}
                <span>{currentLabel}</span>
                {feeTier.id === 'VIP_GOLD' && <Crown className="w-3.5 h-3.5" style={{ color: 'var(--warn)' }} />}
                <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--tx2)' }} />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Clean Account & Quick Controls Bottom Sheet */}
      {showDrawer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setShowDrawer(false)}
        >
          <div
            className="w-full max-w-[430px] cru-sheet sheetin p-5 max-h-[88vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full mx-auto -mt-1 mb-1" style={{ backgroundColor: 'var(--bd2)' }} />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[15px] font-bold"
                  style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                >
                  C
                </span>
                <div>
                  <h2 className="text-[17px] font-bold leading-tight">Accounts & Controls</h2>
                  <p className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                    {feeTier.label} Tier · {feeTier.swapFeePct.toFixed(2)}% fee
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDrawer(false)}
                aria-label="Close menu"
                className="tap cru-icon-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Controls Strip: Privacy, Currency, dApp Scanner */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={togglePrivacyMode}
                className="tap cru-card p-3 flex flex-col items-center gap-1.5 text-[12px] font-semibold"
              >
                {privacyMode ? (
                  <EyeOff className="w-5 h-5" style={{ color: 'var(--warn)' }} />
                ) : (
                  <Eye className="w-5 h-5" style={{ color: 'var(--tx)' }} />
                )}
                <span>{privacyMode ? 'Hidden' : 'Balances'}</span>
              </button>

              <button
                onClick={() => {
                  const idx = CURRENCIES.indexOf(currency);
                  setCurrency(CURRENCIES[(idx + 1) % CURRENCIES.length]);
                }}
                className="tap cru-card p-3 flex flex-col items-center gap-1.5 text-[12px] font-semibold"
              >
                <span className="text-[16px] font-bold leading-5" style={{ color: 'var(--ac2)' }}>
                  {CURRENCY_RATES[currency].symbol} {currency}
                </span>
                <span style={{ color: 'var(--tx2)' }}>Currency</span>
              </button>

              <button
                onClick={() => {
                  setShowDrawer(false);
                  openModal('dapp-scanner');
                }}
                className="tap cru-card p-3 flex flex-col items-center gap-1.5 text-[12px] font-semibold"
              >
                <QrCode className="w-5 h-5" style={{ color: 'var(--tx)' }} />
                <span>dApp Scan</span>
              </button>
            </div>

            {/* Theme & Language Switcher */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
                  {t('header.appearance')}
                </span>
                <div className="inline-flex p-0.5 rounded-[10px]" style={{ backgroundColor: 'var(--surf)' }}>
                  {AVAILABLE_LOCALES.map((loc) => (
                    <button
                      key={loc.id}
                      onClick={() => setLocale(loc.id)}
                      className="tap px-2.5 py-1 rounded-[8px] text-[11px] font-bold"
                      style={
                        locale === loc.id
                          ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                          : { color: 'var(--tx2)' }
                      }
                    >
                      {loc.short}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {THEMES.map((t) => {
                  const active = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTheme(t.id)}
                      className="tap inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-[12px] font-semibold"
                      style={
                        active
                          ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                          : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }
                      }
                    >
                      {t.id === 'light' && <Sun className="w-3.5 h-3.5" />}
                      {t.id === 'dark' && <Moon className="w-3.5 h-3.5" />}
                      {t.vip && <Sparkles className="w-3.5 h-3.5" />}
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* HD Accounts */}
            <div className="space-y-2">
              <div className="text-[12px] font-semibold px-1" style={{ color: 'var(--tx2)' }}>
                HD Accounts (TON W5 + EVM)
              </div>
              {accounts.length === 0 ? (
                <button
                  onClick={() => {
                    setShowDrawer(false);
                    openModal('onboarding', true);
                  }}
                  className="tap w-full h-12 cru-btn-primary text-[14px] flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Create or Import Wallet
                </button>
              ) : (
                <div className="space-y-2">
                  {accounts.map((acc) => {
                    const isSel = !activeWatchOnly && acc.index === activeAccountIndex;
                    const fmt = formatHighlightedAddress(acc.tonAddress);
                    return (
                      <button
                        key={acc.index}
                        onClick={() => {
                          switchAccount(acc.index);
                          setShowDrawer(false);
                        }}
                        className="tap w-full cru-card px-3.5 py-3 flex items-center justify-between text-left"
                        style={
                          isSel
                            ? { boxShadow: 'inset 0 0 0 1.5px var(--ac2)' }
                            : undefined
                        }
                      >
                        <div>
                          <div className="text-[14px] font-semibold">{acc.name}</div>
                          <div className="text-[12px] font-mono" style={{ color: 'var(--tx2)' }}>
                            {fmt.prefix}...{fmt.suffix}
                          </div>
                        </div>
                        {isSel && (
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {isUnlocked && (
                <div className="flex gap-2 pt-1">
                  <input
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    placeholder="New sub-account name..."
                    className="flex-1 cru-input px-3 h-11 text-[13px]"
                  />
                  <button
                    onClick={async () => {
                      await createSubAccount(newAccName.trim() || `Account ${accounts.length + 1}`);
                      setNewAccName('');
                      setShowDrawer(false);
                    }}
                    className="tap cru-btn-primary px-4 h-11 text-[13px] inline-flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </div>
              )}
            </div>

            {/* Watch-Only Whales */}
            {watchOnlyAccounts.length > 0 && (
              <div className="space-y-2">
                <div className="text-[12px] font-semibold px-1 flex items-center gap-1.5" style={{ color: 'var(--tx2)' }}>
                  <Binoculars className="w-3.5 h-3.5" /> Watch-Only Whales
                </div>
                <div className="space-y-1.5">
                  {watchOnlyAccounts.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => {
                        selectWatchOnly(w.id);
                        setShowDrawer(false);
                      }}
                      className="tap w-full cru-card px-3.5 py-2.5 flex items-center justify-between text-[13px]"
                      style={
                        activeWatchOnly?.id === w.id
                          ? { boxShadow: 'inset 0 0 0 1.5px var(--ac2)' }
                          : undefined
                      }
                    >
                      <span className="font-semibold truncate">{w.label}</span>
                      <span className="text-[11px] font-semibold" style={{ color: 'var(--tx2)' }}>
                        {w.chain}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasVault && isUnlocked && (
              <button
                onClick={() => {
                  lockWallet();
                  setShowDrawer(false);
                }}
                className="tap w-full h-12 rounded-2xl text-[14px] font-semibold flex items-center justify-center gap-2"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bad) 12%, transparent)',
                  color: 'var(--bad)',
                }}
              >
                <Lock className="w-4 h-4" /> Lock Local Vault
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};
