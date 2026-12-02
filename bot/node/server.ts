/**
 * Runs the same rewards server (src/index.ts) on an ordinary Linux server instead of Cloudflare:
 * - Node.js built-in HTTP server in front of the Worker's fetch() handler;
 * - a SQLite file (node:sqlite) in place of Cloudflare D1, same schema.sql.
 * Settings and secrets come from environment variables with the same names as in wrangler.toml.
 * HTTPS is terminated by the reverse proxy (Caddy) in front of this process.
 */
import { createServer, type IncomingMessage } from 'node:http';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import worker, { type Env } from '../src/index';
import type { D1Like, D1Stmt } from '../src/store';

const MAX_BODY = 64 * 1024; // backups are 8 KB, Telegram updates are small

function toSql(v: unknown): SQLInputValue {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number' || typeof v === 'string' || typeof v === 'bigint') return v;
  if (v instanceof Uint8Array) return v;
  return String(v);
}

/** D1-compatible wrapper over node:sqlite (synchronous, so every statement is atomic). */
export function sqliteD1(db: DatabaseSync): D1Like {
  const make = (sql: string, params: SQLInputValue[]): D1Stmt => ({
    bind: (...values: unknown[]) => make(sql, values.map(toSql)),
    async run() {
      const r = db.prepare(sql).run(...params);
      return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
    },
    async first<T>() {
      return ((db.prepare(sql).get(...params) as T | undefined) ?? null);
    },
    async all<T>() {
      return { results: db.prepare(sql).all(...params) as T[] };
    },
  });
  return { prepare: (sql: string) => make(sql, []) };
}

export function openDatabase(file: string, schemaSql: string): DatabaseSync {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec(schemaSql);
  return db;
}

const ENV_KEYS = [
  'BOT_TOKEN', 'WEBHOOK_SECRET', 'PHONE_SALT', 'MINI_APP_URL', 'BOT_USERNAME', 'ADMIN_IDS', 'REQUIRED_CHANNELS',
  'DISTRIBUTION_STARTED', 'ALLOWED_ORIGIN', 'BLOCKED_PHONE_PREFIXES', 'INITDATA_MAX_AGE',
] as const;

export function envFrom(source: NodeJS.ProcessEnv, db: D1Like): Env {
  const env: Record<string, unknown> = { DB: db };
  for (const k of ENV_KEYS) if (source[k] !== undefined) env[k] = source[k];
  for (const k of ['BOT_TOKEN', 'WEBHOOK_SECRET', 'PHONE_SALT', 'MINI_APP_URL'] as const) {
    if (!source[k]) throw new Error(`${k} is not set`);
  }
  return env as unknown as Env;
}

async function readBody(req: IncomingMessage): Promise<Buffer | 'too_large'> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > MAX_BODY) return 'too_large';
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks);
}

/** Builds a Fetch Request. The client IP is taken from the proxy's X-Forwarded-For and passed as CF-Connecting-IP. */
export function toRequest(req: IncomingMessage, body: Buffer | null, publicHost: string): Request {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined || k.toLowerCase() === 'cf-connecting-ip') continue;
    headers.set(k, Array.isArray(v) ? v.join(', ') : v);
  }
  const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
  headers.set('CF-Connecting-IP', fwd || req.socket.remoteAddress || 'unknown');
  const method = req.method ?? 'GET';
  const hasBody = method !== 'GET' && method !== 'HEAD' && body && body.length > 0;
  return new Request(`https://${publicHost}${req.url ?? '/'}`, { method, headers, body: hasBody ? body : undefined });
}

function main() {
  const dbFile = process.env.DB_FILE || '/data/cruoto.sqlite';
  const schemaFile = process.env.SCHEMA_FILE || new URL('./schema.sql', import.meta.url).pathname;
  const port = Number(process.env.PORT || 8787);
  const publicHost = process.env.PUBLIC_HOST || 'localhost';
  const db = openDatabase(dbFile, readFileSync(schemaFile, 'utf8'));
  const env = envFrom(process.env, sqliteD1(db));
  const guideFile = process.env.GUIDE_FILE;
  const guide = guideFile && existsSync(guideFile) ? readFileSync(guideFile) : null;
  if (process.env.AVATAR_FILE && existsSync(process.env.AVATAR_FILE)) env.AVATAR_JPEG = new Uint8Array(readFileSync(process.env.AVATAR_FILE));

  const server = createServer(async (req, res) => {
    try {
      if (req.url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; }
      if (req.url === '/guide.pdf' && guide) {
        res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="Cruoto-Wallet-Guide.pdf"', 'Cache-Control': 'public, max-age=3600' }).end(guide);
        return;
      }
      const body = await readBody(req);
      if (body === 'too_large') { res.writeHead(413).end(); return; }
      const response = await worker.fetch(toRequest(req, body, publicHost), env);
      const out = Buffer.from(await response.arrayBuffer());
      const headers: Record<string, string> = {};
      response.headers.forEach((v, k) => { headers[k] = v; });
      res.writeHead(response.status, headers).end(out);
    } catch (e) {
      console.error('request failed', (e as Error)?.message);
      if (!res.headersSent) res.writeHead(500).end();
    }
  });
  server.listen(port, '0.0.0.0', () => console.log(`cruoto bot server on :${port}, db ${dbFile}`));
  const stop = () => server.close(() => { db.close(); process.exit(0); });
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main();
