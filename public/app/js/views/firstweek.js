// Your first week (15 Nov 2026): seven short daily steps for a new client, one a day, through screens that already exist.
// Shown on Home only in a client's first seven days. Every step is read from real state; nothing extra to log
// (except the rest day's one tap). No streaks, no scores, no shame: a missed day stays open and is simply offered again.
import { state, save, todayKey } from '../store.js';
import { esc, refLink, daysBetween } from '../ui.js';
import { rerender } from '../app.js';

const week = () => (state.journey.week ||= {});
const since = (d, s) => !!d && d >= s;

// [name, title, what to do, button label, where, reference, how it is done]
const DAYS = [
  ['Welcome', 'You are here', 'Welcome and your first Life Check are done. You are loved before you do anything. Have a look at the road ahead.', 'See your journey', '#/journey', 'Philippians 1:6', s => !!state.profile.onboarded],
  ['Faith', 'Read with God', 'Open today\'s reading, take it slowly, and pray it back in your own words. A few quiet minutes is plenty.', 'Open today\'s reading', '#/faith', 'Psalm 119:105',
    s => Object.values(state.faith.progress || {}).some(p => Object.values(p || {}).some(d => since(d, s)))],
  ['Frame', 'Set your mind', 'Four small cards: the Word, say it, ask the Spirit, carry one line into your day.', 'Set my mind', '#/frame', 'Colossians 3:2',
    s => Object.entries(state.days).some(([k, d]) => since(k, s) && d?.mind?.line)],
  ['Fitness', 'Move your body', 'Start a guided workout, or take a walk and log it. Gentle is fine. Your body is a gift to steward.', 'Open Fitness', '#/fitness', '1 Corinthians 6:19-20',
    s => state.fitness.log.some(l => since(l.date, s))],
  ['Family', 'Love one person', 'Choose one person and love them on purpose today: a call, a kind word, a prayer, a helping hand.', 'Love someone', '#/family', '1 John 4:19',
    s => state.family.log.some(l => since(l.date, s))],
  ['Alignment Audit™', 'See yourself honestly', 'Your first Alignment Audit across SPIRIT, SOUL, SOMA, SOCIAL and STEWARD. The score describes the Temple, never the son.', 'Begin the audit', '#/audit/month', 'Lamentations 3:40',
    s => Object.keys(state.audits.monthly || {}).length > 0],
  ['Rest', 'Rest in Him', 'Nothing to do today. Rest is part of the path, not a reward for finishing it.', 'I am resting', '#/fitness/rest', 'Matthew 11:28',
    s => !!week().rest],
];

// Day number of the first week (1–7), or 0 when the first week is over, hidden or there is no start date.
export function weekDay(t = todayKey()) {
  const s = state.profile.started;
  if (!s || week().hidden) return 0;
  const n = daysBetween(s, t) + 1;
  return n >= 1 && n <= 7 ? n : 0;
}

function status(n) {
  const s = state.profile.started;
  return DAYS.map((d, i) => ({ d, done: i < n && d[6](s), open: i < n }));
}

export function firstWeekCard() {
  const n = weekDay(); if (!n) return '';
  const st = status(n), cur = st[n - 1], d = cur.d;
  const behind = st.slice(0, n - 1).filter(x => !x.done);
  const dots = st.map((x, i) => `<span class="${x.done ? 'done' : i === n - 1 ? 'now' : ''}" title="Day ${i + 1}: ${esc(x.d[0])}"></span>`).join('');
  return `<section class="card fw-card"><div class="row between center"><p class="eyebrow">Your first week · Day ${n} of 7</p><a class="small" href="#/journey" style="white-space:nowrap">The week</a></div>
    <div class="fw-dots" aria-hidden="true">${dots}</div>
    <p class="fw-day">${esc(d[0])}</p>
    <p class="h3">${esc(d[1])}</p>
    <p class="small" style="color:var(--soft)">${cur.done ? 'Done for today. Thank God, and carry on gently.' : esc(d[2])}</p>
    ${cur.done ? '' : n === 7 ? '<button class="btn primary" type="button" data-fw-rest>I am resting</button>' : `<a class="btn primary" href="${d[4]}">${esc(d[3])}</a>`}
    ${behind.length ? `<p class="small muted">Still open when you are ready: ${behind.map(x => `<a href="${x.d[4]}">${esc(x.d[0])}</a>`).join(', ')}. No catching up needed.</p>` : ''}
    <p class="small muted">${refLink(d[5])}</p></section>`;
}

// The full seven days, on the journey screen. Shown during the first week, and kept as a quiet record after it.
export function weekPath() {
  const s = state.profile.started; if (!s || week().hidden) return '';
  const n = Math.min(7, Math.max(1, daysBetween(s, todayKey()) + 1)), over = daysBetween(s, todayKey()) + 1 > 7;
  const st = status(7).map((x, i) => ({ ...x, done: i < n && x.d[6](s) }));
  return `<section class="card fw-card"><p class="eyebrow">${over ? 'Your first week' : `Your first week · Day ${n} of 7`}</p>
    <ol class="fw-list">${st.map((x, i) => `<li class="${x.done ? 'done' : i === n - 1 && !over ? 'now' : i < n ? '' : 'ahead'}"><span class="fw-n" aria-hidden="true">${x.done ? '✓' : i + 1}</span>
      <div><b>${esc(x.d[0])}: ${esc(x.d[1])}</b><span class="small muted">${i < n ? `<a href="${x.d[4]}">${esc(x.d[3])}</a>` : 'Opens on day ' + (i + 1)}</span></div></li>`).join('')}</ol>
    <p class="small muted">One step a day, in your own time. A step you miss stays open, and nothing is counted against you.</p>
    <button class="link small" type="button" data-fw-hide>Hide the first week</button></section>`;
}

export function mountWeek(root) {
  root.querySelector('[data-fw-rest]')?.addEventListener('click', () => { week().rest = todayKey(); save(); rerender(); });
  root.querySelector('[data-fw-hide]')?.addEventListener('click', () => { week().hidden = true; save(); rerender(); });
}
