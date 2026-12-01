import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, Lock, Users, Smartphone, Calendar, ArrowLeftRight, PiggyBank, Gift, Download, ArrowUpRight,
  BookOpen, ShieldCheck, Gem, MessageCircle, Video, Star, Timer,
} from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import type { QuestCategory, QuestIcon } from '../../config/quests';
import { L } from '../../i18n';
import { useQuests, type QuestRow } from './useQuests';
import { PromoCard } from './PromoCard';
import { countdownLabel } from './OverviewPanel';

const ICONS: Record<QuestIcon, React.FC<{ className?: string }>> = {
  invite: Users, home: Smartphone, daily: Calendar, swap: ArrowLeftRight, earn: PiggyBank, gift: Gift, backup: Download,
  send: ArrowUpRight, learn: BookOpen, shield: ShieldCheck, ton: Gem, social: MessageCircle, video: Video, star: Star,
};

type Filter = 'all' | QuestCategory;
const READ_SECONDS = 6;

export const QuestsPanel: React.FC = () => {
  const { claimQuest } = useWallet();
  const { rows, now } = useQuests();
  const [filter, setFilter] = useState<Filter>('all');
  const [reading, setReading] = useState<{ id: string; readyAt: number } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!reading) return;
    const id = setInterval(() => setTick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [reading]);

  const filters: [Filter, string][] = [
    ['all', L('All')], ['learn', L('Learn')], ['security', L('Security')], ['wallet', L('Wallet')],
    ['social', L('Social')], ['promo', L('Videos')],
  ];
  const visible = rows.filter((r) => filter === 'all' || r.def.category === filter);
  const normal = visible.filter((r) => r.def.kind !== 'promo');
  const promoRows = rows.filter((r) => r.def.kind === 'promo');

  const ready = normal.filter((r) => r.info.status === 'open');
  const blocked = normal.filter((r) => r.info.status === 'needsStreak');
  const waiting = normal
    .filter((r) => r.info.status === 'locked' || r.info.status === 'cooldown')
    .sort((a, b) => (a.info.at ?? 0) - (b.info.at ?? 0));
  const done = normal.filter((r) => r.info.status === 'done' || r.info.status === 'ended');

  const periodLabel = (r: QuestRow) =>
    r.def.period === 'daily' ? L('Daily') : r.def.period === 'weekly' ? L('Weekly') : r.def.period === 'season' ? L('Season 1') : null;

  const renderRow = (r: QuestRow, i: number) => {
    const { def, info } = r;
    const Icon = ICONS[def.icon];
    const isReading = reading?.id === def.id;
    const secondsLeft = isReading ? Math.max(0, Math.ceil((reading.readyAt - Date.now()) / 1000)) : 0;
    void tick;
    const open = info.status === 'open';
    const wait = info.status === 'locked' || info.status === 'cooldown';
    const finished = info.status === 'done' || info.status === 'ended';
    const tag = periodLabel(r);
    return (
      <div key={def.id} className="cru-card p-3.5 flex items-start gap-3 anim-pop" style={{ animationDelay: `${Math.min(i, 8) * 40}ms`, opacity: wait || finished ? 0.78 : 1 }}>
        <div
          className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
          style={{ backgroundColor: open ? 'var(--t1)' : 'var(--elev)', color: open ? 'var(--ok)' : 'var(--tx2)' }}
        >
          {finished ? <CheckCircle2 className="w-5 h-5" /> : wait ? <Lock className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[14px] font-semibold">{def.title()}</span>
            {tag && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--elev)', color: 'var(--ac2)' }}>
                {tag}
              </span>
            )}
          </div>
          {(open || isReading || def.kind === 'read') && !wait && (
            <div className="text-[12px] leading-[16px] mt-0.5" style={{ color: 'var(--tx2)' }}>{def.desc()}</div>
          )}
          {info.status === 'needsStreak' && (
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--tx2)' }}>{L('Needs a {n}-day streak', { n: def.needsStreak ?? 0 })}</div>
          )}
          {wait && info.at && (
            <div className="text-[12px] mt-0.5 tabular-nums font-semibold" style={{ color: 'var(--ac2)' }}>
              {info.status === 'cooldown' ? L('Again') + ' · ' : ''}
              {countdownLabel(info.at - now)}
            </div>
          )}
        </div>
        {open && (
          <button
            disabled={isReading && secondsLeft > 0}
            onClick={() => {
              if (def.kind === 'read' && !(isReading && secondsLeft === 0)) {
                setReading({ id: def.id, readyAt: Date.now() + READ_SECONDS * 1000 });
                return;
              }
              setReading(null);
              claimQuest(def.id);
            }}
            className="tap px-3 h-9 rounded-[12px] text-[12px] font-bold shrink-0 tabular-nums disabled:opacity-60 inline-flex items-center gap-1"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
          >
            {def.kind === 'read' && !isReading ? L('Read') : isReading && secondsLeft > 0 ? (<><Timer className="w-3.5 h-3.5" />{secondsLeft}</>) : `+${def.rewardCru.toLocaleString('en-US')}`}
          </button>
        )}
        {!open && !wait && !finished && (
          <span className="text-[12px] font-bold tabular-nums shrink-0" style={{ color: 'var(--tx2)' }}>+{def.rewardCru.toLocaleString('en-US')}</span>
        )}
        {finished && <span className="text-[11px] font-bold shrink-0" style={{ color: 'var(--tx2)' }}>{info.status === 'ended' ? L('Ended') : L('Claimed')}</span>}
        {wait && <span className="text-[12px] font-bold tabular-nums shrink-0" style={{ color: 'var(--tx2)' }}>+{def.rewardCru.toLocaleString('en-US')}</span>}
      </div>
    );
  };

  const section = (title: string, list: QuestRow[]) =>
    list.length > 0 && (
      <div className="space-y-2">
        <div className="text-[13px] font-bold px-0.5" style={{ color: 'var(--tx2)' }}>{title} · {list.length}</div>
        {list.map(renderRow)}
      </div>
    );

  return (
    <div className="space-y-3.5">
      <div className="bn-seg">
        {filters.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className="tap px-3.5 h-9 rounded-full text-[13px] font-semibold"
            style={filter === id ? { backgroundColor: 'var(--ac2)', color: '#fff' } : { backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
          >
            {label}
          </button>
        ))}
      </div>
      {section(L('Ready'), ready)}
      {section(L('Needs more'), blocked)}
      {section(L('Coming up'), waiting)}
      {(filter === 'all' || filter === 'promo') && <PromoCard rows={promoRows} now={now} />}
      {section(L('Done'), done)}
      <p className="text-[11px] leading-[16px] px-1" style={{ color: 'var(--tx2)' }}>
        {L('Preview: tasks are confirmed on your word for now. After the bot launch the server checks them. Rewards are tied to TON only.')}
      </p>
    </div>
  );
};
