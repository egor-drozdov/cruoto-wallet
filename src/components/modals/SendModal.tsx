import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, ShieldAlert, ShieldCheck, AlertTriangle, ArrowLeftRight, ChevronDown, Info, FlaskConical } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { detectCexDepositAddress } from '../../services/cryptoCore';
import { resolveWeb3Domain, scanAddressRiskGoPlus, formatCurrency, type AddressRiskResult } from '../../services/blockchainRpc';
import { classifyAddress, addressChecksumOk, addressMismatch, chainFamily, FAMILY_LABEL } from '../../services/addressing';
import { NETWORKS, networkLabel } from '../../services/chains/networks';
import { planSend } from '../../services/txEngine';
import { estimateTransferFee, type FeeEstimate } from '../../services/chains/fees';
import { TokenPicker } from '../TokenPicker';
import { CoinIcon } from '../CoinIcon';
import { t as tr, L } from '../../i18n';
import { accountLabel } from '../../utils/labels';
import { findLookalike } from '../../services/addressPoisoning';
import { pastRecipients } from '../../services/chains/history';
import type { TokenAsset } from '../../types/wallet';
import { normalizeAddress } from '../../services/aura';
import { Aura } from '../ui/Aura';
import { takeSendDraft } from '../../services/sendDraft';

export const SendModal: React.FC = () => {
  const {
    closeModal,
    openModal,
    tokens,
    accounts,
    contacts,
    addContact,
    currency,
    rpcHealth,
    networkUnavailable,
    executeTransfer,
    showToast,
    beta,
    claimQuest,
    setSelectedTx,
    activeAccount,
    txs,
  } = useWallet();

  const sendable = useMemo(() => tokens.filter((t) => t.chain !== 'OTHER'), [tokens]);
  const [sendTokenId, setSendTokenId] = useState('ton-native');
  const [isSending, setIsSending] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [inputInFiat, setInputInFiat] = useState(false);
  const [memo, setMemo] = useState('');
  // Name being typed for "Save contact" (null: the field is hidden).
  const [contactName, setContactName] = useState<string | null>(null);
  const [riskResult, setRiskResult] = useState<AddressRiskResult | null>(null);
  const [resolvedDns, setResolvedDns] = useState<string | null>(null);
  const [showXray, setShowXray] = useState(false);
  const [showHow, setShowHow] = useState(false);

  // Opened from a "Pay me" link: fill in the address, amount and comment once.
  useEffect(() => {
    const d = takeSendDraft();
    if (!d) return;
    setSendTokenId(d.tokenId && sendable.some((t) => t.id === d.tokenId) ? d.tokenId : 'ton-native');
    setInputInFiat(false);
    if (d.to) setRecipient(d.to);
    if (d.amount) setAmountInput(d.amount);
    if (d.memo) setMemo(d.memo);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read the one-shot draft only when the sheet opens
  }, []);

  const sendToken: TokenAsset = sendable.find((t) => t.id === sendTokenId) ?? sendable[0];
  const variants = sendable.filter((t) => t.symbol === sendToken.symbol);
  const cexDetected = detectCexDepositAddress(recipient);
  // Address poisoning: the pasted address imitates one the user already knows.
  const lookalike = useMemo(() => {
    const known = new Set<string>();
    for (const a of accounts) [a.tonAddress, a.evmAddress, a.tronAddress, a.btcAddress].forEach((x) => x && known.add(x));
    for (const c of contacts) known.add(c.address);
    for (const t of txs) if (t.type === 'send' && t.to) known.add(t.to);
    for (const r of pastRecipients()) known.add(r);
    return findLookalike(recipient, known);
  }, [recipient, accounts, contacts, txs]);
  const [poisonAck, setPoisonAck] = useState(false);
  useEffect(() => setPoisonAck(false), [recipient]);
  // The pre-sign summary opens below the fold on phones: bring it and the sign button into view.
  const xrayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (showXray) xrayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [showXray]);
  const shapeFamily = classifyAddress(recipient);
  // A known shape with a broken checksum (one character mistyped) is treated as invalid, never "detected".
  const family = shapeFamily && addressChecksumOk(recipient) ? shapeFamily : null;
  const isDomain = /\.(ton|eth)$/i.test(recipient.trim());
  // Neither a known address format nor a resolved .ton / .eth name: nothing can be sent there.
  const invalidAddress = Boolean(recipient.trim()) && !family && !(isDomain && resolvedDns);
  const mismatch = addressMismatch(recipient, sendToken.chain);
  const expectedFamily = chainFamily(sendToken.chain);
  const savedContact = useMemo(() => {
    if (!family) return null;
    const key = normalizeAddress(recipient);
    return contacts.find((c) => normalizeAddress(c.address) === key) ?? null;
  }, [contacts, recipient, family]);
  const saveContact = () => {
    const nm = (contactName ?? '').trim();
    if (!nm || !family) return;
    if (addContact({ name: nm, address: recipient.trim(), chain: family, defaultMemo: memo || undefined })) {
      showToast(tr('send.saved'));
    }
    setContactName(null);
  };
  const chainRpcDown =
    networkUnavailable || rpcHealth.some((r) => r.chain === sendToken.chain && !r.healthy);

  // If the pasted address belongs to a different network where the same coin exists, offer a one-tap switch.
  const suggestion = mismatch
    ? variants.find((v) => chainFamily(v.chain) === mismatch.detected && v.id !== sendToken.id)
    : undefined;

  const rawNum = Number(amountInput) || 0;
  const tokenAmt = inputInFiat ? rawNum / Math.max(sendToken.priceUsd, 0.0001) : rawNum;
  const hasFunds = sendToken.balance >= tokenAmt && tokenAmt > 0;
  const plan = planSend(sendToken, beta);

  // Live network fee for this exact transfer (EVM: gas estimate x gas price, like MetaMask).
  const [fee, setFee] = useState<FeeEstimate | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const ownAddress =
    activeAccount && sendToken.chain !== 'OTHER' ? NETWORKS[sendToken.chain as keyof typeof NETWORKS].addressOf(activeAccount) : null;
  useEffect(() => {
    let cancelled = false;
    setFeeLoading(true);
    const timer = setTimeout(async () => {
      const est = await estimateTransferFee({ token: sendToken, from: ownAddress, to: resolvedDns ?? recipient.trim(), amount: tokenAmt });
      if (!cancelled) {
        setFee(est);
        setFeeLoading(false);
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- balance/price updates of the same token must not re-estimate the fee
  }, [sendToken.id, recipient, resolvedDns, tokenAmt, ownAddress]);

  // The network coin pays the fee: check there is enough of it (plus the amount when sending that coin).
  const feeCoin = sendable.find(
    (t) => t.chain === sendToken.chain && (t.contractAddress === 'native' || t.id === 'ton-native')
  );
  const sendingFeeCoin = feeCoin?.id === sendToken.id;
  const feeShortfall =
    fee && feeCoin ? fee.native + (sendingFeeCoin ? tokenAmt : 0) - feeCoin.balance : 0;
  const notEnoughForFee = plan.mode === 'live' && hasFunds && Boolean(fee) && feeShortfall > 0;
  const isLive = plan.mode === 'live' && hasFunds && !notEnoughForFee;

  useEffect(() => {
    if (!recipient.trim()) {
      setRiskResult(null);
      setResolvedDns(null);
      return;
    }
    let cancelled = false;
    const run = async () => {
      let target = recipient.trim();
      if (target.endsWith('.ton') || target.endsWith('.eth')) {
        const res = await resolveWeb3Domain(target);
        if (!cancelled) setResolvedDns(res);
        if (res) target = res;
      } else {
        setResolvedDns(null);
        if (!classifyAddress(target)) {
          if (!cancelled) setRiskResult(null);
          return;
        }
      }
      const risk = await scanAddressRiskGoPlus(target, sendToken.chain);
      if (!cancelled) setRiskResult(risk);
    };
    const timer = setTimeout(run, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [recipient, sendToken.chain]);

  const simReason =
    plan.mode === 'live' && !hasFunds
      ? tr('send.simNoFunds')
      : notEnoughForFee
      ? tr('send.notEnoughFee', { symbol: feeCoin?.symbol ?? '' })
      : plan.reason === 'token-beta'
      ? tr('send.simTokenBeta')
      : plan.reason === 'chain-beta'
      ? tr('send.simChainBeta')
      : plan.reason === 'unsupported'
      ? tr('send.simUnsupported')
      : null;

  const placeholder = expectedFamily === 'TON'
    ? 'UQ… / name.ton'
    : expectedFamily === 'EVM'
    ? '0x… / name.eth'
    : expectedFamily === 'TRON'
    ? 'T…'
    : 'bc1…';

  const fiatOf = (usd: number) => formatCurrency(usd, currency);
  const net = NETWORKS[sendToken.chain as keyof typeof NETWORKS];

  const submit = async () => {
    if (!showXray) {
      setShowXray(true);
      return;
    }
    setIsSending(true);
    try {
      const res = await executeTransfer({
        token: sendToken,
        to: resolvedDns ?? recipient.trim(),
        amountToken: tokenAmt,
        memo: memo || undefined,
      });
      claimQuest('first-send');
      setShowXray(false);
      // Show the live transfer status window instead of just closing.
      setSelectedTx(res.tx);
      openModal('explorer');
    } catch (err) {
      showToast(`${tr('send.failed')}: ${err instanceof Error ? err.message : 'RPC error'}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{tr('send.title')}</h2>
        <button onClick={closeModal} aria-label={tr('common.close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* How sending works */}
      <div className="rounded-[16px]" style={{ backgroundColor: 'var(--t1)' }}>
        <button
          onClick={() => setShowHow((v) => !v)}
          className="tap w-full flex items-center justify-between px-3.5 py-3 text-[13px] font-semibold"
          style={{ color: 'var(--ok)' }}
        >
          <span className="inline-flex items-center gap-2">
            <Info className="w-4 h-4" /> {tr('send.howTitle')}
          </span>
          <ChevronDown className={`w-4 h-4 transition-transform ${showHow ? 'rotate-180' : ''}`} />
        </button>
        {showHow && (
          <ul className="px-4 pb-3.5 space-y-2 text-[12px] leading-[17px] list-disc pl-8 anim-fade" style={{ color: 'var(--tx2)' }}>
            <li>{tr('send.how1')}</li>
            <li>{tr('send.how2')}</li>
            <li>{tr('send.how3')}</li>
          </ul>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-[12px] font-semibold px-0.5" style={{ color: 'var(--tx2)' }}>
          {tr('send.asset')}
        </label>
        <TokenPicker tokens={sendable} value={sendToken.id} onChange={setSendTokenId} currency={currency} />
      </div>

      {variants.length > 1 && (
        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold px-0.5" style={{ color: 'var(--tx2)' }}>
            {tr('send.network')}
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {variants.map((v) => {
              const active = v.id === sendToken.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setSendTokenId(v.id)}
                  className="tap shrink-0 inline-flex items-center gap-2 pl-2 pr-3 h-10 rounded-full text-[13px] font-semibold"
                  style={
                    active
                      ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                      : { backgroundColor: 'var(--surf)', color: 'var(--tx)' }
                  }
                >
                  <CoinIcon symbol={NETWORKS[v.chain as keyof typeof NETWORKS].iconSymbol} size={22} />
                  {networkLabel(v.chain)}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] px-0.5" style={{ color: 'var(--tx2)' }}>
            {tr('send.sameCoinHint', { coin: sendToken.symbol })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
            {tr('send.to')}
          </label>
          {savedContact ? (
            <span className="text-[12px] font-semibold truncate max-w-[55%]" style={{ color: 'var(--ok)' }}>
              ✓ {savedContact.name}
            </span>
          ) : (
            <button
              type="button"
              disabled={!family || !!mismatch}
              onClick={() => setContactName('')}
              className="text-[12px] font-semibold disabled:opacity-40"
              style={{ color: 'var(--ac2)' }}
            >
              + {tr('send.saveContact')}
            </button>
          )}
        </div>
        <input
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder={placeholder}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
          className="w-full cru-input px-3.5 h-12 text-[13px] tabular-nums"
        />
        {contactName !== null && family && !savedContact && (
          <div className="flex gap-2 anim-fade">
            <input
              autoFocus
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveContact()}
              maxLength={40}
              placeholder={L('Contact name')}
              aria-label={L('Contact name')}
              className="flex-1 min-w-0 cru-input px-3 h-10 text-[14px]"
            />
            <button
              type="button"
              onClick={saveContact}
              disabled={!contactName.trim()}
              className="tap px-3.5 h-10 rounded-[10px] text-[13px] font-bold shrink-0 disabled:opacity-40"
              style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
            >
              {L('Save')}
            </button>
            <button
              type="button"
              onClick={() => setContactName(null)}
              aria-label={L('Cancel')}
              className="tap w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {family && !mismatch && (
          <div className="flex items-center gap-2.5">
            <Aura key={recipient.trim()} address={recipient.trim()} size={34} className="aura-pop" />
            <div className="min-w-0">
              <div className="text-[12px] font-semibold" style={{ color: 'var(--ok)' }}>
                ✓ {tr('send.detected', { family: FAMILY_LABEL[family] })}
              </div>
              <div className="text-[11px] leading-[15px]" style={{ color: 'var(--tx2)' }}>
                {L('Recipient aura. A look-alike address gets a different picture.')}
              </div>
            </div>
          </div>
        )}
        {resolvedDns && (
          <div className="text-[12px] font-semibold" style={{ color: 'var(--ok)' }}>
            ✓ Resolved: {resolvedDns.slice(0, 22)}...
          </div>
        )}

        {(accounts.length > 1 || contacts.length > 0) && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {accounts.length > 1 &&
              accounts.map((acc) => {
                const own = net?.addressOf(acc);
                if (!own) return null;
                return (
                  <button
                    key={acc.index}
                    onClick={() => setRecipient(own)}
                    className="tap px-3 h-8 rounded-[10px] text-[12px] font-semibold shrink-0"
                    style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
                  >
                    {accountLabel(acc.name)}
                  </button>
                );
              })}
            {contacts
              .filter((c) => !expectedFamily || c.chain === expectedFamily)
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setRecipient(c.address);
                    if (c.defaultMemo) setMemo(c.defaultMemo);
                  }}
                  className="tap pl-1 pr-3 h-8 rounded-[10px] text-[12px] font-semibold shrink-0 inline-flex items-center gap-1.5"
                  style={{ backgroundColor: 'var(--surf)', color: 'var(--tx)' }}
                >
                  <Aura address={c.address} size={22} />
                  {c.name}
                </button>
              ))}
          </div>
        )}
      </div>

      {invalidAddress && recipient.trim().length > 3 && (
        <div
          className="p-3 rounded-[14px] text-[12px] font-medium flex items-center gap-2"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bad) 12%, var(--surf))', color: 'var(--bad)' }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {isDomain ? L('This name was not found.') : L('This is not a valid address. Check it or paste it again.')}
        </div>
      )}

      {mismatch && (
        <div
          role="alert"
          className="p-3.5 rounded-[16px] text-[12px] flex items-start gap-2.5"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bad) 13%, var(--surf))', color: 'var(--bad)' }}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <div className="font-bold">{tr('send.mismatchTitle')}</div>
            <div>
              {tr('send.mismatchBody', {
                detected: FAMILY_LABEL[mismatch.detected],
                asset: sendToken.symbol,
                net: networkLabel(sendToken.chain),
                expected: FAMILY_LABEL[mismatch.expected],
              })}
            </div>
            {suggestion && (
              <button
                onClick={() => setSendTokenId(suggestion.id)}
                className="tap px-3 h-8 rounded-[10px] text-[12px] font-bold"
                style={{ backgroundColor: 'var(--bad)', color: '#fff' }}
              >
                {tr('send.switchTo', { asset: suggestion.symbol, net: networkLabel(suggestion.chain) })}
              </button>
            )}
          </div>
        </div>
      )}

      {riskResult && (
        <div
          className="p-3 rounded-[14px] text-[12px] flex items-center gap-2.5 font-medium"
          style={
            riskResult.status === 'verified_clean'
              ? { backgroundColor: 'var(--t1)', color: 'var(--ok)' }
              : riskResult.status === 'critical_risk'
              ? { backgroundColor: 'color-mix(in srgb, var(--bad) 14%, var(--surf))', color: 'var(--bad)', fontWeight: 700 }
              : { backgroundColor: 'color-mix(in srgb, var(--warn) 14%, var(--surf))', color: 'var(--warn)' }
          }
        >
          {riskResult.status === 'verified_clean' ? (
            <ShieldCheck className="w-4 h-4 shrink-0" />
          ) : riskResult.status === 'critical_risk' ? (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>
            {riskResult.source}: {riskResult.flags.join(' · ')}
          </span>
        </div>
      )}

      {lookalike && (
        <div
          role="alert"
          className="p-3.5 rounded-[16px] text-[12px] space-y-2"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bad) 14%, var(--surf))', color: 'var(--bad)' }}
        >
          <div className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" /> {L('Possible address poisoning')}
          </div>
          <p>{L('This address starts and ends like one you know, but the middle is different. Scammers create such addresses and send small transfers so they appear in your history.')}</p>
          <div className="font-mono break-all text-[11px] leading-[15px]" style={{ color: 'var(--tx)' }}>
            <div>{L('You entered:')} {recipient.trim()}</div>
            <div>{L('Known address:')} {lookalike}</div>
          </div>
          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={poisonAck} onChange={(e) => setPoisonAck(e.target.checked)} />
            {L('I checked every character of the address')}
          </label>
        </div>
      )}

      {cexDetected && (
        <div
          className="p-3.5 rounded-[16px] text-[12px] space-y-1"
          style={{ backgroundColor: 'color-mix(in srgb, var(--warn) 14%, var(--surf))', color: 'var(--warn)' }}
        >
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" /> {L('CEX Memo Guard')} ({cexDetected})
          </div>
          <p>{L('This looks like an exchange address. A Memo / Tag is required.')}</p>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5">
          <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
            {tr('send.amount')}
          </label>
          <button
            type="button"
            onClick={() => {
              setInputInFiat(false);
              // For the network coin keep enough for the fee, like MetaMask's Max.
              const isFeeCoin = sendToken.contractAddress === 'native' || sendToken.id === 'ton-native';
              const reserve = isFeeCoin && fee ? fee.native : 0;
              const max = Math.max(0, sendToken.balance - reserve);
              setAmountInput(String(Number(max.toFixed(Math.min(sendToken.decimals, 8)))));
            }}
            className="text-[12px] font-bold"
            style={{ color: 'var(--ac2)' }}
          >
            {tr('send.max')}
          </button>
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder={inputInFiat ? `0.00 ${currency}` : `0.00 ${sendToken.symbol}`}
            className="flex-1 min-w-0 cru-input px-3.5 h-12 text-[18px] font-bold tabular-nums"
          />
          <button
            type="button"
            onClick={() => setInputInFiat((v) => !v)}
            className="tap px-3.5 h-12 rounded-[14px] text-[13px] font-semibold inline-flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--surf)', color: 'var(--tx)' }}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" style={{ color: 'var(--ac2)' }} />
            {inputInFiat ? currency : sendToken.symbol}
          </button>
        </div>
        {tokenAmt > 0 && sendToken.priceUsd > 0 && (
          <div className="text-[12px] px-0.5 tabular-nums" style={{ color: 'var(--tx2)' }}>
            ≈ {fiatOf(tokenAmt * sendToken.priceUsd)}
          </div>
        )}
      </div>

      <input
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        placeholder={cexDetected ? `REQUIRED Memo / Tag for ${cexDetected}` : tr('send.memo')}
        className="w-full cru-input px-3.5 h-11 text-[13px]"
        style={cexDetected && !memo.trim() ? { borderColor: 'var(--warn)' } : undefined}
      />

      {/* Fee and honest mode */}
      <div className="cru-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-[13px]">
          <span style={{ color: 'var(--tx2)' }}>{tr('send.fee')}</span>
          <span className="font-semibold">
            {feeLoading && !fee
              ? '…'
              : fee
              ? `≈ ${fee.native.toFixed(fee.native < 0.0001 ? 8 : 6).replace(/0+$/, '').replace(/\.$/, '')} ${fee.symbol}${
                  feeCoin && feeCoin.priceUsd > 0 ? ` (${fiatOf(fee.native * feeCoin.priceUsd)})` : ''
                }`
              : net
              ? `${net.typicalFeeUsd} USD · ${net.nativeSymbol}`
              : '—'}
          </span>
        </div>
        {fee && (
          <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
            {fee.live ? tr('send.feeLive') : tr('send.feeTypical')}
          </div>
        )}
        {notEnoughForFee && feeCoin && (
          <div className="text-[12px] font-semibold" style={{ color: 'var(--bad)' }}>
            {tr('send.notEnoughFee', { symbol: feeCoin.symbol })}
          </div>
        )}
        {sendToken.id === 'usdt-ton' && (
          <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
            {tr('send.tonFeeNote')}
          </div>
        )}
        <div
          className="flex gap-2.5 p-3 rounded-[12px] text-[12px] leading-[17px]"
          style={
            isLive
              ? { backgroundColor: 'var(--t1)', color: 'var(--ok)' }
              : { backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))', color: 'var(--warn)' }
          }
        >
          {isLive ? <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" /> : <FlaskConical className="w-4 h-4 shrink-0 mt-0.5" />}
          <div className="space-y-1">
            <div className="font-bold">{isLive ? tr('send.modeLive') : tr('send.modeSim')}</div>
            {simReason && <div>{simReason}</div>}
            {(plan.reason === 'token-beta' || plan.reason === 'chain-beta') && plan.mode === 'simulated' && (
              <button
                onClick={() => {
                  closeModal();
                  openModal('settings');
                }}
                className="tap font-bold underline"
              >
                {tr('send.openSettings')}
              </button>
            )}
          </div>
        </div>
      </div>

      {showXray && (
        <div ref={xrayRef} className="cru-card p-4 text-[13px] space-y-1.5 anim-pop">
          <div className="font-bold">{tr('send.preSign')}</div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>{tr('send.network')}</span>
            <span className="font-semibold">{networkLabel(sendToken.chain)}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>{tr('send.asset')}</span>
            <span className="font-semibold">
              {tokenAmt.toFixed(6)} {sendToken.symbol}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span style={{ color: 'var(--tx2)' }}>{tr('send.recipient')}</span>
            <span className="tabular-nums text-[12px] inline-flex items-center gap-1.5">
              <Aura address={(resolvedDns ?? recipient).trim()} size={20} />
              {(resolvedDns ?? recipient).slice(0, 12)}…{(resolvedDns ?? recipient).slice(-6)}
            </span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>{tr('send.mode')}</span>
            <span className="font-semibold">{isLive ? tr('send.modeLiveShort') : tr('send.modeSimShort')}</span>
          </div>
        </div>
      )}

      <button
        disabled={
          isSending ||
          chainRpcDown ||
          Boolean(mismatch) ||
          (riskResult && !riskResult.safe) ||
          (Boolean(lookalike) && !poisonAck) ||
          invalidAddress ||
          !recipient.trim() ||
          !(tokenAmt > 0) ||
          (Boolean(cexDetected) && !memo.trim())
        }
        onClick={submit}
        className="tap w-full h-[56px] cru-btn-primary text-[16px] disabled:opacity-40"
      >
        {chainRpcDown
          ? tr('send.netDown')
          : isSending
          ? tr('send.sending')
          : showXray
          ? isLive
            ? tr('send.sign')
            : tr('send.runSim')
          : tr('send.review')}
      </button>
    </>
  );
};
