import { describe, expect, it } from 'vitest';
import { _resetSupportState, handleUpdate, type BotDeps } from './bot';
import { findMenuAction, MENU, mainKeyboard, parseSupportTag } from './menu';
import { MemoryStore } from './store';
import * as svc from './service';
import { TEXTS } from './texts';

const LANGS = Object.keys(TEXTS) as (keyof typeof TEXTS)[];

function deps(admins: number[] = []) {
  _resetSupportState();
  const sent: { chat: number; text: string; extra: Record<string, unknown> }[] = [];
  const store = new MemoryStore();
  const ctx: svc.Ctx = {
    store, nowSec: 1_800_000_000, members: { isMember: async () => true },
    cfg: { channels: [], distributionStarted: false, phoneSalt: 'a-long-random-salt-value-1234567', blockedPhonePrefixes: [], points: svc.DEFAULT_POINTS, maxPendingPromos: 3 },
  };
  const d: BotDeps = {
    ctx, miniAppUrl: 'https://example.org/app/', admins: new Set(admins), botUsername: 'cruotwalletbot',
    tg: { sendMessage: async (chat: number, text: string, extra: Record<string, unknown> = {}) => { sent.push({ chat, text, extra }); return { ok: true }; } },
  };
  return { d, sent, store };
}
const msg = (from: number, text: string, extra: Record<string, unknown> = {}, lang = 'ru') =>
  ({ message: { chat: { id: from, type: 'private' }, from: { id: from, language_code: lang, first_name: 'Ann' }, text, ...extra } });

describe('bot menu', () => {
  it('has every text and unique buttons in all languages', () => {
    for (const l of LANGS) {
      const m = MENU[l];
      for (const v of Object.values(m)) if (typeof v === 'string') expect(v.length).toBeGreaterThan(0);
      const labels = Object.values(m.buttons);
      expect(new Set(labels).size).toBe(labels.length);
      for (const [a, label] of Object.entries(m.buttons)) expect(findMenuAction(label)).toBe(a);
      expect(m.inviteStats).toContain('{invited}');
      expect(m.rewardsPoints).toContain('{points}');
    }
    expect(findMenuAction('hello')).toBeNull();
  });

  it('accepts invite codes from the bot and from the app link (with a name)', async () => {
    const { parseRefPayload } = await import('./core');
    expect(parseRefPayload('ref_abcd2345')).toBe('abcd2345');
    expect(parseRefPayload('ref_abcd2345_QW5uYQ')).toBe('abcd2345');
    expect(parseRefPayload('ref_abc')).toBeNull();
    expect(parseRefPayload('ref_abcd2345_bad name')).toBeNull();
  });

  it('/start sends the welcome, then the button menu', async () => {
    const { d, sent } = deps();
    await handleUpdate(msg(1, '/start'), d);
    expect(sent[0].text).toContain('Cruoto');
    expect(JSON.stringify(sent[0].extra)).toContain('web_app');
    const last = sent[sent.length - 1];
    expect(last.extra).toEqual(mainKeyboard('ru'));
  });

  it('invite shows a personal link and counts', async () => {
    const { d, sent, store } = deps();
    await handleUpdate(msg(1, MENU.ru.buttons.invite), d);
    const code = (await store.getUser(1))!.refCode;
    expect(sent[0].text).toContain(`https://t.me/cruotwalletbot?start=ref_${code}`);
    expect(sent[0].text).toContain('Приглашено: 0');
    expect(JSON.stringify(sent[0].extra)).toContain('t.me/share/url');
  });

  it('address: hint before the wallet is linked, the address after', async () => {
    const { d, sent, store } = deps();
    await handleUpdate(msg(1, MENU.en.buttons.address, {}, 'en'), d);
    expect(sent[0].text).toBe(MENU.en.addressNone);
    await svc.ensureUser(d.ctx, 1, undefined);
    await store.setWallet(1, 'UQAbc_test-address');
    await handleUpdate(msg(1, MENU.en.buttons.address, {}, 'en'), d);
    expect(sent[1].text).toContain('<code>UQAbc_test-address</code>');
  });

  it('rewards offers phone confirmation when not verified', async () => {
    const { d, sent } = deps();
    await handleUpdate(msg(1, MENU.ru.buttons.rewards), d);
    expect(sent[0].text).toContain('Баллы CRU: 0');
    expect(JSON.stringify(sent[0].extra)).toContain('request_contact');
    // the main menu stays available next to the phone button
    expect(JSON.stringify(sent[0].extra)).toContain(MENU.ru.buttons.help);
  });

  it('support: question goes to the manager, the reply comes back in the user language', async () => {
    const { d, sent } = deps([900]);
    await handleUpdate(msg(1, MENU.de.buttons.support, {}, 'de'), d);
    expect(JSON.stringify(sent[0].extra)).toContain(MENU.de.buttons.cancel);
    await handleUpdate(msg(1, 'Wie sende ich USDT?', {}, 'de'), d);
    const relayed = sent.find((s) => s.chat === 900)!;
    expect(relayed.text).toContain('#u1');
    expect(relayed.text).toContain('Wie sende ich USDT?');
    expect(sent[sent.length - 1].text).toBe(MENU.de.supportSent);
    await handleUpdate(msg(900, 'Auf dem Senden-Bildschirm.', { reply_to_message: { text: relayed.text, from: { id: 5, is_bot: true } } }), d);
    const answer = sent.filter((s) => s.chat === 1).pop()!;
    expect(answer.text).toContain(MENU.de.supportReply);
    expect(answer.text).toContain('Auf dem Senden-Bildschirm.');
    // only one message is relayed per press
    const n = sent.length;
    await handleUpdate(msg(1, 'second message', {}, 'de'), d);
    expect(sent.slice(n).some((s) => s.chat === 900)).toBe(false);
  });

  it('cancel leaves support mode without sending anything to the manager', async () => {
    const { d, sent } = deps([900]);
    await handleUpdate(msg(1, MENU.ru.buttons.support), d);
    await handleUpdate(msg(1, MENU.ru.buttons.cancel), d);
    expect(sent[sent.length - 1].text).toBe(MENU.ru.cancelled);
    expect(sent[sent.length - 1].extra).toEqual(mainKeyboard('ru'));
    await handleUpdate(msg(1, 'текст'), d);
    expect(sent.some((s) => s.chat === 900)).toBe(false);
  });

  it('help links the English PDF guide; rewards explain $CRU', async () => {
    const { d, sent } = deps();
    d.guideUrl = 'https://bot.example/guide.pdf';
    await handleUpdate(msg(1, MENU.ru.buttons.help), d);
    expect(JSON.stringify(sent[0].extra)).toContain('https://bot.example/guide.pdf');
    await handleUpdate(msg(1, MENU.ru.buttons.rewards), d);
    expect(sent[1].text).toContain('Баллы CRU: 0');
    expect(sent[1].text).toContain('$CRU');
    expect(sent[1].text).toContain('не инвестиция');
  });

  it('support without managers says so; other users cannot use the reply route', async () => {
    const { d, sent } = deps();
    await handleUpdate(msg(1, 'q', { reply_to_message: { text: MENU.ru.supportPrompt, from: { id: 5, is_bot: true } } }), d);
    expect(sent[0].text).toBe(MENU.ru.supportOff);
    const before = sent.length;
    await handleUpdate(msg(2, 'spoof', { reply_to_message: { text: '💬 #u1 x', from: { id: 5, is_bot: true } } }), d);
    expect(sent.slice(before).some((s) => s.chat === 1)).toBe(false);
    expect(parseSupportTag('💬 #u123 Ann')).toBe(123);
  });

  it('unknown text shows the menu instead of silence', async () => {
    const { d, sent } = deps();
    await handleUpdate(msg(1, 'привет'), d);
    expect(sent[0].text).toBe(MENU.ru.hint);
    expect(sent[0].extra).toEqual(mainKeyboard('ru'));
  });
});
