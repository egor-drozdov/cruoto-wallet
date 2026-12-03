import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, PiggyBank, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, Clock } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { formatCurrency } from '../../services/blockchainRpc';
import { useSavingsGoals } from '../../hooks/useSavingsGoals';
import { availableBalance, daysLeft, goalProgress, totalEarmarked, type Goal } from '../../services/goals';
import { Sheet } from './Sheet';
import { L } from '../../i18n';

const EMOJIS = ['🎯', '✈️', '🏠', '🚗', '💻', '📱', '🎓', '🎁', '💍', '🏖️', '🛡️', '🚀'];

const fmtAmt = (n: number) => (n >= 1000 ? n.toFixed(2) : n >= 1 ? n.toFixed(4) : n.toFixed(6)).replace(/\.?0+$/, '') || '0';
const parseNum = (s: string) => Number(s.replace(',', '.').trim());

const Ring: React.FC<{ pct: number; emoji: string; reached: boolean }> = ({ pct, emoji, reached }) => {
  const r = 24;
  const c = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);
  return (
    <div className="relative w-[60px] h-[60px] shrink-0">
      <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
        <circle cx="30" cy="30" r={r} fill="none" stroke="var(--elev)" strokeWidth="6" />
        <circle
          cx="30" cy="30" r={r} fill="none" strokeWidth="6" strokeLinecap="round"
          stroke={reached ? 'var(--ok)' : 'var(--ac)'}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown / 100)}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-[22px]">{emoji}</div>
    </div>
  );
};

const Confetti: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[inherit]" aria-hidden>
    <style>{`@keyframes cruConf{0%{transform:translateY(-10px) rotate(0);opacity:1}100%{transform:translateY(140px) rotate(540deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.cru-conf{animation:none!important;opacity:0}}`}</style>
    {Array.from({ length: 18 }).map((_, i) => (
      <span
        key={i}
        className="cru-conf absolute block w-1.5 h-2.5 rounded-sm"
        style={{
          left: `${(i * 37) % 100}%`,
          top: 0,
          backgroundColor: ['var(--ac)', 'var(--ac2)', 'var(--ok)'][i % 3],
          animation: `cruConf ${1.4 + (i % 5) * 0.2}s ease-out ${(i % 6) * 0.08}s forwards`,
        }}
      />
    ))}
  </div>
);

export const GoalsSection: React.FC<{ onCreated: () => void }> = ({ onCreated }) => {
  const { tokens, currency } = useWallet();
  const { goals, addGoal, updateGoal, removeGoal, adjust } = useSavingsGoals();
  const [form, setForm] = useState<{ goal?: Goal } | null>(null);
  const [adj, setAdj] = useState<{ goal: Goal; mode: 'add' | 'take' } | null>(null);
  const [confetti, setConfetti] = useState<string | null>(null);

  const real = useMemo(() => tokens.filter((t) => !t.isFakeCopycat), [tokens]);
  const tok = (id: string) => tokens.find((t) => t.id === id);

  // Celebrate once when a goal is reached; re-arm when it drops below again.
  useEffect(() => {
    for (const g of goals) {
      const t = tok(g.tokenId);
      if (!t) continue;
      const p = goalProgress(g, t.balance, t.priceUsd, goals);
      if (p.reached && !g.celebrated) {
        updateGoal(g.id, { celebrated: true });
        setConfetti(g.id);
        setTimeout(() => setConfetti((c) => (c === g.id ? null : c)), 2800);
      } else if (!p.reached && g.celebrated) {
        updateGoal(g.id, { celebrated: false });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals, tokens]);

  // Totals set aside, per token
  const setAside = useMemo(() => {
    const ids = [...new Set(goals.map((g) => g.tokenId))];
    return ids.map((id) => ({ id, t: tok(id), total: totalEarmarked(goals, id) })).filter((x) => x.total > 0 && x.t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals, tokens]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <div className="text-[16px] font-bold">{L('My goals')}</div>
        <button
          onClick={() => setForm({})}
          className="tap inline-flex items-center gap-1 px-3 h-8 rounded-[10px] text-[12px] font-semibold"
          style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> {L('New goal')}
        </button>
      </div>

      {setAside.length > 0 && (
        <div className="cru-card p-3 text-[12px] space-y-1.5">
          {setAside.map(({ id, t, total }) => (
            <div key={id} className="flex justify-between gap-2">
              <span style={{ color: 'var(--tx2)' }}>{t!.symbol}: {L('available')} <strong style={{ color: 'var(--tx)' }}>{fmtAmt(availableBalance(t!.balance, goals, id))}</strong></span>
              <span style={{ color: 'var(--tx2)' }}>{L('set aside')} <strong style={{ color: 'var(--tx)' }}>{fmtAmt(total)}</strong></span>
            </div>
          ))}
        </div>
      )}

      {goals.length === 0 ? (
        <div className="cru-card p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}>
            <PiggyBank className="w-5 h-5" />
          </div>
          <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
            {L('Set a goal and set crypto aside for it. Your funds stay in your wallet.')}
          </div>
        </div>
      ) : (
        goals.map((g) => {
          const t = tok(g.tokenId);
          const balance = t?.balance ?? 0;
          const p = goalProgress(g, balance, t?.priceUsd ?? 0, goals);
          const days = daysLeft(g.deadline);
          return (
            <div key={g.id} className="cru-card p-4 space-y-3 relative overflow-hidden">
              {confetti === g.id && <Confetti />}
              <div className="flex items-center gap-3">
                <Ring pct={p.pct} emoji={g.emoji} reached={p.reached} />
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-semibold truncate">{g.name}</div>
                  <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                    {g.targetKind === 'usd'
                      ? `${formatCurrency(p.valueUsd, currency)} / ${formatCurrency(g.target, currency)}`
                      : `${fmtAmt(p.covered)} / ${fmtAmt(g.target)} ${g.symbol}`}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                    {L('set aside')} {fmtAmt(p.covered)} {g.symbol}
                    {days !== null && (
                      <span className="inline-flex items-center gap-0.5 ml-2" style={days < 0 && !p.reached ? { color: 'var(--err, var(--tx2))' } : undefined}>
                        <Clock className="w-3 h-3" />
                        {days < 0 ? L('overdue') : L('{n} d left', { n: days })}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-[17px] font-bold" style={{ color: p.reached ? 'var(--ok)' : 'var(--tx)' }}>
                  {Math.floor(p.pct)}%
                </div>
              </div>

              {p.reached && (
                <div className="text-[12px] font-semibold" style={{ color: 'var(--ok)' }}>🎉 {L('Goal reached!')}</div>
              )}
              {p.overAllocated && (
                <div className="flex gap-2 text-[12px] leading-[16px] rounded-[10px] p-2.5" style={{ backgroundColor: 'var(--t1)', color: 'var(--tx2)' }}>
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{L('Your {symbol} balance is lower than the amount set aside. Release some or add funds.', { symbol: g.symbol })}</span>
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => setAdj({ goal: g, mode: 'add' })} className="tap flex-1 h-9 rounded-[10px] text-[12px] font-semibold inline-flex items-center justify-center gap-1" style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}>
                  <ArrowDownToLine className="w-3.5 h-3.5" /> {L('Set aside')}
                </button>
                <button onClick={() => setAdj({ goal: g, mode: 'take' })} className="tap flex-1 h-9 rounded-[10px] text-[12px] font-semibold inline-flex items-center justify-center gap-1" style={{ backgroundColor: 'var(--elev)', color: 'var(--tx)' }}>
                  <ArrowUpFromLine className="w-3.5 h-3.5" /> {L('Release')}
                </button>
                <button onClick={() => setForm({ goal: g })} aria-label={L('Edit')} className="tap cru-icon-btn"><Pencil className="w-4 h-4" /></button>
              </div>
            </div>
          );
        })
      )}

      {form && (
        <GoalForm
          goal={form.goal}
          tokens={real}
          onClose={() => setForm(null)}
          onSave={(v) => {
            if (form.goal) updateGoal(form.goal.id, { ...v, celebrated: false });
            else {
              addGoal(v);
              onCreated();
            }
            setForm(null);
          }}
          onDelete={
            form.goal
              ? () => {
                  removeGoal(form.goal!.id);
                  setForm(null);
                }
              : undefined
          }
        />
      )}

      {adj && (
        <AdjustSheet
          goal={adj.goal}
          mode={adj.mode}
          balance={tok(adj.goal.tokenId)?.balance ?? 0}
          avail={availableBalance(tok(adj.goal.tokenId)?.balance ?? 0, goals, adj.goal.tokenId)}
          onClose={() => setAdj(null)}
          onApply={(delta) => {
            const res = adjust(adj.goal.id, delta, tok(adj.goal.tokenId)?.balance ?? 0);
            if (res.ok) setAdj(null);
            return res.ok ? null : res.reason;
          }}
        />
      )}
    </div>
  );
};

const AdjustSheet: React.FC<{
  goal: Goal;
  mode: 'add' | 'take';
  balance: number;
  avail: number;
  onClose: () => void;
  onApply: (delta: number) => string | null;
}> = ({ goal, mode, avail, onClose, onApply }) => {
  const [val, setVal] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const max = mode === 'add' ? avail : goal.earmarked;
  return (
    <Sheet title={mode === 'add' ? L('Set aside') : L('Release')} onClose={onClose}>
      <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
        {mode === 'add'
          ? L('Nothing is sent anywhere. The amount stays in your wallet and is only marked as set aside.')
          : L('The amount goes back to available. Nothing is sent anywhere.')}
      </p>
      <div className="flex gap-2">
        <input
          inputMode="decimal"
          value={val}
          onChange={(e) => { setVal(e.target.value); setErr(null); }}
          placeholder={`0 ${goal.symbol}`}
          className="flex-1 min-w-0 cru-input px-3 h-11 text-[14px]"
          autoFocus
        />
        <button onClick={() => setVal(String(max))} className="tap px-3 h-11 rounded-[12px] text-[13px] font-semibold" style={{ backgroundColor: 'var(--elev)' }}>
          {L('Max')}
        </button>
      </div>
      <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
        {mode === 'add' ? L('Available') : L('Set aside')}: {fmtAmt(max)} {goal.symbol}
      </div>
      {err && <div className="text-[12px] font-semibold" style={{ color: 'var(--err, var(--tx))' }}>{err}</div>}
      <button
        className="tap w-full h-12 cru-btn-primary text-[14px]"
        onClick={() => {
          const n = parseNum(val);
          if (!Number.isFinite(n) || n <= 0) return setErr(L('Enter an amount.'));
          const reason = onApply(mode === 'add' ? n : -n);
          if (reason) setErr(mode === 'add' ? L('Not enough available {symbol}.', { symbol: goal.symbol }) : L('More than is set aside.'));
        }}
      >
        {L('Confirm')}
      </button>
    </Sheet>
  );
};

const GoalForm: React.FC<{
  goal?: Goal;
  tokens: ReturnType<typeof useWallet>['tokens'];
  onClose: () => void;
  onSave: (v: { name: string; emoji: string; tokenId: string; symbol: string; targetKind: 'usd' | 'token'; target: number; deadline?: string }) => void;
  onDelete?: () => void;
}> = ({ goal, tokens, onClose, onSave, onDelete }) => {
  const [name, setName] = useState(goal?.name ?? '');
  const [emoji, setEmoji] = useState(goal?.emoji ?? EMOJIS[0]);
  const [tokenId, setTokenId] = useState(goal?.tokenId ?? tokens.find((t) => t.symbol === 'TON')?.id ?? tokens[0]?.id ?? '');
  const [kind, setKind] = useState<'usd' | 'token'>(goal?.targetKind ?? 'usd');
  const [target, setTarget] = useState(goal ? String(goal.target) : '');
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [confirmDel, setConfirmDel] = useState(false);
  const [err, setErr] = useState('');
  const locked = !!goal && goal.earmarked > 0;
  const sel = tokens.find((t) => t.id === tokenId);
  const symbol = sel?.symbol ?? goal?.symbol ?? '';

  return (
    <Sheet title={goal ? L('Edit goal') : L('New goal')} onClose={onClose}>
      <div className="flex gap-1.5 flex-wrap">
        {EMOJIS.map((e) => (
          <button key={e} onClick={() => setEmoji(e)} className="tap w-9 h-9 rounded-[10px] text-[18px]" style={{ backgroundColor: emoji === e ? 'var(--ac)' : 'var(--surf)' }}>
            {e}
          </button>
        ))}
      </div>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={L('Goal name (e.g. New laptop)')} className="w-full cru-input px-3 h-11 text-[14px]" />
      <div className="grid grid-cols-2 gap-2">
        <select value={tokenId} disabled={locked} onChange={(e) => setTokenId(e.target.value)} className="cru-input px-3 h-11 text-[13px]">
          {goal && !sel && <option value={goal.tokenId}>{goal.symbol}</option>}
          {tokens.map((t) => (
            <option key={t.id} value={t.id}>{t.symbol} · {t.chain}</option>
          ))}
        </select>
        <div className="flex rounded-[12px] p-0.5" style={{ backgroundColor: 'var(--surf)' }}>
          {(['usd', 'token'] as const).map((k) => (
            <button key={k} onClick={() => setKind(k)} className="tap flex-1 rounded-[10px] text-[12px] font-semibold" style={kind === k ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { color: 'var(--tx2)' }}>
              {k === 'usd' ? 'USD' : symbol || L('Token')}
            </button>
          ))}
        </div>
      </div>
      <input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={L('Target amount')} className="w-full cru-input px-3 h-11 text-[14px]" />
      <label className="block text-[12px]" style={{ color: 'var(--tx2)' }}>
        {L('Deadline (optional)')}
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="mt-1 w-full cru-input px-3 h-11 text-[14px]" />
      </label>
      {err && <div className="text-[12px] font-semibold">{err}</div>}
      <button
        className="tap w-full h-12 cru-btn-primary text-[14px]"
        onClick={() => {
          const n = parseNum(target);
          if (!name.trim()) return setErr(L('Give the goal a name.'));
          if (!Number.isFinite(n) || n <= 0) return setErr(L('Enter a target amount.'));
          if (!tokenId) return setErr(L('Choose a token.'));
          onSave({ name: name.trim(), emoji, tokenId, symbol, targetKind: kind, target: n, deadline: deadline || undefined });
        }}
      >
        {L('Save')}
      </button>
      {onDelete &&
        (confirmDel ? (
          <button onClick={onDelete} className="tap w-full h-11 rounded-[12px] text-[13px] font-semibold" style={{ backgroundColor: 'var(--elev)' }}>
            {L('Tap again to delete. Set-aside funds stay in your wallet.')}
          </button>
        ) : (
          <button onClick={() => setConfirmDel(true)} className="tap w-full h-11 rounded-[12px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5" style={{ color: 'var(--tx2)' }}>
            <Trash2 className="w-4 h-4" /> {L('Delete goal')}
          </button>
        ))}
    </Sheet>
  );
};
