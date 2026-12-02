// Guided walk or run with spoken Scripture cues, and programme weeks (15 Nov 2026).
// Stewardship, not performance: no scores, no streaks. Repeat a week as often as you need. The voice is your phone's own speech;
// keep the screen on (a wake lock is requested where the phone allows). Not medical advice: see a doctor first if unsure.
import { state, save, todayKey, uid } from '../store.js';
import { esc, refLink, toast, addDays, weekStart, daysBetween } from '../ui.js';
import { parseRef, refLabel } from '../data/refs.js';
import { getBible, passageText } from '../bible.js';
import { PROGRAMMES, CUES } from '../data/programme.js';
import * as timer from '../timer.js';
import { rerender } from '../app.js';

// 17 Nov 2026 (Aziel): the spoken voice is removed; it didn't sound human. Cues are now tones, vibration and on-screen text.
const speak = () => {};
const speakOld = text => { try { const ss = window.speechSynthesis; if (!ss || !text) return; const u = new SpeechSynthesisUtterance(text), vs = ss.getVoices(); u.voice = vs.find(v => /en-AU/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; u.rate = .95; ss.speak(u); } catch {} };
let wake = null;
const keepAwake = async on => { try { if (on && navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); else { await wake?.release(); wake = null; } } catch {} };

// ---------- programme ----------
const prog = () => state.fitness.prog || null;
export function programmeState() {
  const p = prog(); if (!p || !PROGRAMMES[p.id]) return null;
  const P = PROGRAMMES[p.id], idx = Math.floor(daysBetween(weekStart(p.start), weekStart(todayKey())) / 7);
  return { P, idx, week: P.weeks[Math.min(idx, P.weeks.length - 1)], over: idx >= P.weeks.length, id: p.id };
}
const sessionsThisWeek = P => { const w0 = weekStart(todayKey()); return state.fitness.log.filter(l => l.date >= w0 && (l.type === P.type || (P.type === 'Walk' && l.type === 'Run'))).length; };

export function programmeCard() {
  const s = programmeState();
  if (!s) return `<section class="card"><p class="eyebrow">Programme weeks</p><p class="h3">A gentle build, week by week</p>
    ${Object.entries(PROGRAMMES).map(([id, P]) => `<div class="row between center prog-opt"><div><b>${esc(P.name)}</b><p class="muted small">${esc(P.for)}</p></div><button class="btn small" data-prog-start="${id}">Start</button></div>`).join('')}
    <p class="muted small">Skip or repeat any week: there is no behind. If you have a health condition or are new to exercise, see your doctor first.</p></section>`;
  const { P, week, over, idx } = s, done = sessionsThisWeek(P);
  if (over) return `<section class="card"><p class="eyebrow">${esc(P.name)}</p><p class="h3">Programme complete</p><p>Thank God for a body that moves. Start again or choose another.</p>
    <div class="row gap wrap"><button class="btn primary" data-prog-start="${s.id}">Start again</button><button class="btn ghost" data-prog-stop>Close</button></div></section>`;
  return `<section class="card prog"><div class="row between"><p class="eyebrow">${esc(P.name)}</p><button class="link small" data-prog-stop>Leave</button></div>
    <p class="h3">Week ${week.n} of ${P.weeks.length}</p>
    <div class="pm">${P.weeks.map((w, i) => `<span class="pm-dot ${i < idx ? 'ok' : ''} ${i === idx ? 'now' : ''}" title="Week ${w.n}"></span>`).join('')}</div>
    <p>${week.sessions} sessions this week, about ${week.min} minutes. ${esc(week.note)}</p>
    <p class="small"><b>${Math.min(done, week.sessions)} of ${week.sessions}</b> logged so far · carry ${refLink(week.verse)}</p>
    <div class="row gap wrap"><button class="btn small ghost" data-prog-repeat>Repeat this week</button><button class="btn small ghost" data-prog-skip>Move on a week</button></div></section>`;
}

// ---------- guided session ----------
let G = null, unsub = null;
export function guidedCard() {
  const s = programmeState(), run = s && !s.over && s.week.run;
  if (timer.snapshot()?.id === 'guided') return `<section class="card guided"><p class="eyebrow">Guided session</p><p class="h3" data-gw-live>Starting…</p><p class="muted small" data-gw-cue></p>
    <div class="row gap"><button class="btn ghost" data-gw-stop>Stop</button><button class="btn primary grow" data-gw-skip>Next</button></div></section>`;
  return `<section class="card guided"><p class="eyebrow">Guided walk or run</p><p class="h3">${run ? 'Run and walk, with Scripture' : 'Walk with Scripture'}</p>
    <p class="muted small">A tone and a buzz tell you when to change pace, and a short Scripture shows on screen as you go. Keep the screen on.</p>
    <div class="row gap wrap">${run ? `<button class="btn primary" data-gw="runwalk">Start this week's run/walk</button>` : [10, 20, 30].map(m => `<button class="btn ${m === 20 ? 'primary' : ''}" data-gw="walk:${m}">${m} min walk</button>`).join('')}</div>
</section>`;
}
async function cueText(ref) {
  const r = parseRef(ref); if (!r) return { label: ref, text: '' };
  try { const bb = await getBible(); return { label: refLabel(r), text: passageText(bb, r).map(v => v.t).join(' ') }; } catch { return { label: refLabel(r), text: '' }; }
}
async function buildPhases(mode) {
  const ph = [], cues = {};
  const prep = (label, sec, say) => ph.push({ label, sec, kind: 'prep', say });
  const cueAt = async (i, ref) => { const c = await cueText(ref); cues[i] = c; };
  if (mode.startsWith('walk')) {
    const mins = +mode.split(':')[1] || 20, blocks = Math.max(1, Math.floor((mins - 4) / 4));
    prep('Easy start', 120, 'Easy start. Walk gently for two minutes. Thank God for your body.');
    for (let i = 0; i < blocks; i++) { ph.push({ label: 'Brisk walk', sec: 240, kind: 'work', say: 'Brisk pace. You should still be able to talk.' }); await cueAt(ph.length - 1, CUES[i % CUES.length]); }
    ph.push({ label: 'Cool down', sec: 120, kind: 'rest', say: 'Cool down. Slow right down, and breathe.' });
  } else {
    const s = programmeState(), [run, walk, reps] = s.week.run;
    prep('Warm up walk', 180, 'Warm up. Walk briskly for three minutes.');
    for (let i = 0; i < reps; i++) {
      ph.push({ label: 'Run easy', sec: run, kind: 'work', say: 'Run easy. Slow enough to talk.' }); if (i === 0) await cueAt(ph.length - 1, 'Hebrews 12:1-2');
      ph.push({ label: 'Walk', sec: walk, kind: 'rest', say: 'Walk and recover.' }); if (i % 2 === 1) await cueAt(ph.length - 1, CUES[(i >> 1) % CUES.length]);
    }
    ph.push({ label: 'Cool down walk', sec: 180, kind: 'rest', say: 'Cool down. Walk slowly and thank God.' });
  }
  return { ph, cues };
}
export function mountGuided(root) {
  unsub?.(); unsub = null;
  root.querySelectorAll('[data-prog-start]').forEach(b => b.addEventListener('click', () => { state.fitness.prog = { id: b.dataset.progStart, start: todayKey() }; save(); toast('Week 1 begins'); rerender(); }));
  root.querySelector('[data-prog-stop]')?.addEventListener('click', () => { state.fitness.prog = null; save(); rerender(); });
  root.querySelector('[data-prog-repeat]')?.addEventListener('click', () => { const p = prog(); p.start = addDays(p.start, 7); save(); toast('Repeating this week. No rush.'); rerender(); });
  root.querySelector('[data-prog-skip]')?.addEventListener('click', () => { const p = prog(); p.start = addDays(p.start, -7); save(); rerender(); });
  root.querySelectorAll('[data-gw]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true; b.textContent = 'Getting ready…';
    const { ph, cues } = await buildPhases(b.dataset.gw), runType = b.dataset.gw === 'runwalk';
    G = { cues, start: Date.now(), run: runType, total: ph.reduce((a, p) => a + p.sec, 0) };
    const announce = (p, i) => { speak(p.say); const c = cues[i]; if (c?.text) setTimeout(() => speak(`${c.label}. ${c.text}`), 3500); const el = document.querySelector('[data-gw-cue]'); if (el) el.innerHTML = c ? `${esc(c.label)}: ${esc(c.text.slice(0, 160))}` : ''; };
    timer.start('guided', runType ? 'Run and walk' : 'Walk with Scripture', ph, {
      onPhase: (next) => announce(next, timer.snapshot()?.index ?? 0),
      onDone: () => { keepAwake(false); speak('Well done. Thank God for the strength He gives.'); const min = Math.max(1, Math.round((Date.now() - G.start) / 60000)); state.fitness.log.push({ id: uid(), date: todayKey(), type: runType ? 'Run' : 'Walk', min }); save(); toast(`${min} min logged. "He gives power to the faint." (Isaiah 40:29)`); rerender(); },
    });
    keepAwake(true); announce(ph[0], 0); rerender();
  }));
  root.querySelector('[data-gw-stop]')?.addEventListener('click', () => { timer.stop(); window.speechSynthesis?.cancel(); keepAwake(false); rerender(); });
  root.querySelector('[data-gw-skip]')?.addEventListener('click', () => timer.skip());
  const live = root.querySelector('[data-gw-live]');
  if (live) unsub = timer.subscribe(s => { const el = document.querySelector('[data-gw-live]'); if (!el || !s || s.id !== 'guided') return; el.textContent = `${s.phase.label} · ${timer.fmt(s.leftMs / 1000)}`; });
}
