import React, { useId, useMemo } from 'react';
import { auraParams } from '../../services/aura';

interface AuraProps {
  address: string;
  size?: number;
  /** slow rotation for large hero placements */
  animated?: boolean;
  className?: string;
}

/** Round picture unique to an address (see services/aura.ts). */
export const Aura: React.FC<AuraProps> = ({ address, size = 32, animated = false, className = '' }) => {
  const p = useMemo(() => auraParams(address), [address]);
  const id = useId().replace(/:/g, '');
  const [a, b, c] = p.hues;
  const col = (h: number, l = 58) => `hsl(${h} 78% ${l}%)`;

  const shapes: React.ReactNode[] = [];
  const step = 360 / p.count;
  if (p.pattern === 'rings') {
    for (let i = 0; i < 4; i++)
      shapes.push(<circle key={i} cx="50" cy="50" r={14 + i * 9} fill="none" stroke={i % 2 ? col(c, 82) : col(b, 70)} strokeWidth={i % 2 ? 2.5 : 5} strokeDasharray={i % 2 ? '3 5' : undefined} opacity={0.85} />);
  } else if (p.pattern === 'petals') {
    for (let i = 0; i < p.count; i++)
      shapes.push(<ellipse key={i} cx="50" cy="27" rx="9" ry="21" fill={i % 2 ? col(b, 68) : col(c, 74)} opacity={0.82} transform={`rotate(${i * step} 50 50)`} />);
  } else if (p.pattern === 'waves') {
    for (let i = 0; i < 4; i++)
      shapes.push(<path key={i} d={`M0 ${30 + i * 13} Q25 ${18 + i * 13} 50 ${30 + i * 13} T100 ${30 + i * 13}`} fill="none" stroke={i % 2 ? col(c, 80) : col(b, 70)} strokeWidth="5" strokeLinecap="round" opacity={0.85} />);
  } else {
    for (let i = 0; i < p.count; i++) {
      const ang = (i * step * Math.PI) / 180;
      const r = 18 + (i % 3) * 9;
      shapes.push(<circle key={i} cx={50 + Math.cos(ang) * r} cy={50 + Math.sin(ang) * r} r={4 + (i % 3) * 2.5} fill={i % 2 ? col(c, 80) : col(b, 72)} opacity={0.9} />);
    }
    shapes.push(<circle key="core" cx="50" cy="50" r="8" fill={col(c, 88)} />);
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 rounded-full ${className}`}
      role="img"
      aria-label={`Aura ${p.code}`}
    >
      <defs>
        <radialGradient id={`g${id}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={col(a, 66)} />
          <stop offset="100%" stopColor={col((a + 40) % 360, 34)} />
        </radialGradient>
        <clipPath id={`c${id}`}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <rect width="100" height="100" fill={`url(#g${id})`} />
        <g className={animated ? 'aura-spin' : undefined} style={{ transformOrigin: '50px 50px', transform: `rotate(${p.rotation}deg)` }}>
          <g className={animated ? 'aura-spin-inner' : undefined} style={{ transformOrigin: '50px 50px' }}>
            {shapes}
          </g>
        </g>
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
      </g>
    </svg>
  );
};
