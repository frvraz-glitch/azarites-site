// RITES 30 (26 Nov 2026): a thirty-day track. One small act a day, five pillars every week, a little heavier each week.
// The pillar follows the weekday: Mon Faith, Tue Frame, Wed Fitness, Thu Family, Fri Field, Sat look back, Sun rest.
// The first cohort begins Fri 1 Jan 2027 (Aziel, 26 Nov); after that date a man begins on the day he taps Begin.
// Day 0 and day 29 hold a quick 1 to 5 score for each pillar, shown side by side at the end.
// No streaks and no shame: a missed day stays open, and nobody is asked to catch up.
// 1 Dec 2026 (Aziel): redesigned as one calm screen: a hero for today, a thirty-stone path, week chapters, pillar meters,
// a private focus line and a Saturday look-back note. The owner's trial starts by itself (see autoStart). Acts and verses live in data/rites30.js and are unchanged.
// Wording is a draft for Aziel to rewrite; verses are references to check before public use.
import { state, save, todayKey } from '../store.js';
import { esc, refLink, icons, addDays, daysBetween, fmtDate, PILLARS, sheet, closeSheet, toast } from '../ui.js';
import * as timer from '../timer.js';
import { rerender } from '../app.js';
import { isCoach } from '../connect.js';
import { DOW, WEEKS, WEEKNOTE, wk, dw as dwK, pillar as pillarK, act as actK } from '../data/rites30.js';

const FIVE = ['faith', 'frame', 'fitness', 'family', 'field'];
const r30 = () => (state.journey.rites30 ||= { start: '', done: {}, scores: {} });
const COHORT = '2027-01-01';
const beginKey = (t = todayKey()) => t < COHORT ? COHORT : t;
const START_KEY = () => r30().start || beginKey();
const dw = d => dwK(d, START_KEY()), pillar = d => pillarK(d, START_KEY()), act = d => actK(d, START_KEY());
// Day number today: 0 before the start, 1 to 30 during, 31 after; -1 when no track is set.
export function dayNow() { const s = r30().start; if (!s) return -1; const n = daysBetween(s, todayKey()) + 1; return n < 1 ? 0 : n > 30 ? 31 : n; }
const dateFor = d => fmtDate(addDays(START_KEY(), d - 1), { weekday: 'short', day: 'numeric', month: 'short' });
const dateOnly = d => fmtDate(addDays(START_KEY(), d - 1), { day: 'numeric', month: 'short' });
const weekOf = d => d > 28 ? 4 : wk(d);
// Saturday and Sunday and the last two days are not one of the five pillars; they get their own quiet tones.
const TONE = { review: '#FFFFFF', sabbath: '#9A9DAB', measure: '#FFFFFF', sent: '#FFFFFF' };
const kind = d => pillar(d).toLowerCase();
const colour = d => PILLARS[kind(d)]?.color || TONE[kind(d)] || 'var(--amber)';
const NOTE_FOR = { review: 'Look back', sabbath: 'Rest', measure: 'Measure', sent: 'Sent' };
const label = d => PILLARS[kind(d)]?.name || NOTE_FOR[kind(d)] || pillar(d);
const glyph = d => icons[kind(d)] || '';
const walkedCount = () => Object.values(r30().done).filter(Boolean).length;

// ---- The owner's trial month starts by itself (1 Dec 2026, Aziel). Only the owner, only before the cohort date,
// only once: a kept trial record (rites30Trial) means the trial has been walked and the launch run is next. ----
export function autoStart(owner = isCoach) {
  if (!owner() || todayKey() >= COHORT) return false;
  const j = r30();
  if (j.trial || state.journey.rites30Trial) return false;
  j.start = todayKey(); j.trial = true; // an earlier "Begin on 1 Jan" is replaced: day 1 had not come, so nothing is lost
  j.done ||= {}; j.scores ||= {};
  save(); return true;
}
// isCoach() turns true a moment after first paint (the claude.ai connection has to open). Re-check for a short while.
let watching = false;
function watchOwner() {
  if (watching || todayKey() >= COHORT || r30().trial || state.journey.rites30Trial) return;
  watching = true; let tries = 0;
  const t = setInterval(() => {
    tries++;
    if (isCoach()) { clearInterval(t); watching = false; if (autoStart()) rerender(); }
    else if (tries > 24 || !/^#\/(rites30|home)?$/.test(location.hash || '#/')) { clearInterval(t); watching = false; }
  }, 700);
}
const trialBtn = () => isCoach() && todayKey() < COHORT && !r30().trial
  ? `<button class="btn" type="button" data-r30-begin="${todayKey()}" data-trial="1">Run my trial from today</button><p class="small muted">Owner only: walk the thirty days now, before the first cohort begins on 1 January.</p>` : '';


// ---- "Do it here" (1 Dec 2026): each act can be done inside the app. The act's own wording is never changed; a keyword
// pass over it picks the tools. Writing is always optional, and Done works with every field empty. Entries are private
// (journey.rites30.entries[day]) and are never sent to the coach. ----
const MINS = { ten: 10, twenty: 20, thirty: 30, forty: 40 };
export function plan(d) {
  const t = act(d)[0], tl = t.toLowerCase(), w = dw(d), p = { kind: 'did', fields: [], did: 'What I did, in a line', timer: 0, open: false, family: false, fast: false, audit: false, note: false, rest: false };
  const m = tl.match(/\b(ten|twenty|thirty|forty|\d+)[- ]minutes?\b/); if (m) p.timer = MINS[m[1]] || +m[1];
  if (/\b(john \d+|psalm|gospel chapter)\b/.test(tl)) p.open = true;
  if (d <= 28 && w === 5) return { ...p, kind: 'lookback', note: true, did: '' };
  if (d <= 28 && w === 6) return { ...p, kind: 'rest', rest: true, did: '' };
  if (d === 29) return { ...p, kind: 'audit', audit: true, did: 'What I noticed beside day 0' };
  if (d === 30) return { ...p, kind: 'person', family: true, fields: [['who', 'Who I told', 'A name'], ['a', 'The one rite I carry forward', 'One line']], did: '' };
  if (/loudest lie/.test(tl)) return { ...p, kind: 'write', fields: [['a', 'The loudest lie', 'Write it as it sounds in your head'], ['b', 'The verse that answers it', 'Write the verse in your own hand']], did: '' };
  if (/run the filter/.test(tl)) return { ...p, kind: 'write', fields: [['a', 'One input out of my day', 'What goes'], ['b', 'One better input in', 'What comes in']], did: '' };
  if (/money a job/.test(tl)) return { ...p, kind: 'write', fields: [['a', 'What comes in', 'Income this week'], ['b', 'Where it goes this week', 'One line per job']], did: '' };
  if (/assignment/.test(tl)) return { ...p, kind: 'write', fields: [['a', 'My assignment for 2027', 'One line']], did: '' };
  if (/\b(man|brother|someone|person|conversation)\b/.test(tl)) return { ...p, kind: 'person', family: true, fields: [['who', 'Who', 'A name'], ['did', 'What happened', 'A line or two']], did: '' };
  if (/\bfast\b/.test(tl)) return { ...p, kind: 'fast', fast: true, did: 'What I fasted, and how it went' };
  return p;
}
const FAST_NOTE = 'On the fasting day, choose the screen fast if you have any health condition or a history of difficulty with food.';
const entry = d => (r30().entries ||= {})[d] ||= {};
function panelHtml(d, ctx) {
  const p = plan(d), e = (r30().entries || {})[d] || {}, n = dayNow(), canDo = d <= n && n <= 31, c = colour(d), id = k => `r30-${ctx}-${d}-${k}`;
  const field = ([k, lab, ph]) => `<label class="small" for="${id(k)}" style="color:${c}">${lab}</label><textarea id="${id(k)}" data-entry="${d}" data-k="${k}" rows="2" maxlength="600" placeholder="${esc(ph)}" style="font-size:16px">${esc(e[k] || '')}</textarea>`;
  let h = '';
  if (p.fields.length) h += p.fields.map(field).join('');
  if (p.did) h += field(['did', p.did, 'Optional']);
  if (p.note) { const k = wk(d); h += `<label class="small" for="${id('note')}" style="color:${c}">Look-back note, one line (only for you)</label><textarea id="${id('note')}" data-note="${k}" rows="2" maxlength="240" placeholder="Where was I whole this week, and where scattered?" style="font-size:16px">${esc((r30().notes || {})[k] || '')}</textarea>`; }
  if (p.rest) h += '<p class="small muted">Nothing to complete today. Rest is the whole act.</p>';
  const tools = [];
  if (p.timer && canDo) tools.push(`<button class="btn" type="button" data-r30-timer="${d}" data-min="${p.timer}">Start ${p.timer} minutes</button>`);
  if (p.open) tools.push(`<a class="btn" href="#/faith/read/${refHash(d)}" data-r30-close>Open ${esc(act(d)[1])}</a>`);
  if (p.family) tools.push('<a class="btn" href="#/family" data-r30-close>Open Family</a>');
  if (p.audit) tools.push('<a class="btn" href="#/audit" data-r30-close>Open the Alignment Audit</a>');
  if (tools.length) h += `<div class="r30-tools">${tools.join('')}</div>`;
  if (p.fast) h += `<p class="small muted">${FAST_NOTE}</p>`;
  return canDo && h ? `<div class="r30-do" style="--pc:${c}"><p class="eyebrow" style="color:${c}">Do it here</p>${h}</div>` : '';
}
const refHash = d => (refLink(act(d)[1]).match(/href="#\/faith\/read\/([^"]*)"/) || [, ''])[1];
// One short debounce per field, so typing in a second field never drops the first.
const timers = new WeakMap();
function later(x, fn) { clearTimeout(timers.get(x)); timers.set(x, setTimeout(fn, 400)); }
function wireDo(el, d) {
  el.querySelectorAll('[data-entry]').forEach(x => x.addEventListener('input', () => later(x, () => { entry(d)[x.dataset.k] = x.value; save(); })));
  el.querySelectorAll('[data-note]').forEach(x => x.addEventListener('input', () => later(x, () => { (r30().notes ||= {})[x.dataset.note] = x.value.trim(); save(); })));
  el.querySelector('[data-r30-timer]')?.addEventListener('click', e => {
    const min = +e.currentTarget.dataset.min;
    timer.start('r30-' + d, 'RITES 30 · Day ' + d, [{ label: label(d), sec: min * 60, kind: 'work' }], { onDone: () => { if (!r30().done[d]) { r30().done[d] = todayKey(); save(); } toast('Amen. Day ' + d + ' is walked.'); if (location.hash.startsWith('#/rites30')) rerender(); } });
    toast(min + ' minutes started');
  });
  el.querySelectorAll('[data-r30-close]').forEach(a => a.addEventListener('click', closeSheet));
}

// ---- small drawings ----
function heroRing(n, done, c) {
  const R = 52, C = +(2 * Math.PI * R).toFixed(1);
  return `<svg class="r30-ring" viewBox="0 0 120 120" aria-hidden="true" style="--c:${C}">
    <circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--line)" stroke-width="5"/>
    <circle class="${done ? 'r30-arc' + (justDone === n ? ' closing' : '') : ''}" cx="60" cy="60" r="${R}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="${C}" stroke-dashoffset="${done ? 0 : C}" transform="rotate(-90 60 60)"/></svg>`;
}
let justDone = 0;

function pathPoints() {
  const pts = [], X0 = 34, DX = 49;
  for (let d = 1; d <= 30; d++) {
    const row = Math.floor((d - 1) / 7), j = (d - 1) % 7, rtl = row % 2 === 1;
    const x = X0 + (rtl ? 6 - j : j) * DX, y = 380 - row * 76 - Math.sin(j * 1.15 + row) * 9;
    pts.push([+x.toFixed(1), +y.toFixed(1)]);
  }
  return pts;
}
// Catmull-Rom through the stones, as cubic Béziers.
function curve(p) {
  if (p.length < 2) return '';
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0]} ${c[1]}`;
  }
  return d;
}
function pathCard(n) {
  const pts = pathPoints(), done = r30().done, reach = n > 0 && n <= 30 ? n : n > 30 ? 30 : 0;
  const stones = pts.map(([x, y], i) => {
    const d = i + 1, k = kind(d), c = colour(d), got = !!done[d], isNow = d === n, open = d <= n;
    const body = k === 'review'
      ? `<rect x="${x - 11}" y="${y - 11}" width="22" height="22" rx="3" transform="rotate(45 ${x} ${y})" class="st-b"/>`
      : k === 'sabbath'
        ? `<circle cx="${x}" cy="${y}" r="13" class="st-b st-rest"/>`
        : `<circle cx="${x}" cy="${y}" r="13" class="st-b"/>`;
    return `<g class="r30-st${got ? ' got' : ''}${isNow ? ' now' : ''}${open ? '' : ' ahead'}" data-stone="${d}" style="--sc:${c};--i:${i}" role="button" tabindex="0" aria-label="Day ${d}, ${label(d)}${got ? ', walked' : isNow ? ', today' : ''}">
      <circle cx="${x}" cy="${y}" r="21" fill="transparent"/>${isNow ? `<circle cx="${x}" cy="${y}" r="20" class="st-now"/>` : ''}${body}
      <text x="${x}" y="${y}" dy=".35em" text-anchor="middle">${d}</text></g>`;
  }).join('');
  const lit = curve(pts.slice(0, Math.max(reach, 0)));
  return `<section class="card r30-path"><div class="row between center"><p class="eyebrow">The path</p><span class="small muted">${walkedCount()} of 30 walked</span></div>
    <svg viewBox="0 0 340 410" class="r30-map" role="group" aria-label="Thirty stones along the path">
      <path d="${curve(pts)}" fill="none" stroke="var(--line2)" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>
      ${lit ? `<path d="${lit}" fill="none" stroke="var(--amber)" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>` : ''}${stones}</svg>
    <p class="small muted r30-key">Lit stone: walked. Ring: today. Diamond: look back. Open circle: rest. Tap any stone. An open day stays open.</p></section>`;
}

function meters() {
  const tot = {}, got = {}; FIVE.forEach(p => { tot[p] = 0; got[p] = 0; });
  for (let d = 1; d <= 28; d++) { const k = kind(d); if (tot[k] != null) { tot[k]++; if (r30().done[d]) got[k]++; } }
  const R = 20, C = 2 * Math.PI * R;
  return `<section class="card"><p class="eyebrow">Five pillars this month</p><div class="r30-mt">${FIVE.map((p, i) => {
    const f = tot[p] ? got[p] / tot[p] : 0;
    return `<div style="--i:${i}"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="${R}" fill="none" stroke="var(--line)" stroke-width="4"/>
      <circle cx="26" cy="26" r="${R}" fill="none" stroke="${PILLARS[p].color}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - f)).toFixed(1)}" transform="rotate(-90 26 26)"/>
      <text x="26" y="26" dy=".35em" text-anchor="middle">${got[p]}</text></svg><span style="color:${PILLARS[p].color}">${PILLARS[p].name}</span><i>of ${tot[p]}</i></div>`;
  }).join('')}</div><p class="small muted">Nothing here earns you anything with God. In Christ the verdict is already in.</p></section>`;
}

function radar(a, b) {
  const cx = 110, cy = 108, R = 78, pt = (i, v) => { const t = -Math.PI / 2 + i * 2 * Math.PI / 5, r = R * v / 5; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
  const poly = s => FIVE.map((p, i) => pt(i, s[p]).map(x => x.toFixed(1)).join(',')).join(' ');
  const rings = [1, 2, 3, 4, 5].map(v => `<polygon points="${FIVE.map((_, i) => pt(i, v).map(x => x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('');
  const labels = FIVE.map((p, i) => { const [x, y] = pt(i, 6.35); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" dy=".35em" text-anchor="middle" fill="${PILLARS[p].color}">${PILLARS[p].name}</text>`; }).join('');
  return `<svg viewBox="0 0 220 216" class="r30-radar" role="img" aria-label="Day 0 and day 29 scores on five pillars">${rings}
    <polygon points="${poly(a)}" fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="4 4"/>
    <polygon points="${poly(b)}" fill="var(--amber)" fill-opacity=".2" stroke="var(--amber)" stroke-width="2"/>${labels}</svg>`;
}
function compare() {
  const a = r30().scores[0], b = r30().scores[29]; if (!a || !b) return '';
  return `<section class="card"><p class="eyebrow">Day 0 beside day 29</p>${radar(a, b)}
    <p class="small muted r30-lg"><span class="lg-d"></span> day 0 <span class="lg-s"></span> day 29</p>
    <div class="r30-cmp">${FIVE.map(p => { const d = b[p] - a[p]; return `<div><span style="color:${PILLARS[p].color}">${PILLARS[p].name}</span>
      <em><u style="width:${a[p] * 20}%;background:${PILLARS[p].color};opacity:.45"></u><u style="width:${b[p] * 20}%;background:${PILLARS[p].color}"></u></em><b>${a[p]} → ${b[p]}</b><i>${d > 0 ? '+' + d : d === 0 ? 'steady' : d}</i></div>`; }).join('')}</div>
    <p class="small muted">The numbers describe the month, never the man. You were loved on day 0.</p></section>`;
}

function scoreForm(key, title, note) {
  const cur = r30().scores[key] || {};
  return `<section class="card" data-score="${key}"><p class="eyebrow">${title}</p><p class="small muted">${note}</p>
    ${FIVE.map(p => `<label class="r30-sl" for="r30-${key}-${p}" style="--pc:${PILLARS[p].color}"><span>${PILLARS[p].name}</span>
      <input type="range" min="1" max="5" step="1" id="r30-${key}-${p}" data-p="${p}" value="${cur[p] ?? 3}"><output>${cur[p] ?? 3}</output></label>`).join('')}
    <button class="btn ${r30().scores[key] ? 'ghost' : 'primary'}" type="button" data-save-score="${key}">${r30().scores[key] ? 'Update' : 'Save my scores'}</button></section>`;
}

function invite() {
  const m = beginKey();
  return `<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">Thirty days, five pillars, one rhythm.</p>
    <p class="small" style="color:var(--soft)">One small act a day. Monday Faith, Tuesday Frame, Wednesday Fitness, Thursday Family, Friday Field. Saturday you look back. Sunday you rest. Each week is a little heavier.</p>
    <p class="small muted">Nothing here earns you anything with God. In Christ the verdict is already in.</p>
    <button class="btn primary" type="button" data-r30-begin="${m}">Begin on ${fmtDate(m, { weekday: 'long', day: 'numeric', month: 'short' })}</button>
    ${trialBtn()}</section>`;
}

function hero(n) {
  if (n === 0) return `<section class="card r30-hero"><p class="eyebrow">RITES 30</p><p class="r30-act">Day 1 is ${dateFor(1)}.</p><p class="small muted">Until then, score where you stand today.</p>${trialBtn()}</section>`;
  if (n === 31) return `<section class="card r30-hero"><p class="eyebrow">RITES 30</p><p class="r30-act">The thirty days are done. The rhythm stays.</p><p class="small muted">Choose one rite to carry forward, and one man to bring next time.</p>
    ${r30().trial ? `<button class="btn primary" type="button" data-r30-begin="${beginKey()}">Begin the launch run on ${fmtDate(beginKey(), { weekday: 'short', day: 'numeric', month: 'short' })}</button><p class="small muted">Your trial month is kept as a record.</p>` : ''}</section>`;
  const a = act(n), done = !!r30().done[n], rest = dw(n) === 6 && n < 29, c = colour(n);
  return `<section class="card r30-hero${done ? ' is-done' : ''}" style="--pc:${c}">
    <div class="r30-top"><div class="r30-dayw">${heroRing(n, done, c)}<div class="r30-day"><small>Day</small><b>${n}</b><small>of 30</small></div></div>
      <div class="r30-meta"><span class="r30-gl">${glyph(n)}</span><p class="eyebrow" style="color:${c}">${label(n)} · ${DOW[dw(n)]}</p><p class="small muted">${WEEKS[weekOf(n)]} · ${WEEKNOTE[weekOf(n)]}</p></div></div>
    <p class="r30-act">${esc(a[0])}</p><p class="r30-ref">${refLink(a[1])}</p>
    ${panelHtml(n, 'h')}
    <button class="btn r30-go ${done ? 'ghost' : 'primary'}" type="button" data-r30-done="${n}">${done ? 'Done · tap to undo' : rest ? 'I am resting' : 'Done'}</button>
    ${done ? `<p class="small r30-fin">${rest ? 'Rested. That is obedience.' : 'Walked today. Rest in it.'}</p>` : ''}</section>`;
}

function focusCard() {
  return `<section class="card r30-focus"><label for="r30-focus" class="eyebrow">What I am asking God for in these thirty days</label>
    <textarea id="r30-focus" rows="2" maxlength="300" placeholder="One line, just for you" style="font-size:16px">${esc(r30().focus || '')}</textarea></section>`;
}

const openWeeks = new Set(); let openInit = '';
function chapters(n) {
  const cur = n >= 1 && n <= 30 ? weekOf(n) : 0, sig = r30().start + ':' + cur;
  if (openInit !== sig) { openInit = sig; openWeeks.clear(); openWeeks.add(cur); }
  let out = '';
  for (let k = 0; k < 5; k++) {
    const from = k * 7 + 1, to = k < 4 ? k * 7 + 7 : 30; let rows = '', got = 0;
    for (let d = from; d <= to; d++) {
      const a = act(d), done = !!r30().done[d], open = n >= d; if (done) got++;
      rows += `<li class="${done ? 'done' : d === n ? 'now' : open ? '' : 'ahead'}" style="--sc:${colour(d)}"><button type="button" class="r30-row" data-stone="${d}"><span class="fw-n" aria-hidden="true">${done ? '✓' : d}</span>
        <span><b>${label(d)} · ${DOW[dw(d)]} ${dateOnly(d)}</b><span class="small muted">${esc(a[0])}</span></span></button></li>`;
    }
    const sat = k < 4 && n >= k * 7 + 6; // the look-back note opens when that week's Saturday has come
    const note = sat ? `<label class="small muted" for="r30-note-${k}">Look-back note, one line (only for you)</label><textarea id="r30-note-${k}" data-note="${k}" rows="2" maxlength="240" placeholder="Where was I whole this week, and where scattered?" style="font-size:16px">${esc((r30().notes || {})[k] || '')}</textarea>` : '';
    out += `<details class="card r30-wk" data-wk="${k}" style="--wt:${['#7fd1b9', '#7db4e0', '#b3a4f0', '#e08a9c', '#FFFFFF'][k]};--i:${k}"${openWeeks.has(k) ? ' open' : ''}>
      <summary><span><small>${k < 4 ? 'Week ' + (k + 1) + ' · days ' + from + ' to ' + to : 'Days 29 and 30'}</small><b>${WEEKS[k]}</b></span><em>${got} of ${to - from + 1}</em></summary>
      <p class="small muted">${WEEKNOTE[k]}</p><ol class="fw-list r30-ol">${rows}</ol>${note}</details>`;
  }
  return out;
}

export function render() {
  const back = `<a class="back" href="#/home">${icons.back}Back</a>`;
  if (!r30().start) return back + invite();
  const n = dayNow();
  return `${back}<style>${CSS}</style><div class="r30">
    <p class="eyebrow">RITES 30${r30().trial ? ' · trial month' : ''}</p>
    ${hero(n)}${focusCard()}
    ${n <= 1 || !r30().scores[0] ? scoreForm(0, 'Day 0 · where I stand', '1 is absent, 5 is steady. Be honest; nobody marks this.') : ''}
    ${n >= 29 ? scoreForm(29, 'Day 29 · where I stand now', 'Score the same five again, then look at them side by side.') : ''}
    ${compare()}${pathCard(n)}${meters()}${chapters(n)}
    <p class="small muted">This is spiritual formation and everyday habit. It is not medical or mental-health treatment and does not replace either. On the fasting day, choose the screen fast if you have any health condition or a history of difficulty with food. If you are in crisis, contact your local emergency or crisis service now.</p>
    <button class="link small" type="button" data-r30-reset>Stop this track</button></div>`;
}

function toggle(d) { const j = r30(); if (j.done[d]) delete j.done[d]; else { j.done[d] = todayKey(); justDone = d; } save(); }

function openDay(d) {
  const n = dayNow(), a = act(d), done = !!r30().done[d], c = colour(d), can = d <= n && n <= 31;
  sheet(`<div class="r30-sheet" style="--pc:${c}"><p class="eyebrow" style="color:${c}">Day ${d} · ${label(d)} · ${dateFor(d)}</p>
    <p class="r30-act">${esc(a[0])}</p><p class="r30-ref">${refLink(a[1])}</p>
    ${panelHtml(d, 's')}
    ${can ? `<button class="btn ${done ? 'ghost' : 'primary'}" type="button" data-sheet-done="${d}">${done ? 'Done · tap to undo' : dw(d) === 6 && d < 29 ? 'I am resting' : 'Done'}</button>`
      : `<p class="small muted">${d > n ? 'This day has not come yet.' : ''}</p>`}</div>`, {
    onMount: el => { wireDo(el, d); el.querySelector('[data-sheet-done]')?.addEventListener('click', () => { toggle(d); closeSheet(); rerender(); }); el.querySelectorAll('a.ref').forEach(l => l.addEventListener('click', closeSheet)); },
  });
}

export function mount(root) {
  watchOwner();
  if (autoStart()) { queueMicrotask(rerender); return; }
  root.querySelector('[data-r30-begin]')?.addEventListener('click', e => { const j = r30(); if (j.trial && j.start) state.journey.rites30Trial = { start: j.start, done: { ...j.done }, scores: JSON.parse(JSON.stringify(j.scores)) }; j.start = e.currentTarget.dataset.r30Begin; j.trial = !!e.currentTarget.dataset.trial; j.done = {}; j.scores = {}; save(); rerender(); });
  root.querySelectorAll('[data-r30-done]').forEach(b => b.addEventListener('click', () => { toggle(+b.dataset.r30Done); rerender(); }));
  root.querySelectorAll('[data-stone]').forEach(g => { const go = () => openDay(+g.dataset.stone); g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
  root.querySelectorAll('.r30-wk').forEach(w => w.addEventListener('toggle', () => { const k = +w.dataset.wk; w.open ? openWeeks.add(k) : openWeeks.delete(k); }));
  root.querySelectorAll('.r30-sl input').forEach(i => i.addEventListener('input', () => { i.nextElementSibling.textContent = i.value; }));
  root.querySelectorAll('[data-save-score]').forEach(b => b.addEventListener('click', () => {
    const key = b.dataset.saveScore, box = b.closest('[data-score]'), s = {};
    box.querySelectorAll('input[data-p]').forEach(i => { s[i.dataset.p] = +i.value; });
    r30().scores[key] = s; save(); rerender();
  }));
  // The focus line and the look-back notes save as you type, without redrawing (so the keyboard stays up).
  root.querySelector('#r30-focus')?.addEventListener('input', e => later(e.target, () => { r30().focus = e.target.value.trim(); save(); }));
  root.querySelectorAll('.r30-wk [data-note]').forEach(x => x.addEventListener('input', () => later(x, () => { (r30().notes ||= {})[x.dataset.note] = x.value.trim(); save(); })));
  { const n = dayNow(); const h = root.querySelector('.r30-do'); if (h && n >= 1 && n <= 30) wireDo(h.closest('.r30-hero'), n); }
  root.querySelector('[data-r30-reset]')?.addEventListener('click', e => {
    const b = e.currentTarget;
    if (b.dataset.sure) { state.journey.rites30 = { start: '', done: {}, scores: {} }; save(); rerender(); }
    else { b.dataset.sure = '1'; b.textContent = 'Tap again to stop and clear the thirty days'; }
  });
  justDone = 0;
}

// A small card for Home: an invitation before the track starts, today's act while it runs, a thin thirty-dot strip.
function strip(j) {
  return `<div class="r30-strip" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<i class="${j.done[i + 1] ? 'on' : ''}" style="${j.done[i + 1] ? '--sc:' + colour(i + 1) : ''}"></i>`).join('')}</div>`;
}
export function ritesCard() {
  const j = r30(); watchOwner();
  if (autoStart()) setTimeout(rerender, 0);
  const css = `<style>${CSS}</style>`;
  if (!j.start) return `${css}<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">Thirty days, five pillars, one rhythm.</p><a class="btn ghost" href="#/rites30">See the thirty days</a></section>`;
  const n = dayNow(); if (n === 31 && j.scores[29]) return '';
  if (n < 1 || n > 30) return `${css}<section class="card"><p class="eyebrow">RITES 30</p><p class="h3">${n === 0 ? 'Day 1 is ' + dateFor(1) + '.' : 'Finish with your day 29 scores.'}</p>${strip(j)}<a class="btn ghost" href="#/rites30">Open RITES 30</a></section>`;
  const a = act(n), done = !!j.done[n], c = colour(n);
  return `${css}<section class="card r30-hc" style="--pc:${c}"><div class="r30-hcw"><div class="r30-hcn"><b>${n}</b><small>of 30</small></div><div><p class="eyebrow" style="color:${c}">RITES 30 · ${label(n)}</p>
    <p class="h3">${done ? 'Done for today.' : esc(a[0])}</p></div></div>${strip(j)}<a class="btn ${done ? 'ghost' : 'primary'}" href="#/rites30">${done ? 'See the thirty days' : 'Open today'}</a></section>`;
}

const CSS = `
.r30>*{animation:r30-in .5s cubic-bezier(.2,.7,.2,1) both}.r30>*:nth-child(2){animation-delay:.04s}.r30>*:nth-child(3){animation-delay:.1s}.r30>*:nth-child(4){animation-delay:.16s}.r30>*:nth-child(5){animation-delay:.22s}
@keyframes r30-in{from{opacity:0;transform:translateY(10px)}}
.r30-hero{background:radial-gradient(120% 90% at 0% 0%,color-mix(in srgb,var(--pc,#FFFFFF) 22%,transparent),transparent 62%),var(--panel);border-color:color-mix(in srgb,var(--pc,#FFFFFF) 40%,var(--line));overflow:hidden}
.r30-top{display:flex;gap:16px;align-items:center}.r30-dayw{position:relative;flex:0 0 112px;width:112px;height:112px}
.r30-ring{position:absolute;inset:0;width:100%;height:100%}.r30-arc{filter:drop-shadow(0 0 6px var(--pc))}
.r30-arc.closing{animation:r30-close 1.1s cubic-bezier(.3,.7,.2,1) both}@keyframes r30-close{from{stroke-dashoffset:var(--c)}}
.r30-day{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}.r30-day b{font:400 52px/1 var(--serif)}.r30-day small{font:500 10px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.r30-meta{min-width:0}.r30-gl{display:block;width:34px;height:34px;margin-bottom:6px}.r30-gl svg{width:34px;height:34px}.r30-meta p{margin:0 0 4px}
.r30-act{font:400 27px/1.2 var(--serif);margin:16px 0 8px;color:var(--text)}.r30-ref{margin:0 0 10px;font:500 13px var(--mono)}.r30-ref a{display:inline-flex;align-items:center;min-height:40px}
.r30-go{width:100%;min-height:50px;font-size:16px}.r30-hero.is-done .r30-go{margin-top:6px}.r30-fin{color:var(--soft);margin:4px 0 0;text-align:center}
.r30-focus textarea{margin-top:4px}.r30-focus .eyebrow{display:block}
.r30-map{width:100%;height:auto;display:block;overflow:visible}.r30-key{margin:8px 0 0}
.r30-st{cursor:pointer;animation:r30-pop .45s both;animation-delay:calc(var(--i)*18ms)}@keyframes r30-pop{from{opacity:0;transform:scale(.6)}}
.r30-st{transform-box:fill-box;transform-origin:center}
.r30-st .st-b{fill:#12152A;stroke:var(--sc);stroke-width:1.8;stroke-opacity:.5}.r30-st.ahead .st-b{stroke-opacity:.28}
.r30-st .st-rest{stroke-dasharray:3 3}
.r30-st text{font:600 11px var(--mono);fill:var(--soft);pointer-events:none}.r30-st.ahead text{fill:var(--muted)}
.r30-st.got .st-b{fill:var(--sc);stroke-opacity:1;filter:drop-shadow(0 0 5px var(--sc))}.r30-st.got text{fill:#0E1020}
.r30-st .st-now{fill:none;stroke:var(--sc);stroke-width:2;animation:r30-pulse 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes r30-pulse{50%{opacity:.35;transform:scale(1.12)}}
.r30-st:focus-visible{outline:none}.r30-st:focus-visible .st-b{stroke:var(--amber);stroke-opacity:1}
.r30-mt{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;text-align:center}.r30-mt div{display:flex;flex-direction:column;align-items:center;gap:2px;animation:r30-in .5s both;animation-delay:calc(var(--i)*60ms)}
.r30-mt svg{width:100%;max-width:56px}.r30-mt text{font:600 14px var(--mono);fill:var(--text)}.r30-mt span{font:500 11px var(--mono)}.r30-mt i{font:normal 11px var(--mono);color:var(--muted)}
.r30-wk{padding:0;border-left:3px solid var(--wt);overflow:hidden}.r30-wk>p,.r30-wk>ol,.r30-wk>label,.r30-wk>textarea{margin-left:16px;margin-right:16px}
.r30-wk summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;min-height:56px;cursor:pointer}.r30-wk summary::-webkit-details-marker{display:none}
.r30-wk summary b{display:block;font:400 24px/1.1 var(--serif)}.r30-wk summary small{font:500 11px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--wt)}.r30-wk summary em{font:normal 12px var(--mono);color:var(--muted);white-space:nowrap}
.r30-wk summary::after{content:'';width:8px;height:8px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);transition:transform .2s;flex:0 0 8px}.r30-wk[open] summary::after{transform:rotate(-135deg)}
.r30-wk[open]{background:linear-gradient(180deg,color-mix(in srgb,var(--wt) 10%,transparent),transparent 140px),var(--panel)}.r30-wk[open]>:last-child{margin-bottom:16px}
.r30-ol{padding:0;list-style:none}.r30-ol li{margin:0}.r30-row{display:flex;gap:12px;align-items:flex-start;width:100%;min-height:48px;padding:8px 0;background:none;border:0;border-top:1px solid var(--line);color:inherit;text-align:left;font:inherit;cursor:pointer}
.r30-ol li:first-child .r30-row{border-top:0}.r30-row>span:last-child{display:flex;flex-direction:column;gap:2px;min-width:0}.r30-row b{font-size:13.5px}
.r30-row .fw-n{flex:0 0 28px;height:28px;border-radius:50%;border:1.5px solid var(--sc);display:flex;align-items:center;justify-content:center;font:600 12px var(--mono);color:var(--soft)}
.r30-ol li.done .fw-n{background:var(--sc);color:#0E1020}.r30-ol li.ahead .r30-row{opacity:.6}.r30-ol li.now .fw-n{box-shadow:0 0 0 3px color-mix(in srgb,var(--sc) 30%,transparent)}
.r30-wk textarea{width:calc(100% - 32px);margin-top:4px}
.r30-sl{display:grid;grid-template-columns:70px 1fr 24px;gap:10px;align-items:center;min-height:44px;font-size:14px}.r30-sl span{color:var(--pc)}.r30-sl input{accent-color:var(--pc)}
.r30-sl output{text-align:right;font-variant-numeric:tabular-nums}
.r30-radar{display:block;width:100%;max-width:300px;margin:0 auto}.r30-radar text{font:500 9.5px var(--mono)}
.r30-lg{text-align:center;margin:0 0 12px}.r30-lg .lg-d,.r30-lg .lg-s{display:inline-block;width:16px;height:0;border-top:2px dashed var(--muted);vertical-align:middle;margin:0 4px 0 10px}.r30-lg .lg-s{border-top:3px solid var(--amber)}
.r30-cmp{display:grid;gap:8px}.r30-cmp div{display:grid;grid-template-columns:62px 1fr 52px 44px;gap:8px;align-items:center;font-size:13px}
.r30-cmp em{display:flex;flex-direction:column;gap:3px}.r30-cmp u{display:block;height:5px;border-radius:3px;text-decoration:none}
.r30-cmp b{font:600 12px var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}.r30-cmp i{font:normal 12px var(--mono);opacity:.75;text-align:right}
.r30-do{margin:4px 0 12px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--pc) 35%,var(--line));border-radius:14px;background:rgba(14,16,32,.35)}.r30-do textarea{width:100%;margin:2px 0 10px}.r30-do label{display:block;margin-top:4px}.r30-tools{display:flex;flex-wrap:wrap;gap:8px}.r30-tools .btn{margin:2px 0;min-height:44px;flex:1 1 auto}
.r30-sheet .r30-act{margin-top:6px}
.r30-hc{background:radial-gradient(110% 90% at 0% 0%,color-mix(in srgb,var(--pc) 20%,transparent),transparent 60%),var(--panel);border-color:color-mix(in srgb,var(--pc) 38%,var(--line))}
.r30-hcw{display:flex;gap:14px;align-items:center}.r30-hcw .h3{margin:0}.r30-hcw .eyebrow{margin-bottom:.3em}
.r30-hcn{flex:0 0 58px;height:58px;border-radius:50%;border:2px solid var(--pc);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}.r30-hcn b{font:400 28px/1 var(--serif)}.r30-hcn small{font:500 8.5px var(--mono);color:var(--muted);text-transform:uppercase;letter-spacing:.08em}
.r30-strip{display:grid;grid-template-columns:repeat(30,1fr);gap:2px;margin:12px 0 6px}.r30-strip i{height:6px;border-radius:3px;background:var(--line)}.r30-strip i.on{background:var(--sc,var(--amber))}
`;
