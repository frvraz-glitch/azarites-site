// The Azarites Letter: subscribe free (Kit), read the archive. Paid issues open for members.
import { $, $$, esc, api, chrome, source, busy, showMsg } from '../store.js';
chrome();
const id = new URLSearchParams(location.search).get('i');

async function render() {
  if (id) {
    try {
      const d = await api('/api/letter/issue?id=' + encodeURIComponent(id));
      const l = d.issue;
      $('#main').innerHTML = `<div class="in mid" style="padding:48px 16px 72px"><p class="small"><a class="muted" href="/letter/">← The Letter</a></p><div class="stack-l" style="margin-top:20px"><div class="stack"><p class="lab">${esc(l.date || '')}${l.paid ? ' · Members' : ''}</p><h1 style="font-size:clamp(28px,5vw,44px)">${esc(l.title)}</h1></div>
        ${d.locked ? `<div class="card"><div class="body stack"><p class="muted">${esc(l.summary || '')}</p><p>This letter is for members.</p><div class="row"><a class="btn primary sm" href="/join/">Join</a><a class="btn sm" href="/signin/?next=${encodeURIComponent(location.pathname + location.search)}">Sign in</a></div></div></div>` : `<div class="stack" style="max-width:68ch">${l.body}</div>`}</div></div>`;
    } catch { $('#main').innerHTML = '<div class="in head"><p class="muted">That letter isn\'t here.</p></div>'; }
    return;
  }
  const d = await api('/api/letter').catch(() => ({ issues: [] }));
  $('#main').innerHTML = `<div class="in mid" style="padding:56px 16px 72px"><div class="stack-l">
    <div class="stack"><p class="lab">The Azarites Letter</p><h1>Word first.</h1><p class="muted" style="font-size:19px">A short letter for anyone who wants every part of life brought under Christ. Free. One click to leave.</p></div>
    <form id="f" class="stack" style="max-width:460px" novalidate><label class="f" for="em">Email</label><input id="em" type="email" autocomplete="email" required placeholder="you@example.com"><button class="btn primary" id="go">Get the Letter</button><p id="msg" class="msg" hidden></p></form>
    ${d.issues.length ? `<div class="stack"><p class="lab">Archive</p>${d.issues.map(l => `<a class="card" href="/letter/?i=${esc(l.id)}"><div class="body"><span class="lab">${esc(l.date || '')}${l.paid ? ' · Members' : ''}</span><h3>${esc(l.title)}</h3><p class="muted small">${esc(l.summary || '')}</p></div></a>`).join('')}</div>` : '<p class="muted small">The archive opens with the first letter.</p>'}
  </div></div>`;
  $('#f').addEventListener('submit', async e => {
    e.preventDefault(); const btn = $('#go'); busy(btn, true, 'Adding you…');
    try {
      const body = new FormData(); body.append('email_address', $('#em').value); body.append('fields[guide]', 'letter');
      const r = await fetch('https://app.kit.com/forms/10254409/subscriptions', { method: 'POST', body, headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error();
      btn.hidden = true; showMsg($('#msg'), 'You\'re in. Check your inbox to confirm.', 'ok');
    } catch { busy(btn, false); showMsg($('#msg'), 'That didn\'t go through. Check the email and try again.'); }
  });
}
render();
