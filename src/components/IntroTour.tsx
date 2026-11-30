import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ServerOff, Network, Repeat, Coins, ChevronRight } from 'lucide-react';
import { t, type LocaleCode } from '../i18n';
import type { TranslationKey } from '../i18n/en';

export const INTRO_STORAGE_KEY = 'cruoto_intro_v1';
export const OPEN_INTRO_EVENT = 'cruoto-open-intro';

interface Slide {
  icon: React.FC<{ className?: string }>;
  title: TranslationKey;
  body: TranslationKey;
  tint: string;
  fg: string;
}

const SLIDES: Slide[] = [
  { icon: ShieldCheck, title: 'onb.s1.title', body: 'onb.s1.body', tint: 'var(--t1)', fg: 'var(--ok)' },
  { icon: ServerOff, title: 'onb.s2.title', body: 'onb.s2.body', tint: 'var(--t2)', fg: '#1aa37a' },
  { icon: Network, title: 'onb.s3.title', body: 'onb.s3.body', tint: 'var(--t3)', fg: 'var(--ac2)' },
  { icon: Repeat, title: 'onb.s4.title', body: 'onb.s4.body', tint: 'var(--t1)', fg: 'var(--ok)' },
  { icon: Coins, title: 'onb.s5.title', body: 'onb.s5.body', tint: 'var(--t3)', fg: 'var(--ac2)' },
];

export function hasSeenIntro(): boolean {
  try {
    return localStorage.getItem(INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  try {
    localStorage.setItem(INTRO_STORAGE_KEY, '1');
  } catch {
    // storage unavailable: the intro may show again, which is harmless
  }
}

interface IntroTourProps {
  /** Re-renders on language change so text updates instantly. */
  locale: LocaleCode;
  onFinish: () => void;
}

export const IntroTour: React.FC<IntroTourProps> = ({ locale, onFinish }) => {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev'>('next');
  const last = index === SLIDES.length - 1;
  const slide = SLIDES[index];
  const Icon = slide.icon;

  const finish = useCallback(() => {
    markIntroSeen();
    onFinish();
  }, [onFinish]);

  const next = useCallback(() => {
    if (last) {
      finish();
      return;
    }
    setDir('next');
    setIndex((i) => i + 1);
  }, [last, finish]);

  const prev = useCallback(() => {
    setDir('prev');
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, finish]);

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-center anim-fade"
      style={{ backgroundColor: 'var(--scrim)' }}
      data-locale={locale}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-[430px] h-full flex flex-col"
        style={{ backgroundColor: 'var(--bg)', color: 'var(--tx)' }}
      >
        {/* Top bar: progress on the left, Skip on the top right */}
        <div className="flex items-center justify-between px-5 pt-[max(16px,env(safe-area-inset-top))] h-14 shrink-0">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {SLIDES.map((_, i) => (
              <span
                key={i}
                className="h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: i === index ? 22 : 6,
                  backgroundColor: i <= index ? 'var(--ac)' : 'var(--bd2)',
                }}
              />
            ))}
          </div>
          <button
            onClick={finish}
            className="tap px-3 h-9 rounded-xl text-[14px] font-semibold"
            style={{ backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}
          >
            {t('common.skip')}
          </button>
        </div>

        {/* Slide */}
        <div
          key={index}
          className={`flex-1 min-h-0 flex flex-col items-center justify-center px-7 text-center ${
            dir === 'next' ? 'anim-next' : 'anim-prev'
          }`}
        >
          <div className="relative w-[148px] h-[148px] flex items-center justify-center mb-9">
            <span className="orb-ring absolute inset-0 rounded-full" style={{ backgroundColor: slide.tint }} />
            <span
              className="orb-ring delay absolute inset-0 rounded-full"
              style={{ backgroundColor: slide.tint }}
            />
            <div
              className="orb-float relative w-[112px] h-[112px] rounded-[34px] flex items-center justify-center shadow-lg"
              style={{ backgroundColor: slide.tint, color: slide.fg }}
            >
              <Icon className="w-14 h-14 stroke-[1.6]" />
            </div>
          </div>
          <h2 className="text-[28px] leading-[34px] font-bold tracking-[-0.02em]">{t(slide.title)}</h2>
          <p className="mt-3 text-[16px] leading-[24px]" style={{ color: 'var(--tx2)' }}>
            {t(slide.body)}
          </p>
        </div>

        {/* Controls */}
        <div
          className="px-5 pt-3 shrink-0 flex gap-3"
          style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
        >
          {index > 0 && (
            <button
              onClick={prev}
              className="tap h-[56px] px-6 cru-btn-secondary text-[16px] font-semibold"
            >
              {t('common.back')}
            </button>
          )}
          <button
            onClick={next}
            className="tap flex-1 h-[56px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-1.5"
          >
            {last ? t('onb.cta') : t('common.next')}
            {!last && <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
