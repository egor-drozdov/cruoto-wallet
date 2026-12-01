import React from 'react';
import { Info } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { t as tr } from '../i18n';
import { GoalsSection } from './earn/GoalsSection';
import { ProtocolList } from './earn/ProtocolList';

export const EarnTab: React.FC = () => {
  const { claimQuest } = useWallet();
  return (
    <div className="space-y-5">
      <h1 className="text-[28px] font-bold tracking-[-0.02em]">{tr('earn.title')}</h1>
      <GoalsSection onCreated={() => claimQuest('first-earn')} />
      <ProtocolList onOpened={() => claimQuest('first-earn')} />
      <div className="flex items-start gap-2 px-1">
        <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--tx2)' }} />
        <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>{tr('earn.disclaimer')}</p>
      </div>
    </div>
  );
};
