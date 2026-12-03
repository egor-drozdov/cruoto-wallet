/**
 * "Pay me" links: t.me/<bot>?startapp=pay_<base64url JSON {a, m, c}>.
 * a = TON address to pay, m = amount in TON (text), c = optional comment.
 * Nothing secret is inside, so the link can be posted anywhere. The payer still sees the address and its
 * aura and confirms the transfer in the normal Send sheet.
 */
import { Address } from '@ton/core';
import { BRAND_CONFIG } from '../config/brand';

export const PAY_PREFIX = 'pay_';
export const PAY_MAX_TON = 1_000_000;
export const PAY_COMMENT_MAX = 64;

export interface PayRequest {
  address: string;
  amount: string; // TON, decimal text with a dot
  comment: string;
}

const b64url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const unb64url = (s: string) => {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

// eslint-disable-next-line no-control-regex
const cleanComment = (c: string) => c.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, PAY_COMMENT_MAX);

/** Normalises an amount like "1,5" to "1.5"; null when it is not a sensible TON amount. */
export function normalizeAmount(input: string): string | null {
  const v = input.trim().replace(',', '.');
  if (!/^\d{1,7}(\.\d{1,9})?$/.test(v)) return null;
  const n = Number(v);
  if (!(n > 0 && n <= PAY_MAX_TON)) return null;
  return n.toFixed(9).replace(/\.?0+$/, '');
}

export function buildPayParam(req: PayRequest): string {
  const amount = normalizeAmount(req.amount);
  if (!amount) throw new Error('bad amount');
  const address = Address.parse(req.address).toString({ bounceable: false, urlSafe: true });
  const body: Record<string, string> = { a: address, m: amount };
  const c = cleanComment(req.comment);
  if (c) body.c = c;
  return PAY_PREFIX + b64url(JSON.stringify(body));
}

export function buildPayLink(req: PayRequest): string {
  return `https://t.me/${BRAND_CONFIG.TELEGRAM_BOT_USERNAME}?startapp=${buildPayParam(req)}`;
}

/** Reads a start parameter; null for anything malformed (wrong address, amount, size). */
export function parsePayParam(param: string | null | undefined): PayRequest | null {
  if (!param || !param.startsWith(PAY_PREFIX) || param.length > 512) return null;
  const raw = param.slice(PAY_PREFIX.length);
  if (!/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    const o = JSON.parse(unb64url(raw)) as Record<string, unknown>;
    if (typeof o.a !== 'string' || typeof o.m !== 'string') return null;
    const amount = normalizeAmount(o.m);
    if (!amount) return null;
    const address = Address.parse(o.a).toString({ bounceable: false, urlSafe: true });
    return { address, amount, comment: typeof o.c === 'string' ? cleanComment(o.c) : '' };
  } catch {
    return null;
  }
}
