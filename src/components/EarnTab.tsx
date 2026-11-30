import React, { useMemo, useState } from 'react';
import {
  PiggyBank,
  Table2,
  ExternalLink,
  Plus,
  X,
  Info,
  ArrowUpDown,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { EARN_PROTOCOLS, formatCurrency, formatTvl } from '../services/blockchainRpc';
import { t as tr } from '../i18n';

function getProtocolTile(chain: string, idx: number): { bg: string; fg: string } {
  if (chain === 'TON') return { bg: 'var(--t2)', fg: '#0098ea' };
  if (idx % 2 === 0) return { bg: 'var(--t3)', fg: 'var(--ac2)' };
  return { bg: 'var(--t1)', fg: 'var(--ok)' };
}

export const EarnTab: React.FC = () => {
  const {
    currency,
    savingsGoals,
    addSavingsGoal,
    depositToGoal,
    requestWalletAction,
    claimQuest,
    showToast,
  } = useWallet();

  const [chainFilter, setChainFilter] = useState<'ALL' | 'TON' | 'EVM'>('ALL');
  const [showMatrix, setShowMatrix] = useState(false);
  const [sortBy, setSortBy] = useState<'apy' | 'tvl'>('apy');
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [confirmProtocol, setConfirmProtocol] = useState<(typeof EARN_PROTOCOLS)[number] | null>(null);

  const [goalName, setGoalName] = useState('New laptop');
  const [goalEmoji, setGoalEmoji] = useState('💻');
  const [goalTarget, setGoalTarget] = useState('1200');
  const [goalProtocolId, setGoalProtocolId] = useState(EARN_PROTOCOLS[0].id);

  const filteredProtocols = useMemo(() => {
    const list = EARN_PROTOCOLS.filter((p) => {
      if (chainFilter === 'ALL') return true;
      if (chainFilter === 'TON') return p.chain === 'TON';
      return p.chain !== 'TON';
    });
    return [...list].sort((a, b) =>
      sortBy === 'apy' ? b.historicalApy - a.historicalApy : b.tvlBillions - a.tvlBillions
    );
  }, [chainFilter, sortBy]);

  return (
    <div className="space-y-4">
      <h1 className="text-[28px] font-bold tracking-[-0.02em]">{tr('earn.title')}</h1>

      {/* Clean Compliance Disclaimer Banner (matches s-Earn) */}
      <div className="cru-card p-3.5 flex items-start gap-3">
        <Info className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--tx2)' }} />
        <p className="text-[12px] leading-[18px]" style={{ color: 'var(--tx2)' }}>
          {tr('earn.disclaimer')}
        </p>
      </div>

      {/* Smart Savings Goals */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="text-[16px] font-bold">{tr('earn.savingsGoals')}</div>
          <button
            onClick={() => setShowGoalForm((v) => !v)}
            className="tap inline-flex items-center gap-1 px-3 h-8 rounded-[10px] text-[12px] font-semibold"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> {tr('earn.newGoal')}
          </button>
        </div>

        {showGoalForm && (
          <div className="cru-card p-4 space-y-2.5 sheetin">
            <div className="flex gap-2">
              <input
                value={goalEmoji}
                onChange={(e) => setGoalEmoji(e.target.value)}
                className="w-12 text-center cru-input h-11 text-[16px]"
              />
              <input
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Goal name (e.g. New laptop)"
                className="flex-1 cru-input px-3 h-11 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="Target USD"
                className="cru-input px-3 h-11 text-[13px]"
              />
              <select
                value={goalProtocolId}
                onChange={(e) => setGoalProtocolId(e.target.value)}
                className="cru-input px-3 h-11 text-[13px]"
              >
                {EARN_PROTOCOLS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (~{p.historicalApy}%)
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() =>
                requestWalletAction(() => {
                  const proto = EARN_PROTOCOLS.find((p) => p.id === goalProtocolId) ?? EARN_PROTOCOLS[0];
                  addSavingsGoal({
                    name: goalName.trim() || 'Savings Vault',
                    emoji: goalEmoji || '🎯',
                    targetUsd: Math.max(10, Number(goalTarget) || 500),
                    currentUsd: 0,
                    protocolId: proto.id,
                    protocolName: proto.name,
                    historicalApy: proto.historicalApy,
                    chain: proto.chain,
                  });
                  claimQuest('first-earn');
                  setShowGoalForm(false);
                })
              }
              className="tap w-full h-11 cru-btn-primary text-[13px]"
            >
              Create Savings Goal (+200 $CRU Quest)
            </button>
          </div>
        )}

        {savingsGoals.length === 0 ? (
          <div className="cru-card p-4 flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
            >
              <PiggyBank className="w-5 h-5" />
            </div>
            <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
              No savings goals yet. Create a goal linked to Tonstakers, Aave v3, Ethena, or Sky.
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {savingsGoals.map((g) => {
              const pct =
                g.targetUsd > 0 && Number.isFinite(g.currentUsd)
                  ? Math.min(100, Math.max(0, (g.currentUsd / g.targetUsd) * 100))
                  : 0;
              return (
                <div key={g.id} className="cru-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-10 h-10 rounded-[12px] flex items-center justify-center text-[18px]"
                        style={{ backgroundColor: 'var(--t1)' }}
                      >
                        {g.emoji}
                      </span>
                      <div>
                        <div className="text-[15px] font-semibold">{g.name}</div>
                        <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                          {formatCurrency(g.currentUsd, currency)} of {formatCurrency(g.targetUsd, currency)} · {g.protocolName}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[15px] font-bold" style={{ color: 'var(--ok)' }}>
                        {pct.toFixed(0)}%
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                        ~{g.historicalApy}% APY
                      </div>
                    </div>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--elev)' }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.max(4, pct)}%`, backgroundColor: 'var(--ac)' }}
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        depositToGoal(g.id, 50);
                        showToast(`Routed $50 deposit preview to ${g.protocolName}.`);
                      }}
                      className="tap px-3 h-8 rounded-[10px] text-[12px] font-semibold"
                      style={{ backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
                    >
                      +$50 Top-Up
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter Pills + Compare All 11 (matches s-Earn) */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex gap-1.5">
          {(['ALL', 'TON', 'EVM'] as const).map((c) => {
            const active = chainFilter === c;
            return (
              <button
                key={c}
                onClick={() => setChainFilter(c)}
                className="tap px-3.5 h-9 rounded-[12px] text-[13px] font-semibold"
                style={
                  active
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }
                }
              >
                {c}
              </button>
            );
          })}
        </div>
        <button
          onClick={() => setShowMatrix(true)}
          className="tap px-3.5 h-9 rounded-[12px] text-[13px] font-semibold inline-flex items-center gap-1.5"
          style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
        >
          <span>Compare All 11</span>
          <Table2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 11 External DeFi Protocol Cards */}
      <div className="space-y-2.5">
        {filteredProtocols.map((p, idx) => {
          const tile = getProtocolTile(p.chain, idx);
          return (
            <div key={p.id} className="cru-card p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-[46px] h-[46px] rounded-[14px] flex items-center justify-center text-[17px] font-bold shrink-0"
                  style={{ backgroundColor: tile.bg, color: tile.fg }}
                >
                  {p.name.slice(0, 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[16px] font-semibold truncate">{p.name}</div>
                  <div className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--tx2)' }}>
                    {p.chain} · {p.category} · TVL {formatTvl(p.tvlBillions)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[16px] font-bold" style={{ color: 'var(--ok)' }}>
                    {p.historicalApy}%
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                    historical APY
                  </div>
                </div>
              </div>

              <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
                {p.description} · Exit: {p.withdrawalSpeed}
              </div>

              <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                Source: Static estimate · Updated: Reference metrics
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConfirmProtocol(p)}
                  className="tap w-full h-10 rounded-[12px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                >
                  Open protocol <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Third-Party Protocol Confirmation Sheet (B10) */}
      {confirmProtocol && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setConfirmProtocol(null)}
        >
          <div
            className="w-full max-w-[430px] cru-sheet sheetin p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full mx-auto -mt-1" style={{ backgroundColor: 'var(--bd2)' }} />
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold">{confirmProtocol.name}</h3>
              <button onClick={() => setConfirmProtocol(null)} aria-label="Close" className="tap cru-icon-btn">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
              Third-party protocol. Cruoto does not manage or audit it.
            </p>
            <div className="cru-card p-3.5 text-[12px] space-y-1" style={{ color: 'var(--tx2)' }}>
              <div>URL: <strong style={{ color: 'var(--tx)' }}>{confirmProtocol.contractUrl}</strong></div>
              <div>Chain: <strong style={{ color: 'var(--tx)' }}>{confirmProtocol.chain}</strong></div>
              <div>{confirmProtocol.riskNote}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setConfirmProtocol(null)}
                className="tap h-12 cru-btn-secondary text-[14px]"
              >
                Cancel
              </button>
              <a
                href={confirmProtocol.contractUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  claimQuest('first-earn');
                  setConfirmProtocol(null);
                }}
                className="tap h-12 cru-btn-primary text-[14px] inline-flex items-center justify-center gap-1.5"
              >
                Continue <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Compare All 11 Bottom Sheet */}
      {showMatrix && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setShowMatrix(false)}
        >
          <div
            className="w-full max-w-[430px] cru-sheet sheetin p-5 max-h-[88vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full mx-auto -mt-1" style={{ backgroundColor: 'var(--bd2)' }} />
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold">Compare All 11 Protocols</h3>
              <button onClick={() => setShowMatrix(false)} className="tap cru-icon-btn">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setSortBy('apy')}
                className="tap px-3.5 h-9 rounded-[12px] text-[12px] font-semibold inline-flex items-center gap-1.5"
                style={
                  sortBy === 'apy'
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }
                }
              >
                <ArrowUpDown className="w-3.5 h-3.5" /> Sort by APY
              </button>
              <button
                onClick={() => setSortBy('tvl')}
                className="tap px-3.5 h-9 rounded-[12px] text-[12px] font-semibold inline-flex items-center gap-1.5"
                style={
                  sortBy === 'tvl'
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }
                }
              >
                <ArrowUpDown className="w-3.5 h-3.5" /> Sort by TVL
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px] border-collapse">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--bd)', color: 'var(--tx2)' }}>
                    <th className="py-2.5 pr-2 font-semibold">Protocol</th>
                    <th className="py-2.5 px-2 font-semibold">Chain</th>
                    <th className="py-2.5 px-2 font-semibold">APY</th>
                    <th className="py-2.5 px-2 font-semibold">TVL</th>
                    <th className="py-2.5 pl-2 font-semibold">Exit</th>
                  </tr>
                </thead>
                <tbody>
                  {[...EARN_PROTOCOLS]
                    .sort((a, b) =>
                      sortBy === 'apy' ? b.historicalApy - a.historicalApy : b.tvlBillions - a.tvlBillions
                    )
                    .map((p) => (
                      <tr key={p.id} className="border-b" style={{ borderColor: 'var(--bd)' }}>
                        <td className="py-2.5 pr-2 font-semibold">{p.name}</td>
                        <td className="py-2.5 px-2" style={{ color: 'var(--tx2)' }}>{p.chain}</td>
                        <td className="py-2.5 px-2 font-bold" style={{ color: 'var(--ok)' }}>
                          {p.historicalApy}%
                        </td>
                        <td className="py-2.5 px-2 font-mono">{formatTvl(p.tvlBillions)}</td>
                        <td className="py-2.5 pl-2" style={{ color: 'var(--tx2)' }}>{p.withdrawalSpeed}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
