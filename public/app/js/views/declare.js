// My Declarations (17 Nov 2026): a client's own declarations, kept in themes, with a starter library and a
// one-at-a-time "Declare" mode. Themes come from the most common topics in Christian declaration and
// "who I am in Christ" lists (identity, God's love, fear, peace, purpose, strength, provision, freedom,
// the mind, hope, family, self-control). Starter lines are drafts for Sefiel's check: each is drawn from a passage
// addressed to believers, read in context; no promises lifted from one person or nation, no word-faith language.
import { state, save, todayKey, uid } from '../store.js';
import { esc, refLink, toast, sheet, closeSheet, confirmBox } from '../ui.js';
import { rerender } from '../app.js';
import { setThemes, setGuess, makeSheet, verseSheet, savedVerses, verseThemes, prayersLib, verseText, toggleVerse, isSaved } from '../library.js';

export const THEMES = [
  ['identity', '👑', 'Identity', [
    ['I have been received by Jesus and given the right to be called a child of God. I belong to Him.', 'John 1:12'],
    ['I am a brand-new creation in Christ. The old me is gone; everything has been made new.', '2 Corinthians 5:17'],
    ['I am chosen, royal and set apart, God\'s own treasure, called out of darkness into His marvellous light.', '1 Peter 2:9'],
  ]],
  ['love', '❤️', 'God\'s love', [
    ['Nothing, not death, not life, not anything in all creation, can ever pull me away from the love of God in Christ Jesus.', 'Romans 8:38-39'],
    ['While I was still lost in sin, Christ died for me. That is how fiercely God loves me.', 'Romans 5:8'],
    ['Look at the lavish love the Father has poured over me: I am called His child, and that is who I am.', '1 John 3:1'],
  ]],
  ['courage', '🦁', 'Courage', [
    ['Fear does not own me. God has filled me with His Spirit of power, of love and of a sound, steady mind.', '2 Timothy 1:7'],
    ['YHWH is my light and my rescue. So whom shall I fear? He is the stronghold of my life.', 'Psalm 27:1'],
    ['The Lord is my helper and He is right here. I will not be afraid. What can anyone do to me?', 'Hebrews 13:6'],
  ]],
  ['peace', '🕊️', 'Peace', [
    ['I won\'t be pulled into worry. I bring everything to God with thanks, and His peace, beyond understanding, stands guard over my heart and mind.', 'Philippians 4:6-7'],
    ['Jesus has given me His own peace, not the world\'s. My heart will not be shaken or afraid.', 'John 14:27'],
    ['I throw every care, every weight, onto Him, because He tenderly cares for me.', '1 Peter 5:7'],
  ]],
  ['purpose', '🧭', 'Purpose', [
    ['I am God\'s masterpiece, crafted in Christ Jesus for the good works He prepared for me long ago.', 'Ephesians 2:10'],
    ['I love God, and He is weaving every detail of my life together for good, according to His purpose.', 'Romans 8:28'],
    ['Whatever I put my hands to today, I give it my whole heart, because I do it for the Lord.', 'Colossians 3:23'],
  ]],
  ['strength', '💪', 'Strength', [
    ['I can face anything, in plenty or in need, through Christ who pours His strength into me.', 'Philippians 4:13'],
    ['His grace is more than enough for me. In my weakness His power rests on me and shines at its brightest.', '2 Corinthians 12:9'],
    ['As I wait on YHWH, He renews my strength. I will rise up on wings like eagles, run and not grow weary.', 'Isaiah 40:31'],
  ]],
  ['provision', '🍞', 'Provision', [
    ['YHWH is my Shepherd, my best friend and guide. I lack nothing that I truly need.', 'Psalm 23:1'],
    ['I seek His kingdom first, above everything, and I trust my Father to provide all I need.', 'Matthew 6:33'],
    ['My God will meet every need I have from the glorious riches poured out in Christ Jesus.', 'Philippians 4:19'],
  ]],
  ['freedom', '🔓', 'Freedom', [
    ['There is no condemnation over me, none at all, because I am joined to Christ Jesus.', 'Romans 8:1'],
    ['When I bring my sin into the light, He is faithful and just to forgive me and wash me completely clean.', '1 John 1:9'],
    ['Christ has set me truly free. I stand firm, and I will never again bow to the chains of slavery.', 'Galatians 5:1'],
  ]],
  ['mind', '🧠', 'Mind', [
    ['I refuse to be squeezed into this world\'s mould. God is transforming me from the inside out as He renews my mind.', 'Romans 12:2'],
    ['I capture every thought that rises up against the knowledge of God and bring it to bow before Christ.', '2 Corinthians 10:5'],
    ['When I need wisdom, I ask my generous Father, and He gives it freely, without finding fault.', 'James 1:5'],
  ]],
  ['hope', '🌅', 'Hope & future', [
    ['The One who began this good work in me will not stop. He will keep at it until it is finished on the day of Christ.', 'Philippians 1:6'],
    ['The God of hope floods me with joy and peace as I trust Him, until I overflow with hope by the Spirit\'s power.', 'Romans 15:13'],
    ['I have been born again into a living hope, with an inheritance that can never fade, kept safe in heaven for me.', '1 Peter 1:3-4'],
  ]],
  ['family', '🏡', 'Family & people', [
    ['I have made my choice: as for me and my house, we will serve YHWH.', 'Joshua 24:15'],
    ['I choose to forgive, freely and fully, just as the Lord has forgiven me.', 'Colossians 3:13'],
    ['I love my brothers and sisters with true devotion, and I race to honour them above myself.', 'Romans 12:10'],
  ]],
  ['choices', '⚖️', 'Choices & self-control', [
    ['God is faithful. He will not let me be tested beyond what I can bear, and He always makes a way out.', '1 Corinthians 10:13'],
    ['I walk in step with the Holy Spirit, and I will not give in to the cravings of the flesh.', 'Galatians 5:16'],
    ['The Holy Spirit is growing His fruit in me: love, joy, peace, patience, and strong self-control.', 'Galatians 5:22-23'],
  ]],
];
const T = id => THEMES.find(t => t[0] === id) || ['mine', '✍️', 'My own', []];
export const decls = () => (state.frame.decls ||= []);
const has = text => decls().some(d => d.text.trim().toLowerCase() === text.trim().toLowerCase());

// Best-guess theme for a declaration that arrives from the AI answer.
const KEYS = { identity: /child|son|daughter|chosen|new creation|belong|who i am/i, love: /lov/i, courage: /fear|afraid|courage|bold/i, peace: /peace|anxi|worr|rest/i,
  purpose: /purpose|calling|work|plan/i, strength: /strength|strong|weak|power/i, provision: /provid|need|supply|shepherd/i, freedom: /free|condemn|forgiv|shame|guilt/i,
  mind: /mind|thought|wisdom/i, hope: /hope|future|complete|joy/i, family: /family|house|wife|husband|brother|friend/i, choices: /tempt|self-control|choose|flesh/i };
export const guessTheme = t => Object.entries(KEYS).find(([, re]) => re.test(t))?.[0] || 'mine';
export function addDecl(text, ref = '', theme = guessTheme(text)) {
  text = text.trim(); if (!text || has(text)) return false;
  decls().push({ id: uid(), text: text.slice(0, 300), ref: ref.trim().slice(0, 60), theme, date: todayKey() }); save(); return true;
}

let open = null; // theme filter in "My library"
let seg = 'decl'; // which part of the library is showing
setThemes(THEMES); setGuess(t => guessTheme(t));
export function declareTab() {
  const mine = decls(), shown = open ? mine.filter(d => d.theme === open) : mine;
  const vth = verseThemes(), pl = prayersLib();
  const count = id => mine.filter(d => d.theme === id).length + savedVerses().filter(v => (vth[v] || 'mine') === id).length + pl.filter(x => x.theme === id).length;
  const allN = mine.length + savedVerses().length + pl.length;
  return `<section class="card dc-hero"><p class="eyebrow">My library 📚</p><p class="h3">Verses, declarations and prayers, all linked.</p>
      <p class="muted small">Save a verse, turn it into a declaration or a prayer, and keep them together in themes. Tap any verse in the Bible to start.</p>
      <div class="lib-seg" role="tablist">${[['decl', '🗣', 'Declarations', mine.length], ['verses', '📖', 'Verses', savedVerses().length], ['prayers', '🙏', 'Prayers', pl.length]].map(([k, e, n, c]) => `<button type="button" role="tab" class="lib-sg ${seg === k ? 'on' : ''}" data-seg="${k}" aria-selected="${seg === k}"><span>${e}</span>${n}<i>${c}</i></button>`).join('')}</div>
      <div class="dc-themes">${[['', '✨', 'All', null], ...THEMES, ['mine', '✍️', 'My own']].map(([id, e, n]) => { const c = id ? count(id) : allN; return `<button type="button" class="dc-theme ${(open || '') === id ? 'on' : ''}" data-dc-theme="${id}"><span class="dc-e">${e}</span><span class="dc-n">${n}</span>${c ? `<i>${c}</i>` : ''}</button>`; }).join('')}</div>
    </section>
    ${seg === 'verses' ? versesSeg() : seg === 'prayers' ? prayersSeg() : declSeg()}`;
}
function declSeg() {
  const mine = decls(), shown = open ? mine.filter(d => d.theme === open) : mine;
  return `    <section class="card"><div class="row between"><p class="eyebrow">${open ? `${T(open)[1]} ${esc(T(open)[2])}` : 'All my declarations'} · ${shown.length}</p>${shown.length ? '<button class="btn small primary" data-dc-go>Declare ▶</button>' : ''}</div>
      ${shown.length ? `<ul class="dc-list">${shown.slice().reverse().map(d => `<li class="dc-item"><span class="dc-ie" aria-hidden="true">${T(d.theme)[1]}</span><span class="grow"><span class="dc-t">${esc(d.text)}</span>${d.ref ? `<span class="dc-r">${refLink(d.ref)}</span>` : ''}<span class="lib-mini"><button class="lib-chip" data-dmake="${d.id}">🙏 Make a prayer</button></span></span><button class="link small" data-dc-del="${d.id}" aria-label="Remove">×</button></li>`).join('')}</ul>`
        : `<p class="muted small">${open ? 'None in this theme yet. Add one below, or pick from the starters.' : 'Nothing here yet. Add your own below, pick from the starters, or tap "Add to My declarations" on a Transform answer.'}</p>`}
      <form class="stack dc-add" data-dc-add><p class="dc-gh">✍️ Write your own</p><label class="sr" for="dc-text">A declaration</label>
        <textarea id="dc-text" rows="2" maxlength="300" placeholder="e.g. I am loved by God before I do anything."></textarea>
        <div class="row gap"><label class="sr" for="dc-ref">Bible verse it comes from (optional)</label><input id="dc-ref" class="grow" maxlength="60" placeholder="Verse it comes from (optional), e.g. Romans 8:1">
        <label class="sr" for="dc-th">Theme</label><select id="dc-th">${[...THEMES, ['mine', '✍️', 'My own']].map(([id, e, n]) => `<option value="${id}" ${id === (open || 'mine') ? 'selected' : ''}>${e} ${esc(n)}</option>`).join('')}</select></div>
        <button class="btn">Add declaration</button></form></section>
    <section class="card"><p class="eyebrow">Starters${open && open !== 'mine' ? ` · ${esc(T(open)[2])}` : ''}</p><p class="muted small">Bold, heartfelt words drawn from each passage (our own wording, a draft for Sefiel to check). Read each verse in its chapter. Tap + to keep one.</p>
      ${(open && open !== 'mine' ? [T(open)] : THEMES).map(([id, e, n, lines]) => `<div class="dc-group"><p class="dc-gh">${e} ${esc(n)}</p><ul class="dc-list">${lines.map(([t, r]) => `<li class="dc-item"><span class="grow"><span class="dc-t">${esc(t)}</span><span class="dc-r">${refLink(r)}</span></span>${has(t) ? '<span class="dc-kept" aria-label="Kept">✓</span>' : `<button class="dc-plus" data-dc-keep="${id}|${esc(r)}|${esc(t)}" aria-label="Keep">+</button>`}</li>`).join('')}</ul></div>`).join('')}
    </section>`;
}

function versesSeg() {
  const vth = verseThemes(), mine = savedVerses().filter(v => !open || (vth[v] || 'mine') === open).slice().reverse();
  const starters = (open && open !== 'mine' ? [T(open)] : THEMES).flatMap(([id, e, n, lines]) => lines.map(([, r]) => [id, e, r]));
  const row = (label, e, th) => `<li class="dc-item lib-v" data-vrow="${esc(label)}"><span class="dc-ie" aria-hidden="true">${e}</span><span class="grow"><span class="dc-r">${refLink(label)}</span><span class="dc-t" data-vtext="${esc(label)}">…</span>
      <span class="lib-mini"><button class="lib-chip" data-vmake="declaration|${esc(label)}">🗣 Declaration</button><button class="lib-chip" data-vmake="prayer|${esc(label)}">🙏 Prayer</button>${isSaved(label) ? `<button class="lib-chip" data-vsave="${esc(label)}">★ Saved</button>` : `<button class="lib-chip" data-vsave="${esc(label)}|${th}">☆ Save</button>`}</span></span></li>`;
  return `<section class="card"><p class="eyebrow">${open ? `${T(open)[1]} ${esc(T(open)[2])} · ` : ''}My verses · ${mine.length}</p>
      ${mine.length ? `<ul class="dc-list">${mine.map(l => row(l, T(vth[l] || 'mine')[1], vth[l] || 'mine')).join('')}</ul>` : '<p class="muted small">No saved verses here yet. Tap any verse in the Bible (Faith › Bible) or in a verse pop-up to save it, or save one from the library below.</p>'}</section>
    <section class="card"><p class="eyebrow">AZR Library · verses${open && open !== 'mine' ? ` · ${esc(T(open)[2])}` : ''}</p><p class="muted small">The verses behind the starter declarations, by theme (KJV).</p>
      <ul class="dc-list">${starters.filter(([, , r]) => !mine.includes(r)).map(([id, e, r]) => row(r, e, id)).join('')}</ul></section>`;
}
function prayersSeg() {
  const list = prayersLib().filter(x => !open || x.theme === open).slice().reverse();
  return `<section class="card"><p class="eyebrow">${open ? `${T(open)[1]} ${esc(T(open)[2])} · ` : ''}My prayers · ${list.length}</p>
    ${list.length ? `<ul class="dc-list">${list.map(x => `<li class="dc-item"><span class="dc-ie" aria-hidden="true">${T(x.theme)[1]}</span><span class="grow"><span class="dc-t">${esc(x.text)}</span>${x.ref ? `<span class="dc-r">${refLink(x.ref)}</span>` : ''}
      <span class="lib-mini"><button class="lib-chip" data-pmake="${x.id}">🗣 Make a declaration</button></span></span><button class="link small" data-pdel="${x.id}" aria-label="Remove">×</button></li>`).join('')}</ul>`
      : '<p class="muted small">No prayers yet. Turn a verse or a declaration into a prayer with 🙏, and it lands here.</p>'}</section>`;
}
function declareMode(list) {
  let i = 0;
  const draw = s => { const d = list[i];
    s.innerHTML = `<button class="sheet-x" type="button" aria-label="Close">×</button><div class="dm">
      <p class="eyebrow">${T(d.theme)[1]} ${esc(T(d.theme)[2])} · ${i + 1} of ${list.length}</p>
      <blockquote class="dm-t">${esc(d.text)}</blockquote>${d.ref ? `<p class="dm-r">${refLink(d.ref)}</p>` : ''}
      <p class="muted small">Read it slowly, out loud. Then once more.</p>
      <div class="row gap"><button class="btn ghost" data-dm-prev ${i ? '' : 'disabled'}>←</button><button class="btn primary grow" data-dm-next>${i === list.length - 1 ? 'Amen ✓' : 'Next →'}</button></div></div>`;
    s.querySelector('.sheet-x').onclick = closeSheet;
    s.querySelector('[data-dm-prev]').onclick = () => { i = Math.max(0, i - 1); draw(s); };
    s.querySelector('[data-dm-next]').onclick = () => { if (i === list.length - 1) { closeSheet(); toast('Amen.'); } else { i++; draw(s); } };
  };
  const s = sheet(''); s.classList.add('dm-sheet'); draw(s);
}

export function mountDeclare(root) {
  root.querySelectorAll('[data-seg]').forEach(b => b.addEventListener('click', () => { seg = b.dataset.seg; rerender(); }));
  root.querySelectorAll('[data-vtext]').forEach(async el => { el.textContent = (await verseText(el.dataset.vtext)) || ''; });
  root.querySelectorAll('[data-vmake]').forEach(b => b.addEventListener('click', async () => { const [k, ...l] = b.dataset.vmake.split('|'), label = l.join('|'); makeSheet(k, { kind: 'verse', text: await verseText(label), ref: label, theme: verseThemes()[label] }, rerender); }));
  root.querySelectorAll('[data-vsave]').forEach(b => b.addEventListener('click', () => { const [label, th] = b.dataset.vsave.split('|'); const on = toggleVerse(label, th); toast(on ? `Saved ${label}` : 'Removed from saved'); rerender(); }));
  root.querySelectorAll('[data-dmake]').forEach(b => b.addEventListener('click', () => { const d = decls().find(x => x.id === b.dataset.dmake); if (d) makeSheet('prayer', { kind: 'declaration', text: d.text, ref: d.ref, theme: d.theme }, rerender); }));
  root.querySelectorAll('[data-pmake]').forEach(b => b.addEventListener('click', () => { const x = prayersLib().find(y => y.id === b.dataset.pmake); if (x) makeSheet('declaration', { kind: 'prayer', text: x.text, ref: x.ref, theme: x.theme }, rerender); }));
  root.querySelectorAll('[data-pdel]').forEach(b => b.addEventListener('click', async () => { if (!(await confirmBox('Remove this prayer?', 'Remove'))) return; state.frame.prayersLib = prayersLib().filter(x => x.id !== b.dataset.pdel); save(); rerender(); }));
  root.querySelectorAll('[data-dc-theme]').forEach(b => b.addEventListener('click', () => { open = b.dataset.dcTheme || null; rerender(); }));
  root.querySelector('[data-dc-add]')?.addEventListener('submit', e => {
    e.preventDefault(); const t = root.querySelector('#dc-text').value;
    if (!t.trim()) return toast('Write a declaration first');
    if (!addDecl(t, root.querySelector('#dc-ref').value, root.querySelector('#dc-th').value)) return toast('Already in your declarations');
    toast('Added'); rerender();
  });
  root.querySelectorAll('[data-dc-keep]').forEach(b => b.addEventListener('click', () => { const [th, r, ...t] = b.dataset.dcKeep.split('|'); addDecl(t.join('|'), r, th); toast('Kept'); rerender(); }));
  root.querySelectorAll('[data-dc-del]').forEach(b => b.addEventListener('click', async () => { if (!(await confirmBox('Remove this declaration?', 'Remove'))) return; state.frame.decls = decls().filter(d => d.id !== b.dataset.dcDel); save(); rerender(); }));
  root.querySelector('[data-dc-go]')?.addEventListener('click', () => { const mine = decls(); declareMode((open ? mine.filter(d => d.theme === open) : mine).slice().reverse()); });
}
