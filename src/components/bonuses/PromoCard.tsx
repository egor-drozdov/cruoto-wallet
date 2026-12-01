import React, { useState } from 'react';
import { Video, Clock, CheckCircle2, Lock } from 'lucide-react';
import { PROMO_PLATFORMS, PROMO_TIERS, QUEST_BY_ID } from '../../config/quests';
import { L } from '../../i18n';
import { countdownLabel } from './OverviewPanel';
import type { QuestRow } from './useQuests';
import { useWallet } from '../../context/WalletContext';

const KEY = 'cruoto_promo_v1';

interface Submission {
  id: string;
  url: string;
  at: number;
}

function load(): Submission[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const HOSTS: Record<string, RegExp> = {
  'promo-tiktok': /(^|\.)tiktok\.com$/i,
  'promo-shorts': /(^|\.)(youtube\.com|youtu\.be)$/i,
  'promo-reels': /(^|\.)instagram\.com$/i,
};

export function validPromoUrl(id: string, raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && (HOSTS[id]?.test(u.hostname) ?? false);
  } catch {
    return false;
  }
}

export const PromoCard: React.FC<{ rows: QuestRow[]; now: number }> = ({ rows, now }) => {
  const { showToast } = useWallet();
  const [subs, setSubs] = useState<Submission[]>(load);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const submit = (id: string) => {
    const url = (drafts[id] ?? '').trim();
    if (!validPromoUrl(id, url)) {
      showToast(L('Paste a link to your video on the right platform'));
      return;
    }
    const next = [...subs.filter((s) => s.id !== id), { id, url, at: Date.now() }];
    setSubs(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    showToast(L('Saved. It will be reviewed in the bot after launch.'));
  };

  return (
    <div className="cru-card p-4 space-y-3">
      <div className="flex items-center gap-2 text-[15px] font-bold">
        <Video className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
        {L('Make a video, earn CRU')}
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {PROMO_TIERS.map((t) => (
          <div key={t.views} className="p-2 rounded-[12px]" style={{ backgroundColor: 'var(--elev)' }}>
            <div className="text-[12px] font-bold tabular-nums">{t.views >= 1000 ? `${t.views / 1000}k+` : t.views}</div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--ok)' }}>+{t.rewardCru.toLocaleString('en-US')}</div>
          </div>
        ))}
      </div>
      <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
        {L('Post a short video about Cruoto. Rewards depend on views. Every video is reviewed manually in the bot, nothing is credited automatically.')}
      </p>
      {PROMO_PLATFORMS.map((p) => {
        const row = rows.find((r) => r.def.id === p.id);
        const locked = row?.info.status === 'locked';
        const sub = subs.find((s) => s.id === p.id);
        return (
          <div key={p.id} className="p-3 rounded-[14px] space-y-2" style={{ backgroundColor: 'var(--elev)' }}>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">{QUEST_BY_ID[p.id]?.title()}</span>
              {locked && (
                <span className="text-[11px] inline-flex items-center gap-1 tabular-nums" style={{ color: 'var(--ac2)' }}>
                  <Lock className="w-3 h-3" /> {countdownLabel((row?.info.at ?? now) - now)}
                </span>
              )}
            </div>
            {!locked && sub ? (
              <div className="text-[12px] flex items-start gap-1.5" style={{ color: 'var(--ok)' }}>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {L('Submitted')} <Clock className="inline w-3 h-3" /> {L('Reviewed manually in the bot after launch')}
                </span>
              </div>
            ) : !locked ? (
              <div className="flex gap-2">
                <input
                  value={drafts[p.id] ?? ''}
                  onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
                  placeholder="https://"
                  inputMode="url"
                  className="flex-1 cru-input px-3 h-10 text-[13px] min-w-0"
                  aria-label={L('Video link')}
                />
                <button
                  onClick={() => submit(p.id)}
                  className="tap px-3 h-10 rounded-[12px] text-[12px] font-bold"
                  style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                >
                  {L('Submit link')}
                </button>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
