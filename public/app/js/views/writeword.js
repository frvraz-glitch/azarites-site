// Write the Word (30 Nov 2026, Aziel: writing out the Gospel of John in NKJV and TPT by New Year's Eve).
// A module, off for clients until switched on: hand-copy a book of the Bible chapter by chapter, in one or two
// translations, and tick each chapter when it is written. A record of time spent in the Word, never a score:
// no streaks, and the pace line is information only.
import { state, save, todayKey } from '../store.js';
import { esc, sheet, closeSheet, daysBetween, fmtDate, toast } from '../ui.js';
import { BOOKS } from '../data/refs.js';
import { rerender } from '../app.js';

const blank = () => ({ book: 'John', chapters: 21, versions: ['NKJV', 'TPT'], due: `${todayKey().slice(0, 4)}-12-31`, done: {} });
export const ww = () => { const f = state.faith; f.write ||= blank(); f.write.done ||= {}; f.write.versions = (f.write.versions || []).filter(Boolean).slice(0, 2); if (!f.write.versions.length) f.write.versions = ['NKJV']; return f.write; };
const key = (v, c) => `${v}:${c}`;

export function writeCard() {
  const w = ww(), t = todayKey(), total = w.chapters * w.versions.length;
  const n = w.versions.reduce((s, v) => s + Array.from({ length: w.chapters }, (_, i) => i + 1).filter(c => w.done[key(v, c)]).length, 0);
  const left = total - n, days = Math.max(0, daysBetween(t, w.due)), bi = BOOKS.indexOf(w.book);
  const next = Array.from({ length: w.chapters }, (_, i) => i + 1).find(c => w.versions.some(v => !w.done[key(v, c)]));
  const pace = left === 0 ? 'Every chapter written. Thanks be to God.' : days > 0 ? `${left} to write · ${days} day${days === 1 ? '' : 's'} to ${fmtDate(w.due, { day: 'numeric', month: 'short' })} · about ${(left / days).toFixed(1)} a day` : `${left} to write · the date you set has passed; keep going at your own pace`;
  // 30 Nov 2026 (Aziel): "a lot smaller and more compact". One line per translation: a strip of chapters (tap one to
  // tick it) and a button that ticks the next chapter. Everything else folds under "More".
  const nextOf = v => Array.from({ length: w.chapters }, (_, i) => i + 1).find(c => !w.done[key(v, c)]);
  const row = v => { const d = Array.from({ length: w.chapters }, (_, i) => i + 1), c = d.filter(x => w.done[key(v, x)]).length, nx = nextOf(v);
    return `<div class="ww-row"><b class="ww-v">${esc(v)}</b>
      <div class="ww-strip" style="--n:${w.chapters}">${d.map(x => `<button type="button" class="ww-seg ${w.done[key(v, x)] ? 'on' : ''}" data-ww="${esc(key(v, x))}" aria-pressed="${!!w.done[key(v, x)]}" aria-label="${esc(w.book)} ${x}, ${esc(v)}${w.done[key(v, x)] ? ' (written)' : ''}" title="${esc(w.book)} ${x}"></button>`).join('')}</div>
      ${nx ? `<button type="button" class="ww-next" data-ww="${esc(key(v, nx))}" aria-label="Tick ${esc(w.book)} ${nx}, ${esc(v)}">✓ ${nx}</button>` : '<span class="ww-next done">✓</span>'}
      <span class="ww-c">${c}/${w.chapters}</span></div>`; };
  return `<section class="card ww-card ww-compact ${left === 0 ? 'kept' : ''}"><p class="eyebrow">Write the Word · ${esc(w.book)} · ${n}/${total}</p>
    ${w.versions.map(row).join('')}
    <details class="ww-more"><summary>${pace}</summary>
      <div class="row gap wrap">${next && bi >= 0 ? `<a class="btn ghost small" href="#/faith/read/${bi}/${next}">Open ${esc(w.book)} ${next}</a>` : ''}<button type="button" class="link small" data-ww-set>Change book, translations or date</button></div>
      <p class="muted small">Tap ✓ to tick the next chapter, or tap a square to tick or untick that one. Israel's king was told to write out his own copy of the law and read it all his life (<a class="ref" href="#/faith/read/4/17/18/19">Deuteronomy 17:18–19</a>). A slow way to stay in the Word, never a score.</p></details></section>`;
}

export function mountWrite(root) {
  root.querySelectorAll('[data-ww]').forEach(b => b.addEventListener('click', () => { const w = ww(), k = b.dataset.ww; if (w.done[k]) delete w.done[k]; else { w.done[k] = todayKey(); navigator.vibrate?.(10); } save(); rerender(); }));
  root.querySelector('[data-ww-set]')?.addEventListener('click', () => { const w = ww();
    const s = sheet(`<p class="eyebrow">Write the Word</p><p class="h3">What are you writing out?</p>
      <form class="stack" data-ww-form>
        <label class="field"><span>Book</span><select id="ww-book">${BOOKS.map(b => `<option ${b === w.book ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
        <label class="field"><span>Chapters in it</span><input id="ww-n" type="number" min="1" max="150" value="${w.chapters}"></label>
        <label class="field"><span>Translation</span><input id="ww-v1" maxlength="12" value="${esc(w.versions[0] || '')}"></label>
        <label class="field"><span>Second translation <em class="muted">(optional)</em></span><input id="ww-v2" maxlength="12" value="${esc(w.versions[1] || '')}"></label>
        <label class="field"><span>Finish by</span><input id="ww-due" type="date" value="${esc(w.due)}"></label>
        <p class="muted small">Chapters you have ticked stay ticked.</p>
        <button class="btn primary">Save</button></form>`);
    s.querySelector('[data-ww-form]').addEventListener('submit', e => { e.preventDefault();
      w.book = s.querySelector('#ww-book').value; w.chapters = Math.min(150, Math.max(1, +s.querySelector('#ww-n').value || 1));
      const v = [s.querySelector('#ww-v1').value.trim(), s.querySelector('#ww-v2').value.trim()].filter(Boolean); w.versions = v.length ? [...new Set(v)] : ['NKJV'];
      w.due = s.querySelector('#ww-due').value || w.due; save(); closeSheet(); toast('Saved'); rerender(); });
  });
}
