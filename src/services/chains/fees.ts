import { encodeFunctionData, erc20Abi, parseEther, parseUnits } from 'viem';
import type { EvmChainId, TokenAsset } from '../../types/wallet';
import { callEvmRpcWithFailover } from '../rpc/evm';
import { estimateVbytes, fetchBitcoinFeeRate } from './bitcoin';

export interface FeeEstimate {
  /** Fee in the network coin (ETH, BNB, POL, TON, TRX, BTC). */
  native: number;
  symbol: string;
  /** true when the number came from the network for this exact transfer; false for a typical value. */
  live: boolean;
}

const EVM_SYMBOL: Record<EvmChainId, string> = { ETHEREUM: 'ETH', BASE: 'ETH', ARBITRUM: 'ETH', BNB: 'BNB', POLYGON: 'POL' };
const EVM = new Set<string>(['ETHEREUM', 'BASE', 'ARBITRUM', 'BNB', 'POLYGON']);

function hexToBigInt(v: unknown): bigint | null {
  return typeof v === 'string' && v.startsWith('0x') ? BigInt(v) : null;
}

/**
 * Network fee for a transfer, computed the way MetaMask does for EVM networks:
 * the node estimates the gas this exact transaction needs, multiplied by the current gas price,
 * plus a 20% safety margin. Other networks get a live rate where one exists, otherwise a typical value.
 */
export async function estimateTransferFee(params: {
  token: TokenAsset;
  from: string | null;
  to: string;
  amount: number;
}): Promise<FeeEstimate | null> {
  const { token, from, to, amount } = params;
  const chain = token.chain;
  try {
    if (EVM.has(chain)) {
      const evm = chain as EvmChainId;
      const validTo = /^0x[0-9a-fA-F]{40}$/.test(to) ? to : '0x000000000000000000000000000000000000dEaD';
      const isNative = token.contractAddress === 'native';
      const call = isNative
        ? { from: from ?? undefined, to: validTo, value: '0x' + parseEther((amount > 0 ? amount : 0).toFixed(18)).toString(16) }
        : {
            from: from ?? undefined,
            to: token.contractAddress,
            data: encodeFunctionData({
              abi: erc20Abi,
              functionName: 'transfer',
              args: [validTo as `0x${string}`, parseUnits((amount > 0 ? amount : 0).toFixed(token.decimals), token.decimals)],
            }),
          };
      const [gasHex, priceHex] = await Promise.all([
        callEvmRpcWithFailover(evm, 'eth_estimateGas', [call]),
        callEvmRpcWithFailover(evm, 'eth_gasPrice', []),
      ]);
      const price = hexToBigInt(priceHex);
      // If the node cannot simulate (for example the balance is too low) use the standard transfer gas.
      const gas = hexToBigInt(gasHex) ?? (isNative ? 21_000n : 65_000n);
      if (price === null) return null;
      const wei = (gas * price * 12n) / 10n;
      return { native: Number(wei) / 1e18, symbol: EVM_SYMBOL[evm], live: hexToBigInt(gasHex) !== null };
    }
    if (chain === 'BITCOIN') {
      const rate = await fetchBitcoinFeeRate();
      return { native: (estimateVbytes(1, 2) * rate) / 1e8, symbol: 'BTC', live: true };
    }
    if (chain === 'TON') {
      // A W5 transfer costs about 0.005 TON; a jetton transfer attaches 0.05 TON and refunds the unused part.
      return { native: token.id === 'ton-native' ? 0.005 : 0.05, symbol: 'TON', live: false };
    }
    if (chain === 'TRON') {
      // TRX transfers are usually covered by free bandwidth; a USDT transfer burns about 13 to 27 TRX of energy.
      return { native: token.contractAddress === 'native' ? 0.3 : 27, symbol: 'TRX', live: false };
    }
  } catch {
    return null;
  }
  return null;
}
