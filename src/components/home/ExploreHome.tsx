import React, { useState } from 'react';
import { LineChart, GraduationCap, ShieldCheck, ChevronRight, X, Check, KeyRound, WifiOff, Sparkles } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { BRAND_CONFIG } from '../../config/brand';
import { t as tr, L } from '../../i18n';
import { INTRO_ART } from '../IntroArt';
import { MarketList } from '../MarketList';
import { Portal } from '../ui/Portal';

interface Info {
  id: 'market' | 'learn' | 'create';
  Icon: React.FC<{ className?: string }>;
  title: string;
  short: string;
  points: { Icon: React.FC<{ className?: string }>; text: string }[];
  cta: string;
}

function buildInfo(): Info[] {
  return [
    {
      id: 'market',
      Icon: LineChart,
      title: tr('wallet.explore.f1.title'),
      short: tr('wallet.explore.f1.body'),
      points: [
        { Icon: LineChart, text: L('Real prices and charts for the main coins') },
        { Icon: Sparkles, text: L('Paper trading with virtual money, no risk') },
        { Icon: WifiOff, text: L('No account, no email, no phone number') },
      ],
      cta: L('Show the market'),
    },
    {
      id: 'learn',
      Icon: GraduationCap,
      title: tr('wallet.explore.f2.title'),
      short: L('Short guides in every tab'),
      points: [
        { Icon: GraduationCap, text: L('Every tab has a 3-step guide') },
        { Icon: Sparkles, text: L('Tap the ? at the top to open it any time') },
        { Icon: Check, text: L('Replay the intro whenever you like') },
      ],
      cta: L('Got it'),
    },
    {
      id: 'create',
      Icon: ShieldCheck,
      title: tr('wallet.explore.f3.title'),
      short: L('Encrypted on this device'),
      points: [
        { Icon: KeyRound, text: L('Your secret phrase is created and kept on your device') },
        { Icon: ShieldCheck, text: L('Encrypted with your PIN or password') },
        { Icon: Check, text: L('Ready in about 10 seconds') },
      ],
      cta: L('Create wallet'),
    },
  ];
}

export const ExploreHome: React.FC = () => {
  const { openModal } = useWallet();
  const [open, setOpen] = useState<Info | null>(null);
  const Art = INTRO_ART[2];
  const Key = INTRO_ART[0];
  const info = buildInfo();

  const onCta = (i: Info) => {
    setOpen(null);
    if (i.id === 'create') openModal('onboarding', true);
    if (i.id === 'market') {
      window.setTimeout(() => document.getElementById('explore-market')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
  };

  return (
    <div className="space-y-4 pt-1">
      {/* Hero */}
      <div className="intro-stage relative rounded-[28px] overflow-hidden shadow-lg anim-pop" style={{ color: '#fff' }}>
        <div className="absolute right-[-24px] top-[-8px] w-[190px] h-[140px] opacity-60 pointer-events-none">
          <Art />
        </div>
        <div className="relative p-5 pt-6 pb-5 min-h-[250px] flex flex-col justify-end">
          <span
            className="self-start mb-3 px-2.5 h-6 rounded-full text-[11px] font-bold inline-flex items-center gap-1 chip-in"
            style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full art-pulse-small" style={{ backgroundColor: '#c8f03c' }} />
            {L('Self-custody, on your device')}
          </span>
          <h1 className="text-[28px] leading-[33px] font-bold tracking-[-0.02em]">
            {tr('wallet.exploreHeadline1')}
            <br />
            <span style={{ color: '#c8f03c' }}>{tr('wallet.exploreHeadline2')}</span>
          </h1>
          <button
            onClick={() => openModal('onboarding', true)}
            className="tap mt-4 self-start h-11 px-5 rounded-[14px] text-[14px] font-bold inline-flex items-center gap-1.5"
            style={{ backgroundColor: '#c8f03c', color: '#141600' }}
          >
            {L('Create wallet')} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tappable info cards */}
      <div className="grid grid-cols-3 gap-2">
        {info.map((i, n) => (
          <button
            key={i.id}
            onClick={() => setOpen(i)}
            className="tap cru-card p-3 text-left flex flex-col gap-2 anim-pop"
            style={{ animationDelay: `${n * 80}ms` }}
          >
            <span
              className="w-9 h-9 rounded-[11px] flex items-center justify-center"
              style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
            >
              <i.Icon className="w-[18px] h-[18px]" />
            </span>
            <span className="text-[13px] leading-[16px] font-bold">{i.title}</span>
            <span className="text-[11px] leading-[14px]" style={{ color: 'var(--tx2)' }}>
              {i.short}
            </span>
          </button>
        ))}
      </div>

      <div id="explore-market" className="scroll-mt-20">
        <MarketList />
      </div>

      {BRAND_CONFIG.IS_CRU_DEPLOYED ? null : (
        <p className="text-[11px] text-center px-4" style={{ color: 'var(--tx2)' }}>
          {tr('wallet.ctaRewardPreLaunch')}
        </p>
      )}

      {open && (
        <Portal><div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 anim-fade"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setOpen(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[430px] cru-sheet sheetin overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="intro-stage relative h-[150px] flex items-center justify-center" style={{ color: '#fff' }}>
              <div className="w-[70%] h-[90%] opacity-95">
                {open.id === 'market' ? <INTRO_ART_MARKET /> : open.id === 'learn' ? <INTRO_ART_LEARN /> : <Key />}
              </div>
              <button
                onClick={() => setOpen(null)}
                aria-label={L('Close')}
                className="tap absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <h2 className="text-[22px] leading-[27px] font-bold">{open.title}</h2>
              <ul className="space-y-2.5">
                {open.points.map((p, k) => (
                  <li key={p.text} className="flex items-center gap-3 chip-in" style={{ animationDelay: `${k * 90}ms` }}>
                    <span
                      className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--surf)', color: 'var(--ac2)' }}
                    >
                      <p.Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="text-[14px] leading-[19px]">{p.text}</span>
                  </li>
                ))}
              </ul>
              <button onClick={() => onCta(open)} className="tap w-full h-[52px] cru-btn-primary text-[15px] font-bold">
                {open.cta}
              </button>
            </div>
          </div>
        </div></Portal>
      )}
    </div>
  );
};

/** Small animated illustrations for the market and guide sheets. */
const INTRO_ART_MARKET: React.FC = () => (
  <svg viewBox="0 0 300 150" className="w-full h-full" aria-hidden="true">
    {[40, 80, 120, 160, 200, 240].map((x, i) => (
      <rect
        key={x}
        x={x}
        y={120 - [30, 52, 40, 76, 62, 96][i]}
        width="22"
        height={[30, 52, 40, 76, 62, 96][i]}
        rx="5"
        fill={i === 5 ? '#c8f03c' : 'rgba(255,255,255,0.28)'}
        className="art-rise"
        style={{ transformOrigin: `${x + 11}px 120px`, animationDelay: `${i * 90}ms` }}
      />
    ))}
    <path d="M40 100 L90 74 L130 88 L180 50 L250 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="100" className="art-strike" style={{ animation: 'artStrike 1.4s ease-out both' }} pathLength={100} />
  </svg>
);

const INTRO_ART_LEARN: React.FC = () => (
  <svg viewBox="0 0 300 150" className="w-full h-full" aria-hidden="true">
    {[0, 1, 2].map((n) => (
      <g key={n} className="art-float" style={{ animationDelay: `${n * 0.35}s` }}>
        <rect x={50 + n * 70} y={40 + (n % 2) * 14} width="60" height="70" rx="14" fill={n === 1 ? '#c8f03c' : 'rgba(255,255,255,0.22)'} />
        <text x={80 + n * 70} y={86 + (n % 2) * 14} textAnchor="middle" fontSize="28" fontWeight="800" fill={n === 1 ? '#141600' : '#fff'}>
          {n + 1}
        </text>
      </g>
    ))}
  </svg>
);
