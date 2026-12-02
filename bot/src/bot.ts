/** Telegram update handling: /start, /help, /verify (contact), admin promo review. */
import { escapeHtml } from './html';
import { parseRefPayload } from './core';
import * as svc from './service';
import { BOT_STRINGS, pickLang, TEXTS, type Lang } from './texts';
import { PROFILE } from './profile';
import type { TgApi } from './tg';

export interface BotDeps { ctx: svc.Ctx; tg: Pick<TgApi, 'sendMessage'>; miniAppUrl: string; admins: Set<number> }

interface Update {
  message?: {
    chat?: { id: number; type?: string };
    text?: string;
    from?: { id: number; language_code?: string };
    contact?: { phone_number: string; user_id?: number };
  };
}

/** Full welcome after /start: what Cruoto is, what it can do, how to open it, the honest disclaimer. */
export function welcomeMessage(lang: Lang): string {
  const tx = TEXTS[lang];
  const p = PROFILE[lang];
  return [
    `<b>${escapeHtml(tx.welcomeTitle)}</b>`,
    escapeHtml(tx.welcomeBody),
    `<b>${escapeHtml(p.featuresTitle)}</b>\n${p.features.map((f) => `• ${escapeHtml(f)}`).join('\n')}`,
    escapeHtml(p.howTo),
    `<i>${escapeHtml(tx.disclaimer)}</i>`,
  ].join('\n\n');
}

const openKeyboard = (url: string, text: string) => ({ reply_markup: { inline_keyboard: [[{ text, web_app: { url } }]] } });

export async function handleUpdate(raw: unknown, d: BotDeps): Promise<void> {
  const m = (raw as Update | null)?.message;
  const chatId = m?.chat?.id;
  const from = m?.from;
  if (!m || !chatId || !from || m.chat?.type !== 'private') return;
  const lang = pickLang(from.language_code);
  const tx = TEXTS[lang];
  const bs = BOT_STRINGS[lang];

  if (m.contact) {
    if (m.contact.user_id !== from.id) { await d.tg.sendMessage(chatId, escapeHtml(bs.notYourContact), { reply_markup: { remove_keyboard: true } }); return; }
    const r = await svc.verifyPhone(d.ctx, from.id, m.contact.phone_number);
    const msg = r === 'ok' ? bs.verified : r === 'already' ? bs.alreadyVerified : r === 'phone_taken' ? bs.phoneTaken : bs.phoneBlocked;
    await d.tg.sendMessage(chatId, escapeHtml(msg), { reply_markup: { remove_keyboard: true } });
    return;
  }

  const text = m.text ?? '';
  const [cmdRaw, ...args] = text.trim().split(/\s+/);
  const command = (cmdRaw ?? '').split('@')[0];

  if (command === '/start') {
    const payload = args[0];
    const ref = parseRefPayload(payload);
    const before = await d.ctx.store.getUser(from.id);
    const { user } = await svc.ensureUser(d.ctx, from.id, payload);
    await d.tg.sendMessage(
      chatId,
      welcomeMessage(lang),
      openKeyboard(d.miniAppUrl, tx.open)
    );
    if (ref && user.referredBy && (!before || !before.referredBy)) await d.tg.sendMessage(chatId, escapeHtml(bs.referralNoted));
    if (!user.verified) await d.tg.sendMessage(chatId, escapeHtml(bs.verifyHint));
  } else if (command === '/help') {
    await d.tg.sendMessage(chatId, `<b>${escapeHtml(tx.helpTitle)}</b>\n\n${tx.help.map((l) => `• ${escapeHtml(l)}`).join('\n')}`, openKeyboard(d.miniAppUrl, tx.open));
  } else if (command === '/verify') {
    const u = await d.ctx.store.getUser(from.id);
    if (u?.verified) { await d.tg.sendMessage(chatId, escapeHtml(bs.alreadyVerified)); return; }
    await d.tg.sendMessage(chatId, escapeHtml(bs.verifyPrompt), {
      reply_markup: { keyboard: [[{ text: bs.verifyButton, request_contact: true }]], resize_keyboard: true, one_time_keyboard: true },
    });
  } else if (d.admins.has(from.id) && (command === '/review' || command === '/approve' || command === '/reject')) {
    await adminCommand(command, args, from.id, chatId, d);
  }
}

async function adminCommand(command: string, args: string[], adminId: number, chatId: number, d: BotDeps): Promise<void> {
  const say = (t: string) => d.tg.sendMessage(chatId, escapeHtml(t));
  if (command === '/review') {
    const list = await d.ctx.store.listPendingPromos(10);
    if (!list.length) { await say('No pending submissions.'); return; }
    await say(list.map((p) => `#${p.id} user ${p.tgId}\n${p.url}`).join('\n\n') + '\n\n/approve <id> <points>   /reject <id>');
    return;
  }
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id <= 0) { await say('Usage: /approve <id> <points> or /reject <id>'); return; }
  if (command === '/approve') {
    const r = await svc.approvePromo(d.ctx, adminId, id, Number(args[1]));
    await say(r === 'ok' ? `Approved #${id}` : `Not approved: ${r}`);
  } else {
    const r = await svc.rejectPromo(d.ctx, adminId, id);
    await say(r === 'ok' ? `Rejected #${id}` : `Not rejected: ${r}`);
  }
}
