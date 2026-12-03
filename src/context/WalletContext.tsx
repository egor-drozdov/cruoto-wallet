import React, { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { normalizeAddress } from '../services/aura';
import { BRAND_CONFIG, type FeeTierId, type BetaFlags } from '../config/brand';
import { QUEST_CATALOG, QUEST_BY_ID } from '../config/quests';
import { getFirstLaunch, getStreak, questStateAt, recordQuestClaim } from '../services/questSchedule';
import { claimDailyOnServer } from '../services/rewardsSync';
import { LEGAL_VERSION } from '../legal/version';
import { effectiveCruFor, tierFor, type Stake } from '../services/tiers';
import type {
  ActiveTab,
  AddressBookContact,
  DerivedAccount,
  DisplayCurrency,
  EncryptedVaultBlob,
  GasStatus,
  LimitOrder,
  NftAsset,
  PaperPosition,
  QuestItem,
  RpcHealthStatus,
  SavingsGoal,
  ThemeMode,
  TokenAsset,
  TxRecord,
  WatchOnlyAccount,
} from '../types/wallet';
import { playVipCoinSound } from '../services/soundAndExport';
import { usePersistedState } from '../hooks/usePersistedState';
import { useVault } from '../hooks/useVault';
import { usePortfolio } from '../hooks/usePortfolio';
import { useTransactions } from '../hooks/useTransactions';
import { setLocale as applyI18nLocale, detectInitialLocale, isLocaleCode, loadLocale, t as tr, L, type LocaleCode } from '../i18n';
import { paintTelegramChrome, setupTelegramApp, telegramColorScheme, tgWebApp, TELEGRAM_READY_EVENT } from '../services/telegramApp';

interface PersistedSettings {
  theme: ThemeMode;
  locale: LocaleCode;
  currency: DisplayCurrency;
  privacyMode: boolean;
  legalAccepted: boolean;
  soundEnabled: boolean;
  questCruBalance: number;
  swapVolumeUsd: number;
  feeSavingsUsd: number;
  paperVirtualCashUsd: number;
}

const DEFAULT_SETTINGS: PersistedSettings = {
  theme: 'light',
  locale: detectInitialLocale(),
  currency: 'USD',
  privacyMode: false,
  legalAccepted: false,
  soundEnabled: true,
  questCruBalance: 0,
  swapVolumeUsd: 0,
  feeSavingsUsd: 0,
  paperVirtualCashUsd: 10_000,
};

export type ActiveModal =
  | null
  | 'send'
  | 'receive'
  | 'fragment'
  | 'gift'
  | 'split'
  | 'multisender'
  | 'analytics'
  | 'explorer'
  | 'settings'
  | 'dapp-scanner'
  | 'contacts'
  | 'token-detail'
  | 'onboarding';

interface WalletContextValue {
  hasVault: boolean;
  isUnlocked: boolean;
  isDecoySession: boolean;
  legalAccepted: boolean;
  accounts: DerivedAccount[];
  activeAccountIndex: number;
  activeAccount: DerivedAccount | null;
  activeWatchOnly: WatchOnlyAccount | null;
  watchOnlyAccounts: WatchOnlyAccount[];
  referredBy: string | null;

  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  activeModal: ActiveModal;
  openModal: (modal: ActiveModal, requireWallet?: boolean) => void;
  closeModal: () => void;
  selectedToken: TokenAsset | null;
  setSelectedToken: (t: TokenAsset | null) => void;
  selectedTx: TxRecord | null;
  setSelectedTx: (tx: TxRecord | null) => void;
  showLegalGate: boolean;
  setShowLegalGate: (v: boolean) => void;
  pendingActionAfterLegal: (() => void) | null;
  requestWalletAction: (cb: () => void) => void;

  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  locale: LocaleCode;
  setLocale: (l: LocaleCode) => void;
  currency: DisplayCurrency;
  setCurrency: (c: DisplayCurrency) => void;
  privacyMode: boolean;
  togglePrivacyMode: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;

  tokens: TokenAsset[];
  /** Tokens of the watched address (empty when not watching). */
  watchTokens: TokenAsset[];
  removeWatchOnly: (id: string) => void;
  nfts: NftAsset[];
  txs: TxRecord[];
  gasStatus: GasStatus;
  rpcHealth: RpcHealthStatus[];
  isRefreshing: boolean;
  /** False until the current account's balances were asked from the network once. */
  balancesReady: boolean;
  pricesStale: boolean;
  networkUnavailable: boolean;
  lastUpdatedAt: number | null;
  refreshLiveData: () => Promise<void>;
  totalPortfolioUsd: number;

  questCruBalance: number;
  swapVolumeUsd: number;
  feeSavingsUsd: number;
  totalCruBalance: number;
  feeTier: (typeof BRAND_CONFIG.FEE_TIERS)[FeeTierId];
  unlockedTransferableCru: number;
  /** $CRU weight used for the tier: balance plus the multiplier bonus of staked CRU. */
  effectiveCru: number;
  stakes: Stake[];
  stakedCru: number;
  availableCru: number;
  stakeCru: (amount: number, lockDays: number) => boolean;
  unstakeCru: (id: string) => void;
  quests: QuestItem[];
  claimQuest: (questId: string) => void;

  contacts: AddressBookContact[];
  /** Returns false when this address is already in the book (any spelling of it). */
  addContact: (c: Omit<AddressBookContact, 'id'>) => boolean;
  updateContact: (id: string, patch: Partial<Pick<AddressBookContact, 'name' | 'defaultMemo'>>) => void;
  removeContact: (id: string) => void;
  addWatchOnly: (w: Omit<WatchOnlyAccount, 'id'>) => void;
  selectWatchOnly: (id: string | null) => void;
  savingsGoals: SavingsGoal[];
  addSavingsGoal: (g: Omit<SavingsGoal, 'id' | 'createdAt'>) => void;
  depositToGoal: (id: string, amountUsd: number) => void;
  paperPositions: PaperPosition[];
  paperVirtualCashUsd: number;
  openPaperPosition: (p: Omit<PaperPosition, 'id' | 'openedAt' | 'status'>) => void;
  closePaperPosition: (id: string, exitPrice: number) => void;
  limitOrders: LimitOrder[];
  addLimitOrder: (o: Omit<LimitOrder, 'id' | 'createdAt' | 'status'>) => void;
  cancelLimitOrder: (id: string) => void;
  addCustomToken: (t: TokenAsset) => void;
  recordTx: (tx: Omit<TxRecord, 'id' | 'timestamp'>) => void;
  updateTxStatus: (id: string, status: TxRecord['status']) => void;
  patchTx: (id: string, patch: Partial<TxRecord>) => void;
  executeTransfer: (params: {
    token: TokenAsset;
    to: string;
    amountToken: number;
    memo?: string;
  }) => Promise<{ mode: 'on-chain' | 'simulated'; hash: string; tx: TxRecord }>;

  executeTonSwap: (params: {
    from: TokenAsset;
    to: TokenAsset;
    amount: number;
  }) => Promise<{ hash: string; expectedOut: number; minOut: number; priceImpactPct: number; tx: TxRecord }>;

  createTonCheck: ReturnType<typeof useTransactions>['createTonCheck'];
  checkLinkOf: ReturnType<typeof useTransactions>['checkLinkOf'];
  sweepTonCheck: ReturnType<typeof useTransactions>['sweepTonCheck'];

  completeLegalAndProceed: () => void;
  setupNewVault: (mnemonic: string, pin: string, decoyPin?: string) => Promise<void>;
  changeVaultPin: (newPin: string, newDecoyPin?: string) => Promise<boolean>;
  unlockWithPin: (pin: string) => Promise<{ ok: boolean; error?: string; lockoutUntil?: number }>;
  lockWallet: () => void;
  clearAllData: () => void;
  weakPinWarning: boolean;
  dismissWeakPinWarning: () => void;
  createSubAccount: (name: string) => Promise<void>;
  switchAccount: (index: number) => void;
  exportMnemonicForBackup: () => string | null;
  vaultBlob: EncryptedVaultBlob | null;
  beta: BetaFlags;
  setBeta: (key: keyof BetaFlags, value: boolean) => void;
  toast: string | null;
  toastCenter: boolean;
  showToast: (msg: string, opts?: { center?: boolean; ms?: number }) => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<string | null>(null);
  const [toastCenter, setToastCenter] = useState(false);
  const showToast = useCallback((msg: string, opts?: { center?: boolean; ms?: number }) => {
    setToast(msg);
    setToastCenter(Boolean(opts?.center));
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), opts?.ms ?? 3200);
  }, []);
  const handleQuotaError = useCallback(() => showToast(L('Storage is full')), [showToast]);

  const [referredBy] = useState<string | null>(() => {
    try {
      const tgStart = (
        window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } } }
      ).Telegram?.WebApp?.initDataUnsafe?.start_param;
      if (tgStart && tgStart.startsWith('ref_')) return tgStart.slice(4);
      return new URLSearchParams(window.location.search).get('ref') || null;
    } catch {
      return null;
    }
  });

  // D24: Unified persisted state hooks replacing repetitive localStorage useEffects
  const [settings, setSettings] = usePersistedState<PersistedSettings>(
    'cruoto_settings_v1',
    DEFAULT_SETTINGS,
    handleQuotaError
  );
  const [beta, setBetaState] = usePersistedState<BetaFlags>('cruoto_beta_v1', {
    ...BRAND_CONFIG.BETA_DEFAULTS,
  });
  const setBeta = useCallback(
    (key: keyof BetaFlags, value: boolean) => setBetaState((prev) => ({ ...prev, [key]: value })),
    [setBetaState]
  );
  const [watchOnlyAccounts, setWatchOnlyAccounts] = usePersistedState<WatchOnlyAccount[]>(
    'cruoto_watch_only_v1',
    [],
    handleQuotaError
  );
  const [questState, setQuests] = usePersistedState<QuestItem[]>('cruoto_quests_v1', [], handleQuotaError);
  const [stakes, setStakes] = usePersistedState<Stake[]>('cruoto_stakes_v1', [], handleQuotaError);
  // Definitions come from the catalogue; only progress (completed / last claim) is stored per user.
  const quests = useMemo<QuestItem[]>(
    () =>
      QUEST_CATALOG.map((d) => {
        const st = questState.find((q) => q.id === d.id);
        return {
          id: d.id,
          title: d.id,
          description: '',
          rewardCru: d.rewardCru,
          repeatable24h: d.repeatable24h,
          completed: st?.completed ?? false,
          lastClaimedAt: st?.lastClaimedAt,
        };
      }),
    [questState]
  );
  const [contacts, setContacts] = usePersistedState<AddressBookContact[]>('cruoto_contacts_v1', [], handleQuotaError);
  const [savingsGoals, setSavingsGoals] = usePersistedState<SavingsGoal[]>('cruoto_goals_v1', [], handleQuotaError);
  const [paperPositions, setPaperPositions] = usePersistedState<PaperPosition[]>('cruoto_paper_v1', [], handleQuotaError);
  const [limitOrders, setLimitOrders] = usePersistedState<LimitOrder[]>('cruoto_limit_orders_v1', [], handleQuotaError);

  const [activeWatchOnlyId, setActiveWatchOnlyId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('wallet');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [selectedToken, setSelectedToken] = useState<TokenAsset | null>(null);
  const [selectedTx, setSelectedTx] = useState<TxRecord | null>(null);
  const [showLegalGate, setShowLegalGate] = useState(false);
  const [pendingActionAfterLegal, setPendingActionAfterLegal] = useState<(() => void) | null>(null);

  const activeWatchOnly = watchOnlyAccounts.find((w) => w.id === activeWatchOnlyId) ?? null;

  // A sheet the person asked for while the wallet was locked or not created yet: opened right after unlock.
  const pendingModalRef = useRef<ActiveModal>(null);
  const openPendingModal = () => {
    const next = pendingModalRef.current;
    pendingModalRef.current = null;
    if (next) setTimeout(() => setActiveModal(next), 0);
  };

  // D23: Modular Vault Hook
  const vault = useVault({
    soundEnabled: settings.soundEnabled,
    showToast,
    onVaultCreated: () => {
      setActiveWatchOnlyId(null);
      setSettings((s) => ({ ...s, questCruBalance: s.questCruBalance === 0 ? 50 : s.questCruBalance }));
      setActiveModal(null);
      openPendingModal();
    },
    onUnlocked: () => {
      setActiveWatchOnlyId(null);
      setActiveModal(null);
      openPendingModal();
    },
  });

  // D23: Modular Portfolio Hook
  const portfolio = usePortfolio({
    activeAccount: vault.activeAccount,
    isUnlocked: vault.isUnlocked,
    activeWatchOnly,
    onQuotaError: handleQuotaError,
  });

  const onChainCru = portfolio.tokens.find((t) => t.symbol === 'CRU')?.balance ?? 0;
  const totalCruBalance = onChainCru + settings.questCruBalance;

  const stakedCru = useMemo(() => stakes.reduce((sum, s) => sum + s.amount, 0), [stakes]);
  const availableCru = Math.max(0, totalCruBalance - stakedCru);
  const effectiveCru = useMemo(() => effectiveCruFor(totalCruBalance, stakes), [totalCruBalance, stakes]);
  const feeTier = useMemo(() => tierFor(effectiveCru), [effectiveCru]);

  const unlockedTransferableCru = useMemo(() => {
    const unlockedByVolume = Math.floor(settings.swapVolumeUsd * BRAND_CONFIG.UNLOCK_CRU_PER_USD_VOLUME);
    return Math.min(settings.questCruBalance, unlockedByVolume) + onChainCru;
  }, [settings.questCruBalance, settings.swapVolumeUsd, onChainCru]);

  // D23: Modular Transactions Hook
  const transactions = useTransactions({
    sessionMnemonic: vault.sessionMnemonic,
    activeAccount: vault.activeAccount,
    swapFeePct: feeTier.swapFeePct,
    beta,
    onRealSwapRecorded: useCallback(
      (usdValue: number, savedUsd: number) => {
        setSettings((s) => ({
          ...s,
          swapVolumeUsd: s.swapVolumeUsd + usdValue,
          feeSavingsUsd: s.feeSavingsUsd + savedUsd,
        }));
      },
      [setSettings]
    ),
    showToast,
    onQuotaError: handleQuotaError,
  });

  // Global Escape key handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModal(null);
        setShowLegalGate(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Synchronously sync i18n locale before rendering children so t() is always up to date
  const currentLocale: LocaleCode = isLocaleCode(settings.locale) ? settings.locale : 'en';
  applyI18nLocale(currentLocale);

  useEffect(() => {
    document.documentElement.lang = currentLocale;
  }, [currentLocale]);

  const setLocale = useCallback(
    (next: LocaleCode) => {
      // The language file is downloaded first, so the switch happens in one step.
      loadLocale(next).then(
        () => {
          applyI18nLocale(next);
          setSettings((s) => ({ ...s, locale: next }));
        },
        () => showToast(L('Network unavailable. Try again in a minute.')),
      );
    },
    [setSettings, showToast]
  );

  // Theme application. Re-run when Telegram becomes ready or changes its theme.
  const [tgThemeTick, setTgThemeTick] = useState(0);
  useEffect(() => {
    const bump = () => setTgThemeTick((n) => n + 1);
    const onReady = () => {
      setupTelegramApp(bump);
      bump();
    };
    window.addEventListener(TELEGRAM_READY_EVENT, onReady);
    if (tgWebApp()) onReady();
    return () => window.removeEventListener(TELEGRAM_READY_EVENT, onReady);
  }, []);
  useEffect(() => {
    let resolved: string = settings.theme;
    if (settings.theme === 'auto') {
      // Inside Telegram "auto" follows Telegram's own light/dark choice, elsewhere the system's.
      const tgScheme = telegramColorScheme();
      const prefersLight = tgScheme
        ? tgScheme === 'light'
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
      resolved = prefersLight ? 'light' : 'dark';
    }
    document.documentElement.setAttribute('data-theme', resolved);
    if (resolved === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    const themeColorMap: Record<string, string> = {
      light: '#ffffff',
      dark: '#0f1014',
      'vip-gold': '#0c0a07',
      'vip-neon': '#070914',
    };
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColorMap[resolved] ?? '#ffffff');
    const css = getComputedStyle(document.documentElement);
    paintTelegramChrome(
      css.getPropertyValue('--bg').trim() || themeColorMap[resolved] || '#ffffff',
      css.getPropertyValue('--navbg').trim() || themeColorMap[resolved] || '#ffffff'
    );
  }, [settings.theme, tgThemeTick]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      if ((next === 'vip-gold' || next === 'vip-neon') && !feeTier.vip) {
        showToast(
          tr('theme.locked', {
            n: BRAND_CONFIG.FEE_TIERS.GOLD.minCru.toLocaleString('en-US'),
            tier: BRAND_CONFIG.FEE_TIERS.GOLD.label,
          }),
          { center: true, ms: 6500 }
        );
        return;
      }
      setSettings((s) => ({ ...s, theme: next }));
      if (next === 'vip-gold') playVipCoinSound(settings.soundEnabled);
    },
    [feeTier.vip, settings.soundEnabled, setSettings, showToast]
  );

  const setCurrency = useCallback((c: DisplayCurrency) => setSettings((s) => ({ ...s, currency: c })), [setSettings]);
  const togglePrivacyMode = useCallback(() => setSettings((s) => ({ ...s, privacyMode: !s.privacyMode })), [setSettings]);
  const setSoundEnabled = useCallback((v: boolean) => setSettings((s) => ({ ...s, soundEnabled: v })), [setSettings]);

  const requestWalletAction = useCallback(
    (cb: () => void) => {
      if (!settings.legalAccepted) {
        setPendingActionAfterLegal(() => cb);
        setShowLegalGate(true);
        return;
      }
      if (!vault.hasVault || !vault.isUnlocked) {
        setActiveModal('onboarding');
        return;
      }
      cb();
    },
    [settings.legalAccepted, vault.hasVault, vault.isUnlocked]
  );

  const openModal = useCallback(
    (modal: ActiveModal, requireWallet = false) => {
      if (requireWallet) {
        // The unlock/create sheet itself is never "pending": it would reopen right after unlocking.
        if ((!vault.hasVault || !vault.isUnlocked) && modal !== 'onboarding') pendingModalRef.current = modal;
        requestWalletAction(() => setActiveModal(modal));
        return;
      }
      setActiveModal(modal);
    },
    [requestWalletAction, vault.hasVault, vault.isUnlocked]
  );

  // Closing the unlock sheet without unlocking cancels the remembered sheet.
  useEffect(() => {
    if (activeModal === null && !showLegalGate && !(vault.hasVault && vault.isUnlocked)) pendingModalRef.current = null;
  }, [activeModal, showLegalGate, vault.hasVault, vault.isUnlocked]);

  const closeModal = useCallback(() => setActiveModal(null), []);

  const completeLegalAndProceed = useCallback(() => {
    setSettings((s) => ({ ...s, legalAccepted: true }));
    // Keep a local record of what was accepted and when (never leaves the device)
    try {
      localStorage.setItem(
        'cruoto_consent_v1',
        JSON.stringify({ acceptedAt: new Date().toISOString(), documentsVersion: LEGAL_VERSION, locale: settings.locale })
      );
    } catch {
      // storage unavailable: acceptance still applies for this session
    }
    setShowLegalGate(false);
    if (pendingActionAfterLegal) {
      const fn = pendingActionAfterLegal;
      setPendingActionAfterLegal(null);
      if (!vault.hasVault || !vault.isUnlocked) {
        setActiveModal('onboarding');
      } else {
        fn();
      }
    } else if (!vault.hasVault || !vault.isUnlocked) {
      setActiveModal('onboarding');
    }
  }, [pendingActionAfterLegal, vault.hasVault, vault.isUnlocked, setSettings, settings.locale]);

  const clearAllData = useCallback(() => {
    vault.resetVaultState();
    transactions.resetTransactions();
    setActiveWatchOnlyId(null);
    setWatchOnlyAccounts([]);
    setContacts([]);
    setSavingsGoals([]);
    setPaperPositions([]);
    setLimitOrders([]);
    setQuests([]);
    setStakes([]);
    setBetaState({ ...BRAND_CONFIG.BETA_DEFAULTS });
    setSettings(DEFAULT_SETTINGS);
    setActiveModal(null);
    try {
      localStorage.clear();
    } catch {
      // Ignore
    }
    window.location.reload();
  }, [vault, transactions, setWatchOnlyAccounts, setContacts, setSavingsGoals, setPaperPositions, setLimitOrders, setQuests, setStakes, setBetaState, setSettings]);

  const claimQuest = useCallback(
    (questId: string) => {
      requestWalletAction(() => {
        const target = quests.find((q) => q.id === questId);
        if (!target) return;
        const def = QUEST_BY_ID[questId];
        if (!def || def.kind === 'promo') return;
        const now = Date.now();
        const info = questStateAt(def, target, { now, firstLaunch: getFirstLaunch(now), streak: getStreak(now) });
        if (info.status === 'cooldown') {
          showToast(tr('quest.alreadyClaimed'));
          return;
        }
        if (info.status !== 'open') return;

        recordQuestClaim(questId, now);
        setQuests((prev) =>
          prev.some((q) => q.id === questId)
            ? prev.map((q) => (q.id === questId ? { ...q, completed: true, lastClaimedAt: now } : q))
            : [...prev, { ...target, completed: true, lastClaimedAt: now }]
        );
        setSettings((s) => ({ ...s, questCruBalance: s.questCruBalance + target.rewardCru }));
        if (questId === 'daily-checkin') void claimDailyOnServer();
        playVipCoinSound(settings.soundEnabled);
        showToast(tr('quest.credited', { n: target.rewardCru.toLocaleString('en-US') }));
      });
    },
    [quests, requestWalletAction, settings.soundEnabled, setQuests, setSettings, showToast]
  );

  const stakeCru = useCallback(
    (amount: number, lockDays: number): boolean => {
      const lock = BRAND_CONFIG.STAKING_LOCKS.find((l) => l.days === lockDays);
      if (!lock || !Number.isFinite(amount) || amount <= 0 || amount > availableCru) return false;
      const now = Date.now();
      setStakes((prev) => [
        ...prev,
        {
          id: `stk-${now}`,
          amount,
          lockDays,
          multiplier: lock.multiplier,
          startedAt: now,
          endsAt: now + lockDays * 86_400_000,
        },
      ]);
      playVipCoinSound(settings.soundEnabled);
      return true;
    },
    [availableCru, setStakes, settings.soundEnabled]
  );

  const unstakeCru = useCallback(
    (id: string) => {
      setStakes((prev) => prev.filter((s) => !(s.id === id && Date.now() >= s.endsAt)));
    },
    [setStakes]
  );

  const contactsRef = useRef(contacts);
  contactsRef.current = contacts;
  const addContact = useCallback(
    (c: Omit<AddressBookContact, 'id'>) => {
      const key = normalizeAddress(c.address);
      if (contactsRef.current.some((x) => normalizeAddress(x.address) === key)) return false;
      const entry = { ...c, name: c.name.trim().slice(0, 40), address: c.address.trim(), id: `ct-${Date.now()}` };
      setContacts((prev) => [...prev, entry]);
      contactsRef.current = [...contactsRef.current, entry];
      return true;
    },
    [setContacts]
  );
  const updateContact = useCallback(
    (id: string, patch: Partial<Pick<AddressBookContact, 'name' | 'defaultMemo'>>) =>
      setContacts((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, ...patch, ...(patch.name !== undefined ? { name: patch.name.trim().slice(0, 40) || c.name } : {}) } : c
        )
      ),
    [setContacts]
  );
  const removeContact = useCallback(
    (id: string) => setContacts((prev) => prev.filter((c) => c.id !== id)),
    [setContacts]
  );
  const addWatchOnly = useCallback(
    (w: Omit<WatchOnlyAccount, 'id'>) => setWatchOnlyAccounts((prev) => [...prev, { ...w, id: `wo-${Date.now()}` }]),
    [setWatchOnlyAccounts]
  );
  const selectWatchOnly = useCallback((id: string | null) => setActiveWatchOnlyId(id), []);
  // Remember the last known value of a watched address so the list shows it without opening it.
  const watchedTotal = activeWatchOnly ? portfolio.totalPortfolioUsd : 0;
  useEffect(() => {
    if (!activeWatchOnly || watchedTotal <= 0) return;
    if (Math.abs(activeWatchOnly.cachedUsdValue - watchedTotal) < 0.01) return;
    setWatchOnlyAccounts((prev) => prev.map((w) => (w.id === activeWatchOnly.id ? { ...w, cachedUsdValue: watchedTotal } : w)));
  }, [activeWatchOnly, watchedTotal, setWatchOnlyAccounts]);

  const removeWatchOnly = useCallback(
    (id: string) => {
      setWatchOnlyAccounts((prev) => prev.filter((w) => w.id !== id));
      setActiveWatchOnlyId((cur) => (cur === id ? null : cur));
    },
    [setWatchOnlyAccounts]
  );

  const addSavingsGoal = useCallback(
    (g: Omit<SavingsGoal, 'id' | 'createdAt'>) => {
      setSavingsGoals((prev) => [...prev, { ...g, id: `goal-${Date.now()}`, createdAt: Date.now() }]);
      showToast(L('Smart savings goal "{name}" created!', { name: g.name }));
    },
    [setSavingsGoals, showToast]
  );

  const depositToGoal = useCallback(
    (id: string, amountUsd: number) => {
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === id ? { ...g, currentUsd: Math.min(g.targetUsd * 2, g.currentUsd + amountUsd) } : g))
      );
    },
    [setSavingsGoals]
  );

  const openPaperPosition = useCallback(
    (p: Omit<PaperPosition, 'id' | 'openedAt' | 'status'>) => {
      if (p.sizeUsd > settings.paperVirtualCashUsd) {
        showToast(L('Insufficient virtual play credits in the paper trading sandbox.'));
        return;
      }
      setSettings((s) => ({ ...s, paperVirtualCashUsd: s.paperVirtualCashUsd - p.sizeUsd }));
      setPaperPositions((prev) => [{ ...p, id: `pp-${Date.now()}`, openedAt: Date.now(), status: 'open' }, ...prev]);
      showToast(L('Opened virtual {side} {symbol} position ({size} play credits).', { side: p.side, symbol: p.symbol, size: '$' + p.sizeUsd }));
    },
    [settings.paperVirtualCashUsd, setSettings, setPaperPositions, showToast]
  );

  const closePaperPosition = useCallback(
    (id: string, exitPrice: number) => {
      const pos = paperPositions.find((p) => p.id === id && p.status === 'open');
      if (!pos) return;
      const pct = pos.entryPrice > 0 ? (exitPrice - pos.entryPrice) / pos.entryPrice : 0;
      const signedPct = pos.side === 'LONG' ? pct : -pct;
      const pnl = pos.sizeUsd * signedPct;
      setPaperPositions((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: 'closed', closedPnlUsd: pnl } : p))
      );
      setSettings((s) => ({ ...s, paperVirtualCashUsd: Math.max(0, s.paperVirtualCashUsd + pos.sizeUsd + pnl) }));
      showToast(L('Closed virtual {symbol} position: {pnl} play credits.', { symbol: pos.symbol, pnl: (pnl >= 0 ? '+$' : '-$') + Math.abs(pnl).toFixed(2) }));
    },
    [paperPositions, setPaperPositions, setSettings, showToast]
  );

  const addLimitOrder = useCallback(
    (o: Omit<LimitOrder, 'id' | 'createdAt' | 'status'>) => {
      setLimitOrders((prev) => [{ ...o, id: `lo-${Date.now()}`, createdAt: Date.now(), status: 'active' }, ...prev]);
      showToast(L('Created local preview {kind} order ({protocol}).', { kind: o.orderKind, protocol: o.protocol }));
    },
    [setLimitOrders, showToast]
  );

  const cancelLimitOrder = useCallback(
    (id: string) => setLimitOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o))),
    [setLimitOrders]
  );

  const switchAccount = useCallback(
    (index: number) => {
      vault.switchAccount(index);
      setActiveWatchOnlyId(null);
    },
    [vault]
  );

  return (
    <WalletContext.Provider
      value={{
        hasVault: vault.hasVault,
        isUnlocked: vault.isUnlocked,
        isDecoySession: vault.isDecoySession,
        legalAccepted: settings.legalAccepted,
        accounts: vault.accounts,
        activeAccountIndex: vault.activeAccountIndex,
        activeAccount: vault.activeAccount,
        activeWatchOnly,
        watchOnlyAccounts,
        referredBy,
        activeTab,
        setActiveTab,
        activeModal,
        openModal,
        closeModal,
        selectedToken,
        setSelectedToken,
        selectedTx,
        setSelectedTx,
        showLegalGate,
        setShowLegalGate,
        pendingActionAfterLegal,
        requestWalletAction,
        theme: settings.theme,
        setTheme,
        locale: currentLocale,
        setLocale,
        currency: settings.currency,
        setCurrency,
        privacyMode: settings.privacyMode,
        togglePrivacyMode,
        soundEnabled: settings.soundEnabled,
        setSoundEnabled,
        tokens: portfolio.tokens,
        watchTokens: portfolio.watchTokens,
        removeWatchOnly,
        nfts: portfolio.nfts,
        txs: transactions.txs,
        gasStatus: portfolio.gasStatus,
        rpcHealth: portfolio.rpcHealth,
        isRefreshing: portfolio.isRefreshing,
        balancesReady: portfolio.balancesReady,
        pricesStale: portfolio.pricesStale,
        networkUnavailable: portfolio.networkUnavailable,
        lastUpdatedAt: portfolio.lastUpdatedAt,
        refreshLiveData: portfolio.refreshLiveData,
        totalPortfolioUsd: portfolio.totalPortfolioUsd,
        questCruBalance: settings.questCruBalance,
        swapVolumeUsd: settings.swapVolumeUsd,
        feeSavingsUsd: settings.feeSavingsUsd,
        totalCruBalance,
        feeTier,
        unlockedTransferableCru,
        effectiveCru,
        stakes,
        stakedCru,
        availableCru,
        stakeCru,
        unstakeCru,
        quests,
        claimQuest,
        contacts,
        addContact,
        updateContact,
        removeContact,
        addWatchOnly,
        selectWatchOnly,
        savingsGoals,
        addSavingsGoal,
        depositToGoal,
        paperPositions,
        paperVirtualCashUsd: settings.paperVirtualCashUsd,
        openPaperPosition,
        closePaperPosition,
        limitOrders,
        addLimitOrder,
        cancelLimitOrder,
        addCustomToken: portfolio.addCustomToken,
        recordTx: transactions.recordTx,
        updateTxStatus: transactions.updateTxStatus,
        patchTx: transactions.patchTx,
        executeTransfer: transactions.executeTransfer,
        executeTonSwap: transactions.executeTonSwap,
        createTonCheck: transactions.createTonCheck,
        checkLinkOf: transactions.checkLinkOf,
        sweepTonCheck: transactions.sweepTonCheck,
        completeLegalAndProceed,
        setupNewVault: vault.setupNewVault,
        changeVaultPin: vault.changeVaultPin,
        unlockWithPin: vault.unlockWithPin,
        lockWallet: vault.lockWallet,
        clearAllData,
        weakPinWarning: vault.weakPinWarning,
        dismissWeakPinWarning: vault.dismissWeakPinWarning,
        createSubAccount: vault.createSubAccount,
        switchAccount,
        exportMnemonicForBackup: vault.exportMnemonicForBackup,
        vaultBlob: vault.vaultBlob,
        beta,
        setBeta,
        toast,
        toastCenter,
        showToast,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside WalletProvider');
  return ctx;
}
