import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Share2, AlertTriangle, ExternalLink, Link2, Send, ChevronDown } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { NETWORKS, NETWORK_ORDER } from '../../services/chains/networks';
import { CoinIcon } from '../CoinIcon';
import { t as tr, L } from '../../i18n';
import type { ChainId } from '../../types/wallet';
import type { TranslationKey } from '../../i18n/en';
import { Aura } from '../ui/Aura';
import { buildPayLink, normalizeAmount, PAY_COMMENT_MAX } from '../../services/payLink';
import { buildShareUrl } from '../../services/referral';

function openTelegramShare(url: string) {
  const tg = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;
  if (tg?.openTelegramLink) tg.openTelegramLink(url);
  else window.open(url, '_blank', 'noopener');
}

/** "Pay me" link: amount and comment travel in the link; the payer confirms in their Send sheet. */
const PayMeLink: React.FC<{ address: string }> = ({ address }) => {
  const { showToast } = useWallet();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [comment, setComment] = useState('');
  const norm = normalizeAmount(amount);
  const link = norm ? buildPayLink({ address, amount: norm, comment }) : null;
  const text = comment.trim()
    ? L('Please send me {n} TON: {c}', { n: norm ?? '', c: comment.trim() })
    : L('Please send me {n} TON', { n: norm ?? '' });

  return (
    <div className="cru-card overflow-hidden">
      <button onClick={() => setOpen((v) => !v)} className="tap w-full p-4 flex items-center gap-3 text-left" aria-expanded={open}>
        <span className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}>
          <Link2 className="w-5 h-5" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[14px] font-bold">{L('Request an amount by link')}</span>
          <span className="block text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('Your friend opens it and pays in two taps')}
          </span>
        </span>
        <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: open ? '1fr' : '0fr' }}>
        <div className="overflow-hidden">
          <div className="px-4 pb-4 space-y-2.5">
            <div className="grid grid-cols-[1fr_1.4fr] gap-2">
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                placeholder={L('Amount, TON')}
                className="cru-input min-w-0 w-full px-3 h-11 text-[15px] font-semibold tabular-nums"
              />
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={PAY_COMMENT_MAX}
                placeholder={L('What for (optional)')}
                className="cru-input min-w-0 w-full px-3 h-11 text-[14px]"
              />
            </div>
            <div className="flex gap-2">
              <button
                disabled={!link}
                onClick={() => link && openTelegramShare(buildShareUrl(link, text))}
                className="tap flex-1 h-11 rounded-[14px] text-[14px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45"
                style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
              >
                <Send className="w-4 h-4" /> {L('Share in Telegram')}
              </button>
              <button
                disabled={!link}
                onClick={() => link && navigator.clipboard?.writeText(link).then(() => showToast(L('Link copied')), () => showToast(L('Could not copy')))}
                aria-label={L('Copy link')}
                className="tap w-11 h-11 rounded-[14px] flex items-center justify-center disabled:opacity-45"
                style={{ backgroundColor: 'var(--elev)' }}
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] leading-[15px]" style={{ color: 'var(--tx2)' }}>
              {L('The link has no secrets: only your address, the amount and the comment. You can post it anywhere.')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const NOTE_KEY: Record<ChainId, TranslationKey> = {
  TON: 'recv.note.ton',
  ETHEREUM: 'recv.note.evm',
  BASE: 'recv.note.evm',
  ARBITRUM: 'recv.note.evm',
  BNB: 'recv.note.evm',
  POLYGON: 'recv.note.evm',
  TRON: 'recv.note.tron',
  BITCOIN: 'recv.note.btc',
};

const USDT_TON_MASTER = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';

export const ReceiveModal: React.FC = () => {
  const { closeModal, activeAccount, showToast } = useWallet();
  const [network, setNetwork] = useState<ChainId>('TON');
  const [merchantMode, setMerchantMode] = useState(false);
  const [invoiceUsd, setInvoiceUsd] = useState('25');
  const [invoiceNote, setInvoiceNote] = useState('');

  const net = NETWORKS[network];
  const addr = activeAccount ? net.addressOf(activeAccount) : null;
  const displayAddr = addr ?? tr('recv.noAddress');
  // Invoice in USDT on TON: the link names the USDT jetton, so the payer's wallet sends USDT (6 decimals),
  // not TON. Without `jetton` the amount would be read as nanoTON (25 USDT would become 0.025 TON).
  const invoiceAmount = Math.max(0, Number(invoiceUsd) || 0);
  const qrPayload =
    merchantMode && network === 'TON' && addr
      ? `ton://transfer/${addr}?jetton=${USDT_TON_MASTER}&amount=${Math.round(invoiceAmount * 1e6)}&text=${encodeURIComponent(invoiceNote.slice(0, 120))}`
      : addr ?? '';

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{merchantMode ? 'Cruoto Pay' : tr('recv.title')}</h2>
        <button onClick={closeModal} aria-label={tr('common.close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[14px]" style={{ backgroundColor: 'var(--surf)' }}>
        <button
          onClick={() => setMerchantMode(false)}
          className="tap py-2 rounded-[11px] text-[13px] font-semibold"
          style={!merchantMode ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { color: 'var(--tx2)' }}
        >
          {tr('recv.standard')}
        </button>
        <button
          onClick={() => {
            setMerchantMode(true);
            setNetwork('TON');
          }}
          className="tap py-2 rounded-[11px] text-[13px] font-semibold"
          style={merchantMode ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { color: 'var(--tx2)' }}
        >
          Cruoto Pay Merchant
        </button>
      </div>

      {!merchantMode && (
        <div>
          <div className="text-[12px] font-semibold mb-1.5 px-1" style={{ color: 'var(--tx2)' }}>
            {tr('recv.network')}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {NETWORK_ORDER.map((id) => {
              const n = NETWORKS[id];
              const active = id === network;
              return (
                <button
                  key={id}
                  onClick={() => setNetwork(id)}
                  className="tap shrink-0 inline-flex items-center gap-2 pl-2 pr-3 h-10 rounded-full text-[13px] font-semibold"
                  style={
                    active
                      ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                      : { backgroundColor: 'var(--surf)', color: 'var(--tx)' }
                  }
                >
                  <CoinIcon symbol={n.iconSymbol} size={24} />
                  {n.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {merchantMode && (
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={invoiceUsd}
            onChange={(e) => setInvoiceUsd(e.target.value)}
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="USDT"
            className="cru-input px-3 h-11 text-[14px] font-semibold tabular-nums"
          />
          <input
            value={invoiceNote}
            onChange={(e) => setInvoiceNote(e.target.value)}
            placeholder={L('Order note')}
            maxLength={120}
            className="cru-input px-3 h-11 text-[14px]"
          />
        </div>
      )}

      <div className="cru-card p-5 flex flex-col items-center space-y-4">
        <div className="p-4 rounded-[20px] bg-white">
          {qrPayload ? (
            <QRCodeSVG value={qrPayload} size={184} />
          ) : (
            <div className="w-[184px] h-[184px] flex items-center justify-center text-center text-[12px] text-black/60">
              {tr('recv.noAddress')}
            </div>
          )}
        </div>
        {merchantMode && (
          <div className="text-center">
            <div className="text-[20px] font-bold tabular-nums">{invoiceUsd || '0'} USDT</div>
            <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
              {invoiceNote}
            </div>
            <div className="text-[11px] mt-1" style={{ color: 'var(--tx2)' }}>
              {L('The payment will appear in Recent activity once the network confirms it.')}
            </div>
          </div>
        )}
        {addr && (
          <div className="flex items-center gap-2.5 self-stretch px-1">
            <Aura key={addr} address={addr} size={40} className="aura-pop" />
            <div className="text-[11px] leading-[15px]" style={{ color: 'var(--tx2)' }}>
              {L('Your aura: a picture made from this address. Friends see it when they send to you.')}
            </div>
          </div>
        )}
        <div className="text-[12px] tabular-nums break-all text-center px-2" style={{ color: 'var(--tx2)' }}>
          {displayAddr}
        </div>
        <div className="w-full grid grid-cols-2 gap-2">
          <button
            disabled={!addr}
            onClick={() => {
              if (!addr) return;
              navigator.clipboard.writeText(addr);
              showToast(tr('recv.copied'));
            }}
            className="tap h-12 cru-btn-primary text-[14px] inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <Copy className="w-4 h-4" /> {tr('recv.copy')}
          </button>
          <button
            disabled={!addr}
            onClick={() => {
              if (!addr) return;
              if (navigator.share) {
                navigator.share({ title: 'Cruoto Wallet Address', text: addr }).catch(() => {});
              } else {
                navigator.clipboard.writeText(qrPayload);
                showToast(tr('recv.copied'));
              }
            }}
            className="tap h-12 cru-btn-outline text-[14px] inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <Share2 className="w-4 h-4" /> {tr('recv.share')}
          </button>
        </div>
        {addr && (
          <a
            href={net.addressUrl(addr)}
            target="_blank"
            rel="noreferrer"
            className="text-[12px] font-semibold inline-flex items-center gap-1"
            style={{ color: 'var(--ac2)' }}
          >
            {tr('recv.viewExplorer')} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {!merchantMode && network === 'TON' && addr && <PayMeLink address={addr} />}

      <div
        className="flex gap-3 p-3.5 rounded-[16px]"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))',
          border: '1px solid color-mix(in srgb, var(--warn) 38%, transparent)',
        }}
      >
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--warn)' }} />
        <div className="space-y-1">
          <div className="text-[13px] font-semibold">{tr('recv.onlyWarn', { net: net.label })}</div>
          <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
            {tr(NOTE_KEY[network])}
          </div>
        </div>
      </div>
    </>
  );
};
