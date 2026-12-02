// Shared by every store, account and member page: header and footer, the API helper, the signed-in person,
// money formatting and first-touch attribution (which channel brought this person: Instagram, TikTok, YouTube…).
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function api(path, payload, method) {
  const r = await fetch(path, {
    method: method || (payload ? 'POST' : 'GET'), credentials: 'same-origin',
    headers: payload ? { 'Content-Type': 'application/json' } : {}, body: payload ? JSON.stringify(payload) : undefined,
  });
  const d = await r.json().catch(() => ({ ok: false, error: 'Something went wrong. Please try again.' }));
  if (!r.ok || d.ok === false) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { status: r.status, data: d });
  return d;
}

export function money(cents, cur = 'aud') {
  const sym = { aud: 'A$', usd: 'US$', nzd: 'NZ$', gbp: '£', eur: '€' }[cur] || '';
  const v = cents / 100;
  return sym + (Number.isInteger(v) ? v : v.toFixed(2));
}
export const per = i => (i === 'month' ? ' / month' : i === 'year' ? ' / year' : '');

// ---------- attribution: first touch wins, kept 90 days ----------
const SRC_KEY = 'az_src';
(function capture() {
  try {
    const q = new URLSearchParams(location.search);
    const fresh = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref'].some(k => q.get(k));
    const prev = JSON.parse(localStorage.getItem(SRC_KEY) || 'null');
    if (prev && Date.now() - prev.at < 90 * 864e5) return;
    let referrer = '';
    try { const h = new URL(document.referrer).hostname; if (h && h !== location.hostname) referrer = document.referrer.slice(0, 200); } catch {}
    if (!fresh && !referrer && prev) return;
    const src = { at: Date.now(), landing: location.pathname, referrer };
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref']) if (q.get(k)) src[k] = q.get(k).slice(0, 80);
    if (!src.utm_source && referrer) {
      const h = new URL(referrer).hostname;
      src.utm_source = /instagram/.test(h) ? 'instagram' : /facebook|fb\./.test(h) ? 'facebook' : /tiktok/.test(h) ? 'tiktok' : /youtu/.test(h) ? 'youtube' : /google/.test(h) ? 'google' : h;
    }
    localStorage.setItem(SRC_KEY, JSON.stringify(src));
  } catch {}
})();
export const source = () => { try { return JSON.parse(localStorage.getItem(SRC_KEY) || 'null'); } catch { return null; } };

// ---------- the person ----------
let mePromise = null;
export const me = () => (mePromise ||= api('/api/me').catch(() => ({ user: null, access: [] })));
export const isMember = m => !!m?.user && (m.access.includes('*') || m.access.includes('app'));

// ---------- chrome ----------
const MARK = '/assets/mark-3d-chrome-160.webp';
export function chrome(active = '') {
  const header = document.createElement('header');
  header.className = 'nav';
  header.innerHTML = `<div class="in"><a class="brand" href="/" aria-label="Azarites home"><img src="${MARK}" alt="" width="44" height="29"><span>AZARITES</span></a>
    <nav aria-label="Main"><a class="hide-m" href="/shop/" ${active === 'shop' ? 'aria-current="page"' : ''}>Shop</a><a class="hide-m" href="/shop/#free" ${active === 'free' ? 'aria-current="page"' : ''}>Free</a><a href="/join/" ${active === 'join' ? 'aria-current="page"' : ''}>Membership</a><a href="/signin/" data-acct>Sign in</a></nav></div>`;
  document.body.prepend(header);
  const footer = document.createElement('footer');
  footer.innerHTML = `<div class="in"><div class="row spread"><a class="brand" href="/"><img src="${MARK}" alt="" width="44" height="29"><span>AZARITES</span></a>
    <div class="row"><a href="/shop/">Shop</a><a href="/join/">Membership</a><a href="/letter/">The Letter</a><a href="/account/">Account</a><a href="/privacy">Privacy</a><a href="/terms/">Terms</a><a href="https://instagram.com/azarites" rel="noopener">@azarites</a></div></div>
    <p class="crisis">If you're struggling, reach out to a pastor, mentor, friend or family member. In an emergency, call your local emergency number (000 in Australia). Azarites is coaching and education, not medical or mental health treatment.</p></div>`;
  document.body.append(footer);
  me().then(m => {
    const a = $('[data-acct]', header);
    if (m.user) { a.textContent = isMember(m) ? 'Open app' : 'Account'; a.href = isMember(m) ? '/app/' : '/account/'; }
  });
}

export function toast(text, ms = 3200) {
  const t = document.createElement('div'); t.className = 'toast'; t.role = 'status'; t.textContent = text;
  document.body.append(t); setTimeout(() => t.remove(), ms);
}
export function busy(btn, on, label) {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.textContent; btn.disabled = true; btn.textContent = label || 'One moment…'; }
  else { btn.disabled = false; btn.textContent = btn.dataset.label || btn.textContent; }
}
export function showMsg(el, text, kind = 'err') { if (!el) return; el.hidden = !text; el.className = 'msg ' + kind; el.textContent = text || ''; }

// Sign out here and forget the app's offline copy on this device.
export async function signOut(everywhere = false) {
  try { await api('/api/auth/signout', { everywhere }); } catch {}
  try { const regs = await navigator.serviceWorker?.getRegistrations?.(); for (const r of regs || []) await r.unregister(); } catch {}
  try { for (const k of await caches.keys()) await caches.delete(k); } catch {}
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('azr.')) localStorage.removeItem(k); } catch {}
  location.href = '/';
}
