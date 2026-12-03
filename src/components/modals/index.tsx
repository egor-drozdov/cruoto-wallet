import React, { Suspense, lazy, useEffect } from 'react';
import { useWallet } from '../../context/WalletContext';

// Each sheet is its own small file, downloaded the first time it opens (and prefetched when idle).
const load = {
  send: () => import('./SendModal').then((m) => ({ default: m.SendModal })),
  receive: () => import('./ReceiveModal').then((m) => ({ default: m.ReceiveModal })),
  fragment: () => import('./FragmentHub').then((m) => ({ default: m.FragmentHub })),
  gift: () => import('./GiftEnvelope').then((m) => ({ default: m.GiftEnvelope })),
  split: () => import('./SplitBill').then((m) => ({ default: m.SplitBill })),
  multisender: () => import('./MultiSender').then((m) => ({ default: m.MultiSender })),
  analytics: () => import('./PortfolioAnalytics').then((m) => ({ default: m.PortfolioAnalytics })),
  explorer: () => import('./MiniExplorer').then((m) => ({ default: m.MiniExplorer })),
  'dapp-scanner': () => import('./DappScanner').then((m) => ({ default: m.DappScanner })),
  contacts: () => import('./AddressBook').then((m) => ({ default: m.AddressBook })),
};
const SendModal = lazy(load.send);
const ReceiveModal = lazy(load.receive);
const FragmentHub = lazy(load.fragment);
const GiftEnvelope = lazy(load.gift);
const SplitBill = lazy(load.split);
const MultiSender = lazy(load.multisender);
const PortfolioAnalytics = lazy(load.analytics);
const MiniExplorer = lazy(load.explorer);
const DappScanner = lazy(load['dapp-scanner']);
const AddressBook = lazy(load.contacts);

/** Skeleton shown for the split second a sheet is still downloading. */
const SheetSkeleton: React.FC = () => (
  <div className="space-y-3 py-1" aria-busy="true">
    <div className="h-6 w-40 rounded-lg skeleton" />
    <div className="h-24 rounded-[18px] skeleton" />
    <div className="h-12 rounded-[14px] skeleton" />
  </div>
);

export const SuperAppModals: React.FC = () => {
  const { activeModal, closeModal } = useWallet();

  // Fetch the most used sheets in the background once the app is idle, so they open instantly.
  useEffect(() => {
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const go = () => {
      void load.send();
      void load.receive();
    };
    if (idle) idle(go);
    else setTimeout(go, 1500);
  }, []);

  if (
    !activeModal ||
    activeModal === 'settings' ||
    activeModal === 'onboarding' ||
    activeModal === 'token-detail'
  ) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={closeModal}
    >
      <div
        className="w-full max-w-[430px] cru-sheet sheetin p-5 max-h-sheet overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto -mt-1" style={{ backgroundColor: 'var(--bd2)' }} />
        <Suspense fallback={<SheetSkeleton />}>
        {activeModal === 'send' && <SendModal />}
        {activeModal === 'receive' && <ReceiveModal />}
        {activeModal === 'fragment' && <FragmentHub />}
        {activeModal === 'gift' && <GiftEnvelope />}
        {activeModal === 'split' && <SplitBill />}
        {activeModal === 'multisender' && <MultiSender />}
        {activeModal === 'analytics' && <PortfolioAnalytics />}
        {activeModal === 'explorer' && <MiniExplorer />}
        {activeModal === 'dapp-scanner' && <DappScanner />}
        {activeModal === 'contacts' && <AddressBook />}
        </Suspense>
      </div>
    </div>
  );
};
