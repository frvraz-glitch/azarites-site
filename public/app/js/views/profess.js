// Profess this daily (30 Nov 2026): who God is, and who we are in Christ, spoken aloud.
// Today's ten: five lines about Him, then five about us in Him, a different ten each day, so the whole sheet comes round
// about every three weeks. Tap a reference to read the verse (BSB). The whole sheet is below.
// Order matters: He comes first, and we are only who we are "in Him" (2 Corinthians 5:21; Colossians 2:10).
import { state, save, todayKey } from '../store.js';
import { esc, refLink, icons, daysBetween } from '../ui.js';
import { rerender } from '../app.js';
import { GOD, WE } from '../data/profess.js';

const P = () => (state.faith.profess ||= { days: {}, side: 'god' });
const dayN = () => Math.max(0, daysBetween('2026-11-30', todayKey()));
const slice = (L, n) => Array.from({ length: n }, (_, i) => L[(dayN() * n + i) % L.length]);
const TEN = () => [...slice(GOD, 5).map(x => ['god', ...x]), ...slice(WE, 5).map(x => ['we', ...x])];
let step = 0;

const seal = (top, big, size = 210) => `<div class="pf-seal" style="width:${size}px;height:${size}px" aria-hidden="true">
  <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="var(--amber)" stroke-width="1"/><circle class="pf-sat" cx="100" cy="8" r="4.5" fill="var(--amber)"/></svg>
  <div><span>${top}</span><b>${big}</b><i>…</i></div></div>`;

export function renderCard() {
  const done = !!P().days[todayKey()];
  return `<section class="card"><p class="eyebrow">Profess this daily</p><p class="h3">${done ? 'Spoken today. Amen.' : 'Ten truths to say out loud.'}</p>
    <p class="small muted">Five about who He is, five about who we are in Him.</p><a class="btn ${done ? 'ghost' : 'primary'}" href="#/profess">${done ? 'See the whole sheet' : 'Speak today\'s ten'}</a></section>`;
}

function speak() {
  const ten = TEN(), done = !!P().days[todayKey()];
  if (step >= ten.length || (done && step === 0 && !P().again)) return `<section class="card pf-speak pf-end">
      ${seal('SPOKEN', 'AMEN', 150)}
      <p class="pf-see">See yourself and God according to the truth.</p>
      <p class="small muted">Come back tomorrow for the next ten. Nothing here earns His love; it reminds you of it.</p>
      <button class="btn ghost small" type="button" data-pf-again>Speak them again</button></section>`;
  const [side, t, r] = ten[step];
  return `<section class="card pf-speak">
      <p class="eyebrow">${side === 'god' ? 'Our God is…' : 'In Christ we are…'} <span class="muted">· ${step + 1} of 10</span></p>
      <p class="pf-line">${esc(t)}</p>
      <p class="pf-ref">${refLink(r)}</p>
      <div class="pf-dots" aria-hidden="true">${ten.map((x, i) => `<span class="${i < step ? 'ok' : i === step ? 'now' : ''} ${x[0]}"></span>`).join('')}</div>
      <div class="row gap"><button class="btn ghost" type="button" data-pf-back ${step ? '' : 'disabled'}>Back</button><button class="btn primary grow" type="button" data-pf-next>${step === 9 ? 'Amen' : 'Next'}</button></div>
      <p class="small muted">Say it out loud, slowly. Tap the reference to read the verse.</p></section>`;
}

function wall(side) {
  const L = side === 'god' ? GOD : WE;
  return `<section class="card pf-sheet">
      <div class="pf-tabs" role="tablist">${[['god', 'Who He is', GOD.length], ['we', 'Who we are in Him', WE.length]].map(([k, l, n]) => `<button role="tab" type="button" class="chip ${side === k ? 'on' : ''}" aria-selected="${side === k}" data-pf-side="${k}">${l} · ${n}</button>`).join('')}</div>
      ${seal(side === 'god' ? 'OUR' : 'IN CHRIST', side === 'god' ? 'GOD IS' : 'WE ARE')}
      <p class="pf-wall">${L.map(([t, r]) => `<span class="pf-e">${esc(t)} <small>${refLink(r)}</small></span>`).join('<b class="pf-dot"> · </b>')}</p>
      <p class="pf-see">See yourself and God according to the truth.</p>
      <p class="small muted">After a sheet arranged and given out freely by Stephen. Scripture: Berean Standard Bible.</p></section>`;
}

export function render() {
  const p = P();
  return `<a class="back" href="#/faith">${icons.back}Faith</a><style>${CSS}</style>
    <p class="eyebrow">Profess this daily</p>
    <h1 class="pf-h">Who He is, <em>and who we are in Him.</em></h1>
    ${speak()}
    ${wall(p.side || 'god')}
    <p class="small muted">Declaring truth is not a way to make things happen. It is agreeing with what God has already said, so our minds are renewed (${refLink('Romans 12:2')}).</p>`;
}

export function mount(root) {
  const p = P();
  root.querySelector('[data-pf-next]')?.addEventListener('click', () => { step++; if (step >= 10) { p.days[todayKey()] = true; p.again = false; save(); } rerender(); });
  root.querySelector('[data-pf-back]')?.addEventListener('click', () => { step = Math.max(0, step - 1); rerender(); });
  root.querySelector('[data-pf-again]')?.addEventListener('click', () => { step = 0; p.again = true; rerender(); });
  root.querySelectorAll('[data-pf-side]').forEach(b => b.addEventListener('click', () => { p.side = b.dataset.pfSide; save(); rerender(); }));
}

const CSS = `
.pf-h{font-size:26px;line-height:1.15;margin:4px 0 14px}
.pf-seal{position:relative;margin:6px auto 14px;display:grid;place-items:center;text-align:center}
.pf-seal svg{position:absolute;inset:0;width:100%;height:100%}
.pf-seal .pf-sat{transform-origin:100px 100px;animation:pfo 24s linear infinite}
@media (prefers-reduced-motion:reduce){.pf-seal .pf-sat{animation:none}}
@keyframes pfo{to{transform:rotate(360deg)}}
.pf-seal span{display:block;font:500 10.5px var(--mono);letter-spacing:.3em;color:var(--muted)}
.pf-seal b{display:block;font-weight:800;font-size:25px;line-height:1;letter-spacing:.04em;color:var(--amber);margin-top:6px}
.pf-seal i{display:block;font:italic 26px var(--serif);color:var(--amber);line-height:.6;margin-top:4px}
.pf-speak{min-height:300px;display:flex;flex-direction:column;gap:12px}
.pf-line{font-size:27px;line-height:1.2;font-weight:650;letter-spacing:-.01em;margin:10px 0 0;flex:1}
.pf-ref{font:500 13px var(--mono);margin:0}
.pf-dots{display:flex;gap:6px}.pf-dots span{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.12)}
.pf-dots span.ok{background:var(--amber)}.pf-dots span.now{background:var(--soft)}
.pf-end{align-items:center;text-align:center;justify-content:center}
.pf-see{font:italic 19px/1.3 var(--serif);text-align:center;color:var(--soft);margin:14px 0 6px}
.pf-tabs{display:flex;gap:8px;flex-wrap:wrap}
.pf-wall{font-size:15.5px;line-height:1.75;color:var(--text);text-align:left;margin:0}
.pf-e small{font:500 11px var(--mono);white-space:nowrap}.pf-e small a{color:var(--muted)}
.pf-dot{color:var(--amber)}
.grow{flex:1}
`;
