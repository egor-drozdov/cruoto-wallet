import type { TxRecord, TokenAsset } from '../types/wallet';

// --- Web Audio API VIP Gold Coin-Clink Sound Effect (Zero external audio files) ---

export function playVipCoinSound(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(1760, now);
    osc1.frequency.exponentialRampToValueAtTime(2637, now + 0.08);
    osc2.frequency.setValueAtTime(2637, now + 0.05);
    osc2.frequency.exponentialRampToValueAtTime(3520, now + 0.18);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now + 0.04);
    osc1.stop(now + 0.26);
    osc2.stop(now + 0.26);
  } catch {
    // Ignore autoplay restriction
  }
}

// --- 100% Local CSV Statement Export ---

export function exportPortfolioCsv(tokens: TokenAsset[], txs: TxRecord[]): void {
  const lines: string[] = [
    'SECTION,SYMBOL/TYPE,CHAIN,AMOUNT,USD_VALUE,STATUS/PRICE,HASH_OR_CONTRACT,TIMESTAMP',
  ];
  for (const t of tokens) {
    lines.push(
      `ASSET,${t.symbol},${t.chain},${t.balance},${(t.balance * t.priceUsd).toFixed(2)},$${t.priceUsd},${t.contractAddress},${new Date().toISOString()}`
    );
  }
  for (const tx of txs) {
    lines.push(
      `TX,${tx.type.toUpperCase()} ${tx.symbol},${tx.chain},${tx.amount},${tx.usdValue.toFixed(2)},${tx.status},${tx.hash},${new Date(tx.timestamp).toISOString()}`
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cruoto-wallet-statement-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// --- 100% Local Printable PDF Statement Export (Zero Backend) ---

export function exportPortfolioPdf(tokens: TokenAsset[], txs: TxRecord[], tonAddress: string, evmAddress: string): void {
  const totalUsd = tokens.reduce((acc, t) => acc + t.balance * t.priceUsd, 0);
  const html = `<!doctype html><html><head><title>Cruoto Wallet Statement</title>
  <style>body{font-family:system-ui,sans-serif;padding:32px;color:#0f172a}h1{margin:0 0 8px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:12px}th{background:#f1f5f9}.muted{color:#64748b;font-size:12px}</style>
  </head><body>
  <h1>Cruoto Wallet ($CRU) — Local Self-Custodial Statement</h1>
  <p class="muted">Generated 100% locally in browser on ${new Date().toLocaleString()} | Zero Server Logs</p>
  <p><strong>TON (W5):</strong> ${tonAddress || 'Explore Mode'}<br/><strong>EVM:</strong> ${evmAddress || 'Explore Mode'}</p>
  <h2>Portfolio Total: $${totalUsd.toFixed(2)}</h2>
  <table><thead><tr><th>Asset</th><th>Chain</th><th>Balance</th><th>Price (USD)</th><th>Value (USD)</th></tr></thead><tbody>
  ${tokens.map((t) => `<tr><td>${t.symbol} (${t.name})</td><td>${t.chain}</td><td>${t.balance}</td><td>$${t.priceUsd}</td><td>$${(t.balance * t.priceUsd).toFixed(2)}</td></tr>`).join('')}
  </tbody></table>
  <h2>Recent Transactions (${txs.length})</h2>
  <table><thead><tr><th>Date</th><th>Type</th><th>Chain</th><th>Amount</th><th>Hash</th></tr></thead><tbody>
  ${txs.length === 0 ? '<tr><td colspan="5">No on-chain transactions recorded yet.</td></tr>' : txs.map((tx) => `<tr><td>${new Date(tx.timestamp).toLocaleString()}</td><td>${tx.type.toUpperCase()}</td><td>${tx.chain}</td><td>${tx.amount} ${tx.symbol}</td><td>${tx.hash}</td></tr>`).join('')}
  </tbody></table>
  <script>window.onload=()=>window.print();</script>
  </body></html>`;
  const win = window.open('', '_blank', 'width=880,height=720');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

// --- Viral Shareable PnL & Receipt PNG Card Generator (100% Client-Side Canvas) ---

export function downloadPnlShareCard(params: {
  title: string;
  subtitle: string;
  pnlPct: string;
  valueText: string;
  referralUrl: string;
  isVipGold?: boolean;
}): void {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient (Reference Design: clean dark ink + lime accent or VIP Royal Gold)
  const grad = ctx.createLinearGradient(0, 0, 900, 500);
  if (params.isVipGold) {
    grad.addColorStop(0, '#141008');
    grad.addColorStop(1, '#261c0b');
  } else {
    grad.addColorStop(0, '#141416');
    grad.addColorStop(1, '#231d36');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 900, 500);

  // Accent border
  ctx.strokeStyle = params.isVipGold ? '#f5be42' : '#c8f03c';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 860, 460);

  // Brand Circle Logo "C"
  ctx.fillStyle = params.isVipGold ? '#f5be42' : '#c8f03c';
  ctx.beginPath();
  ctx.arc(76, 72, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#141600';
  ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('C', 67, 81);

  // Header
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Cruoto Wallet', 112, 80);

  ctx.fillStyle = '#989aa8';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.title, 54, 146);

  // Big PnL number
  ctx.fillStyle = params.pnlPct.startsWith('-')
    ? '#ff6b6b'
    : params.isVipGold
    ? '#f5be42'
    : '#c8f03c';
  ctx.font = 'bold 92px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.pnlPct, 54, 250);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.valueText, 54, 306);

  ctx.fillStyle = '#989aa8';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.subtitle, 54, 348);

  // Compliance footer & invite link
  ctx.fillStyle = '#71717d';
  ctx.font = '15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Past performance is not a guarantee of future results. Not financial advice.', 54, 412);

  ctx.fillStyle = params.isVipGold ? '#f5be42' : '#c8f03c';
  ctx.font = '600 16px monospace';
  ctx.fillText(`${params.referralUrl.slice(0, 62)}`, 54, 446);

  const link = document.createElement('a');
  link.download = `cruoto-pnl-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
