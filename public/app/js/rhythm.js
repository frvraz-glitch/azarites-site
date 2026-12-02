// Rhythm (26 Nov 2026): the when-and-where plan for each daily practice, a small version for a full day,
// a kind return after a gap, calendar reminders, and the rhythm a client may choose to let their coach see.
// Built from the app study in 🧠 Brain/6 Build/Coaching/Research - What Makes Health Faith Habit Apps Work 2026-11-26.md.
// Stewardship, not performance: no streaks, no points, nothing lost on a missed day. A plan is held humbly
// ("A man's heart deviseth his way: but the LORD directeth his steps", Proverbs 16:9, KJV).
import { state, save, day, todayKey } from './store.js';
import { esc, PILLARS, PILLAR_IDS, sheet, closeSheet, toast, download, addDays, daysBetween, weekStart } from './ui.js';
import { stepsDone } from './progress.js';

// Everyday moments a practice can follow. [id, words, a usual time]
export const ANCHORS = [
  ['wake', 'After I wake up', '06:30'],
  ['drink', 'After my first coffee or tea', '07:00'],
  ['breakfast', 'After breakfast', '07:30'],
  ['lunch', 'At lunch', '12:30'],
  ['work', 'After I finish work', '17:30'],
  ['dinner', 'After dinner', '19:00'],
  ['bed', 'Before bed', '21:00'],
];
// The small version of each pillar's practice, for a full or heavy day. The client can reword each one.
export const SMALL = {
  faith: 'Read one verse slowly and pray one honest sentence.',
  fitness: 'Walk for ten minutes.',
  frame: 'Say today\'s truth aloud once.',
  field: 'Give ten minutes to your One Thing.',
  family: 'Send one message to one person you love.',
};
const LABEL = { faith: 'Word and prayer', fitness: 'Move and fuel', frame: 'Renew your mind', field: 'Vision to One Thing', family: 'Love on purpose' };

const plans = () => ((state.temple ||= {}).plan ||= {});
export const planFor = p => plans()[p] || null;
export const smallFor = p => planFor(p)?.small || SMALL[p];
export const planned = () => PILLAR_IDS.filter(p => planFor(p)?.cue);
export const fmtTime = t => { if (!/^\d\d:\d\d$/.test(t || '')) return ''; const [h, m] = t.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
export const whenLine = p => { const pl = planFor(p); return pl?.cue ? `${pl.cue}${pl.time ? ' · ' + fmtTime(pl.time) : ''}` : ''; };
// Pillars in the order the day will meet them: planned ones by time, then the rest.
export const byTime = () => PILLAR_IDS.slice().sort((a, b) => (planFor(a)?.time || '99') < (planFor(b)?.time || '99') ? -1 : (planFor(a)?.time || '99') > (planFor(b)?.time || '99') ? 1 : 0);

// ---------- the plan form (used in the welcome and in the sheet) ----------
export function planFields(p) {
  const pl = planFor(p) || {}, known = ANCHORS.find(a => a[1] === pl.cue), own = pl.cue && !known ? pl.cue : '';
  return `<div class="plan-fields" data-plan-fields="${p}" style="--pc:${PILLARS[p].color}">
    <p class="field-label">When will it happen?</p>
    <div class="choice-row">${ANCHORS.map(([id, words, time]) => `<label class="choice"><input type="radio" name="pl-cue" value="${id}" data-time="${time}" ${known?.[0] === id ? 'checked' : ''}><span>${words}</span></label>`).join('')}
      <label class="choice"><input type="radio" name="pl-cue" value="own" ${own ? 'checked' : ''}><span>Another moment</span></label></div>
    <label class="field plan-own" ${own ? '' : 'hidden'}><span>Your own moment</span><input id="pl-own" maxlength="60" value="${esc(own)}" placeholder="e.g. After the school run"></label>
    <label class="field"><span>Around what time? <em class="muted">(optional)</em></span><input id="pl-time" type="time" value="${esc(pl.time || '')}"></label>
    <label class="field"><span>On a full day, the small version</span><input id="pl-small" maxlength="120" value="${esc(pl.small || SMALL[p])}"></label>
  </div>`;
}
export function mountPlanFields(root) {
  const own = root.querySelector('.plan-own'), time = root.querySelector('#pl-time');
  root.querySelectorAll('input[name="pl-cue"]').forEach(r => r.addEventListener('change', () => {
    own.hidden = r.value !== 'own';
    if (r.dataset.time) time.value = r.dataset.time;
    if (r.value === 'own') root.querySelector('#pl-own').focus();
  }));
}
// Reads the form and saves it. Returns false when no moment was chosen (nothing is saved, nothing is forced).
export function savePlanFields(root) {
  const p = root.querySelector('[data-plan-fields]')?.dataset.planFields; if (!p) return false;
  const pick = root.querySelector('input[name="pl-cue"]:checked')?.value;
  const cue = pick === 'own' ? root.querySelector('#pl-own').value.trim() : ANCHORS.find(a => a[0] === pick)?.[1] || '';
  const small = root.querySelector('#pl-small').value.trim();
  if (!cue) { if (small && small !== SMALL[p]) { plans()[p] = { ...(planFor(p) || {}), small }; save(); } return false; }
  plans()[p] = { cue, time: root.querySelector('#pl-time').value || '', small: small && small !== SMALL[p] ? small : '' };
  save(); return true;
}

const WHY = 'Deciding ahead of time when and where you will do something is associated with better follow-through (meta-analysis, Gollwitzer &amp; Sheeran 2006). A plan is a help, never a law.';
const VERSE = '"A man\'s heart deviseth his way: but the LORD directeth his steps" (<a class="ref" href="#/faith/read/19/16/9">Proverbs 16:9</a>, KJV).';

// One practice: when, and its small version.
export function planSheet(p, done) {
  const s = sheet(`<p class="eyebrow" style="color:${PILLARS[p].color}">${PILLARS[p].name}</p><p class="h3">${LABEL[p]}: give it a place in your day</p>
    <form class="stack" data-plan-form>${planFields(p)}
      <p class="muted small">${WHY}</p>
      <div class="row gap"><button class="btn primary grow">Save</button>${planFor(p)?.cue ? '<button type="button" class="btn ghost" data-plan-clear>Remove</button>' : ''}</div></form>`);
  mountPlanFields(s);
  s.querySelector('[data-plan-form]').addEventListener('submit', e => { e.preventDefault(); if (!savePlanFields(s)) { toast('Choose a moment first'); return; } closeSheet(); done?.(); daySheet(done); });
  s.querySelector('[data-plan-clear]')?.addEventListener('click', () => { delete plans()[p]; save(); closeSheet(); done?.(); daySheet(done); });
}

// The whole day: five practices, each with its moment. Start with one; add another when the first feels settled.
export function daySheet(done) {
  const n = planned().length;
  const s = sheet(`<p class="eyebrow">Plan my day</p><p class="h3">Give each practice a place in your day</p>
    <p class="muted small">Start with one. Add another when the first feels settled.</p>
    <ul class="plan-list">${byTime().map(p => `<li style="--pc:${PILLARS[p].color}"><button type="button" data-plan-p="${p}"><span class="rp-p">${PILLARS[p].name}</span><b>${LABEL[p]}</b>
      <small>${whenLine(p) ? esc(whenLine(p)) : 'No moment chosen yet'}</small></button><span class="plan-go">${whenLine(p) ? 'Change' : 'Choose'}</span></li>`).join('')}</ul>
    ${n ? `<button type="button" class="btn wide" data-plan-ics>Add ${n === 1 ? 'this reminder' : `these ${n} reminders`} to my calendar</button>
      <p class="muted small">A calendar file with one quiet daily reminder for each practice you have planned. Your phone's calendar does the reminding; change or delete them there any time.</p>` : ''}
    <p class="muted small">${VERSE}</p>`);
  s.querySelectorAll('[data-plan-p]').forEach(b => b.addEventListener('click', () => planSheet(b.dataset.planP, done)));
  s.querySelector('[data-plan-ics]')?.addEventListener('click', () => download('azr-coach-rhythm.ics', icsText(), 'text/calendar'));
}

// ---------- calendar reminders (a web app can't send notifications, so the phone's own calendar gives the cue) ----------
const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
export function icsText() {
  const t = todayKey().replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = planned().filter(p => planFor(p).time).map(p => { const pl = planFor(p), hm = pl.time.replace(':', '');
    return ['BEGIN:VEVENT', `UID:azr-coach-${p}@azarites`, `DTSTAMP:${stamp}`, `DTSTART:${t}T${hm}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY',
      `SUMMARY:${icsEsc(`${PILLARS[p].name}: ${LABEL[p]}`)}`, `DESCRIPTION:${icsEsc(`${pl.cue}. On a full day: ${smallFor(p)}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(LABEL[p])}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Azarites//Azarites App//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}

// ---------- coming back after a gap ----------
// The last day (before today) with any step, looking back up to 120 days. null when there has never been one.
export function lastActive() {
  const t = todayKey();
  for (let i = 1; i <= 120; i++) { const k = addDays(t, -i); if (state.profile.started && k < state.profile.started) break; if (stepsDone(k) > 0) return k; }
  return null;
}
// Full days without a step since the last one (0 when yesterday had a step).
export function quietDays() {
  const last = lastActive(), t = todayKey();
  if (last) return daysBetween(last, t) - 1;
  return state.profile.started ? Math.min(120, daysBetween(state.profile.started, t) - 1) : 0;
}
export function returnCard() {
  const d = day(), q = quietDays();
  if (!state.profile.onboarded || q < 3 || stepsDone() > 0 || d.backSeen) return '';
  const p = PILLARS[state.profile.focus] ? state.profile.focus : 'faith';
  return `<section class="card return-card" style="--pc:${PILLARS[p].color}"><p class="eyebrow">Welcome back</p>
    <p class="h3">Nothing to catch up on. Begin again from here.</p>
    <p class="small">"It is of the LORD's mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness" (<a class="ref" href="#/faith/read/24/3/22/23">Lamentations 3:22–23</a>, KJV).</p>
    <p class="return-small"><span class="rp-p">${PILLARS[p].name} · one small step</span>${esc(smallFor(p))}</p>
    <div class="row gap wrap"><a class="btn primary grow" href="#/${p}">Take this step</a><a class="btn ghost" href="#/connect">Message my coach</a><button type="button" class="link small" data-back-hide>Not now</button></div></section>`;
}
export function mountReturn(root, rerender) {
  root.querySelector('[data-back-hide]')?.addEventListener('click', () => { day().backSeen = true; save(); rerender(); });
}

// ---------- the rhythm a client may let their coach see ----------
// Counts only: how many days this week had a step, and the last day with one. Never what was read, written or logged.
// 26 Nov 2026 (Aziel: RHYTHM-ON): on by default. Nothing is sent until the client has been told (the welcome, or a
// one-time note on Home for people who were here before), and they can switch it off in Coach Connect.
export const sharing = () => state.profile.shareRhythm !== false;
export const shareNotice = () => !state.profile.onboarded || !sharing() || state.profile.rhythmTold ? '' : `<section class="card coach-step"><p class="eyebrow">New · your coach</p>
    <p class="h3">Your coach can see your weekly rhythm</p>
    <p class="small">Only how many days this week had a step, and the last day with one. Never what you read, wrote or logged. It helps your coach know when to reach out.</p>
    <div class="row gap wrap"><button type="button" class="btn primary" data-share-ok>OK</button><button type="button" class="btn ghost" data-share-off>Switch it off</button></div></section>`;
export function rhythmSummary() {
  const t = todayKey(), w = weekStart(t);
  const days = Array.from({ length: 7 }, (_, i) => addDays(w, i)).filter(k => k <= t && stepsDone(k) > 0).length;
  return { week: w, days, last: stepsDone() > 0 ? t : lastActive(), plans: planned().length };
}
// Sends the summary when sharing is on and something changed. `push` is connect.shareRhythm.
export function syncRhythm(push) {
  const t = state.temple ||= {};
  if (sharing() && !state.profile.rhythmTold) return;
  if (!sharing()) { if (t.shared) { t.shared = ''; save(); push(null).catch(() => {}); } return; }
  const r = rhythmSummary(), sig = JSON.stringify(r);
  if (sig === t.shared) return;
  push(r).then(() => { t.shared = sig; save(); }).catch(() => {});
}
// For the coach's roster: words for what a client shared.
export function rhythmChip(r, today = todayKey()) {
  if (!r || !r.last && !r.week) return null;
  const quiet = r.last ? daysBetween(r.last, today) - 1 : null;
  if (quiet == null) return { text: 'No step yet', quiet: true };
  if (quiet >= 3) return { text: `Quiet ${quiet} days · a good day to reach out`, quiet: true };
  return { text: r.week === weekStart(today) ? `${r.days} of 7 days this week` : 'Active this week', quiet: false };
}
