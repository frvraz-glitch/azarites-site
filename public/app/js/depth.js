// Depth layer (17 Nov 2026): a quiet 3D feel across every page.
// - a slow firmament behind everything (stars and soft light)
// - cards that tilt gently toward your finger or cursor, with a light sheen
// - cards that rise into place as you scroll
// - a floating glass emblem on each pillar page
// - Scripture lines that arrive word by word
// All of it switches off with "Reduce motion".
import { PILLARS, icons } from './ui.js';
import { BOOKS, parseRef } from './data/refs.js';

// 17 Nov 2026: every Bible reference written as plain text becomes a tappable link that opens the verse pop-up
// (read it, open the chapter, save, share). Links, buttons and form fields are left alone.
const BOOK_RE = BOOKS.map(b => b.replace(/ /g, '\\s')).concat(['Psalm', 'Song\\sof\\sSongs']).sort((a, b) => b.length - a.length).join('|');
const REF_RE = new RegExp(`\\b(?:${BOOK_RE})\\s\\d{1,3}(?::\\d{1,3}(?:\\s?[-–]\\s?\\d{1,3})?)?\\b`, 'g');
const SKIP = 'a, button, textarea, input, select, option, script, style, svg, canvas, .no-reflink, [contenteditable]';
function linkRefs(root) {
  if (!root || root.nodeType !== 1 && root.nodeType !== 3) return;
  const walk = document.createTreeWalker(root.nodeType === 3 ? root.parentNode : root, NodeFilter.SHOW_TEXT);
  const hits = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) { REF_RE.lastIndex = 0; if (REF_RE.test(n.nodeValue) && !n.parentElement?.closest(SKIP)) hits.push(n); }
  for (const n of hits) {
    const frag = document.createDocumentFragment(), t = n.nodeValue; let last = 0; REF_RE.lastIndex = 0;
    for (let m; (m = REF_RE.exec(t));) {
      const r = parseRef(m[0].replace(/[–]/g, '-')); if (!r) continue;
      frag.append(t.slice(last, m.index));
      const a = document.createElement('a'); a.className = 'ref'; a.href = `#/faith/read/${r.b}/${r.c}/${r.v1 || ''}/${r.v2 || ''}`; a.textContent = m[0];
      frag.append(a); last = m.index + m[0].length;
    }
    if (!last) continue;
    frag.append(t.slice(last)); n.replaceWith(frag);
  }
}

// 22 Nov 2026: every text box grows with what you write, so nothing is hidden inside a scroll.
const grow = ta => { if (!ta.isConnected || ta.closest('[hidden]')) return; ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 2, ta._minH || 0) + 'px'; };
function autoGrow(root) { root.querySelectorAll?.('textarea').forEach(ta => { if (!ta._grow) { ta._grow = true; ta._minH = ta.offsetHeight; } grow(ta); }); }
document.addEventListener('input', e => { if (e.target?.tagName === 'TEXTAREA') grow(e.target); });
// 22 Nov 2026: in step-by-step flows (guided prayer, Lectio, Set your mind), Enter goes to the next step;
// Shift+Enter still starts a new line.
const NEXT_SEL = '[data-pray-next], [data-wp-next], [data-lectio-next], [data-mf-next]';
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.target?.tagName !== 'TEXTAREA') return;
  const box = e.target.closest('section, .card, .sheet'); const btn = box?.querySelector(NEXT_SEL);
  if (!btn || btn.disabled || btn.hidden) return;
  e.preventDefault(); btn.click();
});

const still = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');

function firmament() {
  if (document.querySelector('.firmament')) return;
  const f = document.createElement('div');
  f.className = 'firmament'; f.setAttribute('aria-hidden', 'true');
  let stars = '';
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 100, y = Math.random() * 100, s = Math.random() < .12 ? 2.2 : Math.random() < .5 ? 1.4 : 1;
    stars += `<i style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;animation-delay:${(-Math.random() * 9).toFixed(1)}s;animation-duration:${(6 + Math.random() * 8).toFixed(1)}s"></i>`;
  }
  f.innerHTML = `<b class="fm-glow g1"></b><b class="fm-glow g2"></b><b class="fm-glow g3"></b><div class="fm-stars">${stars}</div>`;
  document.body.prepend(f);
  // Parallax: the sky moves a touch slower than the page.
  let raf = 0;
  addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; f.style.setProperty('--sy', (scrollY * -0.08).toFixed(1) + 'px'); }); }, { passive: true });
}

function tilt(card) {
  if (card._tilt) return; card._tilt = true;
  card.classList.add('d3');
  const set = (e) => {
    if (still.matches) return;
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    if (px < 0 || px > 1 || py < 0 || py > 1) return;
    const max = r.height > 420 ? 1.6 : 4;
    card.style.setProperty('--rx', ((.5 - py) * max).toFixed(2) + 'deg');
    card.style.setProperty('--ry', ((px - .5) * max).toFixed(2) + 'deg');
    card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    card.classList.add('lit');
  };
  const reset = () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); card.classList.remove('lit'); };
  if (fine.matches) { card.addEventListener('pointermove', set); card.addEventListener('pointerleave', reset); }
  else { card.addEventListener('pointerdown', set, { passive: true }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => card.addEventListener(t, reset)); }
}

let io = null;
function reveal(el, i) {
  if (still.matches || el._rev) return; el._rev = true;
  io ||= new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    e.target.querySelectorAll('[data-words]').forEach(w => w.classList.add('w-go'));
  }), { rootMargin: '0px 0px -6% 0px', threshold: .05 });
  el.classList.add('rise'); el.style.setProperty('--d', Math.min(i, 6) * 60 + 'ms');
  io.observe(el);
  setTimeout(() => { if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight) { el.classList.add('in'); el.querySelectorAll('[data-words]').forEach(w => w.classList.add('w-go')); } }, 1500);
}

// Plain-text Scripture lines fade in word by word.
function words(el) {
  if (still.matches || el.dataset.words != null || el.children.length || el.textContent.length > 260) return;
  const parts = el.textContent.split(/(\s+)/);
  let n = 0;
  el.innerHTML = parts.map(p => /^\s+$/.test(p) ? p : `<span style="--w:${n++ * 45}ms">${p.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>`).join('');
  el.dataset.words = '';
  if (!el.closest('.rise')) requestAnimationFrame(() => el.classList.add('w-go'));
}

// 17 Nov 2026: every main page gets its own floating glass orb (pillars use their colour and icon; other pages an emoji).
// Tap it and it spins once.
const EXTRA = {
  home: ['#FFFFFF', '✦'], evening: ['#8f7fe0', '🌙'], sabbath: ['#8cc4e8', '🕊️'], journey: ['#FFFFFF', '🧭'], audit: ['#7fd1b9', '⚖️'],
  connect: ['#7db4e0', '💬'], me: ['#b3a4f0', '👤'], coach: ['#FFFFFF', '🗂️'], feedback: ['#e39a6a', '✉️'],
};
function emblem(main) {
  const route = document.body.dataset.route, h = main.querySelector('.page-head') || main.querySelector('.hero');
  if (!h || h.querySelector('.emblem')) return;
  const pill = PILLARS[route], ex = EXTRA[route]; if (!pill && !ex) return;
  const e = document.createElement('div');
  e.className = 'emblem'; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--pc', pill ? pill.color : ex[0]);
  e.innerHTML = `<div class="em-halo"></div><div class="em-orbit"></div><div class="em-orb"><span class="em-ic ${pill ? '' : 'em-emoji'}">${pill ? icons[route] : ex[1]}</span><i class="em-sheen"></i></div><div class="em-ring"><i class="em-comet"></i></div><div class="em-shadow"></div>`;
  h.classList.add('has-emblem'); h.prepend(e);
  e.addEventListener('click', () => { e.classList.remove('spin'); void e.offsetWidth; e.classList.add('spin'); navigator.vibrate?.(8); });
  if (fine.matches && !still.matches) {
    h.addEventListener('pointermove', ev => { const r = e.getBoundingClientRect(); e.style.setProperty('--ex', ((ev.clientX - r.left - r.width / 2) / 14).toFixed(1) + 'deg'); e.style.setProperty('--ey', ((r.top + r.height / 2 - ev.clientY) / 14).toFixed(1) + 'deg'); });
  }
}

function enhance(main) {
  autoGrow(main);
  emblem(main);
  main.querySelectorAll('.card').forEach((c, i) => reveal(c, i)); // 24 Nov 2026: card tilt off for a calmer feel
  main.querySelectorAll('.tv-truth, .serif-quote, .still-card > .h3').forEach(words);
}

export function startDepth() {
  firmament();
  const main = document.getElementById('main'); if (!main) return;
  let q = 0;
  const added = new Set();
  new MutationObserver(recs => { recs.forEach(r => r.addedNodes.forEach(n => added.add(n))); if (q) return; q = requestAnimationFrame(() => { q = 0; const list = [...added]; added.clear(); list.forEach(n => n.isConnected && linkRefs(n)); enhance(main); }); }).observe(main, { childList: true, subtree: true });
  // Sheets (pop-ups) get the same treatment.
  new MutationObserver(recs => recs.forEach(r => r.addedNodes.forEach(n => n.nodeType === 1 && n.classList?.contains('sheet-wrap') && setTimeout(() => { linkRefs(n); autoGrow(n); }, 30)))).observe(document.body, { childList: true });
  linkRefs(main); enhance(main);
}
