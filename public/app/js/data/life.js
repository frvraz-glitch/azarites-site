// The five areas of wellbeing a client checks in on: spiritual, mental, emotional, physical and social.
export const AREAS = [
  { id: 'spirit', name: 'Spirit', area: 'Spiritual', q: 'How close do you feel to God?', pillar: 'faith' },
  { id: 'mind', name: 'Mind', area: 'Mental', q: 'How clear and peaceful are your thoughts?', pillar: 'faith' },
  { id: 'heart', name: 'Heart', area: 'Emotional', q: 'How are you feeling, deep down?', pillar: 'family' },
  { id: 'body', name: 'Body', area: 'Physical', q: 'How is your energy, sleep and health?', pillar: 'fitness' },
  { id: 'people', name: 'People', area: 'Social', q: 'How connected do you feel to others?', pillar: 'family' },
];
export const SCALE = ['Struggling', 'Low', 'Okay', 'Good', 'Thriving'];

// The Life Check form: one slider per area (17 Nov 2026, was five buttons per row). `vals` is {spirit: 1–5, …}.
// A slider counts only once it has been moved (or already had a value), so an untouched row is left blank.
const FACE = ['😞', '😕', '😐', '🙂', '😄'];
export function lifeCheckHTML(vals = {}, name = 'lc') {
  return `<div class="lifecheck">${AREAS.map(a => { const v = vals[a.id] || 0; return `
    <div class="lc-row lc-slide ${v ? 'is-set' : ''}" style="--v:${v ? (v - 1) / 4 : .5}">
      <label class="lc-head" for="${name}-${a.id}"><b>${a.name}</b><span class="lc-val" aria-hidden="true"><span class="lc-face">${v ? FACE[v - 1] : '·'}</span><span data-lc-word>${v ? SCALE[v - 1] : 'Slide to answer'}</span></span></label>
      <span class="muted small lc-q">${a.area} · ${a.q}</span>
      <input type="range" class="lc-range" id="${name}-${a.id}" name="${name}-${a.id}" min="1" max="5" step="1" value="${v || 3}" data-set="${v ? 1 : ''}" aria-valuetext="${v ? SCALE[v - 1] : 'Not answered'}">
      <div class="lc-ends muted small" aria-hidden="true"><span>${SCALE[0]}</span><span>${SCALE[4]}</span></div>
    </div>`; }).join('')}</div>`;
}
export function readLifeCheck(root, name = 'lc') {
  const out = {};
  for (const a of AREAS) { const el = root.querySelector(`input[name="${name}-${a.id}"]`); if (el && el.dataset.set) out[a.id] = +el.value; }
  return out;
}
if (typeof document !== 'undefined') {
  const paint = el => {
    const v = +el.value, row = el.closest('.lc-slide'); el.dataset.set = '1';
    row.classList.add('is-set'); row.style.setProperty('--v', (v - 1) / 4);
    row.querySelector('.lc-face').textContent = FACE[v - 1]; row.querySelector('[data-lc-word]').textContent = SCALE[v - 1];
    el.setAttribute('aria-valuetext', SCALE[v - 1]);
  };
  document.addEventListener('input', e => { if (e.target.matches?.('.lc-range')) paint(e.target); });
  // A tap on the thumb without dragging still counts as an answer.
  document.addEventListener('change', e => { if (e.target.matches?.('.lc-range')) paint(e.target); });
  document.addEventListener('pointerup', e => { if (e.target.matches?.('.lc-range')) paint(e.target); });
}
// The lowest area, so Home can suggest where to give care first.
export function lowest(vals) {
  let best = null;
  for (const a of AREAS) if (vals?.[a.id] && (!best || vals[a.id] < vals[best.id])) best = a;
  return best;
}
