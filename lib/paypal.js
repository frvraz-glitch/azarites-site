// PayPal Orders v2 for one-time purchases (memberships go through Stripe Billing).
// Flow: create order on the server → buyer approves on PayPal → PayPal sends them back → we capture on the server.
export const paypalReady = env => !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
const base = env => (env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');

async function token(env) {
  const r = await fetch(base(env) + '/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error('PayPal sign-in failed');
  return (await r.json()).access_token;
}

export async function createOrder(env, { items, currency, returnUrl, cancelUrl, customId, requestId }) {
  const total = items.reduce((s, i) => s + i.amount, 0);
  const val = c => (c / 100).toFixed(2);
  const r = await fetch(base(env) + '/v2/checkout/orders', {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token(env)}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': requestId },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{
        custom_id: customId,
        amount: { currency_code: currency.toUpperCase(), value: val(total), breakdown: { item_total: { currency_code: currency.toUpperCase(), value: val(total) } } },
        items: items.map(i => ({ name: i.name.slice(0, 120), quantity: '1', category: 'DIGITAL_GOODS', unit_amount: { currency_code: currency.toUpperCase(), value: val(i.amount) } })),
      }],
      payment_source: { paypal: { experience_context: { brand_name: 'Azarites', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING', return_url: returnUrl, cancel_url: cancelUrl } } },
    }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.message || 'PayPal order failed');
  const approve = (data.links || []).find(l => l.rel === 'payer-action' || l.rel === 'approve');
  return { id: data.id, approveUrl: approve?.href };
}

export async function captureOrder(env, orderId) {
  const r = await fetch(base(env) + `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token(env)}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': 'cap-' + orderId },
  });
  const data = await r.json();
  if (!r.ok && data?.details?.[0]?.issue !== 'ORDER_ALREADY_CAPTURED') throw new Error(data?.message || 'PayPal capture failed');
  if (data?.details?.[0]?.issue === 'ORDER_ALREADY_CAPTURED') {
    const g = await fetch(base(env) + `/v2/checkout/orders/${encodeURIComponent(orderId)}`, { headers: { Authorization: `Bearer ${await token(env)}` } });
    return g.json();
  }
  return data;
}
