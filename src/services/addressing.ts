import type { CoinChain } from '../types/wallet';

/** The four address families the wallet understands. */
export type AddressFamily = 'TON' | 'EVM' | 'TRON' | 'BITCOIN';

const TON_RE = /^(EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}$/;
const TON_RAW_RE = /^-?[01]:[a-fA-F0-9]{64}$/;
const EVM_RE = /^0x[a-fA-F0-9]{40}$/;
const TRON_RE = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const BTC_BECH32_RE = /^(bc1)[ac-hj-np-z02-9]{11,71}$/i;
const BTC_LEGACY_RE = /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/;

/**
 * Looks at the shape of an address and says which network family it belongs to.
 * It checks format only, not checksums, so it is a guard against pasting into the wrong network.
 */
export function classifyAddress(address: string): AddressFamily | null {
  const a = address.trim();
  if (!a) return null;
  if (EVM_RE.test(a)) return 'EVM';
  if (TON_RE.test(a) || TON_RAW_RE.test(a)) return 'TON';
  if (TRON_RE.test(a)) return 'TRON';
  if (BTC_BECH32_RE.test(a) || BTC_LEGACY_RE.test(a)) return 'BITCOIN';
  return null;
}

/** Address family a network expects, or null for networks the wallet cannot send on. */
export function chainFamily(chain: CoinChain): AddressFamily | null {
  switch (chain) {
    case 'TON':
      return 'TON';
    case 'ETHEREUM':
    case 'BASE':
    case 'ARBITRUM':
    case 'BNB':
    case 'POLYGON':
      return 'EVM';
    case 'TRON':
      return 'TRON';
    case 'BITCOIN':
      return 'BITCOIN';
    default:
      return null;
  }
}

/**
 * Returns the detected and expected families when an address clearly belongs to another family
 * than the selected network, otherwise null.
 */
export function addressMismatch(
  address: string,
  chain: CoinChain
): { detected: AddressFamily; expected: AddressFamily } | null {
  const expected = chainFamily(chain);
  const detected = classifyAddress(address);
  if (!expected || !detected || detected === expected) return null;
  return { detected, expected };
}

export const FAMILY_LABEL: Record<AddressFamily, string> = {
  TON: 'TON',
  EVM: 'EVM (0x)',
  TRON: 'TRON (T…)',
  BITCOIN: 'Bitcoin',
};
