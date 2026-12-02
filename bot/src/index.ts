/**
 * CRUOTO REWARDS SERVER (Cloudflare Worker + D1)
 * - POST /webhook            Telegram bot webhook (header X-Telegram-Bot-Api-Secret-Token must equal WEBHOOK_SECRET)
 * - /api/*                   JSON API for the Mini App (Authorization: tma <initData>)
 * - POST /api/backup        sends the user's encrypted .cruoto file to their own chat with the bot (not stored)
 * - POST /setup              one-time: sets webhook, commands and menu button (header X-Setup-Key = WEBHOOK_SECRET)
 * The wallet works without this server. It only powers the optional rewards program. It never receives keys.
 */
import { hmacSha256, parseAdminIds, parseList, RateLimiter, timingSafeEqualHex, toHex, verifyInitData } from './core';
import { mapOwnedGifts, type GiftItem, type TgOwnedGift } from './gifts';
import * as svc from './service';
import { D1Store, type D1Like } from './store';
import { TgApi } from './tg';
import { handleUpdate } from './bot';
import { BACKUP_CAPTION, backupFileName, validateBackup } from './backup';
import { BOT_COMMANDS, pickLang } from './texts';
import { PROFILE } from './profile';

export interface Env {
  DB: D1Like;
  BOT_TOKEN: string;          // secret
  WEBHOOK_SECRET: string;     // secret, 16+ chars [A-Za-z0-9_-]
  PHONE_SALT: string;         // secret, 16+ chars, never change after launch
  MINI_APP_URL: string;
  BOT_USERNAME?: string;
  ADMIN_IDS?: string;         // comma separated Telegram IDs
  REQUIRED_CHANNELS?: string; // comma separated, e.g. @cruoto_news,@cruoto_chat (empty = gate off)
  DISTRIBUTION_STARTED?: string; // "true" to show the leaderboard
  ALLOWED_ORIGIN?: string;    // CORS origin of the Mini App, e.g. https://egor-drozdov.github.io
  BLOCKED_PHONE_PREFIXES?: string; // optional, digits, comma separated
  INITDATA_MAX_AGE?: string;  // seconds, default 86400
  GUIDE_URL?: string;         // English PDF guide; default <server>/guide.pdf (served by the VPS runner)
  AVATAR_JPEG?: Uint8Array;   // bot logo (VPS server reads it from AVATAR_FILE); set by POST /setup?avatar=1
}

export function configFrom(env: Env): svc.Config {
  return {
    channels: parseList(env.REQUIRED_CHANNELS),
    distributionStarted: env.DISTRIBUTION_STARTED === 'true',
    botUsername: env.BOT_USERNAME?.replace(/^@/, '') || undefined,
    phoneSalt: env.PHONE_SALT,
    blockedPhonePrefixes: parseList(env.BLOCKED_PHONE_PREFIXES),
    points: svc.DEFAULT_POINTS,
    maxPendingPromos: 3,
  };
}

// per-isolate state: rate limits and short caches (a restart only resets them)
const perUser = new RateLimiter(60, 60_000);
const perIp = new RateLimiter(120, 60_000);
const backupLimit = new RateLimiter(5, 3_600_000); // backups to chat: 5 per hour per user
const memberCache = new Map<string, { v: boolean | null; exp: number }>();
const giftCache = new Map<number, { exp: number; items: GiftItem[] }>();
const GIFT_TTL_SEC = 600;

function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors } });
}

async function stickerSig(env: Env, fileId: string): Promise<string> {
  return toHex(await hmacSha256(env.BOT_TOKEN, `sticker:${fileId}`)).slice(0, 32);
}

async function fetchGifts(env: Env, tg: TgApi, tgId: number, nowSec: number): Promise<{ items: GiftItem[]; error?: string }> {
  const hit = giftCache.get(tgId);
  if (hit && hit.exp > nowSec) return { items: hit.items };
  const raw: TgOwnedGift[] = [];
  let offset = '';
  for (let page = 0; page < 2; page++) { // up to 200 gifts
    const r = await tg.getUserGifts(tgId, offset, 100);
    if (!r.ok || !r.result) return { items: [], error: r.description ?? 'telegram_error' };
    raw.push(...(r.result.gifts ?? []));
    offset = r.result.next_offset ?? '';
    if (!offset) break;
  }
  const sigs = new Map<string, string>();
  // sticker URLs need an async HMAC, so precompute for every thumbnail first
  for (const o of raw) {
    const g = o.gift as { sticker?: { thumbnail?: { file_id: string } }; model?: { sticker?: { thumbnail?: { file_id: string } } } } | undefined;
    for (const id of [g?.sticker?.thumbnail?.file_id, g?.model?.sticker?.thumbnail?.file_id]) {
      if (id) sigs.set(id, await stickerSig(env, id));
    }
  }
  const items = mapOwnedGifts(raw, (id) => `/api/gift-sticker/${id}?s=${sigs.get(id)}`);
  giftCache.set(tgId, { exp: nowSec + GIFT_TTL_SEC, items });
  if (giftCache.size > 2000) for (const [k, v] of giftCache) if (v.exp <= nowSec) giftCache.delete(k);
  return { items };
}

async function handleApi(request: Request, env: Env, url: URL, cors: Record<string, string>): Promise<Response> {
  const nowSec = Math.floor(Date.now() / 1000);
  const tg = new TgApi(env.BOT_TOKEN);

  // Signed sticker proxy: no auth header (used in <img src>), protected by an HMAC over the file id.
  const sm = /^\/api\/gift-sticker\/([A-Za-z0-9_-]{10,200})$/.exec(url.pathname);
  if (sm && request.method === 'GET') {
    const sig = url.searchParams.get('s') ?? '';
    if (!timingSafeEqualHex(sig, await stickerSig(env, sm[1]))) return json({ ok: false, error: 'bad_sig' }, 403, cors);
    const path = await tg.getFilePath(sm[1]);
    if (!path) return json({ ok: false, error: 'not_found' }, 404, cors);
    const f = await fetch(tg.fileUrl(path));
    const type = path.endsWith('.webp') ? 'image/webp' : path.endsWith('.png') ? 'image/png' : 'application/octet-stream';
    return new Response(f.body, { status: f.status, headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400', ...cors } });
  }

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!perIp.allow(`ip:${ip}`, Date.now())) return json({ ok: false, error: 'rate_limited' }, 429, cors);

  const auth = request.headers.get('Authorization') ?? '';
  if (!auth.startsWith('tma ')) return json({ ok: false, error: 'unauthorized' }, 401, cors);
  const v = await verifyInitData(auth.slice(4), env.BOT_TOKEN, nowSec, Number(env.INITDATA_MAX_AGE) || 86400);
  if (!v.ok) return json({ ok: false, error: 'unauthorized', reason: v.reason }, 401, cors);
  const tgId = v.data.user.id;
  if (!perUser.allow(`tg:${tgId}`, Date.now())) return json({ ok: false, error: 'rate_limited' }, 429, cors);

  // Encrypted backup to the user's own chat with the bot. Passed through, never stored or logged.
  if (request.method === 'POST' && url.pathname === '/api/backup') {
    if (!backupLimit.allow(`bk:${tgId}`, Date.now())) return json({ ok: false, error: 'rate_limited' }, 429, cors);
    const b = (await request.json().catch(() => ({}))) as { content?: unknown };
    const checked = validateBackup(b.content);
    if (!checked.ok) return json({ ok: false, error: checked.error }, 400, cors);
    const sent = await tg.sendDocument(tgId, backupFileName(nowSec), checked.text, BACKUP_CAPTION[pickLang(v.data.user.language_code)]);
    // 403 from Telegram = the user never started the bot or blocked it.
    if (!sent.ok) return json({ ok: false, error: sent.error_code === 403 ? 'start_bot' : 'telegram_error' }, 502, cors);
    return json({ ok: true }, 200, cors);
  }

  const ctx: svc.Ctx = { store: new D1Store(env.DB), cfg: configFrom(env), members: tg, nowSec, cache: memberCache };
  const body = request.method === 'POST' ? ((await request.json().catch(() => ({}))) as Record<string, unknown>) : {};
  const route = `${request.method} ${url.pathname}`;
  let res: svc.Res;
  switch (route) {
    case 'GET /api/me': res = await svc.me(ctx, tgId, v.data.startParam); break;
    case 'GET /api/gate': res = await svc.gate(ctx, tgId); break;
    case 'POST /api/wallet': res = await svc.setWallet(ctx, tgId, body.address); break;
    case 'POST /api/quests/complete': res = await svc.completeQuest(ctx, tgId, body.quest, body.channel); break;
    case 'POST /api/promo/submit': res = await svc.promoSubmit(ctx, tgId, body.url); break;
    case 'GET /api/referrals': res = await svc.referrals(ctx, tgId); break;
    case 'GET /api/leaderboard': res = await svc.leaderboard(ctx, tgId); break;
    case 'GET /api/gifts': {
      const g = await fetchGifts(env, tg, tgId, nowSec);
      res = g.error ? { status: 502, body: { ok: false, error: 'telegram_error' } } : { status: 200, body: { ok: true, gifts: g.items } };
      break;
    }
    default: res = { status: 404, body: { ok: false, error: 'not_found' } };
  }
  return json(res.body, res.status, cors);
}

async function setup(env: Env, origin: string): Promise<Response> {
  const tg = new TgApi(env.BOT_TOKEN);
  const out = {
    webhook: await tg.call('setWebhook', { url: `${origin}/webhook`, secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message'] }),
    // Default list (English) plus one per language, so users see commands in their Telegram language.
    commands: await Promise.all([
      tg.call('setMyCommands', { commands: BOT_COMMANDS.en }),
      ...Object.entries(BOT_COMMANDS).filter(([l]) => l !== 'en').map(([language_code, commands]) =>
        tg.call('setMyCommands', { commands, language_code })),
    ]),
    // Profile texts: before Start (description) and the About line (short description), per language.
    profile: await Promise.all(
      Object.entries(PROFILE).flatMap(([lang, p]) => {
        const language_code = lang === 'en' ? undefined : lang;
        return [
          tg.call('setMyDescription', { description: p.description, ...(language_code ? { language_code } : {}) }),
          tg.call('setMyShortDescription', { short_description: p.short, ...(language_code ? { language_code } : {}) }),
        ];
      })
    ),
    menu: await tg.call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Кошелёк', web_app: { url: env.MINI_APP_URL } } }),
  };
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors: Record<string, string> = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname.startsWith('/api/')) {
      try { return await handleApi(request, env, url, cors); } catch { return json({ ok: false, error: 'server_error' }, 500, cors); }
    }

    if (url.pathname === '/webhook' && request.method === 'POST') {
      const got = request.headers.get('X-Telegram-Bot-Api-Secret-Token') ?? '';
      if (!env.WEBHOOK_SECRET || got.length !== env.WEBHOOK_SECRET.length || !timingSafeEqualHex(got, env.WEBHOOK_SECRET)) {
        return new Response('forbidden', { status: 403 });
      }
      const update = await request.json().catch(() => null);
      const nowSec = Math.floor(Date.now() / 1000);
      const tg = new TgApi(env.BOT_TOKEN);
      const ctx: svc.Ctx = { store: new D1Store(env.DB), cfg: configFrom(env), members: tg, nowSec, cache: memberCache };
      try { await handleUpdate(update, { ctx, tg, miniAppUrl: env.MINI_APP_URL || 'https://egor-drozdov.github.io/cruoto-wallet/', admins: parseAdminIds(env.ADMIN_IDS), botUsername: env.BOT_USERNAME, guideUrl: env.GUIDE_URL || `${url.origin}/guide.pdf` }); } catch { /* never retry-loop Telegram */ }
      return new Response('OK');
    }

    if (url.pathname === '/setup' && request.method === 'POST') {
      const key = request.headers.get('X-Setup-Key') ?? '';
      if (!env.WEBHOOK_SECRET || key.length !== env.WEBHOOK_SECRET.length || !timingSafeEqualHex(key, env.WEBHOOK_SECRET)) return new Response('forbidden', { status: 403 });
      if (url.searchParams.get('avatar') === '1') {
        if (!env.AVATAR_JPEG) return json({ ok: false, error: 'no_avatar_file' }, 400, {});
        return json(await new TgApi(env.BOT_TOKEN).setMyProfilePhoto(env.AVATAR_JPEG), 200, {});
      }
      return setup(env, url.origin);
    }

    return new Response('Cruoto rewards server OK', { status: 200 });
  },
};
