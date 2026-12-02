import { formatAmount } from '../../utils/format';
import React from 'react';
import { ArrowUpRight, ArrowDownLeft, ArrowLeftRight, ExternalLink } from 'lucide-react';
import { t as tr, L } from '../../i18n';
import { NETWORKS, networkLabel } from '../../services/chains/networks';
import { isPlaceholderHash } from '../../services/chains/status';
import type { ChainId, TxRecord } from '../../types/wallet';
import { useWallet } from '../../context/WalletContext';

export function txExplorerUrl(tx: TxRecord): string | null {
  if (tx.chain === 'OTHER') return null;
  const net = NETWORKS[tx.chain as ChainId];
  if (!net) return null;
  if (!isPlaceholderHash(tx.hash)) return net.txUrl(tx.hash);
  return tx.from ? net.addressUrl(tx.from) : null;
}

interface Props {
  tx: TxRecord;
  onOpen: (tx: TxRecord) => void;
  /** Show the small "open in explorer" link (history sheet). */
  withExplorer?: boolean;
  /** Show the time only (rows already sit under a day heading). */
  timeOnly?: boolean;
  index?: number;
}

export const TxRow: React.FC<Props> = ({ tx, onOpen, withExplorer, timeOnly, index = 0 }) => {
  const { privacyMode } = useWallet();
  const incoming = tx.type === 'receive';
  const label =
    tx.type === 'receive' ? tr('act.received') : tx.type === 'send' ? tr('act.sent') : tx.type === 'swap' ? tr('act.swap') : tr('act.other');
  const statusLabel =
    tx.status === 'confirmed' ? tr('act.confirmed') : tx.status === 'pending' ? tr('act.pending') : tx.status === 'failed' ? tr('act.failed') : tr('act.simulated');
  const statusColor = tx.status === 'confirmed' ? 'var(--ok)' : tx.status === 'failed' ? 'var(--bad)' : 'var(--warn)';
  const when = new Date(tx.timestamp);
  const stamp = timeOnly
    ? when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : when.toLocaleString([], {
        day: '2-digit',
        month: '2-digit',
        // Older transfers show the year, so a 2024 transfer is not mistaken for this week's.
        year: when.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
        hour: '2-digit',
        minute: '2-digit',
      });
  const url = withExplorer ? txExplorerUrl(tx) : null;

  return (
    <div className="cru-card chip-in flex items-stretch" style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}>
      <button onClick={() => onOpen(tx)} className="tap flex-1 min-w-0 p-3.5 flex items-center gap-3 text-left">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: incoming ? 'var(--t1)' : 'var(--elev)', color: incoming ? 'var(--ok)' : 'var(--tx)' }}
        >
          {incoming ? <ArrowDownLeft className="w-5 h-5" /> : tx.type === 'swap' ? <ArrowLeftRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-semibold truncate">
            {label} · {tx.symbol}
          </div>
          <div className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--tx2)' }}>
            {networkLabel(tx.chain)} · {stamp}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[14px] font-semibold tabular-nums" style={{ color: incoming ? 'var(--ok)' : undefined }}>
            {privacyMode ? (
              '•••'
            ) : (
              <>
                {tx.amount === 0 ? '' : incoming ? '+' : tx.type === 'send' ? '−' : ''}
                {formatAmount(tx.amount)} {tx.symbol.includes('→') ? '' : tx.symbol}
              </>
            )}
          </div>
          <div className="text-[11px] font-semibold mt-0.5" style={{ color: statusColor }}>
            {statusLabel}
          </div>
        </div>
      </button>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={L('Open in explorer')}
          title={L('Open in explorer')}
          className="tap w-11 shrink-0 flex items-center justify-center border-l"
          style={{ borderColor: 'var(--bd)', color: 'var(--ac2)' }}
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      )}
    </div>
  );
};
