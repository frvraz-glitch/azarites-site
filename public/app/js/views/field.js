// Field: build the mission. Vision Statement and the year's SMART goals (moved from Studio, 16 Nov 2026; blank for every client), this week's step,
// Your Path (Identity → Vision → Mission → Calling → Assignment → Goals → Move forward), My Blueprint and a brain dump.
import { state, save, todayKey, uid } from '../store.js';
import { isOn, moduleShelf } from '../modules.js';
import { esc, head, howTo, refs, refLink, icons, PILLARS, PILLAR_IDS, fmtDate, toast, download, confirmBox, ring, daysBetween } from '../ui.js';
import { nextNYE, HOLD, EMOJI, STARTER_PILLARS, KINDS, blankGoal, GOAL_IDEAS } from '../data/vision.js';
import { STAGES, MODULES, VALUES, GIFTS, BLUEPRINT, IKIGAI, OVERLAPS, moduleById, modulesOf } from '../data/field.js';
import { moduleDone, nextModule, stageStatus, pathPct, thisWeek, weekStep } from '../progress.js';
import { rerender } from '../app.js';
import { journeyCard, syncJourney } from './journey.js';

const A = () => state.field.answers;

export function render(params) {
  if (params[0] === 'm' && moduleById(params[1])) return modulePage(moduleById(params[1]));
  if (params[0] === 'blueprint') return blueprintPage();
  if (params[0] === 'steps') return back() + head('Weekly steps', 'One small step a week, toward your assignment and goals.') + stepsWidget();
  if (params[0] === 'goals') return back() + head('Pillar goals', 'One simple goal for each pillar, from Your Path.') + goalsWidget();
  return overview();
}
const back = (href = '#/field', label = 'Field') => `<a class="back" href="${href}">${icons.back}${label}</a>`;

// ---------- Overview ----------
// One job (BLUEPRINT.md, 16 Nov 2026): build the mission. Vision Statement → the year's goals as SMART cards → this week's step
// → Your Path (journey, modules, Blueprint) → brain dump. Today's ticks stay on Home; the check-in stays on Frame.
// Every client starts blank: one empty card per pillar. Goals are the client's own, in state.field.nye.list.
const NYE_STATE = () => {
  const n = (state.field.nye ||= { statement: '', goals: {}, dump: [] });
  n.dump ||= [];
  if (!Array.isArray(n.list)) n.list = STARTER_PILLARS.map(p => blankGoal(p, uid()));
  // 17 Nov 2026: Frame became a goal pillar. Lists made before then get one blank Frame card, once, after Fitness.
  if (!n.frameCard) { n.frameCard = true; if (!n.list.some(g => g.p === 'frame')) { const i = n.list.findIndex(g => g.p === 'fitness'); n.list.splice(i < 0 ? n.list.length : i + 1, 0, blankGoal('frame', uid())); } }
  return n;
};
const LIST = () => NYE_STATE().list;
const statement = () => NYE_STATE().statement?.trim() || '';
const goalOf = g => ({ owner: state.profile.name || '', by: nextNYE(), ...g });
const byId = id => LIST().find(x => x.id === id);
const named = () => LIST().filter(g => g.title?.trim());
const clamp = x => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
const fmtN = (g, n) => (g.money ? '$' : '') + (Math.round((n || 0) * 10) / 10).toLocaleString('en-AU');
const unitOf = g => g.money ? '' : g.unit ? ' ' + g.unit : '';

function progressOf(g) {
  if (g.kind === 'steps') {
    const steps = g.steps || [], d = g.done || {}, n = steps.filter((_, i) => d[i]).length, i = steps.findIndex((_, k) => !d[k]);
    if (!steps.length) return { pct: 0, label: 'Add your steps' };
    return { pct: n / steps.length, label: `${n} / ${steps.length} steps`, next: i < 0 ? '' : steps[i], nextI: i };
  }
  if (!+g.target) return { pct: 0, label: 'Set a target' };
  if (g.kind === 'down') {
    const st = +g.start, now = +g.now;
    if (!st || !now) return { pct: 0, label: 'Add where you started and where you are now' };
    return { pct: st === +g.target ? 1 : clamp((st - now) / (st - g.target)), label: `${now}${unitOf(g)} now · goal ${g.target}${unitOf(g)}` };
  }
  const now = +g.now || 0;
  return { pct: clamp(now / g.target), label: `${fmtN(g, now)} / ${fmtN(g, g.target)}${unitOf(g)}` };
}
const stepAmt = g => g.big ? (g.money ? 1000 : 100) : 1;

function editor(g) {
  return `<label class="field"><span>Goal</span><input data-nf="title" value="${esc(g.title)}" placeholder="What will be true by the date?"></label>
    <div class="nye-grid"><label class="field"><span>Pillar</span><select data-nf="p">${STARTER_PILLARS.map(p => `<option value="${p}" ${g.p === p ? 'selected' : ''}>${PILLARS[p].name}</option>`).join('')}</select></label>
      <label class="field"><span>Kind</span><select data-nf="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${g.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <label class="field"><span>Specific</span><textarea rows="3" data-nf="s" placeholder="Exactly what you will do">${esc(g.s)}</textarea></label>
    <label class="field"><span>Measurable</span><textarea rows="2" data-nf="m" placeholder="How you will know it's done">${esc(g.m)}</textarea></label>
    <div class="nye-grid"><label class="field"><span>Owner</span><input data-nf="owner" value="${esc(g.owner)}" placeholder="Your name"></label>
      <label class="field"><span>Date</span><input type="date" data-nf="by" value="${esc(g.by)}"></label></div>
    ${g.kind !== 'steps' ? `<div class="nye-grid"><label class="field"><span>Target</span><input type="number" inputmode="decimal" data-nf="target" value="${esc(g.target ?? '')}"></label>
      <label class="field"><span>Unit</span><input data-nf="unit" value="${esc(g.money ? '$' : g.unit || '')}" placeholder="kg, books, $"></label></div>` : ''}
    ${g.kind === 'down' ? `<div class="nye-grid"><label class="field"><span>Start</span><input type="number" step="0.1" inputmode="decimal" data-nf="start" value="${esc(g.start ?? '')}"></label>
      <label class="field"><span>Now</span><input type="number" step="0.1" inputmode="decimal" data-nf="now" value="${esc(g.now ?? '')}"></label></div>` : ''}
    ${g.kind === 'count' ? `<label class="field"><span>Progress so far</span><input type="number" inputmode="decimal" data-nf="now" value="${esc(g.now ?? 0)}"></label>` : ''}
    ${g.kind === 'steps' ? `${(g.steps || []).length ? `<ul class="nye-steps">${g.steps.map((s, i) => `<li><label><input type="checkbox" data-nye-step="${i}" ${(g.done || {})[i] ? 'checked' : ''}> <span>${esc(s)}</span></label></li>`).join('')}</ul>` : ''}
      <label class="field"><span>Steps, one per line</span><textarea rows="4" data-nf="steps" placeholder="First step&#10;Second step&#10;Third step">${esc((g.steps || []).join('\n'))}</textarea></label>`
      : `<label class="field"><span>Next step</span><input data-nf="next" value="${esc(g.next || '')}" placeholder="One thing you can do this week"></label>`}
    <p class="muted small nye-hold">${esc(HOLD)} Plans offered to Him, never a measure of worth.</p>
    <button type="button" class="link small" data-nye-remove>Remove this goal</button>`;
}

function nyeCard(g0) {
  const g = goalOf(g0), P = PILLARS[g.p] || PILLARS.field;
  if (!g.title?.trim()) return `<article class="nye card blank" style="--pc:${P.color}" data-nye="${g.id}">
    <div class="nye-top"><span class="nye-e" aria-hidden="true">${g.e}</span>
      <div class="grow"><p class="h3">Your ${P.name.toLowerCase()} goal</p><p class="muted small">${esc(P.short)}. Write one goal for this year.</p></div></div>
    <details class="nye-more"><summary>Write it as a SMART goal</summary>${editor(g)}</details>
  </article>`;
  const pr = progressOf(g), pc = Math.round(pr.pct * 100);
  const next = g.kind === 'steps' ? pr.next : g.next;
  const isDraft = g.kind !== 'steps' && g.draft && g.next === g.draftNext;
  return `<article class="nye card ${pr.pct >= 1 ? 'won' : ''}" style="--pc:${P.color}" data-nye="${g.id}">
    <div class="nye-top"><span class="nye-e" aria-hidden="true">${g.e}</span>
      <div class="grow"><p class="h3">${esc(g.title)}</p><p class="muted small">${P.name}${g.owner ? ' · ' + esc(g.owner) : ''} · by ${fmtDate(g.by, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
      ${ring(pr.pct, { size: 46, stroke: 5, color: P.color, label: pc + '%' })}</div>
    <div class="bar"><i style="width:${pc}%;background:${P.color}"></i></div>
    <div class="row between nye-meter"><span class="muted small">${esc(pr.label)}</span>${g.kind === 'count' && +g.target ? `<span class="nye-step">
      <button type="button" class="btn small ghost" data-nye-add="-1" aria-label="Take away ${stepAmt(g)}">−</button>
      <button type="button" class="btn small" data-nye-add="1" aria-label="Add ${stepAmt(g)}">+${g.big ? fmtN(g, stepAmt(g)) : ''}</button></span>` : ''}</div>
    ${pr.pct >= 1 && g.kind === 'steps' ? '<p class="nye-next ok-text">Every step done. Give thanks.</p>' : next ? `<div class="nye-next"><p class="eyebrow">Next step${isDraft ? ' <em class="bp-tag">Draft</em>' : ''}</p>
      <p>${esc(next)}</p>${g.kind === 'steps' && pr.nextI >= 0 ? `<button type="button" class="btn small primary" data-nye-tick="${pr.nextI}">Done ✓</button>` : ''}</div>` : ''}
    <details class="nye-more"><summary>SMART goal</summary>${g.d ? `<p class="pre nye-decl">${esc(g.d)}</p>` : ''}${editor(g)}</details>
  </article>`;
}

// 17 Nov 2026: each line of the vision shows as its own line, with space between.
const visionHTML = s => String(s).split('\n').map(l => l.trim()).filter(Boolean).map(l => `<span class="vl">${esc(l)}</span>`).join('');
let giP = 'faith', giOpen = false;
// 26 Nov 2026: the vision box stays open (and keeps the cursor) while typing, even if the page redraws (e.g. a cloud sync).
let visOpen = null, visCaret = null;
function visionCard() {
  const s = statement();
  return `<section class="card vision-card">
    <p class="eyebrow">Vision statement</p>
    ${s ? `<p class="vision-text">${visionHTML(s)}</p>` : `<p class="vision-text muted">The life you believe God is calling you to, in a sentence or two.</p>`}
    <p class="muted small">“Write the vision, and make it plain upon tables, that he may run that readeth it.” ${refLink('Habakkuk 2:2')} (KJV)</p>
    <details class="nye-more" data-vis-box ${(visOpen ?? !s) ? 'open' : ''}><summary>${s ? 'Edit my vision' : 'Write my vision'}</summary>
      <textarea rows="6" data-vision placeholder="One line each, e.g.
Know and love Christ deeply
Raise a godly family">${esc(s)}</textarea>
      <p class="muted small">Saved as you type. Press Return to start a new line; each line shows on its own.</p></details>
  </section>`;
}

function weekMini() {
  const cur = weekStep();
  return `<section class="card week-mini"><div class="row between"><p class="eyebrow">This week's step</p><a class="small" href="#/field/steps">History →</a></div>
    ${cur ? `<label class="step-big ${cur.done ? 'done' : ''}"><input type="checkbox" data-sdone="${cur.id}" ${cur.done ? 'checked' : ''}><span>${esc(cur.text)}</span></label>`
      : `<form class="log-form" data-snew><input name="t" placeholder="One small step toward a goal" aria-label="This week's step" required><button class="btn primary">Set</button></form>
        <p class="muted small">Small and doable this week: one call, one conversation, one hour of focused work.</p>`}
  </section>`;
}

function dumpCard() {
  const list = NYE_STATE().dump, open = list.filter(x => !x.done), done = list.filter(x => x.done);
  return `<details class="card dump" ${list.length ? 'open' : ''}><summary><span class="eyebrow">Brain dump</span><span class="muted small">${open.length ? `${open.length} open` : 'Clear your head'}</span></summary>
    <p class="muted small">Write everything on your mind, one thing per line. Then tick it off, or turn one into this week's step.</p>
    <form data-dump><textarea name="t" rows="3" placeholder="Call the accountant&#10;Book discovery calls&#10;Plan Sunday with family"></textarea><button class="btn small">Add to list</button></form>
    ${open.length ? `<ul class="dump-list">${open.map(x => `<li><label><input type="checkbox" data-dump-done="${x.id}"> <span>${esc(x.text)}</span></label><button type="button" class="link small" data-dump-step="${x.id}">Make it this week's step</button></li>`).join('')}</ul>` : ''}
    ${done.length ? `<p class="muted small">${done.length} done · <button type="button" class="link small" data-dump-clear>Clear done</button></p>` : ''}
  </details>`;
}

function overview() {
  const nm = nextModule(), pct = pathPct(), list = LIST(), real = named().map(goalOf);
  const prs = real.map(progressOf), avg = prs.length ? prs.reduce((a, x) => a + x.pct, 0) / prs.length : 0, won = prs.filter(x => x.pct >= 1).length;
  const nye = nextNYE(), left = Math.max(0, daysBetween(todayKey(), nye));
  return head('Field', 'Your calling: the vision God gave you, and one step this week.')
    + howTo('How Field works', [
      '🌄 <b>Vision</b><br>Write the life you believe God is calling you to.',
      '👣 <b>This week\'s step</b><br>Choose one small step toward it, and tick it when it\'s done.',
    ])
    + visionCard()
    + weekMini()
    + (isOn('field.goals') ? `<section class="nye-head"><div><p class="eyebrow pad">Goals for ${fmtDate(nye, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
      <div class="nye-stats"><div><b>${left}</b><span>days left</span></div><div><b>${Math.round(avg * 100)}%</b><span>overall</span></div><div><b>${won}/${real.length}</b><span>reached</span></div></div></section>
    <div class="nye-list">${list.map(nyeCard).join('')}</div>
    <div class="nye-add"><span class="muted small">Add a goal:</span>${STARTER_PILLARS.map(p => `<button type="button" class="btn small ghost" data-nye-new="${p}">+ ${PILLARS[p].name}</button>`).join('')}</div>
    <details class="card goal-ideas" ${giOpen ? 'open' : ''}><summary><span class="gi-bulb" aria-hidden="true">💡</span><span class="grow"><b>Need ideas?</b><br><span class="muted small">Three example SMART goals for each pillar</span></span></summary>
      <div class="gi-tabs" role="tablist">${STARTER_PILLARS.map(p => `<button type="button" role="tab" class="gi-tab ${p === giP ? 'on' : ''}" style="--pc:${PILLARS[p].color}" data-gi-p="${p}" aria-selected="${p === giP}"><span>${EMOJI[p]}</span>${PILLARS[p].name}</button>`).join('')}</div>
      <div class="gi-group" style="--pc:${PILLARS[giP].color}">${GOAL_IDEAS[giP].map((g, i) => `<div class="gi"><span class="gi-num">${i + 1}</span><div class="grow"><b>${esc(g[0])}</b>
        <span class="gi-tags">${g[1] === 'steps' ? '<i>☑️ Steps</i>' : `<i>🎯 ${g[3] === '$' ? '$' + g[2].toLocaleString() : `${g[2]} ${esc(g[3])}`}</i>`}${g[1] === 'down' ? '<i>📉 Bring down</i>' : ''}</span>
        <span class="gi-first">👣 ${esc(g[4])}</span></div><button type="button" class="btn small gi-use" data-gi="${giP}:${i}">Use</button></div>`).join('')}</div>
      <p class="muted small">Change any of it to fit your season. A good goal is Specific, Measurable, Achievable, Relevant and Time-bound.</p></details>
    <div class="nye-files"><button type="button" class="link small" data-nye-export>Save my goals to a file</button>
      <label class="link small">Load goals from a file<input type="file" accept="application/json,.json" data-nye-import hidden></label></div>` : '')
    + (isOn('field.path') ? `<p class="eyebrow pad">Your Path</p>`
    + journeyCard()
    + `<section class="card hero-card"><p class="eyebrow">Discover your calling · ${Math.round(pct * 100)}%</p>
      <div class="bar big"><i style="width:${pct * 100}%"></i></div>
      ${nm ? `<p class="h3">Next: ${esc(nm.title)}</p><p class="muted small">${esc(STAGES.find(s => s.id === nm.stage).name)} · about ${nm.min} min</p><a class="btn primary" href="#/field/m/${nm.id}">${pct ? 'Continue' : 'Begin'}</a>`
        : '<p class="h3">You\'ve walked the whole path. Keep your Blueprint up to date as God leads.</p>'}
      <div class="row gap wrap"><a class="btn ghost" href="#/field/blueprint">My Blueprint</a><a class="btn ghost" href="#/field/goals">Pillar goals</a></div>
    </section>
    <details class="path-all"><summary>See all seven steps</summary><ol class="stages">${STAGES.map(s => {
      const st = stageStatus(s.id);
      return `<li class="stage ${st.complete ? 'complete' : ''}" style="--sc:${s.color}">
        <div class="stage-head"><span class="stage-n">${st.complete ? icons.check : s.n}</span><div><p class="h3">${esc(s.name)}</p><p class="muted small">${esc(s.q)}</p></div><span class="muted small">${st.done}/${st.total}</span></div>
        <p class="small">${esc(s.blurb)}</p>
        <ul class="mods">${modulesOf(s.id).map(m => `<li class="${moduleDone(m.id) ? 'ok' : nm?.id === m.id ? 'next' : ''}"><a href="#/field/m/${m.id}"><span class="cb">${moduleDone(m.id) ? icons.check : ''}</span><span>${esc(m.title)}</span><span class="muted small">${m.min} min</span></a></li>`).join('')}</ul>
      </li>`;
    }).join('')}</ol></details>` : '')
    + (isOn('field.dump') ? dumpCard() : '')
    + (isOn('field.path') ? `<p class="muted small note">Your Path draws on two helpful models: <i>Chazown</i> by Craig Groeschel (seeing God's vision through your values, story and gifts) and the four questions of <i>Ikigai</i>, held here under Scripture with Christ at the centre.</p>` : '')
    + moduleShelf('field', [['field.goals', '#/field'], ['field.path', '#/field/blueprint'], ['field.dump', '#/field']]);
}

// A goals file: { app: 'azr-coach-field', statement?, goals: [...] }. Loading replaces the goals on this device.
// Old per-goal edits (state.field.nye.goals, from v67) are merged in by id so no progress is lost.
async function importGoals(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'azr-coach-field' || !Array.isArray(data.goals)) throw new Error('not an AZR Coach goals file');
    if (named().length && !(await confirmBox('Replace the goals on this device with the ones in the file?', 'Replace'))) return;
    const n = NYE_STATE(), old = n.goals || {};
    n.list = data.goals.map(g => ({ ...g, id: g.id || uid(), ...(old[g.id] || {}) }));
    if (data.statement && !statement()) n.statement = data.statement;
    save(); toast(`${n.list.length} goals loaded`); rerender();
  } catch (err) { toast('Couldn\'t load: ' + err.message); }
}

function mountOverview(root) {
  const visBox = root.querySelector('[data-vis-box]'), visTa = root.querySelector('[data-vision]');
  visBox?.addEventListener('toggle', () => { visOpen = visBox.open; if (!visBox.open) visCaret = null; });
  if (visTa) {
    const keep = () => { visOpen = true; visCaret = [visTa.selectionStart, visTa.selectionEnd]; };
    ['focus', 'keyup', 'click', 'select'].forEach(ev => visTa.addEventListener(ev, keep));
    visTa.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== visTa && visTa.isConnected) visCaret = null; }, 0));
    if (visCaret && visOpen) { const c = visCaret.slice(); visBox.open = true; visTa.focus({ preventScroll: true }); try { visTa.setSelectionRange(...c); } catch {} visCaret = c; }
  }
  let visT = null;
  root.querySelector('[data-vision]')?.addEventListener('input', e => { NYE_STATE().statement = e.target.value; visOpen = true; visCaret = [e.target.selectionStart, e.target.selectionEnd]; clearTimeout(visT); visT = setTimeout(save, 600); const t = root.querySelector('.vision-text'); if (t && e.target.value.trim()) { t.innerHTML = visionHTML(e.target.value); t.classList.remove('muted'); } });
  root.querySelectorAll('[data-nye]').forEach(card => {
    const id = card.dataset.nye;
    card.querySelectorAll('[data-nf]').forEach(inp => inp.addEventListener('change', () => {
      const g = byId(id), k = inp.dataset.nf; if (!g) return;
      let v = inp.type === 'number' ? (inp.value === '' ? null : +inp.value) : inp.value.trim();
      if (k === 'steps') { // keep the ticks on steps that survive the edit
        v = inp.value.split('\n').map(s => s.trim()).filter(Boolean); const was = g.done || {}; g.done = {};
        (g.steps || []).forEach((s, i) => { const j = v.indexOf(s); if (was[i] && j >= 0) g.done[j] = true; });
      }
      if (k === 'unit') { g.money = v === '$'; g.big = g.money || (+g.target >= 1000); }
      if (k === 'target') g.big = g.money || v >= 1000;
      if (k === 'p') g.e = EMOJI[v] || g.e;
      g[k] = v; save(); rerender();
    }));
    card.querySelectorAll('[data-nye-add]').forEach(b => b.addEventListener('click', () => {
      const g = byId(id); if (!g) return; g.now = Math.max(0, (+g.now || 0) + (+b.dataset.nyeAdd) * stepAmt(g));
      save(); if (g.now >= g.target && +b.dataset.nyeAdd > 0) toast('Goal reached. Give thanks.'); rerender();
    }));
    const tick = (i, on) => { const g = byId(id); if (!g) return; (g.done ||= {})[i] = on; if (!on) delete g.done[i]; save(); if (on) toast('Step done. Faithful in little.'); rerender(); };
    card.querySelector('[data-nye-tick]')?.addEventListener('click', e => tick(+e.currentTarget.dataset.nyeTick, true));
    card.querySelectorAll('[data-nye-step]').forEach(c => c.addEventListener('change', () => tick(+c.dataset.nyeStep, c.checked)));
    card.querySelector('[data-nye-remove]')?.addEventListener('click', async () => {
      const g = byId(id); if (g?.title && !(await confirmBox(`Remove “${g.title}”?`, 'Remove'))) return;
      NYE_STATE().list = LIST().filter(x => x.id !== id); save(); rerender();
    });
    // Keep a card's SMART fold open across rerenders.
    const det = card.querySelector('.nye-more'); if (openFolds.has(id)) det.open = true;
    det.addEventListener('toggle', () => det.open ? openFolds.add(id) : openFolds.delete(id));
  });
  root.querySelectorAll('[data-gi-p]').forEach(b => b.addEventListener('click', () => { giP = b.dataset.giP; giOpen = true; rerender(); }));
  root.querySelector('.goal-ideas')?.addEventListener('toggle', e => { giOpen = e.target.open; });
  root.querySelectorAll('[data-gi]').forEach(b => b.addEventListener('click', () => {
    const [p, i] = b.dataset.gi.split(':'), [title, kind, target, unit, next] = GOAL_IDEAS[p][+i];
    const g = { ...blankGoal(p, uid()), title, kind, target, unit, next, steps: kind === 'steps' ? [next] : [] }; LIST().push(g); openFolds.add(g.id); save(); toast('Added. Make it yours.'); rerender();
  }));
  root.querySelectorAll('[data-nye-new]').forEach(b => b.addEventListener('click', () => {
    const g = blankGoal(b.dataset.nyeNew, uid()); LIST().push(g); openFolds.add(g.id); save(); rerender();
  }));
  root.querySelector('[data-nye-export]')?.addEventListener('click', () => download(`field-goals-${todayKey()}.json`,
    JSON.stringify({ app: 'azr-coach-field', exportedAt: new Date().toISOString(), statement: statement(), goals: named() }, null, 2), 'application/json'));
  root.querySelector('[data-nye-import]')?.addEventListener('change', e => { const f = e.target.files[0]; if (f) importGoals(f); e.target.value = ''; });
  root.querySelector('[data-dump]')?.addEventListener('submit', e => {
    e.preventDefault(); const lines = e.target.t.value.split('\n').map(s => s.trim()).filter(Boolean); if (!lines.length) return;
    NYE_STATE().dump.push(...lines.map(text => ({ id: uid(), text, done: false }))); save(); rerender();
  });
  root.querySelectorAll('[data-dump-done]').forEach(c => c.addEventListener('change', () => { const x = NYE_STATE().dump.find(d => d.id === c.dataset.dumpDone); if (x) x.done = c.checked; save(); rerender(); }));
  root.querySelectorAll('[data-dump-step]').forEach(b => b.addEventListener('click', () => {
    const x = NYE_STATE().dump.find(d => d.id === b.dataset.dumpStep); if (!x) return;
    if (weekStep()) return toast('You already have a step this week. Tick it or change it first.');
    state.field.steps.push({ id: uid(), text: x.text, week: thisWeek(), done: false }); x.done = true; save(); toast('Set as this week\'s step'); rerender();
  }));
  root.querySelector('[data-dump-clear]')?.addEventListener('click', () => { NYE_STATE().dump = NYE_STATE().dump.filter(x => !x.done); save(); rerender(); });
}
const openFolds = new Set();

// ---------- Module ----------
function modulePage(m) {
  const s = STAGES.find(x => x.id === m.stage), i = MODULES.indexOf(m), nextM = MODULES[i + 1], done = moduleDone(m.id);
  return back() + `<article class="module" style="--sc:${s.color}">
    <p class="eyebrow">Step ${s.n} · ${esc(s.name)} · about ${m.min} min</p>
    <h1>${esc(m.title)}</h1>
    <section class="teach">${m.teach.map(p => `<p>${esc(p)}</p>`).join('')}</section>
    <section class="card read"><p class="eyebrow">Read</p><p>${refs(m.read)}</p><p class="muted small">Tap a reference to read it in context. Read the verses around it too.</p></section>
    ${m.care ? `<p class="care small">Some memories are painful. Go gently, and only write what you feel safe to. If this brings up something heavy, please talk to your coach, a pastor or a counsellor. In Australia, Lifeline is 13 11 14 (24/7).</p>` : ''}
    ${m.kind === 'values' ? valuesWidget() : ''}
    ${m.kind === 'gifts' ? giftsWidget() : ''}
    ${m.kind === 'ikigai' ? ikigaiWidget() : ''}
    ${m.kind === 'goals' ? goalsWidget() : ''}
    ${m.kind === 'steps' ? stepsWidget() : ''}
    ${m.prompts.length ? `<section class="prompts"><p class="eyebrow">Reflect</p>${m.prompts.map(p => `<label class="field"><span>${esc(p.q)}${p.bp ? ' <em class="bp-tag">Blueprint</em>' : ''}</span>
      ${p.hint ? `<small class="muted">${esc(p.hint)}</small>` : ''}<textarea rows="3" data-ans="${p.id}">${esc(A()[p.id] || '')}</textarea></label>`).join('')}
      <p class="muted small">Saved as you type.</p></section>` : ''}
    <div class="module-end">
      <button class="btn ${done ? 'ghost' : 'primary'} wide" data-complete>${done ? `✓ Completed ${fmtDate(state.field.done[m.id])} (tap to undo)` : 'Mark complete'}</button>
      ${nextM ? `<a class="btn ghost wide" href="#/field/m/${nextM.id}">Next: ${esc(nextM.title)} →</a>` : '<a class="btn ghost wide" href="#/field/blueprint">Open My Blueprint →</a>'}
    </div>
  </article>`;
}

function chips(list, picked, attr) {
  return `<div class="chips">${list.map(v => { const name = Array.isArray(v) ? v[0] : v; return `<button type="button" class="chip ${picked.includes(name) ? 'on' : ''}" ${attr}="${esc(name)}" aria-pressed="${picked.includes(name)}">${esc(name)}${Array.isArray(v) ? ` <small>${esc(v[1])}</small>` : ''}</button>`; }).join('')}</div>`;
}
function valuesWidget() {
  const picked = A().val_pick || [];
  const list = [...VALUES, ...picked.filter(v => !VALUES.includes(v))];
  return `<section class="card"><p class="eyebrow">Pick 3–5 values · ${picked.length} chosen</p>${chips(list, picked, 'data-val')}
    <form class="log-form" data-own="val_pick"><input name="v" placeholder="Add your own" aria-label="Add your own value"><button class="btn small">Add</button></form></section>`;
}
function giftsWidget() {
  const picked = A().gf_pick || [];
  const list = [...GIFTS, ...picked.filter(v => !GIFTS.some(g => g[0] === v))];
  return `<section class="card"><p class="eyebrow">Gifts I may have · ${picked.length} chosen</p>${chips(list, picked, 'data-gift')}
    <form class="log-form" data-own="gf_pick"><input name="v" placeholder="Add a skill or talent" aria-label="Add a skill or talent"><button class="btn small">Add</button></form></section>`;
}

function ikigaiWidget() {
  const ik = state.field.ikigai;
  const has = id => (ik[id] || '').trim();
  return `<section class="card ikigai">
    <div class="venn" aria-hidden="true">
      ${IKIGAI.map((c, i) => `<span class="circle c${i} ${has(c.id) ? 'filled' : ''}" style="--cc:${c.color}"><b>${esc(c.name)}</b></span>`).join('')}
      <span class="centre"><b>Calling</b><small>Christ at the centre</small></span>
    </div>
    ${IKIGAI.map(c => `<label class="field" style="--cc:${c.color}"><span class="ik-label">${esc(c.name)}</span><small class="muted">${esc(c.hint)}</small><textarea rows="3" data-ik="${c.id}">${esc(ik[c.id])}</textarea></label>`).join('')}
    <p class="eyebrow">Where they meet</p>
    <div class="overlaps" data-overlaps>${overlapsHTML()}</div>
  </section>`;
}
function overlapsHTML() {
  const ik = state.field.ikigai;
  return OVERLAPS.map(([a, b, name, d]) => {
    const ok = (ik[a] || '').trim() && (ik[b] || '').trim();
    return `<div class="overlap ${ok ? '' : 'empty'}"><b>${name}</b><span class="muted small">${d}</span>${ok ? `<p class="small">${esc(firstLine(ik[a]))} <span class="muted">+</span> ${esc(firstLine(ik[b]))}</p>` : '<p class="muted small">Fill in both circles to see this.</p>'}</div>`;
  }).join('') + '<p class="muted small">Look for the words that keep coming up. Pray over them, then write your calling sentence below.</p>';
}
const firstLine = t => String(t).split(/\n|,|;/)[0].trim().slice(0, 60);

function goalsWidget() {
  const g = p => state.field.goals.find(x => x.pillar === p) || {};
  return `<section class="goals">${PILLAR_IDS.map(p => { const x = g(p); return `<div class="card goal" style="--pc:${PILLARS[p].color}" data-goal="${p}">
      <div class="row between"><p class="h3"><span class="dot" style="background:${PILLARS[p].color}"></span>${PILLARS[p].name}</p>
      ${x.what ? `<label class="small"><input type="checkbox" data-gdone ${x.done ? 'checked' : ''}> Done</label>` : ''}</div>
      <label class="field"><span>My goal</span><input data-g="what" value="${esc(x.what || '')}" placeholder="${esc(GOAL_EG[p])}"></label>
      <div class="row gap wrap"><label class="field grow"><span>By when</span><input type="date" data-g="by" value="${esc(x.by || '')}"></label></div>
      <label class="field"><span>First step</span><input data-g="first" value="${esc(x.first || '')}" placeholder="The smallest next action"></label>
      <label class="field"><span>Why it matters</span><input data-g="why" value="${esc(x.why || '')}" placeholder="How it serves your calling"></label></div>`; }).join('')}
    <p class="muted small">Saved as you type.</p></section>`;
}
const GOAL_EG = {
  faith: 'e.g. Read the Gospel of John, a chapter a day',
  fitness: 'e.g. Walk 150 minutes every week for 8 weeks',
  family: 'e.g. A weekly meal with my family',
  field: 'e.g. Start volunteering with youth once a month',
  frame: 'e.g. In bed by 10:30 pm, five nights a week',
};

// Accountability brother (15 Nov 2026): share this week's step with one named brother through the phone's share sheet.
// "As iron sharpens iron, so a man sharpens the countenance of his friend" (Proverbs 27:17). Nothing is sent from the app itself:
// you choose the person and press send. His name stays on this device. A draft Scripture pairing for Sefiel's check.
function brotherBlock(cur) {
  const b = state.profile.brother || '';
  return `<div class="brother"><hr class="sep"><p class="eyebrow">A brother to walk with</p>
    <p class="muted small">“As iron sharpens iron, so a man sharpens the countenance of his friend.” ${refLink('Proverbs 27:17')}</p>
    <label class="field"><span>His first name</span><input data-brother value="${esc(b)}" maxlength="40" placeholder="e.g. Sam"></label>
    <button class="btn" data-share-step="${cur.id}">${b ? `Share this step with ${esc(b)}` : 'Share this step with a brother'}</button>
    ${cur.sharedAt ? `<p class="muted small ok-text">Shared${cur.sharedWith ? ' with ' + esc(cur.sharedWith) : ''} on ${fmtDate(cur.sharedAt)}. Ask him how his week is going too.</p>` : ''}</div>`;
}
function shareText(step) {
  const b = state.profile.brother;
  return `${b ? b + ', this' : 'This'} week I'm taking one step: ${step.text}\n\nWould you ask me on Saturday how it went? “As iron sharpens iron, so a man sharpens the countenance of his friend” (Proverbs 27:17).\n\nWhat's your step this week? I'd love to pray for you.`;
}

function stepsWidget() {
  const w = thisWeek(), cur = weekStep();
  const past = state.field.steps.filter(s => s.week !== w).sort((a, b) => b.week.localeCompare(a.week)).slice(0, 10);
  return `<section class="card"><p class="eyebrow">This week (from ${fmtDate(w)})</p>
    ${cur ? `<label class="step-big ${cur.done ? 'done' : ''}"><input type="checkbox" data-sdone="${cur.id}" ${cur.done ? 'checked' : ''}><span>${esc(cur.text)}</span></label>
      <button class="link small" data-sclear="${cur.id}">Change it</button>
      ${brotherBlock(cur)}`
      : `<form class="log-form" data-snew><input name="t" placeholder="e.g. Ask my pastor about serving" aria-label="This week's step" required><button class="btn primary">Set</button></form>
        <p class="muted small">Look at your <a href="#/field/goals">goals</a> and <a href="#/field/blueprint">assignment</a>. What's one small step you can take this week?</p>`}
  </section>
  ${past.length ? `<section class="card"><p class="eyebrow">Earlier steps</p><ul class="log-list">${past.map(s => `<li><span>${fmtDate(s.week)}</span><span class="${s.done ? 'ok-text' : 'muted'}">${s.done ? '✓' : '○'}</span><span>${esc(s.text)}</span></li>`).join('')}</ul></section>` : ''}`;
}

// ---------- Blueprint ----------
export function blueprint() {
  const a = A(), out = {};
  for (const m of MODULES) for (const p of m.prompts) if (p.bp && a[p.id]?.trim()) out[p.bp] = a[p.id].trim();
  if (a.val_pick?.length) out.values = a.val_pick.join(', ') + (a.val_how?.trim() ? `\n${a.val_how.trim()}` : '');
  if (a.gf_pick?.length) out.gifts = a.gf_pick.join(', ');
  return out;
}
const BP_SRC = { identity: 'loved', values: 'values', gifts: 'gifts', burden: 'gifts', story: 'story', vision: 'picture', mission: 'statement', calling: 'map', assignment: 'hand', support: 'cost' };

function blueprintText() {
  const bp = blueprint(), name = state.profile.name || 'My';
  const lines = [`${name}${state.profile.name ? '\'s' : ''} Blueprint`, fmtDate(todayKey(), { day: 'numeric', month: 'long', year: 'numeric' }), ''];
  for (const [k, label] of BLUEPRINT) if (bp[k]) lines.push(label.toUpperCase(), bp[k], '');
  const goals = state.field.goals.filter(g => g.what);
  if (goals.length) { lines.push('MY GOALS'); goals.forEach(g => lines.push(`${PILLARS[g.pillar].name}: ${g.what}${g.by ? ` (by ${g.by})` : ''}${g.first ? `. First step: ${g.first}` : ''}`)); lines.push(''); }
  const ws = weekStep(); if (ws) lines.push('THIS WEEK\'S STEP', ws.text, '');
  return lines.join('\n');
}

function blueprintPage() {
  const bp = blueprint(), goals = state.field.goals.filter(g => g.what), filled = BLUEPRINT.filter(([k]) => bp[k]).length;
  return back() + head('My Blueprint', 'Your identity, vision, mission, calling and assignment on one page.')
    + `<section class="card blueprint">
      ${BLUEPRINT.map(([k, label]) => `<div class="bp-row ${bp[k] ? '' : 'empty'}"><p class="eyebrow">${esc(label)}</p>
        ${bp[k] ? `<p class="pre">${esc(bp[k])}</p>` : `<p class="muted small">Not written yet.</p>`}<a class="small" href="#/field/m/${BP_SRC[k]}">${bp[k] ? 'Edit' : 'Write it'}</a></div>`).join('')}
      <div class="bp-row"><p class="eyebrow">My goals</p>${goals.length ? `<ul class="dots">${goals.map(g => `<li><b>${PILLARS[g.pillar].name}:</b> ${esc(g.what)}${g.by ? ` <span class="muted small">by ${fmtDate(g.by)}</span>` : ''}</li>`).join('')}</ul>` : '<p class="muted small">Not set yet.</p>'}<a class="small" href="#/field/goals">${goals.length ? 'Edit' : 'Set goals'}</a></div>
    </section>
    <p class="muted small">${filled} of ${BLUEPRINT.length} sections written. Hold it with open hands: "There are many plans in a man\'s heart, nevertheless the LORD\'s counsel, that will stand" (Proverbs 19:21, NKJV).</p>
    <div class="row gap wrap"><button class="btn primary" data-copy>Copy to share with my coach</button><button class="btn ghost" data-dl>Download</button></div>`;
}

// ---------- Mount ----------
export function mount(root, params) {
  if (!params?.[0]) { syncJourney(); mountOverview(root); }
  root.querySelectorAll('[data-ans]').forEach(t => t.addEventListener('input', () => { A()[t.dataset.ans] = t.value; save(); }));

  root.querySelector('[data-complete]')?.addEventListener('click', () => {
    const id = params[1];
    if (state.field.done[id]) delete state.field.done[id];
    else { state.field.done[id] = todayKey(); toast('Module complete. Well done.'); }
    save(); rerender();
  });

  const toggle = (key, val) => {
    const list = (A()[key] ||= []), i = list.indexOf(val);
    if (i >= 0) list.splice(i, 1); else list.push(val);
    save(); rerender();
  };
  root.querySelectorAll('[data-val]').forEach(b => b.addEventListener('click', () => toggle('val_pick', b.dataset.val)));
  root.querySelectorAll('[data-gift]').forEach(b => b.addEventListener('click', () => toggle('gf_pick', b.dataset.gift)));
  root.querySelectorAll('[data-own]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const v = f.v.value.trim(); if (!v) return;
    const list = (A()[f.dataset.own] ||= []); if (!list.includes(v)) list.push(v);
    save(); rerender();
  }));

  root.querySelectorAll('[data-ik]').forEach(t => t.addEventListener('input', () => {
    state.field.ikigai[t.dataset.ik] = t.value; save();
    const o = root.querySelector('[data-overlaps]'); if (o) o.innerHTML = overlapsHTML();
    root.querySelectorAll('.venn .circle').forEach((c, i) => c.classList.toggle('filled', !!(state.field.ikigai[IKIGAI[i].id] || '').trim()));
  }));

  root.querySelectorAll('[data-goal]').forEach(card => {
    const p = card.dataset.goal;
    const get = () => { let g = state.field.goals.find(x => x.pillar === p); if (!g) { g = { pillar: p }; state.field.goals.push(g); } return g; };
    card.querySelectorAll('[data-g]').forEach(inp => inp.addEventListener('input', () => { get()[inp.dataset.g] = inp.value; save(); }));
    card.querySelector('[data-gdone]')?.addEventListener('change', e => { get().done = e.target.checked; save(); if (e.target.checked) toast('Goal done. Give thanks.'); });
  });

  root.querySelector('[data-snew]')?.addEventListener('submit', e => {
    e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return;
    state.field.steps.push({ id: uid(), text: t, week: thisWeek(), done: false });
    save(); toast('Step set for this week'); rerender();
  });
  root.querySelectorAll('[data-sdone]').forEach(c => c.addEventListener('change', () => {
    const s = state.field.steps.find(x => x.id === c.dataset.sdone);
    s.done = c.checked; s.doneAt = c.checked ? todayKey() : null;
    save(); if (c.checked) toast('Step taken. Faithful in little.'); rerender();
  }));
  root.querySelector('[data-brother]')?.addEventListener('change', e => { state.profile.brother = e.target.value.trim(); save(); rerender(); });
  root.querySelector('[data-share-step]')?.addEventListener('click', async e => {
    const inp = root.querySelector('[data-brother]'); if (inp && inp.value.trim() !== (state.profile.brother || '')) { state.profile.brother = inp.value.trim(); save(); }
    const st = state.field.steps.find(x => x.id === e.currentTarget.dataset.shareStep); if (!st) return;
    const text = shareText(st); let ok = false;
    try { if (navigator.share) { await navigator.share({ text }); ok = true; } } catch (err) { if (err?.name === 'AbortError') return; }
    if (!ok) { try { await navigator.clipboard.writeText(text); ok = true; toast('Copied. Paste it into a message to him.'); } catch { toast('Couldn\'t share. Copy it by hand: ' + text.slice(0, 40) + '…'); } }
    if (ok) { st.sharedAt = todayKey(); st.sharedWith = state.profile.brother || ''; save(); rerender(); }
  });
  root.querySelectorAll('[data-sclear]').forEach(b => b.addEventListener('click', () => { state.field.steps = state.field.steps.filter(x => x.id !== b.dataset.sclear); save(); rerender(); }));

  root.querySelector('[data-copy]')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(blueprintText()); toast('Copied. Paste it into a message to your coach.'); }
    catch { download('my-blueprint.txt', blueprintText()); }
  });
  root.querySelector('[data-dl]')?.addEventListener('click', () => download('my-blueprint.txt', blueprintText()));
}
