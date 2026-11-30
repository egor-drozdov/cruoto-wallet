import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, ShieldCheck, AlertTriangle, ArrowLeftRight } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { detectCexDepositAddress, detectCrossChainMismatch } from '../../services/cryptoCore';
import { resolveWeb3Domain, scanAddressRiskGoPlus, type AddressRiskResult } from '../../services/blockchainRpc';

export const SendModal: React.FC = () => {
  const {
    closeModal,
    tokens,
    accounts,
    contacts,
    addContact,
    currency,
    rpcHealth,
    networkUnavailable,
    executeTransfer,
    showToast,
  } = useWallet();

  const [sendTokenId, setSendTokenId] = useState('ton-native');
  const [isSending, setIsSending] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [inputInFiat, setInputInFiat] = useState(false);
  const [memo, setMemo] = useState('');
  const [gaslessW5, setGaslessW5] = useState(true);
  const [riskResult, setRiskResult] = useState<AddressRiskResult | null>(null);
  const [resolvedDns, setResolvedDns] = useState<string | null>(null);
  const [showXray, setShowXray] = useState(false);

  const sendToken = tokens.find((t) => t.id === sendTokenId) ?? tokens[0];
  const cexDetected = detectCexDepositAddress(recipient);
  const crossChainError = detectCrossChainMismatch(recipient, sendToken.chain);
  const chainRpcDown =
    networkUnavailable || rpcHealth.some((r) => r.chain === sendToken.chain && !r.healthy);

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
      }
      const risk = await scanAddressRiskGoPlus(target, sendToken.chain);
      if (!cancelled) setRiskResult(risk);
    };
    const t = setTimeout(run, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [recipient, sendToken.chain]);

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">Send</h2>
        <button onClick={closeModal} aria-label="Close" className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-1.5">
        <label className="text-[12px] font-semibold px-0.5" style={{ color: 'var(--tx2)' }}>
          Token
        </label>
        <select
          value={sendTokenId}
          onChange={(e) => setSendTokenId(e.target.value)}
          className="w-full cru-input px-3.5 h-12 text-[14px] font-semibold"
        >
          {tokens.map((t) => (
            <option key={t.id} value={t.id}>
              {t.symbol} ({t.chain}) · {t.balance.toFixed(4)} available
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
            To address (.ton, .eth, or wallet)
          </label>
          <button
            type="button"
            onClick={() => {
              if (recipient.trim()) {
                addContact({
                  name: `Contact ${contacts.length + 1}`,
                  address: recipient.trim(),
                  chain: sendToken.chain === 'TON' ? 'TON' : 'EVM',
                  defaultMemo: memo || undefined,
                });
                showToast('Saved to Address Book.');
              }
            }}
            className="text-[12px] font-semibold"
            style={{ color: 'var(--ac2)' }}
          >
            + Save contact
          </button>
        </div>
        <input
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder={sendToken.chain === 'TON' ? 'UQ... or name.ton' : '0x... or name.eth'}
          className="w-full cru-input px-3.5 h-12 text-[13px] tabular-nums"
        />
        {resolvedDns && (
          <div className="text-[12px] font-semibold" style={{ color: 'var(--ok)' }}>
            ✓ Resolved: {resolvedDns.slice(0, 22)}...
          </div>
        )}

        {(accounts.length > 1 || contacts.length > 0) && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {accounts.length > 1 &&
              accounts.map((acc) => (
                <button
                  key={acc.index}
                  onClick={() => setRecipient(sendToken.chain === 'TON' ? acc.tonAddress : acc.evmAddress)}
                  className="tap px-3 h-8 rounded-[10px] text-[12px] font-semibold shrink-0"
                  style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
                >
                  {acc.name}
                </button>
              ))}
            {contacts.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setRecipient(c.address);
                  if (c.defaultMemo) setMemo(c.defaultMemo);
                }}
                className="tap px-3 h-8 rounded-[10px] text-[12px] font-semibold shrink-0"
                style={{ backgroundColor: 'var(--surf)', color: 'var(--tx)' }}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {crossChainError && (
        <div
          className="p-3.5 rounded-[16px] text-[12px] flex items-start gap-2.5"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bad) 13%, var(--surf))',
            color: 'var(--bad)',
          }}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Cross-Chain Mismatch</div>
            <div className="mt-0.5">{crossChainError}</div>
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
              ? {
                  backgroundColor: 'color-mix(in srgb, var(--bad) 14%, var(--surf))',
                  color: 'var(--bad)',
                  fontWeight: 700,
                }
              : {
                  backgroundColor: 'color-mix(in srgb, var(--warn) 14%, var(--surf))',
                  color: 'var(--warn)',
                }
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

      {cexDetected && (
        <div
          className="p-3.5 rounded-[16px] text-[12px] space-y-1"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--warn) 14%, var(--surf))',
            color: 'var(--warn)',
          }}
        >
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" /> CEX Memo Guard ({cexDetected})
          </div>
          <p>This looks like an exchange address. A Memo / Tag is required.</p>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-[12px] font-semibold px-0.5" style={{ color: 'var(--tx2)' }}>
          Amount
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder={inputInFiat ? `0.00 ${currency}` : `0.00 ${sendToken.symbol}`}
            className="flex-1 cru-input px-3.5 h-12 text-[18px] font-bold tabular-nums"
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
      </div>

      {Number(amountInput) > sendToken.balance && (
        <div
          className="px-3.5 py-2.5 rounded-[14px] text-[12px] font-medium"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))',
            color: 'var(--warn)',
          }}
        >
          Preview Mode: Local simulation only (0 on-chain balance)
        </div>
      )}

      <input
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        placeholder={cexDetected ? `REQUIRED Memo / Tag for ${cexDetected}` : 'Optional Memo / Comment'}
        className="w-full cru-input px-3.5 h-11 text-[13px]"
        style={cexDetected && !memo.trim() ? { borderColor: 'var(--warn)' } : undefined}
      />

      {sendToken.id === 'usdt-ton' && (
        <label className="cru-card p-3.5 flex items-center justify-between cursor-pointer">
          <div>
            <div className="text-[14px] font-semibold">Gasless USDT (TON W5)</div>
            <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
              Network fee paid in USDT (~0.04 USDT)
            </div>
          </div>
          <input
            type="checkbox"
            checked={gaslessW5}
            onChange={(e) => setGaslessW5(e.target.checked)}
            className="w-5 h-5 accent-[#6f9400]"
          />
        </label>
      )}

      {showXray && (
        <div className="cru-card p-4 text-[13px] space-y-1.5">
          <div className="font-bold">Transaction Pre-Sign Summary</div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>Network</span>
            <span className="font-semibold">{sendToken.chain}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>Recipient</span>
            <span className="tabular-nums text-[12px]">
              {recipient.slice(0, 12)}...{recipient.slice(-6)}
            </span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>Mode</span>
            <span className="font-semibold">
              {sendToken.balance >=
                (inputInFiat
                  ? (Number(amountInput) || 0) / Math.max(sendToken.priceUsd, 0.0001)
                  : Number(amountInput) || 0) &&
              (sendToken.id === 'ton-native' || sendToken.id === 'eth-base')
                ? 'Live Broadcast'
                : 'Local Simulation'}
            </span>
          </div>
        </div>
      )}

      <button
        disabled={
          isSending ||
          chainRpcDown ||
          Boolean(crossChainError) ||
          (riskResult && !riskResult.safe) ||
          !recipient.trim() ||
          !(Number(amountInput) > 0) ||
          (Boolean(cexDetected) && !memo.trim())
        }
        onClick={async () => {
          if (!showXray) {
            setShowXray(true);
            return;
          }
          const rawNum = Number(amountInput) || 0;
          const tokenAmt = inputInFiat ? rawNum / Math.max(sendToken.priceUsd, 0.0001) : rawNum;
          setIsSending(true);
          try {
            await executeTransfer({
              token: sendToken,
              to: resolvedDns ?? recipient.trim(),
              amountToken: tokenAmt,
              memo: memo || undefined,
            });
            setShowXray(false);
            closeModal();
          } catch (err) {
            showToast(`Broadcast failed: ${err instanceof Error ? err.message : 'RPC error'}`);
          } finally {
            setIsSending(false);
          }
        }}
        className="tap w-full h-[56px] cru-btn-primary text-[16px] disabled:opacity-40"
      >
        {chainRpcDown
          ? 'Network unavailable — cannot send'
          : isSending
          ? 'Signing & Broadcasting...'
          : showXray
          ? sendToken.balance >= (Number(amountInput) || 0) &&
            (sendToken.id === 'ton-native' || sendToken.id === 'eth-base')
            ? 'Sign & Broadcast'
            : 'Run Local Simulation'
          : 'Review'}
      </button>
    </>
  );
};
