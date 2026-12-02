// Sign in or create an account: Google, Apple, an emailed link or code, or a texted code. One account either way.
import { $, $$, esc, api, chrome, me, source, busy, showMsg } from '../store.js';
chrome();

const q = new URLSearchParams(location.search);
const next = (q.get('next') || '/account/').startsWith('/') && !(q.get('next') || '').startsWith('//') ? (q.get('next') || '/account/') : '/account/';
const G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>';
const A = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>';

async function render() {
  const m = await me();
  if (m.user && !q.get('switch')) { location.replace(next); return; }
  const methods = await api('/api/auth/methods').catch(() => ({}));
  const notes = { expired: 'That link has expired or was already used. Ask for a new one below.', failed: 'That sign-in didn\'t finish. Try again, or use another way.', unavailable: 'That sign-in option isn\'t switched on yet. Use another way below.' };
  const note = Object.keys(notes).find(k => q.get(k));
  const forApp = next.startsWith('/app');
  $('#main').innerHTML = `<div class="in"><div class="auth stack-l">
    <div class="stack"><p class="lab">${forApp ? 'Members' : 'Your account'}</p><h1 style="font-size:clamp(30px,6vw,44px)">${forApp ? 'Open the app' : 'Sign in'}</h1>
      <p class="muted">New here? The same steps create your account. Use the email you bought with, or sign in any way and your purchase follows you from this browser.</p></div>
    ${note ? `<p class="msg err">${notes[note]}</p>` : ''}
    <div class="prov">
      ${methods.google ? `<a class="btn" href="/api/auth/google?next=${encodeURIComponent(next)}">${G}Continue with Google</a>` : ''}
      ${methods.apple ? `<a class="btn" href="/api/auth/apple?next=${encodeURIComponent(next)}">${A}Continue with Apple</a>` : ''}
    </div>
    ${methods.google || methods.apple ? '<div class="or">or</div>' : ''}
    ${methods.email && methods.phone ? `<div class="seg" role="group" aria-label="Sign in with">
      ${methods.email ? '<button type="button" data-mode="email" aria-pressed="true">Email</button>' : ''}${methods.phone ? `<button type="button" data-mode="phone" aria-pressed="${!methods.email}">Mobile</button>` : ''}</div>
    <form id="f1" class="stack" novalidate>
      <div data-for="email"><label class="f" for="email">Email</label><input id="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"></div>
      <div data-for="phone" hidden><label class="f" for="phone">Mobile number</label><input id="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="0412 345 678"></div>
      <button class="btn primary block" id="send">Send my code</button>
    </form>
    <form id="f2" class="stack" hidden novalidate>
      <p class="muted" id="sentto"></p>
      <div><label class="f" for="code">6-digit code</label><input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" pattern="[0-9]*"></div>
      <button class="btn primary block" id="verify">Sign in</button>
      <button class="link small" type="button" id="back">Use a different ${'email or number'}</button>
    </form>` : (methods.google || methods.apple ? '' : '<p class="msg">Sign-in is being set up. Check back shortly.</p>')}
    <p id="msg" class="msg" hidden role="alert"></p>
    <p class="tiny dim">No passwords, ever. Codes work once and expire in 20 minutes. <a href="/privacy">Privacy</a>.</p>
  </div></div>`;
  let mode = methods.email ? 'email' : 'phone', target = '';
  const setMode = md => { mode = md; $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === md)); $$('[data-for]').forEach(d => d.hidden = d.dataset.for !== md); };
  if (methods.email || methods.phone) setMode(mode);
  $$('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  const msg = $('#msg');
  $('#f1')?.addEventListener('submit', async e => {
    e.preventDefault(); showMsg(msg, '');
    const btn = $('#send'); busy(btn, true, 'Sending…');
    try {
      if (mode === 'email') { target = $('#email').value.trim(); await api('/api/auth/email/start', { email: target, next }); $('#sentto').innerHTML = `A code and a sign-in link are on their way to <b>${esc(target)}</b>. Tap the link, or enter the code here.`; }
      else { const d = await api('/api/auth/phone/start', { phone: $('#phone').value }); target = d.phone; $('#sentto').innerHTML = `A code is on its way to <b>${esc(target)}</b> by text.`; }
      $('#f1').hidden = true; $('#f2').hidden = false; $$('.seg, .prov, .or').forEach(x => x.hidden = true); $('#code').focus();
    } catch (err) { showMsg(msg, err.message); }
    busy(btn, false);
  });
  $('#f2')?.addEventListener('submit', async e => {
    e.preventDefault(); showMsg(msg, '');
    const btn = $('#verify'); busy(btn, true, 'Checking…');
    try {
      const d = await api(`/api/auth/${mode}/verify`, mode === 'email' ? { email: target, code: $('#code').value, next, source: source() } : { phone: target, code: $('#code').value, next, source: source() });
      location.href = d.next || next;
    } catch (err) { showMsg(msg, err.message); busy(btn, false); }
  });
  $('#back')?.addEventListener('click', () => { $('#f1').hidden = false; $('#f2').hidden = true; $$('.seg, .prov, .or').forEach(x => x.hidden = false); });
}
render();
