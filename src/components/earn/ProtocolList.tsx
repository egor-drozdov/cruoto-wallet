import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Info, AlertTriangle } from 'lucide-react';
import { TON_EARN, EARN_CATEGORIES, type EarnCategory, type EarnProtocol } from '../../config/earnProtocols';
import { fetchYields, type YieldInfo } from '../../services/earnYields';
import { ProtocolIcon } from '../ProtocolIcon';
import { Sheet } from './Sheet';
import { categoryLabel, protoDesc, protoRisk } from './text';
import { L } from '../../i18n';

const POOLS = TON_EARN.map((p) => p.llamaPool).filter((x): x is string => !!x);

export const ProtocolList: React.FC<{ onOpened: () => void }> = ({ onOpened }) => {
  const [cat, setCat] = useState<EarnCategory | 'all'>('all');
  const [info, setInfo] = useState(false);
  const [open, setOpen] = useState<EarnProtocol | null>(null);
  const [yields, setYields] = useState<Record<string, YieldInfo>>({});

  useEffect(() => {
    let alive = true;
    fetchYields(POOLS).then((y) => alive && setYields(y));
    return () => {
      alive = false;
    };
  }, []);

  const list = useMemo(() => TON_EARN.filter((p) => cat === 'all' || p.category === cat), [cat]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="text-[16px] font-bold">{L('Ways to earn on TON')}</div>
        <button onClick={() => setInfo(true)} aria-label={L('How staking works')} className="tap cru-icon-btn">
          <Info className="w-5 h-5" />
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
        {(['all', ...EARN_CATEGORIES] as const).map((c) => {
          const active = cat === c;
          return (
            <button
              key={c}
              onClick={() => setCat(c)}
              className="tap px-3.5 h-9 rounded-[12px] text-[13px] font-semibold shrink-0"
              style={active ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}
            >
              {categoryLabel(c)}
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5">
        {list.map((p) => {
          const y = p.llamaPool ? yields[p.llamaPool] : undefined;
          return (
            <button key={p.id} onClick={() => setOpen(p)} className="tap cru-card p-3.5 w-full flex items-center gap-3 text-left">
              <ProtocolIcon id={p.id} name={p.name} size={44} />
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-semibold truncate">{p.name}</div>
                <div className="text-[12px] leading-[16px] line-clamp-2" style={{ color: 'var(--tx2)' }}>
                  {protoDesc(p.id)}
                </div>
              </div>
              <div className="text-right shrink-0 min-w-[64px]">
                {y ? (
                  <>
                    <div className="text-[15px] font-bold" style={{ color: 'var(--ok)' }}>{y.apy.toFixed(1)}%</div>
                    <div className="text-[10px]" style={{ color: 'var(--tx2)' }}>{L('historical')}</div>
                  </>
                ) : (
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--tx2)' }}>{L('see site')}</div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {open && (
        <Sheet title={open.name} onClose={() => setOpen(null)}>
          <div className="flex items-center gap-3">
            <ProtocolIcon id={open.id} name={open.name} size={52} />
            <div>
              <div className="text-[12px] font-semibold px-2 py-0.5 rounded-full inline-block" style={{ backgroundColor: 'var(--t1)', color: 'var(--tx2)' }}>
                {categoryLabel(open.category)}
              </div>
              <div className="text-[12px] mt-1" style={{ color: 'var(--tx2)' }}>TON</div>
            </div>
          </div>
          <p className="text-[13px] leading-[19px]">{protoDesc(open.id)}</p>
          <div className="cru-card p-3.5 text-[12px] leading-[17px] space-y-2" style={{ color: 'var(--tx2)' }}>
            <div className="flex gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--warn, var(--tx2))' }} />
              <span>{protoRisk(open.id)}</span>
            </div>
            {open.llamaPool && yields[open.llamaPool] ? (
              <div>
                {L('APY {apy}%: historical, variable, third-party. Source: DefiLlama, updated {date}.', {
                  apy: yields[open.llamaPool].apy.toFixed(2),
                  date: new Date(yields[open.llamaPool].at).toLocaleDateString(),
                })}
              </div>
            ) : (
              <div>{L('Rates change often. See the protocol site for the current figure.')}</div>
            )}
            <div>{L('Third-party protocol. Cruoto does not manage or audit it.')}</div>
          </div>
          <div className="text-[12px] break-all" style={{ color: 'var(--tx2)' }}>{open.url.replace('https://', '')}</div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setOpen(null)} className="tap h-12 cru-btn-secondary text-[14px]">{L('Cancel')}</button>
            <a
              href={open.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                onOpened();
                setOpen(null);
              }}
              className="tap h-12 cru-btn-primary text-[14px] inline-flex items-center justify-center gap-1.5"
            >
              {L('Continue')} <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </Sheet>
      )}

      {info && (
        <Sheet title={L('How staking works')} onClose={() => setInfo(false)}>
          <ol className="space-y-3 text-[13px] leading-[19px]">
            {[
              L('You send TON to a staking protocol. It helps secure the network.'),
              L('In return you often get a liquid token (like tsTON) that stays in your wallet.'),
              L('Rewards are added to the value of that token over time. They vary and are not guaranteed.'),
              L('To exit, you swap the token back or request a withdrawal. This can take hours or days.'),
            ].map((txt, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[12px] font-bold" style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}>{i + 1}</span>
                <span>{txt}</span>
              </li>
            ))}
          </ol>
          <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
            {L('Staking has risks: bugs in smart contracts, price swings, and slow exits. Only use what you can afford to lock.')}
          </p>
        </Sheet>
      )}
    </div>
  );
};
