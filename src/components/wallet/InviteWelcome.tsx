import React from 'react';
import { Plus } from 'lucide-react';
import { L } from '../../i18n';
import { INTRO_ART } from '../IntroArt';

interface Props {
  name: string;
  onCreate: () => void;
  onClose: () => void;
}

/** One-time welcome for a person who opened a friend's invite link. */
export const InviteWelcome: React.FC<Props> = ({ name, onCreate, onClose }) => {
  const Art = INTRO_ART[0];
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
      <div
        className="w-full max-w-[430px] rounded-t-[32px] p-5 sheetin"
        style={{ backgroundColor: 'var(--bg)', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="intro-stage relative rounded-[24px] overflow-hidden h-[190px] flex items-center justify-center">
          <div className="w-[80%] h-[88%]">
            <Art />
          </div>
        </div>
        <h2 className="text-[24px] leading-[28px] font-extrabold tracking-[-0.02em] mt-4 chip-in">
          {name ? L('{name} invites you to Cruoto', { name }) : L('A friend invites you to Cruoto')}
        </h2>
        <p className="text-[14px] leading-[20px] mt-2 chip-in" style={{ color: 'var(--tx2)', animationDelay: '80ms' }}>
          {L('A self-custodial wallet inside Telegram: your keys stay on your phone. Swap, send and collect $CRU bonuses.')}
        </p>
        <button
          onClick={onCreate}
          className="tap cru-btn-primary w-full h-13 mt-5 py-3.5 text-[15px] font-bold inline-flex items-center justify-center gap-2 chip-in"
          style={{ animationDelay: '160ms' }}
        >
          <Plus className="w-5 h-5 stroke-[2.5]" /> {L('Create wallet')}
        </button>
        <button
          onClick={onClose}
          className="tap w-full h-11 mt-2 rounded-[14px] text-[14px] font-semibold chip-in"
          style={{ color: 'var(--tx2)', animationDelay: '220ms' }}
        >
          {L('Look around')}
        </button>
      </div>
    </div>
  );
};
