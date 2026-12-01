import { Address, beginCell, internal, toNano, SendMode } from '@ton/core';
import { TonClient, WalletContractV5R1 } from '@ton/ton';
import { mnemonicToPrivateKey } from '@ton/crypto';
import { createWalletClient, erc20Abi, http, parseEther, parseUnits } from 'viem';
import { mainnet, base, arbitrum, bsc, polygon } from 'viem/chains';
import { mnemonicToAccount } from 'viem/accounts';
import { BRAND_CONFIG, type BetaFlags } from '../config/brand';
import type { EvmChainId, TokenAsset } from '../types/wallet';
import { deriveBitcoin, deriveTron } from './chains/derive';
import { sendTrc20, sendTrx } from './chains/tron';
import { sendBitcoin } from './chains/bitcoin';
import { buildTonSwap } from './chains/stonfi';

export interface BroadcastResult {
  mode: 'on-chain' | 'simulated';
  hash: string;
  status: 'pending' | 'simulated';
  networkFeeNative: number;
  networkFeeSymbol: string;
  note: string;
}

export type SendReason =
  | 'native' // coin of TON or an EVM network
  | 'token-beta' // token transfer, needs the Beta switch
  | 'chain-beta' // TRON / Bitcoin, needs the Beta switch
  | 'unsupported'; // coin the wallet cannot move

export interface SendPlan {
  /** live: signs and broadcasts for real. simulated: records a local demo, nothing is sent. */
  mode: 'live' | 'simulated';
  reason: SendReason;
}

const VIEM_CHAINS = { ETHEREUM: mainnet, BASE: base, ARBITRUM: arbitrum, BNB: bsc, POLYGON: polygon } as const;
const EVM_FEE_SYMBOL: Record<EvmChainId, string> = {
  ETHEREUM: 'ETH',
  BASE: 'ETH',
  ARBITRUM: 'ETH',
  BNB: 'BNB',
  POLYGON: 'POL',
};

function isEvm(chain: TokenAsset['chain']): chain is EvmChainId {
  return chain in VIEM_CHAINS;
}

/**
 * Decides whether a send can be real. Coins of TON and EVM networks are live.
 * Token transfers and TRON/Bitcoin stay simulated until the matching Beta switch is on,
 * because they have not been proven with real funds yet.
 */
export function planSend(token: TokenAsset, beta: BetaFlags): SendPlan {
  const native = token.contractAddress === 'native' || token.id === 'ton-native';
  if (token.chain === 'OTHER') return { mode: 'simulated', reason: 'unsupported' };
  if (token.chain === 'TRON' || token.chain === 'BITCOIN') {
    return { mode: beta.TRON_BITCOIN_SEND ? 'live' : 'simulated', reason: 'chain-beta' };
  }
  if (native) return { mode: 'live', reason: 'native' };
  if (token.contractAddress === 'Pre-Launch') return { mode: 'simulated', reason: 'unsupported' };
  return { mode: beta.TOKEN_TRANSFERS ? 'live' : 'simulated', reason: 'token-beta' };
}

async function tonContext(mnemonic: string, accountIndex: number) {
  const words = mnemonic.trim().toLowerCase().split(/\s+/);
  const keyPair = await mnemonicToPrivateKey(words);
  const wallet = WalletContractV5R1.create({
    publicKey: keyPair.publicKey,
    walletId: {
      networkGlobalId: -239,
      context: { workchain: 0, subwalletNumber: accountIndex, walletVersion: 'v5r1' },
    },
  });
  const client = new TonClient({ endpoint: 'https://toncenter.com/api/v2/jsonRPC' });
  const contract = client.open(wallet);
  const seqno = await contract.getSeqno();
  return { keyPair, wallet, client, contract, seqno };
}

/**
 * Signs and broadcasts a transfer on the token's network. Callers must check planSend first.
 * - TON coin: W5 transfer. TON jettons (USDT, NOT...): standard TEP-74 transfer.
 * - EVM: native transfer, or ERC-20 transfer(address,uint256) through viem.
 * - TRON / Bitcoin: see chains/tron.ts and chains/bitcoin.ts.
 */
export async function broadcastTransfer(params: {
  mnemonic: string;
  accountIndex: number;
  token: TokenAsset;
  to: string;
  amount: number;
  memo?: string;
}): Promise<BroadcastResult> {
  const { mnemonic, accountIndex, token, to, amount, memo } = params;
  const chain = token.chain;

  if (chain === 'TON') {
    const { keyPair, wallet, client, contract, seqno } = await tonContext(mnemonic, accountIndex);
    const isCoin = token.id === 'ton-native';
    if (isCoin) {
      await contract.sendTransfer({
        seqno,
        secretKey: keyPair.secretKey,
        sendMode: SendMode.PAY_GAS_SEPARATELY + SendMode.IGNORE_ERRORS,
        messages: [
          internal({ to, value: toNano(amount.toFixed(9)), body: memo || undefined, bounce: false }),
        ],
      });
      return {
        mode: 'on-chain',
        hash: `ton_seqno_${seqno}_${Date.now().toString(16)}`,
        status: 'pending',
        networkFeeNative: 0.015,
        networkFeeSymbol: 'TON',
        note: 'Sent to TON via WalletContractV5R1 (W5). Waiting for confirmation.',
      };
    }
    // Jetton (TEP-74): ask the jetton master for our own jetton wallet, then message it.
    const master = Address.parse(token.contractAddress);
    const owner = wallet.address;
    const walletRes = await client.runMethod(master, 'get_wallet_address', [
      { type: 'slice', cell: beginCell().storeAddress(owner).endCell() },
    ]);
    const jettonWallet = walletRes.stack.readAddress();
    const units = parseUnits(amount.toFixed(token.decimals), token.decimals);
    const body = beginCell()
      .storeUint(0x0f8a7ea5, 32) // jetton transfer op
      .storeUint(0, 64) // query id
      .storeCoins(units)
      .storeAddress(Address.parse(to))
      .storeAddress(owner) // excess TON returns to the sender
      .storeBit(0) // no custom payload
      .storeCoins(1n) // forward amount (1 nanoton)
      .storeBit(0) // no forward payload
      .endCell();
    await contract.sendTransfer({
      seqno,
      secretKey: keyPair.secretKey,
      sendMode: SendMode.PAY_GAS_SEPARATELY + SendMode.IGNORE_ERRORS,
      messages: [internal({ to: jettonWallet, value: toNano('0.05'), body, bounce: true })],
    });
    return {
      mode: 'on-chain',
      hash: `ton_jetton_${seqno}_${Date.now().toString(16)}`,
      status: 'pending',
      networkFeeNative: 0.05,
      networkFeeSymbol: 'TON',
      note: `Sent ${token.symbol} on TON. About 0.05 TON is attached for fees, unused TON returns to you.`,
    };
  }

  if (isEvm(chain)) {
    const account = mnemonicToAccount(mnemonic.trim().toLowerCase(), { addressIndex: accountIndex });
    const walletClient = createWalletClient({
      account,
      chain: VIEM_CHAINS[chain],
      transport: http(BRAND_CONFIG.RPC_POOLS[chain][0]),
    });
    let hash: `0x${string}`;
    if (token.contractAddress === 'native') {
      hash = await walletClient.sendTransaction({
        to: to as `0x${string}`,
        value: parseEther(amount.toFixed(18)),
      });
    } else {
      hash = await walletClient.writeContract({
        address: token.contractAddress as `0x${string}`,
        abi: erc20Abi,
        functionName: 'transfer',
        args: [to as `0x${string}`, parseUnits(amount.toFixed(token.decimals), token.decimals)],
      });
    }
    return {
      mode: 'on-chain',
      hash,
      status: 'pending',
      networkFeeNative: chain === 'ETHEREUM' ? 0.0004 : 0.00002,
      networkFeeSymbol: EVM_FEE_SYMBOL[chain],
      note: `Sent on ${chain}. Waiting for confirmation.`,
    };
  }

  if (chain === 'TRON') {
    const key = deriveTron(mnemonic, accountIndex);
    const txid =
      token.contractAddress === 'native'
        ? await sendTrx({ privateKey: key.privateKey, from: key.address, to, amountTrx: amount })
        : await sendTrc20({
            privateKey: key.privateKey,
            from: key.address,
            to,
            contract: token.contractAddress,
            amount,
            decimals: token.decimals,
          });
    return {
      mode: 'on-chain',
      hash: txid,
      status: 'pending',
      networkFeeNative: token.contractAddress === 'native' ? 0 : 15,
      networkFeeSymbol: 'TRX',
      note: 'Sent on TRON. TRC20 transfers burn TRX for energy, keep a few TRX for fees.',
    };
  }

  if (chain === 'BITCOIN') {
    const key = deriveBitcoin(mnemonic, accountIndex);
    const res = await sendBitcoin({ privateKey: key.privateKey, from: key.address, to, amountBtc: amount });
    return {
      mode: 'on-chain',
      hash: res.txid,
      status: 'pending',
      networkFeeNative: res.feeSats / 1e8,
      networkFeeSymbol: 'BTC',
      note: 'Sent on Bitcoin. Confirmation usually takes 10 to 60 minutes.',
    };
  }

  throw new Error(`Sending ${token.symbol} is not supported yet`);
}

/**
 * Signs and sends a STON.fi swap between two TON assets from the user's W5 wallet.
 * The swap message is built by the official STON.fi SDK; if the output would be below the minimum
 * (slippage), the router refunds the input, so the worst case is a refund minus network gas.
 */
export async function broadcastTonSwap(params: {
  mnemonic: string;
  accountIndex: number;
  from: TokenAsset;
  to: TokenAsset;
  amount: number;
  slippage?: number;
  referral?: { address: string; bps: number } | null;
}): Promise<{ hash: string; expectedOut: number; minOut: number; priceImpactPct: number }> {
  const { mnemonic, accountIndex, from, to, amount, slippage = 0.01, referral } = params;
  const { keyPair, wallet, client, contract, seqno } = await tonContext(mnemonic, accountIndex);
  const built = await buildTonSwap({ client, owner: wallet.address, from, to, amount, slippage, referral });
  await contract.sendTransfer({
    seqno,
    secretKey: keyPair.secretKey,
    sendMode: SendMode.PAY_GAS_SEPARATELY + SendMode.IGNORE_ERRORS,
    messages: [internal({ to: built.to, value: built.value, body: built.body ?? undefined, bounce: true })],
  });
  return {
    hash: `ton_swap_${seqno}_${Date.now().toString(16)}`,
    expectedOut: built.expectedOut,
    minOut: built.minOut,
    priceImpactPct: built.priceImpactPct,
  };
}
