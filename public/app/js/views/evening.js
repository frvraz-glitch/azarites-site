// Evening rhythm (15 Nov 2026): an end-of-day review prayed through Psalm 139:23-24.
// What God did, what to confess (1 John 1:9: He forgives, nothing to earn), what to carry to tomorrow.
// Private, never sent to the coach. Not a streak: skip any night and nothing is lost. Psalm pairing is a draft for Sefiel.
import { state, save, day, todayKey } from '../store.js';
import { esc, head, howTo, refLink, fmtDate, toast, addDays } from '../ui.js';
import { rerender, go } from '../app.js';

const STEPS = [
  ['did', 'What did God do today?', 'Where did you see His kindness, help or presence? Small things count.', 'Bless the Lord, O my soul, and forget not all His benefits.', 'Psalm 103:2'],
  ['confess', 'What do you want to confess?', 'Bring it into the light. He forgives; you don\'t have to earn it.', 'If we confess our sins, He is faithful and just to forgive us our sins.', '1 John 1:9'],
  ['carry', 'What will you carry to tomorrow?', 'One thing to remember, to do, or to hand to God for the night.', 'Cast your burden on the Lord, and He shall sustain you.', 'Psalm 55:22'],
];

// 17 Nov 2026: each question is its own step on a quiet timeline, with an emoji, room to write and its verse.
const EV_IC = { did: ['🌟', 'Thank'], confess: ['🕯️', 'Confess'], carry: ['🌙', 'Carry'] };
const prev = () => { const k = Object.keys(state.days).filter(x => x < todayKey() && state.days[x]?.review?.carry).sort().pop(); return k ? [k, state.days[k].review.carry] : null; };
export const eveningCarry = () => { const y = addDays(todayKey(), -1), r = state.days[y]?.review; return r?.carry ? r.carry : ''; };

export function render() {
  const r = day().review, p = prev();
  const open = r ? STEPS.map(([id, q]) => r[id] ? `<div class="ev-saved"><span class="ev-dot" aria-hidden="true">${EV_IC[id][0]}</span><div><p class="ev-k">${EV_IC[id][1]}</p><p class="ev-a">${esc(r[id])}</p></div></div>` : '').join('') : '';
  const past = Object.keys(state.days).filter(k => k < todayKey() && state.days[k]?.review).sort().reverse().slice(0, 7);
  return head('Evening', 'Close the day with God.') + howTo('How the evening review works', [
      'Read Psalm 139:23–24 slowly. Ask Him to search you and lead you.',
      'Answer three short questions, in a line or two each. Skip any you like.',
      'Save it. It stays private on your device, and is not sent to your coach.',
    ])
    + `<section class="card evening"><p class="eyebrow">Psalm 139:23–24</p>
      <p class="serif-quote">“Search me, O God, and know my heart; try me, and know my thoughts; and see if there be any wicked way in me, and lead me in the way everlasting.”</p>
      <p class="muted small">${refLink('Psalm 139:23-24')}</p>
      ${p && p[0] === addDays(todayKey(), -1) ? `<p class="small"><b>You carried from last night:</b> ${esc(p[1])}</p>` : ''}</section>
    ${r && !r.editing ? `<section class="card"><p class="eyebrow">Tonight's review · saved</p>${open || '<p class="muted small">Saved with no answers. That is fine.</p>'}
        <p class="ok-text small">Rest well. “He gives His beloved sleep” (${refLink('Psalm 127:2')}).</p><button class="link small" data-ev-edit>Edit</button></section>`
      : `<form class="card ev-form" data-ev-form><p class="eyebrow">Tonight · three steps</p><ol class="ev-steps">${STEPS.map(([id, q, hint, v, ref], i) => `<li class="ev-step">
          <span class="ev-dot" aria-hidden="true">${EV_IC[id][0]}</span>
          <div class="ev-body"><p class="ev-k">${i + 1} · ${EV_IC[id][1]}</p><label class="ev-q" for="ev-${id}">${q}</label><p class="ev-hint">${hint}</p>
          <textarea id="ev-${id}" rows="3" maxlength="500" name="${id}" placeholder="A line or two…">${esc(r?.[id] || '')}</textarea>
          <p class="ev-verse">“${esc(v)}” <span>${refLink(ref)}</span></p></div></li>`).join('')}</ol>
        <button class="btn primary wide">Amen. Save</button></form>`}
    ${past.length ? `<section class="card"><p class="eyebrow">Recent evenings</p><ul class="log-list">${past.map(k => { const x = state.days[k].review; return `<li><span>${fmtDate(k)}</span><span>${esc((x.did || x.carry || x.confess ? (x.did || '').slice(0, 60) : ''))}</span></li>`; }).join('')}</ul>
      <p class="muted small">Gaps are fine. No streak to keep.</p></section>` : ''}
    <p class="muted small note">Struggling with guilt or heavy thoughts? Bring it to God and to a trusted person. See <a href="#/frame/help">Help</a>.</p>`;
}

export function mount(root) {
  root.querySelector('[data-ev-edit]')?.addEventListener('click', () => { day().review.editing = true; save(); rerender(); });
  root.querySelector('[data-ev-form]')?.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, r = { at: Date.now() };
    for (const [id] of STEPS) r[id] = f[id].value.trim();
    day().review = r; save(); toast('Saved. Rest well.'); rerender();
  });
}

// Home card: a gentle invitation from late afternoon; a quiet line otherwise.
export function eveningCard() {
  const r = day().review, h = new Date().getHours();
  if (r && !r.editing) return `<a class="card ev-card done" href="#/evening"><p class="eyebrow">Evening</p><p class="h3">Reviewed with God ✓</p></a>`;
  if (h < 16) return '';
  return `<a class="card ev-card" href="#/evening"><p class="eyebrow">Evening</p><p class="h3">Close the day with God</p><p class="muted small">Three questions through Psalm 139:23–24. About three minutes.</p></a>`;
}
