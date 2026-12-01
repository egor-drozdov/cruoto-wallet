import React, { useEffect, useState } from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { L, t as tr } from '../../i18n';
import { fetchTelegramGifts, type GiftItem } from '../../services/rewardsApi';
import type { NftAsset } from '../../types/wallet';

type State = { kind: 'loading' } | { kind: 'unavailable' } | { kind: 'error' } | { kind: 'ready'; gifts: GiftItem[] };

export function giftLink(g: GiftItem): string | null {
  return g.isUnique && g.nftName && /^[A-Za-z0-9_-]+$/.test(g.nftName) ? `https://t.me/nft/${g.nftName}` : null;
}

const GiftIllustration: React.FC = () => (
  <svg viewBox="0 0 120 120" className="w-28 h-28 mx-auto orb-float" aria-hidden="true">
    <circle cx="60" cy="64" r="46" fill="var(--t3)" />
    <rect x="30" y="52" width="60" height="42" rx="9" fill="var(--ac2)" />
    <rect x="26" y="40" width="68" height="18" rx="7" fill="var(--ac)" />
    <rect x="54" y="40" width="12" height="54" fill="var(--acfg)" opacity="0.85" />
    <path d="M60 40c-6-16-24-14-20-4 3 7 14 5 20 4zM60 40c6-16 24-14 20-4-3 7-14 5-20 4z" fill="none" stroke="var(--acfg)" strokeWidth="4" strokeLinecap="round" />
    <circle cx="96" cy="26" r="3" fill="var(--ac)" />
    <circle cx="22" cy="34" r="2.5" fill="var(--ac2)" />
    <circle cx="100" cy="86" r="2" fill="var(--ac2)" />
  </svg>
);

const GiftCard: React.FC<{ g: GiftItem; i: number }> = ({ g, i }) => {
  const [imgOk, setImgOk] = useState(true);
  const link = giftLink(g);
  return (
    <div className="cru-card p-3 space-y-2 chip-in" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
      <div
        className="h-24 rounded-[14px] flex items-center justify-center text-4xl overflow-hidden relative"
        style={{ backgroundColor: g.backdrop && /^#[0-9a-fA-F]{3,8}$/.test(g.backdrop) ? g.backdrop : 'var(--t3)' }}
      >
        {g.imageUrl && imgOk ? (
          <img src={g.imageUrl} alt={g.title} className="h-full w-full object-contain" loading="lazy" onError={() => setImgOk(false)} />
        ) : (
          <span>{g.emoji || '🎁'}</span>
        )}
        {g.isUnique && (
          <span
            className="absolute top-1.5 left-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
          >
            {L('Unique')}
          </span>
        )}
      </div>
      <div className="text-[14px] font-semibold truncate">
        {g.title}
        {g.number ? <span style={{ color: 'var(--tx2)' }}> #{g.number}</span> : null}
      </div>
      <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
        {g.starCount ? (
          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--ok)' }}>
            <Star className="w-3.5 h-3.5" /> {g.starCount}
          </span>
        ) : (
          <span />
        )}
        {link && (
          <a href={link} target="_blank" rel="noreferrer" className="tap inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--ac2)' }}>
            {L('View')} <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
};

/** NFTs & Telegram gifts. Real profile gifts come from the rewards server; nothing is invented. */
export const GiftsPanel: React.FC<{ nfts: NftAsset[] }> = ({ nfts }) => {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let stopped = false;
    fetchTelegramGifts()
      .then((r) => {
        if (stopped) return;
        if (!r.available) setState({ kind: 'unavailable' });
        else if (!r.ok) setState({ kind: 'error' });
        else setState({ kind: 'ready', gifts: r.data.gifts });
      })
      .catch(() => !stopped && setState({ kind: 'error' }));
    return () => {
      stopped = true;
    };
  }, []);

  return (
    <div className="space-y-3">
      {state.kind === 'loading' && (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-[176px] rounded-[18px] sk" />
          ))}
        </div>
      )}

      {(state.kind === 'unavailable' || state.kind === 'error' || (state.kind === 'ready' && state.gifts.length === 0)) && nfts.length === 0 && (
        <div className="cru-card p-6 text-center space-y-2 anim-pop">
          <GiftIllustration />
          <div className="text-[16px] font-semibold">
            {state.kind === 'unavailable'
              ? L('Your Telegram gifts will appear here after the Cruoto bot launches')
              : state.kind === 'error'
                ? L('Could not load your Telegram gifts. Try again later.')
                : tr('wallet.noNfts')}
          </div>
          <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
            {L('Gifts you receive in Telegram will appear here.')}
          </div>
        </div>
      )}

      {state.kind === 'ready' && state.gifts.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {state.gifts.map((g, i) => (
            <GiftCard key={g.id} g={g} i={i} />
          ))}
        </div>
      )}

      {nfts.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {nfts.map((n) => (
            <div key={n.id} className="cru-card p-3.5 space-y-2">
              <div className="h-24 rounded-[14px] flex items-center justify-center text-4xl" style={{ backgroundColor: 'var(--t3)' }}>
                {n.emoji}
              </div>
              <div className="text-[14px] font-semibold truncate">{n.name}</div>
              <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--tx2)' }}>
                <span>{n.collection}</span>
                <span className="font-semibold" style={{ color: 'var(--ok)' }}>
                  ~${n.floorPriceUsd}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
