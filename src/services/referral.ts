import { BRAND_CONFIG } from '../config/brand';

const NAME_KEY = 'cruoto_ref_name_v1';
const CODE_KEY = 'cruoto_ref_code_v1';

export function loadRefName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveRefName(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, name.slice(0, 32));
  } catch {
    /* ignore */
  }
}

/** Random local invite code (no wallet address is put into links). */
export function loadRefCode(): string {
  try {
    const existing = localStorage.getItem(CODE_KEY);
    if (existing && /^[a-z0-9]{8}$/.test(existing)) return existing;
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const code = Array.from(bytes, (b) => (b % 36).toString(36)).join('');
    localStorage.setItem(CODE_KEY, code);
    return code;
  } catch {
    return 'cruoto00';
  }
}

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(s: string): string {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** start parameter: ref_<code> or ref_<code>_<base64url name>. Telegram allows A-Z a-z 0-9 _ - up to 512 chars. */
export function buildStartParam(code: string, name: string): string {
  const clean = name.trim().slice(0, 32);
  return clean ? `ref_${code}_${toB64Url(clean)}` : `ref_${code}`;
}

/** Reads the start parameter on the receiving side (the app can show "{name} invites you"). */
export function parseStartParam(param: string | null | undefined): { code: string; name: string } | null {
  if (!param) return null;
  const m = /^ref_([a-z0-9]{1,16})(?:_([A-Za-z0-9_-]{1,200}))?$/.exec(param);
  if (!m) return null;
  let name = '';
  if (m[2]) {
    try {
      name = fromB64Url(m[2]).slice(0, 32);
    } catch {
      name = '';
    }
  }
  return { code: m[1], name };
}

export function buildInviteLink(code: string, name: string): string {
  return `https://t.me/${BRAND_CONFIG.TELEGRAM_BOT_USERNAME}?startapp=${buildStartParam(code, name)}`;
}

export function buildShareUrl(link: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
}

/** Draws the invitation card as a PNG (1080x1350) without any external assets. */
export async function renderInviteCard(opts: { title: string; sub: string; foot: string; brand: string }): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return null;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#5b3f95');
  bg.addColorStop(1, '#2a1b52');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(200,240,60,0.18)';
  g.beginPath();
  g.arc(W - 120, 180, 280, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.07)';
  g.beginPath();
  g.arc(120, H - 220, 340, 0, Math.PI * 2);
  g.fill();
  // brand logo (shield with C, same artwork as src/components/BrandLogo.tsx)
  g.save();
  g.translate(W / 2 - 190, 240);
  g.scale(380 / 512, 380 / 512);
  g.fillStyle = '#c8f03c';
  g.beginPath();
  g.roundRect(0, 0, 512, 512, 116);
  g.fill();
  g.fillStyle = '#5b3f95';
  g.fill(new Path2D('M256 92 L384 140 V252 C384 336 330 392 256 424 C182 392 128 336 128 252 V140 Z'));
  g.strokeStyle = '#c8f03c';
  g.lineWidth = 40;
  g.lineCap = 'round';
  g.stroke(new Path2D('M318 206 A72 72 0 1 0 318 306'));
  g.fillStyle = '#c8f03c';
  g.beginPath();
  g.arc(256, 256, 20, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const wrap = (text: string, y: number, size: number, weight: number, color: string, maxW: number, lh: number) => {
    g.font = `${weight} ${size}px system-ui, sans-serif`;
    g.fillStyle = color;
    const words = text.split(' ');
    let line = '';
    let yy = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > maxW && line) {
        g.fillText(line, W / 2, yy);
        line = w;
        yy += lh;
      } else line = test;
    }
    g.fillText(line, W / 2, yy);
    return yy;
  };
  g.textBaseline = 'alphabetic';
  const end = wrap(opts.title, 760, 70, 800, '#ffffff', 900, 84);
  wrap(opts.sub, end + 90, 40, 500, 'rgba(255,255,255,0.82)', 860, 54);
  g.fillStyle = '#c8f03c';
  g.font = '700 38px system-ui, sans-serif';
  g.fillText(opts.foot, W / 2, H - 150);
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.font = '600 32px system-ui, sans-serif';
  g.fillText(opts.brand, W / 2, H - 90);
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
}
