import { useCallback, useEffect, useState } from 'react';
import type { DerivedAccount, EncryptedVaultBlob } from '../types/wallet';
import {
  buildEncryptedVault,
  deriveMultiChainAccount,
  unlockVaultWithPin,
} from '../services/cryptoCore';
import { playVipCoinSound } from '../services/soundAndExport';
import { L } from '../i18n';
import { setTonScheme, tonKeys } from '../services/chains/tonKeys';
import { fetchTonBalanceWithFailover } from '../services/rpc/ton';
import { readPersistedJson } from './usePersistedState';

const AUTO_LOCK_MS = 5 * 60 * 1000;
const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCKOUT_SCHEDULE_MS = [30_000, 120_000, 600_000, 3_600_000];

export const VAULT_STORAGE_KEY = 'cruoto_vault_v1';
const PIN_GUARD_KEY = 'cruoto_pin_guard_v1';
const ACCOUNTS_META_KEY = 'cruoto_accounts_meta_v1';

interface PinGuardState {
  failedAttempts: number;
  lockoutLevel: number;
  lockoutUntil: number;
}

function loadPinGuard(): PinGuardState {
  const parsed = readPersistedJson<Partial<PinGuardState>>(PIN_GUARD_KEY, {});
  return {
    failedAttempts: Number(parsed.failedAttempts) || 0,
    lockoutLevel: Number(parsed.lockoutLevel) || 0,
    lockoutUntil: Number(parsed.lockoutUntil) || 0,
  };
}

function savePinGuard(state: PinGuardState): void {
  try {
    localStorage.setItem(PIN_GUARD_KEY, JSON.stringify(state));
  } catch {
    // Ignore in restricted/private mode
  }
}

export function useVault(params: {
  soundEnabled: boolean;
  showToast: (msg: string) => void;
  onVaultCreated?: () => void;
  onUnlocked?: () => void;
}) {
  const { soundEnabled, showToast, onVaultCreated, onUnlocked } = params;

  const [vaultBlob, setVaultBlob] = useState<EncryptedVaultBlob | null>(() =>
    readPersistedJson<EncryptedVaultBlob | null>(VAULT_STORAGE_KEY, null)
  );
  const [sessionMnemonic, setSessionMnemonic] = useState<string | null>(null);
  const [isDecoySession, setIsDecoySession] = useState(false);
  const [weakPinWarning, setWeakPinWarning] = useState(false);
  const [accounts, setAccounts] = useState<DerivedAccount[]>(() =>
    readPersistedJson<DerivedAccount[]>(ACCOUNTS_META_KEY, [])
  );
  const [activeAccountIndex, setActiveAccountIndex] = useState(0);

  const hasVault = Boolean(vaultBlob);
  const isUnlocked = Boolean(sessionMnemonic);
  const activeAccount = accounts[activeAccountIndex] ?? null;

  // Persist non-decoy account labels/addresses
  useEffect(() => {
    if (isUnlocked && !isDecoySession && accounts.length > 0 && !accounts[0]?.isDecoy) {
      try {
        localStorage.setItem(ACCOUNTS_META_KEY, JSON.stringify(accounts));
      } catch {
        // Ignore
      }
    }
  }, [accounts, isDecoySession, isUnlocked]);

  // 5-Minute Inactivity Auto-Lock
  useEffect(() => {
    if (!isUnlocked) return;
    let timer = setTimeout(() => {
      setSessionMnemonic(null);
      setIsDecoySession(false);
      showToast(L('Auto-locked vault after 5 minutes of inactivity.'));
    }, AUTO_LOCK_MS);

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setSessionMnemonic(null);
        setIsDecoySession(false);
        showToast(L('Auto-locked vault after 5 minutes of inactivity.'));
}, AUTO_LOCK_MS);
    };

    window.addEventListener('pointerdown', resetTimer, { passive: true });
    window.addEventListener('keydown', resetTimer, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('keydown', resetTimer);
    };
  }, [isUnlocked, showToast]);

  const setupNewVault = useCallback(
    async (mnemonic: string, pin: string, decoyPin?: string) => {
      const blob = await buildEncryptedVault(mnemonic, pin, decoyPin);
      // New and imported vaults use the documented TON scheme, unless the phrase already holds TON on
      // the address older Cruoto versions derived; then that address is kept so the funds stay visible.
      setTonScheme('standard');
      try {
        const legacy = await tonKeys(mnemonic, 0, 'legacy');
        const legacyBalance = await fetchTonBalanceWithFailover(
          legacy.wallet.address.toString({ bounceable: false, urlSafe: true })
        );
        if (legacyBalance > 0) setTonScheme('legacy');
      } catch {
        // offline: keep the documented scheme
      }
      const mainAcc = await deriveMultiChainAccount(mnemonic, 0, 'Main Account', false);
      // Explicit vault write with dedicated error handling (D24)
      try {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(blob));
      } catch {
        showToast(L('Storage is full: could not save the encrypted vault.'));
        return;
      }
      savePinGuard({ failedAttempts: 0, lockoutLevel: 0, lockoutUntil: 0 });
      setVaultBlob(blob);
      setSessionMnemonic(mnemonic);
      setIsDecoySession(false);
      setWeakPinWarning(pin.length < 8);
      setAccounts([mainAcc]);
      setActiveAccountIndex(0);
      playVipCoinSound(soundEnabled);
      onVaultCreated?.();
      showToast(L('Self-custodial vault created on this device.'));
    },
    [soundEnabled, showToast, onVaultCreated]
  );

  const changeVaultPin = useCallback(
    async (newPin: string, newDecoyPin?: string): Promise<boolean> => {
      if (!sessionMnemonic || isDecoySession) return false;
      const blob = await buildEncryptedVault(sessionMnemonic, newPin, newDecoyPin);
      try {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(blob));
      } catch {
        showToast(L('Storage is full: could not update the vault PIN.'));
        return false;
      }
      savePinGuard({ failedAttempts: 0, lockoutLevel: 0, lockoutUntil: 0 });
      setVaultBlob(blob);
      setWeakPinWarning(newPin.length < 8);
      showToast(L('Vault encryption updated with stronger credentials.'));
      return true;
    },
    [sessionMnemonic, isDecoySession, showToast]
  );

  const unlockWithPin = useCallback(
    async (pin: string): Promise<{ ok: boolean; error?: string; lockoutUntil?: number }> => {
      if (!vaultBlob) return { ok: false, error: L('No local vault found.') };
      const guard = loadPinGuard();
      const now = Date.now();
      if (now < guard.lockoutUntil) {
        const secs = Math.ceil((guard.lockoutUntil - now) / 1000);
        const mins = Math.floor(secs / 60);
        const rem = secs % 60;
        const waitText = mins > 0 ? L('{m} min {s} s', { m: mins, s: rem }) : L('{s} s', { s: secs });
        return {
          ok: false,
          error: L('Too many attempts. Try again in {time}.', { time: waitText }),
          lockoutUntil: guard.lockoutUntil,
        };
      }

      const res = await unlockVaultWithPin(vaultBlob, pin);
      if (!res) {
        const nextAttempts = guard.failedAttempts + 1;
        if (nextAttempts >= MAX_PIN_ATTEMPTS) {
          const scheduleIdx = Math.min(guard.lockoutLevel, PIN_LOCKOUT_SCHEDULE_MS.length - 1);
          const delayMs = PIN_LOCKOUT_SCHEDULE_MS[scheduleIdx];
          const until = Date.now() + delayMs;
          savePinGuard({
            failedAttempts: 0,
            lockoutLevel: guard.lockoutLevel + 1,
            lockoutUntil: until,
          });
          const label =
            delayMs >= 3_600_000
              ? L('1 hour')
              : delayMs >= 60_000
              ? L('{n} min', { n: Math.round(delayMs / 60_000) })
              : L('{s} s', { s: Math.round(delayMs / 1000) });
          return {
            ok: false,
            error: L('Too many failed attempts. Locked for {time}.', { time: label }),
            lockoutUntil: until,
          };
        }
        savePinGuard({ ...guard, failedAttempts: nextAttempts });
        return {
          ok: false,
          error: L('Incorrect PIN or password ({n} attempts left).', { n: MAX_PIN_ATTEMPTS - nextAttempts }),
        };
      }

      savePinGuard({ failedAttempts: 0, lockoutLevel: 0, lockoutUntil: 0 });
      setSessionMnemonic(res.mnemonic);
      setIsDecoySession(res.isDecoy);
      setWeakPinWarning(!res.isDecoy && pin.length < 8);
      if (res.isDecoy) {
        const decoyAcc = await deriveMultiChainAccount(res.mnemonic, 0, 'Main Account', true);
        setAccounts([decoyAcc]);
        setActiveAccountIndex(0);
      } else {
        const savedMeta = readPersistedJson<DerivedAccount[]>(ACCOUNTS_META_KEY, []);
        const names = savedMeta.length > 0 ? savedMeta.map((a) => a.name) : ['Main Account'];
        const restored = await Promise.all(
          names.map((name, idx) => deriveMultiChainAccount(res.mnemonic, idx, name, false))
        );
        setAccounts(restored);
        setActiveAccountIndex(0);
      }
      onUnlocked?.();
      return { ok: true };
    },
    [vaultBlob, onUnlocked]
  );

  const lockWallet = useCallback(() => {
    setSessionMnemonic(null);
    setIsDecoySession(false);
    setWeakPinWarning(false);
    showToast(L('Vault locked and encrypted on this device.'));
  }, [showToast]);

  const dismissWeakPinWarning = useCallback(() => setWeakPinWarning(false), []);

  const createSubAccount = useCallback(
    async (name: string) => {
      if (!sessionMnemonic) return;
      const nextIdx = accounts.length;
      const acc = await deriveMultiChainAccount(
        sessionMnemonic,
        nextIdx,
        name || `Account ${nextIdx + 1}`,
        isDecoySession
      );
      setAccounts((prev) => [...prev, acc]);
      setActiveAccountIndex(nextIdx);
      showToast(L('Created sub-account: {name}', { name: acc.name }));
    },
    [sessionMnemonic, accounts.length, isDecoySession, showToast]
  );

  const switchAccount = useCallback((index: number) => {
    setActiveAccountIndex(index);
  }, []);

  const exportMnemonicForBackup = useCallback(() => sessionMnemonic, [sessionMnemonic]);

  const resetVaultState = useCallback(() => {
    setSessionMnemonic(null);
    setIsDecoySession(false);
    setVaultBlob(null);
    setWeakPinWarning(false);
    setAccounts([]);
    setActiveAccountIndex(0);
  }, []);

  return {
    vaultBlob,
    sessionMnemonic,
    hasVault,
    isUnlocked,
    isDecoySession,
    weakPinWarning,
    dismissWeakPinWarning,
    accounts,
    activeAccountIndex,
    activeAccount,
    setupNewVault,
    changeVaultPin,
    unlockWithPin,
    lockWallet,
    createSubAccount,
    switchAccount,
    exportMnemonicForBackup,
    resetVaultState,
  };
}
