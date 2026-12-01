import { describe, expect, it } from 'vitest';
import { hex } from '@scure/base';
import { Buffer } from 'buffer';
import { slip10Ed25519, tonKeys } from './tonKeys';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

describe('TON key derivation', () => {
  it('matches the official SLIP-0010 Ed25519 test vector 1', () => {
    const seed = hex.decode('000102030405060708090a0b0c0d0e0f');
    const master = slip10Ed25519(seed, []);
    expect(hex.encode(master.key)).toBe('2b4be7f19ee27bbf30c667b642d5f4aa69fd169872f8fc3059c08ebae2eb19e7');
    expect(hex.encode(master.chainCode)).toBe('90046a93de5380a72b5e45010748567d5ea02bbf6522f979e05c0d8d8ca9fffb');
    expect(hex.encode(slip10Ed25519(seed, [0]).key)).toBe('68e0fe46dfb67e368c75379acec591dad19df3cde26e63b93a8e704f1dade7a3');
  });

  it('standard scheme: different keys per account, legacy scheme: same key with different subwallets', async () => {
    const s0 = await tonKeys(MNEMONIC, 0, 'standard');
    const s1 = await tonKeys(MNEMONIC, 1, 'standard');
    expect(Buffer.from(s0.keyPair.publicKey).equals(Buffer.from(s1.keyPair.publicKey))).toBe(false);
    const l0 = await tonKeys(MNEMONIC, 0, 'legacy');
    const l1 = await tonKeys(MNEMONIC, 1, 'legacy');
    expect(Buffer.from(l0.keyPair.publicKey).equals(Buffer.from(l1.keyPair.publicKey))).toBe(true);
    expect(l0.wallet.address.equals(l1.wallet.address)).toBe(false);
    expect(s0.wallet.address.equals(l0.wallet.address)).toBe(false);
  });

  it('keeps the legacy address that existing Cruoto wallets already use', async () => {
    const l0 = await tonKeys(MNEMONIC, 0, 'legacy');
    // Address shown by Cruoto before this change for the public test phrase (seen in the end-to-end test).
    expect(l0.wallet.address.toString({ bounceable: false, urlSafe: true })).toBe(
      'UQB7AYokWhW5owAtTyOiTa6SwiD8siHeNHo1oLULKWCqfRjy'
    );
  });
});
