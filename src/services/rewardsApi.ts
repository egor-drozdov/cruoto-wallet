/**
 * Typed client for the optional rewards server (bot/ Cloudflare Worker).
 * Offline-first: when VITE_REWARDS_API is not set (or the app runs outside Telegram) every call
 * returns { available: false } and the wallet keeps working without it.
 */
import { openedWithCheck } from './checkParam';

export interface GiftItem {
  id: string;
  type: 'regular' | 'unique';
  isUnique: boolean;
  title: string;
  emoji?: string;
  /** Absolute URL of a static preview image served by the rewards server. */
  imageUrl?: string;
  starCount?: number;
  number?: number;
  model?: string;
  symbol?: string;
  backdrop?: string;
  isFromBlockchain?: boolean;
  /** Unique gift name: public page is https://t.me/nft/<nftName>. The Bot API gives no TON NFT address. */
  nftName?: string;
  sendDate?: number;
}

export interface MeInfo {
  verified: boolean;
  points: number;
  walletTonAddress: string | null;
  refCode: string;
  refLink: string | null;
  completed: string[];
  distributionStarted: boolean;
}
export interface GateInfo { enabled: boolean; missing: string[]; unknown: string[] }
export interface QuestResult { granted: boolean; points: number; day?: string }
export interface ReferralInfo { refCode: string; invited: number; verified: number; rewardPerVerified: number }
export type LeaderboardInfo =
  | { started: false }
  | { started: true; entries: { rank: number; id: string; points: number; me: boolean }[]; me: { rank: number; points: number } | null };

export type ApiResult<T> =
  | { available: false }
  | { available: true; ok: true; data: T }
  | { available: true; ok: false; status: number; error: string };

const baseUrl = (): string => {
  const v = (import.meta.env as Record<string, string | undefined>).VITE_REWARDS_API;
  // note: keep the literal `import.meta.env` so Vite can inline it at build time
  return v ? v.replace(/\/+$/, '') : '';
};

function initData(): string {
  try {
    const w = (globalThis as unknown as { window?: { Telegram?: { WebApp?: { initData?: string } } } }).window;
    return w?.Telegram?.WebApp?.initData ?? '';
  } catch {
    return '';
  }
}

async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<ApiResult<T>> {
  const base = baseUrl();
  const auth = initData();
  // A check link carries a wallet key in the start parameter, which is part of the signed init data:
  // in that session nothing goes to our server.
  if (!base || !auth || openedWithCheck()) return { available: false };
  try {
    const res = await fetch(base + path, {
      method,
      headers: { Authorization: `tma ${auth}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || json.ok === false) {
      return { available: true, ok: false, status: res.status, error: String(json.error ?? 'error') };
    }
    return { available: true, ok: true, data: json as T };
  } catch {
    return { available: false }; // network down: behave as offline
  }
}

export const getMe = () => request<MeInfo>('GET', '/api/me');
export const getGate = () => request<GateInfo>('GET', '/api/gate');
export const setRewardsWallet = (address: string) => request<Record<string, never>>('POST', '/api/wallet', { address });
export const completeQuest = (quest: 'phone' | 'daily' | 'channel', channel?: string) =>
  request<QuestResult>('POST', '/api/quests/complete', { quest, channel });
export const submitPromo = (url: string) => request<{ id: number; status: 'pending' }>('POST', '/api/promo/submit', { url });
export const getReferrals = () => request<ReferralInfo>('GET', '/api/referrals');
export const getLeaderboard = () => request<LeaderboardInfo>('GET', '/api/leaderboard');

/** Gifts shown on the user's Telegram profile (read through the bot). Image URLs are made absolute. */
export async function fetchTelegramGifts(): Promise<ApiResult<{ gifts: GiftItem[] }>> {
  const r = await request<{ gifts: GiftItem[] }>('GET', '/api/gifts');
  if (!r.available || !r.ok) return r;
  const base = baseUrl();
  return {
    ...r,
    data: { gifts: (r.data.gifts ?? []).map((g) => ({ ...g, imageUrl: g.imageUrl ? base + g.imageUrl : undefined })) },
  };
}

/** Sends the already encrypted .cruoto file to the user's own chat with the bot. The server does not store it. */
export const sendBackupToChat = (content: string) => request<Record<string, never>>('POST', '/api/backup', { content });

/** True inside the Telegram app, where a browser download usually does nothing. */
export function isInsideTelegram(): boolean {
  try {
    const w = window as unknown as { Telegram?: { WebApp?: { initData?: string } } };
    return Boolean(w.Telegram?.WebApp?.initData);
  } catch {
    return false;
  }
}
