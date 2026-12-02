// Your journey (14 Nov 2026): where a client is on the coaching path and the one next step.
// Intake → first Alignment Audit™ → 7x7 Life Reset → monthly audits → Ebenezer stones.
// Every stage is read from real state. A record of grace: nothing is ever lost, and a return is never a restart.
// The 7x7 weeks follow 🧠 Brain/3 Temple/Frameworks/Az Life Reset.md (a draft framework; Aziel owns the wording).
import { state, save, todayKey } from '../store.js';
import { esc, head, howTo, refLink, fmtDate, addDays, daysBetween, toast } from '../ui.js';
import { pathPct, nextModule } from '../progress.js';
import { stones } from '../data/stones.js';
import { ready, shareJourney } from '../connect.js';
import { rerender } from '../app.js';
import { weekPath, mountWeek } from './firstweek.js';

export const WEEKS = [
  ['Two Roads', 'Know where you are and choose where you\'re going'],
  ['Received', 'Identity received, then lived out'],
  ['Sow', 'Stop talking; start sowing'],
  ['Guard the Gates', 'Win back your attention'],
  ['Faithful in Little', 'Train focus like strength'],
  ['True Rest', 'Rest that actually restores'],
  ['Fruit', 'Steward and serve'],
];
const monthKey = (d = new Date()) => todayKey(d).slice(0, 7);
const monthName = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); };
const nextMonday = (t = todayKey()) => { const dow = (new Date(t + 'T00:00').getDay() + 6) % 7; return dow === 0 ? t : addDays(t, 7 - dow); };

// The current 7x7 block: day 1–49 the seven weeks, day 50 Jubilee, after that the block is complete.
export function resetNow(t = todayKey()) {
  const blocks = state.journey.resets || [];
  const cur = blocks[blocks.length - 1];
  const done = blocks.filter(b => daysBetween(b.start, t) + 1 > 50).length;
  if (!cur) return { status: 'none', done };
  const day = daysBetween(cur.start, t) + 1;
  if (day < 1) return { status: 'soon', start: cur.start, inDays: 1 - day, done };
  if (day > 50) return { status: 'done', start: cur.start, done };
  const week = Math.min(7, Math.ceil(day / 7)), dow = ((day - 1) % 7) + 1;
  return { status: 'active', start: cur.start, day, week, dow, jubilee: day === 50, done, n: blocks.length };
}

// The whole journey, derived. `now` is the stage the client is in; each stage carries one next step.
export function journey(t = todayKey()) {
  const months = Object.keys(state.audits.monthly).sort(), mk = monthKey(), r = resetNow(t);
  const st = stones(), got = st.filter(s => s.earned), ahead = st.find(s => !s.earned);
  const auditDone = months.length > 0, thisMonth = months.includes(mk);
  const S = [];
  S.push({ id: 'intake', name: 'Intake', done: !!state.profile.onboarded,
    line: state.profile.started ? `Welcomed ${fmtDate(state.profile.started, { day: 'numeric', month: 'short', year: 'numeric' })}${state.checks.length ? ` · ${state.checks.length} Life Check${state.checks.length > 1 ? 's' : ''}` : ''}` : 'Your name, your hope for this season and a Life Check',
    next: ['Take a fresh Life Check', '#/me'], ref: 'Psalm 139:23-24' });
  S.push({ id: 'audit', name: 'First Alignment Audit™', done: auditDone,
    line: auditDone ? `First audit: ${monthName(months[0])}. SPIRIT, SOUL, SOMA, SOCIAL and STEWARD, seen honestly` : 'Score the five pillars 0–10 with evidence. The score describes the Temple, never the son',
    next: ['Take your first Alignment Audit', '#/audit/month'], ref: 'Lamentations 3:40' });
  const resetLine = r.status === 'active' ? (r.jubilee ? 'Day 50 · Jubilee. Floors only, no targets, no scorecard' : `Day ${r.day} of 49 · Week ${r.week}: ${WEEKS[r.week - 1][0]}. ${WEEKS[r.week - 1][1]}`)
    : r.status === 'soon' ? `Begins ${fmtDate(r.start, { weekday: 'long', day: 'numeric', month: 'short' })}`
    : r.status === 'done' ? `${r.done} block${r.done > 1 ? 's' : ''} walked through, with a Jubilee after each`
    : 'Seven weeks of seven days with your coach, then a Day 50 Jubilee rest';
  S.push({ id: 'reset', name: '7x7 Life Reset', done: r.status === 'done', line: resetLine, reset: r, next: resetStep(r), ref: r.jubilee ? 'Leviticus 25:10' : r.day === 49 ? 'Habakkuk 2:2' : 'Psalm 90:12' });
  S.push({ id: 'monthly', name: 'Monthly audits', done: false, ongoing: true,
    line: months.length ? `${months.length} month${months.length > 1 ? 's' : ''} audited${thisMonth ? `, ${monthName(mk).split(' ')[0]} included` : ''}` : 'Once a month, look back with grace and choose one change',
    next: thisMonth ? ['See your audit history', '#/audit/history'] : [`${monthName(mk).split(' ')[0]}'s Alignment Audit`, '#/audit/month'], ref: 'Lamentations 3:22-23' });
  S.push({ id: 'stones', name: 'Ebenezer stones', done: false, ongoing: true, stones: st,
    line: `${got.length} of ${st.length} set up${got.length ? `. Latest: ${got[got.length - 1].title}` : ''}`,
    next: ahead ? [`Ahead: ${ahead.title}`, '#/me'] : ['See every stone', '#/me'], ref: '1 Samuel 7:12' });
  const now = S.find(s => !s.done && !s.ongoing) || S[3];
  return { stages: S, now, reset: r, label: shareLabel(now, r, months.length) };
}

function resetStep(r) {
  if (r.status === 'none' || r.status === 'done') return [r.done ? 'Begin another 7x7' : 'Choose a start day', '#/journey/start'];
  if (r.status === 'soon') return ['Get ready: write who you are in Christ', '#/field'];
  if (r.jubilee) return ['Rest today. Plan the next 7x7 when you\'re ready', '#/journey/start'];
  if (r.day === 49) return ['Retake the Alignment Audit and give thanks', '#/audit/month'];
  if (r.dow === 6) return ['Sabbath eve: this week\'s review with your coach', '#/audit'];
  if (r.dow === 7) return ['Sabbath. Rest; there\'s nothing to catch up', '#/faith'];
  return [`Today's steps carry week ${r.week}`, '#/home'];
}

// What the coach's roster shows (stage only, never entries).
function shareLabel(now, r, months) {
  if (now.id === 'reset' && r.status === 'active') return r.jubilee ? '7x7 · Jubilee' : `7x7 · Week ${r.week}, day ${r.dow}`;
  if (now.id === 'reset' && r.status === 'soon') return `7x7 · starts ${fmtDate(r.start, { day: 'numeric', month: 'short' })}`;
  if (now.id === 'reset') return r.done ? `7x7 · ${r.done} done, next not started` : 'Ready for the 7x7';
  if (now.id === 'monthly') return `Monthly rhythm · ${months} audit${months === 1 ? '' : 's'}`;
  return now.name;
}
export function syncJourney() {
  if (!ready()) return;
  const { now, label } = journey();
  if (state.journey.shared === label) return;
  shareJourney({ stage: now.id, label }).then(() => { state.journey.shared = label; save(); }).catch(() => {});
}

// ---------- Home card ----------
export function journeyCard() {
  const j = journey(), i = j.stages.indexOf(j.now);
  return `<a class="card jr-card" href="#/journey"><div class="row between center"><p class="eyebrow">Your journey</p><span class="small">Open</span></div>
    <div class="jr-mini">${j.stages.map((s, k) => `<span class="${s.done ? 'done' : k === i ? 'now' : ''}" title="${esc(s.name)}"></span>`).join('<i></i>')}</div>
    <p class="h3">${esc(j.now.name)}<span class="muted">: ${esc(j.now.line)}</span></p>
    <p class="small amber">Next: ${esc(j.now.next[0])}</p></a>`;
}

// ---------- screen ----------
function grid(r) {
  // 49 days and the Jubilee. Days are lit by time walked through, not by performance.
  const cells = Array.from({ length: 49 }, (_, k) => {
    const d = k + 1, cls = r.status === 'done' || (r.day && d < r.day) ? 'past' : r.day === d ? 'today' : '';
    return `<span class="${cls}${d % 7 === 0 ? ' sab' : ''}" title="Day ${d}"></span>`;
  }).join('');
  return `<div class="jr-77"><div class="jr-weeks">${WEEKS.map((w, k) => `<b class="${r.week === k + 1 ? 'on' : ''}">${k + 1}</b>`).join('')}</div>
    <div class="jr-days">${cells}</div><span class="jr-jub ${r.jubilee ? 'today' : r.status === 'done' ? 'past' : ''}" title="Day 50 · Jubilee">50</span></div>
    <p class="muted small">Seven weeks, seven days each. The seventh day of every week is Sabbath. The gold mark is Day 50, the Jubilee.</p>`;
}

function startForm() {
  const r = resetNow();
  return `<section class="card" id="jr-start"><p class="eyebrow">${r.status === 'active' ? 'Change your start day' : 'Begin a 7x7'}</p>
    <p class="small">Pick the day your seven weeks begin. Choose it so the seventh day of each week lands on your Sabbath: a Monday start makes Saturday your review day and Sunday your Sabbath. Talk it over with your coach first.</p>
    <label class="field"><span>Day 1</span><input type="date" data-start value="${r.status === 'active' || r.status === 'soon' ? r.start : nextMonday()}"></label>
    <div class="row gap wrap"><button class="btn primary grow" data-begin>${r.status === 'active' || r.status === 'soon' ? 'Save start day' : 'Begin on this day'}</button><a class="btn ghost" href="#/journey">Not now</a></div></section>`;
}

export function render(params) {
  const j = journey(), i = j.stages.indexOf(j.now), r = j.reset;
  return head('Your journey', 'Where you are on the path, and the one next step.', 'Coaching')
    + howTo('How your journey works', [
      'Five stages: intake, a first Alignment Audit™, the 7x7 Life Reset, monthly audits, and Ebenezer stones along the way.',
      'Each stage fills in from what you already do in the app. There\'s nothing extra to log.',
      'Nothing here is ever taken away. If you step off the path, you simply come back. That\'s a return, not a restart.',
      'Your coach sees which stage you\'re on, so you can walk it together. Your entries stay private.',
    ])
    + (params[0] === 'start' ? startForm() : '')
    + `<section class="card jr-hero"><p class="eyebrow">Where you are</p>
      <h2>${i < 3 ? 'Stage ' + (i + 1) + ' · ' : ''}<em>${esc(j.now.name)}</em></h2>
      <p class="small" style="color:var(--soft)">${esc(j.now.line)}</p>
      <a class="btn primary" href="${j.now.next[1]}">${esc(j.now.next[0])}</a></section>
    ${weekPath()}
    <ol class="jr-path">${j.stages.map((s, k) => `<li class="${s.done ? 'done' : k === i ? 'now' : s.ongoing ? 'ongoing' : ''}">
      <span class="jr-node" aria-hidden="true">${s.done ? '✓' : k + 1}</span>
      <div class="jr-body"><p class="eyebrow">${s.done ? 'Walked' : k === i ? 'Now' : s.ongoing ? 'Along the way' : 'Ahead'}</p>
        <p class="jr-name">${esc(s.name)}</p><p class="small muted">${esc(s.line)}</p>
        ${s.id === 'reset' && (r.status !== 'none' || k === i) ? grid(r) : ''}
        ${s.id === 'reset' && r.status !== 'none' ? `<p class="small muted">${pathPct() > 0 ? `Your Path: ${Math.round(pathPct() * 100)}% walked` : 'Your Path waits in Field'}${nextModule() ? ` · next: <a href="#/field/m/${nextModule().id}">${esc(nextModule().title)}</a>` : ''}</p>` : ''}
        ${s.id === 'stones' ? `<div class="stones">${s.stones.map(x => `<span class="stone ${x.earned ? 'on' : ''}" title="${esc(x.title)}"></span>`).join('')}</div>` : ''}
        ${k !== i ? `<p class="small"><a href="${s.next[1]}">${esc(s.next[0])}</a> · ${refLink(s.ref)}</p>` : `<p class="small">${refLink(s.ref)}</p>`}
        ${s.id === 'reset' && (r.status === 'active' || r.status === 'soon') ? '<p class="small"><a href="#/journey/start">Change start day</a></p>' : ''}
      </div></li>`).join('')}</ol>
    <p class="muted small center-text">"He who has begun a good work in you will complete it." ${refLink('Philippians 1:6')}</p>`;
}

export function mount(root, params) {
  syncJourney(); mountWeek(root);
  if (params[0] === 'start') root.querySelector('#jr-start')?.scrollIntoView({ block: 'start' });
  root.querySelector('[data-begin]')?.addEventListener('click', () => {
    const v = root.querySelector('[data-start]').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return toast('Choose a day first');
    const blocks = state.journey.resets ||= [], r = resetNow();
    if ((r.status === 'active' || r.status === 'soon') && blocks.length) blocks[blocks.length - 1].start = v;
    else blocks.push({ start: v, at: Date.now() });
    save(); toast(daysBetween(todayKey(), v) > 0 ? 'Your 7x7 is set' : 'Your 7x7 has begun');
    if (location.hash === '#/journey') rerender(); else location.hash = '#/journey';
  });
}
