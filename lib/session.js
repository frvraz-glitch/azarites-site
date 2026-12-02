// Sessions: a random token in an http-only, Secure, SameSite=Lax cookie; only its SHA-256 is stored.
import { getCookie, cookie, clearCookie, randomToken, sha256, now, unsign } from './util.js';
import { one, run, userById, grant } from './db.js';
import { fulfilClaim } from './fulfil.js';

const COOKIE = 'az_s';
const DAYS = 30;

export async function currentUser(env, request) {
  const token = getCookie(request, COOKIE);
  if (!token || token.length < 20) return null;
  const s = await one(env, 'SELECT user_id, expires_at FROM sessions WHERE id_hash = ?', await sha256(token));
  if (!s || s.expires_at < now()) return null;
  return userById(env, s.user_id);
}

// Starts a session and returns the Set-Cookie headers. Any membership the browser just paid for (the claim
// cookie, set on the thank-you page) is attached to this account here, whatever sign-in method was used.
export async function startSession(env, request, user) {
  const token = randomToken(32);
  await run(env, 'INSERT INTO sessions (id_hash, user_id, created_at, expires_at, ua) VALUES (?, ?, ?, ?, ?)',
    await sha256(token), user.id, now(), now() + DAYS * 864e5, (request.headers.get('User-Agent') || '').slice(0, 160));
  const cookies = [cookie(COOKIE, token, { maxAge: DAYS * 86400 })];
  const claim = await unsign(env.SESSION_SECRET, getCookie(request, 'az_claim'), 'claim');
  if (claim?.order) {
    await fulfilClaim(env, claim.order, user);
    cookies.push(clearCookie('az_claim'));
  }
  return cookies;
}

export async function endSession(env, request, everywhere = false) {
  const token = getCookie(request, COOKIE);
  if (token) {
    const h = await sha256(token);
    if (everywhere) {
      const s = await one(env, 'SELECT user_id FROM sessions WHERE id_hash = ?', h);
      if (s) await run(env, 'DELETE FROM sessions WHERE user_id = ?', s.user_id);
    } else await run(env, 'DELETE FROM sessions WHERE id_hash = ?', h);
  }
  return clearCookie(COOKIE);
}

export { grant };
