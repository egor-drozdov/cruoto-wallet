import { describe, expect, it } from 'vitest';
import * as btc from '@scure/btc-signer';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { hex } from '@scure/base';
import { buildBitcoinTransaction, estimateVbytes } from './bitcoin';
import { deriveBitcoin, deriveTron, tronAddressFromPublicKey } from './derive';
import { encodeTrc20TransferParams, signTronTxId } from './tron';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

describe('Bitcoin transaction builder', () => {
  const key = deriveBitcoin(MNEMONIC, 0);
  const utxos = [
    { txid: 'a'.repeat(64), vout: 0, value: 50_000 },
    { txid: 'b'.repeat(64), vout: 1, value: 20_000 },
  ];
  const to = 'bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g';

  it('pays the right amount, adds change and a fee that matches the rate', () => {
    const built = buildBitcoinTransaction({
      privateKey: key.privateKey,
      utxos,
      to,
      amountSats: 30_000,
      feeRateSatPerVb: 10,
    });
    const parsed = btc.Transaction.fromRaw(hex.decode(built.hex));
    expect(parsed.outputsLength).toBe(2);
    expect(parsed.getOutput(0).amount).toBe(30_000n);
    expect(built.feeSats).toBe(Math.ceil(estimateVbytes(1, 2) * 10));
    expect(built.changeSats).toBe(50_000 - 30_000 - built.feeSats);
    expect(parsed.getOutput(1).amount).toBe(BigInt(built.changeSats));
  });

  it('rejects when funds cannot cover amount plus fee', () => {
    expect(() =>
      buildBitcoinTransaction({ privateKey: key.privateKey, utxos, to, amountSats: 69_900, feeRateSatPerVb: 10 })
    ).toThrow(/Insufficient/);
  });

  it('rejects dust amounts', () => {
    expect(() =>
      buildBitcoinTransaction({ privateKey: key.privateKey, utxos, to, amountSats: 100, feeRateSatPerVb: 5 })
    ).toThrow(/dust/);
  });
});

describe('TRON signing helpers', () => {
  it('signs a transaction id so the signer address can be recovered from it', () => {
    const k = deriveTron(MNEMONIC, 0);
    const txId = hex.encode(new Uint8Array(32).fill(7));
    const sig = hex.decode(signTronTxId(txId, k.privateKey)); // r || s || v
    expect(sig.length).toBe(65);
    const compact = sig.slice(0, 64);
    const recovery = sig[64];
    const recovered = secp256k1.Signature.fromBytes(new Uint8Array([recovery, ...compact]), 'recovered')
      .recoverPublicKey(hex.decode(txId))
      .toBytes(false);
    expect(tronAddressFromPublicKey(recovered)).toBe(k.address);
  });

  it('encodes TRC20 transfer parameters as two 32-byte words', () => {
    const p = encodeTrc20TransferParams('TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH', 1_000_000n);
    expect(p).toHaveLength(128);
    expect(p.slice(0, 24)).toBe('0'.repeat(24)); // address is left padded
    expect(p.slice(64)).toBe('00000000000000000000000000000000000000000000000000000000000f4240');
  });
});
