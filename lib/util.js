// Small shared helpers for Pages Functions. No dependencies: everything runs on Cloudflare Workers' Web APIs.

export const now = () => Date.now();
export const uid = (prefix = '') => prefix + crypto.randomUUID().replace(/-/g, '').slice(0, 20);

export function randomToken(bytes = 32) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return b64url(b);
}
export function randomDigits(n = 6) {
  const b = crypto.getRandomValues(new Uint32Array(n));
  return Array.from(b, x => x % 10).join('');
}
export function b64url(bytes) {
  let s = '';
  bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const bin = atob(str);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
const enc = new TextEncoder();
export async function sha256(text) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return b64url(h);
}
async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function hmac(secret, text) {
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(text));
  return b64url(sig);
}
export async function hmacHex(secret, text) {
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(text));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Constant-time string compare.
export function safeEqual(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Signed, expiring values (for short-lived cookies and payment links). Format: base64url(json).sig
export async function sign(secret, obj) {
  const body = b64url(enc.encode(JSON.stringify(obj)));
  return body + '.' + await hmac(secret, body);
}
export async function unsign(secret, token, typ) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!safeEqual(sig, await hmac(secret, body))) return null;
  try {
    const obj = JSON.parse(new TextDecoder().decode(b64urlDecode(body)));
    if (obj.exp && obj.exp < Date.now()) return null;
    if (typ && obj.typ !== typ) return null; // a claim cookie can't be used as a payment link, and so on
    return obj;
  } catch { return null; }
}

// ---------- responses ----------
const SEC = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC, ...headers } });
}
export const ok = (data = {}) => json({ ok: true, ...data });
export const fail = (status, error, extra = {}) => json({ ok: false, error, ...extra }, status);
export function redirect(url, headers = {}) {
  const h = new Headers({ Location: url, ...SEC });
  for (const [k, v] of Object.entries(headers)) {
    if (Array.isArray(v)) v.forEach(x => h.append(k, x)); else h.set(k, v);
  }
  return new Response(null, { status: 302, headers: h });
}
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// ---------- cookies ----------
export function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(/;\s*/)) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return null;
}
export function cookie(name, value, { maxAge, sameSite = 'Lax', path = '/', httpOnly = true } = {}) {
  let c = `${name}=${encodeURIComponent(value)}; Path=${path}; Secure; SameSite=${sameSite}`;
  if (httpOnly) c += '; HttpOnly';
  if (maxAge !== undefined) c += `; Max-Age=${maxAge}`;
  return c;
}
export const clearCookie = (name, path = '/') => `${name}=; Path=${path}; Secure; HttpOnly; SameSite=Lax; Max-Age=0`;

// ---------- input ----------
export async function body(request) {
  const type = request.headers.get('Content-Type') || '';
  if (type.includes('application/json')) {
    const text = await request.text();
    if (text.length > 600_000) throw new HttpError(413, 'Too large');
    try { return JSON.parse(text || '{}'); } catch { throw new HttpError(400, 'Bad JSON'); }
  }
  if (type.includes('form')) return Object.fromEntries(await request.formData());
  return {};
}
export function cleanEmail(v) {
  const e = String(v || '').trim().toLowerCase();
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return null;
  return e;
}
// Australian-first phone normaliser to E.164. Accepts 04xx xxx xxx, +61 4xx…, and other +country numbers.
export function cleanPhone(v) {
  let p = String(v || '').replace(/[\s().-]/g, '');
  if (/^04\d{8}$/.test(p)) p = '+61' + p.slice(1);
  else if (/^614\d{8}$/.test(p)) p = '+' + p;
  if (!/^\+[1-9]\d{7,14}$/.test(p)) return null;
  return p;
}
export function str(v, max = 500) {
  return String(v ?? '').trim().slice(0, max);
}
// Only same-site relative paths may be used as "next" after sign-in (no open redirects).
export function safeNext(v, fallback = '/account/') {
  const s = String(v || '');
  // No control characters or spaces at all (browsers strip tabs, so "/\t/evil.com" would become "//evil.com").
  if (!s.startsWith('/') || s.startsWith('//') || s.includes('\\') || /[\x00-\x20\x7f]/.test(s)) return fallback;
  return s.slice(0, 300);
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Format cents for people: A$20, A$19.50
export function money(cents, currency = 'aud') {
  const sym = { aud: 'A$', usd: 'US$', nzd: 'NZ$', gbp: '£', eur: '€' }[currency] || currency.toUpperCase() + ' ';
  const v = cents / 100;
  return sym + (Number.isInteger(v) ? v.toString() : v.toFixed(2));
}
