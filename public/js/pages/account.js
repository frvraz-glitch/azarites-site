// The buyer's home: membership, library (downloads, courses, Custom AIs), bookings, receipts, profile.
import { $, $$, esc, api, chrome, money, toast, busy, showMsg, signOut } from '../store.js';
chrome();

const when = ms => new Date(ms).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const date = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

async function render() {
  let d;
  try { d = await api('/api/account/library'); }
  catch (e) { if (e.status === 401) { location.replace('/signin/?next=/account/'); return; } $('#main').innerHTML = '<div class="in head"><p class="msg err">Couldn\'t load your account. Refresh to try again.</p></div>'; return; }
  const u = d.user, sub = d.subscriptions.find(s => ['active', 'trialing', 'past_due'].includes(s.status));
  const goods = d.products.filter(p => p.type !== 'call');
  $('#main').innerHTML = `<div class="in">
  <div class="head stack"><p class="lab">Your account</p><h1 style="font-size:clamp(30px,5vw,48px)">${esc(u.name ? 'Welcome, ' + u.name.split(' ')[0] : 'Welcome')}</h1><p class="muted small">${esc(u.email || u.phone || '')}</p></div>
  <nav class="tabs" aria-label="Account">${[['library', 'Library'], ['bookings', 'Bookings'], ['billing', 'Membership & billing'], ['profile', 'Profile']].map(([k, t]) => `<a href="#${k}" data-tab="${k}">${t}</a>`).join('')}</nav>
  <section data-pane="library" class="stack-l" style="padding:32px 0 64px">
    ${d.member ? `<div class="feature"><div class="pic" style="background-image:url('/assets/mark-3d-chrome.webp');background-size:40%"></div><div class="body stack"><p class="lab">Member</p><h2>The Azarites app</h2><p class="muted">Your private app. What you log there is yours alone.</p><div class="row"><a class="btn primary" href="/app/">Open the app</a></div><p class="tiny dim">On iPhone: open it in Safari, tap Share, then Add to Home Screen.</p></div></div>`
      : `<div class="card"><div class="body stack"><p class="lab">Membership</p><h3>The Azarites app isn't open on this account</h3><p class="muted small">Joined with another email or number? Sign out and sign in with that one.</p><div class="row"><a class="btn primary sm" href="/join/">See the membership</a></div></div></div>`}
    ${goods.length ? `<div class="stack"><p class="lab">Your library</p><div class="grid">${goods.map(p => `<div class="card"><div class="body stack"><span class="lab">${esc(p.type)}</span><h3>${esc(p.title)}</h3>
      ${(p.files || []).map(f => `<a class="btn sm" href="${esc(f.url)}" download>${esc(f.name)}</a>`).join('')}
      ${p.course ? `<a class="btn sm" href="/learn/?c=${esc(p.course)}">Open course</a>` : ''}${p.ai ? `<a class="btn sm" href="/ask/?ai=${esc(p.ai)}">Open ${esc(p.title)}</a>` : ''}${p.type === 'newsletter' ? '<a class="btn sm" href="/letter/">Read the Letter</a>' : ''}
    </div></div>`).join('')}</div></div>` : ''}
    ${d.member ? `<div class="row"><a class="btn sm ghost" href="/ask/?ai=coach-az">Ask Coach Az AI</a><a class="btn sm ghost" href="/letter/">The Letter</a></div>` : ''}
  </section>
  <section data-pane="bookings" hidden style="padding:32px 0 64px" class="stack">
    ${d.bookings.length ? d.bookings.map(b => `<div class="card"><div class="body row spread"><div><h3>${esc(b.title)}</h3><p class="muted small">${when(b.start_at)}${b.start_at < Date.now() ? ' · done' : ''}</p></div>${b.start_at > Date.now() ? `<a class="btn sm" href="/api/account/ics?id=${esc(b.id)}">Add to calendar</a>` : ''}</div></div>`).join('')
      : '<p class="muted">No calls booked. <a href="/shop/consult">Book a one-on-one session</a>.</p>'}
    <p class="tiny dim">To move or cancel a call, reply to your confirmation email at least 24 hours before.</p>
  </section>
  <section data-pane="billing" hidden style="padding:32px 0 64px" class="stack-l">
    ${sub ? `<div class="card"><div class="body stack"><p class="lab">Membership</p><h3>${esc(sub.title)}</h3><p class="muted small">${sub.status === 'past_due' ? 'Your last payment didn\'t go through. Update your card to keep access.' : sub.cancel_at_period_end ? `Cancelled. Access until ${date(sub.current_period_end)}.` : `Renews ${date(sub.current_period_end)}.`}</p>
      <div class="row"><button class="btn sm" data-portal>Change card or cancel</button></div><p class="tiny dim">Cancelling takes one click in the secure Stripe page. You keep access until the end of what you've paid for.</p></div></div>` : '<p class="muted">No active membership on this account.</p>'}
    <div class="stack"><p class="lab">Receipts</p>${d.orders.length ? `<div class="tablewrap"><table><thead><tr><th>Date</th><th>What</th><th>Total</th><th>Status</th></tr></thead><tbody>${d.orders.map(o => `<tr><td>${date(o.created_at)}</td><td>${esc(o.items.join(', '))}</td><td>${esc(o.total)}</td><td>${esc(o.status)}</td></tr>`).join('')}</tbody></table></div><p class="tiny dim">Full tax receipts come by email from Stripe or PayPal.</p>` : '<p class="muted small">Nothing yet.</p>'}</div>
  </section>
  <section data-pane="profile" hidden style="padding:32px 0 64px" class="stack-l narrow">
    <div class="stack"><label class="f" for="nm">Name</label><input id="nm" autocomplete="name" value="${esc(u.name || '')}"><button class="btn sm" id="savenm">Save</button></div>
    <div class="stack"><p class="lab">Sign-in methods</p><p class="small muted">Email: ${esc(u.email || 'not set')} · Mobile: ${esc(u.phone || 'not set')} · Google: ${u.google ? 'linked' : 'not linked'} · Apple: ${u.apple ? 'linked' : 'not linked'}</p><p class="tiny dim">Sign in with Google or Apple using the same email to link them.</p></div>
    <div class="row"><button class="btn sm" id="out">Sign out</button><button class="btn sm ghost" id="outall">Sign out on every device</button></div>
    <div class="stack" style="border-top:1px solid var(--concrete);padding-top:24px"><p class="lab">Delete my account</p><p class="small muted">This cancels any membership, deletes everything you logged in the app and your sign-in details. Receipts are kept without your name, as tax law requires. This can't be undone.</p>
      <label class="f" for="del">Type DELETE to confirm</label><input id="del" autocomplete="off"><button class="btn sm ghost" id="delete">Delete my account</button><p id="delmsg" class="msg" hidden></p></div>
  </section></div>`;
  const tab = k => { $$('[data-tab]').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === k)); $$('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== k); };
  $$('[data-tab]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', '#' + a.dataset.tab); tab(a.dataset.tab); }));
  tab((location.hash || '#library').slice(1).replace(/[^a-z]/g, '') || 'library');
  $('[data-portal]')?.addEventListener('click', async e => { busy(e.currentTarget, true, 'Opening…'); try { location.href = (await api('/api/billing/portal', {})).url; } catch (err) { busy(e.currentTarget, false); toast(err.message); } });
  $('#savenm').addEventListener('click', async () => { try { await api('/api/account/profile', { name: $('#nm').value }); toast('Saved.'); } catch (e) { toast(e.message); } });
  $('#out').addEventListener('click', () => signOut(false));
  $('#outall').addEventListener('click', () => signOut(true));
  $('#delete').addEventListener('click', async e => {
    if ($('#del').value !== 'DELETE') return showMsg($('#delmsg'), 'Type DELETE in capitals first.');
    busy(e.currentTarget, true, 'Deleting…');
    try { await api('/api/account/delete', { confirm: 'DELETE' }); await signOut(false); }
    catch (err) { busy(e.currentTarget, false); showMsg($('#delmsg'), err.message); }
  });
}
render();
