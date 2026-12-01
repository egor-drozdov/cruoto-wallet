import { describe, expect, it } from 'vitest';
import { generateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { deriveMultiChainAccount } from './cryptoCore';

const TEST = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

async function fifteen(mnemonic: string) {
  const out = [];
  for (let i = 0; i < 15; i++) out.push(await deriveMultiChainAccount(mnemonic, i, `Account ${i + 1}`));
  return out;
}

describe('15 accounts per phrase have unique addresses', () => {
  it('for one test mnemonic', async () => {
    const accs = await fifteen(TEST);
    for (const key of ['evmAddress', 'tonAddress', 'tronAddress', 'btcAddress'] as const) {
      const vals = accs.map((a) => a[key]);
      expect(vals.every(Boolean)).toBe(true);
      expect(new Set(vals).size).toBe(15);
    }
  }, 120_000);

  it('across 15 random mnemonics x 15 accounts', async () => {
    const all = [];
    for (let m = 0; m < 15; m++) all.push(...(await fifteen(generateMnemonic(wordlist, m % 2 ? 256 : 128))));
    expect(all).toHaveLength(225);
    for (const key of ['evmAddress', 'tonAddress', 'tronAddress', 'btcAddress'] as const) {
      expect(new Set(all.map((a) => a[key])).size).toBe(225);
    }
  }, 300_000);
});
