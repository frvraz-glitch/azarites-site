// A timer drawn as a breathing circle inside its own card (17 Nov 2026). Used by Be still (Faith) and
// Phone down (Sabbath). While one of these cards is on screen, the small timer pill at the top steps aside.
import * as timer from './timer.js';
import { esc } from './ui.js';

const R = 108, C = 2 * Math.PI * R;
let gid = 0;
// opts: { id, mins: [..], words: [..], idle: 'Choose a time', hue: 'gold' | 'ice' }
export function ringTimer({ id, mins, words, idle = 'Choose a time', hue = 'gold' }) {
  const g = 'rt-g' + (++gid);
  const stops = hue === 'ice' ? ['#CFE8F7', '#6FA7D6'] : ['#F4DC92', '#C9952E'];
  return `<div class="rt rt-${hue}" data-rt="${esc(id)}" data-rt-words="${esc(JSON.stringify(words))}">
    <div class="rt-stage">
      <div class="rt-orb" aria-hidden="true"><i></i><i></i></div>
      <svg class="rt-ring" viewBox="0 0 240 240" aria-hidden="true">
        <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${stops[0]}"/><stop offset="1" stop-color="${stops[1]}"/></linearGradient></defs>
        <circle cx="120" cy="120" r="${R}" class="rt-track"/>
        ${Array.from({ length: 60 }, (_, k) => { const a = k / 60 * 2 * Math.PI, r1 = k % 5 ? 99 : 96; return `<line class="rt-tick" x1="${120 + r1 * Math.sin(a)}" y1="${120 - r1 * Math.cos(a)}" x2="${120 + 101 * Math.sin(a)}" y2="${120 - 101 * Math.cos(a)}"/>`; }).join('')}
        <circle cx="120" cy="120" r="${R}" class="rt-prog" data-rt-prog stroke="url(#${g})" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 120 120)"/>
        <circle r="6" class="rt-head" data-rt-head cx="120" cy="${120 - R}"/>
      </svg>
      <div class="rt-center" role="timer" aria-live="off">
        <span class="rt-word" data-rt-word>${esc(words[0])}</span>
        <span class="rt-time" data-rt-time>${esc(idle)}</span>
        <span class="rt-end" data-rt-endat></span>
      </div>
    </div>
    <div class="row gap wrap rt-pick" data-rt-pick>${mins.map(m => `<button type="button" class="btn small" data-rt-min="${m}">${m} min</button>`).join('')}</div>
    <div class="row gap rt-ctl" data-rt-ctl hidden><button type="button" class="btn small ghost" data-rt-pause>Pause</button><button type="button" class="btn small ghost" data-rt-plus>+1 min</button><button type="button" class="btn small ghost" data-rt-stop>End</button></div>
  </div>`;
}

const unsubs = new Map();
// opts: { title, label, kind, onDone(mins) }
export function mountRingTimer(box, { title, label, onDone }) {
  if (!box) return;
  const id = box.dataset.rt; let words = JSON.parse(box.dataset.rtWords || '[]');
  const card = box.closest('.card') || box;
  const idle = box.querySelector('[data-rt-time]').textContent;
  let wi = 0, wAt = 0, mins = 0;
  const paint = s => {
    if (!box.isConnected) { unsubs.get(id)?.(); unsubs.delete(id); return; }
    const on = s && String(s.id) === id;
    if (!on) words = JSON.parse(box.dataset.rtWords || '[]');
    card.classList.toggle('rt-running', !!on); card.classList.toggle('rt-paused', !!(on && s.paused));
    box.querySelector('[data-rt-pick]').hidden = !!on; box.querySelector('[data-rt-ctl]').hidden = !on;
    const prog = box.querySelector('[data-rt-prog]'), head = box.querySelector('[data-rt-head]'), time = box.querySelector('[data-rt-time]'), word = box.querySelector('[data-rt-word]'), endAt = box.querySelector('[data-rt-endat]');
    if (!on) { prog.style.strokeDashoffset = C; head.setAttribute('cx', 120); head.setAttribute('cy', 120 - R); time.textContent = idle; word.textContent = words[0]; endAt.textContent = ''; return; }
    const pct = Math.max(0, Math.min(1, s.pct)), a = pct * 2 * Math.PI;
    prog.style.strokeDashoffset = C * (1 - pct);
    head.setAttribute('cx', (120 + R * Math.sin(a)).toFixed(2)); head.setAttribute('cy', (120 - R * Math.cos(a)).toFixed(2));
    time.textContent = timer.fmt(s.leftMs / 1000);
    endAt.textContent = s.paused ? 'Paused' : 'until ' + new Date(Date.now() + s.leftMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    box.querySelector('[data-rt-pause]').textContent = s.paused ? 'Resume' : 'Pause';
    if (words.length > 1 && !s.paused && Date.now() - wAt > 6000) {
      wAt = Date.now(); word.classList.add('fade');
      setTimeout(() => { wi = (wi + 1) % words.length; word.textContent = words[wi]; word.classList.remove('fade'); }, 700);
    }
  };
  box.querySelectorAll('[data-rt-min]').forEach(b => b.addEventListener('click', () => {
    mins = +b.dataset.rtMin; wi = 0; wAt = Date.now(); words = JSON.parse(box.dataset.rtWords || '[]');
    const lb = typeof label === 'function' ? label() : label;
    timer.start(id, title, [{ label: lb, sec: mins * 60, kind: 'work' }], { onDone: () => onDone?.(mins) });
  }));
  box.querySelector('[data-rt-pause]').addEventListener('click', () => { const s = timer.snapshot(); s?.paused ? timer.resume() : timer.pause(); });
  box.querySelector('[data-rt-stop]').addEventListener('click', () => timer.stop());
  box.querySelector('[data-rt-plus]').addEventListener('click', () => { timer.extend(60); mins += 1; });
  unsubs.get(id)?.(); unsubs.set(id, timer.subscribe(paint));
  paint(timer.snapshot());
}
