// Growth in Coach: the WHO-5 wellbeing check (Frame → Wellbeing, #/frame/wellbeing) and this week's
// invitations (a card on Home). Data: state.growth = { invites: { [weekStart]: { [id]: dateKey } }, who5: [{ date, items, score }] }.
import { state, save, todayKey } from '../store.js';
import { esc, fmtDate, addDays, weekStart, daysBetween, refLink, howTo, toast } from '../ui.js';
import { WHO5, WHO5_SCALE, WHO5_EVERY, who5Band, INVITATIONS, FACES } from '../data/growth.js';

const g = () => (state.growth ||= { invites: {}, who5: [] });
const lastWho5 = () => [...(g().who5 || [])].sort((a, b) => b.date.localeCompare(a.date))[0];
export const who5Due = (t = todayKey()) => { const l = lastWho5(); return !l || daysBetween(l.date, t) >= WHO5_EVERY; };
let draft = null;

// ---------- Frame → Wellbeing ----------
export function wellbeingTab() {
  const t = todayKey(), l = lastWho5(), due = who5Due(t) || draft;
  const hist = [...(g().who5 || [])].sort((a, b) => a.date.localeCompare(b.date)).slice(-8);
  const spark = hist.length > 1 ? `<div class="gw-spark" aria-label="Your last ${hist.length} checks">${hist.map(h => `<span style="height:${Math.max(6, h.score)}%" title="${fmtDate(h.date)}: ${h.score}"></span>`).join('')}</div>` : '';
  const care = l && who5Band(l.score) === 'low' ? `<section class="card gw-care" role="note"><p class="h3">This reading is low. You are not alone in it.</p>
      <p class="small">Please tell your coach or someone you trust this week, and book a time with your GP or a counsellor to talk it through. If you are in danger or thinking of ending your life, call <a href="tel:000">000</a>, or Lifeline on <a href="tel:131114">13 11 14</a> (Australia), now.</p>
      <p class="small muted">${refLink('Psalm 34:18')}</p>
      <div class="row gap wrap"><a class="btn" href="#/connect">Message your coach</a><a class="btn ghost" href="#/frame/help">Who to call</a></div></section>` : '';
  const form = due ? `<form class="gw-who5" data-who5>
      <p class="muted small">Over the last two weeks…</p>
      ${WHO5.map((q, i) => `<fieldset><legend>${esc(q)}</legend><div class="gw-scale">${WHO5_SCALE.map((s, v) => `<label title="${s}"><input type="radio" name="q${i}" value="${v}" ${draft?.[i] === v ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>`).join('')}
      <p class="muted small">0 at no time · 5 all of the time</p>
      <button class="btn primary wide">Save this check</button></form>`
    : `<div class="gw-take"><span aria-hidden="true">📝</span><div class="grow"><b>Take the check now</b><span class="muted small">Five questions, about a minute. Next one is due ${fmtDate(addDays(l.date, WHO5_EVERY))}.</span></div></div>
      <button type="button" class="btn primary wide" data-who5-again>Take it now →</button>`;
  return `${howTo('How the wellbeing check works', ['Every two weeks, answer five short questions about the last two weeks.', 'Your score is out of 100. It stays on your device and in your own private space; your coach only sees it if you tell them.', 'A low score is a reason to talk to someone, never a verdict on you.'])}
    <section class="card"><div class="row between center"><div><p class="eyebrow">Wellbeing check · every 2 weeks</p>
      <p class="h3">${l ? `${l.score}<span class="muted small"> / 100 · ${fmtDate(l.date)}</span>` : 'Five questions, one minute'}</p></div>${spark}</div>
      ${form}
      <details class="gw-why"><summary>Why these five questions</summary><p class="small muted">This is the WHO-5 Wellbeing Index from the World Health Organization, used word for word because changing it breaks its validation. A systematic review (Topp et al., 2015) found it a sensitive screening aid for low mood and a useful way to see change over time. It reads how body and mind are carrying life. It doesn't measure your worth or your walk with God: that was settled at the Cross.</p></details>
    </section>${care}`;
}

export function mountWellbeing(root, rerender) {
  const f = root.querySelector('[data-who5]');
  if (f) {
    f.onchange = () => { draft = WHO5.map((_, i) => { const v = f.querySelector(`[name=q${i}]:checked`); return v ? +v.value : null; }); };
    f.onsubmit = e => {
      e.preventDefault();
      const items = WHO5.map((_, i) => +(f.querySelector(`[name=q${i}]:checked`)?.value ?? -1));
      if (items.some(v => v < 0)) { toast('Answer all five first.'); return; }
      const score = items.reduce((a, b) => a + b, 0) * 4, t = todayKey();
      g().who5 = (g().who5 || []).filter(x => x.date !== t); g().who5.push({ date: t, items, score });
      draft = null; save(); toast(`Saved: ${score} / 100.`); rerender();
    };
  }
  root.querySelector('[data-who5-again]')?.addEventListener('click', () => { draft = []; rerender(); });
}

// ---------- Home: this week's invitations ----------
const weekIndex = ws => Math.floor(daysBetween('2026-01-05', ws) / 7);
function invitesFor(ws) {
  const i = weekIndex(ws);
  return FACES.map(([f, name], j) => { const list = INVITATIONS[f]; return { face: name, ...list[(((i + j) % list.length) + list.length) % list.length] }; });
}
export function invitesCard() {
  const t = todayKey(), ws = weekStart(t), inv = invitesFor(ws), done = g().invites[ws] || {};
  const n = inv.filter(x => done[x.id]).length;
  return `<section class="card gw-inv-card"><div class="row between center"><p class="eyebrow">This week's invitations</p><span class="muted small">${n}/${inv.length}</span></div>
    <p class="muted small">One small practice for each part of life. Take what serves you this week; there's no score to keep.</p>
    <ul class="gw-inv">${inv.map(x => `<li class="${done[x.id] ? 'done' : ''}"><button type="button" class="gw-tick" data-invite="${x.id}" aria-pressed="${!!done[x.id]}" aria-label="${done[x.id] ? 'Kept' : 'Mark kept'}: ${esc(x.t)}">${done[x.id] ? '✓' : ''}</button>
      <span><span class="gw-face">${x.face}</span><br>${esc(x.t)} <span class="small">${refLink(x.ref)}</span></span></li>`).join('')}</ul>
    ${who5Due(t) ? '<a class="btn ghost small" href="#/frame/wellbeing">Your two-weekly wellbeing check is ready →</a>' : ''}
  </section>`;
}
export function mountInvites(root, rerender) {
  const t = todayKey(), ws = weekStart(t);
  root.querySelectorAll('[data-invite]').forEach(b => b.onclick = () => {
    const wk = (g().invites[ws] ||= {}); const id = b.dataset.invite;
    if (wk[id]) delete wk[id]; else { wk[id] = t; toast('Kept. Thank God for the grace in it.'); }
    save(); rerender();
  });
}
