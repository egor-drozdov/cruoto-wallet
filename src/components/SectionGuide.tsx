import React, { useCallback, useEffect, useState } from 'react';
import { X, Wallet, ArrowLeftRight, TrendingUp, Gift, Gem } from 'lucide-react';
import { t } from '../i18n';
import type { TranslationKey } from '../i18n/en';
import type { ActiveTab } from '../types/wallet';
import { Portal } from './ui/Portal';

export const OPEN_GUIDE_EVENT = 'cruoto-open-guide';
const GUIDES_STORAGE_KEY = 'cruoto_guides_v1';
const STEPS_PER_GUIDE = 3;

type GuideTab = Extract<ActiveTab, 'wallet' | 'swap' | 'earn' | 'bonuses' | 'cru'>;

const TAB_ICONS: Record<GuideTab, React.FC<{ className?: string }>> = {
  wallet: Wallet,
  swap: ArrowLeftRight,
  earn: TrendingUp,
  bonuses: Gift,
  cru: Gem,
};

function isGuideTab(tab: ActiveTab): tab is GuideTab {
  return tab === 'wallet' || tab === 'swap' || tab === 'earn' || tab === 'bonuses' || tab === 'cru';
}

function readSeen(): string[] {
  try {
    const raw = localStorage.getItem(GUIDES_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeSeen(list: string[]): void {
  try {
    localStorage.setItem(GUIDES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // storage unavailable: guide may reappear, which is harmless
  }
}

/** Marks a guide as already seen (used after the intro tour covers the wallet tab). */
export function markGuideSeen(tab: GuideTab): void {
  const seen = readSeen();
  if (!seen.includes(tab)) writeSeen([...seen, tab]);
}

interface SectionGuideProps {
  tab: ActiveTab;
  /** Auto-open is paused while the intro tour is on screen. */
  paused: boolean;
}

/**
 * A small "Guide" button on every tab plus a centered step-by-step guide
 * that opens by itself the first time a tab is visited.
 */
export const SectionGuide: React.FC<SectionGuideProps> = ({ tab, paused }) => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev'>('next');

  useEffect(() => {
    if (paused || !isGuideTab(tab)) return;
    if (readSeen().includes(tab)) return;
    const id = window.setTimeout(() => {
      setStep(0);
      setOpen(true);
    }, 450);
    return () => window.clearTimeout(id);
  }, [tab, paused]);

  const close = useCallback(() => {
    if (isGuideTab(tab)) markGuideSeen(tab);
    setOpen(false);
  }, [tab]);

  // A window opened on top (PIN screen, Send, Settings) hides the guide without marking it seen,
  // so it comes back once that window is closed.
  useEffect(() => {
    if (paused) setOpen(false);
  }, [paused]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  useEffect(() => {
    const onOpen = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_GUIDE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_GUIDE_EVENT, onOpen);
  }, []);

  if (!isGuideTab(tab)) return null;
  const Icon = TAB_ICONS[tab];
  const lastStep = step === STEPS_PER_GUIDE - 1;
  const titleKey = `guide.${tab}.${step + 1}.t` as TranslationKey;
  const bodyKey = `guide.${tab}.${step + 1}.b` as TranslationKey;

  return (
    <>
      {open && (
        <Portal><div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 anim-fade"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="anim-pop relative w-full max-w-[400px] rounded-[28px] p-6 shadow-2xl"
            style={{ backgroundColor: 'var(--sheet)', color: 'var(--tx)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={close}
              aria-label={t('common.close')}
              className="tap cru-icon-btn absolute top-3 right-3"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              className="w-14 h-14 rounded-[18px] flex items-center justify-center"
              style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
            >
              <Icon className="w-7 h-7" />
            </div>

            <div key={`${tab}-${step}`} className={`mt-5 ${dir === 'next' ? 'anim-next' : 'anim-prev'}`}>
              <div className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
                {t('guide.step', { n: step + 1, m: STEPS_PER_GUIDE })}
              </div>
              <h3 className="text-[22px] leading-[28px] font-bold tracking-[-0.01em] mt-1">{t(titleKey)}</h3>
              <p className="mt-2.5 text-[15px] leading-[22px]" style={{ color: 'var(--tx2)' }}>
                {t(bodyKey)}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: STEPS_PER_GUIDE }).map((_, i) => (
                  <span
                    key={i}
                    className="h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: i === step ? 20 : 6,
                      backgroundColor: i <= step ? 'var(--ac)' : 'var(--bd2)',
                    }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                {step > 0 && (
                  <button
                    onClick={() => {
                      setDir('prev');
                      setStep((s) => s - 1);
                    }}
                    className="tap h-11 px-4 cru-btn-secondary text-[14px] font-semibold"
                  >
                    {t('common.back')}
                  </button>
                )}
                <button
                  onClick={() => {
                    if (lastStep) {
                      close();
                    } else {
                      setDir('next');
                      setStep((s) => s + 1);
                    }
                  }}
                  className="tap h-11 px-5 cru-btn-primary text-[14px] font-semibold"
                >
                  {lastStep ? t('common.gotIt') : t('common.next')}
                </button>
              </div>
            </div>
          </div>
        </div></Portal>
      )}
    </>
  );
};
