// Small shared helpers: escaping, dates, icons, pillars, cards, sheets and toasts.
import { parseRef, refLabel } from './data/refs.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const fromKey = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDate = (key, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => fromKey(key).toLocaleDateString(undefined, opts);
export const addDays = (key, n) => { const d = fromKey(key); d.setDate(d.getDate() + n); const z = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
export const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);
// Monday-start week key.
export const weekStart = key => { const d = fromKey(key); const dow = (d.getDay() + 6) % 7; return addDays(key, -dow); };

export const PILLARS = {
  faith: { name: 'Faith', color: '#b3a4f0', short: 'Walk with God', area: 'Spiritual' },
  fitness: { name: 'Fitness', color: '#e39a6a', short: 'Care for your body', area: 'Physical' },
  family: { name: 'Family', color: '#e08a9c', short: 'Love your people', area: 'Social' },
  field: { name: 'Field', color: '#7db4e0', short: 'Live your calling', area: 'Purpose' },
  frame: { name: 'Frame', color: '#7fd1b9', short: 'Guard your mind and heart', area: 'Mental and emotional' },
};
export const PILLAR_IDS = ['faith', 'fitness', 'frame', 'field', 'family']; // 17 Nov 2026: one order across the app
export const ptag = p => `<span class="ptag" style="--pc:${PILLARS[p].color}">${PILLARS[p].name}</span>`;

// 22 Nov 2026: cosmic 3D glyphs in the AZR mark's language: liquid chrome with a single gold star.
// The gradients live once in the page (ensureGlyphDefs) and every glyph points at them.
const GLYPH_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><linearGradient id="cg-chrome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d5d8de"/><stop offset=".55" stop-color="#5a5f6b"/><stop offset=".8" stop-color="#eef1f5"/><stop offset="1" stop-color="#8a92a3"/></linearGradient></defs></svg>';
export function ensureGlyphDefs() { if (typeof document === 'undefined' || document.getElementById('cg-chrome')) return; const d = document.createElement('div'); d.innerHTML = GLYPH_DEFS; document.body.appendChild(d.firstChild); }
if (typeof document !== 'undefined') { if (document.body) ensureGlyphDefs(); else addEventListener('DOMContentLoaded', ensureGlyphDefs); }
const STAR = '<path d="M19.2 1.6 L19.9 3.9 L22.2 4.6 L19.9 5.3 L19.2 7.6 L18.5 5.3 L16.2 4.6 L18.5 3.9Z" fill="#FFFFFF"/>';
export const icons = {
  home: '<svg viewBox="0 0 24 24" class="glyph"><path d="M12 2.6 L21.5 8.6 H2.5 Z" fill="url(#cg-chrome)"/><rect x="3.5" y="9.6" width="17" height="1.6" rx=".4" fill="url(#cg-chrome)"/><rect x="5" y="12" width="2.2" height="6.4" rx=".6" fill="url(#cg-chrome)"/><rect x="9.2" y="12" width="2.2" height="6.4" rx=".6" fill="url(#cg-chrome)"/><rect x="12.6" y="12" width="2.2" height="6.4" rx=".6" fill="url(#cg-chrome)"/><rect x="16.8" y="12" width="2.2" height="6.4" rx=".6" fill="url(#cg-chrome)"/><rect x="2.5" y="19.2" width="19" height="2.2" rx=".5" fill="url(#cg-chrome)"/></svg>',
  faith: '<svg viewBox="0 0 24 24" class="glyph"><ellipse cx="12" cy="10" rx="8.6" ry="2.6" fill="none" stroke="url(#cg-chrome)" stroke-width="1.2" transform="rotate(-20 12 10)"/><path d="M11.1 2.6 L12.9 2 L12.9 18.6 L12 22.2 L11.1 18.6 Z" fill="url(#cg-chrome)"/><rect x="7.2" y="7.4" width="9.6" height="1.7" rx=".5" fill="url(#cg-chrome)"/>' + STAR + '</svg>',
  fitness: '<svg viewBox="0 0 24 24" class="glyph"><path d="M2 10h2V8h2v8H4v-2H2zm4-4h3v12H6zm9 0h3v12h-3zm3 2h2v2h2v4h-2v2h-2zM9 11h6v2H9z" fill="url(#cg-chrome)"/>' + STAR + '</svg>',
  family: '<svg viewBox="0 0 24 24" class="glyph"><path d="M8 11a3 3 0 110-6 3 3 0 010 6zm8 0a3 3 0 110-6 3 3 0 010 6zM2 19c0-3 3-5 6-5s6 2 6 5v1H2zm12.5-4.6C15 14.1 15.5 14 16 14c3 0 6 2 6 5v1h-6v-1c0-1.8-.6-3.3-1.5-4.6z" fill="url(#cg-chrome)"/>' + STAR + '</svg>',
  field: '<svg viewBox="0 0 24 24" class="glyph"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 3.6a5.4 5.4 0 110 10.8 5.4 5.4 0 010-10.8zm0 3.6a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6z" fill="url(#cg-chrome)"/><ellipse cx="12" cy="12" rx="11" ry="3" fill="none" stroke="url(#cg-chrome)" stroke-width="1" transform="rotate(-20 12 12)"/>' + STAR + '</svg>',
  frame: '<svg viewBox="0 0 24 24" class="glyph" style="fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M12 5.2C11 3.8 8.4 3.7 7.3 5.5 5.4 5.6 4.3 7.6 5 9.1c-1.4 1-1.3 3.4.2 4.3C5 15.4 6.8 17 8.6 16.6c.6 1.2 2 2 3.4 2s2.8-.8 3.4-2c1.8.4 3.6-1.2 3.4-3.2 1.5-.9 1.6-3.3.2-4.3.7-1.5-.4-3.5-2.3-3.6C15.6 3.7 13 3.8 12 5.2zM12 5.2v13.4" stroke="url(#cg-chrome)"/>' + STAR + '</svg>',
  me: '<svg viewBox="0 0 24 24" class="glyph"><path d="M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9zm0 2c-4.4 0-8 2.5-8 5.5V21h16v-1.5c0-3-3.6-5.5-8-5.5z" fill="url(#cg-chrome)"/></svg>',
  help: '<svg viewBox="0 0 24 24" class="glyph"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 16h-2v-2h2zm2.1-7.7l-.9.9c-.7.7-1.2 1.3-1.2 2.8h-2v-.5c0-1.1.5-2.1 1.2-2.8l1.2-1.3a2 2 0 10-3.4-1.4H8a4 4 0 118 0c0 .9-.4 1.6-.9 2.3z" fill="url(#cg-chrome)"/></svg>',
  chat: '<svg viewBox="0 0 24 24" class="glyph"><path d="M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H9l-5 4v-4a2 2 0 01-2-2V6a2 2 0 012-2zm3 6v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2z" fill="url(#cg-chrome)"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M9 16.2l-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7-1.4-1.4 5.6-5.6-5.6-5.6z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7 1.4-1.4L10.8 12l5.6-5.6z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4zm16 0h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
};

export const LOGO = '<img src="img/azarites-mark.png" class="az-mark" alt="" draggable="false">';

// A Scripture reference that opens the in-app Bible at that passage.
export function refLink(ref) {
  const r = parseRef(ref);
  if (!r) return `<span class="ref">${esc(ref)}</span>`;
  return `<a class="ref" href="#/faith/read/${r.b}/${r.c}/${r.v1 || ''}/${r.v2 || ''}">${esc(refLabel(r))}</a>`;
}
export const refs = list => list.map(refLink).join(' · ');

export const head = (title, sub = '', eyebrow = '') =>
  `<header class="page-head">${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h1>${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ''}</header>`;

export const tabs = (items, active) =>
  `<nav class="subtabs" aria-label="Sections">${items.map(([href, label, id]) => `<a href="${href}" class="${id === active ? 'on' : ''}" ${id === active ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;

// "How this works" fold: plain words for someone brand new.
export const howTo = (title, lines) =>
  `<details class="howto"><summary>${icons.help}<span>${esc(title)}</span></summary><ol>${lines.map(l => `<li>${l}</li>`).join('')}</ol></details>`;

export const ring = (pct, { size = 56, stroke = 6, color = 'var(--amber)', label = '' } = {}) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    ${label ? `<text x="50%" y="50%" dy=".35em" text-anchor="middle" class="ring-label">${esc(label)}</text>` : ''}</svg>`;
};

export function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2400);
}

// A bottom sheet with arbitrary HTML. Returns the sheet element.
export function sheet(html, { onMount } = {}) {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><button class="sheet-x" type="button" aria-label="Close">×</button>${html}</div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('.sheet-x') || e.target.closest('[data-close-sheet]')) closeSheet(); });
  onMount?.(wrap.querySelector('.sheet'));
  return wrap.querySelector('.sheet');
}
export function closeSheet() { document.querySelectorAll('.sheet-wrap').forEach(w => w.remove()); }

export const confirmBox = (msg, ok = 'Yes') => new Promise(res => {
  const s = sheet(`<p class="h3">${esc(msg)}</p><div class="row gap end"><button class="btn ghost" data-no>Cancel</button><button class="btn danger" data-yes>${esc(ok)}</button></div>`);
  s.querySelector('[data-yes]').onclick = () => { closeSheet(); res(true); };
  s.querySelector('[data-no]').onclick = () => { closeSheet(); res(false); };
});

// Inside claude.ai the page asks the viewer to save (downloads capability); elsewhere it's an ordinary download.
export async function download(name, text, type = 'text/plain') {
  try {
    const dl = await window.claude?.use?.('downloads');
    if (dl) { await dl.save({ filename: name, data: text }); return; }
  } catch (e) { if (e?.code && e.code !== 'unavailable') { toast(e.code === 'declined' ? 'Not saved' : 'Couldn\'t save the file'); return; } }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

// Light markdown for AI answers (17 Nov 2026): paragraphs with room between them, bullet lists, **bold**, *italic*, ### headings.
export function md(text) {
  const inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>');
  return String(text || '').trim().split(/\n{2,}/).map(block => {
    const ls = block.split('\n');
    if (ls.every(l => /^\s*(?:[-*•]|\d+[.)])\s+/.test(l))) return `<ul>${ls.map(l => `<li>${inl(l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))}</li>`).join('')}</ul>`;
    const h = block.match(/^#{1,4}\s+(.+)$/); if (h && ls.length === 1) return `<p class="md-h">${inl(h[1])}</p>`;
    return `<p>${ls.map(inl).join('<br>')}</p>`;
  }).join('');
}
