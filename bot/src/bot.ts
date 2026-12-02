/** Telegram update handling: /start, /help, /verify (contact), admin promo review. */
import { escapeHtml } from './html';
import { parseRefPayload } from './core';
import * as svc from './service';
import { BOT_STRINGS, pickLang, TEXTS, type Lang } from './texts';
import { PROFILE } from './profile';
import type { TgApi } from './tg';
import { findMenuAction, isSupportPrompt, mainKeyboard, MENU, parseSupportTag, supportTag } from './menu';

export interface BotDeps {
  ctx: svc.Ctx;
  tg: Pick<TgApi, 'sendMessage'>;
  miniAppUrl: string;
  admins: Set<number>;
  /** without @, for referral links */
  botUsername?: string;
  /** English PDF: about the app, how to use it, terms and privacy */
  guideUrl?: string;
}

/** Users who pressed "Contact manager" and have not written yet (memory only, 15 minutes). */
const awaitingSupport = new Map<number, number>();
const SUPPORT_WINDOW_MS = 15 * 60_000;
export function _resetSupportState() { awaitingSupport.clear(); }

interface Message {
  chat?: { id: number; type?: string };
  text?: string;
  from?: { id: number; language_code?: string; first_name?: string; username?: string; is_bot?: boolean };
  contact?: { phone_number: string; user_id?: number };
  reply_to_message?: Message;
}
interface Update { message?: Message }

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
  const mt = MENU[lang];
  const menu = mainKeyboard(lang);
  const send = (text: string, extra: Record<string, unknown> = menu) => d.tg.sendMessage(chatId, text, extra);

  if (m.contact) {
    if (m.contact.user_id !== from.id) { await send(escapeHtml(bs.notYourContact)); return; }
    const r = await svc.verifyPhone(d.ctx, from.id, m.contact.phone_number);
    const msg = r === 'ok' ? bs.verified : r === 'already' ? bs.alreadyVerified : r === 'phone_taken' ? bs.phoneTaken : bs.phoneBlocked;
    await send(escapeHtml(msg));
    return;
  }

  const text = m.text ?? '';
  const reply = m.reply_to_message;

  // Manager answers a relayed question: route the reply back to the user by the #u<id> tag.
  if (d.admins.has(from.id) && reply?.from?.is_bot) {
    const target = parseSupportTag(reply.text);
    if (target && text) {
      const userLang = pickLang(/\((en|ru|uk|es|de|fr|th)\)/.exec(reply.text ?? '')?.[1]);
      const r = await d.tg.sendMessage(target, `<b>${escapeHtml(MENU[userLang].supportReply)}</b>\n${escapeHtml(text)}`);
      await send(r && (r as { ok?: boolean }).ok === false ? 'Not delivered.' : `Delivered to ${supportTag(target)}`);
      return;
    }
  }

  const action = findMenuAction(text);
  const waiting = (awaitingSupport.get(from.id) ?? 0) > Date.now();

  if (action === 'cancel' || action === 'back') {
    awaitingSupport.delete(from.id);
    await send(escapeHtml(action === 'cancel' ? mt.cancelled : mt.hint));
    return;
  }

  // The user's question after "Contact manager" (or in reply to the prompt): relay to the managers, store nothing.
  const asReply = reply?.from?.is_bot && isSupportPrompt(reply.text);
  if ((waiting || asReply) && text && !action && !text.startsWith('/')) {
    awaitingSupport.delete(from.id);
    if (!d.admins.size) { await send(escapeHtml(mt.supportOff)); return; }
    const who = [from.first_name, from.username ? `@${from.username}` : ''].filter(Boolean).join(' ');
    for (const admin of d.admins) {
      await d.tg.sendMessage(admin, `💬 ${supportTag(from.id)} ${escapeHtml(who)} (${lang})\n\n${escapeHtml(text.slice(0, 3500))}\n\n<i>Reply to this message to answer.</i>`);
    }
    await send(escapeHtml(mt.supportSent));
    return;
  }
  if (waiting && action) awaitingSupport.delete(from.id);

  const [cmdRaw, ...args] = text.trim().split(/\s+/);
  const command = (cmdRaw ?? '').split('@')[0];

  if (command === '/start') {
    const payload = args[0];
    const ref = parseRefPayload(payload);
    const before = await d.ctx.store.getUser(from.id);
    const { user } = await svc.ensureUser(d.ctx, from.id, payload);
    await send(welcomeMessage(lang), openKeyboard(d.miniAppUrl, tx.open));
    if (ref && user.referredBy && (!before || !before.referredBy)) await send(escapeHtml(bs.referralNoted));
    await send(escapeHtml(mt.hint));
  } else if (command === '/help' || action === 'help') {
    const rows: unknown[][] = [[{ text: tx.open, web_app: { url: d.miniAppUrl } }]];
    if (d.guideUrl) rows.push([{ text: mt.guideButton, url: d.guideUrl }]);
    await send(`<b>${escapeHtml(tx.helpTitle)}</b>\n\n${tx.help.map((l) => `• ${escapeHtml(l)}`).join('\n')}`, { reply_markup: { inline_keyboard: rows } });
  } else if (action === 'wallet') {
    await send(escapeHtml(PROFILE[lang].howTo), openKeyboard(d.miniAppUrl, tx.open));
  } else if (action === 'invite') {
    const { user } = await svc.ensureUser(d.ctx, from.id, undefined);
    const c = await d.ctx.store.referralCounts(from.id);
    const link = `https://t.me/${d.botUsername || 'cruotwalletbot'}?start=ref_${user.refCode}`;
    const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(mt.shareText)}`;
    await send(
      [`<b>${escapeHtml(mt.inviteTitle)}</b>`, escapeHtml(mt.inviteHow), `<code>${escapeHtml(link)}</code>`,
        escapeHtml(mt.inviteStats.replace('{invited}', String(c.invited)).replace('{verified}', String(c.verified)))].join('\n\n'),
      { reply_markup: { inline_keyboard: [[{ text: mt.shareButton, url: share }]] } },
    );
  } else if (action === 'address') {
    const u = await d.ctx.store.getUser(from.id);
    if (u?.walletTonAddress) {
      await send(`<b>${escapeHtml(mt.addressTitle)}</b>\n\n<code>${escapeHtml(u.walletTonAddress)}</code>\n\n${escapeHtml(mt.addressNote)}`);
    } else {
      await send(escapeHtml(mt.addressNone), openKeyboard(d.miniAppUrl, tx.open));
    }
  } else if (action === 'rewards') {
    const { user } = await svc.ensureUser(d.ctx, from.id, undefined);
    const points = await d.ctx.store.balance(from.id);
    const body = [`<b>${escapeHtml(mt.rewardsTitle)}</b>`, escapeHtml(mt.rewardsPoints.replace('{points}', String(points))),
      escapeHtml(mt.cruNote), escapeHtml(user.verified ? mt.rewardsVerified : mt.rewardsNotVerified), escapeHtml(mt.rewardsQuests)].join('\n\n');
    await send(body, user.verified ? menu : {
      reply_markup: { keyboard: [[{ text: bs.verifyButton, request_contact: true }], ...menu.reply_markup.keyboard], resize_keyboard: true, is_persistent: true },
    });
  } else if (action === 'support') {
    awaitingSupport.set(from.id, Date.now() + SUPPORT_WINDOW_MS);
    await send(escapeHtml(mt.supportPrompt), {
      reply_markup: { keyboard: [[{ text: mt.buttons.cancel }]], resize_keyboard: true, input_field_placeholder: mt.supportPlaceholder },
    });
  } else if (command === '/verify') {
    const u = await d.ctx.store.getUser(from.id);
    if (u?.verified) { await send(escapeHtml(bs.alreadyVerified)); return; }
    await send(escapeHtml(bs.verifyPrompt), {
      reply_markup: { keyboard: [[{ text: bs.verifyButton, request_contact: true }], ...menu.reply_markup.keyboard], resize_keyboard: true, is_persistent: true },
    });
  } else if (d.admins.has(from.id) && (command === '/review' || command === '/approve' || command === '/reject')) {
    await adminCommand(command, args, from.id, chatId, d);
  } else {
    // Anything else: show the menu again instead of silence.
    await send(escapeHtml(mt.hint));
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
