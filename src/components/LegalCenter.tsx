import React, { useEffect, useState } from 'react';
import { X, FileText, ChevronRight, ArrowLeft, AlertTriangle, ExternalLink, Download } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BRAND_CONFIG } from '../config/brand';
import { t as tr } from '../i18n';
import {
  bundleFor,
  fillPlaceholders,
  hasUnfilledPlaceholders,
  summaryFor,
  LEGAL_VERSION,
  type LegalDoc,
} from '../legal';

export const OPEN_LEGAL_EVENT = 'cruoto-open-legal';

function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL ?? './'}${path}`;
}

/**
 * Legal Center: every policy in one place, readable in the app and also available as a web page,
 * a PDF and a Markdown file in the repository.
 */
export const LegalCenter: React.FC = () => {
  const { locale } = useWallet();
  const [open, setOpen] = useState(false);
  const [docId, setDocId] = useState<string | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id ?? null;
      setDocId(id);
      setOpen(true);
    };
    window.addEventListener(OPEN_LEGAL_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_LEGAL_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (docId) setDocId(null);
        else setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, docId]);

  if (!open) return null;

  const { bundle, full } = bundleFor(locale);
  const summary = full ? null : summaryFor(locale);
  const doc: LegalDoc | undefined = docId ? bundle.docs.find((d) => d.id === docId) : undefined;
  const pdfLang = locale === 'ru' ? 'ru' : 'en';
  const draft = !BRAND_CONFIG.LEGAL.reviewed || hasUnfilledPlaceholders();

  return (
    <div
      className="fixed inset-0 z-[97] flex items-end sm:items-center justify-center sm:p-4 anim-fade"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-[430px] cru-sheet sheetin flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3 shrink-0">
          {doc ? (
            <button onClick={() => setDocId(null)} className="tap cru-icon-btn" aria-label={tr('common.back')}>
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="text-[20px] font-bold">{tr('legal.title')}</div>
          )}
          {doc && <div className="flex-1 text-[16px] font-bold truncate">{doc.title}</div>}
          <button onClick={() => setOpen(false)} className="tap cru-icon-btn" aria-label={tr('common.close')}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 pb-6 space-y-3.5">
          {draft && (
            <div
              className="flex gap-2.5 p-3 rounded-[14px] text-[12px] leading-[17px]"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--warn) 14%, var(--surf))',
                color: 'var(--warn)',
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{tr('legal.draft')}</span>
            </div>
          )}

          {!doc && (
            <>
              <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
                {tr('legal.intro', { v: LEGAL_VERSION })}
              </p>

              {summary && (
                <div className="cru-card p-4 space-y-2.5">
                  <div className="text-[15px] font-bold">{summary.title}</div>
                  <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>{summary.note}</p>
                  <ul className="space-y-2">
                    {summary.items.map(([h, b]) => (
                      <li key={h} className="text-[12px] leading-[17px]">
                        <span className="font-semibold">{h}. </span>
                        <span style={{ color: 'var(--tx2)' }}>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2">
                {bundle.docs.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDocId(d.id)}
                    className="tap cru-card w-full p-3.5 flex items-center gap-3 text-left"
                  >
                    <div
                      className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
                    >
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] font-semibold">{d.title}</div>
                      <div className="text-[12px] truncate" style={{ color: 'var(--tx2)' }}>{d.intro}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--tx2)' }} />
                  </button>
                ))}
              </div>

              <div className="cru-card p-3.5 space-y-2">
                <div className="text-[13px] font-semibold">{tr('legal.otherFormats')}</div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={assetUrl(`legal/${pdfLang}/index.html`)}
                    target="_blank"
                    rel="noreferrer"
                    className="tap px-3 h-9 rounded-[10px] text-[12px] font-bold inline-flex items-center gap-1.5"
                    style={{ backgroundColor: 'var(--elev)' }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> {tr('legal.webPage')}
                  </a>
                  <a
                    href={assetUrl(`legal/pdf/cruoto-legal.${pdfLang}.pdf`)}
                    target="_blank"
                    rel="noreferrer"
                    className="tap px-3 h-9 rounded-[10px] text-[12px] font-bold inline-flex items-center gap-1.5"
                    style={{ backgroundColor: 'var(--elev)' }}
                  >
                    <Download className="w-3.5 h-3.5" /> PDF
                  </a>
                  <a
                    href={`${BRAND_CONFIG.GITHUB_REPO_URL}/tree/main/docs/legal/${pdfLang}`}
                    target="_blank"
                    rel="noreferrer"
                    className="tap px-3 h-9 rounded-[10px] text-[12px] font-bold inline-flex items-center gap-1.5"
                    style={{ backgroundColor: 'var(--elev)' }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> GitHub
                  </a>
                </div>
              </div>
            </>
          )}

          {doc && (
            <div className="space-y-4 anim-fade">
              {!full && (
                <div className="text-[12px] leading-[17px] p-3 rounded-[12px]" style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}>
                  {tr('legal.englishBinding')}
                </div>
              )}
              <p className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>{fillPlaceholders(doc.intro)}</p>
              <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                {tr('legal.version', { v: bundle.version })}
              </div>
              {doc.sections.map((s) => (
                <section key={s.h} className="space-y-1.5">
                  <h3 className="text-[14px] font-bold">{s.h}</h3>
                  {s.p.map((para, i) => (
                    <p key={i} className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
                      {fillPlaceholders(para)}
                    </p>
                  ))}
                  {s.list && (
                    <ul className="list-disc pl-5 space-y-1">
                      {s.list.map((li, i) => (
                        <li key={i} className="text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
                          {fillPlaceholders(li)}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
