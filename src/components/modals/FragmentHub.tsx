import React, { useState } from 'react';
import { X, Star, Sparkles, AtSign, Phone } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';

export const FragmentHub: React.FC = () => {
  const { closeModal, activeAccount, feeTier, recordTx, showToast } = useWallet();
  const [fragCategory, setFragCategory] = useState<'stars' | 'premium' | 'username' | 'number'>('stars');
  const [fragTarget, setFragTarget] = useState('@username');
  const [fragPayAsset, setFragPayAsset] = useState<'TON' | 'USDT'>('USDT');
  const [fragQty, setFragQty] = useState('500');

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-bold">{L('Fragment Hub')}</h2>
          <p className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            Direct to Fragment TON smart contracts · {feeTier.swapFeePct}% fee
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

      <input
        value={fragTarget}
        onChange={(e) => setFragTarget(e.target.value)}
        placeholder={L('Recipient @username')}
        className="w-full cru-input px-3.5 h-12 text-[14px]"
      />

      <div className="grid grid-cols-2 gap-2">
        <input
          type="number"
          value={fragQty}
          onChange={(e) => setFragQty(e.target.value)}
          placeholder={fragCategory === 'stars' ? L('Stars Qty') : L('Months / TON')}
          className="cru-input px-3.5 h-12 text-[14px] tabular-nums"
        />
        <select
          value={fragPayAsset}
          onChange={(e) => setFragPayAsset(e.target.value as 'TON' | 'USDT')}
          className="cru-input px-3 h-12 text-[13px] font-semibold"
        >
          <option value="USDT">{L('Pay in USDT')}</option>
          <option value="TON">{L('Pay in TON')}</option>
        </select>
      </div>

      <button
        onClick={() => {
          recordTx({
            hash: `SIM-FRAG-${Date.now().toString(36).toUpperCase()}`,
            type: 'fragment',
            chain: 'TON',
            status: 'simulated',
            from: activeAccount?.tonAddress ?? '',
            to: 'Fragment Official Smart Contract',
            symbol: fragPayAsset,
            amount: Number(fragQty) * 0.015,
            usdValue: Number(fragQty) * 0.015,
            networkFeeNative: 0,
            networkFeeSymbol: 'TON',
            networkFeeUsd: 0,
            dexRoute: fragPayAsset === 'USDT' ? 'STON.fi USDT→TON → Fragment' : 'Direct Fragment',
          });
          showToast(L('Simulated Fragment {category} payload for {target}.', { category: fragCategory, target: fragTarget }));
          closeModal();
        }}
        className="tap w-full h-[54px] cru-btn-primary text-[16px]"
      >
        {L('Preview Fragment Order')}
      </button>
    </>
  );
};
