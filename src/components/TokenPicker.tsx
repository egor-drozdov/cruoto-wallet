import React, { useEffect, useMemo, useState } from 'react';
import { Search, X, ChevronDown, Check } from 'lucide-react';
import type { TokenAsset } from '../types/wallet';
import { CoinIcon } from './CoinIcon';
import { networkLabel } from '../services/chains/networks';
import { formatCurrency } from '../services/blockchainRpc';
import { t as tr } from '../i18n';
import type { DisplayCurrency } from '../types/wallet';
import { Portal } from './ui/Portal';

interface TokenPickerProps {
  tokens: TokenAsset[];
  value: string;
  onChange: (id: string) => void;
  currency: DisplayCurrency;
  label?: string;
  disabled?: boolean;
  /** Show balances (Send) or only prices (Swap target). */
  showBalances?: boolean;
  /** Small pill (icon + symbol) for use beside an amount input. */
  compact?: boolean;
}

function fmtBalance(n: number): string {
  if (n === 0) return '0';
  return n >= 1 ? n.toFixed(4) : n.toPrecision(3);
}

/**
 * A button that shows the chosen asset and opens a searchable list of assets with logos,
 * the network each one lives on and the current balance.
 */
export const TokenPicker: React.FC<TokenPickerProps> = ({
  tokens,
  value,
  onChange,
  currency,
  label,
  disabled,
  showBalances = true,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const current = tokens.find((t) => t.id === value) ?? tokens[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const { mine, rest } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? tokens.filter(
          (t) =>
            t.symbol.toLowerCase().includes(q) ||
            t.name.toLowerCase().includes(q) ||
            networkLabel(t.chain).toLowerCase().includes(q)
        )
      : tokens;
    return {
      mine: showBalances ? filtered.filter((t) => t.balance > 0) : [],
      rest: showBalances ? filtered.filter((t) => !(t.balance > 0)) : filtered,
    };
  }, [tokens, query, showBalances]);

  const row = (t: TokenAsset) => (
    <button
      key={t.id}
      onClick={() => {
        onChange(t.id);
        setOpen(false);
        setQuery('');
      }}
      className="tap w-full flex items-center gap-3 p-2.5 rounded-[14px] text-left"
      style={{ backgroundColor: t.id === value ? 'var(--t1)' : 'transparent' }}
    >
      <CoinIcon symbol={t.symbol} verified={t.verified} size={40} />
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-semibold truncate">{t.symbol === 'CRU' ? '$CRU' : t.symbol}</div>
        <div className="text-[12px] truncate" style={{ color: 'var(--tx2)' }}>
          {networkLabel(t.chain)}
        </div>
      </div>
      <div className="text-right tabular-nums">
        {showBalances ? (
          <>
            <div className="text-[14px] font-semibold">{fmtBalance(t.balance)}</div>
            <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
              {formatCurrency(t.balance * t.priceUsd, currency)}
            </div>
          </>
        ) : (
          <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
            {t.priceUsd > 0 ? formatCurrency(t.priceUsd, currency) : '—'}
          </div>
        )}
      </div>
      {t.id === value && <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--ok)' }} />}
    </button>
  );

  return (
    <>
      {compact ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen(true)}
          aria-label={label}
          className="tap h-11 pl-2 pr-2.5 rounded-[14px] flex items-center gap-2 text-[14px] font-semibold disabled:opacity-70"
          style={{ backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
        >
          {current && <CoinIcon symbol={current.symbol} verified={current.verified} size={28} />}
          <span className="flex flex-col items-start leading-tight">
            <span>{current ? (current.symbol === 'CRU' ? '$CRU' : current.symbol) : '—'}</span>
            <span className="text-[10px] font-medium" style={{ color: 'var(--tx2)' }}>
              {current ? networkLabel(current.chain) : ''}
            </span>
          </span>
          <ChevronDown className="w-4 h-4" style={{ color: 'var(--tx2)' }} />
        </button>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen(true)}
          className="tap w-full h-14 px-3 rounded-[16px] flex items-center gap-3 text-left disabled:opacity-60"
          style={{ backgroundColor: 'var(--surf)' }}
          aria-label={label}
        >
          {current && <CoinIcon symbol={current.symbol} verified={current.verified} size={36} />}
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-semibold truncate">
              {current ? (current.symbol === 'CRU' ? '$CRU' : current.symbol) : '—'}
            </div>
            <div className="text-[12px] truncate" style={{ color: 'var(--tx2)' }}>
              {current ? networkLabel(current.chain) : ''}
              {current && showBalances ? ` · ${fmtBalance(current.balance)}` : ''}
            </div>
          </div>
          <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--tx2)' }} />
        </button>
      )}

      {open && (
        <Portal><div
          className="fixed inset-0 z-[96] flex items-end sm:items-center justify-center sm:p-4 anim-fade"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[430px] cru-sheet sheetin p-4 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <div className="text-[18px] font-bold">{tr('send.chooseAsset')}</div>
              <button onClick={() => setOpen(false)} aria-label={tr('common.close')} className="tap cru-icon-btn">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="flex items-center gap-2 px-3.5 h-11 rounded-[14px] mb-3"
              style={{ backgroundColor: 'var(--surf)' }}
            >
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--tx2)' }} />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr('send.searchAssets')}
                className="flex-1 bg-transparent outline-none text-[14px]"
                style={{ color: 'var(--tx)' }}
              />
            </div>
            <div className="overflow-y-auto space-y-0.5 pb-2">
              {mine.length > 0 && (
                <>
                  <div className="text-[12px] font-semibold px-2 pt-1 pb-1" style={{ color: 'var(--tx2)' }}>
                    {tr('send.yourAssets')}
                  </div>
                  {mine.map(row)}
                  <div className="text-[12px] font-semibold px-2 pt-3 pb-1" style={{ color: 'var(--tx2)' }}>
                    {tr('send.allAssets')}
                  </div>
                </>
              )}
              {rest.map(row)}
              {mine.length === 0 && rest.length === 0 && (
                <div className="text-center text-[13px] py-6" style={{ color: 'var(--tx2)' }}>
                  {tr('wallet.noResults')}
                </div>
              )}
            </div>
          </div>
        </div></Portal>
      )}
    </>
  );
};
