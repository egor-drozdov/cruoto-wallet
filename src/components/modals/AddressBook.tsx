import React, { useMemo, useState } from 'react';
import { X, Plus, Search, Send, Copy, Pencil, Trash2, BookUser, Check } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L, t as tr } from '../../i18n';
import { Aura } from '../ui/Aura';
import { classifyAddress, addressChecksumOk, FAMILY_LABEL, type AddressFamily } from '../../services/addressing';
import { normalizeAddress } from '../../services/aura';
import { setSendDraft } from '../../services/sendDraft';
import { copyWithToast } from '../../utils/clipboard';
import type { AddressBookContact } from '../../types/wallet';

/** Coin the Send sheet opens with for each address family. */
const SEND_TOKEN: Record<AddressFamily, string> = {
  TON: 'ton-native',
  EVM: 'eth-eth',
  TRON: 'trx-tron',
  BITCOIN: 'btc-btc',
};

function short(s: string): string {
  return s.length > 18 ? `${s.slice(0, 8)}…${s.slice(-6)}` : s;
}

/**
 * Address book: saved recipients with their aura. Stored only on this device (cruoto_contacts_v1).
 * Each contact can be sent to, copied, renamed or deleted.
 */
export const AddressBook: React.FC = () => {
  const { contacts, addContact, updateContact, removeContact, closeModal, openModal, showToast } = useWallet();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(contacts.length === 0);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const trimmed = address.trim();
  const family = classifyAddress(trimmed);
  const valid = !!family && addressChecksumOk(trimmed);
  const duplicate = useMemo(() => {
    if (!valid) return null;
    const key = normalizeAddress(trimmed);
    return contacts.find((c) => normalizeAddress(c.address) === key) ?? null;
  }, [contacts, trimmed, valid]);

  const addError =
    trimmed.length > 3 && !valid
      ? family
        ? L('The address checksum does not match. Copy it again.')
        : L('This is not a valid address. Check it or paste it again.')
      : duplicate
      ? L('Already saved as {name}.', { name: duplicate.name })
      : null;
  const canSave = valid && !duplicate && name.trim().length > 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...contacts].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return list;
    return list.filter((c) => c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q));
  }, [contacts, query]);

  const save = () => {
    if (!canSave || !family) return;
    if (addContact({ name: name.trim(), address: trimmed, chain: family })) {
      showToast(L('Contact saved'));
      setName('');
      setAddress('');
      setAdding(false);
    }
  };

  const sendTo = (c: AddressBookContact) => {
    setSendDraft({ tokenId: SEND_TOKEN[c.chain], to: c.address, memo: c.defaultMemo });
    openModal('send', true);
  };

  const commitRename = (c: AddressBookContact) => {
    if (renameValue.trim()) updateContact(c.id, { name: renameValue });
    setRenameId(null);
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{L('Address book')}</h2>
        <button onClick={closeModal} aria-label={tr('common.close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <p className="text-[12px] leading-[17px] -mt-2" style={{ color: 'var(--tx2)' }}>
        {L('Saved only on this device. Each address has its own aura, so a look-alike address shows a different picture.')}
      </p>

      {/* Add a contact */}
      {adding ? (
        <div className="cru-card p-3.5 space-y-2.5 anim-fade">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder={L('Name')}
            aria-label={L('Name')}
            className="w-full cru-input px-3.5 h-11 text-[14px]"
          />
          <div className="flex items-center gap-2">
            {valid ? (
              <Aura key={trimmed} address={trimmed} size={34} className="aura-pop shrink-0" />
            ) : null}
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={L('Address (TON, 0x…, T…, bc1…)')}
              aria-label={L('Address')}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              className="flex-1 min-w-0 cru-input px-3.5 h-11 text-[13px] tabular-nums"
            />
          </div>
          {valid && !duplicate && family && (
            <div className="text-[12px] font-semibold" style={{ color: 'var(--ok)' }}>
              ✓ {tr('send.detected', { family: FAMILY_LABEL[family] })}
            </div>
          )}
          {addError && (
            <div className="text-[12px] font-medium" style={{ color: duplicate ? 'var(--warn)' : 'var(--bad)' }}>
              {addError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {contacts.length > 0 ? (
              <button
                onClick={() => {
                  setAdding(false);
                  setName('');
                  setAddress('');
                }}
                className="tap h-11 cru-btn-secondary text-[14px] font-semibold"
              >
                {L('Cancel')}
              </button>
            ) : (
              <span />
            )}
            <button
              onClick={save}
              disabled={!canSave}
              className="tap h-11 cru-btn-primary text-[14px] font-semibold disabled:opacity-40"
            >
              {L('Save')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          {contacts.length > 5 && (
            <div className="flex-1 min-w-0 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--tx2)' }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={L('Search')}
                aria-label={L('Search')}
                className="w-full cru-input pl-9 pr-3 h-11 text-[14px]"
              />
            </div>
          )}
          <button
            onClick={() => setAdding(true)}
            className={`tap h-11 px-4 rounded-[12px] text-[14px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 ${
              contacts.length > 5 ? '' : 'flex-1'
            }`}
            style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
          >
            <Plus className="w-4 h-4" /> {L('Add contact')}
          </button>
        </div>
      )}

      {/* List */}
      {contacts.length === 0 && !adding ? (
        <div className="cru-card p-5 flex items-center gap-3.5">
          <div
            className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
          >
            <BookUser className="w-5 h-5" />
          </div>
          <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
            {L('No contacts yet. Save an address here or from the Send screen.')}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => {
            const open = openId === c.id;
            const renaming = renameId === c.id;
            return (
              <div key={c.id} className="cru-card overflow-hidden">
                <button
                  onClick={() => {
                    setOpenId(open ? null : c.id);
                    setConfirmDelete(null);
                    setRenameId(null);
                  }}
                  aria-expanded={open}
                  className="tap w-full p-3 flex items-center gap-3 text-left"
                >
                  <Aura address={c.address} size={40} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-semibold truncate">{c.name}</div>
                    <div className="text-[12px] tabular-nums truncate" style={{ color: 'var(--tx2)' }}>
                      {FAMILY_LABEL[c.chain]} · {short(c.address)}
                    </div>
                  </div>
                </button>

                {open && (
                  <div className="px-3 pb-3 space-y-2.5 anim-fade">
                    <div
                      className="text-[11px] leading-[15px] break-all tabular-nums p-2.5 rounded-[10px]"
                      style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
                    >
                      {c.address}
                    </div>

                    {renaming ? (
                      <div className="flex gap-2">
                        <input
                          autoFocus
                          onFocus={(e) => e.target.select()}
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && commitRename(c)}
                          maxLength={40}
                          aria-label={L('Name')}
                          className="flex-1 min-w-0 cru-input px-3 h-10 text-[14px]"
                        />
                        <button
                          onClick={() => commitRename(c)}
                          aria-label={L('Save')}
                          className="tap w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0"
                          style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : confirmDelete === c.id ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setConfirmDelete(null)}
                          className="tap h-10 cru-btn-secondary text-[13px] font-semibold"
                        >
                          {L('Cancel')}
                        </button>
                        <button
                          onClick={() => {
                            removeContact(c.id);
                            setOpenId(null);
                            setConfirmDelete(null);
                            showToast(L('Contact deleted'));
                          }}
                          className="tap h-10 rounded-[12px] text-[13px] font-bold"
                          style={{ backgroundColor: 'var(--bad)', color: '#fff' }}
                        >
                          {L('Yes, delete')}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { label: L('Send'), icon: Send, action: () => sendTo(c), primary: true },
                          {
                            label: L('Copy'),
                            icon: Copy,
                            action: () => copyWithToast(c.address, L('Address copied'), L('Could not copy'), showToast),
                          },
                          {
                            label: L('Rename'),
                            icon: Pencil,
                            action: () => {
                              setRenameId(c.id);
                              setRenameValue(c.name);
                            },
                          },
                          { label: L('Delete'), icon: Trash2, action: () => setConfirmDelete(c.id), danger: true },
                        ].map((b) => (
                          <button
                            key={b.label}
                            onClick={b.action}
                            className="tap h-11 rounded-[12px] flex items-center justify-center gap-1.5 max-[359px]:gap-1 px-2 max-[359px]:px-1 text-[13px] max-[359px]:text-[12px] font-semibold min-w-0"
                            style={
                              b.primary
                                ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                                : { backgroundColor: 'var(--elev)', color: b.danger ? 'var(--bad)' : 'var(--tx)' }
                            }
                          >
                            <b.icon className="w-4 h-4 shrink-0 max-[359px]:hidden" />
                            <span className="truncate">{b.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && contacts.length > 0 && (
            <div className="text-[13px] text-center py-3" style={{ color: 'var(--tx2)' }}>
              {L('Nothing found')}
            </div>
          )}
        </div>
      )}
    </>
  );
};
