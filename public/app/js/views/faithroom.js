// Faith room upgrade (15 Nov 2026): read aloud (device speech), "Be still" silent prayer timer, prayer list with answered dates,
// and a verse card maker. Psalm 46:10 and the Psalm pairings are drafts for Sefiel's check.
// Stillness here is resting in God, never emptying the mind. No streaks, no points: faith is not scored.
import { state, save, todayKey, uid } from '../store.js';
import { esc, refLink, fmtDate, toast, sheet, download } from '../ui.js';
import { parseRef, refLabel } from '../data/refs.js';
import { getBible, passageText } from '../bible.js';
import { planToday, setPractice } from '../progress.js';
import * as timer from '../timer.js';
import { designerHTML, mountDesigner } from '../library.js';
import { wallReady, shareRequest } from '../wall.js';
import { ringTimer, mountRingTimer } from '../ringtimer.js';
import { rerender } from '../app.js';

// ---------- Read aloud ----------
// 16 Nov 2026 (Aziel): the Read aloud button is removed from Faith. The helpers below stay so any old call is a no-op.
export const speakBtn = () => '';
function textOf(sel) {
  const box = document.querySelector(sel); if (!box) return '';
  return [...box.querySelectorAll('p')].map(p => { const c = p.cloneNode(true); c.querySelectorAll('sup, a, .muted').forEach(x => x.remove()); return c.textContent.trim(); }).filter(Boolean).join(' ');
}
function toggleSpeak(btn) {
  const ss = window.speechSynthesis; if (!ss) return;
  const was = btn.getAttribute('aria-pressed') === 'true';
  ss.cancel(); document.querySelectorAll('[data-speak]').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.textContent = '🔊 Read aloud'; });
  if (was) return;
  const text = textOf(btn.dataset.speak); if (!text) return toast('Nothing to read yet');
  const u = new SpeechSynthesisUtterance(text.replace(/YHWH/g, 'Yahweh')), vs = ss.getVoices();
  u.voice = vs.find(v => /en-AU/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; u.rate = .9; u.lang = u.voice?.lang || 'en-AU';
  const off = () => { btn.setAttribute('aria-pressed', 'false'); btn.textContent = '🔊 Read aloud'; };
  u.onend = off; u.onerror = off;
  btn.setAttribute('aria-pressed', 'true'); btn.textContent = '⏹ Stop reading';
  ss.speak(u);
}

// ---------- Be still ----------
// 17 Nov 2026: the Be still timer lives in the card as a breathing circle (not the top pill).
// 20 Nov 2026: also the Presence practice on Faith Today (numbered eyebrow, a tick, done state). Finishing the timer ticks Presence.
export function stillCard(o = {}) {
  return `<section class="card still-card rt-card ${o.id ? 'practice' : ''} ${o.done ? 'is-done' : ''}" ${o.id ? `id="${o.id}"` : ''} data-still-card><div class="row between center"><p class="eyebrow">${o.eyebrow || 'Be still'}</p>${o.right || ''}</div><p class="h3">“Be still, and know that I am God.”</p>
    <p class="muted small">${refLink('Psalm 46:10')}. Silence with Him: no words needed, and no need to empty your mind. Rest in who He is.</p>
    ${ringTimer({ id: 'still', mins: [1, 3, 5, 10], words: ['Be still', 'and know', 'that I am God'] })}</section>`;
}

// ---------- Prayer list ----------
export const prayers = () => (state.faith.prayers ||= []);
export function prayerList() {
  const open = prayers().filter(p => !p.answered), done = prayers().filter(p => p.answered);
  const people = (state.family?.people || []).filter(p => p.pray);
  const t = todayKey(), prayedToday = id => (state.family?.log || []).some(l => l.personId === id && l.date === t && l.how === 'prayed');
  const lib = (state.frame?.prayersLib || []).slice(-3).reverse();
  return `<section class="card pr-hero"><p class="eyebrow">Prayer 🙏 · talking with God</p><p class="h3">What are you bringing to Him?</p>
      <p class="muted small">Ask, and watch Him answer. Requests stay here until you tick them answered, and the date is kept. (Reflections live in the Journal.)</p>
      <form class="pr-add" data-pray-form><label class="sr" for="pr-in">A prayer request</label><input id="pr-in" class="grow" maxlength="160" placeholder="Someone or something to pray for">
        <div class="pr-for" role="radiogroup" aria-label="Who it is for"><label><input type="radio" name="pr-for" value="me" checked><span>🙋 For me</span></label><label><input type="radio" name="pr-for" value="others"><span>🤝 For others</span></label></div>
        <label class="wall-anon"><input type="checkbox" name="pr-wall"> Also share on the community prayer wall (Family)</label>
        <button class="btn primary wide">Add request</button></form></section>
    ${people.length ? `<section class="card"><p class="eyebrow">Your people · tap when you've prayed</p><div class="pr-people">${people.map(p => `<button type="button" class="pr-person ${prayedToday(p.id) ? 'on' : ''}" data-pray-person="${p.id}"><b>${esc(p.name)}</b><span>${esc(p.pray)}</span><i>${prayedToday(p.id) ? '✓ Prayed today' : '🙏 Pray'}</i></button>`).join('')}</div>
      <p class="muted small">From Family › Your people. Praying for someone counts as loving them on purpose.</p></section>` : ''}
    <section class="card"><p class="eyebrow">Open requests · ${open.length}</p>
      ${open.length ? ['me', 'others'].map(w => { const l = open.filter(p => (p.for || 'me') === w); return l.length ? `<p class="pr-h">${w === 'me' ? '🙋 For me' : '🤝 For others'}</p><ul class="prayers">${l.map(p => prayerRow(p)).join('')}</ul>` : ''; }).join('') : '<p class="muted small">Nothing here yet. “Do not be anxious about anything, but in everything by prayer… let your requests be made known to God” (' + refLink('Philippians 4:6-7') + ').</p>'}</section>
    ${done.length ? `<section class="card pr-answered"><p class="eyebrow">✨ Answered · ${done.length}</p><ul class="prayers">${done.slice().reverse().map(p => prayerRow(p)).join('')}</ul>
      <p class="muted small">Remember what He has done: “Bless the LORD, O my soul, and forget not all His benefits” (${refLink('Psalm 103:2')}). Sometimes His answer is “wait” or “no”; you can note that too.</p></section>` : ''}
    <section class="card"><p class="eyebrow">Prayers to pray</p>${lib.length ? lib.map(x => `<blockquote class="t-decl">${esc(x.text)}${x.ref ? `<cite>${refLink(x.ref)}</cite>` : ''}</blockquote>`).join('') : '<p class="muted small">Turn any verse into a prayer: tap a verse in the Bible and choose “Make a prayer”.</p>'}
      <a class="small" href="#/frame/declare">All my prayers in the Library →</a></section>`;
}
const prayerRow = p => `<li class="prayer ${p.answered ? 'is-answered' : ''}"><button class="cb" data-pray-ans="${p.id}" aria-pressed="${!!p.answered}" aria-label="${p.answered ? 'Mark not yet answered' : 'Mark answered'}">${p.answered ? '✓' : ''}</button>
  <span class="grow"><span>${esc(p.text)}</span><span class="muted small">${p.answered ? `Asked ${fmtDate(p.date)} · answered ${fmtDate(p.answered)}` : `Since ${fmtDate(p.date)}`}</span></span>
  <button class="link small" data-pray-del="${p.id}" aria-label="Remove">×</button></li>`;

// ---------- Verse card maker ----------
const BG = [
  ['Night', '#0E1020', '#0E1020', '#F4EFE3', '#FFFFFF'],
  ['Cream', '#F5EFE0', '#F5EFE0', '#1B1D33', '#9A7A22'],
  ['Dusk', '#2B2358', '#0E1020', '#F4EFE3', '#FFFFFF'],
];
// 17 Nov 2026: the Cards tab uses the shared premium designer (library.js): four designs, three sizes, share or save.
export function cardMaker() {
  const p = planToday(), ref = (p.reading?.[0] || 'John 3:16').split(',')[0];
  return `<section class="card vc-card"><p class="eyebrow">Verse cards 🖼️</p><p class="h3">Make a card or wallpaper to keep or share</p>
    <form class="row gap" data-vc-form><label class="sr" for="vc-ref">Reference</label><input id="vc-ref" class="grow" value="${esc(ref)}" placeholder="e.g. Psalm 23:1"><button class="btn small">Load</button></form>
    <p class="muted small" data-vc-note></p>
    <div data-vc-designer></div>
    <p class="muted small">KJV (public domain). Tip: tap any verse anywhere in the app to make a card from it.</p></section>`;
}
let VC = { bg: 0, text: '', label: '' };
function wrap(ctx, text, max) { const out = []; let line = ''; for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
let markImg = null;
function drawCard(cv) {
  const ctx = cv.getContext('2d'), [, c1, c2, ink, gold] = BG[VC.bg], W = 1080, H = 1350, PAD = 110;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = gold; ctx.globalAlpha = .5; ctx.lineWidth = 2; ctx.strokeRect(50, 50, W - 100, H - 100); ctx.globalAlpha = 1;
  const text = VC.text || '…';
  let size = 68, lines;
  for (; size >= 38; size -= 4) { ctx.font = `italic ${size}px "Instrument Serif", Georgia, serif`; lines = wrap(ctx, '“' + text + '”', W - PAD * 2); if (lines.length * size * 1.3 <= 800) break; }
  const lh = size * 1.3, h = lines.length * lh, y0 = (H - h) / 2 - 20;
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * lh));
  ctx.fillStyle = gold; ctx.font = '500 34px "JetBrains Mono", ui-monospace, monospace'; ctx.fillText((VC.label || '').toUpperCase() + ' · KJV', W / 2, y0 + h + 50);
  ctx.fillStyle = ink; ctx.globalAlpha = .7; ctx.font = '600 28px "Inter Tight", Inter, sans-serif'; ctx.fillText('A Z A R I T E S', W / 2, H - 150); ctx.globalAlpha = 1;
  if (markImg?.complete && markImg.naturalWidth) ctx.drawImage(markImg, W / 2 - 28, H - 120, 56, 56 * markImg.naturalHeight / markImg.naturalWidth);
}
async function loadVerse(root, q) {
  const cv = root.querySelector('[data-vc]'), note = root.querySelector('[data-vc-note]');
  const r = parseRef(q); if (!r) { note.textContent = 'Try a reference like "John 3:16" or "Psalm 23:1-3".'; return; }
  note.textContent = 'Loading…';
  try {
    const bb = await getBible(), vs = passageText(bb, r).slice(0, 8);
    VC.text = vs.map(v => v.t).join(' ').replace(/\s+/g, ' '); VC.label = refLabel(r);
    if (VC.text.length > 420) { VC.text = vs.slice(0, Math.max(1, vs.length >> 1)).map(v => v.t).join(' '); note.textContent = 'Long passage: trimmed to fit. Try fewer verses for the full words.'; }
    else note.textContent = VC.label;
    try { await document.fonts.load('italic 60px "Instrument Serif"'); } catch {}
    drawCard(cv);
  } catch { note.textContent = 'Couldn\'t load that passage. Check your connection.'; }
}

// ---------- mount ----------
export function mountRoom(root) {
  root.querySelectorAll('[data-speak]').forEach(b => b.addEventListener('click', () => toggleSpeak(b)));
  window.speechSynthesis?.cancel();
  mountRingTimer(root.querySelector('[data-still-card] [data-rt]'), { title: 'Be still', label: 'Be still', onDone: () => { setPractice('presence', true); save(); toast('Amen. Presence is done for today.'); navigator.vibrate?.(200); if (location.hash.startsWith('#/faith')) rerender(); } });
  root.querySelector('[data-pray-form]')?.addEventListener('submit', e => { e.preventDefault(); const t = root.querySelector('#pr-in').value.trim(); if (!t) return; prayers().push({ id: uid(), text: t, date: todayKey(), answered: null, for: root.querySelector('input[name="pr-for"]:checked')?.value || 'me' }); save();
    if (root.querySelector('input[name="pr-wall"]')?.checked) { if (wallReady()) shareRequest(t, false).then(() => toast('Added, and shared on the prayer wall'), () => toast('Saved here; the wall could not be reached')); else toast('Saved here. The wall needs the claude.ai link while signed in.'); }
    rerender(); });
  root.querySelectorAll('[data-pray-person]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.prayPerson, t = todayKey(), log = (state.family.log ||= []); const i = log.findIndex(l => l.personId === id && l.date === t && l.how === 'prayed'); if (i >= 0) log.splice(i, 1); else { log.push({ id: uid(), date: t, personId: id, how: 'prayed' }); toast('Amen. Love is never wasted.'); } save(); rerender(); }));
  root.querySelectorAll('[data-pray-ans]').forEach(b => b.addEventListener('click', () => { const p = prayers().find(x => x.id === b.dataset.prayAns); p.answered = p.answered ? null : todayKey(); save(); if (p.answered) toast('Thank You, Lord.'); rerender(); }));
  root.querySelectorAll('[data-pray-del]').forEach(b => b.addEventListener('click', () => { state.faith.prayers = prayers().filter(x => x.id !== b.dataset.prayDel); save(); rerender(); }));
  const vcf = root.querySelector('[data-vc-form]');
  if (vcf) {
    const load = async q => {
      const r = parseRef(q), note = root.querySelector('[data-vc-note]'), box = root.querySelector('[data-vc-designer]');
      if (!r) { note.textContent = 'Try a reference like "John 3:16" or "Psalm 23:1-3".'; return; }
      note.textContent = 'Loading…';
      try { const bb = await getBible(), vs = passageText(bb, r).slice(0, 8), label = refLabel(r); note.textContent = '';
        box.innerHTML = designerHTML(label); mountDesigner(box.querySelector('[data-dz]'), label, vs.map(v => v.t).join(' ').replace(/\s+/g, ' '));
      } catch { note.textContent = 'Couldn\'t load that passage. Check your connection.'; }
    };
    vcf.addEventListener('submit', e => { e.preventDefault(); load(root.querySelector('#vc-ref').value); });
    load(root.querySelector('#vc-ref').value);
  }
}
