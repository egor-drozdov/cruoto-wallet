import type { TxRecord } from '../../types/wallet';

export type HistoryFilter = 'all' | 'send' | 'receive' | 'swap' | { chain: string };

export interface DayGroup {
  /** Local calendar day, YYYY-MM-DD. */
  key: string;
  /** Local midnight of that day (ms). */
  dayStart: number;
  items: TxRecord[];
}

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Merges local records with network history (local wins on the same hash), newest first. */
export function mergeActivity(local: TxRecord[], chain: TxRecord[]): TxRecord[] {
  const seen = new Set(local.map((t) => t.hash));
  return [...local, ...chain.filter((c) => !seen.has(c.hash))].sort((a, b) => b.timestamp - a.timestamp);
}

export function matchesFilter(tx: TxRecord, f: HistoryFilter): boolean {
  if (f === 'all') return true;
  if (typeof f === 'object') return tx.chain === f.chain;
  return tx.type === f;
}

export function filterTxs(txs: TxRecord[], f: HistoryFilter): TxRecord[] {
  return txs.filter((t) => matchesFilter(t, f));
}

/** Groups newest-first records by local day, keeping the order. */
export function groupByDay(txs: TxRecord[]): DayGroup[] {
  const groups: DayGroup[] = [];
  const sorted = [...txs].sort((a, b) => b.timestamp - a.timestamp);
  for (const tx of sorted) {
    const key = dayKey(tx.timestamp);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(tx);
    else {
      const d = new Date(tx.timestamp);
      groups.push({ key, dayStart: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), items: [tx] });
    }
  }
  return groups;
}

/** 0 = today, 1 = yesterday, otherwise the number of days ago. */
export function daysAgo(dayStart: number, now: number = Date.now()): number {
  const n = new Date(now);
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  return Math.round((today - dayStart) / 86_400_000);
}

/** Networks that actually appear in the list, in first-seen order. */
export function chainsPresent(txs: TxRecord[]): string[] {
  return [...new Set(txs.map((t) => t.chain))];
}
