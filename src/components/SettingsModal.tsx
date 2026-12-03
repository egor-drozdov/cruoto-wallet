import { rememberSecretKind } from '../services/secretKind';
import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Download,
  Copy,
  Activity,
  Volume2,
  VolumeX,
  Code2,
  RotateCcw,
  ExternalLink,
  Sun,
  Moon,
  Sparkles,
  Lock,
  FileText,
  KeyRound,
  AlertTriangle,
  FlaskConical,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BRAND_CONFIG } from '../config/brand';
import { CURRENCY_RATES } from '../services/blockchainRpc';
import { evaluateSecretStrength, exportCruotoKeyfile, PBKDF2_ITERATIONS } from '../services/cryptoCore';
import { isInsideTelegram, sendBackupToChat } from '../services/rewardsApi';
import { t as tr, L } from '../i18n';
import { themeLabel, strengthLabel } from '../utils/labels';
import { LanguagePicker } from './LanguagePicker';
import { OPEN_INTRO_EVENT } from './IntroTour';
import { OPEN_LEGAL_EVENT } from './legalEvents';
import type { DisplayCurrency, ThemeMode } from '../types/wallet';
import type { BetaFlags } from '../config/brand';
import { copyText, copyWithToast } from '../utils/clipboard';

const CURRENCIES: DisplayCurrency[] = ['USD', 'EUR', 'KZT', 'TRY', 'GBP'];
const THEMES: { id: ThemeMode; label: string; vip?: boolean }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'auto', label: 'Auto' },
  { id: 'vip-gold', label: 'VIP Gold', vip: true },
  { id: 'vip-neon', label: 'Cyber Neon', vip: true },
];

const MIT_LICENSE_TEXT = `MIT License

Copyright (c) 2026 Cruoto Wallet Open-Source Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

export const SettingsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    rpcHealth,
    activeAccount,
    isUnlocked,
    isDecoySession,
    exportMnemonicForBackup,
    changeVaultPin,
    clearAllData,
    beta,
    setBeta,
    claimQuest,
    soundEnabled,
    setSoundEnabled,
    theme,
    setTheme,
    currency,
    setCurrency,
    privacyMode,
    togglePrivacyMode,
    showToast,
    feeTier,
  } = useWallet();

  const [backupPass, setBackupPass] = useState('');
  // Encrypted file text shown for copying when a download is impossible (inside Telegram without the bot server).
  const [backupText, setBackupText] = useState('');
  const [sendingBackup, setSendingBackup] = useState(false);
  const [pendingBeta, setPendingBeta] = useState<keyof BetaFlags | null>(null);
  const [betaUnderstood, setBetaUnderstood] = useState(false);
  const [showLicense, setShowLicense] = useState(false);

  // A1: Strengthen PIN/Password
  const [newSecret, setNewSecret] = useState('');
  const [updatingPin, setUpdatingPin] = useState(false);

  // A3: Clear all data confirmation bottom sheet
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  if (activeModal !== 'settings') return null;

  const healthyNodes = rpcHealth.filter((r) => r.healthy && r.latencyMs > 0);
  const avgLatency =
    healthyNodes.length > 0
      ? Math.round(healthyNodes.reduce((s, r) => s + r.latencyMs, 0) / healthyNodes.length)
      : null;

  const newSecretStrength = evaluateSecretStrength(newSecret, /^\d+$/.test(newSecret) ? 'pin' : 'password');

  const copyFounderConfig = () => {
    const ton = activeAccount?.tonAddress ?? 'REPLACE_WITH_YOUR_TON_W5_ADDRESS';
    const evm = activeAccount?.evmAddress ?? 'REPLACE_WITH_YOUR_EVM_ADDRESS';
    const snippet = `VITE_FEE_RECIPIENT_TON=${ton}\nVITE_FEE_RECIPIENT_EVM=${evm}`;
    copyWithToast(snippet, L('Copied your wallet addresses as .env Fee Config.'), L('Could not copy'), showToast);
  };

  const handleExportKeyfile = async () => {
    const mnemonic = exportMnemonicForBackup();
    if (!mnemonic) {
      showToast(L('Unlock your wallet first to export an encrypted .cruoto keyfile.'));
      return;
    }
    // The .cruoto file often ends up in a cloud or a chat, where anyone can try passwords offline.
    if (backupPass.length < 10 || evaluateSecretStrength(backupPass, 'password').score === 0) {
      showToast(L('Use a backup password of at least 10 characters that is not a common one.'));
      return;
    }
    const json = await exportCruotoKeyfile(mnemonic, backupPass);
    setBackupPass('');

    // Inside Telegram a browser download usually does nothing on phones, so never claim "downloaded" there.
    if (isInsideTelegram()) {
      setSendingBackup(true);
      const r = await sendBackupToChat(json);
      setSendingBackup(false);
      if (r.available && r.ok) {
        showToast(L('Backup sent to your chat with the Cruoto bot. Forward it to Saved Messages.'));
        claimQuest('backup-keyfile');
        return;
      }
      if (r.available && !r.ok && r.error === 'start_bot') {
        showToast(L('Open the Cruoto bot, press Start, then try again.'));
        return;
      }
      setBackupText(json);
      return;
    }

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cruoto-backup-${new Date().toISOString().slice(0, 10)}.cruoto`;
    a.click();
    // Revoking right away cancels the download in Safari and some WebViews.
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    showToast(L('Encrypted .cruoto backup downloaded.'));
    claimQuest('backup-keyfile');
  };

  const handleUpdateSecret = async () => {
    if (newSecret.length < 8) {
      showToast(L('Use at least 8 characters (or 8+ digits).'));
      return;
    }
    setUpdatingPin(true);
    const ok = await changeVaultPin(newSecret);
    setUpdatingPin(false);
    if (ok) {
      rememberSecretKind(newSecret);
      setNewSecret('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={closeModal}
    >
      <div
        className="w-full max-w-[430px] cru-sheet sheetin p-5 max-h-sheet overflow-y-auto space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto -mt-1" style={{ backgroundColor: 'var(--bd2)' }} />

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[20px] font-bold">{tr('settings.title')}</h2>
            <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
              Cruoto Wallet v{BRAND_CONFIG.APP_VERSION}
            </div>
          </div>
          <button onClick={closeModal} aria-label={L('Close settings')} className="tap cru-icon-btn">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Appearance & Preferences */}
        <div className="cru-card p-4 space-y-3">
          <div className="text-[13px] font-semibold" style={{ color: 'var(--tx2)' }}>
            {tr('settings.themeDisplay')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className="tap inline-flex items-center gap-1.5 px-3 h-9 rounded-[12px] text-[12px] font-semibold"
                style={
                  theme === t.id
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                }
              >
                {t.id === 'light' && <Sun className="w-3.5 h-3.5" />}
                {t.id === 'dark' && <Moon className="w-3.5 h-3.5" />}
                {t.vip && (feeTier.vip ? <Sparkles className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" aria-label={L('Locked')} />)}
                {themeLabel(t.id)}
              </button>
            ))}
          </div>

          <div className="pt-1">
            <LanguagePicker variant="full" />
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => {
                const idx = CURRENCIES.indexOf(currency);
                setCurrency(CURRENCIES[(idx + 1) % CURRENCIES.length]);
              }}
              className="tap h-10 px-3 min-w-0 gap-2 rounded-[12px] flex items-center justify-between text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--elev)' }}
            >
              <span className="truncate min-w-0" style={{ color: 'var(--tx2)' }}>{tr('settings.currency')}</span>
              <span className="tabular-nums shrink-0">
                {CURRENCY_RATES[currency].symbol} {currency}
              </span>
            </button>

            <button
              onClick={togglePrivacyMode}
              className="tap h-10 px-3 min-w-0 gap-2 rounded-[12px] flex items-center justify-between text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--elev)' }}
            >
              <span className="truncate min-w-0" style={{ color: 'var(--tx2)' }}>{tr('settings.privacy')}</span>
              <span className="shrink-0">{privacyMode ? tr('settings.hidden') : tr('settings.visible')}</span>
            </button>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="tap w-full h-10 px-3 rounded-[12px] flex items-center justify-between text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--elev)' }}
          >
            <span className="inline-flex items-center gap-2">
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {tr('settings.sound')}
            </span>
            <span style={{ color: soundEnabled ? 'var(--ok)' : 'var(--tx2)' }}>
              {soundEnabled ? L('On') : L('Off')}
            </span>
          </button>
        </div>

        {/* Client-Side Architecture + Honest Threat Model (A1) */}
        <div className="cru-card p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[15px] font-semibold">{tr('settings.clientSideTitle')}</div>
              <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                {tr('settings.clientSideSub')}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]" style={{ color: 'var(--tx2)' }}>
            <div className="px-3 py-2 rounded-[12px]" style={{ backgroundColor: 'var(--elev)' }}>
              {L('Cipher:')} <strong style={{ color: 'var(--tx)' }}>AES-256-GCM</strong>
            </div>
            <div className="px-3 py-2 rounded-[12px]" style={{ backgroundColor: 'var(--elev)' }}>
              KDF: <strong style={{ color: 'var(--tx)' }}>{(PBKDF2_ITERATIONS / 1000).toFixed(0)}k PBKDF2</strong>
            </div>
          </div>
          <div className="space-y-2.5">
            {(
              [
                ['arch.keys.title', 'arch.keys.body', 'var(--ok)'],
                ['arch.data.title', 'arch.data.body', 'var(--ok)'],
                ['arch.third.title', 'arch.third.body', 'var(--warn)'],
                ['arch.bot.title', 'arch.bot.body', 'var(--ok)'],
                ['arch.local.title', 'arch.local.body', 'var(--warn)'],
              ] as const
            ).map(([title, body, dot]) => (
              <div key={title} className="flex gap-2.5">
                <span className="w-2 h-2 rounded-full mt-[7px] shrink-0" style={{ backgroundColor: dot }} />
                <div>
                  <div className="text-[13px] font-semibold">{tr(title)}</div>
                  <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                    {tr(body)}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
            {tr('settings.offlineBruteForceNote')}
          </p>
          <a
            href={BRAND_CONFIG.GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="text-[12px] font-semibold inline-flex items-center gap-1"
            style={{ color: 'var(--ac2)' }}
          >
            {tr('arch.verify')} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <button
          onClick={() => window.dispatchEvent(new CustomEvent(OPEN_LEGAL_EVENT, { detail: {} }))}
          className="tap cru-card w-full p-3.5 text-left text-[14px] font-semibold flex items-center justify-between"
        >
          {tr('legal.title')}
        </button>

        <button
          onClick={() => {
            closeModal();
            window.dispatchEvent(new Event(OPEN_INTRO_EVENT));
          }}
          className="tap cru-card w-full p-3.5 text-left text-[14px] font-semibold flex items-center justify-between"
        >
          {tr('settings.showIntro')}
        </button>

        {/* Beta features: real-money features that are OFF until the user opts in */}
        <div className="cru-card p-4 space-y-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <FlaskConical className="w-4 h-4" style={{ color: 'var(--warn)' }} />
            {tr('beta.title')}
          </div>
          <p className="text-[12px] leading-[17px]" style={{ color: 'var(--bad)' }}>
            {tr('beta.warn')}
          </p>
          {(
            [
              ['TOKEN_TRANSFERS', 'beta.tokens'],
              ['TRON_BITCOIN_SEND', 'beta.chains'],
              ['LIVE_TON_SWAPS', 'beta.swaps'],
              ['TON_CHECKS', 'beta.checks'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] font-semibold">{tr(label)}</span>
                <button
                  onClick={() => {
                    if (beta[key]) {
                      setBeta(key, false);
                    } else {
                      setPendingBeta(key);
                      setBetaUnderstood(false);
                    }
                  }}
                  className="tap px-3 h-8 rounded-[10px] text-[12px] font-bold shrink-0"
                  style={
                    beta[key]
                      ? { backgroundColor: 'var(--warn)', color: '#1a1200' }
                      : { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                  }
                >
                  {beta[key] ? tr('beta.on') : tr('beta.off')}
                </button>
              </div>
              {pendingBeta === key && (
                <div
                  className="p-3 rounded-[12px] space-y-2 anim-pop"
                  style={{ backgroundColor: 'color-mix(in srgb, var(--bad) 10%, var(--surf))' }}
                >
                  <label className="flex items-start gap-2.5 text-[12px] leading-[17px] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={betaUnderstood}
                      onChange={(e) => setBetaUnderstood(e.target.checked)}
                      className="mt-0.5 w-4 h-4 shrink-0"
                      style={{ accentColor: 'var(--bad)' }}
                    />
                    <span>{tr('beta.confirm')}</span>
                  </label>
                  <div className="flex gap-2">
                    <button
                      disabled={!betaUnderstood}
                      onClick={() => {
                        setBeta(key, true);
                        setPendingBeta(null);
                      }}
                      className="tap px-3 h-9 rounded-[10px] text-[12px] font-bold disabled:opacity-40"
                      style={{ backgroundColor: 'var(--bad)', color: '#fff' }}
                    >
                      {tr('beta.enable')}
                    </button>
                    <button
                      onClick={() => setPendingBeta(null)}
                      className="tap px-3 h-9 rounded-[10px] text-[12px] font-semibold"
                      style={{ backgroundColor: 'var(--elev)' }}
                    >
                      {tr('beta.cancel')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Strengthen PIN / Password (A1) */}
        {isUnlocked && !isDecoySession && (
          <div className="cru-card p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-[14px] font-semibold">
              <KeyRound className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
              {tr('settings.strengthenTitle')}
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={newSecret}
                onChange={(e) => setNewSecret(e.target.value)}
                placeholder={L('New password or 8+ digit PIN')}
                className="flex-1 min-w-0 cru-input px-3 h-10 text-[13px]"
              />
              <button
                disabled={updatingPin || newSecret.length < 8 || newSecretStrength.score === 0}
                onClick={handleUpdateSecret}
                className="tap cru-btn-primary px-4 h-10 text-[13px] disabled:opacity-40"
              >
                {updatingPin ? L('Saving...') : L('Update')}
              </button>
            </div>
            {newSecret.length > 0 && (
              <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                {L('Strength:')} <strong>{strengthLabel(newSecretStrength.label)}</strong> · {newSecretStrength.hint}
              </div>
            )}
          </div>
        )}

        {/* Public RPC Pool */}
        <div className="cru-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--t2)', color: '#1aa37a' }}
              >
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[15px] font-semibold">{tr('settings.publicRpc')}</div>
                <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                  {avgLatency !== null ? `${L('Working')} · ${avgLatency} ms` : L('Standby · backup nodes ready')}
                </div>
              </div>
            </div>
            <span
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
            >
              {L('Online')}
            </span>
          </div>
          <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
            {tr('settings.explain.rpc')}
          </p>
          <div className="space-y-1 pt-1">
            {rpcHealth.map((r) => (
              <div key={r.chain} className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
                <span className="font-semibold" style={{ color: 'var(--tx)' }}>{r.chain}</span>
                <span className="truncate max-w-[170px] tabular-nums">{r.activeUrl.replace('https://', '')}</span>
                <span className="tabular-nums" style={{ color: r.healthy ? 'var(--ok)' : 'var(--bad)' }}>
                  {r.latencyMs > 0 ? `${r.latencyMs}ms` : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Export .cruoto */}
        <div className="cru-card p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
            >
              <Download className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[15px] font-semibold">{tr('settings.exportBackup')}</div>
              <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                {L('Encrypted keyfile backup')}
              </div>
            </div>
          </div>
          <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
            {tr('settings.explain.export')}
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={backupPass}
              onChange={(e) => setBackupPass(e.target.value)}
              placeholder={L('Backup password (10+ chars)')}
              className="flex-1 min-w-0 cru-input px-3 h-10 text-[13px]"
            />
            <button
              onClick={handleExportKeyfile}
              disabled={sendingBackup}
              className="tap cru-btn-primary px-4 h-10 text-[13px] disabled:opacity-50"
            >
              {sendingBackup ? L('Sending...') : L('Export')}
            </button>
          </div>
          {backupText && (
            <div className="space-y-2">
              <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                {L('Copy this encrypted text and keep it in Saved Messages or Notes. It opens only with your backup password. To restore, paste it on the Import .cruoto backup screen.')}
              </p>
              <textarea
                readOnly
                value={backupText}
                spellCheck={false}
                className="w-full cru-input px-3 py-2 text-[11px] font-mono h-28 resize-none"
                onFocus={(e) => e.currentTarget.select()}
              />
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    if (await copyText(backupText)) {
                      showToast(L('Copied. Paste it into Saved Messages.'));
                      claimQuest('backup-keyfile');
                    } else {
                      showToast(L('Could not copy. Select the text and copy it by hand.'));
                    }
                  }}
                  className="tap flex-1 cru-btn-primary h-10 text-[13px]"
                >
                  {L('Copy')}
                </button>
                <button onClick={() => setBackupText('')} className="tap flex-1 cru-btn-secondary h-10 text-[13px]">
                  {L('Done')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* External Links */}
        <div className="space-y-2">
          <a
            href="https://tonviewer.com"
            target="_blank"
            rel="noreferrer"
            className="tap cru-card p-3.5 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-[12px] flex items-center justify-center"
                style={{ backgroundColor: 'var(--t2)', color: '#0098ea' }}
              >
                <ExternalLink className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[14px] font-semibold">Tonviewer</div>
                <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                  {tr('settings.explain.tonviewer')}
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4" style={{ color: 'var(--tx2)' }} />
          </a>

          <div className="cru-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setShowLicense((v) => !v)}
                className="flex items-center gap-3 text-left"
              >
                <div
                  className="w-10 h-10 rounded-[12px] flex items-center justify-center"
                  style={{ backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
                >
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[14px] font-semibold">MIT License</div>
                  <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                    {tr('settings.explain.license')}
                  </div>
                </div>
              </button>
              <a
                href={BRAND_CONFIG.GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[12px] font-semibold inline-flex items-center gap-1"
                style={{ color: 'var(--ac2)' }}
              >
                GitHub <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            {showLicense && (
              <pre
                className="text-[10px] leading-relaxed whitespace-pre-wrap p-3 rounded-[12px] max-h-44 overflow-y-auto"
                style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
              >
                {MIT_LICENSE_TEXT}
              </pre>
            )}
          </div>
        </div>

        {/* Founder & Danger Zone (A3) */}
        <div className="cru-card p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Code2 className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
            {import.meta.env.DEV ? L('Founder & Local Data') : L('Data on this device')}
          </div>
          {import.meta.env.DEV && (
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('Fee Recipient:')}{' '}
            <strong style={{ color: 'var(--tx)' }}>
              {BRAND_CONFIG.IS_FEE_CONFIGURED ? L('Configured') : L('Not Set (0 bps safe default)')}
            </strong>
          </div>
          )}
          <div className={import.meta.env.DEV ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1 gap-2'}>
            {import.meta.env.DEV && (
            <button
              onClick={copyFounderConfig}
              className="tap h-10 rounded-[12px] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5"
              style={{ backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
            >
              <Copy className="w-3.5 h-3.5" /> {L('Copy .env')}
            </button>
            )}
            <button
              onClick={() => {
                setDeleteConfirmText('');
                setShowClearConfirm(true);
              }}
              className="tap h-10 rounded-[12px] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bad) 12%, transparent)',
                color: 'var(--bad)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> {tr('settings.clearAllData')}
            </button>
          </div>
        </div>
      </div>

      {/* A3: Clear All Data Confirmation Bottom Sheet */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            className="w-full max-w-[430px] cru-sheet sheetin p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full mx-auto -mt-1" style={{ backgroundColor: 'var(--bd2)' }} />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[18px] font-bold" style={{ color: 'var(--bad)' }}>
                <AlertTriangle className="w-5 h-5" /> {tr('settings.clearAllData')}
              </div>
              <button onClick={() => setShowClearConfirm(false)} className="tap cru-icon-btn">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p
              className="text-[13px] leading-[19px] font-semibold p-3.5 rounded-[14px]"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bad) 12%, var(--surf))',
                color: 'var(--bad)',
              }}
            >
              {tr('settings.clearWarning')}
            </p>

            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
                {tr('settings.typeDelete')}
              </label>
              <input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={L('DELETE')}
                className="w-full cru-input px-3.5 h-12 text-[14px] font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="tap h-12 cru-btn-secondary text-[14px]"
              >
                {L('Cancel')}
              </button>
              <button
                disabled={deleteConfirmText.trim() !== 'DELETE'}
                onClick={() => clearAllData()}
                className="tap h-12 rounded-[16px] text-[14px] font-bold disabled:opacity-35"
                style={{ backgroundColor: 'var(--bad)', color: '#ffffff' }}
              >
                {L('Delete wallet')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
