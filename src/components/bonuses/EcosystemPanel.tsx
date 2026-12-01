import React from 'react';
import { ExternalLink, BadgeCheck } from 'lucide-react';
import { ECOSYSTEM, type EcoProject } from '../../config/ecosystem';
import { L } from '../../i18n';

function tagLabel(t: EcoProject['tag']): string {
  switch (t) {
    case 'Trading': return L('Trading');
    case 'Staking': return L('Staking');
    case 'Lending': return L('Lending');
    case 'NFT & gifts': return L('NFT and gifts');
    case 'Names': return L('Names');
    default: return L('Explorer');
  }
}

const Logo: React.FC<{ p: EcoProject; size: number }> = ({ p, size }) => {
  const base = import.meta.env.BASE_URL ?? './';
  return p.logo ? (
    <img src={`${base}${p.logo}`} alt="" width={size} height={size} className="rounded-[14px] object-cover" style={{ width: size, height: size }} />
  ) : (
    <div
      className="rounded-[14px] flex items-center justify-center font-extrabold text-white"
      style={{ width: size, height: size, fontSize: size * 0.45, background: `linear-gradient(135deg, hsl(${p.hue} 70% 55%), hsl(${(p.hue + 40) % 360} 65% 38%))` }}
      aria-hidden="true"
    >
      {p.name[0]}
    </div>
  );
};

export const EcosystemPanel: React.FC = () => {
  const featured = ECOSYSTEM.find((p) => p.featured) ?? ECOSYSTEM[0];
  const rest = ECOSYSTEM.filter((p) => p.id !== featured.id);
  return (
    <div className="space-y-3">
      <a href={featured.url} target="_blank" rel="noreferrer" className="tap bn-hero cru-card p-5 block anim-pop">
        <div className="flex items-center gap-3">
          <Logo p={featured} size={52} />
          <div className="flex-1 min-w-0">
            <div className="text-[18px] font-extrabold">{featured.name}</div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(200,240,60,.2)', color: '#c8f03c' }}>
              {tagLabel(featured.tag)}
            </span>
          </div>
          <ExternalLink className="w-4 h-4 opacity-80" />
        </div>
        <p className="text-[13px] leading-[18px] mt-3 opacity-90">{featured.blurb()}</p>
      </a>

      <div className="bn-carousel">
        {rest.map((p, i) => (
          <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="tap cru-card p-3.5 flex flex-col gap-2 anim-pop" style={{ animationDelay: `${i * 50}ms` }}>
            <div className="flex items-center justify-between">
              <Logo p={p} size={40} />
              <ExternalLink className="w-3.5 h-3.5" style={{ color: 'var(--tx2)' }} />
            </div>
            <div className="text-[14px] font-bold">{p.name}</div>
            <span className="self-start text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--elev)', color: 'var(--ac2)' }}>
              {tagLabel(p.tag)}
            </span>
            <div className="text-[12px] leading-[16px]" style={{ color: 'var(--tx2)' }}>{p.blurb()}</div>
          </a>
        ))}
      </div>

      <div className="flex items-start gap-2 px-1 text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
        <BadgeCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--ok)' }} />
        <span>{L('TON projects only. Checked: official site works and the project is running. This is not an endorsement or a safety guarantee. Always verify addresses yourself.')}</span>
      </div>
    </div>
  );
};
