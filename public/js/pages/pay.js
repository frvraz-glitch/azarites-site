// Payment link: a signed amount and note from Aziel (admin → Payment link). The amount can't be edited here.
import { $, esc, api, chrome, source, busy, showMsg } from '../store.js';
chrome();
const t = new URLSearchParams(location.search).get('t') || '';

async function render() {
  let d, cat;
  try { [d, cat] = await Promise.all([api('/api/paylink?t=' + encodeURIComponent(t)), api('/api/catalog')]); }
  catch (e) { $('#main').innerHTML = `<div class="in auth stack"><h1 style="font-size:34px">Link expired</h1><p class="muted">${esc(e.message)} Reply to Aziel's message for a fresh one.</p></div>`; return; }
  $('#main').innerHTML = `<div class="in"><div class="auth stack-l"><div class="stack"><p class="lab">Payment to Azarites</p><h1 style="font-size:clamp(32px,6vw,48px)">${esc(d.display)}</h1><p class="muted">${esc(d.note || 'Azarites')}</p></div>
    <button class="btn primary block" data-pay="stripe">Pay securely</button>${cat.payments.paypal ? '<button class="btn block" data-pay="paypal">Pay with PayPal</button>' : ''}
    <p class="tiny dim">Secure checkout by Stripe: card, Apple Pay or Google Pay${cat.payments.paypal ? ', or PayPal' : ''}. A receipt comes by email. <a href="/terms/">Terms and refunds</a>.</p><p id="msg" class="msg" hidden></p></div></div>`;
  document.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', async () => {
    busy(b, true, 'Opening secure checkout…');
    try { location.href = (await api('/api/checkout', { paylink: t, provider: b.dataset.pay, source: source() })).url; }
    catch (e) { busy(b, false); showMsg($('#msg'), e.message); }
  }));
}
render();
