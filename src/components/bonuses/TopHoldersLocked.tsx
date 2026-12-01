import React from 'react';
import { Trophy, Lock } from 'lucide-react';
import { L } from '../../i18n';

/** Honest locked state: no names, no numbers, only a skeleton until distribution starts. */
export const TopHoldersLocked: React.FC = () => (
  <div className="cru-card p-4 space-y-3">
    <div className="flex items-center gap-2 text-[15px] font-bold">
      <Trophy className="w-4 h-4" style={{ color: 'var(--warn)' }} />
      {L('Top CRU holders')}
    </div>
    <div className="space-y-2" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="bn-lock-row flex items-center gap-3 p-2.5 rounded-[14px]" style={{ backgroundColor: 'var(--elev)', opacity: 1 - i * 0.22 }}>
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold" style={{ backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}>{i + 1}</div>
          <div className="h-3 rounded-full flex-1" style={{ backgroundColor: 'var(--surf)' }} />
          <div className="h-3 w-12 rounded-full" style={{ backgroundColor: 'var(--surf)' }} />
        </div>
      ))}
    </div>
    <div className="flex items-center gap-2 text-[13px] font-semibold">
      <Lock className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
      {L('Leaderboard opens when CRU distribution starts')}
    </div>
    <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
      {L('It will use real on-chain balances. Nothing is shown before that.')}
    </p>
  </div>
);
