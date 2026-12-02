import { describe, expect, it } from 'vitest';
import { BACKUP_CAPTION, MAX_BACKUP_BYTES, validateBackup } from './backup';
import { TEXTS } from './texts';
import { exportCruotoKeyfile, importCruotoKeyfile } from '../../src/services/cryptoCore';

const good = {
  format: 'CRUOTO_ENCRYPTED_KEYFILE_V1',
  cipher: 'AES-256-GCM',
  kdf: 'PBKDF2-SHA256',
  salt: 'c2FsdHNhbHRzYWx0',
  iv: 'aXZpdml2aXZpdg==',
  ciphertext: 'Y2lwaGVydGV4dGNpcGhlcnRleHQ=',
  iterations: 600000,
  version: 2,
};

describe('backup to chat', () => {
  it('accepts a Cruoto keyfile and keeps only known fields', () => {
    const r = validateBackup(JSON.stringify(good));
    expect(r.ok).toBe(true);
    if (r.ok) expect(JSON.parse(r.text)).toEqual(good);
  });

  it('refuses anything that is not a Cruoto keyfile', () => {
    expect(validateBackup('hello').ok).toBe(false);
    expect(validateBackup(undefined).ok).toBe(false);
    expect(validateBackup(JSON.stringify({ ...good, format: 'OTHER' })).ok).toBe(false);
    expect(validateBackup(JSON.stringify({ ...good, note: 'visit evil.example' })).ok).toBe(false);
    expect(validateBackup(JSON.stringify({ ...good, ciphertext: '<b>hi</b>' })).ok).toBe(false);
    expect(validateBackup(JSON.stringify({ ...good, iterations: 10 })).ok).toBe(false);
    expect(validateBackup(JSON.stringify([good])).ok).toBe(false);
  });

  it('accepts a real wallet export, and the cleaned file still opens', async () => {
    const phrase = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
    const file = await exportCruotoKeyfile(phrase, 'long backup password 42');
    const r = validateBackup(file);
    expect(r.ok).toBe(true);
    if (r.ok) expect(await importCruotoKeyfile(r.text, 'long backup password 42')).toBe(phrase);
  });

  it('refuses oversized content', () => {
    const big = JSON.stringify({ ...good, ciphertext: 'A'.repeat(MAX_BACKUP_BYTES) });
    expect(validateBackup(big)).toEqual({ ok: false, error: 'too_large' });
  });

  it('has a caption in every bot language, within the Telegram limit', () => {
    for (const lang of Object.keys(TEXTS)) {
      const c = BACKUP_CAPTION[lang as keyof typeof BACKUP_CAPTION];
      expect(c, lang).toBeTruthy();
      expect(c.length).toBeLessThanOrEqual(1024);
    }
  });
});

describe('POST /api/backup (whole route, Telegram mocked)', () => {
  const TOKEN = '123456:TEST_TOKEN';
  const env = { DB: {} as never, BOT_TOKEN: TOKEN, WEBHOOK_SECRET: 'x'.repeat(24), PHONE_SALT: 'y'.repeat(32), MINI_APP_URL: 'https://x.test/' };

  async function call(content: unknown, userId = 777, tgReply: Record<string, unknown> = { ok: true }) {
    const { signInitData } = await import('./core');
    const worker = (await import('./index')).default;
    const init = await signInitData(
      { auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: userId, language_code: 'ru' }) },
      TOKEN
    );
    const sent: { url: string; body: FormData }[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string, opts: { body: FormData }) => {
      sent.push({ url, body: opts.body });
      return new Response(JSON.stringify(tgReply));
    }) as unknown as typeof fetch;
    try {
      const res = await worker.fetch(
        new Request('https://w.test/api/backup', {
          method: 'POST',
          headers: { Authorization: `tma ${init}`, 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.0.0.${userId % 250}` },
          body: JSON.stringify({ content }),
        }),
        env
      );
      return { status: res.status, json: (await res.json()) as Record<string, unknown>, sent };
    } finally {
      globalThis.fetch = realFetch;
    }
  }

  it('sends the cleaned file to the signed-in user only', async () => {
    const r = await call(JSON.stringify(good));
    expect(r.status).toBe(200);
    expect(r.sent).toHaveLength(1);
    expect(r.sent[0].url).toContain('/sendDocument');
    expect(r.sent[0].body.get('chat_id')).toBe('777');
    expect(String(r.sent[0].body.get('caption'))).toContain('Cruoto');
    const file = r.sent[0].body.get('document') as File;
    expect(file.name).toMatch(/^cruoto-backup-\d{4}-\d{2}-\d{2}\.cruoto$/);
    expect(JSON.parse(await file.text())).toEqual(good);
  });

  it('sends nothing for a non-backup payload', async () => {
    const r = await call('spam text', 778);
    expect(r.status).toBe(400);
    expect(r.sent).toHaveLength(0);
  });

  it('tells the app to ask for /start when Telegram refuses the chat', async () => {
    const r = await call(JSON.stringify(good), 779, { ok: false, error_code: 403 });
    expect(r.json.error).toBe('start_bot');
  });

  it('limits backups to 5 per hour per user', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await call(JSON.stringify(good), 780)).status);
    expect(codes.slice(0, 5).every((c) => c === 200)).toBe(true);
    expect(codes[5]).toBe(429);
  });

  it('refuses requests without a valid Telegram signature', async () => {
    const worker = (await import('./index')).default;
    const res = await worker.fetch(
      new Request('https://w.test/api/backup', { method: 'POST', headers: { Authorization: 'tma user=%7B%7D&hash=' + '0'.repeat(64) }, body: '{}' }),
      env
    );
    expect(res.status).toBe(401);
  });
});

describe('bot profile texts', () => {
  it('fit Telegram limits in every language and the welcome lists the features', async () => {
    const { PROFILE } = await import('./profile');
    const { welcomeMessage } = await import('./bot');
    for (const [lang, p] of Object.entries(PROFILE)) {
      expect(p.description.length, lang).toBeLessThanOrEqual(512);
      expect(p.short.length, lang).toBeLessThanOrEqual(120);
      expect(p.features.length).toBe(6);
      const w = welcomeMessage(lang as keyof typeof PROFILE);
      expect(w.length, lang).toBeLessThanOrEqual(4096);
      for (const f of p.features) expect(w).toContain(f.replace(/&/g, '&amp;'));
    }
    expect(Object.keys(PROFILE).sort()).toEqual(Object.keys(TEXTS).sort());
  });
});
