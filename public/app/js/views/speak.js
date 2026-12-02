// Faith → Declare and Pray (30 Nov 2026, Aziel: "tabs for daily prayers and declarations to speak aloud in faith").
// Words to say with your own voice, set large and line by line. The declaration is the day's own line from the
// reading plan (our words, held to its passage). The daily prayer is the one Jesus taught (Matthew 6:9–13, KJV,
// word for word from the in-app Bible), with the weekday's P·R·A·Y focus. Speaking them earns nothing: they are
// a way of agreeing with God about what is already true in Christ.
import { state, save, todayKey } from '../store.js';
import { getSampler } from '../ai.js';
import { esc, refLink, toast, sheet, closeSheet } from '../ui.js';
import { DAILY, FOCUS } from '../data/faith.js';
import { planToday, practiceDone, setPractice, setStep } from '../progress.js';
import { prayersLib, verseText } from '../library.js';
import { isOn } from '../modules.js';
import { THEMES, guessTheme } from './declare.js';
import { rerender } from '../app.js';

// Break a line into phrases a person can breathe between.
const phrases = t => t.split(/(?<=[.!?:;])\s+/).flatMap(s => s.length > 46 ? s.split(/(?<=,)\s+/) : [s]).filter(Boolean);
const lines = (t, cls = '') => `<p class="speak-lines ${cls}">${phrases(t).map((l, i) => `<span style="--i:${i}">${esc(l)}</span>`).join('')}</p>`;

function todayLine() {
  const p = planToday();
  if (!p.finished && p.reading) return { ref: p.reading[0], text: p.reading[2], from: `${p.plan.title} · Day ${p.idx + 1}` };
  const d = Math.floor(Date.parse(todayKey()) / 864e5), [ref, text] = DAILY[((d % DAILY.length) + DAILY.length) % DAILY.length];
  return { ref, text, from: 'Verse for today' };
}
// The declarations from the days already read in this plan, newest first (up to six), for speaking again.
function earlier() {
  const p = planToday(), prog = state.faith.progress[p.id] || {};
  return Object.keys(prog).map(Number).filter(i => i !== p.idx && p.plan.days[i]).sort((a, b) => b - a).slice(0, 6).map(i => p.plan.days[i]);
}

export function declareTab() {
  const t = todayLine(), old = earlier();
  return `<section class="card speak-card"><p class="eyebrow">Today's declaration · ${esc(t.from)}</p>
      ${lines(t.text)}
      <p class="speak-ref">${refLink(t.ref)}</p>
      <p class="muted small">Read the passage first, then say this aloud, slowly, to God. Stand if you can.</p>
      <a class="btn ghost" href="#/faith">Open today's reading</a></section>
    ${freshSection('decl')}
    ${old.length ? `<section class="card"><p class="eyebrow">From the days you have read</p>
      <ul class="speak-list">${old.map(d => `<li><span>${esc(d[2])}</span><small>${refLink(d[0])}</small></li>`).join('')}</ul></section>` : ''}
    ${isOn('frame.library') ? '<a class="mod-more" href="#/frame/declare">My declarations <span>Frame</span></a>' : ''}
    <p class="muted small note">These are our own words in a first-person voice, each held to its passage. They are not Scripture; the verse is. Saying them does not earn God's nearness: in Christ you already have it.</p>`;
}

const OUR_FATHER = ['Our Father which art in heaven,', 'Hallowed be thy name.', 'Thy kingdom come.', 'Thy will be done in earth, as it is in heaven.', 'Give us this day our daily bread.',
  'And forgive us our debts, as we forgive our debtors.', 'And lead us not into temptation, but deliver us from evil:', 'For thine is the kingdom, and the power, and the glory, for ever.', 'Amen.'];

// Every prayer in one list, grouped by what it is about (30 Nov 2026, Aziel): the fresh ones waiting to be prayed
// and the ones the person has saved. The category comes from the saved theme, or from the prayer's own words.
function prayerGroups() {
  const all = [...cards('pray').map(c => ({ ...c, fresh: true, theme: guessTheme(c.text) })), ...prayersLib().slice().reverse().map(p => ({ ...p, theme: p.theme || guessTheme(p.text) }))];
  if (!all.length) return '';
  const order = [...THEMES.map(t => [t[0], t[1], t[2]]), ['mine', '🙏', 'Other prayers']];
  const groups = order.map(([id, e, name]) => [e, name, all.filter(p => (THEMES.some(t => t[0] === p.theme) ? p.theme : 'mine') === id)]).filter(g => g[2].length);
  return `<section class="card"><p class="eyebrow">Prayers · ${all.length}</p>
    ${groups.map(([e, name, list], gi) => `<details class="pray-group" ${gi === 0 ? 'open' : ''}><summary><span aria-hidden="true">${e}</span> ${esc(name)} <small>${list.length}</small></summary>
      <ul class="speak-list">${list.map(p => `<li><span>${esc(p.text)}</span><small>${p.ref ? refLink(p.ref) : ''}${p.fresh ? ' · fresh, not yet prayed' : ' · saved'}</small></li>`).join('')}</ul></details>`).join('')}</section>`;
}

export function prayTab() {
  const f = FOCUS[new Date().getDay()], done = practiceDone('prayer');
  return `<section class="card speak-card"><p class="eyebrow">Today's prayer · the prayer Jesus taught</p>
      <p class="speak-lines">${OUR_FATHER.map((l, i) => `<span style="--i:${i}">${l}</span>`).join('')}</p>
      <p class="speak-ref"><a class="ref" href="#/faith/read/39/6/9/13">Matthew 6:9–13</a>, KJV</p>
      <button class="btn ${done ? 'ghost' : 'primary'} wide" data-speak-amen>${done ? 'Prayed today ✓' : 'Amen'}</button></section>
    ${freshSection('pray')}
    <section class="card"><p class="eyebrow">Then in your own words · ${esc(f.title)}</p>
      <ul class="speak-list">${['p', 'r', 'a', 'y'].map(k => `<li><b>${f[k][0]}</b><span>${esc(f[k][1])}</span></li>`).join('')}</ul></section>
    ${prayerGroups()}
    <p class="muted small note">"After this manner therefore pray ye" (Matthew 6:9, KJV). A pattern Jesus gave His disciples, prayed to the Father, never a formula to repeat for its own sake (Matthew 6:7).</p>`;
}

// ---------- the deck: seven declarations and seven prayers ready each day (30 Nov 2026, Aziel) ----------
// Written by the page's AI from the reading plan's passages and the daily verses. A card stays in the deck until it
// has been spoken; each new day the deck is topped back up to seven. They are our words in a bold first-person voice,
// never Scripture, and no one has checked them: the player and the tabs say so. Off claude.ai (no AI) the deck falls
// back to the written lines and the prayer Jesus taught.
const FULL = 7;
const KIND = { decl: ['declaration', 'Declare'], pray: ['prayer', 'Pray'] };
const ASK = {
  decl: 'For EACH passage below, write ONE short, punchy first-person declaration (one sentence, or two very short ones; 22 words at most) spoken straight to God ("You", "Your"), drawn from that passage.',
  pray: 'For EACH passage below, write ONE short, punchy first-person prayer to God (two or three brief sentences; 35 words at most) drawn from that passage: one line of thanks or surrender and one clear request for today. Plain, strong words; no filler. End each with Amen.',
};
// STYLE: raise this when the writing instructions change, so cards written the old way are replaced with fresh ones.
const STYLE = 2; // 2 = shorter and punchier (30 Nov 2026)
const deck = () => { const f = state.faith; f.speak ||= {}; f.speak.decl ||= []; f.speak.pray ||= []; f.speak.gen ||= {};
  if (f.speak.style !== STYLE) { f.speak.decl = []; f.speak.pray = []; f.speak.gen = {}; f.speak.style = STYLE; }
  return f.speak; };
const cards = k => deck()[k];
let busy = {}, tried = {};
// The next passages to write from: the reading plan from today's day onward, then the daily verses.
function sources(n, skip) {
  const p = planToday(), out = [], seen = new Set(skip);
  const add = ref => { if (ref && !seen.has(ref) && out.length < n) { seen.add(ref); out.push(ref); } };
  if (!p.finished) for (let i = p.idx; i < p.plan.days.length; i++) add(p.plan.days[i][0]);
  const d = Math.floor(Date.parse(todayKey()) / 864e5);
  for (let i = 0; i < DAILY.length; i++) add(DAILY[(((d + i) % DAILY.length) + DAILY.length) % DAILY.length][0]);
  if (out.length < n) for (const dd of p.plan.days) { if (out.length >= n) break; if (!out.includes(dd[0])) out.push(dd[0]); }
  return out;
}
// The written lines, used when the AI is not available, so the buttons always have something true to speak.
function written(k) {
  if (k === 'pray') return [{ id: 'our-father', text: OUR_FATHER.join(' '), ref: 'Matthew 6:9-13', fixed: true }];
  const t = todayLine(), d = Math.floor(Date.parse(todayKey()) / 864e5), out = [{ id: 'w0', text: t.text, ref: t.ref, fixed: true }];
  for (let i = 1; out.length < FULL && i < DAILY.length; i++) { const [ref, text] = DAILY[(((d + i) % DAILY.length) + DAILY.length) % DAILY.length]; if (ref !== t.ref) out.push({ id: 'w' + i, text, ref, fixed: true }); }
  return out;
}
export const ready = k => cards(k).length ? cards(k) : written(k);

async function topUp(k) {
  const s = deck(), need = FULL - s[k].length;
  if (need <= 0 || busy[k]) return;
  if (s.gen[k] === todayKey() && s[k].length) return; // already topped up today; unspoken cards are kept
  if (tried[k]) return;
  busy[k] = true; tried[k] = true;
  try {
    const sample = await getSampler(); if (!sample) return;
    const refs = sources(need, s[k].map(c => c.ref)), texts = await Promise.all(refs.map(r => verseText(r)));
    const prompt = `You help a Christian in the AZR Coach app. ${ASK[k]}
Style: short and punchy, bold, passionate and heartfelt, in the spirit of The Passion Translation, but in your own words (do not quote TPT or any Bible translation). Strong verbs, vivid pictures, intimate address; every word earns its place. Worshipful language that points to Christ, not to the person speaking. No exclamation marks. Capitalise pronouns for God (He, Him, His, You, Your). Use the name YHWH only when that passage is from the Old Testament and names the LORD; otherwise say Father, Jesus or Lord as the passage does. Stay faithful to what each passage actually says in its context; never turn a promise made to one person or nation into a personal guarantee; never promise success, health or wealth. No prosperity or word-faith language: speaking these earns nothing, it agrees with what God has already said.
Reply with exactly ${refs.length} ${KIND[k][0]}s in the same order as the passages, separated by a line containing only ---. No headings, numbers, quotation marks or references.

${refs.map((r, i) => `Passage ${i + 1} (${r}):\n${(texts[i] || '').slice(0, 600) || '(use the passage as you know it, in its context)'}`).join('\n\n')}`;
    const r = await sample([{ role: 'user', content: prompt }], { cache: false });
    const out = (r.text || '').split(/\n\s*-{3,}\s*\n/).map(x => x.trim().replace(/^["“]|["”]$/g, '').replace(/^\d+[.)]\s*/, '').replace(/!/g, '.')).filter(Boolean);
    out.slice(0, refs.length).forEach((text, i) => s[k].push({ id: Math.random().toString(36).slice(2, 9), text: text.slice(0, 700), ref: refs[i], at: todayKey() }));
    if (out.length) { s.gen[k] = todayKey(); save(); }
  } catch {} finally { busy[k] = false; }
  if (document.querySelector('[data-speak-play]') || document.querySelector('[data-deck]')) rerender();
}

// The player: one card at a time, phrase by phrase. "Spoken" takes the card out of the deck; closing keeps the rest.
function speakMode(k) {
  const list = ready(k).slice(); if (!list.length) return; let i = 0, n = 0;
  const done = () => { closeSheet(); if (n) { if (k === 'pray') setPractice('prayer', true); else setStep('frame', true); save(); toast('Amen.'); } rerender(); };
  const draw = s => { const c = list[i];
    s.innerHTML = `<button class="sheet-x" type="button" aria-label="Close">×</button><div class="dm">
      <p class="eyebrow">${KIND[k][1]} · ${i + 1} of ${list.length}</p>
      ${lines(c.text, 'play')}<p class="dm-r">${refLink(c.ref)}</p>
      <p class="muted small">${c.fixed ? 'Say it slowly, out loud, to God.' : 'Written by AI from the passage, in our own words. Not Scripture: weigh it against the passage, then say it slowly, out loud, to God.'}</p>
      <div class="row gap"><button class="btn ghost" data-dm-skip>${i === list.length - 1 ? 'Close' : 'Keep for later →'}</button><button class="btn primary grow" data-dm-next>${i === list.length - 1 ? 'Spoken · Amen ✓' : 'Spoken ✓'}</button></div></div>`;
    s.querySelector('.sheet-x').onclick = done;
    const step = () => { if (i === list.length - 1) done(); else { i++; draw(s); } };
    s.querySelector('[data-dm-skip]').onclick = step;
    s.querySelector('[data-dm-next]').onclick = () => { n++; if (!c.fixed) { const d = deck(); d[k] = d[k].filter(x => x.id !== c.id); save(); } step(); };
  };
  const s = sheet(''); s.classList.add('dm-sheet'); draw(s);
}

// Two play buttons, for Home and Frame's Today.
export function speakBar() {
  const n = k => ready(k).length;
  return `<section class="card speak-bar"><p class="eyebrow">Speak today</p>
    <div class="row gap"><button type="button" class="btn primary grow" data-speak-play="decl">Declare ▶ <small>${n('decl')}</small></button><button type="button" class="btn primary grow" data-speak-play="pray">Pray ▶ <small>${n('pray')}</small></button></div>
    <p class="muted small">Words to say aloud to God, fresh each day. A card stays until you have spoken it.</p></section>`;
}
export function mountSpeakBar(root) {
  if (!root.querySelector('[data-speak-play]') && !root.querySelector('[data-deck]')) return;
  root.querySelectorAll('[data-speak-play]').forEach(b => b.addEventListener('click', () => speakMode(b.dataset.speakPlay)));
  root.querySelectorAll('[data-deck-again]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.deckAgain, d = deck(); d[k] = []; delete d.gen[k]; tried[k] = false; save(); rerender(); }));
  topUp('decl'); topUp('pray');
}
// The deck shown on Faith's Declare and Pray tabs.
function freshSection(k) {
  const list = cards(k);
  return `<section class="card speak-card" data-deck="${k}"><p class="eyebrow">${list.length ? `${list.length} ready to ${k === 'pray' ? 'pray' : 'declare'}` : 'Fresh for today'}</p>
    ${list.length ? `<button type="button" class="btn primary wide" data-speak-play="${k}">${KIND[k][1]} ▶</button>${list.slice(0, 3).map(c => `<div class="speak-fresh">${lines(c.text, 'sm')}<p class="speak-ref">${refLink(c.ref)}</p></div>`).join('')}
      ${list.length > 3 ? `<p class="muted small">and ${list.length - 3} more in the player.</p>` : ''}<button type="button" class="link small" data-deck-again="${k}">↻ Fresh ones</button>`
      : '<p class="muted small">Seven fresh ones are written each day when the app is opened from its claude.ai link. Until then the buttons use the written lines.</p>'}
    <p class="muted small">Written by AI from each passage, in our own words. They are not Scripture and no one has checked them: weigh each against its passage before you speak it. A card stays until you have spoken it.</p></section>`;
}

export function mountSpeak(root) {
  mountSpeakBar(root);
  root.querySelector('[data-speak-amen]')?.addEventListener('click', () => { const on = !practiceDone('prayer'); setPractice('prayer', on); if (on) toast('Amen.'); save(); rerender(); });
}
