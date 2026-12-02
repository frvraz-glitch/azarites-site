// Turning a payment into access. Every path (Stripe webhook, PayPal capture, one-click upsell, manual grant)
// ends here, and every step is idempotent: the same payment arriving twice grants once and emails once.
// (Refund note: an entitlement remembers the latest order that granted it, so refunding an older order for the
// same key revokes nothing; refund the newest, or remove access by hand in the admin.)
import { uid, now } from './util.js';
import { one, run, upsertUser, grant } from './db.js';
import { bySlug, grantsOf } from '../content/catalog.js';
import { sendAccessEmail } from './login.js';
import { kitTag, sendEmail, layout } from './notify.js';

const GRACE = 3 * 864e5; // a failed renewal keeps access for 3 days while Stripe retries

export async function recordOrder(env, o) {
  const id = uid('o_');
  await run(env, `INSERT INTO orders (id, user_id, email, provider, provider_ref, items, amount_cents, currency, status, source, buyer, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?) ON CONFLICT (provider_ref) DO NOTHING`,
    id, o.userId || null, o.email || null, o.provider, o.ref, JSON.stringify(o.items), o.amount, o.currency, o.source || null, o.buyer || null, now());
  const order = await one(env, 'SELECT * FROM orders WHERE provider_ref = ?', o.ref);
  // Resumable: if an earlier attempt stopped part-way (a crash, a retry), the steps run again. Each is idempotent;
  // only the email waits for fulfilled_at, so it goes once.
  if (order.fulfilled_at) return { order, fresh: false };

  // The account this order belongs to: the signed-in buyer, else the checkout email.
  let user = o.userId ? await one(env, 'SELECT * FROM users WHERE id = ?', o.userId) : null;
  if (!user && o.email) user = await upsertUser(env, { email: o.email, source: o.source });
  if (user && !order.user_id) await run(env, 'UPDATE orders SET user_id = ? WHERE id = ?', user.id, order.id);

  const products = o.items.map(bySlug).filter(Boolean);
  if (user) {
    for (const p of products) {
      for (const key of grantsOf(p)) {
        await grant(env, user.id, key, {
          orderId: order.id,
          subscriptionId: o.subscriptionId || null,
          endsAt: o.subscriptionId && o.periodEnd ? o.periodEnd + GRACE : p.accessDays ? order.created_at + p.accessDays * 864e5 : null,
        });
      }
    }
    // Only a signed-in buyer's Stripe customer is saved to the account (a typed checkout email isn't proof of ownership).
    if (o.customerId && o.userId) await run(env, 'UPDATE users SET stripe_customer_id = COALESCE(stripe_customer_id, ?) WHERE id = ?', o.customerId, user.id);
  }
  if (o.bookingId) {
    try {
      await run(env, `UPDATE bookings SET status = 'confirmed', order_id = ?, user_id = COALESCE(user_id, ?), email = COALESCE(email, ?), hold_expires = NULL WHERE id = ?`,
        order.id, user?.id || null, o.email || null, o.bookingId);
    } catch (e) {
      // The hold lapsed and someone else took the time while this payment was finishing. Keep the payment, tell Aziel.
      console.warn('[booking clash]', o.bookingId, e);
      if (env.OWNER_EMAIL) await sendEmail(env, { to: env.OWNER_EMAIL, subject: 'Booking clash: rebook this buyer', html: layout({ title: 'A paid call needs a new time', intro: `${o.email || 'A buyer'} paid for ${products[0]?.title || 'a call'}, but their held time was taken. Email them to pick another, or refund.` }) });
    }
  }
  if (o.email) {
    const isMember = products.some(p => grantsOf(p).includes('app'));
    const first = products[0];
    const next = isMember ? '/app/' : first?.type === 'call' ? '/account/#bookings' : '/account/';
    await sendAccessEmail(env, o.email, { title: first?.title || 'Your purchase', next, isMember });
    await kitTag(env, o.email, products.map(p => `bought: ${p.slug}`).concat(isMember ? ['member'] : []));
  }
  await run(env, 'UPDATE orders SET fulfilled_at = ? WHERE id = ?', now(), order.id);
  return { order: await one(env, 'SELECT * FROM orders WHERE id = ?', order.id), fresh: true, user };
}

// The thank-you page lets the browser that paid (proved by the az_buy cookie set at checkout, see the router)
// claim the order once, within a day. Whoever signs in from that browser (Google, Apple, email or phone) gets the
// access, even if their sign-in email differs from the checkout email (an Apple "hide my email" address).
// If the access first went to an account made only from the typed checkout email and never signed in, it moves
// to the claimer instead of being copied, so one payment never opens two accounts.
export async function fulfilClaim(env, orderId, user) {
  const order = await one(env, 'SELECT * FROM orders WHERE id = ?', orderId);
  if (!order || order.status !== 'paid' || order.claimed_at || now() - order.created_at > 864e5) return;
  const done = await run(env, 'UPDATE orders SET claimed_at = ? WHERE id = ? AND claimed_at IS NULL', now(), order.id);
  if (!(done.meta?.changes > 0)) return; // claimed by a parallel request
  if (order.user_id === user.id) return;
  const subId = (await one(env, 'SELECT subscription_id FROM entitlements WHERE order_id = ? AND subscription_id IS NOT NULL LIMIT 1', order.id))?.subscription_id || null;
  const sub = subId ? await one(env, 'SELECT current_period_end FROM subscriptions WHERE id = ?', subId) : null;
  for (const slug of JSON.parse(order.items)) {
    const p = bySlug(slug); if (!p) continue;
    for (const key of grantsOf(p)) await grant(env, user.id, key, { orderId: order.id, subscriptionId: subId, endsAt: sub?.current_period_end ? sub.current_period_end + GRACE : p.accessDays ? order.created_at + p.accessDays * 864e5 : null });
  }
  if (order.user_id) {
    const prev = await one(env, 'SELECT * FROM users WHERE id = ?', order.user_id);
    const used = prev && (prev.google_sub || prev.apple_sub || prev.phone || prev.role === 'owner' || await one(env, 'SELECT 1 FROM sessions WHERE user_id = ? LIMIT 1', prev.id));
    if (prev && !used) await run(env, `UPDATE entitlements SET status = 'revoked' WHERE user_id = ? AND order_id = ?`, prev.id, order.id);
  }
  await run(env, 'UPDATE orders SET user_id = ? WHERE id = ?', user.id, order.id);
  if (subId) await run(env, 'UPDATE subscriptions SET user_id = ? WHERE id = ?', user.id, subId);
}

// Membership renewals and cancellations, from Stripe subscription events.
export async function syncSubscription(env, sub) {
  const product = sub.metadata?.product || 'azarites-app';
  const end = (sub.current_period_end || sub.items?.data?.[0]?.current_period_end || 0) * 1000;
  await run(env, `INSERT INTO subscriptions (id, product, status, current_period_end, cancel_at_period_end, updated_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET status = excluded.status, current_period_end = excluded.current_period_end, cancel_at_period_end = excluded.cancel_at_period_end, updated_at = excluded.updated_at`,
    sub.id, product, sub.status, end, sub.cancel_at_period_end ? 1 : 0, now());
  if (['active', 'trialing', 'past_due'].includes(sub.status)) {
    await run(env, `UPDATE entitlements SET status = 'active', ends_at = ? WHERE subscription_id = ?`, end + GRACE, sub.id);
  } else if (['canceled', 'unpaid', 'incomplete_expired'].includes(sub.status)) {
    // Access runs to the end of what they paid for, then stops.
    await run(env, `UPDATE entitlements SET ends_at = MIN(COALESCE(ends_at, ?), ?) WHERE subscription_id = ?`, end, Math.max(end, now()), sub.id);
  }
}
