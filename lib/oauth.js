// Sign in with Google and Sign in with Apple (OpenID Connect, authorisation-code flow with state and PKCE).
// The id_token comes straight from the provider's token endpoint over TLS, in exchange for a one-time code
// and our client secret, so it is trusted as is; we still check issuer, audience, expiry and nonce.
import { randomToken, sha256, b64url, b64urlDecode } from './util.js';

export const googleReady = env => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
export const appleReady = env => !!(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY);

export async function pkce() {
  const verifier = randomToken(48);
  return { verifier, challenge: await sha256(verifier) };
}

export function decodeJwt(jwt) {
  try { return JSON.parse(new TextDecoder().decode(b64urlDecode(jwt.split('.')[1]))); } catch { return null; }
}

function checkClaims(c, { iss, aud, nonce }) {
  if (!c) return 'bad token';
  if (!iss.includes(c.iss)) return 'wrong issuer';
  if (c.aud !== aud && !(Array.isArray(c.aud) && c.aud.includes(aud))) return 'wrong audience';
  if (!c.exp || c.exp * 1000 < Date.now()) return 'expired';
  if (nonce && c.nonce !== nonce) return 'nonce mismatch';
  return null;
}

// ---------- Google ----------
export function googleAuthUrl(env, { state, challenge, nonce }) {
  const p = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: `${env.SITE_URL}/api/auth/google/callback`, response_type: 'code',
    scope: 'openid email profile', state, nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
  });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
}
export async function googleExchange(env, { code, verifier, nonce }) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${env.SITE_URL}/api/auth/google/callback`, grant_type: 'authorization_code', code_verifier: verifier }),
  });
  if (!r.ok) throw new Error('Google sign-in failed');
  const c = decodeJwt((await r.json()).id_token);
  const err = checkClaims(c, { iss: ['https://accounts.google.com', 'accounts.google.com'], aud: env.GOOGLE_CLIENT_ID, nonce });
  if (err) throw new Error('Google: ' + err);
  if (!c.email_verified) throw new Error('Google: email not verified');
  return { sub: c.sub, email: String(c.email).toLowerCase(), name: c.name || c.given_name || '' };
}

// ---------- Apple ----------
export function appleAuthUrl(env, { state, nonce }) {
  const p = new URLSearchParams({
    client_id: env.APPLE_CLIENT_ID, redirect_uri: `${env.SITE_URL}/api/auth/apple/callback`, response_type: 'code',
    response_mode: 'form_post', scope: 'name email', state, nonce,
  });
  return 'https://appleid.apple.com/auth/authorize?' + p;
}
// Apple's client secret is a short JWT signed (ES256) with the .p8 key from Apple Developer.
async function appleClientSecret(env) {
  const pem = String(env.APPLE_PRIVATE_KEY).replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', b64urlDecode(pem.replace(/\+/g, '-').replace(/\//g, '_')), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = o => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const t = Math.floor(Date.now() / 1000);
  const head = enc({ alg: 'ES256', kid: env.APPLE_KEY_ID });
  const body = enc({ iss: env.APPLE_TEAM_ID, iat: t, exp: t + 300, aud: 'https://appleid.apple.com', sub: env.APPLE_CLIENT_ID });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64url(sig)}`;
}
export async function appleExchange(env, { code, nonce }) {
  const r = await fetch('https://appleid.apple.com/auth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: env.APPLE_CLIENT_ID, client_secret: await appleClientSecret(env), grant_type: 'authorization_code', redirect_uri: `${env.SITE_URL}/api/auth/apple/callback` }),
  });
  if (!r.ok) throw new Error('Apple sign-in failed');
  const c = decodeJwt((await r.json()).id_token);
  const err = checkClaims(c, { iss: ['https://appleid.apple.com'], aud: env.APPLE_CLIENT_ID, nonce });
  if (err) throw new Error('Apple: ' + err);
  const verified = c.email_verified === true || c.email_verified === 'true';
  return { sub: c.sub, email: verified && c.email ? String(c.email).toLowerCase() : null };
}
