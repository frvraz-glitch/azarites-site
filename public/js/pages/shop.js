import { $, esc, api, money, per, chrome } from '../store.js';
chrome('shop');

const href = p => (p.type === 'free' ? `/free/${p.slug}` : p.type === 'membership' ? '/join/' : `/shop/${p.slug}`);
const priceLine = (p, cur) => {
  if (p.type === 'free') return 'Free';
  if (p.status === 'waitlist') return 'Waitlist open';
  if (p.status === 'apply') return 'Apply';
  const pr = p.prices?.[0];
  return pr?.amount ? money(pr.amount, cur) + per(pr.interval) : '';
};
const card = (p, cur) => `<a class="card" href="${href(p)}">
  <div class="pic${p.type === 'free' ? ' tall' : ''}" style="background-image:url('${esc(p.image || '/assets/mark-3d-chrome.webp')}')" role="img" aria-label=""></div>
  <div class="body"><span class="lab">${esc({ free: 'Free', call: 'One-to-one', coaching: 'Coaching', cohort: 'Cohort', download: 'Download', bundle: 'Bundle', course: 'Course', ai: 'Custom AI', newsletter: 'Letter', membership: 'Membership' }[p.type] || p.type)}</span>
  <h3>${esc(p.title)}</h3><p class="muted small">${esc(p.tagline || '')}</p>
  <div class="foot"><span>${esc(priceLine(p, cur))}</span><span aria-hidden="true">→</span></div></div></a>`;

async function render() {
  const main = $('#main');
  let data;
  try { data = await api('/api/catalog'); }
  catch { main.innerHTML = `<div class="in head"><h1>The store</h1><p class="muted" style="margin-top:16px">The store is waking up. Refresh in a moment.</p></div>`; return; }
  const { products, currency: cur } = data;
  const of = t => products.filter(p => t.includes(p.type));
  const member = products.find(p => p.type === 'membership' && p.featured);
  const free = of(['free']).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  const hero = free.find(p => p.featured), rest = free.filter(p => p !== hero);
  const guide = of(['call', 'coaching']);
  const cohorts = of(['cohort']);
  const goods = of(['download', 'bundle', 'course', 'ai', 'newsletter']);
  const mp = member?.prices?.[0];
  main.innerHTML = `
  <section class="in head stack"><p class="lab">The Azarites store</p><h1>Start where<br>you stand.</h1>
    <p class="muted mid" style="font-size:19px">Free tools to begin today. The membership to keep walking. A coach when you need a guide.</p></section>
  ${member ? `<section class="in" style="padding-bottom:56px"><div class="feature">
    <div class="pic" style="background-image:url('${esc(member.image)}');background-size:46%"></div>
    <div class="body stack"><p class="lab">Membership</p><h2>${esc(member.title)}</h2><p class="muted">${esc(member.tagline)}</p>
      <ul class="ticks small">${member.description.slice(0, 4).map(d => `<li>${esc(d)}</li>`).join('')}</ul>
      <div class="row" style="margin-top:20px"><a class="btn primary" href="/join/">Join${mp ? ' · ' + money(mp.amount, cur) + per(mp.interval) : ''}</a><span class="small dim">Cancel in one click.</span></div></div></div></section>` : ''}
  ${free.length ? `<section class="band raised" id="free"><div class="in stack-l"><div class="stack"><p class="lab">Free tools</p><h2>Free. Built on Scripture.</h2><p class="muted mid">Honest about the evidence. Leave an email, and they're yours.</p></div>
    ${hero ? `<div class="feature"><div class="pic" style="background-image:url('${esc(hero.image)}');background-size:cover"></div>
      <div class="body stack"><p class="lab">Start here</p><h2>${esc(hero.title)}</h2><p class="muted">${esc(hero.tagline || '')}</p>
      <ul class="ticks small">${(hero.description || []).map(d => `<li>${esc(d)}</li>`).join('')}</ul>
      <div class="row" style="margin-top:16px"><a class="btn primary" href="/free/${esc(hero.slug)}">Get it free</a></div></div></div>` : ''}
    ${rest.length ? `<div class="stack"><p class="lab">More free tools</p><div class="grid">${rest.map(p => card(p, cur)).join('')}</div></div>` : ''}</div></section>` : ''}
  ${guide.length ? `<section class="band"><div class="in stack-l"><div class="stack"><p class="lab">One-to-one</p><h2>Walk with a coach.</h2></div><div class="grid">${guide.map(p => card(p, cur)).join('')}</div></div></section>` : ''}
  ${cohorts.length ? `<section class="band raised"><div class="in stack-l"><div class="stack"><p class="lab">Cohorts</p><h2>Walk together.</h2></div><div class="grid">${cohorts.map(p => card(p, cur)).join('')}</div></div></section>` : ''}
  ${goods.length ? `<section class="band"><div class="in stack-l"><div class="stack"><p class="lab">Resources</p><h2>Guides and tools.</h2></div><div class="grid">${goods.map(p => card(p, cur)).join('')}</div></div></section>` : ''}`;
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  const q = new URLSearchParams(location.search);
  if (q.get('paypal')) main.insertAdjacentHTML('afterbegin', `<div class="in" style="padding-top:20px"><p class="msg err">${q.get('paypal') === 'expired' ? 'That PayPal checkout timed out. Nothing was charged. Try again.' : 'PayPal didn\'t complete the payment. Nothing was charged.'}</p></div>`);
}
render();
