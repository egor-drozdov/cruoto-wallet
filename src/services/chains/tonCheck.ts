/**
 * Crypto checks on TON, without a custodian.
 *
 * A check is a one-time W5 wallet. The sender funds it and shares a link that carries the one-time
 * wallet's 32-byte key. Whoever opens the link moves the whole balance to their own wallet.
 * - The key is derived from the sender's recovery phrase and the check number, so the sender can
 *   always take an unclaimed check back, even after reinstalling from the phrase.
 * - The key travels only inside the link (and the Telegram chat it is sent in). Our server never sees it:
 *   rewardsApi stays silent when the app was opened with a check link.
 */
import { mnemonicToSeedSync } from '@scure/bip39';
import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { keyPairFromSeed, type KeyPair } from '@ton/crypto';
import { SendMode, internal } from '@ton/core';
import { TonClient, WalletContractV5R1, fromNano } from '@ton/ton';
import { Buffer } from 'buffer';
import { BRAND_CONFIG } from '../../config/brand';

import { CHECK_PREFIX } from '../checkParam';
export { CHECK_PREFIX, openedWithCheck } from '../checkParam';
/** Extra TON put into the check to pay for opening the one-time wallet and sending the money on. */
export const CHECK_FEE_RESERVE_TON = 0.02;
export const CHECK_MIN_TON = 0.1;
export const CHECK_MAX_TON = 50;
/** Below this the check counts as claimed (only dust left). */
export const CHECK_EMPTY_TON = 0.005;

const toB64Url = (b: Uint8Array) =>
  Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function fromB64Url(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]{43}$/.test(s)) return null;
  const b = Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/') + '=', 'base64');
  return b.length === 32 ? new Uint8Array(b) : null;
}

/** Key of check number n for this recovery phrase. Same phrase and number give the same check. */
export function checkSeedFromMnemonic(mnemonic: string, n: number): Uint8Array {
  const cleaned = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ');
  const seed = mnemonicToSeedSync(cleaned);
  return hmac(sha512, seed, new TextEncoder().encode(`cruoto-check:${n}`)).slice(0, 32);
}

export interface CheckWallet {
  keyPair: KeyPair;
  wallet: WalletContractV5R1;
  /** user-friendly, non-bounceable (the wallet is not deployed until it is claimed) */
  address: string;
}

export function checkWallet(seed: Uint8Array): CheckWallet {
  const keyPair = keyPairFromSeed(Buffer.from(seed));
  const wallet = WalletContractV5R1.create({
    publicKey: keyPair.publicKey,
    walletId: { networkGlobalId: -239, context: { workchain: 0, subwalletNumber: 0, walletVersion: 'v5r1' } },
  });
  return { keyPair, wallet, address: wallet.address.toString({ bounceable: false, urlSafe: true }) };
}

export const buildCheckParam = (seed: Uint8Array) => CHECK_PREFIX + toB64Url(seed);

/** Returns the key from a start parameter such as chk_<43 chars>, or null. */
export function parseCheckParam(param: string | null | undefined): Uint8Array | null {
  if (!param || !param.startsWith(CHECK_PREFIX)) return null;
  return fromB64Url(param.slice(CHECK_PREFIX.length));
}

export function buildCheckLink(seed: Uint8Array): string {
  return `https://t.me/${BRAND_CONFIG.TELEGRAM_BOT_USERNAME}?startapp=${buildCheckParam(seed)}`;
}

const client = () => new TonClient({ endpoint: 'https://toncenter.com/api/v2/jsonRPC' });

/** Balance of a check in TON. */
export async function checkBalanceTon(address: string): Promise<number> {
  const { Address } = await import('@ton/core');
  const nano = await client().getBalance(Address.parse(address));
  return Number(fromNano(nano));
}

/**
 * Moves everything in the check to `to` (the claimer's own address, or the sender's when taking it back).
 * The one-time wallet is deployed by this same message, and the whole remaining balance is sent.
 */
export async function sweepCheck(seed: Uint8Array, to: string): Promise<void> {
  const { keyPair, wallet } = checkWallet(seed);
  const contract = client().open(wallet);
  const seqno = await contract.getSeqno();
  await contract.sendTransfer({
    seqno,
    secretKey: keyPair.secretKey,
    sendMode: SendMode.CARRY_ALL_REMAINING_BALANCE + SendMode.IGNORE_ERRORS,
    messages: [internal({ to, value: 0n, bounce: false, body: 'Cruoto check' })],
  });
}

/** Checks this device created (no keys: they are derived again from the phrase when needed). */
export interface StoredCheck {
  n: number;
  owner: string; // TON address of the account that funded it
  address: string;
  amountTon: number;
  createdAt: number;
}

const LIST_KEY = 'cruoto_checks_v1';

export function loadChecks(): StoredCheck[] {
  try {
    const v = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveCheck(c: StoredCheck): void {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify([c, ...loadChecks().filter((x) => x.n !== c.n)].slice(0, 100)));
  } catch {
    /* storage full: the check still exists on-chain and can be found again from the phrase */
  }
}

export const nextCheckNumber = (): number => loadChecks().reduce((m, c) => Math.max(m, c.n + 1), 0);

const SEEN_KEY = 'cruoto_checks_seen_v1';

/** Check links already handled on this device (stored by address, never by key). */
export function markCheckSeen(address: string): void {
  try {
    const s: string[] = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    if (!s.includes(address)) localStorage.setItem(SEEN_KEY, JSON.stringify([address, ...s].slice(0, 50)));
  } catch {
    /* ignore */
  }
}

export function isCheckSeen(address: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(SEEN_KEY) || '[]') as string[]).includes(address);
  } catch {
    return false;
  }
}
