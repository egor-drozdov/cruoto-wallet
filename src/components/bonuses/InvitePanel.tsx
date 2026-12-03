import React, { useMemo, useState } from 'react';
import { Copy, Send, Image as ImageIcon, Clock } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';
import { BrandLogo } from '../BrandLogo';
import {
  buildInviteLink, buildShareUrl, loadRefCode, loadRefName, renderInviteCard, saveRefName,
} from '../../services/referral';
import { useRewardsServer } from '../../services/rewardsSync';
import { copyWithToast } from '../../utils/clipboard';

function openTelegramShare(url: string) {
  const tg = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;
  if (tg?.openTelegramLink) tg.openTelegramLink(url);
  else window.open(url, '_blank', 'noopener');
}

export const InvitePanel: React.FC = () => {
  const { showToast } = useWallet();
  const [name, setName] = useState(loadRefName);
  const localCode = useMemo(loadRefCode, []);
  const server = useRewardsServer();
  // The server's code makes invitations count; the local code is only a fallback outside Telegram.
  const code = server.me?.refCode ?? localCode;
  const link = buildInviteLink(code, name);
  const clean = name.trim();
  const title = clean ? L('{name} invites you to Cruoto', { name: clean }) : L('Join Cruoto');
  const sub = L('Self-custodial wallet in Telegram. Your keys stay on your device. Send, swap and save on TON.');
  const text = `${title} — ${L('self-custodial wallet in Telegram')}`;

  const copy = () => {
    copyWithToast(link, L('Link copied'), L('Could not copy'), showToast);
  };

  const shareImage = async () => {
    const blob = await renderInviteCard({ title, sub, foot: L('Referral rewards start after the bot launch'), brand: 'Cruoto Wallet' });
    if (!blob) return;
    const file = new File([blob], 'cruoto-invite.png', { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    try {
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], text, url: link });
        return;
      }
    } catch {
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cruoto-invite.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <div className="space-y-3">
      <div className="cru-card p-4 space-y-2">
        <label className="text-[13px] font-semibold" htmlFor="ref-name">{L('Your name on the invitation')}</label>
        <input
          id="ref-name"
          value={name}
          maxLength={32}
          onChange={(e) => {
            setName(e.target.value);
            saveRefName(e.target.value);
          }}
          placeholder={L('For example, Anna')}
          className="cru-input w-full px-3.5 h-12 text-[16px] font-semibold"
        />
        <p className="text-[11px]" style={{ color: 'var(--tx2)' }}>{L('Stored only on this device. It is put into the link so your friend sees who invited them.')}</p>
      </div>

      <div className="bn-invite cru-card p-6 text-center anim-pop" aria-live="polite">
        <span className="bn-ring" style={{ width: 150, height: 150, left: -40, top: -40 }} />
        <span className="bn-ring" style={{ width: 220, height: 220, right: -70, bottom: -90, animationDelay: '1s' }} />
        {[[18, 22, 0], [80, 14, 0.6], [88, 60, 1.2], [10, 74, 1.8]].map(([x, y, d]) => (
          <span key={`${x}-${y}`} className="bn-spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
        ))}
        <div className="bn-coin mx-auto w-20 h-20 flex items-center justify-center">
          <BrandLogo size={80} />
        </div>
        <div className="text-[22px] leading-[28px] font-extrabold mt-4 break-words" key={title}>{title}</div>
        <div className="text-[13px] leading-[18px] mt-2 opacity-85">{sub}</div>
        <div className="mt-4 inline-block px-3 py-1.5 rounded-full text-[11px] font-bold" style={{ background: 'rgba(200,240,60,.18)', color: '#c8f03c' }}>
          Cruoto Wallet
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        <button
          onClick={() => openTelegramShare(buildShareUrl(link, text))}
          className="tap h-12 rounded-[14px] text-[14px] font-bold inline-flex items-center justify-center gap-2"
          style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
        >
          <Send className="w-4 h-4" /> {L('Share in Telegram')}
        </button>
        <button onClick={copy} aria-label={L('Copy link')} className="tap w-12 h-12 rounded-[14px] flex items-center justify-center" style={{ backgroundColor: 'var(--elev)' }}>
          <Copy className="w-4 h-4" />
        </button>
        <button onClick={shareImage} aria-label={L('Share image')} className="tap w-12 h-12 rounded-[14px] flex items-center justify-center" style={{ backgroundColor: 'var(--elev)' }}>
          <ImageIcon className="w-4 h-4" />
        </button>
      </div>

      <div className="cru-card p-3.5 flex items-start gap-3">
        <Clock className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--ac2)' }} />
        <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          {server.connected && server.referrals
            ? L('Invited: {invited}. Confirmed their phone: {verified}. An invitation counts when your friend confirms their phone in the bot.', {
                invited: server.referrals.invited,
                verified: server.referrals.verified,
              })
            : L('Referral rewards start after the bot launch. Invites made now are remembered by your code, nothing is credited yet.')}
        </div>
      </div>
    </div>
  );
};
