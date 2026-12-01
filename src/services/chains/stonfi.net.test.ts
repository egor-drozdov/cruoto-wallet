import { describe, expect, it } from 'vitest';
import { Address } from '@ton/core';
import { TonClient } from '@ton/ton';
import { buildTonSwap } from './stonfi';
import { DEFAULT_TOKENS } from './catalog';

/**
 * Read-only check against the real TON mainnet and the STON.fi API: it BUILDS swap messages but never
 * signs or sends anything. Skipped unless RUN_NET_TESTS=1 so normal test runs stay offline.
 */
const env = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const run = env.RUN_NET_TESTS === '1' ? describe : describe.skip;

run('STON.fi swap builder (network, read-only)', () => {
  const client = new TonClient({ endpoint: 'https://toncenter.com/api/v2/jsonRPC' });
  const owner = Address.parse('UQDUcokTUTbr9v83yHqioSTmi3dOzTtLcK5ZaCcWgiQJxC-V');
  const ton = DEFAULT_TOKENS.find((t) => t.id === 'ton-native')!;
  const usdt = DEFAULT_TOKENS.find((t) => t.id === 'usdt-ton')!;

  it('builds TON to USDT', async () => {
    const tx = await buildTonSwap({ client, owner, from: ton, to: usdt, amount: 1 });
    expect(tx.kind).toBe('ton-to-jetton');
    expect(tx.value > 1_000_000_000n).toBe(true); // offer amount plus gas
    expect(tx.expectedOut).toBeGreaterThan(0);
    expect(tx.minOut).toBeLessThan(tx.expectedOut);
    expect(tx.body).toBeTruthy();
  }, 60_000);

  it('builds USDT to TON', async () => {
    const tx = await buildTonSwap({ client, owner, from: usdt, to: ton, amount: 1 });
    expect(tx.kind).toBe('jetton-to-ton');
    expect(tx.expectedOut).toBeGreaterThan(0);
  }, 60_000);
});
