// azarites.com API: one router for the store, sign-in, the member app's data and the admin.
import {
  json, ok, fail, redirect, HttpError, body, cookie, clearCookie, getCookie, cleanEmail, cleanPhone, str, safeNext,
  sign, unsign, sha256, uid, now, money, esc, safeEqual,
} from '../../lib/util.js';
import { one, all, run, upsertUser, entitlements, hasAccess, grant, limited, firstTime, revokeByOrder } from '../../lib/db.js';
import { currentUser, startSession, endSession } from '../../lib/session.js';
import { sendLoginEmail } from '../../lib/login.js';
import { smsReady, sendSmsCode, checkSmsCode, emailReady, sendEmail, layout, kitTag } from '../../lib/notify.js';
import { googleReady, appleReady, pkce, googleAuthUrl, googleExchange, appleAuthUrl, appleExchange } from '../../lib/oauth.js';
import { stripe, stripeReady, verifyWebhook } from '../../lib/stripe.js';
import { paypalReady, createOrder, captureOrder } from '../../lib/paypal.js';
import { recordOrder, syncSubscription, fulfilClaim } from '../../lib/fulfil.js';
import { openSlots, holdSlot, bookingById, ics } from '../../lib/booking.js';
import { complete, aiReady, spentThisMonth } from '../../lib/ai.js';
import { can } from '../../lib/access.js';
import { runDaily, stopMail } from '../../lib/journey-mail.js';
import { PRODUCTS, SETTINGS, bySlug, grantsOf, priceOf, publicProduct } from '../../content/catalog.js';
import { COURSES } from '../../content/courses/index.js';
import { LETTERS } from '../../content/letters/index.js';
import { KNOWLEDGE } from '../../content/knowledge/index.js';

const routes = {};
const on = (method, path, fn) => { routes[`${method} ${path}`] = fn; };

export async function onRequest(ctx) {
  const { request, env } = ctx;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const key = `${request.method} ${path}`;
  const fn = routes[key];
  if (!fn) return fail(404, 'Not found');
  try {
    if (!env.SESSION_SECRET || String(env.SESSION_SECRET).length < 32) return fail(500, 'Server not configured (SESSION_SECRET)');
    // CSRF: state-changing requests must come from our own pages (webhooks and Apple's form post excepted).
    const exempt = ['/api/stripe/webhook', '/api/auth/apple/callback', '/api/cron/daily', '/api/email/stop'];
    if (request.method !== 'GET' && !exempt.includes(path)) {
      const origin = request.headers.get('Origin');
      if (!origin || origin !== url.origin) return fail(403, 'Bad origin');
    }
    const c = { request, env, url, ctx, user: undefined };
    c.me = async () => (c.user === undefined ? (c.user = await currentUser(env, request)) : c.user);
    c.ip = request.headers.get('CF-Connecting-IP') || 'local';
    return await fn(c);
  } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.message);
    console.error('[api]', key, e?.stack || e);
    // Stripe errors carry a status and a code (never the key), which makes a broken setup obvious at a glance.
    if (e?.stripe) return fail(502, `Payment couldn't start (Stripe ${e.status}${e.stripe.code ? ' ' + e.stripe.code : ''}). Please try again shortly.`);
    return fail(500, 'Something went wrong. Please try again.');
  }
}

const need = async c => { const u = await c.me(); if (!u) throw new HttpError(401, 'Sign in first'); return u; };
const needOwner = async c => { const u = await need(c); if (u.role !== 'owner') throw new HttpError(403, 'Owner only'); return u; };
const site = c => c.env.SITE_URL || c.url.origin;
const currency = c => (c.env.CURRENCY || 'aud').toLowerCase();
const meView = u => u && { id: u.id, email: u.email, phone: u.phone, name: u.name, role: u.role, google: !!u.google_sub, apple: !!u.apple_sub };
const safeSource = v => { try { const o = typeof v === 'string' ? JSON.parse(v) : v; if (!o || typeof o !== 'object') return null; const k = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref', 'referrer', 'landing']; return JSON.stringify(Object.fromEntries(k.filter(x => o[x]).map(x => [x, String(o[x]).slice(0, 120)]))); } catch { return null; } };

// ============ who am I ============
on('GET', '/api/me', async c => {
  const u = await c.me();
  return ok({ user: meView(u), access: u ? (u.role === 'owner' ? ['*'] : await entitlements(c.env, u.id)) : [] });
});
on('GET', '/api/auth/methods', async c => ok({ google: googleReady(c.env), apple: appleReady(c.env), email: emailReady(c.env), phone: smsReady(c.env) }));

// ============ sign in: email (link + code) ============
on('POST', '/api/auth/email/start', async c => {
  const b = await body(c.request);
  const email = cleanEmail(b.email);
  if (!email) throw new HttpError(400, 'Enter a valid email address.');
  if (await limited(c.env, 'em:' + email, 5, 3600e3) || await limited(c.env, 'emip:' + c.ip, 20, 3600e3)) throw new HttpError(429, 'Too many tries. Wait a little and try again.');
  if (!emailReady(c.env)) throw new HttpError(503, 'Email sign-in isn\'t switched on yet.');
  await sendLoginEmail(c.env, email, safeNext(b.next));
  return ok({ sent: true });
});
on('POST', '/api/auth/email/verify', async c => {
  const b = await body(c.request);
  const email = cleanEmail(b.email), code = str(b.code, 12).replace(/\D/g, '');
  if (!email || code.length !== 6) throw new HttpError(400, 'Enter the 6-digit code from the email.');
  if (await limited(c.env, 'emv:' + email, 8, 3600e3)) throw new HttpError(429, 'Too many tries. Ask for a new code in a little while.');
  const row = await one(c.env, `SELECT * FROM login_codes WHERE kind = 'email' AND target = ? AND used_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 1`, email, now());
  // Count the attempt first, in one atomic step, so parallel guesses can't share one count.
  const tick = row && await one(c.env, 'UPDATE login_codes SET attempts = attempts + 1 WHERE id = ? AND attempts < 5 RETURNING attempts', row.id);
  if (!row || !tick) throw new HttpError(400, 'That code has expired. Ask for a new one.');
  if (row.code_hash !== await sha256(email + ':' + code)) throw new HttpError(400, 'That code isn\'t right. Check the email and try again.');
  const used = await run(c.env, 'UPDATE login_codes SET used_at = ? WHERE id = ? AND used_at IS NULL', now(), row.id);
  if (!(used.meta?.changes > 0)) throw new HttpError(400, 'That code has already been used.');
  const user = await upsertUser(c.env, { email, source: safeSource(b.source) });
  return withCookies(json({ ok: true, next: safeNext(b.next) }), await startSession(c.env, c.request, user));
});
// Opening the link shows one button; the sign-in happens on the tap (a POST). Email scanners that open links
// can't use it up, and a forwarded or planted link shows whose account it opens before anything happens.
on('GET', '/api/auth/email/link', async c => {
  const t = c.url.searchParams.get('t') || '', next = safeNext(c.url.searchParams.get('next'));
  const row = await one(c.env, `SELECT target, used_at, expires_at FROM login_codes WHERE link_hash = ?`, await sha256(t));
  if (!row || row.used_at || row.expires_at < now()) return redirect('/signin/?expired=1&next=' + encodeURIComponent(next));
  const masked = row.target.replace(/^(.).*(@.*)$/, '$1•••$2');
  const page = `<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sign in · Azarites</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060607;color:#F2F0EC;font:17px/1.6 -apple-system,BlinkMacSystemFont,sans-serif}main{max-width:420px;padding:24px;text-align:center}p{color:#A2A7B0}button{font:600 16px/1 inherit;padding:16px 24px;min-height:52px;width:100%;background:#fff;color:#060607;border:0;cursor:pointer;margin-top:18px}</style></head>
<body><main><p style="letter-spacing:.28em;font:500 12px monospace">AZARITES</p><h1 style="font-size:26px;margin:12px 0">Sign in as ${esc(masked)}</h1><p>Tap to continue. If you didn't ask for this, close this page.</p>
<form method="post" action="/api/auth/email/link"><input type="hidden" name="t" value="${esc(t)}"><input type="hidden" name="next" value="${esc(next)}"><button>Continue to Azarites</button></form></main></body></html>`;
  return new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' } });
});
on('POST', '/api/auth/email/link', async c => {
  const f = await c.request.formData();
  const t = String(f.get('t') || ''), next = safeNext(f.get('next'));
  const row = await one(c.env, `SELECT * FROM login_codes WHERE link_hash = ?`, await sha256(t));
  if (!row || row.used_at || row.expires_at < now()) return redirect('/signin/?expired=1&next=' + encodeURIComponent(next));
  const used = await run(c.env, 'UPDATE login_codes SET used_at = ? WHERE id = ? AND used_at IS NULL', now(), row.id);
  if (!(used.meta?.changes > 0)) return redirect('/signin/?expired=1&next=' + encodeURIComponent(next));
  const user = await upsertUser(c.env, { email: row.target });
  return new Response(null, { status: 303, headers: [['Location', next], ['Cache-Control', 'no-store'], ...(await startSession(c.env, c.request, user)).map(v => ['Set-Cookie', v])] });
});

// ============ sign in: mobile (SMS code via Twilio Verify) ============
on('POST', '/api/auth/phone/start', async c => {
  const b = await body(c.request);
  const phone = cleanPhone(b.phone);
  if (!phone) throw new HttpError(400, 'Enter your mobile number, e.g. 0412 345 678.');
  if (!smsReady(c.env)) throw new HttpError(503, 'Mobile sign-in isn\'t switched on yet.');
  if (await limited(c.env, 'ph:' + phone, 4, 3600e3) || await limited(c.env, 'phip:' + c.ip, 10, 3600e3)) throw new HttpError(429, 'Too many texts. Wait a little and try again.');
  if (!await sendSmsCode(c.env, phone)) throw new HttpError(502, 'That number couldn\'t receive a text. Check it and try again.');
  return ok({ sent: true, phone });
});
on('POST', '/api/auth/phone/verify', async c => {
  const b = await body(c.request);
  const phone = cleanPhone(b.phone), code = str(b.code, 12).replace(/\D/g, '');
  if (!phone || code.length < 4) throw new HttpError(400, 'Enter the code from the text.');
  if (await limited(c.env, 'phv:' + phone, 8, 3600e3)) throw new HttpError(429, 'Too many tries. Ask for a new code in a little while.');
  if (!await checkSmsCode(c.env, phone, code)) throw new HttpError(400, 'That code isn\'t right or has expired.');
  const user = await upsertUser(c.env, { phone, source: safeSource(b.source) });
  return withCookies(json({ ok: true, next: safeNext(b.next) }), await startSession(c.env, c.request, user));
});

// ============ sign in: Google and Apple ============
async function oauthStart(c, provider) {
  const ready = provider === 'google' ? googleReady(c.env) : appleReady(c.env);
  if (!ready) return redirect('/signin/?unavailable=' + provider);
  const state = crypto.randomUUID(), nonce = crypto.randomUUID(), { verifier, challenge } = await pkce();
  const next = safeNext(c.url.searchParams.get('next'));
  const packed = await sign(c.env.SESSION_SECRET, { typ: 'oauth', state, nonce, verifier, next, exp: now() + 10 * 60e3 });
  // Apple posts back cross-site, so its state cookie needs SameSite=None.
  const ck = cookie('az_o', packed, { maxAge: 600, sameSite: provider === 'apple' ? 'None' : 'Lax' });
  const to = provider === 'google' ? googleAuthUrl(c.env, { state, challenge, nonce }) : appleAuthUrl(c.env, { state, nonce });
  return redirect(to, { 'Set-Cookie': ck });
}
on('GET', '/api/auth/google', c => oauthStart(c, 'google'));
on('GET', '/api/auth/apple', c => oauthStart(c, 'apple'));
on('GET', '/api/auth/google/callback', async c => {
  const st = await unsign(c.env.SESSION_SECRET, getCookie(c.request, 'az_o'), 'oauth');
  if (!st || st.state !== c.url.searchParams.get('state') || !c.url.searchParams.get('code')) return redirect('/signin/?failed=google');
  try {
    const g = await googleExchange(c.env, { code: c.url.searchParams.get('code'), verifier: st.verifier, nonce: st.nonce });
    const user = await upsertUser(c.env, { email: g.email, name: g.name, google_sub: g.sub });
    return redirect(st.next, { 'Set-Cookie': [...await startSession(c.env, c.request, user), clearCookie('az_o')] });
  } catch (e) { console.warn(e); return redirect('/signin/?failed=google'); }
});
on('POST', '/api/auth/apple/callback', async c => {
  const f = await c.request.formData();
  const st = await unsign(c.env.SESSION_SECRET, getCookie(c.request, 'az_o'), 'oauth');
  if (!st || st.state !== f.get('state') || !f.get('code')) return redirect('/signin/?failed=apple');
  try {
    const a = await appleExchange(c.env, { code: f.get('code'), nonce: st.nonce });
    let name = '';
    try { const u = JSON.parse(f.get('user') || '{}'); name = [u.name?.firstName, u.name?.lastName].filter(Boolean).join(' '); } catch {}
    const user = await upsertUser(c.env, { email: a.email, name, apple_sub: a.sub });
    return redirect(st.next, { 'Set-Cookie': [...await startSession(c.env, c.request, user), clearCookie('az_o')] });
  } catch (e) { console.warn(e); return redirect('/signin/?failed=apple'); }
});
on('POST', '/api/auth/signout', async c => {
  const b = await body(c.request);
  return json({ ok: true }, 200, { 'Set-Cookie': await endSession(c.env, c.request, !!b.everywhere) });
});

// ============ account ============
on('POST', '/api/account/profile', async c => {
  const u = await need(c), b = await body(c.request);
  await run(c.env, 'UPDATE users SET name = ? WHERE id = ?', str(b.name, 80) || null, u.id);
  return ok();
});
on('POST', '/api/account/delete', async c => {
  const u = await need(c), b = await body(c.request);
  if (b.confirm !== 'DELETE') throw new HttpError(400, 'Type DELETE to confirm.');
  if (u.role === 'owner') throw new HttpError(400, 'The owner account can\'t be deleted here.');
  // Cancel any live membership first, so nobody is charged for an account that no longer exists.
  const subs = await all(c.env, `SELECT id FROM subscriptions WHERE user_id = ? AND status IN ('active','trialing','past_due')`, u.id);
  if (stripeReady(c.env)) for (const s of subs) { try { await stripe(c.env, 'DELETE', `subscriptions/${s.id}`); } catch (e) { console.warn(e); } }
  await run(c.env, `DELETE FROM docs WHERE col = ? OR col LIKE ? OR (col = 'clients' AND id = ?) OR (col = 'wall' AND id = ?)`, `data/users/${u.id}`, `clients/${u.id}/%`, u.id, u.id);
  await run(c.env, 'UPDATE orders SET email = NULL WHERE user_id = ?', u.id); // keep the money record (tax law), drop the person
  await run(c.env, 'UPDATE bookings SET email = NULL WHERE user_id = ?', u.id);
  for (const t of ['sessions', 'entitlements', 'progress']) await run(c.env, `DELETE FROM ${t} WHERE user_id = ?`, u.id);
  await run(c.env, 'UPDATE subscriptions SET user_id = NULL WHERE user_id = ?', u.id);
  await run(c.env, 'DELETE FROM users WHERE id = ?', u.id);
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie('az_s') });
});
on('GET', '/api/account/library', async c => {
  const u = await need(c);
  const keys = u.role === 'owner' ? PRODUCTS.flatMap(grantsOf) : await entitlements(c.env, u.id);
  const owned = PRODUCTS.filter(p => grantsOf(p).some(k => keys.includes(k)) && p.type !== 'membership');
  const orders = await all(c.env, 'SELECT id, items, amount_cents, currency, status, provider, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', u.id);
  const subs = await all(c.env, 'SELECT id, product, status, current_period_end, cancel_at_period_end FROM subscriptions WHERE user_id = ? ORDER BY updated_at DESC', u.id);
  const bookings = await all(c.env, `SELECT id, product, start_at, end_at, status FROM bookings WHERE user_id = ? AND status = 'confirmed' ORDER BY start_at DESC LIMIT 20`, u.id);
  return ok({
    user: meView(u), access: keys, member: u.role === 'owner' || keys.includes('app'),
    products: owned.map(p => ({ ...publicProduct(p), files: (p.files || []).map((f, i) => ({ name: f.name, url: p.type === 'free' ? f.path : `/api/download?p=${p.slug}&i=${i}` })) })),
    orders: orders.map(o => ({ ...o, items: JSON.parse(o.items).map(s => bySlug(s)?.title || s), total: money(o.amount_cents, o.currency) })),
    subscriptions: subs.map(s => ({ ...s, title: bySlug(s.product)?.title || s.product })),
    bookings: bookings.map(b => ({ ...b, title: bySlug(b.product)?.title || b.product })),
    letters: LETTERS.map(({ body: _b, ...l }) => l),
  });
});
on('GET', '/api/account/ics', async c => {
  const u = await need(c), b = await bookingById(c.env, c.url.searchParams.get('id') || '');
  if (!b || b.user_id !== u.id) throw new HttpError(404, 'Not found');
  return new Response(ics({ id: b.id, start: b.start_at, end: b.end_at, title: bySlug(b.product)?.title || 'Azarites call', url: site(c) + '/account/' }), { headers: { 'Content-Type': 'text/calendar', 'Content-Disposition': 'attachment; filename="azarites-call.ics"', 'Cache-Control': 'no-store' } });
});

// ============ catalogue ============
on('GET', '/api/catalog', async c => ok({
  currency: currency(c),
  products: PRODUCTS.filter(p => p.status !== 'draft').map(publicProduct),
  payments: { stripe: stripeReady(c.env), paypal: paypalReady(c.env) },
}));

// ============ checkout ============
// Body: { product, price, bump, slot, provider: 'stripe'|'paypal', source, paylink }
on('POST', '/api/checkout', async c => {
  const b = await body(c.request), u = await c.me();
  if (await limited(c.env, 'co:' + c.ip, 30, 3600e3)) throw new HttpError(429, 'Too many attempts. Try again shortly.');
  const items = [];
  let mode = 'payment', bookingId = null, recurring = null, paylink = null;
  if (b.paylink) {
    paylink = await unsign(c.env.SESSION_SECRET, b.paylink, 'paylink');
    if (!paylink?.amount) throw new HttpError(400, 'This payment link has expired. Ask Aziel for a new one.');
    items.push({ slug: 'paylink', name: paylink.note || 'Azarites payment', amount: paylink.amount });
  } else {
    const p = bySlug(b.product);
    if (!p || p.status !== 'live' || p.type === 'free') throw new HttpError(400, 'That isn\'t for sale right now.');
    const pr = priceOf(p, b.price);
    if (!pr || !pr.amount) throw new HttpError(400, 'That price isn\'t set yet.');
    items.push({ slug: p.slug, name: p.title, amount: pr.amount, interval: pr.interval });
    if (pr.interval) { mode = 'subscription'; recurring = pr.interval; }
    if (p.type === 'call') {
      const start = Number(b.slot);
      if (!start) throw new HttpError(400, 'Pick a time first.');
      bookingId = await holdSlot(c.env, p, start, { userId: u?.id, email: u?.email });
      if (!bookingId) throw new HttpError(409, 'That time was just taken. Pick another.');
    }
    // Order bump: one extra product, one-time only (a membership bump becomes its own checkout after).
    if (b.bump && p.bump === b.bump) {
      const bp = bySlug(p.bump), bpr = bp && priceOf(bp);
      if (bp && bp.status === 'live' && bpr?.amount && !bpr.interval && mode === 'payment') items.push({ slug: bp.slug, name: bp.title, amount: bpr.amount });
    }
  }
  const source = safeSource(b.source);
  const cur = currency(c);
  // The paying browser gets a private random cookie; its hash rides with the payment. Only that browser can later
  // claim the order or accept the one-click offer (a leaked checkout link alone is worth nothing).
  const buyNonce = getCookie(c.request, 'az_buy') || crypto.randomUUID() + crypto.randomUUID();
  const buyCookie = cookie('az_buy', buyNonce, { maxAge: 2 * 86400 });
  const meta = { items: items.map(i => i.slug).join(','), user_id: u?.id || '', booking_id: bookingId || '', source: (source || '').slice(0, 400), product: items[0].slug, buyer: await sha256(buyNonce) };

  if (b.provider === 'paypal') {
    if (mode !== 'payment') throw new HttpError(400, 'Memberships are paid by card, Apple Pay or Google Pay.');
    if (!paypalReady(c.env)) throw new HttpError(503, 'PayPal isn\'t switched on yet.');
    const ref = uid('pp_');
    const order = await createOrder(c.env, {
      items, currency: cur, requestId: ref, customId: ref,
      returnUrl: `${site(c)}/api/paypal/return`, cancelUrl: `${site(c)}${b.paylink ? '/pay/' : `/shop/${items[0].slug}`}?cancelled=1`,
    });
    const packed = await sign(c.env.SESSION_SECRET, { typ: 'pp', ...meta, paypalOrder: order.id, currency: cur, amount: items.reduce((s, i) => s + i.amount, 0), exp: now() + 3 * 3600e3 });
    if (bookingId) await run(c.env, 'UPDATE bookings SET hold_expires = ? WHERE id = ?', now() + 31 * 60e3, bookingId);
    return withCookies(json({ ok: true, url: order.approveUrl }), [cookie('az_pp', packed, { maxAge: 3 * 3600 }), buyCookie]);
  }

  if (!stripeReady(c.env)) throw new HttpError(503, 'Card payments aren\'t switched on yet.');
  const first = bySlug(items[0].slug);
  const params = {
    mode,
    success_url: `${site(c)}/checkout/success/?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site(c)}${b.paylink ? '/pay/?t=' + encodeURIComponent(b.paylink) : `/shop/${items[0].slug}`}`,
    allow_promotion_codes: 'true',
    billing_address_collection: 'auto',
    client_reference_id: u?.id || undefined,
    metadata: meta,
    line_items: Object.fromEntries(items.map((i, n) => [n, {
      quantity: 1,
      price_data: { currency: cur, unit_amount: i.amount, product_data: { name: i.name }, ...(i.interval ? { recurring: { interval: i.interval } } : {}) },
    }])),
    // Stripe's Managed Payments (Stripe as seller of record) is on by default for new accounts and needs a tax code
    // on every product. Off unless MANAGED_PAYMENTS = "1" is set, so Aziel stays the seller and pays standard fees.
    managed_payments: { enabled: c.env.MANAGED_PAYMENTS === '1' ? 'true' : 'false' },
  };
  if (c.env.STRIPE_TAX === '1') params.automatic_tax = { enabled: 'true' };
  if (u?.stripe_customer_id) {
    params.customer = u.stripe_customer_id;
    if (c.env.STRIPE_TAX === '1') params.customer_update = { address: 'auto', name: 'auto' };
  } else if (u?.email) params.customer_email = u.email;
  if (mode === 'payment') {
    params.customer_creation = u?.stripe_customer_id ? undefined : 'always';
    params.invoice_creation = { enabled: 'true' };
    // Save the card for a one-click upsell on the thank-you page (only when there is one).
    if (first?.upsell) params.payment_intent_data = { setup_future_usage: 'off_session', metadata: meta };
    else params.payment_intent_data = { metadata: meta };
  } else {
    params.subscription_data = { metadata: { product: items[0].slug, user_id: u?.id || '', buyer: meta.buyer } };
  }
  if (bookingId) params.expires_at = Math.floor((now() + 31 * 60e3) / 1000); // Stripe's minimum is 30 minutes
  const s = await stripe(c.env, 'POST', 'checkout/sessions', params, 'co-' + uid());
  if (bookingId) await run(c.env, 'UPDATE bookings SET hold_expires = ? WHERE id = ?', now() + 31 * 60e3, bookingId);
  return withCookies(json({ ok: true, url: s.url }), buyCookie);
});

// Fulfil a Stripe Checkout Session (from the webhook or from the thank-you page, whichever lands first).
async function fulfilStripeSession(env, s) {
  if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return null;
  const m = s.metadata || {};
  let periodEnd = null, subId = typeof s.subscription === 'string' ? s.subscription : s.subscription?.id || null;
  if (subId) {
    const sub = await stripe(env, 'GET', `subscriptions/${subId}`);
    await syncSubscription(env, sub);
    periodEnd = (sub.current_period_end || sub.items?.data?.[0]?.current_period_end || 0) * 1000;
  }
  const res = await recordOrder(env, {
    provider: 'stripe', ref: s.id, email: s.customer_details?.email || s.customer_email || null,
    userId: m.user_id || null, items: (m.items || '').split(',').filter(Boolean), amount: s.amount_total || 0, currency: s.currency || 'aud',
    source: m.source || null, bookingId: m.booking_id || null, subscriptionId: subId, periodEnd, buyer: m.buyer || null,
    customerId: typeof s.customer === 'string' ? s.customer : s.customer?.id,
  });
  if (subId && res.user) await run(env, 'UPDATE subscriptions SET user_id = COALESCE(user_id, ?) WHERE id = ?', res.user.id, subId);
  return res.order;
}

// Is this request from the browser that paid? (the az_buy cookie set at checkout, compared by hash)
const isBuyer = async (c, order) => { const n = getCookie(c.request, 'az_buy'); return !!(n && order?.buyer && order.buyer === await sha256(n)); };

on('GET', '/api/checkout/confirm', async c => {
  const id = c.url.searchParams.get('session_id') || '', pp = c.url.searchParams.get('order') || '';
  let order = null;
  if (id.startsWith('cs_') && stripeReady(c.env)) {
    const s = await stripe(c.env, 'GET', `checkout/sessions/${encodeURIComponent(id)}`);
    order = await fulfilStripeSession(c.env, s);
    if (!order) return ok({ status: 'processing' });
  } else if (pp) {
    order = await one(c.env, 'SELECT * FROM orders WHERE id = ?', pp);
  }
  if (!order) throw new HttpError(404, 'That order couldn\'t be found.');
  const items = JSON.parse(order.items).map(bySlug).filter(Boolean);
  const member = items.some(p => grantsOf(p).includes('app'));
  const base = { ok: true, status: 'paid', member, items: items.map(p => ({ slug: p.slug, title: p.title, type: p.type })) };
  // Anyone else holding this link sees only that it's paid. Nothing to claim, no email, no offer.
  if (!await isBuyer(c, order)) return ok({ ...base, signedIn: false, email: null, upsell: null, foreign: true });
  const u = await c.me();
  const headers = {};
  if (!u && !order.claimed_at) headers['Set-Cookie'] = cookie('az_claim', await sign(c.env.SESSION_SECRET, { typ: 'claim', order: order.id, exp: now() + 864e5 }), { maxAge: 86400 });
  else if (u && !order.claimed_at) await fulfilClaim(c.env, order.id, u);
  const owns = u ? await entitlements(c.env, u.id) : [];
  const first = items[0], up = first?.upsell ? bySlug(first.upsell) : null;
  return json({
    ...base, signedIn: !!u,
    email: order.email ? order.email.replace(/^(.).*(@.*)$/, '$1•••$2') : null,
    upsell: up && up.status === 'live' && !grantsOf(up).every(k => owns.includes(k)) && !items.some(i => i.slug === up.slug) ? { ...publicProduct(up), oneClick: !priceOf(up)?.interval && order.provider === 'stripe' } : null,
  }, 200, headers);
});

// One-click upsell: charge the card saved at checkout for a one-time product. Only the browser that paid, within an hour.
on('POST', '/api/upsell', async c => {
  const b = await body(c.request);
  const s = await stripe(c.env, 'GET', `checkout/sessions/${encodeURIComponent(str(b.session_id, 200))}`, { 'expand[]': 'payment_intent' });
  const n = getCookie(c.request, 'az_buy');
  if (!n || !s.metadata?.buyer || s.metadata.buyer !== await sha256(n)) throw new HttpError(403, 'This offer is only for the browser that paid.');
  if (s.payment_status !== 'paid' || Date.now() / 1000 - s.created > 3600) throw new HttpError(400, 'This offer has expired.');
  const firstP = bySlug((s.metadata?.items || '').split(',')[0]);
  const up = firstP?.upsell ? bySlug(firstP.upsell) : null, pr = up && priceOf(up);
  if (!up || up.status !== 'live' || !pr?.amount || pr.interval) throw new HttpError(400, 'No offer here.');
  const pi = s.payment_intent;
  const customer = typeof s.customer === 'string' ? s.customer : s.customer?.id;
  if (!pi?.payment_method || !customer) throw new HttpError(400, 'Use the normal checkout for this one.');
  let charge;
  try {
    charge = await stripe(c.env, 'POST', 'payment_intents', {
      amount: pr.amount, currency: s.currency, customer, payment_method: typeof pi.payment_method === 'string' ? pi.payment_method : pi.payment_method.id,
      off_session: 'true', confirm: 'true', automatic_payment_methods: { enabled: 'true', allow_redirects: 'never' },
      description: up.title, metadata: { items: up.slug, user_id: s.metadata?.user_id || '', source: s.metadata?.source || '', buyer: s.metadata.buyer },
    }, 'up-' + s.id);
  } catch (e) { console.warn('[upsell]', e.message); throw new HttpError(402, 'Your bank wants to confirm this one. Use the normal checkout instead.'); }
  if (charge.status !== 'succeeded') throw new HttpError(402, 'Your bank wants to confirm this one. Use the normal checkout instead.');
  await recordOrder(c.env, { provider: 'stripe', ref: charge.id, email: s.customer_details?.email, userId: s.metadata?.user_id || null, items: [up.slug], amount: pr.amount, currency: s.currency, source: s.metadata?.source, buyer: s.metadata.buyer });
  return ok({ title: up.title });
});

// PayPal sends the buyer back here after approving. Checked: the order is the one this browser started, it was
// captured in full, in our currency, for the catalogue amount.
on('GET', '/api/paypal/return', async c => {
  const token = c.url.searchParams.get('token') || '';
  const meta = await unsign(c.env.SESSION_SECRET, getCookie(c.request, 'az_pp'), 'pp');
  if (!token || !meta || meta.paypalOrder !== token) return redirect('/shop/?paypal=expired');
  let cap;
  try { cap = await captureOrder(c.env, token); } catch (e) { console.warn('[paypal]', e.message); return redirect('/shop/?paypal=failed', { 'Set-Cookie': clearCookie('az_pp') }); }
  const capture = cap.purchase_units?.[0]?.payments?.captures?.[0];
  const amount = Math.round(Number(capture?.amount?.value || 0) * 100), currencyCode = String(capture?.amount?.currency_code || '').toLowerCase();
  if (cap.status !== 'COMPLETED' || capture?.status !== 'COMPLETED' || amount !== meta.amount || currencyCode !== meta.currency) {
    console.error('[paypal] check failed', cap.status, capture?.status, amount, meta.amount, currencyCode);
    return redirect('/shop/?paypal=failed', { 'Set-Cookie': clearCookie('az_pp') });
  }
  const { order } = await recordOrder(c.env, {
    provider: 'paypal', ref: cap.id, email: cap.payer?.email_address?.toLowerCase() || null, userId: meta.user_id || null,
    items: meta.items.split(',').filter(Boolean), amount, currency: currencyCode, source: meta.source || null, bookingId: meta.booking_id || null, buyer: meta.buyer,
  });
  return redirect(`/checkout/success/?order=${order.id}`, { 'Set-Cookie': clearCookie('az_pp') });
});

// ============ Stripe webhook ============
on('POST', '/api/stripe/webhook', async c => {
  const raw = await c.request.text();
  if (!await verifyWebhook(c.env, raw, c.request.headers.get('Stripe-Signature'))) return fail(400, 'Bad signature');
  const ev = JSON.parse(raw);
  if (!await firstTime(c.env, ev.id, 'stripe')) return ok({ duplicate: true });
  const o = ev.data?.object || {};
  try {
    switch (ev.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        await fulfilStripeSession(c.env, o); break;
      case 'checkout.session.expired':
        if (o.metadata?.booking_id) await run(c.env, `UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'held'`, o.metadata.booking_id);
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await syncSubscription(c.env, o); break;
      case 'invoice.payment_failed': {
        const email = o.customer_email;
        if (email) await sendEmail(c.env, { to: email, subject: 'Your Azarites payment didn\'t go through', html: layout({ title: 'Your payment didn\'t go through', intro: 'Your card was declined for your Azarites membership. Your access stays open for a few days while we retry. You can update your card in your account.', button: 'Update my card', url: `${c.env.SITE_URL}/account/#billing` }) });
        break;
      }
      case 'charge.refunded': {
        const pi = o.payment_intent;
        if (pi) {
          const sessions = await stripe(c.env, 'GET', 'checkout/sessions', { payment_intent: pi, limit: 1 });
          const ref = sessions.data?.[0]?.id || pi;
          const ord = await one(c.env, 'SELECT id FROM orders WHERE provider_ref = ?', ref);
          if (ord && o.refunded) { await run(c.env, `UPDATE orders SET status = 'refunded' WHERE id = ?`, ord.id); await revokeByOrder(c.env, ord.id); }
        }
        break;
      }
    }
  } catch (e) {
    // Let Stripe retry: forget the event id so the retry is processed.
    await run(c.env, 'DELETE FROM webhook_events WHERE id = ?', ev.id);
    throw e;
  }
  return ok();
});

// ============ billing portal (cancel in one click, change card) ============
on('POST', '/api/billing/portal', async c => {
  const u = await need(c);
  if (!u.stripe_customer_id) throw new HttpError(400, 'There\'s no card on file for this account.');
  const s = await stripe(c.env, 'POST', 'billing_portal/sessions', { customer: u.stripe_customer_id, return_url: `${site(c)}/account/` });
  return ok({ url: s.url });
});

// ============ free products (lead magnets), waitlists, applications ============
on('POST', '/api/free', async c => {
  const b = await body(c.request), p = bySlug(b.product);
  const u = await c.me();
  const email = u?.email || cleanEmail(b.email);
  if (!p || p.type !== 'free' || p.status !== 'live') throw new HttpError(400, 'That isn\'t available.');
  if (!email) throw new HttpError(400, 'Enter a valid email address.');
  if (await limited(c.env, 'free:' + c.ip, 20, 3600e3)) throw new HttpError(429, 'Too many requests. Try again shortly.');
  const source = safeSource(b.source);
  await run(c.env, 'INSERT INTO leads (email, magnet, source, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', email, p.slug, source, now());
  c.ctx.waitUntil((async () => {
    await kitTag(c.env, email, [p.kitTag || `lead: ${p.slug}`, 'lead'], str(b.name, 60));
    const links = (p.files || []).map(f => `<a href="${site(c)}${f.path}" style="color:#fff">${f.name}</a>`).join('<br>');
    await sendEmail(c.env, { to: email, subject: `Your ${p.title}`, html: layout({ title: p.title, intro: `Here it is, free. Save it somewhere you'll see it.<br><br>${links}`, after: 'You\'ll also get the Azarites Letter. One click to leave, any time.' }), text: `${p.title}: ${(p.files || []).map(f => site(c) + f.path).join(' ')}` });
  })());
  return ok({ files: (p.files || []).map(f => ({ name: f.name, url: f.path })), upsell: p.upsell ? publicProduct(bySlug(p.upsell)) : null });
});
on('POST', '/api/waitlist', async c => {
  const b = await body(c.request), p = bySlug(b.product), email = cleanEmail(b.email) || (await c.me())?.email;
  if (!p || p.status !== 'waitlist') throw new HttpError(400, 'That waitlist isn\'t open.');
  if (!email) throw new HttpError(400, 'Enter a valid email address.');
  if (await limited(c.env, 'wl:' + c.ip, 20, 3600e3)) throw new HttpError(429, 'Too many requests.');
  await run(c.env, 'INSERT INTO waitlist (email, product, source, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', email, p.slug, safeSource(b.source), now());
  c.ctx.waitUntil(kitTag(c.env, email, [`waitlist: ${p.slug}`]));
  return ok();
});
on('POST', '/api/apply', async c => {
  const b = await body(c.request), p = bySlug(b.product), email = cleanEmail(b.email);
  if (!p || p.status !== 'apply') throw new HttpError(400, 'Applications aren\'t open for that.');
  if (!email) throw new HttpError(400, 'Enter a valid email address.');
  if (await limited(c.env, 'ap:' + c.ip, 5, 3600e3)) throw new HttpError(429, 'Too many requests.');
  const answers = (p.questions || []).map((q, i) => ({ q, a: str(b.answers?.[i], 1500) }));
  await run(c.env, 'INSERT INTO applications (id, product, email, name, answers, created_at) VALUES (?, ?, ?, ?, ?, ?)', uid('a_'), p.slug, email, str(b.name, 80), JSON.stringify(answers), now());
  if (c.env.OWNER_EMAIL) c.ctx.waitUntil(sendEmail(c.env, { to: c.env.OWNER_EMAIL, subject: `New application: ${p.title}`, html: layout({ title: `New application: ${p.title}`, intro: `${str(b.name, 80) || 'Someone'} applied. Read it in the admin.`, button: 'Open admin', url: `${c.env.SITE_URL}/admin/#applications` }) }));
  return ok();
});

// ============ booking ============
on('GET', '/api/slots', async c => {
  const p = bySlug(c.url.searchParams.get('product'));
  if (!p || p.type !== 'call') throw new HttpError(404, 'Not found');
  return ok(await openSlots(c.env, p));
});

// ============ paid downloads (R2) ============
on('GET', '/api/download', async c => {
  const u = await need(c), p = bySlug(c.url.searchParams.get('p')), i = Number(c.url.searchParams.get('i') || 0);
  const f = p?.files?.[i];
  if (!f?.key) throw new HttpError(404, 'Not found');
  if (!(await hasAccess(c.env, u, p.slug))) throw new HttpError(403, 'This isn\'t in your library.');
  const obj = await c.env.FILES?.get(f.key);
  if (!obj) throw new HttpError(404, 'File missing. Let us know.');
  return new Response(obj.body, { headers: { 'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream', 'Content-Disposition': `attachment; filename="${f.key.split('/').pop()}"`, 'Cache-Control': 'private, no-store' } });
});

// ============ courses ============
on('GET', '/api/course', async c => {
  const u = await need(c), slug = c.url.searchParams.get('c') || '';
  const course = COURSES[slug], p = PRODUCTS.find(x => x.course === slug);
  if (!course || !p) throw new HttpError(404, 'Not found');
  const free = p.prices?.[0]?.amount === 0;
  if (!(await hasAccess(c.env, u, p.slug)) && !(free && await hasAccess(c.env, u, 'app'))) throw new HttpError(403, 'This course isn\'t in your library.');
  const done = await all(c.env, 'SELECT lesson FROM progress WHERE user_id = ? AND course = ?', u.id, slug);
  return ok({ course, done: done.map(d => d.lesson) });
});
on('POST', '/api/course/progress', async c => {
  const u = await need(c), b = await body(c.request);
  const course = COURSES[b.course];
  if (!course?.sections.some(s => s.lessons.some(l => l.id === b.lesson))) throw new HttpError(400, 'Unknown lesson');
  if (b.done) await run(c.env, 'INSERT INTO progress (user_id, course, lesson, done_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', u.id, b.course, b.lesson, now());
  else await run(c.env, 'DELETE FROM progress WHERE user_id = ? AND course = ? AND lesson = ?', u.id, b.course, b.lesson);
  return ok();
});

// ============ the Letter ============
on('GET', '/api/letter', async c => ok({ issues: LETTERS.map(({ body: _b, ...l }) => l) }));
on('GET', '/api/letter/issue', async c => {
  const l = LETTERS.find(x => x.id === c.url.searchParams.get('id'));
  if (!l) throw new HttpError(404, 'Not found');
  if (l.paid && !(await hasAccess(c.env, await c.me(), 'letter'))) return ok({ issue: { ...l, body: null }, locked: true });
  return ok({ issue: l });
});

// ============ member emails (RITES 30 eve and nudges) ============
// Called once a morning by the azarites-cron Worker: Authorization: Bearer <CRON_SECRET>. ?dry=1 plans without sending.
on('POST', '/api/cron/daily', async c => {
  const auth = c.request.headers.get('Authorization') || '';
  if (!c.env.CRON_SECRET || !safeEqual(auth, 'Bearer ' + c.env.CRON_SECRET)) throw new HttpError(404, 'Not found');
  return ok(await runDaily(c.env, { dry: c.url.searchParams.get('dry') === '1' }));
});
// Stop RITES 30 reminders. GET shows a confirm page (mail scanners open links); POST stops (also one-click unsubscribe).
const stopPage = (title, body, form = '') => new Response(`<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · Azarites</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060607;color:#F2F0EC;font:17px/1.6 -apple-system,BlinkMacSystemFont,sans-serif}main{max-width:420px;padding:24px;text-align:center}p{color:#A2A7B0}a{color:#fff}button{font:600 16px/1 inherit;padding:16px 24px;min-height:52px;width:100%;background:#fff;color:#060607;border:0;cursor:pointer;margin-top:18px}</style></head>
<body><main><p style="letter-spacing:.28em;font:500 12px monospace">AZARITES</p><h1 style="font-size:26px;margin:12px 0">${title}</h1><p>${body}</p>${form}</main></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' } });
on('GET', '/api/email/stop', async c => {
  const t = c.url.searchParams.get('t') || '';
  if (!(await unsign(c.env.SESSION_SECRET, t, 'stop'))) return stopPage('Link not valid', 'This link has expired or was changed. Email rites@azarites.com to stop the reminders.');
  return stopPage('Stop RITES 30 reminders?', 'You won\'t get the "tomorrow is day 1" or "pick it up today" emails. Sign-in codes and receipts still come.',
    `<form method="post" action="/api/email/stop"><input type="hidden" name="t" value="${esc(t)}"><button>Stop reminders</button></form><p style="margin-top:18px"><a href="/app/">Back to the app</a></p>`);
});
on('POST', '/api/email/stop', async c => {
  const f = await c.request.formData().catch(() => null);
  const t = String(f?.get('t') || c.url.searchParams.get('t') || '');
  const v = await unsign(c.env.SESSION_SECRET, t, 'stop');
  if (!v?.uid) return stopPage('Link not valid', 'This link has expired or was changed. Email rites@azarites.com to stop the reminders.');
  await stopMail(c.env, v.uid);
  return stopPage('Reminders stopped', 'You won\'t get RITES 30 reminder emails again. The app is still yours, any time.', '<p style="margin-top:18px"><a href="/app/">Open the app</a></p>');
});

// ============ AI ============
on('POST', '/api/ai/sample', async c => {
  const u = await need(c);
  if (!(await hasAccess(c.env, u, 'app'))) throw new HttpError(403, 'Members only');
  const b = await body(c.request);
  try { return ok({ text: await complete(c.env, u, { messages: b.messages, maxTokens: 1500 }) }); }
  catch (e) { if (!e.code) throw e; return fail(e.code === 'rate_limited' || e.code === 'budget' ? 429 : 503, e.message, { code: e.code }); }
});
on('POST', '/api/ai/chat', async c => {
  const u = await need(c), b = await body(c.request);
  const k = KNOWLEDGE[b.ai];
  if (!k || !(await hasAccess(c.env, u, 'ai:' + b.ai))) throw new HttpError(403, 'This AI isn\'t in your library.');
  try { return ok({ text: await complete(c.env, u, { system: k.system, messages: b.messages }) }); }
  catch (e) { if (!e.code) throw e; return fail(e.code === 'rate_limited' || e.code === 'budget' ? 429 : 503, e.message, { code: e.code }); }
});

// ============ member app documents ============
// Body: { col, id? } for reads; { col, id, data, merge? } for writes. Every call passes lib/access.js.
const MAX_DOC = 256 * 1024;
async function appUser(c) {
  const u = await need(c);
  if (!(await hasAccess(c.env, u, 'app'))) throw new HttpError(403, 'Members only');
  return u;
}
on('POST', '/api/db/get', async c => {
  const u = await appUser(c), b = await body(c.request);
  if (!can(u, 'read', b.col, b.id ?? null)) throw new HttpError(403, 'Not allowed');
  if (b.id != null) {
    const r = await one(c.env, 'SELECT data, updated_at FROM docs WHERE col = ? AND id = ?', b.col, b.id);
    return ok({ doc: r ? { id: b.id, data: JSON.parse(r.data), at: r.updated_at } : null });
  }
  const rows = (await all(c.env, 'SELECT id, data, updated_at FROM docs WHERE col = ? ORDER BY updated_at DESC LIMIT 1000', b.col)).reverse(); // newest 1,000, oldest first
  // A client reading the clients collection only ever sees their own summary.
  const vis = b.col === 'clients' && u.role !== 'owner' ? rows.filter(r => r.id === u.id) : rows;
  return ok({ docs: vis.map(r => ({ id: r.id, data: JSON.parse(r.data), at: r.updated_at })), stamp: Math.max(0, ...vis.map(r => r.updated_at)) });
});
on('POST', '/api/db/set', async c => {
  const u = await appUser(c), b = await body(c.request);
  const id = b.id || uid();
  if (!can(u, 'write', b.col, id)) throw new HttpError(403, 'Not allowed');
  let data = b.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Bad document');
  if (b.merge) {
    const cur = await one(c.env, 'SELECT data FROM docs WHERE col = ? AND id = ?', b.col, id);
    if (!cur) return fail(404, 'No such document', { code: 'invalid_argument' });
    data = { ...JSON.parse(cur.data), ...data };
  }
  const text = JSON.stringify(data);
  if (text.length > MAX_DOC) return fail(413, 'Too large', { code: 'invalid_argument' });
  await run(c.env, 'INSERT INTO docs (col, id, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (col, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at', b.col, id, text, now());
  return ok({ id });
});
on('POST', '/api/db/delete', async c => {
  const u = await appUser(c), b = await body(c.request);
  if (!can(u, 'write', b.col, b.id)) throw new HttpError(403, 'Not allowed');
  await run(c.env, 'DELETE FROM docs WHERE col = ? AND id = ?', b.col, b.id);
  return ok();
});

// ============ payment links (any amount, no product) ============
on('GET', '/api/paylink', async c => {
  const p = await unsign(c.env.SESSION_SECRET, c.url.searchParams.get('t'), 'paylink');
  if (!p?.amount) throw new HttpError(400, 'This payment link has expired.');
  return ok({ amount: p.amount, note: p.note, display: money(p.amount, currency(c)) });
});

// ============ admin ============
on('GET', '/api/admin/overview', async c => {
  await needOwner(c);
  const since = now() - 30 * 864e5;
  const orders = await all(c.env, 'SELECT o.*, u.email AS uemail FROM orders o LEFT JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 200');
  const members = await all(c.env, `SELECT u.id, u.email, u.phone, u.name, u.source, u.created_at, e.ends_at FROM entitlements e JOIN users u ON u.id = e.user_id WHERE e.key = 'app' AND e.status = 'active' AND (e.ends_at IS NULL OR e.ends_at > ?) ORDER BY u.created_at DESC`, now());
  const bySource = {};
  for (const o of orders.filter(o => o.status === 'paid' && o.created_at > since)) {
    let s = 'direct'; try { const j = JSON.parse(o.source || '{}'); s = j.utm_source || j.ref || (j.referrer ? new URL(j.referrer).hostname : 'direct'); } catch {}
    (bySource[s] ||= { orders: 0, cents: 0 }); bySource[s].orders++; bySource[s].cents += o.amount_cents;
  }
  const leadsBySource = await all(c.env, `SELECT COALESCE(json_extract(source, '$.utm_source'), 'direct') AS src, COUNT(*) AS n FROM leads WHERE created_at > ? GROUP BY src ORDER BY n DESC`, since);
  return ok({
    revenue30: orders.filter(o => o.status === 'paid' && o.created_at > since).reduce((s, o) => s + o.amount_cents, 0),
    currency: currency(c),
    orders: orders.map(o => ({ ...o, items: JSON.parse(o.items).map(s => bySlug(s)?.title || s), email: o.email || o.uemail })),
    members, bySource, leadsBySource,
    leads: await all(c.env, 'SELECT * FROM leads ORDER BY created_at DESC LIMIT 200'),
    waitlist: await all(c.env, 'SELECT * FROM waitlist ORDER BY created_at DESC LIMIT 300'),
    applications: (await all(c.env, 'SELECT * FROM applications ORDER BY created_at DESC LIMIT 100')).map(a => ({ ...a, answers: JSON.parse(a.answers) })),
    bookings: await all(c.env, `SELECT * FROM bookings WHERE status = 'confirmed' AND start_at > ? ORDER BY start_at LIMIT 100`, now() - 864e5),
    ai: aiReady(c.env) ? await spentThisMonth(c.env) : null,
    toConfirm: PRODUCTS.filter(p => p.review || (p.prices || []).some(x => x.confirm)).map(p => ({ slug: p.slug, title: p.title, status: p.status, review: !!p.review, prices: p.prices })),
    setup: { stripe: stripeReady(c.env), paypal: paypalReady(c.env), email: emailReady(c.env), sms: smsReady(c.env), google: googleReady(c.env), apple: appleReady(c.env), ai: aiReady(c.env), kit: !!c.env.KIT_API_KEY, files: !!c.env.FILES },
  });
});
on('POST', '/api/admin/grant', async c => {
  await needOwner(c);
  const b = await body(c.request), email = cleanEmail(b.email);
  if (!email || !str(b.key, 60)) throw new HttpError(400, 'Email and access key needed');
  const u = await upsertUser(c.env, { email });
  await grant(c.env, u.id, str(b.key, 60), { endsAt: b.days ? now() + Number(b.days) * 864e5 : null });
  return ok();
});
on('POST', '/api/admin/revoke', async c => {
  await needOwner(c);
  const b = await body(c.request), email = cleanEmail(b.email);
  const u = email && await one(c.env, 'SELECT id FROM users WHERE email = ?', email);
  if (!u) throw new HttpError(404, 'No account with that email');
  await run(c.env, `UPDATE entitlements SET status = 'revoked' WHERE user_id = ? AND key = ?`, u.id, str(b.key, 60));
  return ok();
});
on('POST', '/api/admin/paylink', async c => {
  await needOwner(c);
  const b = await body(c.request), amount = Math.round(Number(b.amount) * 100);
  if (!(amount >= 100 && amount <= 2_000_000)) throw new HttpError(400, 'Amount between 1 and 20,000');
  const t = await sign(c.env.SESSION_SECRET, { typ: 'paylink', amount, note: str(b.note, 120), exp: now() + (Number(b.days) || 14) * 864e5 });
  return ok({ url: `${site(c)}/pay/?t=${encodeURIComponent(t)}` });
});
on('POST', '/api/admin/application', async c => {
  await needOwner(c);
  const b = await body(c.request);
  if (!['accepted', 'declined', 'new'].includes(b.status)) throw new HttpError(400, 'Bad status');
  await run(c.env, 'UPDATE applications SET status = ? WHERE id = ?', b.status, str(b.id, 40));
  return ok();
});

// Append several Set-Cookie headers to a response.
function withCookies(res, cookies) {
  for (const ck of [].concat(cookies)) res.headers.append('Set-Cookie', ck);
  return res;
}
