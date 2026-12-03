import { preferredUnlockMode, rememberSecretKind } from '../services/secretKind';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Lock,
  FileText,
  AlertTriangle,
  Copy,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Check,
  Delete,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import {
  createNewMnemonic,
  evaluateSecretStrength,
} from '../services/cryptoCore';
import { t as tr, L } from '../i18n';
import { strengthLabel } from '../utils/labels';
import { OPEN_LEGAL_EVENT } from './legalEvents';
import { ShieldGuide } from './ShieldGuide';
import { pickVerifyChoices, pickVerifyIndices } from '../services/phraseVerify';
import { openKeyfile, parseImportPhrase } from '../services/phraseImport';
import { copyWithToast } from '../utils/clipboard';

/** Light tap feedback on phones (Telegram haptics, else the vibration API where it exists). */
function tapHaptic() {
  try {
    const tg = (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: { impactOccurred?: (s: string) => void } } } }).Telegram;
    if (tg?.WebApp?.HapticFeedback?.impactOccurred) tg.WebApp.HapticFeedback.impactOccurred('light');
    else navigator.vibrate?.(8);
  } catch {
    /* no haptics: the visual feedback is enough */
  }
}

/** One keypad key: lights up and shrinks while pressed, then a ring spreads out so every tap is visible. */
const KeypadKey: React.FC<{ k: string; onPress: () => void }> = ({ k, onPress }) => {
  const [pressed, setPressed] = useState(false);
  const [ripple, setRipple] = useState(0);
  const release = () => setPressed(false);
  return (
    <button
      type="button"
      onPointerDown={() => {
        setPressed(true);
        setRipple((n) => n + 1);
        tapHaptic();
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onClick={onPress}
      aria-label={k === 'back' ? L('Delete') : k}
      className="h-[clamp(54px,8.2dvh,72px)] [@media(max-height:620px)]:h-[46px] flex items-center justify-center select-none touch-manipulation outline-none"
      style={{ color: 'var(--keypad-fg)', WebkitTapHighlightColor: 'transparent' }}
    >
      <span
        className="kp-face relative w-[clamp(54px,8.2dvh,70px)] h-[clamp(54px,8.2dvh,70px)] [@media(max-height:620px)]:w-[46px] [@media(max-height:620px)]:h-[46px] rounded-full flex items-center justify-center text-[30px] [@media(max-height:620px)]:text-[26px] font-semibold"
        data-pressed={pressed || undefined}
      >
        {ripple > 0 && <span key={ripple} className="kp-ripple" aria-hidden="true" />}
        {k === 'back' ? <Delete className="w-7 h-7 stroke-[1.8]" /> : k}
      </span>
    </button>
  );
};

/** Reusable Signature Purple Keypad from Reference Design */
const PurpleKeypad: React.FC<{
  onDigit: (d: string) => void;
  onBackspace: () => void;
  disabled?: boolean;
  ctaLabel?: string;
  ctaDisabled?: boolean;
  onCta?: () => void;
}> = ({ onDigit, onBackspace, disabled, ctaLabel, ctaDisabled, onCta }) => {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];
  return (
    <div className={`sticky bottom-0 z-10 w-full mt-auto ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
      <div
        className={`relative grid grid-cols-3 rounded-[34px] px-4 pt-7 [@media(max-height:700px)]:pt-5 [@media(max-height:620px)]:pt-4 ${ctaLabel ? 'kp-pad-cta' : 'kp-pad'}`}
        // Bottom room for the button plus the iPhone home indicator: .kp-pad-cta / .kp-pad in index.css.
        style={{ backgroundColor: 'var(--keypad)' }}
      >
        {/* Top inverted notch */}
        <div
          className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-[70px] h-[26px] rounded-b-[35px] flex items-start justify-center pt-1"
          style={{ backgroundColor: 'var(--sheet)', color: 'var(--keypad)' }}
        >
          <ChevronDown className="w-[18px] h-[18px] stroke-[2.2]" />
        </div>

        {keys.map((k) =>
          k === '.' ? (
            <div key={k} aria-hidden="true" />
          ) : (
            <KeypadKey key={k} k={k} onPress={() => (k === 'back' ? onBackspace() : onDigit(k))} />
          )
        )}

        {ctaLabel && onCta && (
          <div className="absolute left-5 right-5" style={{ bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))' }}>
            <button
              type="button"
              disabled={ctaDisabled}
              onClick={onCta}
              className="tap w-full h-[58px] [@media(max-height:620px)]:h-[50px] rounded-[18px] text-[17px] font-bold flex items-center justify-center disabled:opacity-45"
              style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
            >
              {ctaLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/** Progress indicator for the create / import flow. */
const StepBar: React.FC<{ step: number; total: number; label: string }> = ({ step, total, label }) => (
  <div className="px-4 pb-1 shrink-0" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label={label}>
    <div className="flex gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--elev)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: i < step ? '100%' : '0%', backgroundColor: i === step - 1 ? 'var(--ac)' : 'var(--ac2)' }}
          />
        </div>
      ))}
    </div>
    <div className="text-[11px] font-semibold mt-1" style={{ color: 'var(--tx2)' }}>{label}</div>
  </div>
);

export const LegalShieldModal: React.FC = () => {
  const { showLegalGate, setShowLegalGate, completeLegalAndProceed } = useWallet();
  const [checks, setChecks] = useState([false, false, false, false]);
  const [hasScrolledBottom, setHasScrolledBottom] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  if (!showLegalGate) return null;
  const confirmedCount = checks.filter(Boolean).length;
  const allChecked = confirmedCount === 4;

  const toggle = (idx: number) =>
    setChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)));

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
      setHasScrolledBottom(true);
    }
  };

  const statements = [
    { short: tr('shield.s1.t'), detail: tr('shield.s1.d') },
    { short: tr('shield.s2.t'), detail: tr('shield.s2.d') },
    { short: tr('shield.s3.t'), detail: tr('shield.s3.d') },
    { short: tr('shield.s4.t'), detail: tr('shield.s4.d') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
    >
      <div className="w-full max-w-[430px] h-sheet sm:h-auto sm:max-h-sheet cru-sheet sheetin flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2 shrink-0">
          <button
            onClick={() => setShowLegalGate(false)}
            aria-label={L('Back')}
            className="tap cru-icon-btn"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-[17px] font-semibold">{tr('shield.title')}</div>
          <div className="w-11" />
        </div>

        {/* Scrollable Content with Bottom Gradient Hint (B11) */}
        <div className="relative flex-1 overflow-hidden flex flex-col">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto px-4 pt-3 pb-10 space-y-5"
          >
            <div className="space-y-2.5">
              <div
                className="w-[52px] h-[52px] rounded-[14px] flex items-center justify-center"
                style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
              >
                <ShieldCheck className="w-7 h-7 stroke-[2]" />
              </div>
              <h2 className="text-[26px] leading-[32px] font-bold tracking-[-0.02em]">
                {tr('shield.h')}
              </h2>
              <p className="text-[15px] leading-[22px]" style={{ color: 'var(--tx2)' }}>
                {tr('shield.sub')}
              </p>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent(OPEN_LEGAL_EVENT, { detail: {} }))}
                className="tap text-[13px] font-bold underline"
                style={{ color: 'var(--ac2)' }}
              >
                {tr('shield.readFull')}
              </button>
            </div>

            <div className="space-y-2.5">
              {statements.map((st, idx) => {
                const checked = checks[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={st.short}
                    onClick={() => toggle(idx)}
                    className="tap w-full cru-card p-4 flex items-start gap-3.5 text-left"
                  >
                    <div
                      className="w-[26px] h-[26px] rounded-[8px] flex items-center justify-center shrink-0 mt-0.5 transition"
                      style={
                        checked
                          ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                          : { border: '1.5px solid var(--bd2)', backgroundColor: 'transparent' }
                      }
                    >
                      {checked && <Check className="w-4 h-4 stroke-[3]" />}
                    </div>
                    <div className="space-y-1">
                      <div className="text-[14px] leading-[20px] font-medium">{st.short}</div>
                      <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                        {st.detail}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <ShieldGuide />
          </div>

          {!hasScrolledBottom && !allChecked && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 flex items-end justify-center pb-1.5"
              style={{
                background: 'linear-gradient(to top, var(--sheet) 35%, transparent)',
              }}
            >
              <span className="text-[11px] font-semibold" style={{ color: 'var(--tx2)' }}>
                {tr('shield.scroll')}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Pinned CTA (B11) */}
        <div className="px-4 pt-2 pb-6 shrink-0 space-y-2">
          <button
            disabled={!allChecked}
            onClick={completeLegalAndProceed}
            className="tap w-full h-[56px] rounded-[16px] text-[16px] font-semibold flex items-center justify-center transition disabled:opacity-45"
            style={
              allChecked
                ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                : { backgroundColor: 'var(--surf)', color: 'var(--tx2)', border: '1px solid var(--bd)' }
            }
          >
            {tr('shield.confirm')}
          </button>
          <div className="text-center text-[12px] font-medium" style={{ color: 'var(--tx2)' }}>
            {allChecked
              ? tr('shield.allDone')
              : tr('shield.progress', { n: confirmedCount })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const OnboardingVaultModal: React.FC = () => {
  const { activeModal, closeModal, hasVault, isUnlocked, setupNewVault, unlockWithPin, showToast } = useWallet();
  const [mode, setMode] = useState<'menu' | 'create' | 'verify' | 'pin' | 'import' | 'keyfile'>('menu');
  const [wordCount, setWordCount] = useState<12 | 24>(12);
  const [mnemonic, setMnemonic] = useState('');
  const [savedConfirm, setSavedConfirm] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [flow, setFlow] = useState<'create' | 'import'>('create');
  const [verifyInputs, setVerifyInputs] = useState<Record<number, string>>({});

  // A1: Secret mode: default 'password' (8+ chars) or 'pin' (6-12 digits)
  const [secretMode, setSecretMode] = useState<'password' | 'pin'>('password');
  const [unlockMode, setUnlockMode] = useState<'pin' | 'password'>(preferredUnlockMode);
  const [primaryPin, setPrimaryPin] = useState('');
  const [decoyPin, setDecoyPin] = useState('');
  // The secret is typed twice: one typo would otherwise lock the user out until they re-import the phrase.
  const [repeatPin, setRepeatPin] = useState('');
  const [confirmingPin, setConfirmingPin] = useState(false);
  const [enteringDecoy, setEnteringDecoy] = useState(false);
  const [unlockPin, setUnlockPin] = useState('');
  const [lockoutUntil, setLockoutUntil] = useState<number>(0);
  const [keyfileContent, setKeyfileContent] = useState('');
  const [keyfilePassword, setKeyfilePassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const words = useMemo(() => mnemonic.split(' ').filter(Boolean), [mnemonic]);
  // Three random distinct positions across the whole phrase, new for every phrase shown
  const verifyIndices = useMemo(() => pickVerifyIndices(words.length), [words]);

  const verifyChoices = useMemo(() => {
    const map: Record<number, string[]> = {};
    if (words.length < 12) return map;
    verifyIndices.forEach((idx) => {
      map[idx] = pickVerifyChoices(words, idx);
    });
    return map;
  }, [words, verifyIndices]);

  useEffect(() => {
    if (activeModal === 'onboarding') {
      setMode('menu');
      setPrimaryPin('');
      setRepeatPin('');
      setConfirmingPin(false);
      setDecoyPin('');
      setEnteringDecoy(false);
      setUnlockPin('');
      setUnlockMode(preferredUnlockMode());
      setError('');
    }
  }, [activeModal]);

  // Live lockout ticker
  useEffect(() => {
    if (!lockoutUntil || lockoutUntil <= Date.now()) return;
    const t = setInterval(() => {
      if (Date.now() >= lockoutUntil) {
        setLockoutUntil(0);
        setError('');
      }
    }, 1000);
    return () => clearInterval(t);
  }, [lockoutUntil]);

  // Desktop keyboard support for numeric PIN keypad mode
  useEffect(() => {
    if (activeModal !== 'onboarding') return;
    const isUnlockPinMode = hasVault && !isUnlocked && mode === 'menu' && unlockMode === 'pin';
    const isSetPinMode = mode === 'pin' && secretMode === 'pin';
    if (!isUnlockPinMode && !isSetPinMode) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        if (isUnlockPinMode) {
          setUnlockPin((p) => (p.length < 12 ? p + e.key : p));
          setError('');
        } else if (confirmingPin) {
          setRepeatPin((p) => (p.length < 12 ? p + e.key : p));
          setError('');
        } else if (enteringDecoy) {
          setDecoyPin((p) => (p.length < 12 ? p + e.key : p));
          setError('');
        } else {
          setPrimaryPin((p) => (p.length < 12 ? p + e.key : p));
          setError('');
        }
      } else if (e.key === 'Backspace') {
        if (isUnlockPinMode) setUnlockPin((p) => p.slice(0, -1));
        else if (confirmingPin) setRepeatPin((p) => p.slice(0, -1));
        else if (enteringDecoy) setDecoyPin((p) => p.slice(0, -1));
        else setPrimaryPin((p) => p.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, hasVault, isUnlocked, mode, enteringDecoy, confirmingPin, unlockMode, secretMode]);

  if (activeModal !== 'onboarding') return null;

  const handleUnlockAttempt = async (pinToTry: string) => {
    if (pinToTry.length < 4 || busy) return;
    setBusy(true);
    const res = await unlockWithPin(pinToTry);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? L('Incorrect PIN or password.'));
      if (res.lockoutUntil) setLockoutUntil(res.lockoutUntil);
      setUnlockPin('');
    } else {
      setUnlockPin('');
      setLockoutUntil(0);
    }
  };

  // === SCREEN: VAULT LOCKED (s-Vault-Locked, A1) ===
  if (hasVault && !isUnlocked && mode === 'menu') {
    const isLockedOut = lockoutUntil > Date.now();
    return (
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
        style={{ backgroundColor: 'var(--scrim)' }}
      >
        <div className="w-full max-w-[430px] h-sheet sm:h-auto sm:max-h-sheet cru-sheet sheetin flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-3.5">
            <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setMode('import')}
              className="tap text-[12px] font-semibold px-3 py-1.5 rounded-xl"
              style={{ color: 'var(--tx2)', backgroundColor: 'var(--surf)' }}
            >
              {L('Restore wallet')}
            </button>
          </div>

          <div className="text-center px-4 pt-4 [@media(max-height:700px)]:pt-1 pb-3 space-y-3 [@media(max-height:620px)]:space-y-2">
            <div
              className="w-[64px] h-[64px] mx-auto rounded-[20px] flex items-center justify-center [@media(max-height:700px)]:hidden"
              style={{ backgroundColor: 'var(--surf)' }}
            >
              <Lock className="w-7 h-7 stroke-[1.8]" />
            </div>
            <div>
              <h2 className="text-[26px] [@media(max-height:700px)]:text-[22px] font-bold tracking-[-0.02em]">{L('Vault Locked')}</h2>
              <p className="text-[14px] mt-0.5 [@media(max-height:620px)]:hidden" style={{ color: 'var(--tx2)' }}>
                {L('Enter your PIN or password to unlock')}
              </p>
            </div>

            {/* Toggle PIN Keypad vs Password Input */}
            <div className="inline-flex p-1 rounded-[12px]" style={{ backgroundColor: 'var(--surf)' }}>
              <button
                type="button"
                onClick={() => {
                  setUnlockMode('pin');
                  setUnlockPin('');
                }}
                className="px-3.5 py-1.5 rounded-[10px] text-[12px] font-semibold"
                style={
                  unlockMode === 'pin'
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { color: 'var(--tx2)' }
                }
              >
                {L('PIN Keypad')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnlockMode('password');
                  setUnlockPin('');
                }}
                className="px-3.5 py-1.5 rounded-[10px] text-[12px] font-semibold"
                style={
                  unlockMode === 'password'
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { color: 'var(--tx2)' }
                }
              >
                {L('Password')}
              </button>
            </div>

            {unlockMode === 'pin' ? (
              <div className="flex gap-2.5 justify-center pt-2 flex-wrap">
                {Array.from({ length: Math.max(6, Math.min(12, unlockPin.length || 6)) }).map((_, i) => {
                  const filled = i < unlockPin.length;
                  return (
                    <div
                      key={i}
                      className={`w-4 h-4 rounded-full transition-all ${filled ? 'pin-dot-on' : ''}`}
                      style={
                        error && !filled
                          ? { backgroundColor: 'var(--bad)' }
                          : filled
                          ? { backgroundColor: 'var(--ac)', boxShadow: 'inset 0 0 0 2px var(--ac2)' }
                          : { border: '2px solid var(--bd2)' }
                      }
                    />
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 pt-2 text-left">
                <input
                  type="password"
                  value={unlockPin}
                  disabled={isLockedOut}
                  onChange={(e) => {
                    setUnlockPin(e.target.value);
                    setError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && unlockPin.length >= 4) handleUnlockAttempt(unlockPin);
                  }}
                  placeholder={L('Enter vault password')}
                  className="w-full cru-input px-4 h-12 text-[15px]"
                />
                <button
                  type="button"
                  disabled={busy || isLockedOut || unlockPin.length < 4}
                  onClick={() => handleUnlockAttempt(unlockPin)}
                  className="tap w-full h-[52px] cru-btn-primary text-[15px] disabled:opacity-45"
                >
                  {busy ? L('Decrypting vault...') : L('Unlock')}
                </button>
              </div>
            )}

            {error && (
              <div>
                <span
                  className="inline-flex items-center px-3 py-1 rounded-lg text-[12px] font-semibold"
                  style={{
                    color: 'var(--bad)',
                    backgroundColor: 'color-mix(in srgb, var(--bad) 14%, transparent)',
                  }}
                >
                  {error}
                </span>
              </div>
            )}
          </div>

          {unlockMode === 'pin' && (
            <PurpleKeypad
              disabled={isLockedOut}
              onDigit={(d) => {
                setError('');
                setUnlockPin((prev) => (prev.length < 12 ? prev + d : prev));
              }}
              onBackspace={() => setUnlockPin((prev) => prev.slice(0, -1))}
              ctaLabel={busy ? L('Decrypting vault...') : L('Unlock')}
              ctaDisabled={busy || isLockedOut || unlockPin.length < 4}
              onCta={() => handleUnlockAttempt(unlockPin)}
            />
          )}
        </div>
      </div>
    );
  }

  const startCreate = (count: 12 | 24) => {
    setWordCount(count);
    setFlow('create');
    setMnemonic(createNewMnemonic(count));
    setVerifyInputs({});
    setSavedConfirm(false);
    setError('');
    setMode('create');
  };

  const handleBack = () => {
    setError('');
    if (mode === 'menu') closeModal();
    else if (mode === 'create' || mode === 'import' || mode === 'keyfile') setMode('menu');
    else if (mode === 'verify') setMode('create');
    else if (mode === 'pin' && confirmingPin) {
      // Back from "Repeat your PIN" returns to choosing it.
      setConfirmingPin(false);
      setRepeatPin('');
    } else if (mode === 'pin') setMode(verifyInputs[verifyIndices[0]] ? 'verify' : 'menu');
  };

  const headerTitle: Record<typeof mode, string> = {
    menu: L('Your wallet'),
    create: L('Recovery phrase'),
    verify: L('Verify'),
    pin: L('Vault security'),
    import: L('Import phrase'),
    keyfile: L('Import keyfile'),
  };

  const activeSecret = confirmingPin ? repeatPin : enteringDecoy ? decoyPin : primaryPin;
  const strength = evaluateSecretStrength(primaryPin, secretMode);
  const minRequired = secretMode === 'password' ? 8 : 6;
  // A Weak secret (123456, password, a birthday...) cannot protect the vault, so it is refused.
  const secretOk = !busy && primaryPin.length >= minRequired && strength.score > 0;
  const canSubmitSecret =
    secretMode === 'password'
      ? secretOk && repeatPin === primaryPin
      : secretOk && (!confirmingPin || repeatPin.length === primaryPin.length);
  const passwordMismatch = secretMode === 'password' && repeatPin.length > 0 && !primaryPin.startsWith(repeatPin);

  const strengthColor =
    strength.score === 0
      ? 'var(--bad)'
      : strength.score === 1
      ? 'var(--warn)'
      : 'var(--ok)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
    >
      <div className="w-full max-w-[430px] h-sheet sm:h-auto sm:max-h-sheet cru-sheet sheetin flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2 shrink-0">
          <button onClick={handleBack} aria-label={L('Back')} className="tap cru-icon-btn">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-[17px] font-semibold">{headerTitle[mode]}</div>
          <div className="w-11" />
        </div>

        {(mode === 'create' || mode === 'verify' || mode === 'pin') && (
          <StepBar
            step={flow === 'import' ? 2 : mode === 'create' ? 1 : mode === 'verify' ? 2 : 3}
            total={flow === 'import' ? 2 : 3}
            label={
              flow === 'import'
                ? L('Step {n} of {total} · Secure it', { n: 2, total: 2 })
                : mode === 'create'
                ? L('Step {n} of {total} · Write it down', { n: 1, total: 3 })
                : mode === 'verify'
                ? L('Step {n} of {total} · Check it', { n: 2, total: 3 })
                : L('Step {n} of {total} · Secure it', { n: 3, total: 3 })
            }
          />
        )}

        {/* === MODE: MENU (s-Create-Wallet) === */}
        {mode === 'menu' && (
          <div className="flex-1 overflow-y-auto px-4 pt-3 pb-6 space-y-5">
            <div>
              <h2 className="text-[28px] leading-[34px] font-bold tracking-[-0.02em]">
                {L('Create or import')}
              </h2>
              <p className="text-[15px] leading-[22px] mt-1.5" style={{ color: 'var(--tx2)' }}>
                {L('Your keys stay on this device. Always.')}
              </p>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  title: L('Create 12 words'),
                  sub: L('Recommended · standard strength'),
                  icon: Plus,
                  onClick: () => startCreate(12),
                },
                {
                  title: L('Create 24 words'),
                  sub: L('Maximum strength · 256-bit entropy'),
                  icon: ShieldCheck,
                  onClick: () => startCreate(24),
                },
                {
                  title: L('Import phrase'),
                  sub: L('Use an existing 12 or 24 word phrase'),
                  icon: KeyRound,
                  onClick: () => {
                    setError('');
                    setFlow('import');
                    setMode('import');
                  },
                },
                {
                  title: L('Import .cruoto backup file'),
                  sub: L('Encrypted AES-256 backup file'),
                  icon: FileText,
                  onClick: () => {
                    setError('');
                    setFlow('import');
                    setMode('keyfile');
                  },
                },
              ].map((item) => (
                <button
                  key={item.title}
                  onClick={item.onClick}
                  className="tap w-full cru-card p-4 flex items-center gap-3.5 text-left"
                >
                  <div
                    className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                  >
                    <item.icon className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[16px] font-semibold">{item.title}</div>
                    <div className="text-[13px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                      {item.sub}
                    </div>
                  </div>
                  <ChevronRight className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--tx2)' }} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* === MODE: CREATE (s-Recovery-Phrase) === */}
        {mode === 'create' && (
          <>
            <div className="flex-1 overflow-y-auto px-4 pt-1 pb-3 space-y-3">
              <h2 className="text-[22px] leading-[28px] font-bold tracking-[-0.02em] anim-pop">
                {tr('mn.write', { n: wordCount })}
              </h2>

              <div
                role="alert"
                className="p-3.5 rounded-[18px] space-y-2 anim-pop"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bad) 14%, var(--surf))',
                  border: '2px solid var(--bad)',
                }}
              >
                <div className="flex items-center gap-2 text-[15px] font-bold" style={{ color: 'var(--bad)' }}>
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  {tr('mn.warnTitle')}
                </div>
                <ul className="space-y-1.5 text-[13px] leading-[19px] font-medium list-disc pl-5" style={{ color: 'var(--bad)' }}>
                  <li>{tr('mn.warn1')}</li>
                  <li>{tr('mn.warn2')}</li>
                  <li>{tr('mn.warn3')}</li>
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {words.map((w, i) => (
                  <div
                    key={i}
                    className="chip-in flex items-center gap-1.5 px-2.5 py-2.5 rounded-[12px] text-[14px] font-semibold min-w-0"
                    style={{ backgroundColor: 'var(--surf)', animationDelay: `${Math.min(i, 24) * 25}ms` }}
                  >
                    <span className="text-[11px] font-medium w-4 shrink-0 tabular-nums" style={{ color: 'var(--tx2)' }}>
                      {i + 1}
                    </span>
                    <span className="truncate">{w}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => {
                  copyWithToast(mnemonic, L('Recovery phrase copied — clear clipboard after backup.'), L('Could not copy'), showToast);
                }}
                className="tap w-full h-12 cru-btn-outline text-[15px] flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" /> {L('Copy phrase')}
              </button>
            </div>

            <div className="px-4 pt-2 pb-6 shrink-0">
              <label
                className="flex items-start gap-3 mb-3 text-[13px] leading-[18px] font-semibold cursor-pointer"
                style={{ color: 'var(--tx)' }}
              >
                <input
                  type="checkbox"
                  checked={savedConfirm}
                  onChange={(e) => setSavedConfirm(e.target.checked)}
                  className="mt-0.5 w-5 h-5 shrink-0"
                  style={{ accentColor: 'var(--bad)' }}
                />
                <span>{tr('mn.confirm')}</span>
              </label>
              <button
                disabled={!savedConfirm}
                onClick={() => setMode('verify')}
                className="tap w-full h-[56px] cru-btn-primary text-[16px] disabled:opacity-40"
              >
                {L('I saved it')}
              </button>
            </div>
          </>
        )}

        {/* === MODE: VERIFY (s-Verify-Phrase) === */}
        {mode === 'verify' && (
          <>
            <div className="flex-1 overflow-y-auto px-4 pt-2 pb-4 space-y-4">
              <div>
                <h2 className="text-[26px] leading-[32px] font-bold tracking-[-0.02em]">
                  {L('Confirm 3 random words')}
                </h2>
                <p className="text-[14px] mt-1" style={{ color: 'var(--tx2)' }}>
                  {L('Pick the right word for each number from your written copy.')}
                </p>
              </div>

              <div className="space-y-3">
                {verifyIndices.map((idx, n) => (
                  <div key={idx} className="cru-card chip-in p-4 space-y-3" style={{ animationDelay: `${n * 80}ms` }}>
                    <div className="flex items-center gap-2 text-[15px] font-semibold">
                      <span className="w-7 h-7 rounded-[9px] inline-flex items-center justify-center text-[13px] tabular-nums" style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}>{idx + 1}</span>
                      {L('Word #{n}', { n: idx + 1 })}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(verifyChoices[idx] ?? []).map((choice) => {
                        const selected = verifyInputs[idx] === choice;
                        return (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => {
                              setVerifyInputs((p) => ({ ...p, [idx]: choice }));
                              setError('');
                            }}
                            className="tap px-3.5 h-9 rounded-[12px] text-[13px] font-semibold transition"
                            style={
                              selected
                                ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                                : { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                            }
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {error && (
                <div className="text-[13px] font-semibold text-center" style={{ color: 'var(--bad)' }}>
                  {error}
                </div>
              )}
            </div>

            <div className="px-4 pt-2 pb-6 shrink-0">
              <button
                disabled={verifyIndices.some((idx) => !verifyInputs[idx])}
                onClick={() => {
                  const ok = verifyIndices.every((idx) => verifyInputs[idx] === words[idx]);
                  if (!ok) {
                    setError(L('One or more words do not match. Check your backup.'));
                    return;
                  }
                  setError('');
                  setMode('pin');
                }}
                className="tap w-full h-[56px] cru-btn-primary text-[16px] disabled:opacity-40"
              >
                {L('Verify')}
              </button>
            </div>
          </>
        )}

        {/* === MODE: IMPORT PHRASE === */}
        {mode === 'import' && (
          <>
            <div className="flex-1 overflow-y-auto px-4 pt-2 pb-4 space-y-4">
              <div>
                <h2 className="text-[26px] leading-[32px] font-bold tracking-[-0.02em]">
                  {L('Enter recovery phrase')}
                </h2>
                <p className="text-[14px] mt-1" style={{ color: 'var(--tx2)' }}>
                  {L('Paste your 12 or 24 BIP-39 English words separated by spaces.')}
                </p>
              </div>
              <textarea
                rows={5}
                value={importInput}
                onChange={(e) => {
                  setImportInput(e.target.value);
                  setError('');
                }}
                placeholder={L('canyon bright orbit velvet...')}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                data-gramm="false"
                className="w-full cru-input p-4 text-[14px]"
              />
              {error && (
                <div className="text-[13px] font-semibold" style={{ color: 'var(--bad)' }}>
                  {error}
                </div>
              )}
            </div>
            <div className="px-4 pt-2 pb-6 shrink-0">
              <button
                onClick={async () => {
                  const res = await parseImportPhrase(importInput);
                  if (!res.ok) {
                    setError(res.message);
                    return;
                  }
                  setError('');
                  setMnemonic(res.phrase);
                  // Drop the keyfile password from memory as soon as the file is open.
                  setKeyfilePassword('');
                  setMode('pin');
                }}
                className="tap w-full h-[56px] cru-btn-primary text-[16px]"
              >
                {L('Validate & Set Security')}
              </button>
            </div>
          </>
        )}

        {/* === MODE: IMPORT KEYFILE === */}
        {mode === 'keyfile' && (
          <>
            <div className="flex-1 overflow-y-auto px-4 pt-2 pb-4 space-y-4">
              <div>
                <h2 className="text-[26px] leading-[32px] font-bold tracking-[-0.02em]">
                  {L('Import .cruoto backup')}
                </h2>
                <p className="text-[14px] mt-1" style={{ color: 'var(--tx2)' }}>
                  {L('Select your encrypted AES-256-GCM cold-backup keyfile and enter its password.')}
                </p>
              </div>
              <div className="cru-card p-4 space-y-3">
                <input
                  type="file"
                  accept=".cruoto,.json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => setKeyfileContent(String(reader.result ?? ''));
                    reader.readAsText(f);
                  }}
                  className="w-full text-[13px]"
                />
                <textarea
                  value={keyfileContent}
                  onChange={(e) => {
                    setKeyfileContent(e.target.value);
                    setError('');
                  }}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  placeholder={L('…or paste the backup text here')}
                  className="w-full cru-input px-3.5 py-2.5 text-[12px] font-mono h-24 resize-none"
                />
                <input
                  type="password"
                  value={keyfilePassword}
                  onChange={(e) => setKeyfilePassword(e.target.value)}
                  placeholder={L('Keyfile decryption password')}
                  className="w-full cru-input px-3.5 h-12 text-[14px]"
                />
              </div>
              {error && (
                <div className="text-[13px] font-semibold" style={{ color: 'var(--bad)' }}>
                  {error}
                </div>
              )}
            </div>
            <div className="px-4 pt-2 pb-6 shrink-0">
              <button
                onClick={async () => {
                  setBusy(true);
                  const res = await openKeyfile(keyfileContent, keyfilePassword);
                  setBusy(false);
                  if (!res.ok) {
                    setError(res.message);
                    return;
                  }
                  setError('');
                  setMnemonic(res.phrase);
                  // Drop the keyfile password from memory as soon as the file is open.
                  setKeyfilePassword('');
                  setMode('pin');
                }}
                className="tap w-full h-[56px] cru-btn-primary text-[16px]"
              >
                {busy ? L('Decrypting vault...') : L('Decrypt & Set Security')}
              </button>
            </div>
          </>
        )}

        {/* === MODE: SET PASSWORD OR PIN (s-Set-PIN, A1) === */}
        {mode === 'pin' && (
          <div className="flex-1 flex flex-col justify-between overflow-y-auto">
            <div className="px-4 pt-2 pb-3 space-y-3 [@media(max-height:620px)]:space-y-2">
              <div className="text-center">
                <h2 className="text-[24px] [@media(max-height:620px)]:text-[20px] font-bold tracking-[-0.02em]">
                  {confirmingPin
                    ? L('Repeat your PIN')
                    : enteringDecoy
                    ? L('Choose a decoy secret')
                    : secretMode === 'password'
                    ? L('Set a vault password')
                    : L('Choose your primary PIN')}
                </h2>
                <p className="text-[13px] mt-1 [@media(max-height:620px)]:hidden" style={{ color: 'var(--tx2)' }}>
                  {secretMode === 'password'
                    ? L('Recommended · 8+ characters')
                    : L('6–12 digits (8+ recommended)')}
                </p>
              </div>

              {/* Password vs Numeric PIN mode switcher */}
              <div className="flex justify-center">
                <div className="inline-flex p-1 rounded-[12px]" style={{ backgroundColor: 'var(--surf)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSecretMode('password');
                      setPrimaryPin('');
      setRepeatPin('');
      setConfirmingPin(false);
                      setDecoyPin('');
                      setEnteringDecoy(false);
                      setError('');
                    }}
                    className="px-3.5 max-[359px]:px-2.5 py-1.5 rounded-[10px] text-[12px] max-[359px]:text-[11px] font-semibold whitespace-nowrap"
                    style={
                      secretMode === 'password'
                        ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                        : { color: 'var(--tx2)' }
                    }
                  >
                    {L('Password (Recommended)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSecretMode('pin');
                      setPrimaryPin('');
      setRepeatPin('');
      setConfirmingPin(false);
                      setDecoyPin('');
                      setEnteringDecoy(false);
                      setError('');
                    }}
                    className="px-3.5 max-[359px]:px-2.5 py-1.5 rounded-[10px] text-[12px] max-[359px]:text-[11px] font-semibold whitespace-nowrap"
                    style={
                      secretMode === 'pin'
                        ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                        : { color: 'var(--tx2)' }
                    }
                  >
                    {L('PIN (6–12 digits)')}
                  </button>
                </div>
              </div>

              {secretMode === 'password' ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
                      {L('Primary Vault Password (min 8 chars)')}
                    </label>
                    <input
                      type="password"
                      value={primaryPin}
                      onChange={(e) => {
                        setPrimaryPin(e.target.value);
                        setError('');
                      }}
                      placeholder={L('Enter a strong password...')}
                      className="w-full cru-input px-3.5 h-12 text-[15px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
                      {L('Repeat the password')}
                    </label>
                    <input
                      type="password"
                      value={repeatPin}
                      onChange={(e) => {
                        setRepeatPin(e.target.value);
                        setError('');
                      }}
                      placeholder={L('Type it once more')}
                      className="w-full cru-input px-3.5 h-12 text-[15px]"
                      style={passwordMismatch ? { boxShadow: 'inset 0 0 0 2px var(--bad)' } : undefined}
                    />
                    {passwordMismatch && (
                      <div className="text-[12px] font-semibold" style={{ color: 'var(--bad)' }}>
                        {L('The passwords do not match.')}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
                      {L('Optional Decoy Password (isolated duress vault)')}
                    </label>
                    <input
                      type="password"
                      value={decoyPin}
                      onChange={(e) => {
                        setDecoyPin(e.target.value);
                        setError('');
                      }}
                      placeholder={L('Leave empty if not needed')}
                      className="w-full cru-input px-3.5 h-11 text-[14px]"
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-3">
                  <div className="flex gap-2.5 justify-center pt-1 flex-wrap">
                    {Array.from({ length: Math.max(8, Math.min(12, activeSecret.length || 8)) }).map((_, i) => {
                      const filled = i < activeSecret.length;
                      return (
                        <div
                          key={i}
                          className={`w-4 h-4 rounded-full transition-all ${filled ? 'pin-dot-on' : ''}`}
                          style={
                            filled
                              ? { backgroundColor: enteringDecoy ? 'var(--ac2)' : 'var(--ac)', boxShadow: 'inset 0 0 0 2px var(--ac2)' }
                              : { border: '2px solid var(--bd2)' }
                          }
                        />
                      );
                    })}
                  </div>
                  {confirmingPin ? (
                    <p className="text-[13px]" style={{ color: 'var(--tx2)' }}>
                      {L('Enter the same {n} digits again.', { n: primaryPin.length })}
                    </p>
                  ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEnteringDecoy((v) => !v);
                      setError('');
                    }}
                    className="tap inline-flex items-center gap-2 h-9 px-3.5 rounded-[12px] text-[12px] font-semibold"
                    style={{
                      backgroundColor: enteringDecoy ? 'var(--t3)' : 'var(--surf)',
                      color: enteringDecoy ? 'var(--ac2)' : 'var(--tx)',
                    }}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {enteringDecoy
                      ? L('Back to Primary PIN ({n} digits)', { n: primaryPin.length })
                      : decoyPin.length >= 6
                      ? L('Decoy PIN set ({n} digits)', { n: decoyPin.length })
                      : L('Add Decoy PIN (optional)')}
                  </button>
                  )}
                </div>
              )}

              {/* Strength Meter (A1) */}
              {primaryPin.length > 0 && (
                <div className="cru-card p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span style={{ color: 'var(--tx2)' }}>{L('Strength')}</span>
                    <span className="font-bold" style={{ color: strengthColor }}>
                      {strengthLabel(strength.label)}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3].map((lvl) => (
                      <div
                        key={lvl}
                        className="h-1.5 rounded-full"
                        style={{
                          backgroundColor: lvl <= strength.score ? strengthColor : 'var(--elev)',
                        }}
                      />
                    ))}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                    {strength.hint}
                  </div>
                </div>
              )}

              {/* Honest Offline Brute-Force Disclosure (A1) */}
              <div className="text-[11px] leading-[16px] px-1" style={{ color: 'var(--tx2)' }}>
                {L('Anyone who copies the encrypted vault from this device can attempt offline brute-force. A long password is much safer than a short PIN.')}
              </div>

              {error && (
                <div className="text-[12px] font-semibold text-center" style={{ color: 'var(--bad)' }}>
                  {error}
                </div>
              )}
            </div>

            {secretMode === 'password' ? (
              <div className="px-4 pt-2 pb-6 shrink-0">
                <button
                  type="button"
                  disabled={!canSubmitSecret}
                  onClick={async () => {
                    if (decoyPin && decoyPin.length < 6) {
                      setError(L('Decoy password must be at least 6 characters (or leave empty).'));
                      return;
                    }
                    if (decoyPin && decoyPin === primaryPin) {
                      setError(L('Decoy password must differ from Primary password.'));
                      return;
                    }
                    if (repeatPin !== primaryPin) {
                      setError(L('The passwords do not match.'));
                      return;
                    }
                    setBusy(true);
                    rememberSecretKind(primaryPin);
                  await setupNewVault(mnemonic, primaryPin, decoyPin || undefined);
                    setBusy(false);
                  }}
                  className="tap w-full h-[54px] cru-btn-primary text-[16px] disabled:opacity-40"
                >
                  {busy ? L('Encrypting the vault...') : L('Encrypt and continue')}
                </button>
              </div>
            ) : (
              <PurpleKeypad
                onDigit={(d) => {
                  setError('');
                  if (confirmingPin) {
                    setRepeatPin((p) => (p.length < 12 ? p + d : p));
                  } else if (enteringDecoy) {
                    setDecoyPin((p) => (p.length < 12 ? p + d : p));
                  } else {
                    setPrimaryPin((p) => (p.length < 12 ? p + d : p));
                  }
                }}
                onBackspace={() => {
                  if (confirmingPin) setRepeatPin((p) => p.slice(0, -1));
                  else if (enteringDecoy) setDecoyPin((p) => p.slice(0, -1));
                  else setPrimaryPin((p) => p.slice(0, -1));
                }}
                ctaLabel={busy ? L('Encrypting AES-256 Vault...') : L('Continue')}
                ctaDisabled={!canSubmitSecret}
                onCta={async () => {
                  if (decoyPin && decoyPin.length < 6) {
                    setError(L('Decoy PIN must be 6–12 digits (or leave empty).'));
                    return;
                  }
                  if (decoyPin && decoyPin === primaryPin) {
                    setError(L('Decoy PIN must be different from Primary PIN.'));
                    return;
                  }
                  if (!confirmingPin) {
                    setEnteringDecoy(false);
                    setRepeatPin('');
                    setConfirmingPin(true);
                    return;
                  }
                  if (repeatPin !== primaryPin) {
                    setError(L('The PINs do not match. Enter it again.'));
                    setRepeatPin('');
                    return;
                  }
                  setBusy(true);
                  rememberSecretKind(primaryPin);
                  await setupNewVault(mnemonic, primaryPin, decoyPin || undefined);
                  setBusy(false);
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
