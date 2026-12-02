// Modules screen (24 Nov 2026): turn deeper features on or off, pillar by pillar.
// Meant to be used with the coach after the Alignment Audit; the client can change it any time.
import { esc, head, PILLARS, PILLAR_IDS, toast } from '../ui.js';
import { MODULES, isOn, setOn, onCount, CORE } from '../modules.js';
import { rerender } from '../app.js';

const GROUPS = [['home', 'Home', '#E0B84F'], ...PILLAR_IDS.map(p => [p, PILLARS[p].name, PILLARS[p].color])];

export function render(params) {
  const only = GROUPS.find(g => g[0] === params[0]);
  const list = only ? [only] : GROUPS;
  return head('Modules', 'Start simple. Add only what helps, when it helps.')
    + `<section class="card mod-intro"><p>Everyone starts with the core: Today's five rites and one guided practice on each pillar.</p>
      <p class="muted small">After your Alignment Audit, you and your coach choose the modules that fit this season. Turn one off any time; nothing you wrote is lost.</p>
      ${only ? '<a class="small" href="#/modules">See all modules</a>' : `<p class="muted small">${onCount()} of ${MODULES.length} on</p>`}</section>`
    + list.map(([g, name, color]) => `<section class="mod-group" style="--pc:${color}"><p class="eyebrow">${esc(name)}</p>
      ${MODULES.filter(m => m[1] === g).map(([id, , emoji, title, line, why]) => `<label class="mod-row ${isOn(id) ? 'on' : ''}">
        <span class="mod-emo" aria-hidden="true">${emoji}</span>
        <span class="mod-txt"><b>${esc(title)}</b><span>${esc(line)}</span><small>${esc(why)}</small></span>
        ${CORE.has(id) ? '<span class="jr-chip">Core · always on</span>' : `<input type="checkbox" class="switch" data-mod="${id}" ${isOn(id) ? 'checked' : ''} aria-label="${esc(title)}">`}</label>`).join('')}</section>`).join('')
    + `<div class="row gap center mod-all"><button type="button" class="link small" data-mod-all="on">Turn all on</button><button type="button" class="link small" data-mod-all="off">Back to the core</button></div>`;
}

export function mount(root) {
  root.querySelectorAll('[data-mod]').forEach(i => i.addEventListener('change', () => { setOn(i.dataset.mod, i.checked); i.closest('.mod-row').classList.toggle('on', i.checked); }));
  root.querySelectorAll('[data-mod-all]').forEach(b => b.addEventListener('click', () => {
    const on = b.dataset.modAll === 'on'; MODULES.forEach(([id]) => setOn(id, on)); toast(on ? 'All modules on' : 'Back to the core'); rerender();
  }));
}
