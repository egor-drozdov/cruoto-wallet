import { describe, it, expect } from 'vitest';
import { dayKey, mergeActivity, filterTxs, groupByDay, daysAgo, chainsPresent } from './historyUtils';
import type { TxRecord } from '../../types/wallet';

const mk = (o: Partial<TxRecord>): TxRecord => ({
  id: o.id ?? 'x', hash: o.hash ?? 'h', type: 'send', chain: 'TON', status: 'confirmed', timestamp: 0,
  from: '', to: '', symbol: 'TON', amount: 1, usdValue: 0, networkFeeNative: 0, networkFeeSymbol: 'TON', networkFeeUsd: 0, ...o,
});
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('history helpers', () => {
  it('merges and prefers local record', () => {
    const r = mergeActivity([mk({ id: 'a', hash: '1', timestamp: 5 })], [mk({ id: 'c1', hash: '1', timestamp: 6 }), mk({ id: 'c2', hash: '2', timestamp: 9 })]);
    expect(r.map((t) => t.id)).toEqual(['c2', 'a']);
  });
  it('groups by local day, newest first', () => {
    const g = groupByDay([mk({ id: 'a', timestamp: at(2026, 1, 1) }), mk({ id: 'b', timestamp: at(2026, 1, 2, 9) }), mk({ id: 'c', timestamp: at(2026, 1, 2, 18) })]);
    expect(g.map((x) => x.key)).toEqual(['2026-01-02', '2026-01-01']);
    expect(g[0].items.map((t) => t.id)).toEqual(['c', 'b']);
  });
  it('filters by type and chain', () => {
    const l = [mk({ id: 'a', type: 'send' }), mk({ id: 'b', type: 'receive', chain: 'BITCOIN' }), mk({ id: 'c', type: 'swap' })];
    expect(filterTxs(l, 'all')).toHaveLength(3);
    expect(filterTxs(l, 'receive').map((t) => t.id)).toEqual(['b']);
    expect(filterTxs(l, { chain: 'BITCOIN' }).map((t) => t.id)).toEqual(['b']);
    expect(chainsPresent(l)).toEqual(['TON', 'BITCOIN']);
  });
  it('computes days ago', () => {
    const now = at(2026, 3, 10, 15);
    expect(daysAgo(new Date(2026, 2, 10).getTime(), now)).toBe(0);
    expect(daysAgo(new Date(2026, 2, 9).getTime(), now)).toBe(1);
    expect(dayKey(at(2026, 3, 5))).toBe('2026-03-05');
  });
});
