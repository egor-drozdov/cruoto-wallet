/**
 * Sub-accounts all come from one secret phrase, so "removing" one only hides it in the app.
 * Funds stay on chain and the account can be restored at any time.
 */
export const HIDDEN_ACCOUNTS_KEY = 'cruoto_hidden_accounts_v1';

export function parseHidden(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out = parsed.filter((x): x is number => Number.isInteger(x) && x > 0);
    return Array.from(new Set(out)).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function readHidden(): number[] {
  try {
    return parseHidden(localStorage.getItem(HIDDEN_ACCOUNTS_KEY));
  } catch {
    return [];
  }
}

export function writeHidden(list: number[]): void {
  try {
    localStorage.setItem(HIDDEN_ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // storage unavailable: hidden state is lost on reload, nothing else breaks
  }
}

/** Visible account indices. Account 0 can never be hidden. */
export function visibleIndices(all: number[], hidden: number[]): number[] {
  return all.filter((i) => i === 0 || !hidden.includes(i));
}

/** An account may be hidden when it is not the main one and at least one other stays visible. */
export function canHide(index: number, all: number[], hidden: number[]): boolean {
  if (index === 0) return false;
  if (!all.includes(index) || hidden.includes(index)) return false;
  return visibleIndices(all, hidden).filter((i) => i !== index).length >= 1;
}

export function hideIndex(index: number, all: number[], hidden: number[]): number[] {
  if (!canHide(index, all, hidden)) return hidden;
  return [...hidden, index].sort((a, b) => a - b);
}

export function restoreIndex(index: number, hidden: number[]): number[] {
  return hidden.filter((i) => i !== index);
}
