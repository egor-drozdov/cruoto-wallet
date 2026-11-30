/**
 * CRUOTO ($CRU) — TEP-74 Jetton Deployment Script (100,000,000 CRU Fixed Supply)
 *
 * Usage (when ready for TON Mainnet):
 *   DEPLOYER_MNEMONIC="word1 word2 ... word24" npx tsx contracts/deploy-cru.ts
 *
 * Allocation:
 *   - 80,000,000 CRU (80%) -> STON.fi v2 Fair-Launch Pool (LP burned via setup-stonfi-pool-and-burn-lp.ts)
 *   - 20,000,000 CRU (20%) -> Ownerless Community Quest & Referral Faucet
 */

import { Address, beginCell, toNano } from '@ton/core';
import { TonClient, WalletContractV5R1 } from '@ton/ton';
import { mnemonicToPrivateKey } from '@ton/crypto';

export const CRU_METADATA = {
  name: 'Cruoto Loyalty Utility Token',
  symbol: 'CRU',
  decimals: '9',
  description:
    'Ownerless, fair-launch software interface loyalty & fee-discount utility token for Cruoto Wallet (0.50% -> 0.25% -> 0.00% swap interface fee + VIP Themes).',
};

export const TOTAL_SUPPLY_CRU = 100_000_000n * 1_000_000_000n; // 100M * 10^9
export const FAIR_LAUNCH_POOL_CRU = 80_000_000n * 1_000_000_000n;
export const QUEST_FAUCET_CRU = 20_000_000n * 1_000_000_000n;

async function main() {
  const mnemonic = process.env.DEPLOYER_MNEMONIC;
  if (!mnemonic) {
    console.log('ℹ️ Dry-Run Mode: Set DEPLOYER_MNEMONIC in your terminal when ready to deploy on TON Mainnet.');
    console.log('Token Metadata:', CRU_METADATA);
    console.log('Total Supply:', TOTAL_SUPPLY_CRU.toString(), 'nanoCRU (100,000,000 CRU)');
    return;
  }

  const client = new TonClient({ endpoint: 'https://toncenter.com/api/v2/jsonRPC' });
  const keyPair = await mnemonicToPrivateKey(mnemonic.trim().split(/\s+/));
  const wallet = WalletContractV5R1.create({ workchain: 0, publicKey: keyPair.publicKey });

  console.log('Deployer W5 Address:', wallet.address.toString({ bounceable: false }));
  const balance = await client.getBalance(wallet.address);
  console.log('Deployer Balance:', Number(balance) / 1e9, 'TON');

  // Build off-chain TEP-64 metadata cell
  const contentCell = beginCell()
    .storeUint(0x01, 8)
    .storeStringTail('https://raw.githubusercontent.com/cruoto-wallet/cruoto-wallet/main/public/cru-metadata.json')
    .endCell();

  console.log('TEP-64 Content Cell Hash:', contentCell.hash().toString('hex'));
  console.log('Next step: Deploy compiled TEP-74 Jetton Master, mint 80M to STON.fi pool & 20M to Quest Faucet, then run contracts/revoke-admin.ts.');
  console.log('Zero-Address reference:', Address.parse('0:0000000000000000000000000000000000000000000000000000000000000000').toString());
  console.log('Estimated deployment gas:', toNano('0.35').toString(), 'nanoTON');
}

main().catch(console.error);
