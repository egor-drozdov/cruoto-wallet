import { describe, expect, it } from 'vitest';
import { deriveBitcoin, deriveTron } from './derive';

// Standard BIP-39 test mnemonic. Expected addresses come from the BIP-84 specification (Bitcoin)
// and from independent implementations (see scripts/crosscheck-derivation.py).
const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

describe('multi-chain key derivation', () => {
  it('derives the BIP-84 test vector for the first Bitcoin receive address', () => {
    expect(deriveBitcoin(MNEMONIC, 0).address).toBe('bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu');
  });

  it('derives the second Bitcoin receive address', () => {
    expect(deriveBitcoin(MNEMONIC, 1).address).toBe('bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g');
  });

  it('derives the widely published TRON address for the test mnemonic (m/44\'/195\'/0\'/0/0)', () => {
    expect(deriveTron(MNEMONIC, 0).address).toBe('TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH');
    expect(deriveTron(MNEMONIC, 1).address).not.toBe(deriveTron(MNEMONIC, 0).address);
  });
});
