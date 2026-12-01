import React, { useEffect, useState } from 'react';
import { CircleHelp, BookOpen, Play } from 'lucide-react';
import { L } from '../../i18n';
import { OPEN_INTRO_EVENT } from '../IntroTour';
import { OPEN_GUIDE_EVENT } from '../SectionGuide';

/** "?" button for the top bar: section guide of the current tab and intro replay. */
export const HelpMenu: React.FC = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const fire = (name: string) => {
    setOpen(false);
    window.dispatchEvent(new Event(name));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={L('Help')}
        aria-expanded={open}
        className="tap cru-icon-btn"
      >
        <CircleHelp className="w-5 h-5 stroke-[1.9]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="anim-pop absolute right-0 top-12 z-50 w-[220px] rounded-[18px] p-1.5 shadow-2xl"
            style={{ backgroundColor: 'var(--sheet)', border: '1px solid var(--bd)' }}
          >
            <button
              onClick={() => fire(OPEN_GUIDE_EVENT)}
              className="tap w-full h-11 px-3 rounded-[12px] flex items-center gap-2.5 text-[14px] font-semibold text-left"
            >
              <BookOpen className="w-4 h-4" style={{ color: 'var(--ac2)' }} /> {L('Guide for this tab')}
            </button>
            <button
              onClick={() => fire(OPEN_INTRO_EVENT)}
              className="tap w-full h-11 px-3 rounded-[12px] flex items-center gap-2.5 text-[14px] font-semibold text-left"
            >
              <Play className="w-4 h-4" style={{ color: 'var(--ac2)' }} /> {L('Replay intro')}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
