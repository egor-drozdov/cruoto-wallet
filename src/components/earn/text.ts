import { L } from '../../i18n';
import type { EarnCategory } from '../../config/earnProtocols';

/** Translated texts for protocols (literal L() calls so they are picked up by the phrase test). */
export function protoDesc(id: string): string {
  switch (id) {
    case 'tonstakers': return L('Liquid staking: stake TON, get tsTON that you can keep or use in DeFi.');
    case 'bemo': return L('Liquid staking on TON with stTON and a flexible bmTON option.');
    case 'hipo': return L('Liquid staking: stake TON and receive hTON that grows in value.');
    case 'kton': return L('Liquid staking with KTON, built around the Whales validator pool.');
    case 'evaa': return L('Lending market: supply assets to earn interest, or borrow against them.');
    case 'stonfi': return L('DEX with liquidity pools and farms: provide two assets, earn trading fees.');
    case 'dedust': return L('DEX with many pools: provide liquidity and earn a share of swap fees.');
    case 'affluent': return L('Yield vaults and liquidity strategies on TON.');
    case 'storm': return L('Perpetuals exchange; its vaults earn from trader activity.');
    default: return '';
  }
}

export function protoRisk(id: string): string {
  switch (id) {
    case 'tonstakers': return L('Smart-contract risk; tsTON can trade slightly off its value.');
    case 'bemo': return L('Smart-contract risk; the liquid token price can move.');
    case 'hipo':
    case 'kton': return L('Smart-contract and validator risk.');
    case 'evaa': return L('Liquidation risk when borrowing; smart-contract risk.');
    case 'stonfi': return L('Impermanent loss; rewards vary.');
    case 'dedust': return L('Impermanent loss; thin pools can be volatile.');
    case 'affluent': return L('Strategy and smart-contract risk.');
    case 'storm': return L('Vaults can lose value when traders profit.');
    default: return '';
  }
}

export function categoryLabel(c: EarnCategory | 'all'): string {
  switch (c) {
    case 'staking': return L('Staking');
    case 'lending': return L('Lending');
    case 'liquidity': return L('Liquidity');
    case 'trading': return L('Trading');
    default: return L('All');
  }
}
