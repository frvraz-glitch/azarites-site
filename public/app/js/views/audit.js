// Alignment Audit™: a weekly check and a monthly audit on the five pillars, sent to the human coach.
// Weekly: the week's numbers from the app (auto), optional health numbers, and four reflection questions.
// Monthly: SPIRIT, SOUL, SOMA, SOCIAL and STEWARD (17 Nov 2026: five, one per pillar) scored 0–10 with evidence, compared with last month, and one change.
import { state, save, todayKey } from '../store.js';
import { esc, head, tabs, howTo, refLink, fmtDate, addDays, toast, PILLARS } from '../ui.js';
import { stepDone, thisWeek } from '../progress.js';
import { AREAS } from '../data/life.js';
import { MODULES } from '../data/field.js';
import { ready, cache, myId, watchClient, sendAudit, setLive } from '../connect.js';
import { rerender } from '../app.js';
import { invitesCard, mountInvites } from './growth.js';

const SUB = [['#/audit', 'Weekly', 'week'], ['#/audit/month', 'Monthly', 'month'], ['#/audit/history', 'History', 'history']];
export const FACES = [
  ['spirit', 'SPIRIT', 'Faith · Your walk with God: time in the Word, prayer, worship, obedience.', '#b3a4f0'],
  ['soul', 'SOUL', 'Frame · Mind, emotions and will: peace, focus, how you handle stress.', '#7fd1b9'],
  ['soma', 'SOMA', 'Fitness · Your body: movement, sleep, food, energy.', '#e39a6a'],
  ['social', 'SOCIAL', 'Family · Your people: family, friends, church, how you love and serve.', '#e08a9c'],
  ['steward', 'STEWARD', 'Field · Your calling and work: purpose, time, money, gifts, the One Thing.', '#7db4e0'],
];
const QUESTIONS = [
  ['seen', 'Where did you see God at work this week?'],
  ['well', 'What went well? Give thanks for it.'],
  ['returned', 'Where did you slip, and return? (Returning is a win.)'],
  ['next', 'What is one step for next week?'],
];
const HEALTH = [['sleep', 'Average sleep', 'hours'], ['stepsDay', 'Average daily steps', 'steps'], ['weight', 'Weight', 'kg'], ['rhr', 'Resting heart rate', 'bpm']];

export function render(params) {
  const sub = params[0] === 'month' ? 'month' : params[0] === 'history' ? 'history' : 'week';
  return head('Alignment Audit™', 'Look back with grace, then look ahead, with your coach.', 'Review') + tabs(SUB, sub)
    + (sub === 'month' ? month() : sub === 'history' ? history() : invitesCard() + week());
}

// ---------- weekly ----------
export function weekStats(w = thisWeek()) {
  const keys = Array.from({ length: 7 }, (_, i) => addDays(w, i)), set = new Set(keys);
  const steps = Object.fromEntries(['faith', 'fitness', 'family', 'field', 'frame'].map(p => [p, keys.filter(k => stepDone(p, k)).length]));
  const minutes = state.fitness.log.filter(l => set.has(l.date)).reduce((s, l) => s + (+l.min || 0), 0);
  const love = state.family.log.filter(l => set.has(l.date)).length;
  const modules = MODULES.filter(m => set.has(state.field.done[m.id])).length;
  const checks = keys.map(k => state.days[k]?.check).filter(Boolean);
  const avg = Object.fromEntries(AREAS.map(a => { const v = checks.map(c => c[a.id]).filter(Boolean); return [a.id, v.length ? +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(1) : null]; }));
  return { steps, minutes, love, modules, checkins: checks.length, avg };
}
function statsHTML(s) {
  return `<div class="stat-grid">
    ${Object.entries(s.steps).map(([p, n]) => `<div class="stat" style="--pc:${PILLARS[p].color}"><b>${n}<small>/7</small></b><span>${PILLARS[p].name} days</span></div>`).join('')}
    <div class="stat"><b>${s.minutes}</b><span>minutes moved</span></div><div class="stat"><b>${s.love}</b><span>acts of love</span></div>
    <div class="stat"><b>${s.modules}</b><span>path modules</span></div><div class="stat"><b>${s.checkins}</b><span>check-ins</span></div></div>
    ${s.checkins ? `<p class="muted small">Check-in averages (1–5): ${AREAS.map(a => `${a.name} ${s.avg[a.id] ?? '–'}`).join(' · ')}</p>` : ''}`;
}
function coachNote(id) {
  const a = (cache.audits[myId()] || []).find(x => x.id === id);
  if (!a) return '';
  return a.coachNote ? `<div class="coach-note"><p class="eyebrow">From your coach</p><p class="pre">${esc(a.coachNote)}</p></div>` : '<p class="ok-text small">✓ Sent to your coach</p>';
}
function week() {
  const w = thisWeek(), r = state.reviews.find(x => x.week === w) || {}, s = weekStats(w);
  return howTo('About the weekly check', ['The numbers come from what you logged this week. No typing needed.', 'Add health numbers if you track them (Apple Health or your watch). They\'re optional.', 'Answer the four questions honestly, then send it to your coach before your weekly call.'])
    + `<section class="card"><p class="eyebrow">This week · from ${fmtDate(w)}</p>${statsHTML(s)}</section>
    <section class="card"><p class="eyebrow">Health numbers <span class="muted">(optional)</span></p>
      <div class="health-grid">${HEALTH.map(([id, l, u]) => `<label class="field"><span>${l}</span><div class="unit"><input id="h-${id}" inputmode="decimal" data-h="${id}" value="${esc(r.health?.[id] ?? '')}"><em>${u}</em></div></label>`).join('')}</div>
      <p class="muted small">Copy these from the Health app on your iPhone or your watch. Automatic import isn't available in this version.</p></section>
    <section class="card"><p class="eyebrow">Reflect</p>
      ${QUESTIONS.map(([id, q]) => `<label class="field"><span>${q}</span><textarea id="q-${id}" rows="2" data-q="${id}">${esc(r[id] || '')}</textarea></label>`).join('')}
      <p class="muted small">"Thus far the LORD has helped us." ${refLink('1 Samuel 7:12')}</p></section>
    ${coachNote('w-' + w)}
    <div class="row gap wrap"><button class="btn primary grow" data-send-week>${ready() ? (state.audits.sent['w-' + w] ? 'Update and resend to my coach' : 'Send to my coach') : 'Save'}</button>${ready() ? '<button class="btn ghost" data-save-week>Save only</button>' : ''}</div>`;
}

// ---------- monthly ----------
const monthKey = (d = new Date()) => todayKey(d).slice(0, 7);
const prevMonth = k => { const [y, m] = k.split('-').map(Number); const d = new Date(y, m - 2, 1); return monthKey(d); };

// Five-faces radar: this month's scores as a filled pentagon, last month's as a dashed outline.
function radar(cur, last) {
  const C = 110, R = 80, ang = FACES.map((_, i) => (i * 360 / FACES.length - 90) * Math.PI / 180);
  const pt = (i, v) => [C + Math.cos(ang[i]) * R * v / 10, C + Math.sin(ang[i]) * R * v / 10];
  const poly = vals => vals.map((v, i) => pt(i, v).map(n => n.toFixed(1)).join(',')).join(' ');
  const cv = FACES.map(([id]) => cur[id]?.score ?? 5), lv = last ? FACES.map(([id]) => last[id]?.score ?? 0) : null;
  const rings = [3.33, 6.66, 10].map(r => `<polygon points="${poly(FACES.map(() => r))}" fill="none" stroke="rgba(255,255,255,.12)"/>`).join('');
  const axes = FACES.map((f, i) => { const [x, y] = pt(i, 10), [lx, ly] = pt(i, 12.4); return `<line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.12)"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="${f[3]}">${f[1]}</text>`; }).join('');
  return `<section class="card radar-card"><p class="eyebrow">The five pillars</p>
    <svg viewBox="-34 0 288 220" class="radar" role="img" aria-label="Scores: ${FACES.map(([, n], i) => n + ' ' + cv[i]).join(', ')}">${rings}${axes}
      ${lv ? `<polygon points="${poly(lv)}" fill="none" stroke="#E0B84F" stroke-width="1.5" stroke-dasharray="4 3"/>` : ''}
      <polygon id="radar-cur" points="${poly(cv)}" fill="rgba(179,164,240,.25)" stroke="#b3a4f0" stroke-width="2"/></svg>
    <p class="muted small">${lv ? '<span class="gold-key"></span> dashed gold is last month. ' : ''}A map of where you are, not a measure of your worth.</p></section>`;
}

function month() {
  const k = monthKey(), cur = state.audits.monthly[k] || {}, last = state.audits.monthly[prevMonth(k)];
  return howTo('About the monthly Alignment Audit™', ['Score each of the five pillars from 0 to 10. 5 is "steady, with room to grow".', 'Write a line of evidence: what actually happened this month.', 'Choose one change for next month. Then send it to your coach.', 'Your score isn\'t your worth. It\'s a map, so you and your coach can see where to give care.'])
    + `<p class="eyebrow pad">${new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
    ${radar(cur, last)}
    ${FACES.map(([id, name, d, c]) => { const v = cur[id]?.score ?? 5, lv = last?.[id]?.score; return `<section class="card face" style="--pc:${c}">
      <div class="row between"><p class="h3" style="color:${c}">${name}</p><output class="score" id="o-${id}">${v}</output></div>
      <p class="muted small">${d}</p>
      <label class="sr" for="f-${id}">${name} score</label><input type="range" min="0" max="10" step="1" id="f-${id}" data-face="${id}" value="${v}">
      ${lv != null ? `<p class="muted small">Last month: ${lv}</p>` : ''}
      <label class="field"><span>Evidence</span><textarea rows="2" id="e-${id}" data-ev="${id}" placeholder="What actually happened this month?">${esc(cur[id]?.evidence || '')}</textarea></label></section>`; }).join('')}
    <section class="card"><label class="field"><span>One change for next month</span><textarea rows="2" id="m-change" data-change>${esc(cur.change || '')}</textarea></label>
      <p class="muted small">"Let us search out and examine our ways, and turn back to the LORD." ${refLink('Lamentations 3:40')}</p></section>
    ${coachNote('m-' + k)}
    <button class="btn primary wide" data-send-month>${ready() ? (state.audits.sent['m-' + k] ? 'Update and resend to my coach' : 'Send to my coach') : 'Save'}</button>`;
}

// ---------- history ----------
function history() {
  const sentList = cache.audits[myId()] || [];
  const weeks = state.reviews.slice().sort((a, b) => b.week.localeCompare(a.week));
  const months = Object.entries(state.audits.monthly).sort((a, b) => b[0].localeCompare(a[0]));
  const note = id => { const a = sentList.find(x => x.id === id); return a?.coachNote ? `<div class="coach-note"><p class="eyebrow">From your coach</p><p class="pre">${esc(a.coachNote)}</p></div>` : ''; };
  if (!weeks.length && !months.length) return '<p class="muted center-text">No audits yet. Start with this week\'s check.</p>';
  return months.map(([k, m]) => `<section class="card"><p class="eyebrow">Monthly · ${k}</p><p>${FACES.map(([id, n]) => `${n} <b>${m[id]?.score ?? '–'}</b>`).join(' · ')}</p>${m.change ? `<p class="small">Change: ${esc(m.change)}</p>` : ''}${note('m-' + k)}</section>`).join('')
    + weeks.map(r => `<section class="card"><p class="eyebrow">Week of ${fmtDate(r.week)}</p>${r.well ? `<p class="small"><b>Went well:</b> ${esc(r.well)}</p>` : ''}${r.next ? `<p class="small"><b>Next step:</b> ${esc(r.next)}</p>` : ''}${note('w-' + r.week)}</section>`).join('');
}

// ---------- mount ----------
export function mount(root, params) {
  mountInvites(root, rerender);
  if (ready()) { watchClient(); setLive(() => { const y = scrollY; if (!root.contains(document.activeElement) || document.activeElement === document.body) { rerender(); scrollTo(0, y); } }); }

  const saveWeek = () => {
    const w = thisWeek(), out = { week: w, at: new Date().toISOString(), health: {} };
    root.querySelectorAll('[data-q]').forEach(t => out[t.dataset.q] = t.value.trim());
    root.querySelectorAll('[data-h]').forEach(i => { if (i.value.trim()) out.health[i.dataset.h] = i.value.trim(); });
    const i = state.reviews.findIndex(x => x.week === w);
    if (i >= 0) state.reviews[i] = out; else state.reviews.push(out);
    if (out.next) {
      const nextMon = addDays(w, 7);
      if (!state.field.steps.some(x => x.week === nextMon)) state.field.steps.push({ id: Math.random().toString(36).slice(2, 10), text: out.next, week: nextMon, done: false });
    }
    save();
    return out;
  };
  root.querySelector('[data-save-week]')?.addEventListener('click', () => { saveWeek(); toast('Saved'); });
  root.querySelector('[data-send-week]')?.addEventListener('click', async () => {
    const out = saveWeek();
    if (!ready()) { toast('Saved'); return; }
    try {
      await sendAudit('w-' + out.week, { kind: 'weekly', week: out.week, stats: weekStats(out.week), health: out.health, ...Object.fromEntries(QUESTIONS.map(([id]) => [id, out[id] || ''])) });
      state.audits.sent['w-' + out.week] = Date.now(); save();
      toast('Sent to your coach'); rerender();
    } catch { toast('Couldn\'t send. Your answers are saved; try again soon.'); }
  });

  root.querySelectorAll('[data-face]').forEach(r => r.addEventListener('input', () => {
    root.querySelector('#o-' + r.dataset.face).textContent = r.value;
    const poly = root.querySelector('#radar-cur'); if (!poly) return;
    const ang = FACES.map((_, i) => (i * 360 / FACES.length - 90) * Math.PI / 180);
    poly.setAttribute('points', FACES.map(([id], i) => { const v = +root.querySelector('#f-' + id).value; return `${(110 + Math.cos(ang[i]) * 80 * v / 10).toFixed(1)},${(110 + Math.sin(ang[i]) * 80 * v / 10).toFixed(1)}`; }).join(' '));
  }));
  root.querySelector('[data-send-month]')?.addEventListener('click', async () => {
    const k = monthKey(), m = { at: new Date().toISOString() };
    FACES.forEach(([id]) => { m[id] = { score: +root.querySelector('#f-' + id).value, evidence: root.querySelector('#e-' + id).value.trim() }; });
    m.change = root.querySelector('#m-change').value.trim();
    state.audits.monthly[k] = m; save();
    if (!ready()) { toast('Saved'); rerender(); return; }
    try {
      await sendAudit('m-' + k, { kind: 'monthly', month: k, faces: Object.fromEntries(FACES.map(([id]) => [id, m[id]])), change: m.change, previous: state.audits.monthly[prevMonth(k)] ? Object.fromEntries(FACES.map(([id]) => [id, state.audits.monthly[prevMonth(k)][id]?.score ?? null])) : null });
      state.audits.sent['m-' + k] = Date.now(); save();
      toast('Sent to your coach'); rerender();
    } catch { toast('Couldn\'t send. Your audit is saved; try again soon.'); }
  });
}
