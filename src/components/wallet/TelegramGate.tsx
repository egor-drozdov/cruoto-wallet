import React from 'react';
import { ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BRAND_CONFIG } from '../../config/brand';
import { L } from '../../i18n';

/** True when the page runs inside Telegram (initData present, or Telegram launch parameters in the URL). */
export function isInsideTelegram(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { Telegram?: { WebApp?: { initData?: string } }; TelegramWebviewProxy?: unknown };
  return (
    Boolean(w.Telegram?.WebApp?.initData) ||
    Boolean(w.TelegramWebviewProxy) ||
    window.location.hash.includes('tgWebAppData') ||
    window.location.search.includes('tgWebAppData')
  );
}

export const TelegramGate: React.FC = () => {
  const url = `https://t.me/${BRAND_CONFIG.TELEGRAM_BOT_USERNAME}`;
  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-10 text-center"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--tx)', fontFamily: 'var(--ff)' }}
    >
      <div className="relative w-24 h-24 flex items-center justify-center anim-pop">
        <span className="orb-ring absolute inset-0 rounded-full" style={{ backgroundColor: 'var(--t2)' }} />
        <span
          className="relative w-20 h-20 rounded-[26px] flex items-center justify-center text-[38px] font-extrabold orb-float"
          style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
        >
          C
        </span>
      </div>
      <h1 className="text-[28px] font-extrabold mt-6 tracking-[-0.02em] chip-in">{L('Open Cruoto in Telegram')}</h1>
      <p className="text-[15px] leading-[22px] mt-2 max-w-[320px] chip-in" style={{ color: 'var(--tx2)', animationDelay: '80ms' }}>
        {L('Cruoto Wallet lives inside Telegram as a Mini App. Open it there to create or restore your wallet.')}
      </p>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="tap cru-btn-primary mt-6 h-14 px-8 text-[16px] font-bold inline-flex items-center justify-center gap-2 chip-in"
        style={{ animationDelay: '160ms' }}
      >
        {L('Open in Telegram')} <ExternalLink className="w-4 h-4" />
      </a>
      <div className="mt-8 p-3.5 rounded-[20px] bg-white inline-flex chip-in" style={{ animationDelay: '240ms' }}>
        <QRCodeSVG value={url} size={150} />
      </div>
      <p className="text-[12px] mt-3 chip-in" style={{ color: 'var(--tx2)', animationDelay: '300ms' }}>
        {L('Or scan the code with your phone')}
      </p>
    </div>
  );
};
