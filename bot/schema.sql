-- Cruoto rewards server (Cloudflare D1 / SQLite). Apply with:
--   npx wrangler d1 execute cruoto-rewards --remote --file=./schema.sql
-- Stored per user: Telegram ID, optional TON address (public), points, keyed hash of the phone. Never keys or seed phrases.

CREATE TABLE IF NOT EXISTS users (
  tg_id              INTEGER PRIMARY KEY,
  wallet_ton_address TEXT UNIQUE,
  ref_code           TEXT NOT NULL UNIQUE,
  referred_by        INTEGER REFERENCES users(tg_id),
  verified           INTEGER NOT NULL DEFAULT 0,
  phone_hash         TEXT UNIQUE,               -- HMAC-SHA256(salt, digits). One phone = one account.
  created_at         INTEGER NOT NULL           -- unix seconds
);
CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by);

-- Append-only points ledger. UNIQUE(tg_id, quest_id) makes every quest / day / invitee / promo claimable once.
CREATE TABLE IF NOT EXISTS points_ledger (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  tg_id      INTEGER NOT NULL REFERENCES users(tg_id),
  amount     INTEGER NOT NULL CHECK (amount > 0),
  reason     TEXT NOT NULL,                      -- phone | channel | daily | referral | promo
  quest_id   TEXT NOT NULL,                      -- e.g. phone, channel:@name, daily:2026-12-02, ref:123, promo:7
  created_at INTEGER NOT NULL,
  UNIQUE (tg_id, quest_id)
);
CREATE INDEX IF NOT EXISTS idx_ledger_tg ON points_ledger(tg_id);

CREATE TABLE IF NOT EXISTS quests_completed (
  tg_id        INTEGER NOT NULL REFERENCES users(tg_id),
  quest_id     TEXT NOT NULL,
  completed_at INTEGER NOT NULL,
  PRIMARY KEY (tg_id, quest_id)
);

CREATE TABLE IF NOT EXISTS promo_submissions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  tg_id       INTEGER NOT NULL REFERENCES users(tg_id),
  url         TEXT NOT NULL UNIQUE,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  amount      INTEGER,
  reviewed_by INTEGER,
  created_at  INTEGER NOT NULL,
  reviewed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_promo_status ON promo_submissions(status);
CREATE INDEX IF NOT EXISTS idx_promo_tg ON promo_submissions(tg_id);
