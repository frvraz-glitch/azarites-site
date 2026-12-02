// Owner dashboard: the funnel at a glance (which channel brings leads and buyers), orders, members, waitlists,
// applications, bookings, payment links and manual access. The server only sends this page to the owner.
import { $, $$, esc, api, chrome, money, toast, busy } from '../store.js';
chrome();
const date = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const when = ms => new Date(ms).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const table = (cols, rows) => rows.length ? `<div class="tablewrap"><table><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Nothing yet.</p>';

async function render() {
  let d;
  try { d = await api('/api/admin/overview'); }
  catch (e) { $('#main').innerHTML = `<div class="in head"><p class="msg err">${esc(e.message)}</p></div>`; return; }
  const cur = d.currency;
  const setup = Object.entries(d.setup);
  const missing = setup.filter(([, v]) => !v).map(([k]) => k);
  $('#main').innerHTML = `<div class="in" style="padding-bottom:72px">
  <div class="head stack"><p class="lab">Owner</p><h1 style="font-size:clamp(30px,5vw,48px)">Azarites HQ</h1></div>
  ${missing.length ? `<p class="msg" style="margin-bottom:24px">Not switched on yet: <b>${missing.join(', ')}</b>. See SETUP.md.</p>` : ''}
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">
    <div class="stat"><span class="lab">Revenue · 30 days</span><b>${money(d.revenue30, cur)}</b></div>
    <div class="stat"><span class="lab">Members</span><b>${d.members.length}</b></div>
    <div class="stat"><span class="lab">Leads · 30 days</span><b>${d.leadsBySource.reduce((s, x) => s + x.n, 0)}</b></div>
    <div class="stat"><span class="lab">Upcoming calls</span><b>${d.bookings.length}</b></div>
    ${d.ai ? `<div class="stat"><span class="lab">AI Coach · this month</span><b>US$${d.ai.usd.toFixed(2)}</b><span class="tiny dim">of US$${d.ai.budget} · ${d.ai.answers} answers · ${esc(d.ai.model)}</span></div>` : ''}
  </div>
  <nav class="tabs" style="margin-top:32px">${['funnel', 'orders', 'members', 'leads', 'applications', 'bookings', 'tools', 'confirm'].map(k => `<a href="#${k}" data-tab="${k}">${k[0].toUpperCase() + k.slice(1)}</a>`).join('')}</nav>
  <section data-pane="funnel" class="stack-l" style="padding-top:24px">
    <div class="stack"><p class="lab">Where buyers come from (30 days)</p>${table(['Channel', 'Orders', 'Revenue'], Object.entries(d.bySource).sort((a, b) => b[1].cents - a[1].cents).map(([k, v]) => [esc(k), v.orders, money(v.cents, cur)]))}</div>
    <div class="stack"><p class="lab">Where leads come from (30 days)</p>${table(['Channel', 'Leads'], d.leadsBySource.map(x => [esc(x.src), x.n]))}</div>
    <p class="tiny dim">Bio links: azarites.com/ig · /tt · /yt · /fb tag each visit with its channel. In a post, link azarites.com/free/alignment-audit?utm_source=instagram&amp;utm_campaign=&lt;post&gt;.</p>
  </section>
  <section data-pane="orders" hidden style="padding-top:24px">${table(['Date', 'Who', 'What', 'Total', 'Via', 'Status'], d.orders.map(o => [date(o.created_at), esc(o.email || ''), esc(o.items.join(', ')), money(o.amount_cents, o.currency), o.provider, o.status]))}</section>
  <section data-pane="members" hidden style="padding-top:24px">${table(['Joined', 'Name', 'Email / mobile', 'Access to', 'Came from'], d.members.map(m => [date(m.created_at), esc(m.name || ''), esc(m.email || m.phone || ''), m.ends_at ? date(m.ends_at) : 'ongoing', esc((() => { try { return JSON.parse(m.source || '{}').utm_source || ''; } catch { return ''; } })())]))}</section>
  <section data-pane="leads" hidden class="stack-l" style="padding-top:24px">
    <div class="stack"><p class="lab">Free tool sign-ups</p>${table(['Date', 'Email', 'Tool'], d.leads.map(l => [date(l.created_at), esc(l.email), esc(l.magnet)]))}</div>
    <div class="stack"><p class="lab">Waitlists</p>${table(['Date', 'Email', 'For'], d.waitlist.map(w => [date(w.created_at), esc(w.email), esc(w.product)]))}</div></section>
  <section data-pane="applications" hidden class="stack" style="padding-top:24px">${d.applications.length ? d.applications.map(a => `<div class="card"><div class="body stack"><div class="row spread"><h3>${esc(a.name || a.email)}</h3><span class="tag ${a.status === 'new' ? 'on' : ''}">${a.status}</span></div><p class="small muted">${esc(a.email)} · ${esc(a.product)} · ${date(a.created_at)}</p>
    ${a.answers.map(x => `<p class="small"><b>${esc(x.q)}</b><br>${esc(x.a)}</p>`).join('')}
    <div class="row"><button class="btn sm" data-app="${a.id}" data-st="accepted">Accept</button><button class="btn sm ghost" data-app="${a.id}" data-st="declined">Decline</button><span class="tiny dim">Accepted? Make a payment link in Tools and email it.</span></div></div></div>`).join('') : '<p class="muted small">No applications yet.</p>'}</section>
  <section data-pane="bookings" hidden style="padding-top:24px">${table(['When', 'Who', 'What'], d.bookings.map(b => [when(b.start_at), esc(b.email || ''), esc(b.product)]))}<p class="tiny dim" style="margin-top:10px">Send each client the video link by email before the call.</p></section>
  <section data-pane="tools" hidden class="stack-l narrow" style="padding-top:24px">
    <form id="pl" class="stack"><p class="lab">Payment link (any amount)</p><input id="pla" type="number" min="1" step="1" placeholder="Amount in dollars, e.g. 500" required><input id="pln" placeholder="What it's for, e.g. Coaching: six weeks (founding)"><button class="btn sm">Make link</button><input id="plout" readonly hidden></form>
    <form id="gr" class="stack"><p class="lab">Give or remove access by hand</p><input id="gre" type="email" placeholder="Their email" required><input id="grk" placeholder="Access key: app, letter, ai:coach-az, or a product slug" value="app"><input id="grd" type="number" placeholder="Days (blank = ongoing)"><div class="row"><button class="btn sm" data-act="grant">Give access</button><button class="btn sm ghost" data-act="revoke">Remove access</button></div></form>
  </section>
  <section data-pane="confirm" hidden class="stack" style="padding-top:24px"><p class="muted small">Prices and resources taken from vault notes that still need your yes before launch.</p>
    ${table(['Product', 'Status', 'Needs', 'Price'], d.toConfirm.map(p => [esc(p.title), p.status, p.review ? 'content review' : 'price', (p.prices || []).map(x => x.amount ? money(x.amount, cur) + (x.interval ? '/' + x.interval : '') : 'not set').join(', ')]))}</section>
  </div>`;
  const tab = k => { $$('[data-tab]').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === k)); $$('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== k); };
  $$('[data-tab]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', '#' + a.dataset.tab); tab(a.dataset.tab); }));
  tab((location.hash || '#funnel').slice(1) || 'funnel');
  $$('[data-app]').forEach(b => b.addEventListener('click', async () => { await api('/api/admin/application', { id: b.dataset.app, status: b.dataset.st }).catch(e => toast(e.message)); render(); }));
  $('#pl').addEventListener('submit', async e => {
    e.preventDefault();
    try { const r = await api('/api/admin/paylink', { amount: $('#pla').value, note: $('#pln').value }); const o = $('#plout'); o.hidden = false; o.value = r.url; o.select(); try { await navigator.clipboard.writeText(r.url); toast('Link copied. It works for 14 days.'); } catch {} }
    catch (err) { toast(err.message); }
  });
  $$('#gr [data-act]').forEach(b => b.addEventListener('click', async e => {
    e.preventDefault(); busy(b, true);
    try { await api('/api/admin/' + b.dataset.act, { email: $('#gre').value, key: $('#grk').value, days: $('#grd').value || null }); toast('Done.'); }
    catch (err) { toast(err.message); }
    busy(b, false);
  }));
}
render();
