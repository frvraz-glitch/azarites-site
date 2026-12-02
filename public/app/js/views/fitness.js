// Fitness: move, rest and fuel. Simple plans, a minutes log, breath prayer and a few food habits.
import { state, save, day, todayKey, uid } from '../store.js';
import { isOn, gate, moduleShelf } from '../modules.js';
import { esc, head, tabs, howTo, ring, refLink, fmtDate, toast, PILLARS } from '../ui.js';
import { MOVE_PLANS, MOVE_TYPES, BREATHS, SLEEP, FUEL } from '../data/body.js';
import { minutesThisWeek, fitnessToday } from '../progress.js';
import * as timer from '../timer.js';
import { rerender } from '../app.js';
import { programmeCard, guidedCard, mountGuided } from './guided.js';

const SUBS = () => [['#/fitness', 'Move', 'move'], ...(isOn('fitness.rest') ? [['#/fitness/rest', 'Rest', 'rest']] : []), ...(isOn('fitness.fuel') ? [['#/fitness/fuel', 'Fuel', 'fuel']] : [])];

const MOVE_EMOJI = { Walk: '🚶', Strength: '🏋️', Run: '🏃', Bike: '🚴', Swim: '🏊', Sport: '⚽', Stretch: '🧘', Other: '✨' };

export function render(params) {
  const sub = params[0] || 'move';
  const body = sub === 'rest' ? rest() : sub === 'fuel' ? fuel() : move();
  const sb = SUBS();
  return head('Fitness', 'Care for the body God gave you.') + (sb.length > 1 ? tabs(sb, sub) : '') + body
    + (sub === 'move' ? moduleShelf('fitness', [['fitness.programme', '#/fitness'], ['fitness.plans', '#/fitness'], ['fitness.rest', '#/fitness/rest'], ['fitness.fuel', '#/fitness/fuel'], ['fitness.reset', '#/reset'], ['fitness.shop', '#/reset/shop']]) : '')
    + `<p class="muted small note">Your body is a temple of the Holy Spirit (${refLink('1 Corinthians 6:19-20')}). We care for it out of gratitude, not to earn anything. If you have a health condition, are pregnant or are new to exercise, talk with your doctor first.</p>`;
}

function move() {
  const plan = MOVE_PLANS[state.fitness.plan] || MOVE_PLANS.walk;
  const min = minutesThisWeek(), goal = state.fitness.weekGoal || 150;
  const dow = (new Date().getDay() + 6) % 7; // Monday = 0
  const [todayKind, todayNote] = plan.week[dow];
  const logs = state.fitness.log.slice(-8).reverse();
  return `${howTo('How Move works', [
      'Choose a plan below that fits where you are. Start easy; you can change any time.',
      'Each day shows one simple session.',
      'Log what you did in minutes. The ring fills toward 150 minutes a week, the amount the World Health Organization recommends for adults.',
    ])}
    <section class="card"><div class="row between center"><div><p class="eyebrow">This week</p><p class="h2">${min} <span class="muted small">of ${goal} min</span></p>
      <p class="muted small">${min >= goal ? 'Goal reached. Thank God for your strength.' : `${goal - min} minutes to go`}</p></div>${ring(min / goal, { size: 72, color: PILLARS.fitness.color, label: Math.round(Math.min(1, min / goal) * 100) + '%' })}</div></section>
    <section class="card today-move"><p class="eyebrow">Today · ${esc(plan.name)}</p><p class="h3">${esc(todayKind)}</p><p>${esc(todayNote)}</p>
      ${plan.days ? gymDay(plan, dow) : ''}
      ${plan.circuit || plan.days ? sessionBlock(plan, todayKind) : ''}
      ${plan.circuit && todayKind === 'Strength' && !S ? `<ol class="circuit">${plan.circuit.map(([n, r, cue]) => `<li><b>${esc(n)}</b> <span class="pill">${esc(r)}</span><p class="muted small">${esc(cue)}</p></li>`).join('')}</ol>` : ''}
    </section>
    ${guidedCard()}
    ${gate('fitness.programme', programmeCard())}
    <section class="card"><p class="eyebrow">Log activity</p>
      <form class="move-log" data-log>
        <p class="h3">What did you do?</p>
        <div class="move-grid" role="radiogroup" aria-label="Activity">${MOVE_TYPES.map(t => `<label class="move-pick"><input type="radio" name="type" value="${t}" ${t === (todayKind === 'Strength' ? 'Strength' : 'Walk') ? 'checked' : ''}><span><i>${MOVE_EMOJI[t] || '✨'}</i>${t}</span></label>`).join('')}</div>
        <p class="h3">For how long?</p>
        <div class="row gap wrap min-row">${[10, 20, 30, 45, 60].map(m => `<button type="button" class="chip ${m === 20 ? 'on' : ''}" data-min="${m}">${m}</button>`).join('')}
          <label class="min-own"><input name="min" type="number" inputmode="numeric" min="1" max="600" value="20" aria-label="Minutes"> min</label></div>
        <button class="btn primary wide">Log it 💪</button>
      </form>
      ${fitnessToday().length ? `<p class="ok-text small">✓ Moved today</p>` : ''}
      ${logs.length ? `<ul class="log-list">${logs.map(l => `<li><span>${fmtDate(l.date)}</span><span>${MOVE_EMOJI[l.type] || '✨'} ${esc(l.type)}</span><span>${l.min} min</span><button class="link small" data-del="${l.id}" aria-label="Delete">×</button></li>`).join('')}</ul>` : ''}
    </section>
    ${gate('fitness.plans', `<p class="eyebrow pad">Choose your plan</p>
    ${Object.entries(MOVE_PLANS).map(([id, p]) => `<section class="card plan ${id === state.fitness.plan && state.fitness.planPicked ? 'on' : ''}">
      <div class="row between"><div><p class="h3">${esc(p.name)} <span class="pill">${esc(p.level)}</span></p><p class="muted small">${esc(p.perWeek)}</p></div>
      ${id === state.fitness.plan && state.fitness.planPicked ? '<span class="pill">Current</span>' : `<button class="btn small" data-plan="${id}">Choose</button>`}</div>
      <p class="small">${esc(p.about)}</p></section>`).join('')}`)}`;
}

// ---------- Guided session (15 Nov 2026) ----------
// One block (a superset) at a time, with a rest the person starts. Home Strength runs as a circuit (rounds); Gym Basics as supersets
// (16 Nov 2026): 1A, a short switch, 1B, then rest; repeat for each set, then the next pair.
// Stewardship, not performance: no scores, no streaks; the minutes log itself at the end.
let S = null, G = null; // G: the gym day picked (A, B or C)
const setsOf = r => Math.max(1, Math.min(5, parseInt(r, 10) && /×/.test(r) ? parseInt(r, 10) : 1));
const repsOf = r => r.replace(/^\d+\s*×\s*/, '');
// Today's gym day, or the next one coming up on a walk or rest day.
function gymDayFor(plan, dow) { for (let i = 0; i < 7; i++) { const w = plan.week[(dow + i) % 7]; if (w[2]) return w[2]; } return 'A'; }
function gymDay(plan, dow) {
  const id = G || gymDayFor(plan, dow), d = plan.days[id];
  return `<div class="row gap wrap ss-days" role="radiogroup" aria-label="Gym day">${Object.entries(plan.days).map(([k, x]) => `<button type="button" class="chip ${k === id ? 'on' : ''}" data-gym-day="${k}" role="radio" aria-checked="${k === id}" ${S ? 'disabled' : ''}>Day ${k} · ${esc(x.name)}</button>`).join('')}</div>
    ${S ? '' : `<ol class="circuit ss">${d.supersets.map((pair, i) => `<li><p class="eyebrow">Superset ${i + 1} · ${setsOf(pair[0][1])} rounds</p>${pair.map(([n, r, cue], j) => `<p><b>${i + 1}${'AB'[j]} · ${esc(n)}</b> <span class="pill">${esc(repsOf(r))}</span></p><p class="muted small">${esc(cue)}</p>`).join('')}</li>`).join('')}</ol>
    <p class="muted small">Do 1A, go straight to 1B, then rest about 90 seconds. Repeat for each round, then move to the next superset.</p>`}`;
}
// 30 Nov 2026 (Aziel): one block per screen. A gym superset (or a home circuit round, or a lone move) shows whole, with a
// live table per move (Set · Reps · Weight · tick). Rest starts only when asked. The state survives a reload mid-session.
const SKEY = 'azr.coaching.session.v1';
const firstNum = r => { const m = String(r).match(/\d+(\.\d+)?/); return m ? m[0] : ''; };
const lastKg = n => { const a = state.fitness.sets || []; for (let i = a.length - 1; i >= 0; i--) if (a[i].move === n && a[i].kg) return a[i].kg; return ''; };
function persistS() { try { S ? localStorage.setItem(SKEY, JSON.stringify(S)) : localStorage.removeItem(SKEY); } catch {} }
function loadS() { try { const x = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (x?.blocks && Date.now() - x.start < 12 * 3600e3) S = x; } catch {} }
loadS();
function mkMove([n, r, cue], sets) { const target = repsOf(r); return { n, cue, target, rows: Array.from({ length: sets }, () => ({ r: firstNum(target), w: lastKg(n), d: false })) }; }
function buildBlocks(plan, rounds) {
  if (plan.days) {
    const id = G || gymDayFor(plan, (new Date().getDay() + 6) % 7), ss = plan.days[id].supersets;
    return ss.map((pair, s) => ({ title: pair.length > 1 ? `Superset ${s + 1} of ${ss.length}` : `Move ${s + 1} of ${ss.length}`, sub: `Day ${id}`, rest: pair.length > 1 ? 90 : 60, moves: pair.map(m => mkMove(m, setsOf(m[1]))) }));
  }
  return Array.from({ length: rounds }, (_, rd) => ({ title: `Round ${rd + 1} of ${rounds}`, sub: 'Circuit', rest: 60, moves: plan.circuit.map(m => mkMove(m, 1)) }));
}
function recordSets() {
  const a = (state.fitness.sets ||= []);
  S.blocks.forEach((b, bi) => b.moves.forEach((m, mi) => m.rows.forEach((row, si) => {
    const key = `${S.id}:${bi}:${mi}:${si}`, at = a.findIndex(x => x.key === key);
    if (!row.d) { if (at >= 0) a.splice(at, 1); return; }
    const e = { key, move: m.n, reps: row.r, kg: row.w, date: todayKey() };
    at >= 0 ? (a[at] = e) : a.push(e);
  })));
  if (a.length > 400) a.splice(0, a.length - 400);
  save();
}
function restHtml(snap) {
  const on = snap && snap.id === 'gs-rest';
  if (!on) return `<button class="btn" data-gs-rest>Start rest · ${S.blocks[S.i].rest} s</button>`;
  return `<span class="gs-count" data-gs-count>${timer.fmt(snap.leftMs / 1000)}</span><button class="btn" data-gs-add>+15 s</button><button class="btn ghost" data-gs-stoprest>Stop rest</button>`;
}
function sessionBlock(plan, kind) {
  if (!S) return `<div class="gs-start"><p class="small muted">${kind === 'Strength' ? 'Ready when you are.' : 'Not a strength day, but you can still do the session.'}</p>
      <div class="row gap wrap">${plan.days ? '<button class="btn primary" data-gs-start="1">Start guided supersets</button>' : [2, 3].map(r => `<button class="btn ${r === 2 ? 'primary' : ''}" data-gs-start="${r}">Start · ${r} rounds</button>`).join('')}</div></div>`;
  if (S.i >= S.blocks.length) { const min = Math.max(1, Math.round((Date.now() - S.start) / 60000));
    return `<div class="gs gs-done"><p class="gs-big">Done.</p><p>${min} minute${min > 1 ? 's' : ''} of caring for the body God gave you. "He gives power to the weak." ${refLink('Isaiah 40:29')}</p>
      <div class="row gap wrap"><button class="btn primary grow" data-gs-log="${min}">Log ${min} min</button><button class="btn ghost" data-gs-back>← Back</button><button class="btn ghost" data-gs-end>Close</button></div></div>`; }
  const b = S.blocks[S.i], last = S.i === S.blocks.length - 1, pct = S.i / S.blocks.length;
  return `<div class="gs gs-block"><div class="gs-bar"><i style="width:${pct * 100}%"></i></div>
    <p class="eyebrow">${esc(b.sub)} · ${esc(b.title)}</p>
    ${b.moves.map((m, mi) => `<div class="gs-move"><p class="gs-mname">${b.moves.length > 1 ? `<span class="gs-lt">${S.i + 1}${'ABCDEFGH'[mi]}</span> ` : ''}${esc(m.n)} <span class="pill">${esc(m.target)}</span></p><p class="muted small">${esc(m.cue)}</p>
      <table class="gs-tbl"><thead><tr><th>Set</th><th>Reps</th><th>Weight (kg)</th><th><span class="sr">Done</span>✓</th></tr></thead><tbody>
      ${m.rows.map((r, si) => `<tr class="${r.d ? 'on' : ''}"><td>${si + 1}</td>
        <td><input class="gs-in" type="number" inputmode="numeric" min="0" aria-label="${esc(m.n)} set ${si + 1} reps" data-gs-f="r:${mi}:${si}" value="${esc(r.r)}"></td>
        <td><input class="gs-in" type="number" inputmode="decimal" min="0" step="0.5" aria-label="${esc(m.n)} set ${si + 1} weight in kilograms" data-gs-f="w:${mi}:${si}" value="${esc(r.w)}"></td>
        <td><button type="button" class="gs-tick" aria-pressed="${r.d}" aria-label="Set ${si + 1} done" data-gs-tick="${mi}:${si}">✓</button></td></tr>`).join('')}</tbody></table>
      <div class="row gap"><button class="btn ghost sm" data-gs-addset="${mi}">+ set</button>${m.rows.length > 1 ? `<button class="btn ghost sm" data-gs-delset="${mi}" aria-label="Remove last set">−</button>` : ''}</div></div>`).join('')}
    <div class="row gap wrap gs-restrow" data-gs-restrow>${restHtml(timer.snapshot())}</div>
    <div class="row gap"><button class="btn ghost" data-gs-end>End session</button>${S.i ? '<button class="btn ghost" data-gs-back>← Back</button>' : ''}<button class="btn primary grow" data-gs-next>${last ? 'Finish' : 'Next →'}</button></div></div>`;
}
let unsubRest = null;
function mountSession(root) {
  unsubRest?.(); unsubRest = null;
  root.querySelectorAll('[data-gym-day]').forEach(b => b.addEventListener('click', () => { G = b.dataset.gymDay; rerender(); }));
  root.querySelectorAll('[data-gs-start]').forEach(b => b.addEventListener('click', () => { const plan = MOVE_PLANS[state.fitness.plan]; S = { id: uid(), blocks: buildBlocks(plan, +b.dataset.gsStart), i: 0, start: Date.now() }; persistS(); rerender(); }));
  if (!S) return;
  const go = d => { recordSets(); if (timer.snapshot()?.id === 'gs-rest') timer.stop(); S.i = Math.max(0, S.i + d); persistS(); rerender(); window.scrollTo(0, 0); };
  root.querySelector('[data-gs-next]')?.addEventListener('click', () => go(1));
  root.querySelectorAll('[data-gs-back]').forEach(b => b.addEventListener('click', () => go(-1)));
  root.querySelectorAll('[data-gs-end]').forEach(b => b.addEventListener('click', () => { if (timer.snapshot()?.id === 'gs-rest') timer.stop(); S = null; persistS(); rerender(); }));
  root.querySelector('[data-gs-log]')?.addEventListener('click', b => { const min = +b.currentTarget.dataset.gsLog; recordSets(); state.fitness.log.push({ id: uid(), date: todayKey(), type: 'Strength', min }); S = null; persistS(); save(); toast(`🏋️ ${min} min logged. Thank God for a body that moves.`); rerender(); });
  const blk = S.blocks[S.i]; if (!blk) return;
  root.querySelectorAll('[data-gs-f]').forEach(inp => inp.addEventListener('input', () => { const [k, mi, si] = inp.dataset.gsF.split(':'); blk.moves[mi].rows[si][k] = inp.value; persistS(); }));
  root.querySelectorAll('[data-gs-tick]').forEach(btn => btn.addEventListener('click', () => { const [mi, si] = btn.dataset.gsTick.split(':'), r = blk.moves[mi].rows[si]; r.d = !r.d; btn.setAttribute('aria-pressed', r.d); btn.closest('tr').classList.toggle('on', r.d); persistS(); }));
  root.querySelectorAll('[data-gs-addset]').forEach(btn => btn.addEventListener('click', () => { const rows = blk.moves[btn.dataset.gsAddset].rows, p = rows[rows.length - 1]; rows.push({ r: p?.r || '', w: p?.w || '', d: false }); persistS(); rerender(); }));
  root.querySelectorAll('[data-gs-delset]').forEach(btn => btn.addEventListener('click', () => { const rows = blk.moves[btn.dataset.gsDelset].rows; if (rows.length > 1) rows.pop(); persistS(); rerender(); }));
  const rr = root.querySelector('[data-gs-restrow]');
  const wire = () => {
    rr.querySelector('[data-gs-rest]')?.addEventListener('click', () => timer.start('gs-rest', 'Rest', [{ label: 'Rest', sec: blk.rest, kind: 'rest' }], { onDone: () => { toast('Rest is done. Ready when you are.'); } }));
    rr.querySelector('[data-gs-add]')?.addEventListener('click', () => timer.extend(15));
    rr.querySelector('[data-gs-stoprest]')?.addEventListener('click', () => timer.stop());
  };
  wire();
  let was = timer.snapshot()?.id === 'gs-rest';
  unsubRest = timer.subscribe(s => {
    if (!rr.isConnected) { unsubRest?.(); return; }
    const on = s?.id === 'gs-rest';
    if (on !== was) { was = on; rr.innerHTML = restHtml(s); wire(); }
    else if (on) { const el = rr.querySelector('[data-gs-count]'); if (el) el.textContent = timer.fmt(s.leftMs / 1000); }
  });
}

function rest() {
  const d = day();
  // 22 Nov 2026: breath prayer with a cosmic orb, a live ring for each breath, the words to pray, rounds and time left,
  // plus simple guidance. Gentle: if you feel light-headed, stop and breathe normally.
  const mins = b => Math.round(b.pattern.reduce((t, x) => t + x[1], 0) * b.rounds / 60 * 10) / 10;
  const pat = b => b.pattern.map(([l, sec]) => `<i>${l.replace('Breathe ', '')} ${sec}</i>`).join('');
  return `${howTo('Breath prayer', ['Sit tall, shoulders soft, one hand on your belly.', 'Pick a prayer below and tap Start. Breathe in through your nose as the orb grows; breathe out slowly as it shrinks.', 'Silently pray the words on each breath. Slow breathing can calm your body; the words turn it into prayer.', 'If you feel light-headed, stop and breathe normally.'])}
    <section class="card breath-card bc2" data-breath data-w1="" data-w2="">
      <div class="bc-stage">
        <svg class="bc-ring" viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="100" class="bc-track"/><circle cx="110" cy="110" r="100" class="bc-prog" data-bc-prog transform="rotate(-90 110 110)" stroke-dasharray="628.3" stroke-dashoffset="628.3"/></svg>
        <div class="bc-orbit" aria-hidden="true"></div>
        <div class="orb bc-orb"><span data-b-word>Breathe with God</span></div>
      </div>
      <p class="h3 center-text" data-b-label>Choose a prayer below</p>
      <p class="center-text bc-meta"><span data-b-time></span><span data-bc-round></span></p>
      <div class="row gap center-row"><button class="btn ghost" data-stop-breath>Stop</button></div>
    </section>
    <div class="bc-list">${Object.entries(BREATHS).map(([id, b]) => `<section class="card bc-opt"><div class="bc-top"><div><p class="h3">${esc(b.name)}</p><p class="muted small">${esc(b.why)}</p></div><button class="btn small primary" data-breathe="${id}">Start</button></div>
      <div class="bc-chips">${pat(b)}<i>⏱ ~${mins(b)} min</i></div>
      <p class="bc-words">“${esc(b.words[0])} … ${esc(b.words[1])}” <span>${refLink(b.ref)}</span></p></section>`).join('')}</div>
    <section class="card"><p class="eyebrow">Sleep well</p><p class="h3">Simple habits for better rest</p>
      <ul class="checks">${SLEEP.map((s, i) => `<li><label><input type="checkbox" data-sleep="${i}" ${d.sleep?.[i] ? 'checked' : ''}> ${esc(s)}</label></li>`).join('')}</ul>
      <p class="muted small">"It is vain for you to rise up early… for so He gives His beloved sleep." ${refLink('Psalm 127:2')}</p></section>`;
}

// ---------- Fuel and soul (15 Nov 2026) ----------
// A vessel that fills one glass per tap; a three-question fuel check (no calories); "How is your soul?" offers a Psalm.
// Psalm pairings are drafts for Sefiel; the fuel wording is general habit advice, claims for Emetiel to grade.
const SOUL = [
  ['🌅', 'Praising', 'praise', 'Psalm 103:1-5', 'Bless the Lord, O my soul, and forget not all His benefits.'],
  ['🙏', 'Grateful', 'praise', 'Psalm 136:1-3', 'Give thanks to the Lord, for He is good; His mercy endures forever.'],
  ['😮‍💨', 'Weary', 'lament', 'Psalm 6:6-9', 'The psalmist is worn out with groaning, and still says the Lord has heard his weeping.'],
  ['😟', 'Afraid', 'lament', 'Psalm 56:3-4', 'Whenever I am afraid, I will trust in You.'],
  ['🌧️', 'Low', 'lament', 'Psalm 42:5-8', 'Why are you cast down, O my soul? Hope in God.'],
  ['💔', 'Hurt', 'lament', 'Psalm 13:1-6', 'How long, Lord? The psalmist pours it out, then trusts in His mercy.'],
  ['🤲', 'Guilty', 'lament', 'Psalm 51:1-2', 'Have mercy on me, O God; wash me thoroughly from my iniquity.'],
  ['🏜️', 'Dry', 'lament', 'Psalm 63:1-3', 'O God, You are my God; my soul thirsts for You.'],
  ['🕊️', 'Still', 'praise', 'Psalm 23:1-4', 'The Lord is my shepherd; I shall not want.'],
];
const FCHECK = [['protein', 'Did you have some protein today?'], ['plants', 'Did you have some plants (veg, fruit, beans)?'], ['enough', 'Did you eat enough to feel steady?']];
const FANSWER = [['yes', 'Yes'], ['some', 'A bit'], ['no', 'Not yet']];

function vessel(n, goal) {
  const pct = Math.min(1, n / goal), y = 150 - pct * 128;
  return `<div class="vessel"><svg viewBox="0 0 120 170" role="img" aria-label="${n} of ${goal} glasses">
      <defs><clipPath id="vc"><path d="M22 18h76l-8 136a10 10 0 01-10 9H40a10 10 0 01-10-9z"/></clipPath></defs>
      <g clip-path="url(#vc)"><rect class="v-water" x="0" y="${y}" width="120" height="170"/><path class="v-wave" d="M0 ${y}q15-7 30 0t30 0 30 0 30 0 30 0 30 0V${y + 8}H0z"/></g>
      <path d="M22 18h76l-8 136a10 10 0 01-10 9H40a10 10 0 01-10-9z" class="v-glass"/></svg>
    <div class="v-dots" aria-hidden="true">${Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>`;
}

function fuel() {
  const d = day(), goal = state.fitness.waterGoal || 8, fc = d.fuelCheck || {}, soul = d.soul;
  const asked = FCHECK.filter(([k]) => fc[k]).length;
  const yes = FCHECK.filter(([k]) => fc[k] === 'yes').length;
  const so = soul && SOUL.find(x => x[1] === soul.mood);
  return `<section class="card"><div class="row between center"><div><p class="eyebrow">Water today</p><p class="h2">${d.water} <span class="muted small">of ${goal} glasses</span></p>
      <p class="muted small">${d.water >= goal ? 'Full. Thank God for clean water.' : 'One tap, one glass.'}</p></div>${vessel(d.water, goal)}</div>
      <div class="row gap"><button class="btn" data-water="-1" aria-label="Remove a glass">−</button><button class="btn primary grow" data-water="1">+ 1 glass</button></div></section>
    <section class="card"><p class="eyebrow">Fuel check</p><p class="h3">Three quick questions</p>
      ${FCHECK.map(([k, q]) => `<div class="fq"><p class="small">${q}</p><div class="row gap wrap">${FANSWER.map(([v, l]) => `<button type="button" class="chip ${fc[k] === v ? 'on' : ''}" data-fc="${k}:${v}">${l}</button>`).join('')}</div></div>`).join('')}
      ${asked === 3 ? `<p class="small ok-text">${yes === 3 ? 'Well fuelled today. Thank God for the food.' : 'Good to know. A small step: add one of the missing ones at your next meal. Nothing to earn here.'}</p>` : '<p class="muted small">No calories, no scores. Just a look at the day.</p>'}</section>
    <section class="card soul-card"><p class="eyebrow">How is your soul?</p><p class="h3">Tap what is nearest</p>
      <div class="soul-row" role="radiogroup" aria-label="How is your soul">${SOUL.map(([e, l, k]) => `<button type="button" class="soul ${soul?.mood === l ? 'on' : ''}" data-soul="${l}" role="radio" aria-checked="${soul?.mood === l}"><i>${e}</i>${l}</button>`).join('')}</div>
      ${so ? `<div class="soul-psalm"><p class="muted small">${so[2] === 'lament' ? 'The Psalms give honest words for this. You can say it to God as it is.' : 'Give Him the praise.'}</p>
        <p>${esc(so[4])}</p><p class="small">${refLink(so[3])} <span class="muted">· read it all and pray it back</span></p></div>` : '<p class="muted small">Not a score. The Psalms have words for every season, grief and praise both.</p>'}
      <p class="muted small">If you feel unsafe or are thinking about harming yourself, call 000 or Lifeline 13 11 14 now.</p></section>
    <section class="card"><p class="eyebrow">Fuel basics</p><p class="h3">Six simple habits</p>
      <ul class="habits">${FUEL.map(([t, d2, r], i) => `<li><label><input type="checkbox" data-fuel="${i}" ${day().fuel?.[i] ? 'checked' : ''}><span><b>${esc(t)}</b><span class="muted small">${esc(d2)}${r ? ' ' + refLink(r) : ''}</span></span></label></li>`).join('')}</ul>
      <p class="muted small">Tick the ones you did today. These are general habits, not a diet plan. For specific needs, see a GP or dietitian.</p></section>`;
}

export function mount(root) {
  mountSession(root);
  mountGuided(root);
  root.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => {
    root.querySelector('[data-log] input[name="min"]').value = b.dataset.min;
    root.querySelectorAll('[data-min]').forEach(x => x.classList.toggle('on', x === b));
  }));
  root.querySelector('[data-log] input[name="min"]')?.addEventListener('input', e => root.querySelectorAll('[data-min]').forEach(x => x.classList.toggle('on', x.dataset.min === e.target.value)));
  root.querySelector('[data-log]')?.addEventListener('submit', e => {
    e.preventDefault();
    const min = Math.round(+e.target.min.value);
    if (!min || min < 1) return toast('Add the minutes');
    state.fitness.log.push({ id: uid(), date: todayKey(), type: e.target.type.value, min });
    save(); toast(`${MOVE_EMOJI[e.target.type.value] || '✨'} ${min} min logged. Thank God for a body that moves.`); rerender();
  });
  root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { state.fitness.log = state.fitness.log.filter(l => l.id !== b.dataset.del); save(); rerender(); }));
  root.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => { state.fitness.plan = b.dataset.plan; state.fitness.planPicked = true; save(); toast('Plan chosen'); rerender(); }));

  root.querySelectorAll('[data-breathe]').forEach(b => b.addEventListener('click', () => {
    const br = BREATHS[b.dataset.breathe], card = root.querySelector('[data-breath]');
    card.dataset.w1 = br.words[0]; card.dataset.w2 = br.words[1];
    const phases = [{ label: 'Get comfortable', sec: 3, kind: 'prep' }];
    for (let i = 0; i < br.rounds; i++) br.pattern.forEach(([label, sec, kind]) => phases.push({ label, sec, kind }));
    timer.start('breath-' + b.dataset.breathe, br.name, phases, { onDone: () => toast('Amen. Well done.') });
    card.dataset.rounds = br.rounds; card.dataset.per = br.pattern.length;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  root.querySelector('[data-stop-breath]')?.addEventListener('click', () => timer.stop());
  const bc = root.querySelector('.bc2');
  if (bc) {
    const off = timer.subscribe(s => {
      if (!bc.isConnected) { off(); return; }
      const prog = bc.querySelector('[data-bc-prog]'), rd = bc.querySelector('[data-bc-round]');
      if (!s || !String(s.id).startsWith('breath-')) { prog.style.strokeDashoffset = 628.3; rd.textContent = ''; return; }
      prog.style.strokeDashoffset = 628.3 * (1 - Math.max(0, Math.min(1, s.pct)));
      const per = +bc.dataset.per || 2, rounds = +bc.dataset.rounds || 1, r = Math.min(rounds, Math.max(1, Math.ceil(s.index / per)));
      rd.textContent = s.index ? ` · Round ${r} of ${rounds}` : '';
    });
  }
  root.querySelectorAll('[data-sleep]').forEach(c => c.addEventListener('change', () => { (day().sleep ||= {})[c.dataset.sleep] = c.checked; save(); }));
  root.querySelectorAll('[data-fuel]').forEach(c => c.addEventListener('change', () => { (day().fuel ||= {})[c.dataset.fuel] = c.checked; save(); }));
  root.querySelectorAll('[data-fc]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.fc.split(':'); (day().fuelCheck ||= {})[k] = v; save(); rerender(); }));
  root.querySelectorAll('[data-soul]').forEach(b => b.addEventListener('click', () => { day().soul = { mood: b.dataset.soul, at: Date.now() }; save(); rerender(); }));
  root.querySelectorAll('[data-water]').forEach(b => b.addEventListener('click', () => { const d = day(); d.water = Math.max(0, d.water + +b.dataset.water); save(); rerender(); if (+b.dataset.water > 0) navigator.vibrate?.(20); }));
}
