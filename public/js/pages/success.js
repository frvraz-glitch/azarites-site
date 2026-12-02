// Thank-you page: confirms the payment, sets the one-day claim (so any sign-in method from this browser gets the
// access), and shows the next step. Memberships go straight to "set up your profile".
import { $, esc, api, chrome, money, per, busy, showMsg } from '../store.js';
chrome();
const q = new URLSearchParams(location.search);

async function confirm(tries = 0) {
  try {
    const d = await api(`/api/checkout/confirm?${q.get('session_id') ? 'session_id=' + encodeURIComponent(q.get('session_id')) : 'order=' + encodeURIComponent(q.get('order') || '')}`);
    if (d.status === 'processing' && tries < 12) { setTimeout(() => confirm(tries + 1), 2500); return; }
    if (d.status === 'processing') return show({ processing: true });
    show(d);
  } catch (e) {
    $('#main').innerHTML = `<div class="in auth stack"><h1 style="font-size:36px">Almost there</h1><p class="muted">This order couldn't be confirmed on screen. If you paid, your access email is on its way. Questions: rites@azarites.com.</p><a class="btn" href="/account/">Go to my account</a></div>`;
  }
}

function show(d) {
  if (d.processing) {
    $('#main').innerHTML = '<div class="in auth stack"><h1 style="font-size:36px">Payment processing</h1><p class="muted">Your bank is still confirming. As soon as it does, your access link arrives by email. You can close this page.</p></div>';
    return;
  }
  if (d.foreign) {
    $('#main').innerHTML = '<div class="in auth stack"><h1 style="font-size:36px">This order is paid</h1><p class="muted">The buyer\'s private access link went to their email. If that\'s you, open it from that email, or sign in with the email you paid with.</p><a class="btn" href="/signin/?next=/account/">Sign in</a></div>';
    return;
  }
  const titles = d.items.map(i => i.title).join(' + ');
  const call = d.items.some(i => i.type === 'call');
  const step = d.signedIn
    ? `<a class="btn primary block" href="${d.member ? '/app/' : call ? '/account/#bookings' : '/account/'}">${d.member ? 'Open the Azarites app' : call ? 'See my booking' : 'Open my library'}</a>`
    : `<div class="stack"><p class="lab">${d.member ? 'Set up your member profile' : 'Open your library'}</p>
        <p class="muted">${d.email ? `A private link is on its way to <b>${esc(d.email)}</b>. It works once and signs you straight in.` : 'Your private link is on its way by email.'}</p>
        <p class="muted small">Or do it now from this browser: sign in any way you like (Google, Apple, email or mobile) and ${d.member ? 'your membership' : 'your purchase'} comes with you.</p>
        <a class="btn primary block" href="/signin/?next=${d.member ? '/app/' : '/account/'}">Set up my profile now</a></div>`;
  $('#main').innerHTML = `<div class="in"><div class="auth stack-l">
    <div class="stack"><p class="lab">Confirmed</p><h1 style="font-size:clamp(32px,6vw,48px)">${d.member ? 'Welcome to Azarites.' : 'It\'s yours.'}</h1><p class="muted">${esc(titles)}${call ? '. Your time is held and confirmed; the details are in your email.' : ''}</p></div>
    ${step}
    <div id="up"></div>
    <p class="tiny dim">A receipt comes from Stripe or PayPal. Questions: rites@azarites.com.</p></div></div>`;
  if (d.upsell) offer(d.upsell);
}

function offer(p) {
  const pr = p.prices?.[0]; if (!pr?.amount) return;
  $('#up').innerHTML = `<div class="card"><div class="body stack"><p class="lab">One more thing</p><h3>${esc(p.title)}</h3><p class="muted small">${esc(p.tagline || '')}</p>
    ${p.oneClick ? `<button class="btn primary" id="yes">Add it for ${money(pr.amount)} · same card</button><button class="link small" id="no">No thanks</button><p id="upmsg" class="msg" hidden></p>`
      : `<a class="btn" href="${p.type === 'membership' ? '/join/' : '/shop/' + esc(p.slug)}">See ${esc(p.title)} · ${money(pr.amount)}${per(pr.interval)}</a>`}</div></div>`;
  $('#no')?.addEventListener('click', () => { $('#up').innerHTML = ''; });
  $('#yes')?.addEventListener('click', async e => {
    busy(e.currentTarget, true, 'Adding…');
    try { const r = await api('/api/upsell', { session_id: q.get('session_id') }); $('#up').innerHTML = `<p class="msg ok">${esc(r.title)} is yours too. It's in your library and your email.</p>`; }
    catch (err) { busy(e.currentTarget, false); showMsg($('#upmsg'), err.message); }
  });
}
confirm();
