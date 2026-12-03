import React, { useEffect, useState } from 'react';
import { Check, Globe, X, ChevronDown } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { AVAILABLE_LOCALES, t } from '../i18n';
import { Portal } from './ui/Portal';

interface LanguagePickerProps {
  /** compact: small pill for the header drawer; full: wide row for Settings. */
  variant?: 'compact' | 'full';
}

/**
 * One button that shows the current language and opens a centered chooser.
 * Choosing a language applies instantly (it is a plain state change, no loading).
 */
export const LanguagePicker: React.FC<LanguagePickerProps> = ({ variant = 'full' }) => {
  const { locale, setLocale } = useWallet();
  const [open, setOpen] = useState(false);
  const current = AVAILABLE_LOCALES.find((l) => l.id === locale) ?? AVAILABLE_LOCALES[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      {variant === 'compact' ? (
        <button
          onClick={() => setOpen(true)}
          aria-label={t('lang.title')}
          className="tap inline-flex items-center gap-1.5 px-3 h-8 rounded-[10px] text-[12px] font-bold"
          style={{ backgroundColor: 'var(--surf)', color: 'var(--tx)' }}
        >
          <Globe className="w-3.5 h-3.5" />
          {current.short}
        </button>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="tap w-full h-12 px-3.5 rounded-[14px] flex items-center justify-between text-[14px] font-semibold"
          style={{ backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
        >
          <span className="inline-flex items-center gap-2.5">
            <Globe className="w-4 h-4" style={{ color: 'var(--tx2)' }} />
            <span style={{ color: 'var(--tx2)' }}>{t('settings.language')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            {current.label}
            <ChevronDown className="w-4 h-4" style={{ color: 'var(--tx2)' }} />
          </span>
        </button>
      )}

      {open && (
        <Portal><div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 anim-fade"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('lang.title')}
            className="anim-pop w-full max-w-[360px] rounded-[28px] p-4 shadow-2xl"
            style={{ backgroundColor: 'var(--sheet)', color: 'var(--tx)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pb-2">
              <div className="text-[18px] font-bold">{t('lang.title')}</div>
              <button onClick={() => setOpen(false)} aria-label={t('common.close')} className="tap cru-icon-btn">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto">
              {AVAILABLE_LOCALES.map((loc) => {
                const active = loc.id === locale;
                return (
                  <button
                    key={loc.id}
                    onClick={() => {
                      setLocale(loc.id);
                      setOpen(false);
                    }}
                    className="tap w-full h-12 px-4 rounded-[14px] flex items-center justify-between text-[15px] font-semibold"
                    style={
                      active
                        ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                        : { backgroundColor: 'var(--surf)', color: 'var(--tx)' }
                    }
                  >
                    <span>{loc.label}</span>
                    {active ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <span className="text-[12px] font-bold opacity-60">{loc.short}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div></Portal>
      )}
    </>
  );
};
