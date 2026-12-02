import { Address } from '@ton/core';
import { classifyAddress } from './addressing';

/**
 * Address poisoning guard.
 *
 * Scammers create an address whose start and end match one the user already knows (their own,
 * a contact, a past counterparty) and send it a tiny or zero transfer, so it shows up in history.
 * People copy it from there, check only the first and last characters, and send funds to the scammer.
 * This module finds a known address that looks like the candidate but is not the same account.
 */

/** Same account written differently (EVM case, TON bounceable/non-bounceable forms) compares equal. */
export function sameAccount(a: string, b: string): boolean {
  const x = a.trim();
  const y = b.trim();
  if (x === y) return true;
  const fx = classifyAddress(x);
  if (!fx || fx !== classifyAddress(y)) return false;
  if (fx === 'EVM') return x.toLowerCase() === y.toLowerCase();
  if (fx === 'TON') {
    try {
      return Address.parse(x).equals(Address.parse(y));
    } catch {
      return false;
    }
  }
  return false;
}

/** The part people actually look at: the characters after the fixed network prefix. */
function body(address: string): string {
  const a = address.trim();
  if (/^0x/i.test(a)) return a.slice(2).toLowerCase();
  if (/^bc1/i.test(a)) return a.slice(4).toLowerCase(); // bc1q / bc1p
  if (/^(EQ|UQ|kQ|0Q)/.test(a)) return a.slice(2);
  if (/^T/.test(a)) return a.slice(1);
  return a;
}

/**
 * Returns the known address that the candidate imitates, or null.
 * A match is the same network family, a different account, and equal first 3 and last 3 characters
 * of the visible part (real poisoning addresses usually copy 4 to 6 on each side).
 */
export function findLookalike(candidate: string, known: Iterable<string>): string | null {
  const c = candidate.trim();
  const family = classifyAddress(c);
  if (!family) return null;
  const cb = body(c);
  if (cb.length < 12) return null;
  for (const k of known) {
    if (!k || classifyAddress(k) !== family || sameAccount(c, k)) continue;
    const kb = body(k);
    if (cb.slice(0, 3) === kb.slice(0, 3) && cb.slice(-3) === kb.slice(-3)) return k.trim();
  }
  return null;
}
