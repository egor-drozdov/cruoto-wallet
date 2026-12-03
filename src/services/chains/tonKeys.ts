import { mnemonicToSeedSync } from '@scure/bip39';
import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { keyPairFromSeed, mnemonicToPrivateKey, type KeyPair } from '@ton/crypto';
import { WalletContractV5R1 } from './tonWallet';
import { Buffer } from 'buffer';

/**
 * How the TON key is derived from the recovery phrase.
 * - standard: the TON documentation's scheme for 12/24-word BIP-39 phrases
 *   (BIP-39 seed, SLIP-0010 Ed25519, path m/44'/607'/{account}'), wallet W5 with the default subwallet.
 *   Other TON wallets that follow the docs show the same address.
 * - legacy: the scheme used by Cruoto before December 2026 (TON-native key from the words, the account
 *   number used as the W5 subwallet). Kept so wallets created earlier keep the address that holds their funds.
 */
export type TonScheme = 'standard' | 'legacy';

const SCHEME_KEY = 'cruoto_ton_derivation_v1';
const VAULT_KEY = 'cruoto_vault_v1';

export function getTonScheme(): TonScheme {
  try {
    const v = localStorage.getItem(SCHEME_KEY);
    if (v === 'standard' || v === 'legacy') return v;
    // A vault created before this setting existed used the legacy scheme.
    return localStorage.getItem(VAULT_KEY) ? 'legacy' : 'standard';
  } catch {
    return 'standard';
  }
}

export function setTonScheme(scheme: TonScheme): void {
  try {
    localStorage.setItem(SCHEME_KEY, scheme);
  } catch {
    // storage unavailable: getTonScheme falls back to the safe default
  }
}

const HARDENED = 0x80000000;

/** SLIP-0010 Ed25519 private key for a fully hardened path such as m/44'/607'/0'. */
export function slip10Ed25519(seed: Uint8Array, path: number[]): { key: Uint8Array; chainCode: Uint8Array } {
  let I = hmac(sha512, new TextEncoder().encode('ed25519 seed'), seed);
  let key = I.slice(0, 32);
  let chainCode = I.slice(32);
  for (const index of path) {
    const data = new Uint8Array(1 + 32 + 4);
    data[0] = 0;
    data.set(key, 1);
    new DataView(data.buffer).setUint32(33, (index | HARDENED) >>> 0, false);
    I = hmac(sha512, chainCode, data);
    key = I.slice(0, 32);
    chainCode = I.slice(32);
  }
  return { key, chainCode };
}

export interface TonKeys {
  keyPair: KeyPair;
  wallet: WalletContractV5R1;
}

/** Key pair and W5 wallet for an account, using the vault's scheme unless one is given. */
export async function tonKeys(mnemonic: string, accountIndex: number, scheme: TonScheme = getTonScheme()): Promise<TonKeys> {
  const cleaned = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ');
  let keyPair: KeyPair;
  let subwalletNumber: number;
  if (scheme === 'standard') {
    const seed = mnemonicToSeedSync(cleaned);
    const { key } = slip10Ed25519(seed, [44, 607, accountIndex]);
    keyPair = keyPairFromSeed(Buffer.from(key));
    subwalletNumber = 0;
  } else {
    keyPair = await mnemonicToPrivateKey(cleaned.split(' '));
    subwalletNumber = accountIndex;
  }
  const wallet = WalletContractV5R1.create({
    publicKey: keyPair.publicKey,
    walletId: { networkGlobalId: -239, context: { workchain: 0, subwalletNumber, walletVersion: 'v5r1' } },
  });
  return { keyPair, wallet };
}
