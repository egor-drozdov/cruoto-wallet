import { afterEach, describe, expect, it, vi } from 'vitest';
import { estimateTransferFee } from './fees';
import { DEFAULT_TOKENS } from './catalog';

afterEach(() => vi.unstubAllGlobals());

function rpc(answers: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { method: string };
      const result = answers[body.method];
      return new Response(JSON.stringify(result === undefined ? { error: { message: 'fail' } } : { result }), { status: 200 });
    })
  );
}

describe('network fee estimate', () => {
  const eth = DEFAULT_TOKENS.find((t) => t.id === 'eth-eth')!;
  const usdc = DEFAULT_TOKENS.find((t) => t.id === 'usdc-eth')!;
  const to = '0x2222222222222222222222222222222222222222';

  it('EVM coin: gas estimate x gas price + 20%', async () => {
    rpc({ eth_estimateGas: '0x5208', eth_gasPrice: '0x3b9aca00' }); // 21,000 gas at 1 gwei
    const fee = await estimateTransferFee({ token: eth, from: to, to, amount: 0.1 });
    expect(fee?.symbol).toBe('ETH');
    expect(fee?.live).toBe(true);
    expect(fee?.native).toBeCloseTo(0.0000252, 10);
  });

  it('falls back to standard token-transfer gas when the node cannot simulate', async () => {
    rpc({ eth_gasPrice: '0x3b9aca00' });
    const fee = await estimateTransferFee({ token: usdc, from: to, to, amount: 5 });
    expect(fee?.live).toBe(false);
    expect(fee?.native).toBeCloseTo((65_000 * 1e9 * 1.2) / 1e18, 12);
  });

  it('returns null when the network is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect(await estimateTransferFee({ token: eth, from: null, to, amount: 1 })).toBeNull();
  });
});
