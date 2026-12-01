import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkTxStatus, isPlaceholderHash } from './status';
import type { TxRecord } from '../../types/wallet';

function tx(partial: Partial<TxRecord>): TxRecord {
  return {
    id: 'tx-1',
    hash: '0xabc',
    type: 'send',
    chain: 'ETHEREUM',
    status: 'pending',
    timestamp: Date.now(),
    from: '0xfrom',
    to: '0xto',
    symbol: 'ETH',
    amount: 1,
    usdValue: 1,
    networkFeeNative: 0,
    networkFeeSymbol: 'ETH',
    networkFeeUsd: 0,
    ...partial,
  };
}

/** Replaces fetch with a router that answers by URL (and JSON-RPC method for EVM). */
function mockFetch(handler: (url: string, body: unknown) => unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      const out = handler(url, body);
      if (out === 404) return new Response('not found', { status: 404 });
      return new Response(JSON.stringify(out), { status: 200, headers: { 'Content-Type': 'application/json' } });
    })
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('transfer status checks', () => {
  it('recognises placeholder hashes', () => {
    expect(isPlaceholderHash('ton_seqno_5_abc')).toBe(true);
    expect(isPlaceholderHash('SIM-XYZ')).toBe(true);
    expect(isPlaceholderHash('0x1234')).toBe(false);
  });

  it('EVM: pending without receipt, confirmed with status 0x1, failed with 0x0', async () => {
    mockFetch(() => ({ jsonrpc: '2.0', id: 1, result: null }));
    expect((await checkTxStatus(tx({}))).status).toBe('pending');
    mockFetch(() => ({ jsonrpc: '2.0', id: 1, result: { status: '0x1' } }));
    expect((await checkTxStatus(tx({}))).status).toBe('confirmed');
    mockFetch(() => ({ jsonrpc: '2.0', id: 1, result: { status: '0x0' } }));
    expect((await checkTxStatus(tx({}))).status).toBe('failed');
  });

  it('Bitcoin: reads the confirmed flag', async () => {
    mockFetch(() => ({ confirmed: false }));
    expect((await checkTxStatus(tx({ chain: 'BITCOIN', hash: 'ff' }))).status).toBe('pending');
    mockFetch(() => ({ confirmed: true }));
    expect((await checkTxStatus(tx({ chain: 'BITCOIN', hash: 'ff' }))).status).toBe('confirmed');
  });

  it('TRON: block number means confirmed, a non-success receipt means failed', async () => {
    mockFetch(() => ({}));
    expect((await checkTxStatus(tx({ chain: 'TRON', hash: 'aa' }))).status).toBe('pending');
    mockFetch(() => ({ blockNumber: 10, receipt: { result: 'SUCCESS' } }));
    expect((await checkTxStatus(tx({ chain: 'TRON', hash: 'aa' }))).status).toBe('confirmed');
    mockFetch(() => ({ blockNumber: 10, receipt: { result: 'OUT_OF_ENERGY' } }));
    expect((await checkTxStatus(tx({ chain: 'TRON', hash: 'aa' }))).status).toBe('failed');
  });

  it('TON: confirmed once the wallet counter moves past the sent seqno, and picks up the real hash', async () => {
    const sent = tx({ chain: 'TON', hash: 'ton_seqno_7_abc', from: 'UQaddr', symbol: 'TON' });
    mockFetch((url) => (url.includes('/seqno') ? { seqno: 7 } : { transactions: [] }));
    expect((await checkTxStatus(sent)).status).toBe('pending');
    mockFetch((url) =>
      url.includes('/seqno')
        ? { seqno: 8 }
        : { transactions: [{ hash: 'realhash', success: true, utime: Math.floor(Date.now() / 1000) }] }
    );
    const res = await checkTxStatus(sent);
    expect(res.status).toBe('confirmed');
    expect(res.hash).toBe('realhash');
  });

  it('never marks a transfer failed because the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect((await checkTxStatus(tx({}))).status).toBe('pending');
    expect((await checkTxStatus(tx({ chain: 'TON', hash: 'ton_seqno_1_x', from: 'UQ' }))).status).toBe('pending');
  });
});
