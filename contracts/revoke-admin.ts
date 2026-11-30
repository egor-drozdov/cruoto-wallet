/**
 * CRUOTO ($CRU) — Permanent Mint & Admin Authority Revocation Script
 *
 * Sends op::change_admin (op = 3) with new_admin = 0:000...000 to the $CRU TEP-74 Jetton Master.
 * Once confirmed on-chain:
 *   - No new $CRU tokens can EVER be minted (Fixed 100,000,000 CRU cap forever).
 *   - No admin can freeze wallets, change metadata, or pause transfers.
 *   - Unlocks "Mint Revoked ✅" on Tonviewer, DexScreener, and GeckoTerminal.
 */

import { Address, beginCell } from '@ton/core';

export const ZERO_ADMIN_ADDRESS = Address.parse(
  '0:0000000000000000000000000000000000000000000000000000000000000000'
);

export function buildRevokeAdminBody(queryId = 0n) {
  return beginCell()
    .storeUint(3, 32) // op::change_admin
    .storeUint(queryId, 64)
    .storeAddress(ZERO_ADMIN_ADDRESS)
    .endCell();
}

const payload = buildRevokeAdminBody();
console.log('✅ Revoke Admin Payload (Base64 BoC):', payload.toBoc().toString('base64'));
console.log('Send 0.05 TON with this payload from the deployer wallet to CRU_JETTON_MASTER to permanently revoke minting.');
