// Daily check-in (moved from Home to Frame, 16 Nov 2026): how are you, really, across spirit, mind, heart, body and people.
import { state, save, day, todayKey } from '../store.js';
import { esc, refLink, sheet, closeSheet, toast } from '../ui.js';
import { AREAS, SCALE, lifeCheckHTML, readLifeCheck, lowest } from '../data/life.js';
import { rerender } from '../app.js';

const CARE = {
  spirit: ['Spend a few quiet minutes with God today. Start small.', 'James 4:8', '#/faith'],
  mind: ['Bring your thoughts to God one by one. Try a thought swap in Frame.', 'Philippians 4:6-7', '#/frame/thoughts'],
  heart: ['Be honest with God about how you feel. He is near.', 'Psalm 34:18', '#/frame'],
  body: ['Go gently: a short walk, water, and an early night.', 'Matthew 11:28', '#/fitness/rest'],
  people: ['Reach out to one person today, even with a short message.', 'Hebrews 10:24-25', '#/family'],
};

export function checkCard() {
  const c = day().check;
  if (!c) return `<section class="card"><p class="eyebrow">Check-in</p><p class="h3">How are you, really?</p>
    <p class="muted small">Thirty seconds across spirit, mind, heart, body and people.</p><button class="btn" data-check>Check in</button></section>`;
  const low = lowest(c), care = low && c[low.id] <= 3 ? CARE[low.id] : null;
  return `<section class="card"><div class="row between"><p class="eyebrow">Today's check-in</p><button class="link small" data-check>Edit</button></div>
    <div class="bars">${AREAS.map(a => `<div class="bar-row"><span>${a.name}</span><div class="bar"><i style="width:${(c[a.id] || 0) * 20}%"></i></div><span class="muted small">${c[a.id] ? SCALE[c[a.id] - 1] : '–'}</span></div>`).join('')}</div>
    ${care ? `<div class="care"><p><b>Care for your ${low.name.toLowerCase()} today.</b> ${esc(care[0])}</p><p class="small">${refLink(care[1])} · <a href="${care[2]}">Go there</a></p></div>` : '<p class="muted small">Thank God for what\'s good today.</p>'}</section>`;
}

function openCheck() {
  const s = sheet(`<p class="eyebrow">Check-in</p><p class="h3">How are you, really?</p>${lifeCheckHTML(day().check || {}, 'hc')}<button class="btn primary wide" data-save>Save</button>`);
  s.querySelector('[data-save]').onclick = () => {
    const vals = readLifeCheck(s, 'hc');
    if (!Object.keys(vals).length) { toast('Slide at least one row first'); return; }
    day().check = vals;
    const k = todayKey(), last = state.checks[state.checks.length - 1];
    if (last?.date === k) Object.assign(last, vals); else state.checks.push({ date: k, ...vals });
    save(); closeSheet(); rerender();
  };
}

export function mountCheck(root) { root.querySelectorAll('[data-check]').forEach(b => b.addEventListener('click', openCheck)); }
