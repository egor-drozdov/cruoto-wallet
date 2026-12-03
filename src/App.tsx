import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Wallet, ArrowLeftRight, TrendingUp, Gift, Gem, ExternalLink, Plus } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useWallet } from './context/WalletContext';
import { BRAND_CONFIG } from './config/brand';
import { t, L } from './i18n';
import { Header } from './components/Header';
import { WalletTab } from './components/WalletTab';
import { SwapTab } from './components/SwapTab';
import { EarnTab } from './components/EarnTab';
import { BonusesTab } from './components/BonusesTab';
import { CruTab } from './components/CruTab';
import { PendingTxWatcher } from './components/PendingTxWatcher';
import { LegalShieldModal, OnboardingVaultModal } from './components/LegalShieldModal';
import { IntroTour, hasSeenIntro, OPEN_INTRO_EVENT } from './components/IntroTour';
import { CheckClaim } from './components/wallet/CheckClaim';
import { PayRequestSheet } from './components/wallet/PayRequestSheet';
import { SectionGuide, markGuideSeen } from './components/SectionGuide';
import { WeakPinModal } from './components/home/WeakPinModal';
import { SuperAppModals } from './components/modals';
import { TelegramGate, isInsideTelegram } from './components/wallet/TelegramGate';
import { InviteWelcome } from './components/wallet/InviteWelcome';
import { takeInvite } from './components/wallet/inviteParam';
import { refreshRewards, syncWalletAddress } from './services/rewardsSync';
import { bindTelegramBack } from './services/telegramApp';
import type { ActiveTab } from './types/wallet';

// Rarely opened screens are separate files, downloaded on first use.
const LegalCenter = lazy(() => import('./components/LegalCenter').then((m) => ({ default: m.LegalCenter })));
const TokenDetailAndPaperModal = lazy(() =>
  import('./components/ChartsAndPaperTrading').then((m) => ({ default: m.TokenDetailAndPaperModal })),
);
const SettingsModal = lazy(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
import { BrandLogo } from './components/BrandLogo';

// C13: TrendingUp for Earn, Gift for Bonuses, permanent 11px labels
const NAV_ITEMS: { id: ActiveTab; labelKey: 'nav.wallet' | 'nav.swap' | 'nav.earn' | 'nav.bonuses' | 'nav.cru'; icon: React.FC<{ className?: string }> }[] = [
  { id: 'wallet', labelKey: 'nav.wallet', icon: Wallet },
  { id: 'swap', labelKey: 'nav.swap', icon: ArrowLeftRight },
  { id: 'earn', labelKey: 'nav.earn', icon: TrendingUp },
  { id: 'bonuses', labelKey: 'nav.bonuses', icon: Gift },
  { id: 'cru', labelKey: 'nav.cru', icon: Gem },
];

export const App: React.FC = () => {
  const { activeTab, setActiveTab, toast, toastCenter, locale, hasVault, openModal, activeModal, accounts, isUnlocked, closeModal, showLegalGate, setShowLegalGate } =
    useWallet();
  // Tabs slide in from the side of the one you tapped; a light tick in Telegram.
  const [tabDir, setTabDir] = useState<'left' | 'right'>('right');
  const switchTab = (id: ActiveTab) => {
    if (id === activeTab) return;
    const from = NAV_ITEMS.findIndex((n) => n.id === activeTab);
    const to = NAV_ITEMS.findIndex((n) => n.id === id);
    setTabDir(to < from ? 'left' : 'right');
    try {
      (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: { selectionChanged?: () => void } } } }).Telegram?.WebApp?.HapticFeedback?.selectionChanged?.();
    } catch {
      /* no haptics */
    }
    setActiveTab(id);
  };
  const [introOpen, setIntroOpen] = useState<boolean>(() => !hasSeenIntro());
  const [invite, setInvite] = useState<{ code: string; name: string } | null>(() => takeInvite());
  const [swWaiting, setSwWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const onSwUpdate = (e: Event) => {
      const worker = (e as CustomEvent<{ worker?: ServiceWorker }>).detail?.worker;
      if (worker) setSwWaiting(worker);
    };
    window.addEventListener('cruoto-sw-update', onSwUpdate);
    return () => window.removeEventListener('cruoto-sw-update', onSwUpdate);
  }, []);

  // Bot server link: register the Telegram user, then remember the public TON address (never a decoy).
  useEffect(() => {
    if (isInsideTelegram()) void refreshRewards();
  }, []);
  const firstAccount = accounts[0];
  useEffect(() => {
    if (isUnlocked && isInsideTelegram()) void syncWalletAddress(firstAccount);
  }, [isUnlocked, firstAccount]);

  useEffect(() => {
    const open = () => setIntroOpen(true);
    window.addEventListener(OPEN_INTRO_EVENT, open);
    return () => window.removeEventListener(OPEN_INTRO_EVENT, open);
  }, []);

  // Telegram's own Back button closes the open sheet (or the legal shield) instead of leaving the app.
  useEffect(
    () => bindTelegramBack(Boolean(activeModal) || showLegalGate, () => (showLegalGate ? setShowLegalGate(false) : closeModal())),
    [activeModal, showLegalGate, closeModal, setShowLegalGate],
  );

  const tgBotUrl = `https://t.me/${BRAND_CONFIG.TELEGRAM_BOT_USERNAME}`;

  const inTelegram = isInsideTelegram();
  if (BRAND_CONFIG.TELEGRAM_ONLY && !inTelegram) return <TelegramGate />;
  // Inside Telegram (desktop, tablet) the wallet fills the Telegram window: no phone frame, no "open in Telegram" panel.
  const framed = !inTelegram;

  return (
    <div
      className={`min-h-screen w-full flex justify-center items-start ${framed ? 'md:py-6 md:px-4' : ''}`}
      style={{
        backgroundColor: framed ? 'var(--desktop-bg)' : 'var(--bg)',
        color: 'var(--tx)',
        fontFamily: 'var(--ff)',
      }}
    >
      {/* C22: Centered 430px phone column on desktop (>768px) with rounded border & shadow */}
      <div
        className={`w-full max-w-[430px] min-h-screen flex flex-col relative overflow-x-clip ${
          framed ? 'md:min-h-[844px] md:rounded-[32px] md:shadow-2xl md:border' : ''
        }`}
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--bd)',
        }}
      >
        <Header />

        {/* C14: Safe-area aware bottom padding so last element is always fully visible above nav */}
        <main
          className="flex-1 w-full px-4 pt-2"
          style={{ paddingBottom: `calc(${hasVault ? 72 : 136}px + env(safe-area-inset-bottom, 0px) + 24px)` }}
        >
          <SectionGuide tab={activeTab} paused={introOpen || activeModal !== null} />
          <div key={activeTab} className={tabDir === 'left' ? 'tab-in-left' : 'tab-in-right'}>
            {activeTab === 'wallet' && <WalletTab />}
            {activeTab === 'swap' && <SwapTab />}
            {activeTab === 'earn' && <EarnTab />}
            {activeTab === 'bonuses' && <BonusesTab />}
            {activeTab === 'cru' && <CruTab />}
          </div>
        </main>

        {/* C13: Clean Bottom Navigation Bar with permanent 11px labels */}
        <nav
          className={`fixed bottom-0 inset-x-0 z-30 border-t ${framed ? 'md:sticky md:rounded-b-[32px]' : ''}`}
          style={{
            backgroundColor: 'var(--navbg)',
            borderColor: 'var(--bd)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          {!hasVault && (
            <div className="max-w-[430px] mx-auto px-4 pt-2.5">
              <button
                onClick={() => openModal('onboarding', true)}
                className="tap w-full h-12 rounded-[16px] text-[15px] font-bold flex items-center justify-center gap-2 shadow-md"
                style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
              >
                <Plus className="w-5 h-5 stroke-[2.5]" /> {L('Create wallet')}
              </button>
            </div>
          )}
          <div className="max-w-[430px] mx-auto h-[72px] px-3 grid grid-cols-5 items-center">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const label = t(item.labelKey);
              return (
                <button
                  key={item.id}
                  onClick={() => switchTab(item.id)}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  className="tap relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl"
                  style={{ color: active ? 'var(--navact)' : 'var(--tx2)' }}
                >
                  <span
                    className="absolute top-0.5 h-8 w-12 rounded-full transition-all duration-300 ease-out"
                    style={{ backgroundColor: 'var(--t3)', opacity: active ? 1 : 0, transform: active ? 'scale(1)' : 'scale(0.6)' }}
                    aria-hidden="true"
                  />
                  <item.icon key={active ? 'on' : 'off'} className={`relative w-[22px] h-[22px] stroke-[2] ${active ? 'nav-bounce' : ''}`} />
                  <span className="relative text-[11px] leading-none font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* C22: Desktop (>1100px) right-side Telegram Mini App hint & local QR (zero external trackers) */}
      {framed && (
      <aside className="hidden min-[1100px]:flex flex-col gap-3 w-[230px] ml-8 sticky top-8">
        <div
          className="p-5 rounded-[24px] border shadow-sm space-y-3 text-center"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--bd)' }}
        >
          <div className="flex items-center justify-center gap-2 font-bold text-[15px]">
            <BrandLogo size={28} />
            <span>Cruoto Wallet</span>
          </div>
          <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
            {t('desktop.bestInTelegram')}
          </p>
          <div className="p-3 rounded-[16px] bg-white inline-flex mx-auto">
            <QRCodeSVG value={tgBotUrl} size={136} />
          </div>
          <a
            href={tgBotUrl}
            target="_blank"
            rel="noreferrer"
            className="tap w-full h-10 cru-btn-primary text-[13px] inline-flex items-center justify-center gap-1.5"
          >
            {t('desktop.openInTelegram')} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </aside>
      )}

      {introOpen && (
        <IntroTour
          locale={locale}
          onFinish={() => {
            markGuideSeen('wallet');
            setIntroOpen(false);
          }}
        />
      )}

      {!introOpen && <CheckClaim />}
      {!introOpen && <PayRequestSheet />}

      {invite && !introOpen && !hasVault && (
        <InviteWelcome
          name={invite.name}
          onClose={() => setInvite(null)}
          onCreate={() => {
            setInvite(null);
            openModal('onboarding', true);
          }}
        />
      )}

      {/* Modals & Legal Shield */}
      <LegalShieldModal />
      <OnboardingVaultModal />
      <WeakPinModal />
      <Suspense fallback={null}>
        <TokenDetailAndPaperModal />
        <SettingsModal />
        <LegalCenter />
      </Suspense>
      <PendingTxWatcher />
      <SuperAppModals />

      {/* Service Worker Update Toast (A2) */}
      {swWaiting && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[90%] max-w-[380px] px-4 py-3 rounded-2xl text-[13px] font-semibold shadow-2xl flex items-center justify-between gap-3 sheetin"
          style={{ backgroundColor: 'var(--tx)', color: 'var(--bg)' }}
        >
          <span>{t('sw.newVersion')}</span>
          <button
            onClick={() => swWaiting.postMessage({ type: 'SKIP_WAITING' })}
            className="tap px-3 py-1.5 rounded-xl text-[12px] font-bold shrink-0"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
          >
            {t('sw.reload')}
          </button>
        </div>
      )}

      {/* Toast: short at the top, or long and centered for important messages */}
      {toast && (
        <div
          className={`fixed inset-x-0 z-[90] flex justify-center px-4 pointer-events-none ${
            toastCenter ? 'inset-y-0 items-center' : 'top-16'
          }`}
        >
          <div
            role="status"
            className={`w-full max-w-[380px] rounded-2xl font-semibold shadow-2xl text-center sheetin ${
              toastCenter ? 'px-5 py-5 text-[15px] leading-[21px]' : 'px-4 py-3 text-[13px]'
            }`}
            style={{ backgroundColor: 'var(--tx)', color: 'var(--bg)' }}
          >
            {toast}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
