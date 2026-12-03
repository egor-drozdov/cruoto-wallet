import React, { useEffect, useMemo, useState } from 'react';
import { X, Clock } from 'lucide-react';
import { t as tr, L } from '../../i18n';
import { networkLabel } from '../../services/chains/networks';
import type { TxRecord } from '../../types/wallet';
import { TxRow } from './TxRow';
import { chainsPresent, daysAgo, filterTxs, groupByDay, type HistoryFilter } from './historyUtils';
import { Portal } from '../ui/Portal';

interface Props {
  activity: TxRecord[];
  onClose: () => void;
  onOpenTx: (tx: TxRecord) => void;
}

const PAGE = 40;

/** Full-screen list of every transaction: local records plus on-chain history. */
export const HistorySheet: React.FC<Props> = ({ activity, onClose, onOpenTx }) => {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const chains = useMemo(() => chainsPresent(activity), [activity]);
  const filtered = useMemo(() => filterTxs(activity, filter), [activity, filter]);
  const groups = useMemo(() => groupByDay(filtered.slice(0, limit)), [filtered, limit]);

  const chips: { id: string; label: string; value: HistoryFilter }[] = [
    { id: 'all', label: L('All'), value: 'all' },
    { id: 'send', label: tr('act.sent'), value: 'send' },
    { id: 'receive', label: tr('act.received'), value: 'receive' },
    { id: 'swap', label: tr('act.swap'), value: 'swap' },
    ...chains.map((c) => ({ id: `c-${c}`, label: networkLabel(c), value: { chain: c } as HistoryFilter })),
  ];
  const isActive = (v: HistoryFilter) => JSON.stringify(v) === JSON.stringify(filter);

  const dayLabel = (dayStart: number) => {
    const n = daysAgo(dayStart);
    if (n === 0) return L('Today');
    if (n === 1) return L('Yesterday');
    return new Date(dayStart).toLocaleDateString([], { day: 'numeric', month: 'long', year: n > 300 ? 'numeric' : undefined });
  };

  let rowIndex = 0;
  return (
    <Portal><div className="fixed inset-0 z-40 flex justify-center" style={{ backgroundColor: 'var(--bg)' }} role="dialog" aria-modal="true" aria-label={L('History')}>
      <div className="w-full max-w-[430px] flex flex-col sheetin h-full">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div>
            <h2 className="text-[22px] font-bold">{L('History')}</h2>
            <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
              {tr('act.count', { n: filtered.length })}
            </div>
          </div>
          <button onClick={onClose} aria-label={tr('common.close')} className="tap cru-icon-btn">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto px-4 py-2 no-scrollbar" style={{ scrollbarWidth: 'none' }}>
          {chips.map((c, i) => {
            const on = isActive(c.value);
            return (
              <button
                key={c.id}
                onClick={() => {
                  setFilter(c.value);
                  setLimit(PAGE);
                }}
                className="tap chip-in shrink-0 h-9 px-3.5 rounded-full text-[13px] font-semibold"
                style={{
                  animationDelay: `${i * 25}ms`,
                  backgroundColor: on ? 'var(--ac)' : 'var(--surf)',
                  color: on ? 'var(--acfg)' : 'var(--tx2)',
                }}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-10 space-y-4" style={{ paddingBottom: 'calc(40px + env(safe-area-inset-bottom, 0px))' }}>
          {groups.length === 0 ? (
            <div className="cru-card p-6 text-center anim-pop mt-2">
              <div className="w-12 h-12 mx-auto rounded-[14px] flex items-center justify-center" style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}>
                <Clock className="w-6 h-6" />
              </div>
              <div className="text-[15px] font-semibold mt-2">{tr('wallet.noActivity')}</div>
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.key} className="space-y-2">
                <div className="px-1 text-[12px] font-bold uppercase tracking-wide" style={{ color: 'var(--tx2)' }}>
                  {dayLabel(g.dayStart)}
                </div>
                {g.items.map((tx) => (
                  <TxRow key={tx.id} tx={tx} onOpen={onOpenTx} withExplorer timeOnly index={rowIndex++} />
                ))}
              </section>
            ))
          )}
          {filtered.length > limit && (
            <button
              onClick={() => setLimit((l) => l + PAGE)}
              className="tap w-full h-11 rounded-[12px] text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}
            >
              {L('Show more')}
            </button>
          )}
        </div>
      </div>
    </div></Portal>
  );
};
