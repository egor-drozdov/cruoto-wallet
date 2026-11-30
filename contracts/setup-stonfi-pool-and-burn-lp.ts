/**
 * CRUOTO ($CRU) — STON.fi v2 Liquidity Pool Provisioning & Permanent LP Burn Script
 *
 * Purpose:
 *   1. Deposits 80% of $CRU supply (80,000,000 CRU) + initial TON into STON.fi v2 Pool.
 *   2. Permanently transfers 100% of received LP Jetton tokens to the TON Zero Burn Address
 *      (EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c / 0:000...000).
 *   3. Unlocks the verifiable green "LP Burned ✅ (100% Rug-Proof)" badge on DexScreener & GeckoTerminal.
 */

import { Address, beginCell, toNano } from '@ton/core';

export const TON_BURN_ADDRESS = Address.parse(
  '0:0000000000000000000000000000000000000000000000000000000000000000'
);

export function buildLpBurnTransferPayload(lpTokenAmountNano: bigint, responseDestination: Address) {
  return beginCell()
    .storeUint(0x0f8a7ea5, 32) // TEP-74 jetton::transfer op-code
    .storeUint(0, 64) // query_id
    .storeCoins(lpTokenAmountNano)
    .storeAddress(TON_BURN_ADDRESS) // Permanently burns LP tokens
    .storeAddress(responseDestination)
    .storeBit(false)
    .storeCoins(toNano('0.000000001'))
    .storeBit(false)
    .endCell();
}

console.log('🔥 STON.fi v2 Fair-Launch Pool & LP Burn Helper Ready.');
console.log('Burn Destination (0:000...000):', TON_BURN_ADDRESS.toString({ bounceable: true }));
console.log('Step 1: Add 80,000,000 CRU + initial TON liquidity on https://app.ston.fi/pools');
console.log('Step 2: Call buildLpBurnTransferPayload() with your LP Jetton Wallet to burn 100% of LP tokens permanently.');
