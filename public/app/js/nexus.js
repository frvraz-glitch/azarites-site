// Nexus (14 Nov 2026): one "go anywhere" layer shared by AZR Coach and Azarites Studio.
// ⌘K / Ctrl-K / "/" or the ✦ button opens it. Tabs: Go (every screen and action), Ecosystem (the other app, the vault,
// Claude skills, Canva, Higgsfield, the profiles) and any extra panels the app adds (Studio: North Star).
// Same file in 🕹️ Coaching/js/nexus.js and 🕹️ OS/js/nexus.js. Keep them identical; each app passes its own config.
//
// initNexus({ app, go, items: () => [...], eco: () => [...], panels: [{ id, label, html: () => '' , mount?: el => {} }],
//             ref: q => ({ label, href }) | null, recentKey })
// item: { t: title, s: sub, g: group, ic: glyph, k: keywords, href: '#/…' | url: 'https://…' | prompt: 'text for Claude' | run: () => {} }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let cfg = null, open = false, tab = 'go', sel = 0, list = [];

export const claudeLink = prompt => 'https://claude.ai/new?q=' + encodeURIComponent(prompt);
export const vaultLink = path => 'obsidian://open?vault=' + encodeURIComponent('AZ Brain') + '&file=' + encodeURIComponent('🧠 Brain/' + path);

// Subsequence match with a bonus for word starts and runs. Returns 0 for no match.
function score(q, text) {
  if (!q) return 1;
  text = text.toLowerCase(); let s = 0, ti = 0, run = 0;
  for (const ch of q) {
    const i = text.indexOf(ch, ti); if (i < 0) return 0;
    run = i === ti ? run + 1 : 0; s += 1 + run * 2 + (i === 0 || /[\s/·:-]/.test(text[i - 1]) ? 3 : 0); ti = i + 1;
  }
  return s + (text.includes(q) ? 12 : 0) - text.length * 0.01;
}

function recent() { try { return JSON.parse(localStorage.getItem(cfg.recentKey) || '[]'); } catch { return []; } }
function remember(it) { try { const r = recent().filter(x => x !== it.t); r.unshift(it.t); localStorage.setItem(cfg.recentKey, JSON.stringify(r.slice(0, 6))); } catch {} }

function injectCSS() {
  if (document.getElementById('nx-css')) return;
  const s = document.createElement('style'); s.id = 'nx-css';
  s.textContent = `
.nx-wrap{position:fixed;inset:0;z-index:90;background:rgba(5,6,14,.62);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;justify-content:center;align-items:flex-start;padding:calc(env(safe-area-inset-top) + 7vh) 12px 12px;opacity:0;transition:opacity .18s}
.nx-wrap.on{opacity:1}
.nx{width:100%;max-width:620px;max-height:80vh;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(32,35,60,.97),rgba(18,20,38,.98));border:1px solid rgba(255, 255, 255,.28);border-radius:20px;box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.03) inset,0 0 60px rgba(255, 255, 255,.08);overflow:hidden;transform:translateY(-8px) scale(.985);transition:transform .2s cubic-bezier(.2,.8,.2,1);color:#fff;font-family:Inter,-apple-system,system-ui,sans-serif}
.nx-wrap.on .nx{transform:none}
.nx-top{display:flex;align-items:center;gap:10px;padding:14px 16px 10px}
.nx-star{width:28px;height:28px;flex:none;display:grid;place-items:center;color:#FFFFFF;animation:nxspin 14s linear infinite}
@keyframes nxspin{to{transform:rotate(360deg)}}
.nx-in{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#fff;font:500 18px/1.3 'Inter Tight',Inter,system-ui,sans-serif;padding:6px 0}
.nx-in::placeholder{color:#7d8096}
.nx-kbd{font:500 11px 'JetBrains Mono',ui-monospace,monospace;color:#9a9dab;border:1px solid #3A3F5E;border-radius:6px;padding:2px 6px;flex:none}
.nx-tabs{display:flex;gap:6px;padding:0 14px 10px;border-bottom:1px solid rgba(58,63,94,.7);overflow-x:auto;scrollbar-width:none}
.nx-tabs::-webkit-scrollbar{display:none}
.nx-tab{flex:none;border:1px solid #3A3F5E;background:transparent;color:#D8DAE4;border-radius:999px;padding:6px 13px;font:600 12.5px Inter,system-ui,sans-serif;cursor:pointer}
.nx-tab.on{background:#FFFFFF;border-color:#FFFFFF;color:#0E1020}
.nx-body{overflow:auto;padding:6px 8px 12px;overscroll-behavior:contain}
.nx-g{font:500 10.5px 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#FFFFFF;margin:12px 10px 4px}
.nx-it{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:transparent;border:0;color:#fff;padding:9px 10px;border-radius:12px;cursor:pointer;font:inherit}
.nx-it.sel,.nx-it:hover{background:rgba(255, 255, 255,.11)}
.nx-it.sel{box-shadow:inset 2px 0 0 #FFFFFF}
.nx-ic{width:34px;height:34px;flex:none;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);font-size:17px}
.nx-tx{flex:1;min-width:0}.nx-tx b{display:block;font:600 14.5px/1.3 'Inter Tight',Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nx-tx span{display:block;color:#9a9dab;font-size:12.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nx-kind{flex:none;font:500 10.5px 'JetBrains Mono',ui-monospace,monospace;color:#7d8096;letter-spacing:.06em}
.nx-empty{color:#9a9dab;text-align:center;padding:28px 12px;font-size:14px}
.nx-foot{display:flex;gap:14px;justify-content:center;padding:8px;border-top:1px solid rgba(58,63,94,.7);color:#7d8096;font:500 11px 'JetBrains Mono',ui-monospace,monospace}
.nx-panel{padding:8px 8px 4px}
.nx-btn{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255, 255, 255,.45);background:rgba(255, 255, 255,.08);color:#FFFFFF;cursor:pointer;flex:none;padding:0;transition:transform .2s,background .2s}
.nx-btn:hover{background:rgba(255, 255, 255,.18);transform:rotate(45deg)}
.nx-btn svg{width:18px;height:18px;fill:currentColor}
@media (max-width:520px){.nx-wrap{padding-top:calc(env(safe-area-inset-top) + 10px)}.nx{max-height:86vh}.nx-foot{display:none}}
@media (prefers-reduced-motion:reduce){.nx-star{animation:none}.nx,.nx-wrap{transition:none}}`;
  document.head.appendChild(s);
}

export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.2 7.1 7.3.1-5.9 4.4 2.2 7.1L12 15.8l-5.8 4.4 2.2-7.1L2.5 8.7l7.3-.1z"/></svg>';
export const nexusButton = () => `<button type="button" class="nx-btn" data-nexus aria-label="Go anywhere (⌘K)" title="Go anywhere · ⌘K">${STAR}</button>`;

function itemsFor(q) {
  q = q.trim().toLowerCase();
  const pool = tab === 'eco' ? cfg.eco() : [...cfg.items(), ...(q ? cfg.eco() : [])];
  let out = pool.map(it => ({ it, sc: score(q, `${it.t} ${it.s || ''} ${it.g || ''} ${it.k || ''}`) })).filter(x => x.sc > 0);
  if (q) out.sort((a, b) => b.sc - a.sc);
  out = out.map(x => x.it);
  const r = q && cfg.ref?.(q);
  if (r) out.unshift({ t: `Open ${r.label}`, s: 'Read it in the Bible', g: 'Scripture', ic: '📖', href: r.href });
  if (!q && tab === 'go') {
    const rec = recent().map(t => pool.find(i => i.t === t)).filter(Boolean);
    if (rec.length) out = [...rec.map(i => ({ ...i, g: 'Recent' })), ...out.filter(i => !rec.includes(i))];
  }
  if (q) out = out.slice(0, 40).map(i => ({ ...i, g: 'Results' }));
  return out;
}
const kind = it => it.href ? '' : it.prompt ? 'CLAUDE ↗' : it.url?.startsWith('obsidian:') ? 'VAULT ↗' : it.url ? 'OPEN ↗' : '';

function paint() {
  const wrap = document.querySelector('.nx-wrap'); if (!wrap) return;
  const body = wrap.querySelector('.nx-body'), q = wrap.querySelector('.nx-in').value;
  wrap.querySelectorAll('.nx-tab').forEach(b => b.classList.toggle('on', b.dataset.nxtab === tab));
  const panel = (cfg.panels || []).find(p => p.id === tab);
  wrap.querySelector('.nx-in').placeholder = panel ? panel.placeholder || 'Search everything…' : tab === 'eco' ? 'Search the ecosystem…' : 'Go anywhere, or type a verse (John 15:5)…';
  if (panel && !q.trim()) { body.innerHTML = `<div class="nx-panel">${panel.html()}</div>`; panel.mount?.(body, close); list = []; return; }
  list = itemsFor(q); sel = Math.min(sel, Math.max(0, list.length - 1));
  if (!list.length) { body.innerHTML = '<p class="nx-empty">Nothing found. Try another word.</p>'; return; }
  let g = null;
  body.innerHTML = list.map((it, i) => {
    const head = it.g !== g ? `<p class="nx-g">${esc(g = it.g)}</p>` : '';
    return `${head}<button type="button" class="nx-it ${i === sel ? 'sel' : ''}" data-nxi="${i}"><span class="nx-ic">${it.ic || '•'}</span>
      <span class="nx-tx"><b>${esc(it.t)}</b>${it.s ? `<span>${esc(it.s)}</span>` : ''}</span><span class="nx-kind">${kind(it)}</span></button>`;
  }).join('');
  body.querySelector('.nx-it.sel')?.scrollIntoView({ block: 'nearest' });
}

export function runItem(it) {
  if (!it) return;
  remember(it); close();
  if (it.run) return it.run();
  if (it.href) return cfg.go(it.href);
  if (it.prompt) { try { navigator.clipboard?.writeText(it.prompt); } catch {} window.open(claudeLink(it.prompt), '_blank', 'noopener'); return; }
  if (it.url) window.open(it.url, '_blank', 'noopener');
}

export function openNexus(startTab = 'go') {
  if (!cfg) return;
  injectCSS(); close(); open = true; tab = startTab; sel = 0;
  const tabs = [['go', 'Go'], ['eco', 'Ecosystem'], ...(cfg.panels || []).map(p => [p.id, p.label])];
  const wrap = document.createElement('div'); wrap.className = 'nx-wrap';
  wrap.innerHTML = `<div class="nx" role="dialog" aria-modal="true" aria-label="Go anywhere">
    <div class="nx-top"><span class="nx-star">${STAR.replace('<svg', '<svg style="width:22px;height:22px;fill:currentColor"')}</span>
      <input class="nx-in" type="search" autocomplete="off" spellcheck="false" aria-label="Search"><span class="nx-kbd">esc</span></div>
    <div class="nx-tabs" role="tablist">${tabs.map(([id, l]) => `<button type="button" class="nx-tab" role="tab" data-nxtab="${id}">${esc(l)}</button>`).join('')}</div>
    <div class="nx-body"></div>
    <div class="nx-foot"><span>↑↓ move</span><span>↵ open</span><span>tab switch</span><span>⌘K anywhere</span></div></div>`;
  document.body.appendChild(wrap);
  const input = wrap.querySelector('.nx-in');
  wrap.addEventListener('click', e => {
    if (e.target === wrap) return close();
    const t = e.target.closest('[data-nxtab]'); if (t) { tab = t.dataset.nxtab; sel = 0; paint(); input.focus(); return; }
    const b = e.target.closest('[data-nxi]'); if (b) runItem(list[+b.dataset.nxi]);
  });
  input.addEventListener('input', () => { sel = 0; paint(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(list.length - 1, sel + 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); runItem(list[sel]); }
    else if (e.key === 'Tab') { e.preventDefault(); const i = tabs.findIndex(x => x[0] === tab); tab = tabs[(i + (e.shiftKey ? tabs.length - 1 : 1)) % tabs.length][0]; sel = 0; paint(); }
  });
  paint();
  requestAnimationFrame(() => { wrap.classList.add('on'); input.focus({ preventScroll: true }); });
}
export function close() { open = false; document.querySelectorAll('.nx-wrap').forEach(w => w.remove()); }

export function initNexus(c) {
  cfg = { recentKey: `azr.nexus.${c.app}.recent`, panels: [], eco: () => [], ...c };
  injectCSS();
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open ? close() : openNexus(); }
    else if (e.key === '/' && !typing && !open) { e.preventDefault(); openNexus(); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); close(); }
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-nexus]'); if (b) { e.preventDefault(); openNexus(b.dataset.nexus || 'go'); } });
}
