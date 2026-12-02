// RITES 30 (26 Nov 2026): a thirty-day track. One small act a day, five pillars every week, a little heavier each week.
// The pillar follows the weekday: Mon Faith, Tue Frame, Wed Fitness, Thu Family, Fri Field, Sat look back, Sun rest.
// The first cohort begins Fri 1 Jan 2027 (Aziel, 26 Nov); after that date a man begins on the day he taps Begin.
// Day 0 and day 29 hold a quick 1 to 5 score for each pillar, shown side by side at the end.
// No streaks and no shame: a missed day stays open, and nobody is asked to catch up.
// Wording is a draft for Aziel to rewrite; verses are references to check before public use.
import { state, save, todayKey } from '../store.js';
import { esc, refLink, icons, addDays, daysBetween, fmtDate, PILLARS } from '../ui.js';
import { rerender } from '../app.js';
import { DOW, WEEKS, WEEKNOTE, wk, dw as dwK, pillar as pillarK, act as actK } from '../data/rites30.js';

const FIVE = ['faith', 'frame', 'fitness', 'family', 'field'];
const r30 = () => (state.journey.rites30 ||= { start: '', done: {}, scores: {} });
const COHORT = '2027-01-01';
const beginKey = (t = todayKey()) => t < COHORT ? COHORT : t;
const dw = d => dwK(d, r30().start || beginKey()), pillar = d => pillarK(d, r30().start || beginKey()), act = d => actK(d, r30().start || beginKey());
// Day number today: 0 before the start, 1 to 30 during, 31 after.
export function dayNow() { const s = r30().start; if (!s) return -1; const n = daysBetween(s, todayKey()) + 1; return n < 1 ? 0 : n > 30 ? 31 : n; }
const colour = d => PILLARS[pillar(d).toLowerCase()]?.color || 'var(--amber)';
const dateFor = d => fmtDate(addDays(r30().start, d - 1), { weekday: 'short', day: 'numeric', month: 'short' });

function scoreForm(key, title, note) {
  const cur = r30().scores[key] || {};
  return `<section class="card" data-score="${key}"><p class="eyebrow">${title}</p><p class="small muted">${note}</p>
    ${FIVE.map(p => `<label class="r30-sl" for="r30-${key}-${p}"><span style="color:${PILLARS[p].color}">${PILLARS[p].name}</span>
      <input type="range" min="1" max="5" step="1" id="r30-${key}-${p}" data-p="${p}" value="${cur[p] ?? 3}"><output>${cur[p] ?? 3}</output></label>`).join('')}
    <button class="btn ${r30().scores[key] ? 'ghost' : 'primary'}" type="button" data-save-score="${key}">${r30().scores[key] ? 'Update' : 'Save my scores'}</button></section>`;
}

function compare() {
  const a = r30().scores[0], b = r30().scores[29]; if (!a || !b) return '';
  return `<section class="card"><p class="eyebrow">Day 0 beside day 29</p>
    <div class="r30-cmp">${FIVE.map(p => { const d = b[p] - a[p]; return `<div><span style="color:${PILLARS[p].color}">${PILLARS[p].name}</span><b>${a[p]} → ${b[p]}</b><i>${d > 0 ? '+' + d : d === 0 ? 'steady' : d}</i></div>`; }).join('')}</div>
    <p class="small muted">The numbers describe the month, never the man. You were loved on day 0.</p></section>`;
}

function invite() {
  const m = beginKey();
  return `<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">Thirty days, five pillars, one rhythm.</p>
    <p class="small" style="color:var(--soft)">One small act a day. Monday Faith, Tuesday Frame, Wednesday Fitness, Thursday Family, Friday Field. Saturday you look back. Sunday you rest. Each week is a little heavier.</p>
    <p class="small muted">Nothing here earns you anything with God. In Christ the verdict is already in.</p>
    <button class="btn primary" type="button" data-r30-begin="${m}">Begin on ${fmtDate(m, { weekday: 'long', day: 'numeric', month: 'short' })}</button></section>`;
}

function todayCard(n) {
  if (n === 0) return `<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">Day 1 is ${dateFor(1)}.</p><p class="small muted">Until then, score where you stand today.</p></section>`;
  if (n === 31) return `<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">The thirty days are done. The rhythm stays.</p><p class="small muted">Choose one rite to carry forward, and one man to bring next time.</p></section>`;
  const a = act(n), done = !!r30().done[n];
  return `<section class="card" style="--pc:${colour(n)}"><div class="row between center"><p class="eyebrow">Day ${n} of 30 · ${pillar(n)}</p><span class="small muted">${WEEKS[n > 28 ? 4 : wk(n)]}</span></div>
    <p class="h3">${esc(a[0])}</p><p class="small muted">${refLink(a[1])}</p>
    <button class="btn ${done ? 'ghost' : 'primary'}" type="button" data-r30-done="${n}">${done ? 'Done ✓ (tap to undo)' : dw(n) === 6 && n < 29 ? 'I am resting' : 'Done'}</button></section>`;
}

function list(n) {
  let out = '';
  for (let k = 0; k < 5; k++) {
    const from = k * 7 + 1, to = k < 4 ? k * 7 + 7 : 30; let rows = '';
    for (let d = from; d <= to; d++) {
      const a = act(d), done = !!r30().done[d], open = n >= d;
      rows += `<li class="${done ? 'done' : d === n ? 'now' : open ? '' : 'ahead'}"><span class="fw-n" aria-hidden="true">${done ? '✓' : d}</span>
        <div><b>${pillar(d)} · ${DOW[dw(d)]} ${dateFor(d)}</b><span class="small muted">${esc(a[0])}</span>${open && !done && d !== n ? `<button class="link small" type="button" data-r30-done="${d}">Mark done</button>` : ''}</div></li>`;
    }
    out += `<section class="card fw-card"><p class="eyebrow">${k < 4 ? 'Days ' + from + ' to ' + to + ' · ' : ''}${WEEKS[k]}</p><p class="small muted">${WEEKNOTE[k]}</p><ol class="fw-list">${rows}</ol></section>`;
  }
  return out;
}

export function render() {
  const back = `<a class="back" href="#/home">${icons.back}Back</a>`;
  if (!r30().start) return back + invite();
  const n = dayNow(), walked = Object.values(r30().done).filter(Boolean).length;
  return `${back}<style>${CSS}</style>
    <p class="eyebrow">RITES 30 · ${walked} of 30 walked</p>
    ${todayCard(n)}
    ${n <= 1 || !r30().scores[0] ? scoreForm(0, 'Day 0 · where I stand', '1 is absent, 5 is steady. Be honest; nobody marks this.') : ''}
    ${n >= 29 ? scoreForm(29, 'Day 29 · where I stand now', 'Score the same five again, then look at them side by side.') : ''}
    ${compare()}
    ${list(n)}
    <p class="small muted">This is spiritual formation and everyday habit. It is not medical or mental-health treatment and does not replace either. On the fasting day, choose the screen fast if you have any health condition or a history of difficulty with food. If you are in crisis, contact your local emergency or crisis service now.</p>
    <button class="link small" type="button" data-r30-reset>Stop this track</button>`;
}

export function mount(root) {
  root.querySelector('[data-r30-begin]')?.addEventListener('click', e => { const j = r30(); j.start = e.currentTarget.dataset.r30Begin; j.done = {}; j.scores = {}; save(); rerender(); });
  root.querySelectorAll('[data-r30-done]').forEach(b => b.addEventListener('click', () => { const d = +b.dataset.r30Done, j = r30(); if (j.done[d]) delete j.done[d]; else j.done[d] = todayKey(); save(); rerender(); }));
  root.querySelectorAll('.r30-sl input').forEach(i => i.addEventListener('input', () => { i.nextElementSibling.textContent = i.value; }));
  root.querySelectorAll('[data-save-score]').forEach(b => b.addEventListener('click', () => {
    const key = b.dataset.saveScore, box = b.closest('[data-score]'), s = {};
    box.querySelectorAll('input[data-p]').forEach(i => { s[i.dataset.p] = +i.value; });
    r30().scores[key] = s; save(); rerender();
  }));
  root.querySelector('[data-r30-reset]')?.addEventListener('click', e => {
    const b = e.currentTarget;
    if (b.dataset.sure) { state.journey.rites30 = { start: '', done: {}, scores: {} }; save(); rerender(); }
    else { b.dataset.sure = '1'; b.textContent = 'Tap again to stop and clear the thirty days'; }
  });
}

// A small card for Home: an invitation before the track starts, today's act while it runs.
export function ritesCard() {
  const j = r30();
  if (!j.start) return `<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">Thirty days, five pillars, one rhythm.</p><a class="btn ghost" href="#/rites30">See the thirty days</a></section>`;
  const n = dayNow(); if (n === 31 && j.scores[29]) return '';
  if (n < 1 || n > 30) return `<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">${n === 0 ? 'Day 1 is ' + dateFor(1) + '.' : 'Finish with your day 29 scores.'}</p><a class="btn ghost" href="#/rites30">Open RITES 30</a></section>`;
  const a = act(n), done = !!j.done[n];
  return `<section class="card"><p class="eyebrow">RITES 30 · Day ${n} · ${pillar(n)}</p><p class="h3">${done ? 'Done for today.' : esc(a[0])}</p><a class="btn ${done ? 'ghost' : 'primary'}" href="#/rites30">${done ? 'See the thirty days' : 'Open today'}</a></section>`;
}

const CSS = `
.r30-sl{display:grid;grid-template-columns:80px 1fr 24px;gap:10px;align-items:center;min-height:44px;font-size:14px}
.r30-sl output{text-align:right;font-variant-numeric:tabular-nums}
.r30-cmp{display:grid;gap:8px}.r30-cmp div{display:grid;grid-template-columns:80px 1fr auto;gap:10px;align-items:baseline;font-size:14px}
.r30-cmp b{font-variant-numeric:tabular-nums}.r30-cmp i{font-style:normal;opacity:.7}
`;
