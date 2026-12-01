import React, { useState } from 'react';
import { tierFor } from '../services/tiers';
import { L } from '../i18n';
import { OverviewPanel } from './bonuses/OverviewPanel';
import { QuestsPanel } from './bonuses/QuestsPanel';
import { InvitePanel } from './bonuses/InvitePanel';
import { FeeCalculator } from './bonuses/FeeCalculator';
import { TopHoldersLocked } from './bonuses/TopHoldersLocked';
import { EcosystemPanel } from './bonuses/EcosystemPanel';
import { TierLadder } from './TierLadder';
import { useWallet } from '../context/WalletContext';
import './bonuses/bonuses.css';

type Panel = 'home' | 'quests' | 'invite' | 'tiers' | 'explore';

export const BonusesTab: React.FC = () => {
  const { effectiveCru } = useWallet();
  const [panel, setPanel] = useState<Panel>('home');
  const tier = tierFor(effectiveCru);

  const tabs: [Panel, string][] = [
    ['home', L('Summary')],
    ['quests', L('Quests')],
    ['invite', L('Invite')],
    ['tiers', L('Tiers')],
    ['explore', L('Explore')],
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-[28px] font-bold tracking-[-0.02em]">{L('Bonuses')}</h1>
      <div className="bn-seg" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={panel === id}
            onClick={() => setPanel(id)}
            className="tap px-4 h-10 rounded-full text-[14px] font-semibold"
            style={panel === id ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
          >
            {label}
          </button>
        ))}
      </div>

      <div key={panel} className="anim-fade space-y-3">
        {panel === 'home' && <OverviewPanel goTo={(p) => setPanel(p)} />}
        {panel === 'quests' && <QuestsPanel />}
        {panel === 'invite' && <InvitePanel />}
        {panel === 'tiers' && (
          <>
            <FeeCalculator />
            <TierLadder currentId={tier.id} effectiveCru={effectiveCru} />
            <TopHoldersLocked />
          </>
        )}
        {panel === 'explore' && <EcosystemPanel />}
      </div>
    </div>
  );
};
