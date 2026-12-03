import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Check } from 'lucide-react';
import { L, t, type LocaleCode } from '../i18n';
import { INTRO_ART } from './IntroArt';
import type { TranslationKey } from '../i18n/en';

export const INTRO_STORAGE_KEY = 'cruoto_intro_v1';
export const OPEN_INTRO_EVENT = 'cruoto-open-intro';

interface Slide {
  title: TranslationKey;
  body: TranslationKey;
  facts: () => string[];
}

const SLIDES: Slide[] = [
  { title: 'onb.s1.title', body: 'onb.s1.body', facts: () => [L('AES-256 encryption'), L('Keys never leave the phone'), L('Open source')] },
  { title: 'onb.s2.title', body: 'onb.s2.body', facts: () => [L('No sign-up'), L('No email or passport'), L('Free to use')] },
  { title: 'onb.s3.title', body: 'onb.s3.body', facts: () => [L('8 networks'), L('One secret phrase'), L('Bitcoin, TON, USDT')] },
  { title: 'onb.s4.title', body: 'onb.s4.body', facts: () => [L('Swaps inside the app'), L('Live network fees'), L('Transfer status')] },
  { title: 'onb.s5.title', body: 'onb.s5.body', facts: () => [L('Daily quests'), L('Lower fees'), L('VIP themes')] },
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
  const Art = INTRO_ART[index];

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

  // Swipe left / right on phones, like any onboarding.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t0 = e.touches[0];
    touch.current = { x: t0.clientX, y: t0.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t1 = e.changedTouches[0];
    const dx = t1.clientX - start.x;
    const dy = t1.clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    if (dx < 0) next();
    else if (index > 0) prev();
  };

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
        className="relative w-full max-w-[430px] h-full flex flex-col select-none"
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

        {/* Slide: animated stage on top, text and quick facts below */}
        <div
          key={index}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className={`flex-1 min-h-0 flex flex-col px-5 overflow-hidden ${dir === 'next' ? 'anim-next' : 'anim-prev'}`}
        >
          <div className="intro-stage relative rounded-[32px] overflow-hidden shrink-0 h-[clamp(150px,36vh,340px)] h-[clamp(150px,36dvh,340px)] [@media(max-height:680px)]:h-[clamp(130px,27dvh,320px)] [@media(max-height:560px)]:h-[110px] flex items-center justify-center shadow-lg">
            <div className="w-[88%] h-[88%]">
              <Art />
            </div>
            <span
              className="absolute top-4 left-4 px-2.5 h-7 rounded-full text-[12px] font-bold inline-flex items-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.16)', color: '#fff' }}
            >
              {index + 1} / {SLIDES.length}
            </span>
          </div>
          {/* Scrolls on short screens instead of sliding under the picture or the buttons. */}
          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain py-4">
            <div className="my-auto">
            <h2 className="text-[26px] leading-[31px] [@media(max-height:700px)]:text-[22px] [@media(max-height:700px)]:leading-[27px] font-extrabold tracking-[-0.02em]">{t(slide.title)}</h2>
            <p className="mt-2.5 text-[15px] leading-[22px] [@media(max-height:700px)]:text-[14px] [@media(max-height:700px)]:leading-[20px]" style={{ color: 'var(--tx2)' }}>
              {t(slide.body)}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {slide.facts().map((f, i) => (
                <span
                  key={f}
                  className="chip-in h-8 pl-1.5 pr-3 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold"
                  style={{ backgroundColor: 'var(--surf)', animationDelay: `${0.15 + i * 0.08}s` }}
                >
                  <span
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center"
                    style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  {f}
                </span>
              ))}
            </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div
          className="px-5 pt-3 shrink-0 flex gap-3"
          style={{ paddingBottom: 'max(20px, calc(env(safe-area-inset-bottom) + 8px))' }}
        >
          {index > 0 && (
            <button
              onClick={prev}
              className="tap h-[56px] [@media(max-height:680px)]:h-[50px] px-6 max-[359px]:px-4 cru-btn-secondary text-[16px] max-[359px]:text-[15px] font-semibold"
            >
              {t('common.back')}
            </button>
          )}
          <button
            onClick={next}
            className="tap flex-1 h-[56px] [@media(max-height:680px)]:h-[50px] px-3 cru-btn-primary text-[16px] max-[359px]:text-[15px] inline-flex whitespace-nowrap items-center justify-center gap-1.5"
          >
            {last ? t('onb.cta') : t('common.next')}
            {!last && <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
