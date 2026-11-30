import React from 'react';
import { useWallet } from '../../context/WalletContext';
import { SendModal } from './SendModal';
import { ReceiveModal } from './ReceiveModal';
import { FragmentHub } from './FragmentHub';
import { GiftEnvelope } from './GiftEnvelope';
import { SplitBill } from './SplitBill';
import { MultiSender } from './MultiSender';
import { PortfolioAnalytics } from './PortfolioAnalytics';
import { MiniExplorer } from './MiniExplorer';
import { DappScanner } from './DappScanner';

export const SuperAppModals: React.FC = () => {
  const { activeModal, closeModal } = useWallet();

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
        className="w-full max-w-[430px] cru-sheet sheetin p-5 max-h-[90vh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto -mt-1" style={{ backgroundColor: 'var(--bd2)' }} />
        {activeModal === 'send' && <SendModal />}
        {activeModal === 'receive' && <ReceiveModal />}
        {activeModal === 'fragment' && <FragmentHub />}
        {activeModal === 'gift' && <GiftEnvelope />}
        {activeModal === 'split' && <SplitBill />}
        {activeModal === 'multisender' && <MultiSender />}
        {activeModal === 'analytics' && <PortfolioAnalytics />}
        {activeModal === 'explorer' && <MiniExplorer />}
        {activeModal === 'dapp-scanner' && <DappScanner />}
      </div>
    </div>
  );
};

export {
  SendModal,
  ReceiveModal,
  FragmentHub,
  GiftEnvelope,
  SplitBill,
  MultiSender,
  PortfolioAnalytics,
  MiniExplorer,
  DappScanner,
};
