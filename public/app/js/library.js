// AZR Library (17 Nov 2026): verses, declarations and prayers that link together.
// - Tap any verse (Bible reader or a verse pop-up) to save/highlight it, or turn it into a declaration or a prayer.
// - Any saved declaration can become a prayer, and any prayer a declaration. Each keeps its verse reference, so you
//   can always open the verse it came from. All three share the same themes (see declare.js THEMES).
// Wording is our own, bold and expressive in a TPT-like voice, faithful to the passage, no exclamation marks.
import { state, save, todayKey, uid } from './store.js';
import { esc, refLink, toast, sheet, closeSheet } from './ui.js';
import { parseRef } from './data/refs.js';
import { getBible, passageText } from './bible.js';
import { getSampler, ERRORS } from './ai.js';

let THEMES_REF = [];
export const setThemes = t => { THEMES_REF = t; };
const themeOpts = sel => [...THEMES_REF, ['mine', '✍️', 'My own']].map(([id, e, n]) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${e} ${esc(n)}</option>`).join('');

export const savedVerses = () => state.faith.bible.saved;
export const verseThemes = () => (state.faith.verseThemes ||= {});
export const prayersLib = () => (state.frame.prayersLib ||= []);
export const isSaved = label => savedVerses().includes(label);
export function toggleVerse(label, theme) {
  const list = savedVerses(), i = list.indexOf(label);
  if (i >= 0) { list.splice(i, 1); delete verseThemes()[label]; } else { list.push(label); if (theme) verseThemes()[label] = theme; }
  save(); return i < 0;
}
export async function verseText(label) {
  const r = parseRef(label); if (!r) return '';
  try { const bb = await getBible(); return passageText(bb, r).map(v => v.t).join(' '); } catch { return ''; }
}

const RULES = {
  declaration: 'Write ONE first-person declaration (one to three sentences) drawn straight from this passage, spoken over oneself or to God.',
  prayer: 'Write ONE short first-person prayer (three to five sentences) to God, drawn straight from this passage: thanks, surrender and a request.',
};
async function generate(kind, src) {
  const sample = await getSampler();
  if (!sample) throw { text: 'This works when the app is opened from its claude.ai link.' };
  const prompt = `You help a Christian in the AZR Coach app. ${RULES[kind]}
Style: bold, passionate, heartfelt and expressive, in the spirit of The Passion Translation, but in your own words (do not quote TPT). Vivid, worshipful language that stirs faith. No exclamation marks. Capitalise pronouns for God (He, Him, His, You, Your). Stay faithful to what the passage actually says in its context; never turn a promise made to one person or nation into a personal guarantee. No prosperity or word-faith language. Reply with only the ${kind}, no heading, no quotation marks, no reference.

${src.kind === 'verse' ? 'Passage' : src.kind === 'prayer' ? 'A prayer to turn into a declaration' : 'A declaration to turn into a prayer'}${src.ref ? ` (${src.ref})` : ''}:
${src.text}`;
  const r = await sample([{ role: 'user', content: prompt }], { cache: false });
  return (r.text || '').trim().replace(/^["“]|["”]$/g, '').replace(/!/g, '.');
}

// The make sheet: shows the source, generates, lets the person edit, pick a theme and save.
export function makeSheet(kind, src, onSaved) {
  const label = kind === 'declaration' ? '🗣 Declaration' : '🙏 Prayer';
  const s = sheet(`<p class="eyebrow">${label}${src.ref ? ` · from ${esc(src.ref)}` : ''}</p>
    <blockquote class="lib-src">${esc(src.text || '')}${src.ref ? `<cite>${refLink(src.ref)}</cite>` : ''}</blockquote>
    <div data-mk-out><p class="muted small lib-wait">Writing it with you…</p></div>`);
  generate(kind, src).then(text => {
    const out = s.querySelector('[data-mk-out]'); if (!out) return;
    out.innerHTML = `<label class="sr" for="mk-t">${label}</label><textarea id="mk-t" class="lib-t" rows="5">${esc(text)}</textarea>
      <div class="row gap"><label class="sr" for="mk-th">Theme</label><select id="mk-th" class="grow">${themeOpts(src.theme || guess(text))}</select></div>
      <div class="row gap wrap"><button class="btn primary grow" data-mk-save>Save to my ${kind === 'declaration' ? 'declarations' : 'prayers'}</button><button class="btn ghost" data-mk-again>↻ Another</button></div>
      <p class="muted small">Our own wording in a bold, expressive voice. Read the verse in its chapter, and change any word to make it yours.</p>`;
    // 30 Nov 2026: the box always shows the whole prayer or declaration, and grows as it is edited (never a scroll inside it).
    const ta = out.querySelector('#mk-t'), fit = () => { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 4) + 'px'; };
    ta.style.overflow = 'hidden'; ta.addEventListener('input', fit); fit(); requestAnimationFrame(fit); setTimeout(fit, 350); document.fonts?.ready?.then(fit);
    out.querySelector('[data-mk-again]').onclick = () => { closeSheet(); makeSheet(kind, src, onSaved); };
    out.querySelector('[data-mk-save]').onclick = () => {
      const t = out.querySelector('#mk-t').value.trim(), th = out.querySelector('#mk-th').value; if (!t) return;
      if (kind === 'declaration') { (state.frame.decls ||= []).push({ id: uid(), text: t.slice(0, 400), ref: src.ref || '', theme: th, date: todayKey(), from: src.kind }); }
      else prayersLib().push({ id: uid(), text: t.slice(0, 800), ref: src.ref || '', theme: th, date: todayKey(), from: src.kind });
      save(); closeSheet(); toast(kind === 'declaration' ? 'Added to My declarations' : 'Added to My prayers'); onSaved?.();
    };
  }).catch(err => { const out = s.querySelector('[data-mk-out]'); if (out) out.innerHTML = `<p class="small">${esc(err?.text || ERRORS[err?.code] || 'Couldn\'t write it just now. Try again in a moment.')}</p>`; });
}
let guess = () => 'mine';
export const setGuess = fn => { guess = fn; };

// The verse sheet: one verse (or passage) with its actions.
export async function verseSheet(label, onChange) {
  const text = await verseText(label), saved = isSaved(label);
  const s = sheet(`<p class="eyebrow">📖 ${esc(label)}</p><blockquote class="lib-src lib-verse">${esc(text)}<cite>KJV</cite></blockquote>
    <div class="lib-acts">
      <button class="lib-act ${saved ? 'on' : ''}" data-va="save"><i>${saved ? '★' : '☆'}</i>${saved ? 'Saved' : 'Save & highlight'}</button>
      <button class="lib-act" data-va="declaration"><i>🗣</i>Make a declaration</button>
      <button class="lib-act" data-va="prayer"><i>🙏</i>Make a prayer</button>
      <button class="lib-act" data-va="image"><i>🖼️</i>Wallpaper or card to share</button>
      <button class="lib-act" data-va="text"><i>📤</i>Share or copy as text</button>
      <button class="lib-act" data-va="journal"><i>📝</i>Journal on this verse</button>
      <button class="lib-act" data-va="study"><i>📚</i>Commentaries and sermons</button>
    </div>
    ${saved ? '' : `<div class="row gap lib-th"><label class="muted small" for="va-th">Theme</label><select id="va-th" class="grow">${themeOpts(guess(text))}</select></div>`}
    <p class="muted small"><a href="#/frame/declare" data-close-sheet>Open my library →</a></p>`);
  s.querySelector('[data-va="save"]').onclick = () => { const on = toggleVerse(label, s.querySelector('#va-th')?.value); toast(on ? `Saved ${label}` : 'Removed from saved'); closeSheet(); onChange?.(on); };
  s.querySelectorAll('[data-va="declaration"], [data-va="prayer"]').forEach(b => b.onclick = () => { closeSheet(); makeSheet(b.dataset.va, { kind: 'verse', text, ref: label, theme: verseThemes()[label] }); });
  s.querySelector('[data-va="image"]').onclick = () => imageSheet(label, text);
  s.querySelector('[data-va="text"]').onclick = async () => {
    const body = `“${text}”\n${label} (KJV)`;
    try { if (navigator.share) { await navigator.share({ text: body }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(body); toast('Copied. Paste it anywhere.'); return; } catch {}
    try { const dl = await window.claude?.use?.('downloads'); if (dl) { await dl.save({ filename: `${label.replace(/\W+/g, '-')}.txt`, data: body }); return; } } catch (e) { if (e?.code === 'declined') return; }
    sheet(`<p class="eyebrow">Copy this verse</p><textarea class="lib-t" rows="5" readonly>${esc(body)}</textarea><p class="muted small">Press and hold to select and copy.</p>`);
  };
  s.querySelector('[data-va="journal"]').onclick = () => journalSheet(label, text);
  s.querySelector('[data-va="study"]').onclick = () => studySheet(label, text);
}

// ---------- Journal on a verse ----------
function journalSheet(label, text) {
  const s = sheet(`<p class="eyebrow">📝 Journal · ${esc(label)}</p><blockquote class="lib-src">${esc(text)}</blockquote>
    <div class="lib-prompts">${['What stands out to me?', 'What does this show me about God?', 'What is He asking of me today?', 'My prayer in response'].map(q => `<button type="button" class="lib-chip" data-jq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <label class="sr" for="vj-t">Your journal entry</label><textarea id="vj-t" class="lib-t" rows="6" placeholder="Write freely…"></textarea>
    <button class="btn primary wide" data-vj-save>Save to my journal</button>`);
  const ta = s.querySelector('#vj-t');
  s.querySelectorAll('[data-jq]').forEach(b => b.onclick = () => { ta.value += (ta.value.trim() ? '\n\n' : '') + b.dataset.jq + '\n'; ta.focus(); });
  s.querySelector('[data-vj-save]').onclick = () => { const t = ta.value.trim(); if (!t) return toast('Write a line first');
    state.faith.journal.push({ id: uid(), date: todayKey(), kind: 'learning', text: `${label}\n${t}` }); save(); closeSheet(); toast('Saved to your journal (Faith › Journal)'); };
}

// ---------- Commentaries and sermons (trusted, external) ----------
function studySheet(label, text) {
  const r = parseRef(label); if (!r) return;
  const book = label.replace(/\s\d+(:.*)?$/, ''), v = r.v1 || 1, q = encodeURIComponent(label);
  const bh = book.toLowerCase().replace(/^song of solomon$/, 'songs').replace(/\s/g, '_');
  const ew = book.toLowerCase().replace(/^psalms$/, 'psalm').replace(/\s/g, '-');
  const links = [
    ['📜', 'Classic commentaries', 'Matthew Henry, Barnes, Ellicott and more, verse by verse', `https://biblehub.com/commentaries/${bh}/${r.c}-${v}.htm`],
    ['🔎', 'Enduring Word (David Guzik)', 'Clear, faithful commentary on the whole chapter', `https://enduringword.com/bible-commentary/${ew}-${r.c}/`],
    ['🎙️', 'Sermons and articles', 'Desiring God: sermons and articles on this passage', `https://www.desiringgod.org/search?q=${q}`],
    ['🎬', 'BibleProject', 'Short animated videos on the book and its themes', `https://bibleproject.com/search/?q=${encodeURIComponent(book)}`],
  ];
  sheet(`<p class="eyebrow">📚 Study · ${esc(label)}</p><blockquote class="lib-src">${esc(text)}</blockquote>
    <div class="lib-acts">${links.map(([e, t, d, u]) => `<a class="lib-act" href="${u}" target="_blank" rel="noopener"><i>${e}</i><span class="grow"><b>${t}</b><br><span class="muted small">${d}</span></span><span aria-hidden="true">↗</span></a>`).join('')}</div>
    <p class="muted small">These open trusted outside sites. Test everything by the Word (${refLink('Acts 17:11')}).</p>`);
}

// ---------- Verse wallpaper / card, share or save (17 Nov 2026: premium templates) ----------
// Four templates, three sizes: Square 1:1 (posts), Portrait 3:4 (feed), Story 9:16 (stories and phone wallpaper).
const TPL = [
  ['firmament', 'Firmament', ['#0B0D1F', '#1E1B4B']],
  ['parchment', 'Parchment', ['#F7F0E1', '#E6D8BC']],
  ['sunrise', 'Sunrise', ['#F2B27A', '#5B2C6F']],
  ['minimal', 'Minimal', ['#050505', '#151515']],
];
const SIZES = [['story', 'Story 9:16', 1080, 1920], ['portrait', 'Portrait 3:4', 1080, 1440], ['square', 'Square 1:1', 1080, 1080]];
let mark = null;
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647; // steady stars per verse
function wrapText(ctx, text, max) { const out = []; let line = ''; for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
function spaced(ctx, txt, x, y, sp) { const w = [...txt].reduce((a, c) => a + ctx.measureText(c).width + sp, -sp); let cx = x - w / 2; ctx.textAlign = 'left'; for (const c of txt) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + sp; } ctx.textAlign = 'center'; }
function draw(cv, text, label, tpl, size) {
  const [id] = TPL[tpl], [, , W, H] = SIZES[size]; cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), R = rnd([...label].reduce((a, c) => a + c.charCodeAt(0), 7) * 97);
  const dark = id !== 'parchment', ink = dark ? '#F6F1E6' : '#1D1A2E', gold = id === 'parchment' ? '#9A7A22' : id === 'sunrise' ? '#FFF6E0' : '#FFFFFF';
  // background
  let g;
  if (id === 'firmament') { g = ctx.createRadialGradient(W * .5, H * .3, 20, W * .5, H * .5, H * .9); g.addColorStop(0, '#2A2566'); g.addColorStop(.55, '#12133A'); g.addColorStop(1, '#07081A'); }
  else if (id === 'parchment') { g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#FBF5E8'); g.addColorStop(1, '#E9DCC0'); }
  else if (id === 'sunrise') { g = ctx.createLinearGradient(0, H, 0, 0); g.addColorStop(0, '#F6C08A'); g.addColorStop(.45, '#C46A7A'); g.addColorStop(1, '#3B1F55'); }
  else { g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0A0A0A'); g.addColorStop(1, '#000'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (id === 'firmament') {
    for (let i = 0; i < 220; i++) { const x = R() * W, y = R() * H, r = R() < .06 ? R() * 2.4 + 1.2 : R() * 1.2 + .3; ctx.globalAlpha = R() * .6 + .2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; const au = ctx.createRadialGradient(W * .5, H * .62, 10, W * .5, H * .62, W * .75); au.addColorStop(0, 'rgba(255, 255, 255,.22)'); au.addColorStop(1, 'rgba(255, 255, 255,0)'); ctx.fillStyle = au; ctx.fillRect(0, 0, W, H);
  }
  if (id === 'parchment') { for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(90,60,20,${R() * .05})`; ctx.fillRect(R() * W, R() * H, 1.5, 1.5); } const v = ctx.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, H * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(120,80,30,.18)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
  if (id === 'sunrise') { const sun = ctx.createRadialGradient(W * .5, H * .86, 10, W * .5, H * .86, W * .9); sun.addColorStop(0, 'rgba(255,240,200,.75)'); sun.addColorStop(.25, 'rgba(255,210,150,.25)'); sun.addColorStop(1, 'rgba(255,200,150,0)'); ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H); }
  // frame: an arch for firmament and sunrise, double rule for parchment, none for minimal
  const M = 70; ctx.strokeStyle = gold; ctx.lineWidth = 2;
  if (id === 'firmament' || id === 'sunrise') { const aw = W - M * 2, top = M + aw / 2; ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(M, H - M); ctx.lineTo(M, top); ctx.arc(W / 2, top, aw / 2, Math.PI, 0); ctx.lineTo(W - M, H - M); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = .25; ctx.beginPath(); ctx.moveTo(M + 16, H - M - 16); ctx.lineTo(M + 16, top); ctx.arc(W / 2, top, aw / 2 - 16, Math.PI, 0); ctx.lineTo(W - M - 16, H - M - 16); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1; }
  if (id === 'parchment') { ctx.globalAlpha = .6; ctx.strokeRect(M, M, W - M * 2, H - M * 2); ctx.globalAlpha = .3; ctx.strokeRect(M + 14, M + 14, W - M * 2 - 28, H - M * 2 - 28); ctx.globalAlpha = 1; }
  // verse
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const PAD = id === 'minimal' ? 130 : 160, room = H * (size === 0 ? .44 : size === 1 ? .5 : .46); let fs = size === 0 ? 84 : 76, lines;
  for (; fs >= 40; fs -= 3) { ctx.font = `italic ${fs}px "Instrument Serif", Georgia, serif`; lines = wrapText(ctx, text, W - PAD * 2); if (lines.length * fs * 1.24 <= room) break; }
  const lh = fs * 1.24, bh = lines.length * lh, cy = size === 0 ? H * .5 : size === 2 ? H * .47 : H * .52, y0 = cy - bh / 2 + fs * .8;
  // ornament above
  ctx.fillStyle = gold; ctx.font = `${Math.round(fs * .5)}px Georgia, serif`; ctx.fillText('✦', W / 2, y0 - fs * 1.35);
  ctx.fillStyle = ink; ctx.font = `italic ${fs}px "Instrument Serif", Georgia, serif`;
  if (dark) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18; }
  lines.forEach((l, i) => ctx.fillText((i === 0 ? '“' : '') + l + (i === lines.length - 1 ? '”' : ''), W / 2, y0 + i * lh));
  ctx.shadowBlur = 0;
  // reference with gold rules
  const ry = y0 + bh + fs * .55; ctx.fillStyle = gold; ctx.font = '500 30px "JetBrains Mono", ui-monospace, monospace';
  const ref = label.toUpperCase(); spaced(ctx, ref, W / 2, ry, 5);
  const rw = Math.min(W * .5, ctx.measureText(ref).width + ref.length * 5); ctx.globalAlpha = .6; ctx.fillRect(W / 2 - rw / 2 - 70, ry - 10, 50, 2); ctx.fillRect(W / 2 + rw / 2 + 20, ry - 10, 50, 2); ctx.globalAlpha = 1;
  // brand
  const by = size === 2 ? H - 38 : H - M - (id === 'parchment' ? 60 : 44), brandInk = id === 'sunrise' ? '#3B1F55' : ink;
  ctx.globalAlpha = .8; ctx.fillStyle = brandInk; ctx.font = '600 24px "Inter Tight", Inter, sans-serif'; spaced(ctx, 'AZARITES', W / 2, by, 10); ctx.globalAlpha = 1;
  if (size !== 2 && mark?.complete && mark.naturalWidth) { const mw = 44, mh = mw * mark.naturalHeight / mark.naturalWidth; if (!dark || id === 'sunrise') ctx.filter = 'invert(1)'; ctx.drawImage(mark, W / 2 - mw / 2, by - mh - 26, mw, mh); ctx.filter = 'none'; }
}
export const designerHTML = (label = '') => `<div class="dz" data-dz>
    <div class="dz-row" role="radiogroup" aria-label="Size">${SIZES.map(([, n], i) => `<button type="button" class="chip ${i === 0 ? 'on' : ''}" data-dz-size="${i}">${n}</button>`).join('')}</div>
    <div class="dz-row dz-tpls" role="radiogroup" aria-label="Design">${TPL.map(([, n, [a, b]], i) => `<button type="button" class="dz-tpl ${i === 0 ? 'on' : ''}" data-dz-tpl="${i}"><span style="background:linear-gradient(160deg,${a},${b})"></span>${n}</button>`).join('')}</div>
    <canvas class="lib-cv" aria-label="Preview"></canvas>
    <p class="muted small" data-dz-note hidden>Long passage: choose a single verse for the clearest image.</p>
    <div class="row gap wrap"><button class="btn primary grow" data-ishare>Share…</button><button class="btn" data-isave>Save image</button></div>
    <p class="muted small">Share opens your phone's share sheet: Instagram or WhatsApp stories, TikTok, Messages and more. Story size works as a phone wallpaper. On iPhone, press and hold the image to save it to Photos.</p></div>`;
export function mountDesigner(box, label, text) {
  let tpl = 0, size = 0; const cv = box.querySelector('canvas'), long = text.length > 360;
  box.querySelector('[data-dz-note]').hidden = !long;
  const t = long ? text.slice(0, 360).replace(/\s\S*$/, '') + '…' : text, redraw = () => draw(cv, t, label, tpl, size);
  mark ||= Object.assign(new Image(), { src: 'img/azarites-mark.png' }); mark.addEventListener('load', redraw, { once: true });
  document.fonts?.load('italic 60px "Instrument Serif"').then(redraw, redraw); redraw();
  box.querySelectorAll('[data-dz-size]').forEach(b => b.onclick = () => { size = +b.dataset.dzSize; box.querySelectorAll('[data-dz-size]').forEach(x => x.classList.toggle('on', x === b)); redraw(); });
  box.querySelectorAll('[data-dz-tpl]').forEach(b => b.onclick = () => { tpl = +b.dataset.dzTpl; box.querySelectorAll('[data-dz-tpl]').forEach(x => x.classList.toggle('on', x === b)); redraw(); });
  const name = () => `azarites-${label.replace(/\W+/g, '-').toLowerCase()}-${SIZES[size][0]}.png`;
  const blob = () => new Promise(res => cv.toBlob(res, 'image/png'));
  // 18 Nov 2026: inside claude.ai the page runs in a sandboxed frame where the phone's share sheet and plain downloads
  // are blocked, so saves go through the platform's downloads capability (on the Claude iPhone app that IS the share
  // sheet). Outside claude.ai, the Web Share API and an ordinary download are used.
  const viaPlatform = async b => {
    try { const dl = await window.claude?.use?.('downloads'); if (!dl) return false; await dl.save({ filename: name(), data: b }); toast('Saved. Post it from your Photos or Files.'); return true; }
    catch (e) { if (e?.code === 'declined') return true; if (e?.code === 'rate_limited') { toast('One moment, then try again'); return true; } return false; }
  };
  const viaAnchor = b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name(); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); toast('Image saved'); };
  const showHold = () => { const img = document.createElement('img'); img.src = cv.toDataURL('image/png'); img.className = 'lib-cv'; img.alt = label; cv.replaceWith(img); toast('Press and hold the image to save or share it'); };
  const saveIt = async () => { const b = await blob(); if (!b) return toast('Couldn\'t make the image'); if (await viaPlatform(b)) return; try { viaAnchor(b); } catch { showHold(); } };
  box.querySelector('[data-isave]').onclick = saveIt;
  box.querySelector('[data-ishare]').onclick = async () => {
    const b = await blob(); if (!b) return toast('Couldn\'t make the image');
    try { const file = new File([b], name(), { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: label, text: `${label} (KJV)` }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    if (await viaPlatform(b)) return;
    showHold();
  };
}
function imageSheet(label, text) {
  const s = sheet(`<p class="eyebrow">🖼️ ${esc(label)}</p>${designerHTML(label)}`);
  mountDesigner(s.querySelector('[data-dz]'), label, text);
}
