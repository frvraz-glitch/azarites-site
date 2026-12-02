// D1 helpers and the queries the store and app share.
import { uid, now } from './util.js';

export const one = (env, sql, ...args) => env.DB.prepare(sql).bind(...args).first();
export const all = async (env, sql, ...args) => (await env.DB.prepare(sql).bind(...args).all()).results || [];
export const run = (env, sql, ...args) => env.DB.prepare(sql).bind(...args).run();

// ---------- users ----------
export const userById = (env, id) => one(env, 'SELECT * FROM users WHERE id = ?', id);

// Find or create the person behind a verified identity. Links accounts by verified email, so someone who
// bought with his email and later taps "Sign in with Google" on the same address lands in the same account.
export async function upsertUser(env, { email, phone, name, google_sub, apple_sub, source }) {
  let u = null;
  if (google_sub) u = await one(env, 'SELECT * FROM users WHERE google_sub = ?', google_sub);
  if (!u && apple_sub) u = await one(env, 'SELECT * FROM users WHERE apple_sub = ?', apple_sub);
  if (!u && email) u = await one(env, 'SELECT * FROM users WHERE email = ?', email);
  if (!u && phone) u = await one(env, 'SELECT * FROM users WHERE phone = ?', phone);
  const owner = env.OWNER_EMAIL && email && email === String(env.OWNER_EMAIL).toLowerCase();
  if (!u) {
    const id = uid('u_');
    await run(env, `INSERT INTO users (id, email, phone, name, google_sub, apple_sub, role, source, created_at, last_seen_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, email || null, phone || null, name || null, google_sub || null, apple_sub || null, owner ? 'owner' : 'member', source || null, now(), now());
    return userById(env, id);
  }
  // Fill in what this sign-in adds, never overwrite a different verified identity.
  const set = [], vals = [];
  const fill = (col, v) => { if (v && !u[col]) { set.push(`${col} = ?`); vals.push(v); } };
  fill('email', email); fill('phone', phone); fill('name', name); fill('google_sub', google_sub); fill('apple_sub', apple_sub);
  if (owner && u.role !== 'owner') { set.push(`role = 'owner'`); }
  set.push('last_seen_at = ?'); vals.push(now());
  try { await run(env, `UPDATE users SET ${set.join(', ')} WHERE id = ?`, ...vals, u.id); }
  catch { await run(env, 'UPDATE users SET last_seen_at = ? WHERE id = ?', now(), u.id); } // a unique clash: keep the account as is
  return userById(env, u.id);
}

// ---------- entitlements ----------
export async function entitlements(env, userId) {
  const rows = await all(env, `SELECT key, ends_at FROM entitlements WHERE user_id = ? AND status = 'active'`, userId);
  const t = now();
  return rows.filter(r => !r.ends_at || r.ends_at > t).map(r => r.key);
}
export async function hasAccess(env, user, key) {
  if (!user) return false;
  if (user.role === 'owner') return true;
  const r = await one(env, `SELECT ends_at FROM entitlements WHERE user_id = ? AND key = ? AND status = 'active'`, user.id, key);
  return !!r && (!r.ends_at || r.ends_at > now());
}
export async function grant(env, userId, key, { orderId = null, subscriptionId = null, endsAt = null } = {}) {
  await run(env, `INSERT INTO entitlements (id, user_id, key, order_id, subscription_id, ends_at, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
    ON CONFLICT (user_id, key) DO UPDATE SET status = 'active',
      ends_at = CASE WHEN excluded.ends_at IS NULL OR entitlements.ends_at IS NULL THEN NULL ELSE MAX(entitlements.ends_at, excluded.ends_at) END,
      order_id = COALESCE(excluded.order_id, entitlements.order_id),
      subscription_id = COALESCE(excluded.subscription_id, entitlements.subscription_id)`,
    uid('e_'), userId, key, orderId, subscriptionId, endsAt, now());
}
export const revokeBySubscription = (env, subId) => run(env, `UPDATE entitlements SET status = 'revoked' WHERE subscription_id = ?`, subId);
export const revokeByOrder = (env, orderId) => run(env, `UPDATE entitlements SET status = 'revoked' WHERE order_id = ?`, orderId);

// ---------- rate limiting (fixed window, per key) ----------
// One atomic statement, so a burst of parallel requests can't all slip under the limit.
export async function limited(env, key, max, windowMs) {
  const t = now();
  const r = await one(env, `INSERT INTO rate (key, count, window_start) VALUES (?, 1, ?)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN ? - rate.window_start > ? THEN 1 ELSE rate.count + 1 END,
      window_start = CASE WHEN ? - rate.window_start > ? THEN ? ELSE rate.window_start END
    RETURNING count`, key, t, t, windowMs, t, windowMs, t);
  return (r?.count || 0) > max;
}

// Webhook idempotency: true the first time an event id is seen.
export async function firstTime(env, id, provider) {
  try { await run(env, 'INSERT INTO webhook_events (id, provider, received_at) VALUES (?, ?, ?)', id, provider, now()); return true; }
  catch { return false; }
}
