import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  KeyRound,
  PenLine,
  ShieldAlert,
  Lock,
  Smartphone,
  Coins,
  Sparkles,
  FileText,
  type LucideIcon,
} from 'lucide-react';
import { L } from '../i18n';
import { OPEN_LEGAL_EVENT } from './LegalCenter';

interface Section {
  id: string;
  icon: LucideIcon;
  title: string;
  points: string[];
}

function sections(): Section[] {
  return [
    {
      id: 'phrase',
      icon: KeyRound,
      title: L('What the secret phrase is'),
      points: [
        L('12 or 24 words that ARE your wallet. Whoever has them controls all your coins on every network.'),
        L('The wallet app is only a window. With the phrase you can restore everything on any compatible wallet.'),
        L('Nobody can restore it for you, including us. We never see it and it never leaves this device.'),
      ],
    },
    {
      id: 'store',
      icon: PenLine,
      title: L('How to store it'),
      points: [
        L('Write it on paper, in order, with a pen. Keep two copies in two safe places.'),
        L('Never take a screenshot, never save it in notes, cloud, email or a chat.'),
        L('Never type it into a website, and never tell it to anyone, even if they say they are support.'),
      ],
    },
    {
      id: 'scams',
      icon: ShieldAlert,
      title: L('Scams to watch for'),
      points: [
        L('Fake support: real support never asks for your phrase, PIN or password.'),
        L('"Validate your wallet" or "claim your airdrop" sites that ask for the phrase are theft.'),
        L('Address poisoning: scammers send tiny transfers from an address that looks like yours or a contact. Never copy an address from history; check the full address.'),
        L('Urgency, prizes and "double your coins" offers are red flags.'),
      ],
    },
    {
      id: 'pin',
      icon: Lock,
      title: L('What the PIN or password protects'),
      points: [
        L('It locks the encrypted copy of your phrase on this device and opens the app.'),
        L('It does not replace the phrase: it cannot restore your wallet on another phone.'),
        L('If you forget it, you can restore with the phrase. If you lose both, the funds are gone.'),
        L('A long password is much stronger than a short PIN.'),
      ],
    },
    {
      id: 'lost',
      icon: Smartphone,
      title: L('If your phone is lost'),
      points: [
        L('Install the app on a new phone, choose import, enter your phrase, and everything returns.'),
        L('If someone else has your phrase, move your funds to a new wallet at once.'),
      ],
    },
    {
      id: 'fees',
      icon: Coins,
      title: L('Fees'),
      points: [
        L('Network fees go to the blockchain validators, not to us, and cannot be refunded.'),
        L('Transactions are final. A wrong address or network cannot be reversed.'),
      ],
    },
    {
      id: 'cru',
      icon: Sparkles,
      title: L('About $CRU'),
      points: [
        L('$CRU is a utility token for interface fee discounts and themes.'),
        L('It is not an investment and nothing here promises profit or price growth.'),
      ],
    },
  ];
}

function docs(): { id: string; label: string }[] {
  return [
    { id: 'risks', label: L('Risks') },
    { id: 'security', label: L('Security') },
    { id: 'responsibility', label: L('Your responsibility') },
    { id: 'token', label: L('$CRU token') },
  ];
}

/** Plain-language self-custody guide shown under the four mandatory checkboxes. */
export const ShieldGuide: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const list = sections();

  return (
    <div className="cru-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="tap w-full p-4 flex items-center gap-3 text-left"
      >
        <div
          className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
          style={{ backgroundColor: 'var(--surf)', color: 'var(--ac2)' }}
        >
          <BookOpen className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[15px] font-semibold">{L('Full guide')}</div>
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('Self-custody in plain words · 2 min')}
          </div>
        </div>
        <ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} style={{ color: 'var(--tx2)' }} />
      </button>

      {open && (
        <div className="px-3 pb-3 space-y-1.5">
          {list.map((s, i) => {
            const isOpen = openId === s.id;
            return (
              <div key={s.id} className="chip-in rounded-[14px]" style={{ backgroundColor: 'var(--surf)', animationDelay: `${i * 35}ms` }}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : s.id)}
                  aria-expanded={isOpen}
                  className="tap w-full px-3 py-2.5 flex items-center gap-2.5 text-left"
                >
                  <s.icon className="w-[18px] h-[18px] shrink-0" style={{ color: s.id === 'scams' ? 'var(--bad)' : 'var(--ac2)' }} />
                  <span className="flex-1 text-[14px] font-semibold">{s.title}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} style={{ color: 'var(--tx2)' }} />
                </button>
                {isOpen && (
                  <ul className="anim-fade px-3 pb-3 space-y-1.5 text-[13px] leading-[19px] list-disc pl-8" style={{ color: 'var(--tx2)' }}>
                    {s.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap gap-1.5 pt-1.5">
            {docs().map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent(OPEN_LEGAL_EVENT, { detail: { id: d.id } }))}
                className="tap inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] text-[12px] font-semibold"
                style={{ backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
              >
                <FileText className="w-3.5 h-3.5" /> {d.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
