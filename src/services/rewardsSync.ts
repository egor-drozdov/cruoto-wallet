/**
 * Keeps the app in step with the Cruoto bot server (only inside Telegram, only when VITE_REWARDS_API is set):
 * - registers the Telegram user on first open (the server reads an invite from the start parameter);
 * - remembers the public TON address of the first real account (never a decoy) so the bot can show it;
 * - exposes the server's referral code, points and invite counts to the Bonuses screens.
 * Nothing secret is sent: the server receives only the signed Telegram init data and a public address.
 */
import { useSyncExternalStore } from 'react';
import { completeQuest, getMe, getReferrals, setRewardsWallet, type MeInfo, type ReferralInfo } from './rewardsApi';

export interface RewardsServerState {
  /** false until the first answer, and when the server is not reachable or not configured */
  connected: boolean;
  me: MeInfo | null;
  referrals: ReferralInfo | null;
}

let state: RewardsServerState = { connected: false, me: null, referrals: null };
const listeners = new Set<() => void>();
const set = (next: Partial<RewardsServerState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export function useRewardsServer(): RewardsServerState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

let inflight: Promise<void> | null = null;

/** Loads the user record and invite counts. Safe to call often: concurrent calls share one request. */
export function refreshRewards(): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    const me = await getMe();
    if (!me.available || !me.ok) {
      set({ connected: false });
      return;
    }
    const refs = await getReferrals();
    set({ connected: true, me: me.data, referrals: refs.available && refs.ok ? refs.data : state.referrals });
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

const WALLET_KEY = 'cruoto_rewards_wallet_v1';

/** Sends the public TON address once per address. Decoy accounts are never sent. */
export async function syncWalletAddress(account: { tonAddress?: string; isDecoy?: boolean } | null | undefined): Promise<void> {
  const address = account?.tonAddress;
  if (!address || account?.isDecoy) return;
  try {
    if (localStorage.getItem(WALLET_KEY) === address) return;
  } catch {
    /* storage blocked: just try */
  }
  const r = await setRewardsWallet(address);
  if (!r.available) return;
  // 409 wallet_taken: this address already belongs to another Telegram account; do not retry every launch.
  if (r.ok || r.status === 409) {
    try {
      localStorage.setItem(WALLET_KEY, address);
    } catch {
      /* ignore */
    }
  }
  if (r.ok) await refreshRewards();
}

/** Daily check-in on the server as well (the server grants it once per UTC day). */
export async function claimDailyOnServer(): Promise<void> {
  const r = await completeQuest('daily');
  if (r.available && r.ok) await refreshRewards();
}

/** Current state outside React (tests, logging). */
export const getRewardsState = (): RewardsServerState => state;

/** Test helper. */
export function _resetRewardsState() {
  state = { connected: false, me: null, referrals: null };
  inflight = null;
}
