import { describe, expect, it } from 'vitest';
import { Address } from '@ton/core';
import { parseBitcoinTxs, parseTonEvents } from './history';

describe('on-chain history parsing', () => {
  const me = 'UQB7AYokWhW5owAtTyOiTa6SwiD8siHeNHo1oLULKWCqfRjy';
  const meRaw = Address.parse(me).toRawString();

  it('TON: incoming coin and outgoing jetton transfers', () => {
    const rows = parseTonEvents(
      [
        { event_id: 'e1', timestamp: 100, actions: [{ type: 'TonTransfer', status: 'ok', TonTransfer: { sender: { address: '0:abc' }, recipient: { address: meRaw }, amount: 1_500_000_000 } }] },
        { event_id: 'e2', timestamp: 200, actions: [{ type: 'JettonTransfer', status: 'failed', JettonTransfer: { sender: { address: meRaw }, recipient: { address: '0:def' }, amount: '2500000', jetton: { symbol: 'USDT', decimals: 6, address: Address.parse('EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs').toRawString() } } }] },
        { event_id: 'spam', timestamp: 300, actions: [{ type: 'JettonTransfer', status: 'ok', JettonTransfer: { sender: { address: '0:bad' }, recipient: { address: meRaw }, amount: '1', jetton: { symbol: 'FREE-AIRDROP', decimals: 0, address: '0:1234' } } }] },
      ],
      me
    );
    expect(rows[0]).toMatchObject({ type: 'receive', symbol: 'TON', amount: 1.5, status: 'confirmed', timestamp: 100_000 });
    expect(rows[1]).toMatchObject({ type: 'send', symbol: 'USDT', amount: 2.5, status: 'failed' });
    expect(rows.some((r) => r.symbol === 'FREE-AIRDROP')).toBe(false); // unknown token hidden as spam
  });

  it('Bitcoin: net amount decides direction', () => {
    const addr = 'bc1qme';
    const rows = parseBitcoinTxs(
      [
        { txid: 'in', status: { confirmed: true, block_time: 10 }, vin: [{ prevout: { scriptpubkey_address: 'bc1qother', value: 60_000 } }], vout: [{ scriptpubkey_address: addr, value: 50_000 }, { scriptpubkey_address: 'bc1qother', value: 9_000 }] },
        { txid: 'out', status: { confirmed: false }, vin: [{ prevout: { scriptpubkey_address: addr, value: 50_000 } }], vout: [{ scriptpubkey_address: 'bc1qfriend', value: 30_000 }, { scriptpubkey_address: addr, value: 19_000 }] },
      ],
      addr
    );
    expect(rows[0]).toMatchObject({ type: 'receive', amount: 0.0005, status: 'confirmed', from: 'bc1qother' });
    expect(rows[1]).toMatchObject({ type: 'send', amount: 0.00031, status: 'pending', to: 'bc1qfriend' });
  });
});
