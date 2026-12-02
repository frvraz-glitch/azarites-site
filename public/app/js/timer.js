// One shared, wall-clock-based timer. It survives tab switches and phone sleep
// because it stores the phase end time, not a countdown.
//
// A timer is a list of phases: [{ label, sec, kind }]. kind drives colour/sound:
// 'work' | 'rest' | 'on' | 'off' | 'inhale' | 'hold' | 'exhale' | 'prep'

const KEY = 'azr.coaching.timer.v1';
const subs = new Set();
let t = null;          // { id, title, phases, i, endAt, pausedLeft, onDone }
let loop = null;
let audio = null;

// 26 Nov 2026 (Aziel): soft, ethereal chimes instead of beeps. Each note is a singing-bowl-like tone: a gentle
// swell, a long fade, a few airy overtones and a soft echo. Made live with Web Audio (no files).
let bus = null;
function ctxBus() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (!bus) {
    bus = audio.createGain(); bus.gain.value = 0.9;
    const lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.3;
    // a soft echo tail: two feedback delays, quiet and dark
    const wet = audio.createGain(); wet.gain.value = 0.32;
    [0.23, 0.37].forEach(dt => { const d = audio.createDelay(1), fb = audio.createGain(), f = audio.createBiquadFilter();
      d.delayTime.value = dt; fb.gain.value = 0.42; f.type = 'lowpass'; f.frequency.value = 1800;
      bus.connect(d); d.connect(f); f.connect(fb); fb.connect(d); f.connect(wet); });
    bus.connect(lp); wet.connect(lp); lp.connect(audio.destination);
  }
  return audio;
}
function bell(freq, at, { vol = 0.12, dur = 3.2 } = {}) {
  const a = ctxBus(), t0 = a.currentTime + at;
  // fundamental plus soft, slightly inharmonic overtones (bowl-like), each fading at its own pace
  [[1, 1, 1], [2.01, 0.28, 0.6], [2.98, 0.12, 0.45], [4.2, 0.05, 0.3]].forEach(([m, g, d]) => {
    const o = a.createOscillator(), gn = a.createGain();
    o.type = 'sine'; o.frequency.value = freq * m; o.detune.value = (Math.random() - 0.5) * 6;
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(vol * g, t0 + 0.06);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * d);
    o.connect(gn); gn.connect(bus); o.start(t0); o.stop(t0 + dur * d + 0.05);
  });
}
const CHIMES = {
  start: [[523.25, 0], [783.99, 0.34]],                 // C5, G5: a soft rising open fifth
  end: [[783.99, 0], [659.25, 0.5], [523.25, 1.0], [392, 1.5]], // G5, E5, C5, G4: settling to rest
  up: [[659.25, 0]],                                     // inhale / work: one light chime
  down: [[440, 0]],                                      // exhale / rest: one low chime
  soft: [[523.25, 0]],
};
function chime(name, vol) {
  try { (CHIMES[name] || CHIMES.soft).forEach(([f, at]) => bell(f, at, { vol: vol ?? (name === 'end' ? 0.13 : name === 'start' ? 0.11 : 0.07), dur: name === 'end' ? 4.2 : 3 })); } catch {}
  try { navigator.vibrate?.(name === 'end' ? [60, 120, 60] : 40); } catch {}
}
export const unlockAudio = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} };

function persist() {
  try {
    if (!t) { localStorage.removeItem(KEY); return; }
    const { onDone, ...rest } = t;
    localStorage.setItem(KEY, JSON.stringify(rest));
  } catch {}
}

function notify(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
      navigator.serviceWorker?.getRegistration().then(r => r ? r.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'azr-coach-timer' }) : new Notification(title, { body }));
    }
  } catch {}
}

function tick() {
  if (!t) return;
  if (t.pausedLeft == null && Date.now() >= t.endAt) {
    const done = t.phases[t.i];
    t.i += 1;
    if (t.i >= t.phases.length) {
      chime('end');
      notify(t.title, 'Complete. Well done.');
      const cb = doneHandlers.get(t.id);
      const finished = t;
      t = null; persist(); stopLoop();
      cb?.(finished);
      emit();
      return;
    }
    const next = t.phases[t.i];
    t.endAt = Date.now() + next.sec * 1000;
    const hi = ['on', 'work', 'inhale'].includes(next.kind);
    chime(hi ? 'up' : next.kind === 'hold' ? 'soft' : 'down');
    notify(t.title, `${next.label} — ${fmt(next.sec)}`);
    persist();
    phaseHandlers.get(t.id)?.(next, done);
  }
  emit();
}
function startLoop() { if (!loop) loop = setInterval(tick, 200); }
function stopLoop() { clearInterval(loop); loop = null; }
function emit() { subs.forEach(fn => fn(snapshot())); }

const doneHandlers = new Map();
const phaseHandlers = new Map();

export function start(id, title, phases, { onDone, onPhase } = {}) {
  unlockAudio();
  if (onDone) doneHandlers.set(id, onDone);
  if (onPhase) phaseHandlers.set(id, onPhase);
  t = { id, title, phases, i: 0, endAt: Date.now() + phases[0].sec * 1000, pausedLeft: null, startedAt: Date.now() };
  chime('start');
  persist(); startLoop(); emit();
}
export function pause() {
  if (!t || t.pausedLeft != null) return;
  t.pausedLeft = Math.max(0, t.endAt - Date.now()); persist(); emit();
}
export function resume() {
  if (!t || t.pausedLeft == null) return;
  t.endAt = Date.now() + t.pausedLeft; t.pausedLeft = null; persist(); startLoop(); emit();
}
// Adds time to the current phase (e.g. "+1 min" on a ring timer).
export function extend(sec) {
  if (!t) return; const ph = t.phases[t.i];
  t.phases = t.phases.map((p, k) => k === t.i ? { ...p, sec: p.sec + sec } : p);
  if (t.pausedLeft != null) t.pausedLeft += sec * 1000; else t.endAt += sec * 1000;
  persist(); emit();
}
export function stop() { t = null; persist(); stopLoop(); emit(); }
export function skip() { if (t) { t.endAt = Date.now(); t.pausedLeft = null; tick(); } }
export function registerDone(id, fn) { doneHandlers.set(id, fn); }
export function registerPhase(id, fn) { phaseHandlers.set(id, fn); }

export function snapshot() {
  if (!t) return null;
  const ph = t.phases[t.i];
  const left = t.pausedLeft != null ? t.pausedLeft : Math.max(0, t.endAt - Date.now());
  return {
    id: t.id, title: t.title, phase: ph, index: t.i, total: t.phases.length,
    leftMs: left, pct: 1 - left / (ph.sec * 1000), paused: t.pausedLeft != null,
    elapsedTotal: t.phases.slice(0, t.i).reduce((s, p) => s + p.sec, 0) + (ph.sec - left / 1000),
  };
}
export const subscribe = fn => (subs.add(fn), () => subs.delete(fn));
export const fmt = (sec) => { sec = Math.max(0, Math.ceil(sec)); const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, '0')}`; };

// Restore after reload.
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && saved.phases) {
    t = saved;
    // Fast-forward through phases that ended while the app was closed.
    while (t && t.pausedLeft == null && Date.now() >= t.endAt && t.i < t.phases.length - 1) {
      const over = Date.now() - t.endAt; t.i += 1; t.endAt = Date.now() - over + t.phases[t.i].sec * 1000;
    }
    startLoop();
  }
} catch {}
