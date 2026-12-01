import React, { useState } from 'react';
import { X, Globe, AlertTriangle } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { checkPhishingDomain } from '../../services/cryptoCore';
import { L } from '../../i18n';

export const DappScanner: React.FC = () => {
  const { closeModal } = useWallet();
  const [dappUrl, setDappUrl] = useState('');

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold flex items-center gap-2">
          <Globe className="w-5 h-5" style={{ color: 'var(--ac2)' }} /> {L('dApp Firewall')}
        </h2>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>
      <p className="text-[13px]" style={{ color: 'var(--tx2)' }}>
        {L('Paste a TON Connect 2.0 / WalletConnect v2 URI or dApp domain to inspect before connecting:')}
      </p>
      <input
        value={dappUrl}
        onChange={(e) => setDappUrl(e.target.value)}
        placeholder={L('e.g. app.ston.fi or ton-airdrop-claim.xyz')}
        className="w-full cru-input px-3.5 h-12 text-[14px]"
      />
      {dappUrl.trim() && (() => {
        const res = checkPhishingDomain(dappUrl);
        return res.isPhishing ? (
          <div
            className="p-4 rounded-[16px] text-[13px] space-y-1"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bad) 14%, var(--surf))',
              color: 'var(--bad)',
            }}
          >
            <div className="font-bold">{L('PHISHING DOMAIN DETECTED')}</div>
            <div>{res.reason}</div>
          </div>
        ) : (
          <div
            className="p-4 rounded-[16px] text-[13px] flex items-start gap-2.5"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))',
              color: 'var(--warn)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {L('Not on local phishing blocklist. Always verify the exact domain before signing.')}
            </span>
          </div>
        );
      })()}
    </>
  );
};
