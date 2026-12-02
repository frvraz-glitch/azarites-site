// One page for every product type: buy, pick a time, join a waitlist, apply, or claim a free tool.
import { $, $$, esc, api, money, per, chrome, me, source, busy, showMsg } from '../store.js';

const slug = document.body.dataset.slug || decodeURIComponent(location.pathname.split('/').filter(Boolean)[1] || '');
chrome(location.pathname.startsWith('/free/') ? 'free' : document.body.dataset.slug ? 'join' : 'shop');

const PAY_NOTE = 'Secure checkout by Stripe: card, Apple Pay or Google Pay.';
let P, CUR, PAY, M;

async function render() {
  const main = $('#main');
  let data;
  try { [data, M] = await Promise.all([api('/api/catalog'), me()]); }
  catch { main.innerHTML = '<div class="in head"><p class="muted">The store is waking up. Refresh in a moment.</p></div>'; return; }
  CUR = data.currency; PAY = data.payments;
  P = data.products.find(p => p.slug === slug);
  if (!P) { main.innerHTML = `<div class="in head stack"><h1>Not here</h1><p class="muted">That page has moved or isn't open yet.</p><p><a class="btn" href="/shop/">Back to the store</a></p></div>`; return; }
  document.title = `${P.title} · Azarites`;
  const kind = { free: 'Free', call: 'One-to-one', coaching: 'Coaching', cohort: 'Cohort', membership: 'Membership' }[P.type] || 'Azarites';
  main.innerHTML = `<div class="in"><p style="padding-top:28px" class="small"><a class="muted" href="/shop/${P.type === 'free' ? '#free' : ''}">← ${P.type === 'free' ? 'Free tools' : 'Store'}</a></p>
  <div class="prod"><div class="stack-l">
    <div class="media" style="background-image:url('${esc(P.image || '/assets/mark-3d-chrome.webp')}')${P.type === 'free' ? ';aspect-ratio:3/4;max-width:460px' : ''}" role="img" aria-label="${esc(P.title)}"></div>
    <div class="stack"><p class="lab">${esc(kind)}</p><h1>${esc(P.title)}</h1><p class="muted" style="font-size:19px">${esc(P.tagline || '')}</p></div>
    <ul class="ticks">${(P.description || []).map(d => `<li>${esc(d)}</li>`).join('')}</ul>
    ${P.files?.length && P.type === 'free' ? `<div class="stack"><p class="lab">What you get</p><ul class="ticks small">${P.files.map(f => `<li>${esc(f.name)}</li>`).join('')}</ul></div>` : ''}
  </div><aside class="buybox stack" aria-label="Get it">${box()}</aside></div></div>`;
  if (P.type === 'membership') main.insertAdjacentHTML('beforeend', memberMore());
  wire();
  if (new URLSearchParams(location.search).get('need') === 'app') showMsg($('#msg'), M?.user ? 'Your account doesn\'t have a membership yet. Join below, or sign in with the account you joined with.' : 'The Azarites app is for members. Join below, or sign in if you already are.', 'ok');
  if (new URLSearchParams(location.search).get('cancelled')) showMsg($('#msg'), 'Checkout cancelled. Nothing was charged.', 'ok');
}

const memberMore = () => `<section class="band raised"><div class="in stack-l"><div class="stack"><p class="lab">How it works</p><h2>Three steps in.</h2></div>
  <div class="grid">${[['1', 'Join', 'Secure checkout by Stripe. Card, Apple Pay or Google Pay.'], ['2', 'Open your private link', 'A private link arrives by email. It works once and sets up your member profile.'], ['3', 'Walk', 'Your app lives at azarites.com/app. Sign in any time with Google or your email, no password. Add it to your home screen.']].map(([n, t, d]) => `<div class="card"><div class="body"><span class="lab">Step ${n}</span><h3>${t}</h3><p class="muted small">${d}</p></div></div>`).join('')}</div></div></section>
  <section class="band"><div class="in mid stack-l"><div class="stack"><p class="lab">Questions</p><h2>Plainly answered.</h2></div>
  ${[['What is RITES 30?', 'Thirty days, one act a day, starting Friday 1 January 2027. Monday Spirit (Faith), Tuesday Soul (Frame), Wednesday Soma (Fitness), Thursday Social (Family), Friday Steward (Field), Saturday look back, Sunday rest. Each week is a little heavier. The free Field Guide has it on paper; the app walks you through it day by day, with Coach Az and the prayer wall beside you.'], ['Is it a trial?', 'Yes. Join for one month and walk RITES 30. Stay if it helps; cancel in one click if it doesn\'t.'], ['Can I cancel?', 'Yes, in one click from your account, any time. You keep access to the end of what you paid for.'], ['Is my data private?', 'Yes. What you log in the app is visible only to you. What you choose to send Coach Az (messages, audits) is visible only to you and him. The app is behind sign-in and is never public.'], ['What devices?', 'Any phone, tablet or computer with a browser. On iPhone, open azarites.com/app in Safari, tap Share, then Add to Home Screen.'], ['Is this therapy?', 'No. Azarites is coaching and education, not medical or mental health treatment. If you are struggling, reach out to a pastor, mentor, friend or family member. In an emergency, call your local emergency number.']].map(([q, a]) => `<div class="stack" style="border-top:1px solid var(--concrete);padding-top:16px"><h3>${q}</h3><p class="muted">${a}</p></div>`).join('')}</div></section>`;
const emailField = (label = 'Email') => `<div><label class="f" for="em">${label}</label><input id="em" type="email" autocomplete="email" required value="${esc(M?.user?.email || '')}" placeholder="you@example.com"></div>`;
const payButtons = (canPaypal = true) => `<button class="btn primary block" data-pay="stripe">Pay securely</button>
  ${canPaypal && PAY.paypal ? '<button class="btn block" data-pay="paypal">Pay with PayPal</button>' : ''}
  <p class="tiny dim">${PAY_NOTE}${canPaypal && PAY.paypal ? ' Or PayPal.' : ''} ${P?.type === 'call' ? 'Your booking confirmation is emailed straight after; the video link follows before the call.' : 'Your access link is emailed straight after.'} <a href="/terms/">Terms and refunds</a>.</p>`;

function box() {
  const pr = P.prices || [];
  const priceOpts = pr.length > 1 ? `<div class="opts" role="group" aria-label="Choose a price">${pr.map((x, i) => `<button class="opt" type="button" data-price="${esc(x.id)}" aria-pressed="${i === 0}"><span>${esc(x.label)}</span><b>${money(x.amount, CUR)}${per(x.interval)}</b></button>`).join('')}</div>`
    : pr[0] ? `<p class="price">${pr[0].amount ? money(pr[0].amount, CUR) + `<span class="small muted" style="font-family:var(--body)">${per(pr[0].interval)}</span>` : 'Free'}</p>` : '';
  const msg = '<p id="msg" class="msg" hidden role="alert"></p>';
  switch (P.type === 'cohort' && P.status === 'live' ? 'buy' : P.status === 'waitlist' ? 'waitlist' : P.status === 'apply' ? 'apply' : P.type) {
    case 'free': return `<h3>Free. Where should it go?</h3>${emailField()}
      <div><label class="f" for="nm">First name (optional)</label><input id="nm" autocomplete="given-name"></div>
      <button class="btn primary block" id="get">Send it to me</button>
      <p class="tiny dim">You'll also get the Azarites Letter. One click to leave, any time. <a href="/privacy">Privacy</a>.</p>${msg}<div id="got"></div>`;
    case 'waitlist': return `<h3>Join the waitlist</h3>${pr[0]?.amount ? `<p class="muted small">Place: ${money(pr[0].amount, CUR)}${P.seats ? ` · ${P.seats} places` : ''}. Nothing to pay now.</p>` : ''}
      ${emailField()}<button class="btn primary block" id="wait">Tell me first</button>${msg}`;
    case 'apply': return `<h3>Apply</h3>${pr[0]?.amount ? `<p class="muted small">${esc(pr[0].label)}: ${money(pr[0].amount, CUR)}. Pay only once Aziel says it's a fit.</p>` : ''}
      <div><label class="f" for="nm">Your name</label><input id="nm" autocomplete="name" value="${esc(M?.user?.name || '')}"></div>${emailField()}
      ${(P.questions || []).map((q, i) => `<div><label class="f" for="q${i}">${esc(q)}</label><textarea id="q${i}" rows="3"></textarea></div>`).join('')}
      <button class="btn primary block" id="apply">Send my application</button>${msg}`;
    case 'call': return `${priceOpts}<p class="lab">Pick a time</p><div id="slots" class="stack"><div class="skel" style="min-height:80px"></div></div>
      <p class="tiny dim" id="tzline"></p>${payButtons()}${bump()}${msg}`;
    case 'membership': return `${priceOpts}<ul class="ticks small"><li>Your private app inside azarites.com</li><li>Sign in with Google or your email, no password</li><li>Cancel in one click, any time</li></ul>
      ${isOwned() ? '<a class="btn primary block" href="/app/">Open the app</a><p class="tiny dim">You\'re already a member.</p>' : `<button class="btn primary block" data-pay="stripe">Join now</button><p class="tiny dim">${PAY_NOTE} Renews ${pr[0]?.interval === 'year' ? 'yearly' : 'monthly'} until you cancel. <a href="/terms/">Terms and refunds</a>.</p>`}${msg}`;
    default: return `${priceOpts}${isOwned() ? '<a class="btn primary block" href="/account/">It\'s in your library</a>' : payButtons()}${bump()}${msg}`;
  }
}
const isOwned = () => !!M?.user && (M.access.includes('*') || M.access.includes(P.type === 'membership' ? 'app' : P.slug));
function bump() {
  // The order bump: shown only when it adds something one-time that the buyer doesn't already have.
  return '<div id="bump"></div>';
}

let slot = null;
function wire() {
  $$('.opt').forEach(b => b.addEventListener('click', () => $$('.opt').forEach(x => x.setAttribute('aria-pressed', x === b))));
  const price = () => $('.opt[aria-pressed="true"]')?.dataset.price || P.prices?.[0]?.id;
  const msg = $('#msg');
  $$('[data-pay]').forEach(btn => btn.addEventListener('click', async () => {
    showMsg(msg, '');
    if (P.type === 'call' && !slot) return showMsg(msg, 'Pick a time first.');
    busy(btn, true, 'Opening secure checkout…');
    try {
      const d = await api('/api/checkout', { product: P.slug, price: price(), slot, bump: $('#bumpck')?.checked ? P.bump : null, provider: btn.dataset.pay, source: source() });
      location.href = d.url;
    } catch (e) { busy(btn, false); showMsg(msg, e.message); if (e.status === 409) loadSlots(); }
  }));
  $('#get')?.addEventListener('click', async e => {
    const btn = e.currentTarget; showMsg(msg, '');
    busy(btn, true, 'Sending…');
    try {
      const d = await api('/api/free', { product: P.slug, email: $('#em').value, name: $('#nm')?.value, source: source() });
      btn.hidden = true;
      $('#got').innerHTML = `<div class="stack"><p class="msg ok">Sent. It's in your inbox too.</p>${d.files.map(f => `<a class="btn block" href="${esc(f.url)}" download>Download: ${esc(f.name)}</a>`).join('')}
        ${d.upsell ? `<div class="stack" style="border-top:1px solid var(--concrete);padding-top:18px;margin-top:8px"><p class="lab">Next step</p><h3>${esc(d.upsell.title)}</h3><p class="small muted">${esc(d.upsell.tagline)}</p><a class="btn" href="/join/">See the membership</a></div>` : ''}</div>`;
    } catch (err) { busy(btn, false); showMsg(msg, err.message); }
  });
  $('#wait')?.addEventListener('click', async e => {
    const btn = e.currentTarget; busy(btn, true, 'Adding you…');
    try { await api('/api/waitlist', { product: P.slug, email: $('#em').value, source: source() }); btn.hidden = true; showMsg(msg, 'You\'re on the list. You\'ll hear first when places open.', 'ok'); }
    catch (err) { busy(btn, false); showMsg(msg, err.message); }
  });
  $('#apply')?.addEventListener('click', async e => {
    const btn = e.currentTarget; busy(btn, true, 'Sending…');
    try {
      await api('/api/apply', { product: P.slug, email: $('#em').value, name: $('#nm').value, answers: (P.questions || []).map((_, i) => $('#q' + i).value) });
      btn.hidden = true; showMsg(msg, 'Thank you. Aziel reads every application and will reply by email.', 'ok');
    } catch (err) { busy(btn, false); showMsg(msg, err.message); }
  });
  if (P.type === 'call' && P.status === 'live') loadSlots();
  if (P.bump) loadBump();
}

async function loadBump() {
  const d = await api('/api/catalog').catch(() => null);
  const b = d?.products.find(x => x.slug === P.bump);
  const bp = b?.prices?.[0];
  if (!b || !bp?.amount || bp.interval || M?.access?.includes(b.slug)) return; // memberships are offered after checkout instead
  $('#bump').innerHTML = `<label class="check"><input type="checkbox" id="bumpck"><span><b>Add ${esc(b.title)}</b> · ${money(bp.amount, CUR)}<br><span class="small muted">${esc(b.tagline)}</span></span></label>`;
}

async function loadSlots() {
  const box = $('#slots');
  try {
    const { slots, tz } = await api('/api/slots?product=' + encodeURIComponent(P.slug));
    if (!slots.length) { box.innerHTML = '<p class="muted small">No open times in the next four weeks. Join the Letter to hear when more open.</p>'; return; }
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    $('#tzline').textContent = `Times shown in your time zone (${mine}). Coach Az is in ${tz.replace('_', ' ')}.`;
    const days = {};
    for (const s of slots) { const k = new Date(s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); (days[k] ||= []).push(s); }
    box.innerHTML = Object.entries(days).slice(0, 10).map(([d, ss]) => `<div><p class="day">${esc(d)}</p><div class="slots">${ss.map(s => `<button class="slot" type="button" data-s="${s}" aria-pressed="false">${new Date(s).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</button>`).join('')}</div></div>`).join('');
    $$('.slot', box).forEach(b => b.addEventListener('click', () => { slot = Number(b.dataset.s); $$('.slot', box).forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  } catch { box.innerHTML = '<p class="muted small">Couldn\'t load times. Refresh to try again.</p>'; }
}

render();
