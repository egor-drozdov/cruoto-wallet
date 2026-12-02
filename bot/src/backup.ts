/**
 * Encrypted backup delivery: the Mini App cannot save files inside Telegram on most phones,
 * so the server passes the already encrypted .cruoto file to the user's own chat with the bot.
 * The server never decrypts it, never stores it and never logs it. Only the user's own chat receives it.
 */
import type { Lang } from './texts';

/** Big enough for a keyfile (about 1 KB), small enough that the endpoint cannot be used as file storage. */
export const MAX_BACKUP_BYTES = 8 * 1024;

const B64 = /^[A-Za-z0-9+/=_-]+$/;
const ALLOWED_KEYS = new Set(['format', 'cipher', 'kdf', 'salt', 'iv', 'ciphertext', 'iterations', 'version']);

/**
 * Accepts only a Cruoto encrypted keyfile: known format, base64 fields, sane iteration count, no extra fields.
 * This stops the bot from being used to send arbitrary files or text in the bot's name.
 */
export function validateBackup(content: unknown): { ok: true; text: string } | { ok: false; error: string } {
  if (typeof content !== 'string' || !content) return { ok: false, error: 'missing' };
  if (new TextEncoder().encode(content).length > MAX_BACKUP_BYTES) return { ok: false, error: 'too_large' };
  let parsed: Record<string, unknown>;
  try {
    const v = JSON.parse(content) as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { ok: false, error: 'bad_format' };
    parsed = v as Record<string, unknown>;
  } catch {
    return { ok: false, error: 'bad_format' };
  }
  if (parsed.format !== 'CRUOTO_ENCRYPTED_KEYFILE_V1') return { ok: false, error: 'bad_format' };
  for (const k of Object.keys(parsed)) if (!ALLOWED_KEYS.has(k)) return { ok: false, error: 'bad_format' };
  for (const k of ['salt', 'iv', 'ciphertext']) {
    const f = parsed[k];
    if (typeof f !== 'string' || f.length < 8 || !B64.test(f)) return { ok: false, error: 'bad_format' };
  }
  const it = parsed.iterations;
  if (it !== undefined && (!Number.isInteger(it) || (it as number) < 100_000 || (it as number) > 5_000_000)) {
    return { ok: false, error: 'bad_format' };
  }
  // Re-serialise from the checked fields only, so nothing unexpected reaches the chat.
  const clean: Record<string, unknown> = {};
  for (const k of ALLOWED_KEYS) if (parsed[k] !== undefined) clean[k] = parsed[k];
  return { ok: true, text: JSON.stringify(clean, null, 2) };
}

export function backupFileName(nowSec: number): string {
  return `cruoto-backup-${new Date(nowSec * 1000).toISOString().slice(0, 10)}.cruoto`;
}

export const BACKUP_CAPTION: Record<Lang, string> = {
  en: '🔐 Your encrypted Cruoto backup. It opens only with the backup password you chose. Keep this message, or forward it to Saved Messages. To restore: Cruoto → Import .cruoto backup. Never send this file and its password together to anyone.',
  ru: '🔐 Ваша зашифрованная резервная копия Cruoto. Она открывается только паролем копии, который вы задали. Сохраните это сообщение или перешлите его в «Избранное». Восстановление: Cruoto → «Импорт резервной копии .cruoto». Никогда не отправляйте никому этот файл вместе с паролем.',
  uk: '🔐 Ваша зашифрована резервна копія Cruoto. Вона відкривається лише паролем копії, який ви задали. Збережіть це повідомлення або перешліть його в «Збережене». Відновлення: Cruoto → «Імпорт резервної копії .cruoto». Ніколи не надсилайте нікому цей файл разом із паролем.',
  es: '🔐 Tu copia de seguridad cifrada de Cruoto. Solo se abre con la contraseña de copia que elegiste. Guarda este mensaje o reenvíalo a Mensajes guardados. Para restaurar: Cruoto → Importar copia .cruoto. Nunca envíes este archivo junto con su contraseña a nadie.',
  de: '🔐 Dein verschlüsseltes Cruoto-Backup. Es lässt sich nur mit dem gewählten Backup-Passwort öffnen. Behalte diese Nachricht oder leite sie an „Gespeicherte Nachrichten“ weiter. Wiederherstellen: Cruoto → .cruoto-Backup importieren. Sende diese Datei nie zusammen mit dem Passwort an jemanden.',
  fr: '🔐 Votre sauvegarde Cruoto chiffrée. Elle ne s’ouvre qu’avec le mot de passe de sauvegarde que vous avez choisi. Gardez ce message ou transférez-le dans Messages enregistrés. Pour restaurer : Cruoto → Importer une sauvegarde .cruoto. N’envoyez jamais ce fichier avec son mot de passe à qui que ce soit.',
  th: '🔐 ไฟล์สำรองที่เข้ารหัสของ Cruoto เปิดได้ด้วยรหัสผ่านสำรองที่คุณตั้งไว้เท่านั้น เก็บข้อความนี้ไว้หรือส่งต่อไปที่ข้อความที่บันทึกไว้ วิธีกู้คืน: Cruoto → นำเข้าไฟล์สำรอง .cruoto ห้ามส่งไฟล์นี้พร้อมรหัสผ่านให้ใครเด็ดขาด',
};
