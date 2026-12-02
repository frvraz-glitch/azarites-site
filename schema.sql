-- Azarites store and member app: Cloudflare D1 (SQLite).
-- Apply: npx wrangler d1 execute azarites --remote --file=schema.sql
-- Times are epoch milliseconds (UTC). Money is integer cents plus a currency code.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,                 -- lower-case, verified
  phone TEXT UNIQUE,                 -- E.164, verified by SMS
  name TEXT,
  google_sub TEXT UNIQUE,
  apple_sub TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member','owner')),
  stripe_customer_id TEXT,
  source TEXT,                       -- first-touch attribution JSON (utm_source etc.)
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER
);

CREATE TABLE IF NOT EXISTS sessions (
  id_hash TEXT PRIMARY KEY,          -- SHA-256 of the cookie token; the token itself is never stored
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  ua TEXT
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS login_codes (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('email','phone')),
  target TEXT NOT NULL,
  code_hash TEXT,                    -- 6-digit code (email); SMS codes are held by Twilio Verify
  link_hash TEXT UNIQUE,             -- magic-link token hash (email)
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_codes_target ON login_codes(target, created_at);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  email TEXT,
  provider TEXT NOT NULL CHECK (provider IN ('stripe','paypal','manual')),
  provider_ref TEXT NOT NULL UNIQUE, -- Stripe checkout session / payment intent id, PayPal order id
  items TEXT NOT NULL,               -- JSON array of product slugs
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid','refunded','pending')),
  source TEXT,                       -- attribution JSON
  claimed_at INTEGER,
  buyer TEXT,                        -- SHA-256 of the paying browser's az_buy cookie (proves who may claim)
  fulfilled_at INTEGER,              -- set once access was granted and the email sent
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at);

CREATE TABLE IF NOT EXISTS entitlements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,                 -- 'app', 'letter', 'ai:coach-az', or a product slug
  order_id TEXT,
  subscription_id TEXT,
  ends_at INTEGER,                   -- NULL = lifetime
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, key)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,               -- Stripe subscription id
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  product TEXT NOT NULL,
  status TEXT NOT NULL,
  current_period_end INTEGER,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS subscriptions_user ON subscriptions(user_id);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  email TEXT,
  product TEXT NOT NULL,
  start_at INTEGER NOT NULL,
  end_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('held','confirmed','cancelled')),
  hold_expires INTEGER,
  order_id TEXT,
  notes TEXT,
  created_at INTEGER NOT NULL
);
-- Two people can never hold or book the same start time.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_slot ON bookings(start_at) WHERE status IN ('held','confirmed');
CREATE INDEX IF NOT EXISTS bookings_user ON bookings(user_id);

CREATE TABLE IF NOT EXISTS waitlist (
  email TEXT NOT NULL,
  product TEXT NOT NULL,
  source TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (email, product)
);

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  product TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  answers TEXT NOT NULL,             -- JSON
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','accepted','declined')),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
  email TEXT NOT NULL,
  magnet TEXT NOT NULL,
  source TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (email, magnet)
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,               -- provider event id: makes every handler idempotent
  provider TEXT NOT NULL,
  received_at INTEGER NOT NULL
);

-- The member app's documents (what the Coach app stored on claude.ai). Access rules: lib/access.js.
CREATE TABLE IF NOT EXISTS docs (
  col TEXT NOT NULL,                 -- collection path, e.g. data/users/<id>, clients/<id>/messages, wall
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (col, id)
);
CREATE INDEX IF NOT EXISTS docs_updated ON docs(col, updated_at);

CREATE TABLE IF NOT EXISTS progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course TEXT NOT NULL,
  lesson TEXT NOT NULL,
  done_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, course, lesson)
);

CREATE TABLE IF NOT EXISTS rate (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

-- AI Coach spend: one row per answer, so the monthly budget and the admin's spend figure are exact.
CREATE TABLE IF NOT EXISTS ai_usage (
  month TEXT NOT NULL,               -- UTC YYYY-MM
  user_id TEXT,
  model TEXT NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cost_micro_usd INTEGER NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ai_usage_month ON ai_usage(month);
