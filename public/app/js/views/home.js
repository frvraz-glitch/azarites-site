// Home: today at a glance (16 Nov 2026). Shows and ticks only; each pillar page owns its own work.
// Today's Rites, The One Thing, your pillars this week, the 28-day rhythm and your coach.
import { state, save, day, todayKey, uid } from '../store.js';
import { weekStart } from '../ui.js';
import { esc, PILLARS, PILLAR_IDS, greeting, fmtDate, addDays, icons, daysBetween } from '../ui.js';
import { stepDone, setStep, planToday, pathPct, weekStep, weekKeys, thisWeek, minutesThisWeek } from '../progress.js';
import { blueprint as fieldBlueprint } from './field.js';
import { rerender } from '../app.js';
import { ready, clientUnread, myAssign, answerAssign, watchClient, setLive, shareRhythm, isCoach } from '../connect.js';
import { returnCard, mountReturn, syncRhythm, shareNotice } from '../rhythm.js';
import { speakBar, mountSpeakBar } from './speak.js';
import { DAILY } from '../data/faith.js';
import { templeCard, mountTemple, ORDER, FLOW, keepOwnerRites } from './temple.js';
import { firstWeekCard, mountWeek, weekDay } from './firstweek.js';
import { ritesCard } from './rites30.js';
import { eveningCard, eveningCarry } from './evening.js';
import { gate, moduleShelf } from '../modules.js';


// THE ONE THING: the top task today that moves the mission forward, then up to six more. Hold a task to drag it;
// whatever sits first is The One Thing.
const MAX_TASKS = 7;
function tasks() {
  const d = day();
  if (!d.tasks) {
    if (d.one?.text) d.tasks = [{ id: uid(), text: d.one.text, done: !!d.one.done }];
    else {
      // Unfinished tasks carry forward from the last day that had a list, so a weekly One Thing stays put.
      const prev = Object.keys(state.days).filter(k => k < todayKey() && state.days[k]?.tasks?.length).sort().pop();
      // 17 Nov 2026: an unfinished One Thing stays at the top, day after day, until it is ticked off. `since` keeps the day it was set.
      d.tasks = prev ? state.days[prev].tasks.filter(t => !t.done).map(t => ({ ...t, since: t.since || prev })) : [];
    }
  }
  return d.tasks;
}
function oneThing() {
  const list = tasks(), bp = fieldBlueprint(), ws = weekStep();
  const anchor = bp.mission ? ['Your mission', bp.mission] : bp.vision ? ['Your vision', bp.vision] : null;
  const ctx = anchor
    ? `<p class="one-anchor"><span class="eyebrow">${anchor[0]}</span>${esc(anchor[1])}</p>`
    : '<p class="muted small">No mission written yet. <a href="#/field">Your Path</a> helps you put it in one sentence.</p>';
  const carried = t => t.since && t.since < todayKey() ? `<span class="task-carry">↻ Carried over since ${fmtDate(t.since)}</span>` : '';
  const row = (t, i) => `${i === 1 ? `<li class="task-sep" aria-hidden="true">Also today · ${list.length - 1} of ${MAX_TASKS - 1}</li>` : ''}<li class="task ${i === 0 ? 'is-one' : ''} ${t.done ? 'is-done' : ''}" data-task="${t.id}">
      <button class="cb" data-task-done="${t.id}" aria-pressed="${!!t.done}" aria-label="${t.done ? 'Mark not done' : 'Mark done'}">${t.done ? icons.check : ''}</button>
      <span class="task-text">${i === 0 ? '<span class="task-star">★ The One Thing</span>' : ''}${esc(t.text)}${carried(t)}</span>
      <button class="link small task-del" data-task-del="${t.id}" aria-label="Remove">×</button></li>`;
  const add = list.length < MAX_TASKS ? `<form class="row gap task-add" data-task-form><label class="sr" for="task-in">${list.length ? 'Add a task' : 'Your one thing'}</label>
      <input id="task-in" class="grow" maxlength="140" placeholder="${list.length ? `Add a task (${list.length} of ${MAX_TASKS})` : 'One task you can finish today'}"><button class="btn ${list.length ? '' : 'primary'}">${list.length ? 'Add' : 'Set'}</button></form>` : '';
  return `<section class="card one-thing">
      ${list.length ? '<p class="eyebrow">Today\'s focus</p>' : '<p class="eyebrow">The One Thing</p>'}
      ${list.length ? '' : '<p class="h3">What is the one thing today that moves your mission forward?</p>'}
      ${list.length ? `<ol class="tasks" data-tasks>${list.map(row).join('')}</ol>` : ''}
      ${list[0]?.done ? '<p class="muted small">The One Thing is done. Thank God for the strength to do it.</p>' : ''}
      ${add}
      ${!list.length && ws?.text && !ws.done ? `<button class="chip" type="button" data-one-use="${esc(ws.text)}">Use this week's step: ${esc(ws.text)}</button>` : ''}
      ${list.length > 1 ? '<p class="muted small">Hold a task to drag it. The top one is your One Thing.</p>' : ''}
      ${ctx}</section>`;
}
// Click-and-hold to drag a task (touch and mouse).
function sortable(ol) {
  let drag = null, timer = null;
  ol.addEventListener('pointerdown', e => {
    const li = e.target.closest('[data-task]'); if (!li || e.target.closest('button')) return;
    timer = setTimeout(() => { drag = li; li.classList.add('dragging'); ol.classList.add('sorting'); navigator.vibrate?.(15); try { li.setPointerCapture(e.pointerId); } catch {} }, 350);
  });
  ol.addEventListener('pointermove', e => {
    if (!drag) { return; }
    e.preventDefault();
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-task]');
    if (over && over !== drag && over.parentNode === ol) {
      const r = over.getBoundingClientRect();
      ol.insertBefore(drag, e.clientY < r.top + r.height / 2 ? over : over.nextSibling);
    }
  });
  const end = () => {
    clearTimeout(timer);
    if (!drag) return;
    const order = [...ol.querySelectorAll('li[data-task]')].map(x => x.dataset.task), list = tasks();
    day().tasks = order.map(id => list.find(t => t.id === id));
    drag = null; save(); rerender();
  };
  ol.addEventListener('pointerup', end); ol.addEventListener('pointercancel', end);
  ol.addEventListener('contextmenu', e => e.preventDefault());
}

// A step your coach set for you (15 Nov 2026). Yours to take up, put off or leave; nothing is forced.
function coachStepCard() {
  const a = ready() ? myAssign() : null; if (!a || a.status !== 'sent' || a.week < weekStart(todayKey())) return '';
  const name = state.profile.coachName || 'Your coach';
  return `<section class="card coach-step"><p class="eyebrow">From ${esc(name)}</p><p class="h3">${esc(a.text)}</p>
    <p class="muted small">A step for this week. Take it up if it fits where you are.</p>
    <div class="row gap wrap"><button class="btn primary" data-assign-do>Make it my step</button><button class="btn ghost" data-assign-later>Not this week</button></div></section>`;
}

function coachCard() {
  const name = state.profile.coachName || 'Az', unread = ready() && clientUnread();
  return `<a class="card coach-row ${unread ? 'unread' : ''}" href="#/connect"><span class="avatar">${esc(name[0])}</span>
    <span class="grow"><span class="eyebrow">Your coach</span><b>${unread ? `New message from ${esc(name)}` : `Message ${esc(name)}`}</b></span><span class="go">${icons.arrow}</span></a>`;
}

// Your pillars this week (16 Nov 2026): one row per pillar, seven days, and the one number that page tracks.
// Home only shows; each row opens the page that owns it.
function pillarsCard() {
  const t = todayKey(), wk = weekKeys(), p = planToday(), d = day(), ws = weekStep();
  const famN = state.family.log.filter(l => wk.includes(l.date)).length, min = minutesThisWeek(), goal = state.fitness.weekGoal || 150;
  const stat = {
    faith: p.finished ? 'Plan finished' : `Day ${Math.min(p.count + (p.doneToday ? 0 : 1), p.plan.days.length)} of ${p.plan.days.length} · ${p.plan.title}`,
    frame: d.check ? 'Checked in today' : 'Not checked in yet',
    fitness: `${min} of ${goal} min · ${d.water || 0}/${state.fitness.waterGoal || 8} water`,
    family: famN ? `${famN} act${famN > 1 ? 's' : ''} of love this week` : 'Love one person on purpose',
    field: ws ? (ws.done ? 'This week\'s step done' : `Step: ${ws.text}`) : `${Math.round(pathPct() * 100)}% of your path`,
  };
  return `<section class="card pillars-card"><div class="row between center"><p class="eyebrow">Your pillars this week</p><span class="pc-days">${wk.map(k => `<i>${fmtDate(k, { weekday: 'narrow' })}</i>`).join('')}</span></div>
    ${FLOW.map(id => `<a class="pc-row" href="#/${id}" style="--pc:${PILLARS[id].color}"><span class="pc-name"><b>${PILLARS[id].name}</b><small>${esc(stat[id])}</small></span>
      <span class="pc-days">${wk.map(k => `<i class="${k > t ? 'future' : stepDone(id, k) ? 'on' : ''} ${k === t ? 'today' : ''}"></i>`).join('')}</span></a>`).join('')}
  </section>`;
}

// One line from today's reading plan day; once the plan is finished, a verse from the daily set.
function todayVerse() {
  const p = planToday();
  let ref, truth, from;
  if (!p.finished && p.reading) { [ref, , truth] = p.reading; from = `${esc(p.plan.title)} · Day ${p.idx + 1}`; }
  else { const d = Math.floor(Date.parse(todayKey()) / 864e5); [ref, truth] = DAILY[((d % DAILY.length) + DAILY.length) % DAILY.length]; from = 'Verse for today'; }
  return `<a class="today-verse" href="#/faith"><span class="tv-truth">${esc(truth)}</span><span class="tv-ref">${esc(ref)} · ${from}</span></a>`;
}

// Rhythm (14 Nov 2026) → NYE Sprint (17 Nov 2026): from the day the sprint starts to New Year's Eve, one star per day,
// five points per pillar. It starts fresh the day after it is first seen, then runs each calendar year.
// A record of grace, not a streak to protect: gaps are never counted against anyone.
function sprintRange() {
  const t = todayKey(), y = t.slice(0, 4), end = `${y}-12-31`;
  if (!state.profile.sprintStart) { state.profile.sprintStart = addDays(t, 1); save(); }
  let start = state.profile.sprintStart;
  if (start < `${y}-01-01`) start = `${y}-01-01`; // a new year: a new sprint
  if (start > end) start = end;
  return { start, end, n: daysBetween(start, end) + 1 };
}
function rhythmCard() {
  const t = todayKey(), { start, end, n } = sprintRange(), days = Array.from({ length: n }, (_, i) => addDays(start, i));
  const lit = days.map(k => k > t ? [] : PILLAR_IDS.filter(p => stepDone(p, k)));
  const faithful = lit.filter(l => l.length).length, left = days.filter(k => k >= t).length, before = t < start;
  const per = PILLAR_IDS.map(p => [p, lit.filter(l => l.includes(p)).length]);
  const top = per.slice().sort((a, b) => b[1] - a[1])[0];
  const pts = [[0, -1], [.95, -.31], [.59, .81], [-.59, .81], [-.95, -.31]];
  const rows = Math.ceil(n / 7), W = 322, H = rows * 46;
  const cell = (k, l, i) => {
    const x = (i % 7) * 46 + 23, y = Math.floor(i / 7) * 46 + 23, today = k === t, future = k > t;
    const dots = PILLAR_IDS.map((p, j) => { const on = l.includes(p), [dx, dy] = pts[j];
      return `<circle cx="${(x + dx * 11).toFixed(1)}" cy="${(y + dy * 11).toFixed(1)}" r="${on ? 3.4 : 1.6}" fill="${on ? PILLARS[p].color : future ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.14)'}"${on ? ' class="rh-on"' : ''}/>`; }).join('');
    const core = l.length ? `<circle cx="${x}" cy="${y}" r="${2 + l.length * .9}" fill="#FFFFFF" opacity="${.35 + l.length * .13}" class="rh-core" style="animation-delay:${(i % 9) * .3}s"/>` : '';
    const mark = k === end ? `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11">🎆</text>` : '';
    return `<g><title>${fmtDate(k)}: ${future ? 'ahead' : l.length ? l.map(p => PILLARS[p].name).join(', ') : 'rest'}</title>${today || (before && k === start) ? `<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-dasharray="2 3"/>` : ''}${core}${dots}${mark}</g>`;
  };
  const lines = lit.map((l, i) => l.length && lit[i + 1]?.length && (i % 7) < 6 ? `<line x1="${(i % 7) * 46 + 23}" y1="${Math.floor(i / 7) * 46 + 23}" x2="${(i % 7) * 46 + 69}" y2="${Math.floor(i / 7) * 46 + 23}" stroke="#FFFFFF" stroke-opacity=".18"/>` : '').join('');
  const head = before ? `Starts tomorrow · ${n} days to New Year's Eve` : faithful ? `${faithful} of ${n} days with a step toward God` : 'Your first star is one step away';
  return `<section class="card rhythm"><div class="row between center"><div><p class="eyebrow">NYE Sprint · ${fmtDate(start, { day: 'numeric', month: 'short' })} to ${fmtDate(end, { day: 'numeric', month: 'short' })}</p>
      <p class="h3">${head}</p></div><div class="sprint-left"><b>${before ? n : left}</b><span>days left</span></div></div>
    <svg class="rh-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${faithful} of ${n} sprint days had at least one step">${lines}${days.map((k, i) => cell(k, lit[i], i)).join('')}</svg>
    <div class="rh-legend">${PILLAR_IDS.map(p => `<span style="--pc:${PILLARS[p].color}"><i></i>${PILLARS[p].name} ${per.find(x => x[0] === p)[1]}</span>`).join('')}</div>
    <p class="muted small">${faithful && top[1] ? `${PILLARS[top[0]].name} is your steadiest pillar so far.` : 'One star for each day; each pillar you step into lights a point.'} A record of grace, not a streak to keep: "his compassions fail not. They are new every morning" (<a class="ref" href="#/faith/read/24/3/22/23">Lamentations 3:22–23</a>, KJV).</p>
    <a class="btn ${state.reviews.find(r => r.week === thisWeek()) ? 'ghost' : ''} wide" href="#/audit">${state.reviews.find(r => r.week === thisWeek()) ? 'Edit this week\'s Alignment Audit' : 'This week\'s Alignment Audit'}</a></section>`;
}

export function render() {
  const t = todayKey(), name = state.profile.name;
  return `<section class="hero">
      <p class="eyebrow">${fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>${greeting()}${name ? `, <em>${esc(name)}</em>` : ''}.</h1>
      <p class="lead">You are loved before you do anything today.</p>
      ${todayVerse()}
    </section>
    ${returnCard()}
    ${ready() ? shareNotice() : ''}
    ${firstWeekCard()}
    ${weekDay() ? '' : ritesCard()}
    ${coachStepCard()}
    ${gate('home.evening', eveningCarry() ? `<section class="card"><p class="eyebrow">You carried this from last night</p><p>${esc(eveningCarry())}</p></section>` : '')}
    ${speakBar()}
    ${templeCard()}
    ${gate('home.onething', oneThing())}
    ${gate('home.pillars', pillarsCard())}
    ${gate('home.evening', eveningCard())}
    ${gate('home.rhythm', rhythmCard())}
    ${coachCard()}
    <nav class="home-links"><a href="#/audit">Alignment Audit</a><a href="#/journey">Your journey</a><a href="#/modules">Modules</a></nav>`;
}

export function mount(root) {
  if (ready()) { watchClient(); setLive(() => { if (document.activeElement === document.body && myAssign()?.status === 'sent') rerender(); }); }
  root.querySelector('[data-assign-do]')?.addEventListener('click', async () => {
    const a = myAssign(), w = thisWeek(), ex = state.field.steps.find(x => x.week === w);
    if (ex && !ex.done) { ex.text = a.text; ex.from = 'coach'; } else if (!ex) state.field.steps.push({ id: uid(), text: a.text, week: w, done: false, from: 'coach' });
    save(); try { await answerAssign('accepted'); } catch {} toast('Added as this week\'s step'); rerender();
  });
  root.querySelector('[data-assign-later]')?.addEventListener('click', async () => { try { await answerAssign('later'); } catch {} rerender(); });
  if (isCoach() && !state.temple?.ownerRites) { keepOwnerRites(); rerender(); return; }
  if (ready()) syncRhythm(shareRhythm);
  root.querySelector('[data-share-ok]')?.addEventListener('click', () => { state.profile.rhythmTold = true; save(); rerender(); });
  root.querySelector('[data-share-off]')?.addEventListener('click', () => { state.profile.rhythmTold = true; state.profile.shareRhythm = false; save(); rerender(); });
  mountReturn(root, rerender);
  mountSpeakBar(root);
  mountTemple(root, rerender);
  mountWeek(root);
  root.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.step, on = !stepDone(p);
    if (!on && !day().steps[p]) { toast('Already counted from what you logged today'); return; }
    setStep(p, on);
    if (p === 'faith') day().prayed = on;
    save(); rerender();
  }));
  const addTask = text => { text = text.trim(); if (!text || tasks().length >= MAX_TASKS) return; tasks().push({ id: uid(), text, done: false }); save(); rerender(); };
  root.querySelector('[data-task-form]')?.addEventListener('submit', e => { e.preventDefault(); addTask(root.querySelector('#task-in').value); });
  root.querySelector('[data-one-use]')?.addEventListener('click', e => addTask(e.currentTarget.dataset.oneUse));
  root.querySelectorAll('[data-task-done]').forEach(b => b.addEventListener('click', () => { const list = tasks(), t = list.find(x => x.id === b.dataset.taskDone); t.done = !t.done; if (t.done && list[0] === t) setStep('field', true); save(); rerender(); }));
  root.querySelectorAll('[data-task-del]').forEach(b => b.addEventListener('click', () => { day().tasks = tasks().filter(x => x.id !== b.dataset.taskDel); save(); rerender(); }));
  const ol = root.querySelector('[data-tasks]'); if (ol) sortable(ol);
}
