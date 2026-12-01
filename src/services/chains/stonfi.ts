import { StonApiClient } from '@ston-fi/api';
import { dexFactory } from '@ston-fi/sdk';
import type { Address, Cell } from '@ton/core';
import type { TonClient } from '@ton/ton';
import { parseUnits } from 'viem';
import type { TokenAsset } from '../../types/wallet';

/** What the wallet must send to the STON.fi router to perform a swap. */
export interface BuiltTonSwap {
  to: Address;
  value: bigint;
  body?: Cell | null;
  /** Expected output in whole units of the ask token (before slippage). */
  expectedOut: number;
  /** Minimum output the swap accepts (after slippage); below this the swap is refunded. */
  minOut: number;
  priceImpactPct: number;
  routerAddress: string;
  kind: 'ton-to-jetton' | 'jetton-to-ton' | 'jetton-to-jetton';
}

const TON_ZERO_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';

export function isTonNative(t: TokenAsset): boolean {
  return t.id === 'ton-native';
}

/**
 * Builds a STON.fi swap transaction (does not send anything).
 * Uses the official API to pick the router and the best pool, and the official SDK to build the message.
 * The caller signs and sends it with the user's wallet.
 */
export async function buildTonSwap(params: {
  client: TonClient;
  owner: Address;
  from: TokenAsset;
  to: TokenAsset;
  amount: number;
  /** Fraction, 0.01 means 1%. */
  slippage?: number;
  /** Interface fee collected through the STON.fi referral mechanism (only when configured). */
  referral?: { address: string; bps: number } | null;
}): Promise<BuiltTonSwap> {
  const { client, owner, from, to, amount, slippage = 0.01, referral } = params;
  if (from.chain !== 'TON' || to.chain !== 'TON') throw new Error('STON.fi swaps work between TON assets only');
  if (from.id === to.id) throw new Error('Choose two different assets');
  if (!(amount > 0)) throw new Error('Enter an amount');

  const offerUnits = parseUnits(amount.toFixed(from.decimals), from.decimals);
  const api = new StonApiClient();
  const sim = await api.simulateSwap({
    offerAddress: isTonNative(from) ? TON_ZERO_ADDRESS : from.contractAddress,
    askAddress: isTonNative(to) ? TON_ZERO_ADDRESS : to.contractAddress,
    offerUnits: offerUnits.toString(),
    slippageTolerance: String(slippage),
    ...(referral && referral.bps > 0
      ? { referralAddress: referral.address, referralValue: String(referral.bps) }
      : {}),
  });

  // The SDK exposes one contract set per router version; the router info from the API selects it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { Router, pTON } = dexFactory(sim.router) as any;
  const router = client.open(Router.create(sim.router.address));
  const proxyTon = pTON.create(sim.router.ptonMasterAddress);

  const common = {
    userWalletAddress: owner.toString(),
    offerAmount: offerUnits.toString(),
    minAskAmount: sim.minAskUnits,
    ...(referral && referral.bps > 0
      ? { referralAddress: referral.address, referralValue: String(referral.bps) }
      : {}),
  };

  let tx: { to: Address; value: bigint; body?: Cell | null };
  let kind: BuiltTonSwap['kind'];
  if (isTonNative(from)) {
    kind = 'ton-to-jetton';
    tx = await router.getSwapTonToJettonTxParams({
      ...common,
      proxyTon,
      askJettonAddress: to.contractAddress,
      askJettonWalletAddress: sim.askJettonWallet,
    });
  } else if (isTonNative(to)) {
    kind = 'jetton-to-ton';
    tx = await router.getSwapJettonToTonTxParams({
      ...common,
      proxyTon,
      offerJettonAddress: from.contractAddress,
      offerJettonWalletAddress: sim.offerJettonWallet,
    });
  } else {
    kind = 'jetton-to-jetton';
    tx = await router.getSwapJettonToJettonTxParams({
      ...common,
      offerJettonAddress: from.contractAddress,
      askJettonAddress: to.contractAddress,
      offerJettonWalletAddress: sim.offerJettonWallet,
      askJettonWalletAddress: sim.askJettonWallet,
    });
  }

  const toUnits = (units: string) => Number(units) / 10 ** to.decimals;
  return {
    to: tx.to,
    value: BigInt(tx.value),
    body: tx.body,
    expectedOut: toUnits(sim.askUnits),
    minOut: toUnits(sim.minAskUnits),
    priceImpactPct: Number((Number(sim.priceImpact) * 100).toFixed(3)),
    routerAddress: sim.router.address,
    kind,
  };
}
