// First run: three short steps so someone brand new knows what this is and how to begin.
import { state, save, todayKey } from '../store.js';
import { esc, PILLARS, PILLAR_IDS, LOGO, refLink } from '../ui.js';
import { lifeCheckHTML, readLifeCheck } from '../data/life.js';
import { rerender, go } from '../app.js';
import { planFields, mountPlanFields, savePlanFields } from '../rhythm.js';

let step = 0;

export function render() {
  const dots = `<div class="steps-dots">${[0, 1, 2, 3].map(i => `<span class="${i === step ? 'on' : i < step ? 'done' : ''}"></span>`).join('')}</div>`;
  if (step === 0) return `<section class="welcome">
    <div class="welcome-mark">${LOGO}</div>
    <p class="eyebrow">Welcome</p>
    <h1>Grow with God in <em>every</em> part of life.</h1>
    <p class="lead">This is a simple daily companion for Christians who want their faith, health, relationships and purpose to line up with what matters forever.</p>
    <div class="pillar-grid">${PILLAR_IDS.map(p => `<div class="pillar-card" style="--pc:${PILLARS[p].color}"><b>${PILLARS[p].name}</b><span>${PILLARS[p].short}</span></div>`).join('')}</div>
    <p class="muted small">"Seek first the kingdom of God and His righteousness, and all these things shall be added to you." ${refLink('Matthew 6:33')}</p>
    ${dots}
    <button class="btn primary wide" data-next>Get started</button>
  </section>`;
  if (step === 1) return `<section class="welcome">
    <p class="eyebrow">Step 2 of 4</p>
    <h2>A little about you</h2>
    <label class="field"><span>What should we call you?</span><input id="w-name" autocomplete="given-name" value="${esc(state.profile.name)}" placeholder="Your first name"></label>
    <label class="field"><span>What do you hope God will grow in you? <em class="muted">(optional)</em></span>
      <textarea id="w-hope" rows="3" placeholder="e.g. A closer walk with God, more energy, peace in my mind, clarity on my purpose…">${esc(state.profile.hope)}</textarea></label>
    <p class="field-label">Which area needs the most care right now?</p>
    <div class="choice-row">${PILLAR_IDS.map(p => `<label class="choice" style="--pc:${PILLARS[p].color}"><input type="radio" name="w-focus" value="${p}" ${state.profile.focus === p ? 'checked' : ''}><span>${PILLARS[p].name}</span></label>`).join('')}</div>
    ${dots}
    <div class="row gap"><button class="btn ghost" data-back>Back</button><button class="btn primary grow" data-next>Next</button></div>
  </section>`;
  // 26 Nov 2026: begin with ONE practice, in the area they named, with a moment in the day and a small version.
  if (step === 3) { const p = PILLARS[state.profile.focus] ? state.profile.focus : 'faith';
    return `<section class="welcome">
    <p class="eyebrow">Step 4 of 4</p>
    <h2>Begin with one practice</h2>
    <p class="lead">You don't need to do everything. Start with <b style="color:${PILLARS[p].color}">${PILLARS[p].name}</b>, give it a place in your day, and let the rest come later.</p>
    ${planFields(p)}
    <p class="muted small">Deciding ahead of time when you will do something is associated with better follow-through (meta-analysis, Gollwitzer &amp; Sheeran 2006). A plan is a help, never a law: "A man's heart deviseth his way: but the LORD directeth his steps" (Proverbs 16:9, KJV).</p>
    ${dots}
    <div class="row gap"><button class="btn ghost" data-back>Back</button><button class="btn primary grow" data-finish>Begin</button></div>
    <p class="muted small center-text">You can skip this and choose later from Home.</p>
    <p class="muted small center-text">Your coach can see how many days each week had a step, never what you read or wrote. You can switch this off in Coach Connect.</p>
  </section>`; }
  return `<section class="welcome">
    <p class="eyebrow">Step 3 of 4</p>
    <h2>How are you, really?</h2>
    <p class="lead">A quick, honest check across five areas of life. There are no wrong answers, and God's love for you doesn't change with your score.</p>
    ${lifeCheckHTML({}, 'w')}
    ${dots}
    <div class="row gap"><button class="btn ghost" data-back>Back</button><button class="btn primary grow" data-next>Next</button></div>
    <p class="muted small center-text">You can skip any row.</p>
  </section>`;
}

export function mount(root) {
  if (root.querySelector('[data-plan-fields]')) mountPlanFields(root);
  root.querySelector('[data-next]')?.addEventListener('click', () => {
    if (step === 1) {
      state.profile.name = root.querySelector('#w-name').value.trim();
      state.profile.hope = root.querySelector('#w-hope').value.trim();
      state.profile.focus = root.querySelector('input[name="w-focus"]:checked')?.value || '';
      save();
    }
    if (step === 2) { const vals = readLifeCheck(root, 'w'); if (Object.keys(vals).length) { state.checks = state.checks.filter(c => !(c.date === todayKey() && c.from === 'welcome')); state.checks.push({ date: todayKey(), from: 'welcome', ...vals }); save(); } }
    step++; rerender({ keepScroll: false });
  });
  root.querySelector('[data-back]')?.addEventListener('click', () => { step = Math.max(0, step - 1); rerender({ keepScroll: false }); });
  root.querySelector('[data-finish]')?.addEventListener('click', () => {
    savePlanFields(root);
    state.profile.rhythmTold = true;
    state.profile.onboarded = true;
    state.profile.started ||= todayKey();
    save(); step = 0;
    go('#/home');
  });
}
