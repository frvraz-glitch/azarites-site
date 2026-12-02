// Family: your people, one act of love a day, and simple ideas for loving well.
import { state, save, day, todayKey, uid } from '../store.js';
import { isOn, moduleShelf } from '../modules.js';
import { esc, head, howTo, refLink, fmtDate, daysBetween, toast, confirmBox, addDays, sheet, closeSheet } from '../ui.js';
import { familyToday, setStep } from '../progress.js';
import { rerender } from '../app.js';
import { wallReady, watchWall, wallItems, shareRequest, removeRequest, markAnswered, togglePrayed, coachRemove } from '../wall.js';
import { conn } from '../cloud.js';

const HOW = [['call', 'Called'], ['text', 'Messaged'], ['time', 'Spent time'], ['served', 'Helped or served'], ['prayed', 'Prayed for'], ['encouraged', 'Encouraged']];
const HOW_E = { call: '📞', text: '💬', time: '☕', served: '🤲', prayed: '🙏', encouraged: '🌟' };
const RELS = ['Family', 'Spouse', 'Child', 'Parent', 'Friend', 'Church', 'Work', 'Neighbour', 'Other'];

const IDEAS = [
  ['👂', 'Listen well', 'Ask "How are you, really?" and listen without fixing.', 'James 1:19', 'Phone face-down, eyes up. "Tell me more about that."'],
  ['💬', 'Say it', 'Tell someone specifically what you appreciate about them.', '1 Thessalonians 5:11', '"I noticed how patient you were with the kids today. Thank you."'],
  ['🤲', 'Serve quietly', 'Do a chore or favour without being asked.', 'Galatians 5:13', 'Do the dishes, fill their car, or take a job off their list.'],
  ['🙏', 'Pray by name', 'Pray for someone, then let them know you did.', 'Philippians 1:3-4', 'Pray for them now, then text: "Prayed for you this morning."'],
  ['🍽️', 'Share a meal', 'Invite someone to eat with you.', 'Acts 2:46', '"Want to grab lunch Thursday? My shout."'],
  ['🕊️', 'Forgive', 'Let go of a grudge, and if it\'s safe, take a step toward peace.', 'Colossians 3:13', 'Pray for them by name, and release the debt to God.'],
  ['⛪', 'Show up', 'Go to church or a small group this week.', 'Hebrews 10:24-25', 'Arrive five minutes early and greet someone new.'],
  ['🤝', 'Reach the lonely', 'Check on someone who might be on their own.', 'Psalm 68:6', '"Thinking of you. How has your week been?"'],
];

// Ways-to-love progress: count of each idea done, and this week's strip.
const ideaLog = () => (state.family.ideas ||= []);
const ideaCount = t => ideaLog().filter(x => x.idea === t).length;
function weekStrip() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(todayKey(), i - 6));
  return `<div class="love-week">${days.map(k => { const x = ideaLog().find(l => l.date === k), it = x && IDEAS.find(i => i[1] === x.idea); return `<span class="lw ${it ? 'ok' : ''}" title="${k}">${it ? it[0] : '·'}<small>${new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'narrow' })}</small></span>`; }).join('')}<span class="muted small">${ideaLog().length} loved on purpose</span></div>`;
}

// 17 Nov 2026: Your people is its own lasting list. Each person can carry a relationship, birthday, notes and a prayer.
const hue = n => [...String(n)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const fmtBday = b => { const [m, d] = b.split('-').slice(-2).map(Number); return new Date(2000, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
function editPerson(id) {
  const p = state.family.people.find(x => x.id === id); if (!p) return;
  const s = sheet(`<p class="eyebrow">Your people</p><p class="h3">${esc(p.name)}</p>
    <form class="stack" data-pform>
      <label class="field"><span>Name</span><input name="name" value="${esc(p.name)}" required maxlength="60"></label>
      <label class="field"><span>Relationship</span><select name="rel">${[...new Set([...RELS, p.rel])].map(r => `<option ${r === p.rel ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
      <label class="field"><span>Birthday <span class="muted small">(optional)</span></span><input type="date" name="bday" value="${esc(p.bday || '')}"></label>
      <label class="field"><span>Praying for <span class="muted small">(optional)</span></span><input name="pray" value="${esc(p.pray || '')}" maxlength="140" placeholder="e.g. his new job, her health"></label>
      <label class="field"><span>Notes <span class="muted small">(what's going on, what they love)</span></span><textarea name="notes" rows="3" maxlength="500">${esc(p.notes || '')}</textarea></label>
      <button class="btn primary wide">Save</button>
      <button type="button" class="link small danger-text" data-pdel>Remove ${esc(p.name)} and their log</button></form>`);
  s.querySelector('[data-pform]').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target;
    Object.assign(p, { name: f.name.value.trim() || p.name, rel: f.rel.value, bday: f.bday.value, pray: f.pray.value.trim(), notes: f.notes.value.trim() });
    save(); closeSheet(); toast('Saved'); rerender();
  });
  s.querySelector('[data-pdel]').addEventListener('click', async () => {
    if (!(await confirmBox(`Remove ${p.name} and their log?`, 'Remove'))) return;
    state.family.people = state.family.people.filter(x => x.id !== id);
    state.family.log = state.family.log.filter(l => l.personId !== id);
    save(); rerender();
  });
}
export function render() {
  const t = todayKey();
  const people = state.family.people.map(p => {
    const last = state.family.log.filter(l => l.personId === p.id).map(l => l.date).sort().pop();
    return { ...p, last, ago: last ? daysBetween(last, t) : null };
  }).sort((a, b) => (b.ago ?? 9999) - (a.ago ?? 9999));
  const todayLogs = familyToday();
  const recent = state.family.log.slice(-6).reverse();
  return head('Family', 'Love your people on purpose: family, friends and church.')
    + howTo('How Family works', ['Add the people who matter most to you (start with three to five).', 'Each day, do one loving thing for one person, then log it below.', 'The person you haven\'t connected with for the longest shows at the top.'])
    + `<section class="card"><p class="eyebrow">Today</p><p class="h3">${todayLogs.length ? '✓ You loved someone on purpose today.' : 'Who will you love on purpose today?'}</p>
      ${people.length ? `<form class="fl-form" data-log>
        <p class="fl-h">1 · Who</p><div class="fl-people" role="radiogroup" aria-label="Person">${people.map((p, i) => `<label class="fl-person" style="--h:${hue(p.name)}"><input type="radio" name="person" value="${p.id}" ${i === 0 ? 'checked' : ''}><span class="pp-av">${esc((p.name || '?').trim()[0].toUpperCase())}</span><span class="fl-n">${esc(p.name.split(' ')[0])}</span></label>`).join('')}</div>
        <p class="fl-h">2 · How</p><div class="fl-how" role="radiogroup" aria-label="How">${HOW.map(([id, l], i) => `<label class="fl-way"><input type="radio" name="how" value="${id}" ${i === 0 ? 'checked' : ''}><span><i>${HOW_E[id]}</i>${l}</span></label>`).join('')}</div>
        <button class="btn primary wide">❤️ Log it</button></form>` : '<p class="muted small">Add someone in Your people below to get started.</p>'}
      ${recent.length ? `<ul class="log-list">${recent.map(l => { const p = state.family.people.find(x => x.id === l.personId); return `<li><span>${fmtDate(l.date)}</span><span>${HOW_E[l.how] || ''} ${esc((HOW.find(h => h[0] === l.how) || [, ''])[1])}</span><span>${esc(p?.name || '')}</span><button class="link small" data-dellog="${l.id}" aria-label="Delete">×</button></li>`; }).join('')}</ul>` : ''}
    </section>
    <section class="card people-card"><div class="row between center"><div><p class="eyebrow">Your people · ${people.length}</p><p class="h3">The ones God has given you to love</p></div></div>
      <p class="muted small">Your list stays here and grows with you. Tap a person to add notes, a birthday or what to pray for.</p>
      ${people.length ? `<ul class="pp-list">${people.map(p => `<li><button type="button" class="pp" data-editp="${p.id}" style="--h:${hue(p.name)}">
          <span class="pp-av" aria-hidden="true">${esc((p.name || '?').trim()[0].toUpperCase())}</span>
          <span class="pp-main"><b>${esc(p.name)}</b><span class="muted small">${esc(p.rel)}${p.bday ? ` · 🎂 ${esc(fmtBday(p.bday))}` : ''}</span>${p.pray ? `<span class="pp-pray">🙏 ${esc(p.pray)}</span>` : p.notes ? `<span class="pp-note">${esc(p.notes)}</span>` : ''}</span>
          <span class="pp-ago ${p.ago == null || p.ago > 7 ? 'amber' : 'muted'}">${p.ago == null ? 'Not yet' : p.ago === 0 ? 'Today' : p.ago === 1 ? 'Yesterday' : `${p.ago}d ago`}</span></button></li>`).join('')}</ul>` : ''}
      <form class="log-form wrap pp-add" data-add><input name="name" placeholder="Add a name" aria-label="Name" required>
        <select name="rel" aria-label="Relationship">${RELS.map(r => `<option>${r}</option>`).join('')}</select><button class="btn">Add</button></form>
    </section>
    ${isOn('family.ideas') ? waysHTML() : ''}
    ${isOn('family.wall') ? wallHTML() : ''}
    ${moduleShelf('family', [['family.ideas', '#/family'], ['family.wall', '#/family']])}
    <p class="muted small note">If a relationship is unsafe, your safety comes first. Please talk to your coach, a pastor or a professional. In Australia: 1800RESPECT (1800 737 732), Lifeline 13 11 14. In an emergency call 000.</p>`;
}

const wallHTML = () => `    <section class="card wall-card"><p class="eyebrow">Community prayer wall 🙏</p><p class="h3">Carry one another's burdens</p>
      <p class="muted small">Share a need with the AZR Coach community, and pray for theirs. ${'“Bear one another\'s burdens, and so fulfil the law of Christ” (Galatians 6:2).'}</p>
      ${wallReady() ? `<form class="pr-add" data-wall-form><label class="sr" for="wall-in">A prayer request</label><input id="wall-in" maxlength="160" placeholder="What can the brothers pray for?">
        <label class="wall-anon"><input type="checkbox" name="anon"> Share without my name</label><button class="btn primary wide">Share on the wall</button></form>
        <div data-wall-list><p class="muted small">Loading the wall…</p></div>
        <p class="muted small">Everyone in the community can see what you share. For anything private or urgent, message your coach. In crisis call 000 or Lifeline 13 11 14.</p>`
      : '<p class="muted small">The prayer wall works when you open the app from its claude.ai link while signed in.</p>'}</section>`;
const waysHTML = () => `    <section class="card ways"><div class="row between"><p class="eyebrow">Ways to love</p><button class="link small" data-idea-random>🎲 Surprise me</button></div>
      ${(() => { const k = day().loveIdea, done = !!day().loveDone, it = IDEAS.find(x => x[1] === k); return it ? `<div class="idea-today ${done ? 'is-done' : ''}"><span class="idea-emo">${it[0]}</span><div><p class="eyebrow">Today's way to love</p><p class="h3">${esc(it[1])}</p><p class="small">${esc(it[2])} ${refLink(it[3])}</p><p class="idea-ex">${esc(it[4])}</p><button class="btn ${done ? '' : 'primary'} small" data-idea-done>${done ? '✓ Done today (undo)' : 'I did it'}</button></div></div>` : '<p class="h3">Tap one to try today</p>'; })()}
      ${weekStrip()}<div class="idea-grid">${IDEAS.map(([e, t2]) => `<button class="idea-tile ${day().loveIdea === t2 ? 'on' : ''}" data-idea="${esc(t2)}"><span class="idea-emo">${e}</span><span>${esc(t2)}</span>${ideaCount(t2) ? `<i class="idea-n">${ideaCount(t2)}</i>` : ''}</button>`).join('')}</div>
      <p class="muted small">"Be kindly affectionate to one another with brotherly love, in honor giving preference to one another." ${refLink('Romans 12:10')}</p></section>`;

function wallList() {
  const items = wallItems(); if (!items) return '<p class="muted small">Loading the wall…</p>';
  if (!items.length) return '<p class="muted small">No requests yet. Be the first to share one.</p>';
  const owner = conn.owner;
  return `<ul class="wall-list">${items.slice(0, 40).map(r => `<li class="wall-item ${r.answered ? 'answered' : ''}">
    <div class="wall-top"><b>${esc(r.name)}${r.mine ? ' (you)' : ''}</b><span class="muted small">${fmtDate(new Date(r.at).toISOString().slice(0, 10))}${r.answered ? ' · ✨ answered' : ''}</span></div>
    <p class="wall-t">${esc(r.text)}</p>
    <div class="row gap wrap"><button class="lib-chip ${r.iPrayed ? 'on' : ''}" data-wall-pray="${r.key}">${r.iPrayed ? '✓ I prayed' : '🙏 I prayed'}${r.count ? ` · ${r.count}` : ''}</button>
      ${r.mine ? `<button class="lib-chip" data-wall-ans="${r.id}">${r.answered ? 'Not answered yet' : '✨ Answered'}</button><button class="lib-chip" data-wall-del="${r.id}">Remove</button>` : owner ? `<button class="lib-chip" data-wall-mod="${r.uid}|${r.id}">Remove (coach)</button>` : ''}</div></li>`).join('')}</ul>`;
}
export function mount(root) {
  const wl = root.querySelector('[data-wall-list]');
  if (wl) {
    const paint = () => { if (!wl.isConnected) return; wl.innerHTML = wallList(); };
    watchWall(paint); paint();
    const run = async (fn, ok) => { try { await fn(); if (ok) toast(ok); } catch { toast('Couldn\'t reach the wall just now'); } };
    wl.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.wallPray) run(() => togglePrayed(b.dataset.wallPray));
      else if (b.dataset.wallAns) run(() => markAnswered(b.dataset.wallAns));
      else if (b.dataset.wallDel) confirmBox('Remove this request from the wall?', 'Remove').then(y => y && run(() => removeRequest(b.dataset.wallDel)));
      else if (b.dataset.wallMod) { const [u, id] = b.dataset.wallMod.split('|'); confirmBox('Remove this request for everyone?', 'Remove').then(y => y && run(() => coachRemove(u, id))); }
    });
    root.querySelector('[data-wall-form]')?.addEventListener('submit', e => { e.preventDefault(); const t = e.target.querySelector('#wall-in').value.trim(); if (!t) return; run(() => shareRequest(t, e.target.anon.checked), 'Shared. The brothers will pray.'); e.target.reset(); });
  }
  root.querySelector('[data-idea-done]')?.addEventListener('click', () => {
    const d = day(), t = todayKey();
    state.family.ideas = ideaLog().filter(x => x.date !== t);
    d.loveDone = !d.loveDone;
    if (d.loveDone) { state.family.ideas.push({ date: t, idea: d.loveIdea }); setStep('family', true); toast('Loved on purpose. That counts.'); }
    save(); rerender();
  });
  const pickIdea = t => { if (day().loveIdea !== t) day().loveDone = false; day().loveIdea = t; save(); rerender(); root.querySelector('.ways')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  root.querySelectorAll('[data-idea]').forEach(b => b.addEventListener('click', () => pickIdea(b.dataset.idea)));
  root.querySelector('[data-idea-random]')?.addEventListener('click', () => { const opts = IDEAS.filter(x => x[1] !== day().loveIdea); pickIdea(opts[Math.floor(Math.random() * opts.length)][1]); });
  root.querySelector('[data-add]')?.addEventListener('submit', e => {
    e.preventDefault();
    const name = e.target.name.value.trim(); if (!name) return;
    state.family.people.push({ id: uid(), name, rel: e.target.rel.value });
    save(); toast(`Added ${name}`); rerender();
  });
  root.querySelector('[data-log]')?.addEventListener('submit', e => {
    e.preventDefault();
    state.family.log.push({ id: uid(), date: todayKey(), personId: e.target.person.value, how: e.target.how.value });
    save(); toast('Logged. Love is never wasted.'); rerender();
  });
  root.querySelectorAll('[data-dellog]').forEach(b => b.addEventListener('click', () => { state.family.log = state.family.log.filter(l => l.id !== b.dataset.dellog); save(); rerender(); }));
  root.querySelectorAll('[data-editp]').forEach(b => b.addEventListener('click', () => editPerson(b.dataset.editp)));
}
