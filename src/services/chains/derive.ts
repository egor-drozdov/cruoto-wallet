import { mnemonicToSeedSync } from '@scure/bip39';
import { HDKey } from '@scure/bip32';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { base58check, bech32 } from '@scure/base';

/** BIP-44 coin type 195 for TRON; BIP-84 (native segwit) for Bitcoin. */
export const TRON_PATH = (index: number) => `m/44'/195'/0'/0/${index}`;
export const BTC_PATH = (index: number) => `m/84'/0'/0'/0/${index}`;

function normalizeMnemonic(mnemonic: string): string {
  return mnemonic.trim().toLowerCase().replace(/\s+/g, ' ');
}

function deriveKey(mnemonic: string, path: string): Uint8Array {
  const seed = mnemonicToSeedSync(normalizeMnemonic(mnemonic));
  const key = HDKey.fromMasterSeed(seed).derive(path).privateKey;
  if (!key) throw new Error('Key derivation failed');
  return key;
}

export interface DerivedKey {
  privateKey: Uint8Array;
  address: string;
}

export function tronAddressFromPublicKey(uncompressedPublicKey: Uint8Array): string {
  const hash = keccak_256(uncompressedPublicKey.slice(1));
  const payload = new Uint8Array(21);
  payload[0] = 0x41;
  payload.set(hash.slice(-20), 1);
  return base58check(sha256).encode(payload);
}

export function deriveTron(mnemonic: string, index = 0): DerivedKey {
  const privateKey = deriveKey(mnemonic, TRON_PATH(index));
  const pub = secp256k1.getPublicKey(privateKey, false);
  return { privateKey, address: tronAddressFromPublicKey(pub) };
}

export function bitcoinAddressFromPublicKey(compressedPublicKey: Uint8Array): string {
  const hash160 = ripemd160(sha256(compressedPublicKey));
  return bech32.encode('bc', [0, ...bech32.toWords(hash160)]);
}

export function deriveBitcoin(mnemonic: string, index = 0): DerivedKey {
  const privateKey = deriveKey(mnemonic, BTC_PATH(index));
  const pub = secp256k1.getPublicKey(privateKey, true);
  return { privateKey, address: bitcoinAddressFromPublicKey(pub) };
}
