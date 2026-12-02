// Soft sound (24 Nov 2026): a quiet, warm tone under every guided practice (Be still, guided walks and runs,
// breath prayer, phone-down). Made live in the browser with Web Audio: no files to download, nothing leaves the page.
// It follows the shared timer: it fades in when a timer starts, swells gently with inhale and settles with exhale,
// and fades out on pause or finish. Me → Sound turns it off.
import { state } from './store.js';

let ctx = null, master = null, voices = [], on = false;
const CHORD = [110, 164.81, 220, 277.18]; // A2, E3, A3, C#4: an open, restful A major

function build() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4;
  // a slow shimmer on the filter
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain(); lfo.frequency.value = 0.07; lfoGain.gain.value = 260;
  lfo.connect(lfoGain); lfoGain.connect(lp.frequency); lfo.start();
  master.connect(lp); lp.connect(ctx.destination);
  voices = CHORD.flatMap((f, i) => [-4, 4].map(det => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = i === 0 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det;
    g.gain.value = i === 0 ? 0.32 : 0.11 / (i * 0.8);
    o.connect(g); g.connect(master); o.start(); return o;
  }));
  voices.push(lfo);
}

function fadeTo(v, sec) {
  if (!master) return;
  const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(v, t + sec);
}

function stop() {
  if (!on) return; on = false; fadeTo(0, 1.6);
  const old = voices; setTimeout(() => { if (on) return; old.forEach(o => { try { o.stop(); } catch {} }); if (voices === old) { voices = []; master = null; } }, 1800);
}

let lastKind = '';
export function syncAmbient(s) {
  const wanted = s && !s.paused && state.prefs?.ambient !== false;
  if (!wanted) { stop(); lastKind = ''; return; }
  try {
    if (!on) { if (!master) build(); ctx.resume?.(); on = true; fadeTo(0.05, 2.5); }
    const k = s.phase?.kind || '';
    if (k !== lastKind) { lastKind = k; fadeTo(k === 'inhale' ? 0.075 : k === 'exhale' ? 0.035 : k === 'hold' ? 0.05 : 0.05, Math.min(4, Math.max(1, (s.phase?.sec || 3) * 0.8))); }
  } catch {}
}
