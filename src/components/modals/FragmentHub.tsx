import React, { useState } from 'react';
import { X, Star, Sparkles, AtSign, Phone, ExternalLink } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';

export const FragmentHub: React.FC = () => {
  const { closeModal } = useWallet();
  const [fragCategory, setFragCategory] = useState<'stars' | 'premium' | 'username' | 'number'>('stars');

  // Purchases happen on Fragment itself (Telegram's official TON marketplace). The wallet does not
  // build Fragment orders, so it shows no prices and records nothing; it only opens the right page.
  const FRAGMENT_PAGES = {
    stars: 'https://fragment.com/stars',
    premium: 'https://fragment.com/premium',
    username: 'https://fragment.com/',
    number: 'https://fragment.com/numbers',
  } as const;
  const openFragment = () => {
    const url = FRAGMENT_PAGES[fragCategory];
    const tg = (window as unknown as { Telegram?: { WebApp?: { openLink?: (u: string) => void } } }).Telegram?.WebApp;
    if (tg?.openLink) tg.openLink(url);
    else window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-bold">{L('Fragment Hub')}</h2>
          <p className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('Telegram Stars, Premium, usernames and numbers are sold on Fragment for TON.')}
          </p>
        </div>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {(
          [
            ['stars', L('Stars'), L('Buy in Telegram'), Star, 'var(--t1)', 'var(--ok)'],
            ['premium', L('Premium'), L('3, 6 or 12 months'), Sparkles, 'var(--t3)', 'var(--ac2)'],
            ['username', L('@Username'), L('Collectible handles'), AtSign, 'var(--t2)', '#0098ea'],
            ['number', L('+888 Numbers'), L('Anonymous numbers'), Phone, 'var(--t2)', '#1aa37a'],
          ] as const
        ).map(([k, title, sub, Icon, bg, fg]) => (
          <button
            key={k}
            onClick={() => setFragCategory(k)}
            className="tap cru-card p-3.5 text-left space-y-2"
            style={fragCategory === k ? { boxShadow: 'inset 0 0 0 2px var(--ac2)' } : undefined}
          >
            <div
              className="w-10 h-10 rounded-[12px] flex items-center justify-center"
              style={{ backgroundColor: bg, color: fg }}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14px] font-semibold">{title}</div>
              <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                {sub}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
        {L('Fragment opens in a new window. You pay there with TON; Cruoto takes no fee for this.')}
      </div>

      <button
        onClick={openFragment}
        className="tap w-full h-[54px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-2"
      >
        <ExternalLink className="w-5 h-5" /> {L('Open Fragment')}
      </button>
    </>
  );
};
