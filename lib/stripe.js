// Stripe through its REST API (no SDK needed on Workers). Checkout for every payment, Billing for memberships,
// the Customer Portal for cancelling and card changes, and signed webhooks.
import { hmacHex, safeEqual } from './util.js';

export const stripeReady = env => !!env.STRIPE_SECRET_KEY;

// Stripe wants application/x-www-form-urlencoded with bracket keys: line_items[0][price_data][currency]=aud
function form(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export async function stripe(env, method, path, params, idempotencyKey) {
  const headers = { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Stripe-Version': '2024-06-20' };
  let url = `https://api.stripe.com/v1/${path}`, bodyText;
  if (params && method === 'GET') url += '?' + form(params).toString();
  else if (params) { headers['Content-Type'] = 'application/x-www-form-urlencoded'; bodyText = form(params).toString(); }
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const r = await fetch(url, { method, headers, body: bodyText });
  const data = await r.json();
  if (!r.ok) {
    const e = new Error(data?.error?.message || 'Stripe error');
    e.status = r.status; e.stripe = data?.error;
    throw e;
  }
  return data;
}

// Verifies the Stripe-Signature header (t=…,v1=…) against the raw body, with a 5-minute tolerance.
export async function verifyWebhook(env, rawBody, header) {
  if (!header || !env.STRIPE_WEBHOOK_SECRET) return false;
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=')).filter(x => x.length === 2).map(([k, v]) => [k, v]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = await hmacHex(env.STRIPE_WEBHOOK_SECRET, `${t}.${rawBody}`);
  const sigs = header.split(',').filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  return sigs.some(s => safeEqual(s, expected));
}
