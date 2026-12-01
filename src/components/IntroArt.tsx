import React from 'react';

/**
 * Animated illustrations for the intro slides. Pure SVG + CSS (no images, no network), drawn on a deep
 * purple stage so the lime accents always stand out from the page background.
 */

const LIME = '#c8f03c';
const LIME_SOFT = 'rgba(200,240,60,0.22)';
const WHITE_SOFT = 'rgba(255,255,255,0.14)';

const Sparkles: React.FC = () => (
  <>
    {[
      [30, 40, 0],
      [262, 58, 0.8],
      [48, 196, 1.6],
      [250, 186, 0.4],
      [150, 22, 1.2],
    ].map(([x, y, d], i) => (
      <circle key={i} cx={x} cy={y} r={2.4} fill={LIME} className="art-twinkle" style={{ animationDelay: `${d}s` }} />
    ))}
  </>
);

/** Slide 1: a shield with a key that locks into it. */
const KeysArt: React.FC = () => (
  <svg viewBox="0 0 300 230" className="w-full h-full" aria-hidden="true">
    <Sparkles />
    <circle cx="150" cy="118" r="86" fill={WHITE_SOFT} className="art-pulse" />
    <circle cx="150" cy="118" r="62" fill={WHITE_SOFT} />
    <g className="art-float">
      <path
        d="M150 52 L200 72 V118 C200 150 178 172 150 184 C122 172 100 150 100 118 V72 Z"
        fill={LIME}
        stroke="#141600"
        strokeWidth="3"
      />
      <rect x="132" y="110" width="36" height="30" rx="7" fill="#141600" />
      <path d="M139 110 V100 a11 11 0 0 1 22 0 V110" fill="none" stroke="#141600" strokeWidth="5" />
      <circle cx="150" cy="123" r="4" fill={LIME} />
    </g>
    <g className="art-orbit" style={{ transformOrigin: '150px 118px' }}>
      <g transform="translate(236 118)">
        <circle r="17" fill="#fff" />
        <circle cx="-4" cy="0" r="5" fill="none" stroke="#5b3f95" strokeWidth="3" />
        <path d="M1 0 H10 M6 0 V5" stroke="#5b3f95" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  </svg>
);

/** Slide 2: a phone holding everything, servers crossed out. */
const DeviceArt: React.FC = () => (
  <svg viewBox="0 0 300 230" className="w-full h-full" aria-hidden="true">
    <Sparkles />
    <g opacity="0.55">
      {[50, 250].map((x) => (
        <g key={x} transform={`translate(${x - 22} 80)`}>
          <rect width="44" height="66" rx="8" fill={WHITE_SOFT} stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
          {[14, 30, 46].map((y) => (
            <rect key={y} x="9" y={y} width="26" height="6" rx="3" fill="rgba(255,255,255,0.45)" />
          ))}
          <path d="M-6 -6 L50 72" stroke="#ff8a8a" strokeWidth="5" strokeLinecap="round" className="art-strike" />
        </g>
      ))}
    </g>
    <g className="art-float">
      <rect x="112" y="40" width="76" height="150" rx="16" fill="#fff" stroke="#141600" strokeWidth="3" />
      <rect x="120" y="54" width="60" height="112" rx="8" fill="#5b3f95" />
      <circle cx="150" cy="96" r="18" fill={LIME} className="art-pulse-small" />
      <path d="M141 96 l6 6 l12 -13" fill="none" stroke="#141600" strokeWidth="4" strokeLinecap="round" />
      <rect x="132" y="126" width="36" height="6" rx="3" fill="rgba(255,255,255,0.6)" />
      <rect x="138" y="138" width="24" height="6" rx="3" fill="rgba(255,255,255,0.35)" />
      <rect x="140" y="174" width="20" height="5" rx="2.5" fill="#141600" />
    </g>
  </svg>
);

/** Slide 3: one phrase in the middle, network coins orbiting around it. */
const NetworksArt: React.FC = () => {
  const coins = [
    { c: '#0098ea', t: 'TON' },
    { c: '#627eea', t: 'ETH' },
    { c: '#f7931a', t: 'BTC' },
    { c: '#ff060a', t: 'TRX' },
    { c: '#f3ba2f', t: 'BNB' },
    { c: '#8247e5', t: 'POL' },
  ];
  return (
    <svg viewBox="0 0 300 230" className="w-full h-full" aria-hidden="true">
      <Sparkles />
      <circle cx="150" cy="115" r="82" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeDasharray="4 8" />
      <g className="art-spin" style={{ transformOrigin: '150px 115px' }}>
        {coins.map((coin, i) => {
          const a = (i / coins.length) * Math.PI * 2;
          const x = 150 + Math.cos(a) * 82;
          const y = 115 + Math.sin(a) * 82;
          return (
            <g key={coin.t} transform={`translate(${x} ${y})`}>
              <g className="art-counter-spin">
                <circle r="19" fill={coin.c} stroke="#fff" strokeWidth="3" />
                <text y="4" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" fontFamily="var(--ff)">
                  {coin.t}
                </text>
              </g>
            </g>
          );
        })}
      </g>
      <g className="art-float">
        <rect x="104" y="94" width="92" height="42" rx="14" fill={LIME} stroke="#141600" strokeWidth="3" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={114 + i * 19} y="111" width="14" height="8" rx="4" fill="#141600" opacity={0.85 - i * 0.15} />
        ))}
      </g>
    </svg>
  );
};

/** Slide 4: two coins swapping places along arcs. */
const SwapArt: React.FC = () => (
  <svg viewBox="0 0 300 230" className="w-full h-full" aria-hidden="true">
    <Sparkles />
    <path d="M90 90 C120 40 180 40 210 90" fill="none" stroke={LIME_SOFT} strokeWidth="10" strokeLinecap="round" />
    <path d="M210 140 C180 190 120 190 90 140" fill="none" stroke={LIME_SOFT} strokeWidth="10" strokeLinecap="round" />
    <path d="M200 74 L212 92 L192 96" fill="none" stroke={LIME} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M100 156 L88 138 L108 134" fill="none" stroke={LIME} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <g className="art-swap-a">
      <circle cx="90" cy="115" r="34" fill="#0098ea" stroke="#fff" strokeWidth="4" />
      <path d="M76 104 H104 L90 130 Z" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
    </g>
    <g className="art-swap-b">
      <circle cx="210" cy="115" r="34" fill="#26a17b" stroke="#fff" strokeWidth="4" />
      <text x="210" y="127" textAnchor="middle" fontSize="34" fontWeight="800" fill="#fff" fontFamily="var(--ff)">
        ₮
      </text>
    </g>
  </svg>
);

/** Slide 5: a CRU coin with rising tier steps. */
const RewardsArt: React.FC = () => (
  <svg viewBox="0 0 300 230" className="w-full h-full" aria-hidden="true">
    <Sparkles />
    {[
      { x: 52, h: 40, c: '#c9ccd6' },
      { x: 104, h: 64, c: '#d9dde8' },
      { x: 156, h: 88, c: '#f5be42' },
      { x: 208, h: 112, c: '#a0d6ff' },
    ].map((s, i) => (
      <rect
        key={s.x}
        x={s.x}
        y={200 - s.h}
        width="40"
        height={s.h}
        rx="8"
        fill={s.c}
        className="art-rise"
        style={{ animationDelay: `${i * 0.15}s`, transformOrigin: `${s.x + 20}px 200px` }}
      />
    ))}
    <g className="art-float">
      <circle cx="150" cy="62" r="38" fill={LIME} stroke="#141600" strokeWidth="3" />
      <circle cx="150" cy="62" r="28" fill="none" stroke="#141600" strokeWidth="2" strokeDasharray="3 5" />
      <text x="150" y="70" textAnchor="middle" fontSize="22" fontWeight="800" fill="#141600" fontFamily="var(--ff)">
        CRU
      </text>
    </g>
  </svg>
);

export const INTRO_ART: React.FC[] = [KeysArt, DeviceArt, NetworksArt, SwapArt, RewardsArt];
