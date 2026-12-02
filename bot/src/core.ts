/** Pure helpers (Web Crypto only, no Worker globals) so they run unchanged in tests. */

const enc = new TextEncoder();

export const toHex = (buf: ArrayBuffer | Uint8Array): string =>
  [...(buf instanceof Uint8Array ? buf : new Uint8Array(buf))].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function hmacSha256(key: string | Uint8Array, data: string): Promise<Uint8Array> {
  const keyBytes = typeof key === 'string' ? enc.encode(key) : key;
  const k = await crypto.subtle.importKey('raw', keyBytes as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ---------- Telegram WebApp initData ---------- */

export interface TgUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface InitData {
  user: TgUser;
  authDate: number;
  startParam?: string;
}

export type InitDataResult = { ok: true; data: InitData } | { ok: false; reason: 'malformed' | 'bad_hash' | 'expired' | 'no_user' };

/**
 * Verifies Telegram WebApp initData exactly as documented:
 * secret_key = HMAC_SHA256(key = "WebAppData", message = bot_token)
 * hash = hex(HMAC_SHA256(key = secret_key, message = data_check_string))
 * data_check_string = all received fields except `hash`, sorted by key, "key=value" joined with "\n".
 */
export async function verifyInitData(initData: string, botToken: string, nowSec: number, maxAgeSec = 86400): Promise<InitDataResult> {
  if (!initData || !botToken) return { ok: false, reason: 'malformed' };
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return { ok: false, reason: 'malformed' };
  const pairs: string[] = [];
  for (const [k, v] of params.entries()) if (k !== 'hash') pairs.push(`${k}=${v}`);
  pairs.sort();
  const secret = await hmacSha256('WebAppData', botToken);
  const expected = toHex(await hmacSha256(secret, pairs.join('\n')));
  if (!timingSafeEqualHex(expected, hash)) return { ok: false, reason: 'bad_hash' };
  const authDate = Number(params.get('auth_date'));
  if (!Number.isFinite(authDate) || authDate <= 0) return { ok: false, reason: 'malformed' };
  if (nowSec - authDate > maxAgeSec || authDate - nowSec > 300) return { ok: false, reason: 'expired' };
  let user: TgUser;
  try {
    user = JSON.parse(params.get('user') ?? '');
  } catch {
    return { ok: false, reason: 'no_user' };
  }
  if (!user || typeof user.id !== 'number' || !Number.isSafeInteger(user.id)) return { ok: false, reason: 'no_user' };
  return { ok: true, data: { user, authDate, startParam: params.get('start_param') ?? undefined } };
}

/** Builds a signed initData string (used by tests and local tooling). */
export async function signInitData(fields: Record<string, string>, botToken: string): Promise<string> {
  const pairs = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort();
  const secret = await hmacSha256('WebAppData', botToken);
  const hash = toHex(await hmacSha256(secret, pairs.join('\n')));
  const p = new URLSearchParams(fields);
  p.set('hash', hash);
  return p.toString();
}

/* ---------- Phone hashing ---------- */

/** Keeps digits only. Telegram sends contacts as international numbers, with or without "+". */
export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '').replace(/^0+/, '');
}

/**
 * HMAC-SHA256(key = secret salt, message = digits). A keyed hash is the safe form of "salted SHA-256":
 * phone numbers have few possibilities, so without the secret salt the hash could be brute-forced.
 * Rotating the salt would break "one phone = one account", so never change it after launch.
 */
export async function hashPhone(rawPhone: string, salt: string): Promise<string> {
  const digits = normalizePhone(rawPhone);
  if (digits.length < 7 || digits.length > 15) throw new Error('bad_phone');
  if (!salt || salt.length < 16) throw new Error('weak_salt');
  return toHex(await hmacSha256(salt, `phone:${digits}`));
}

/** Optional weak heuristic: reject numbers starting with country/prefix blocks listed by the operator (digits). */
export function isBlockedPhone(rawPhone: string, blockedPrefixes: string[]): boolean {
  const digits = normalizePhone(rawPhone);
  return blockedPrefixes.some((p) => p && digits.startsWith(normalizePhone(p)));
}

/* ---------- Misc ---------- */

export const utcDay = (nowMs: number): string => new Date(nowMs).toISOString().slice(0, 10);

export const parseList = (v: string | undefined): string[] =>
  (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export function parseAdminIds(v: string | undefined): Set<number> {
  return new Set(parseList(v).map(Number).filter((n) => Number.isSafeInteger(n) && n > 0));
}

const REF_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export function generateRefCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => REF_ALPHABET[b % REF_ALPHABET.length]).join('');
}
export const isRefCode = (s: string): boolean => /^[a-z2-9]{8}$/.test(s);

/** Extracts the ref code from "ref_<code>" (/start payload or startapp param). */
export function parseRefPayload(payload: string | undefined | null): string | null {
  // ref_<code> from the bot, or ref_<code>_<name> from the app's invite link (the name is only for display)
  const m = /^ref_([a-z2-9]{8})(?:_[A-Za-z0-9_-]{1,200})?$/.exec(payload ?? '');
  return m ? m[1] : null;
}

/** TON address: friendly (48 base64url chars, EQ/UQ/kQ/0Q prefix) or raw "0:<64 hex>". */
export function isTonAddress(a: string): boolean {
  return /^[A-Za-z0-9_-]{48}$/.test(a) || /^-?[01]:[0-9a-fA-F]{64}$/.test(a);
}

const PROMO_HOSTS = ['tiktok.com', 'instagram.com'];
/** Accepts only https TikTok / Instagram links. Returns the normalised URL (no query/hash) or null. */
export function normalizePromoUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!PROMO_HOSTS.some((h) => host === h || host.endsWith('.' + h))) return null;
  if (u.pathname.length < 3) return null;
  return `https://${host}${u.pathname.replace(/\/+$/, '')}`.slice(0, 300);
}

/* ---------- Rate limit (fixed window, in-memory per isolate) ---------- */

export class RateLimiter {
  private hits = new Map<string, { start: number; n: number }>();
  constructor(private limit: number, private windowMs: number) {}
  /** true if the call is allowed. */
  allow(key: string, nowMs: number): boolean {
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (nowMs - v.start >= this.windowMs) this.hits.delete(k);
    const cur = this.hits.get(key);
    if (!cur || nowMs - cur.start >= this.windowMs) {
      this.hits.set(key, { start: nowMs, n: 1 });
      return true;
    }
    cur.n++;
    return cur.n <= this.limit;
  }
}
