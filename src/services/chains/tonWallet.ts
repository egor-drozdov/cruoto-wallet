/**
 * The W5 wallet contract without the rest of @ton/ton. The package index also pulls TonClient,
 * which brings zod and axios (about 550 KB); the client is loaded on demand with `loadTonClient`.
 */
export { WalletContractV5R1 } from '@ton/ton/dist/wallets/v5r1/WalletContractV5R1';

const TONCENTER = 'https://toncenter.com/api/v2/jsonRPC';

/** Network client, loaded only when a transfer or a check needs it. */
export async function loadTonClient() {
  const { TonClient } = await import('@ton/ton');
  return new TonClient({ endpoint: TONCENTER });
}
