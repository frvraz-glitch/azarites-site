// Faith: today's reading and prayer, the Bible, reading plans and a journal.
import { state, save, day, todayKey, uid } from '../store.js';
import { isOn, gate, moduleShelf } from '../modules.js';
import { esc, head, tabs, howTo, refLink, refs, fmtDate, toast, confirmBox, daysBetween, addDays } from '../ui.js';
import { parseRef as pr } from '../data/refs.js';
import * as timer from '../timer.js';
import { PLANS, PRAY, FOCUS, JOURNAL_KINDS } from '../data/faith.js';
import { BOOKS, parseRef, nkjvUrl, tptUrl } from '../data/refs.js';
import { getBible, passageText } from '../bible.js';
import { planToday, setStep, PRACTICES, practiceDone, setPractice, weekKeys } from '../progress.js';
import { rerender, go } from '../app.js';
import { sabbathCard } from './sabbath.js';
import { verseSheet } from '../library.js';
import { renderCard as professCard } from './profess.js';
import { speakBtn, stillCard, prayerList, cardMaker, mountRoom } from './faithroom.js';
import { declareTab, prayTab, mountSpeak } from './speak.js';
import { writeCard, mountWrite } from './writeword.js';
import { isCoach } from '../connect.js';
import { setOn } from '../modules.js';

// Faith is three daily practices (20 Nov 2026, Aziel): Presence, Pages, Prayer. Today holds all three;
// each has its own tab for going deeper. Old links (#/faith/bible, /plans, /cards, /journal) still work.
// 24 Nov 2026: core is Today (Presence, Pages, Prayer) and the Bible. Plans, verse cards, the prayer list and journal are Modules.
const SUBS = () => [['#/faith', 'Today', 'today'], ['#/faith/declare', 'Declare', 'declare'], ['#/faith/pray', 'Pray', 'pray'], ['#/faith/bible', 'Bible', 'pages'], ...(isOn('faith.prayerlist') || isOn('faith.journal') ? [[isOn('faith.prayerlist') ? '#/faith/prayer' : '#/faith/journal', 'Prayer', 'prayer']] : [])];
const PAGES_ALL = [['#/faith/bible', 'Bible', 'bible'], ['#/faith/plans', 'Plans', 'plans', 'faith.plans'], ['#/faith/cards', 'Verse cards', 'cards', 'faith.cards']];
const PRAYS_ALL = [['#/faith/prayer', 'Prayer list', 'prayer', 'faith.prayerlist'], ['#/faith/journal', 'Journal', 'journal', 'faith.journal']];
const onlyOn = list => list.filter(x => !x[3] || isOn(x[3]));
const GROUP = { declare: 'declare', pray: 'pray', presence: 'presence', bible: 'pages', plans: 'pages', cards: 'pages', prayer: 'prayer', journal: 'prayer' };
const chips = (items, on) => `<nav class="row gap wrap faith-chips" aria-label="Sections">${items.map(([h, l, id]) => `<a class="chip ${id === on ? 'on' : ''}" href="${h}" ${id === on ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;

export function render(params) {
  const sub = params[0] === 'read' ? 'bible' : params[0] || 'today', grp = GROUP[sub] || 'today';
  const body = sub === 'declare' ? declareTab() : sub === 'pray' ? prayTab() : sub === 'presence' ? presence() : sub === 'bible' ? bible(params) : sub === 'plans' ? plans() : sub === 'journal' ? journal() : sub === 'prayer' ? prayerList() : sub === 'cards' ? cardMaker() : gate('faith.write', writeCard()) + today();
  const pg = onlyOn(PAGES_ALL), pr = onlyOn(PRAYS_ALL);
  const sec = grp === 'pages' && pg.length > 1 ? chips(pg, sub) : grp === 'prayer' && pr.length > 1 ? chips(pr, sub) : '';
  return head('Faith', 'Presence, Pages, Prayer.') + tabs(SUBS(), grp === 'presence' ? 'today' : grp) + sec + body
    + (sub === 'today' ? moduleShelf('faith', [['faith.lectio', '#/faith'], ['faith.plans', '#/faith/plans'], ['faith.prayerlist', '#/faith/prayer'], ['faith.journal', '#/faith/journal'], ['faith.cards', '#/faith/cards'], ['faith.gift', '#/faith'], ['faith.sabbath', '#/sabbath']]) : '');
}

// ---------- The three practices ----------
const tick = k => { const on = practiceDone(k); return `<button class="btn small ${on ? 'ghost' : ''}" data-pr-tick="${k}" aria-pressed="${on}">${on ? '✓ Done' : 'Mark done'}</button>`; };
function practicesCard() {
  const n = PRACTICES.filter(([k]) => practiceDone(k)).length;
  return `<section class="card practices ${n === 3 ? 'kept' : ''}">
      <p class="eyebrow">Today's three practices</p>
      <p class="h3">${n === 3 ? 'Presence, Pages, Prayer. Amen.' : n ? `${n} of 3 · keep walking with Him` : 'Begin in His presence.'}</p>
      <div class="pr-row">${PRACTICES.map(([k, g, l, s], i) => { const on = practiceDone(k); return `<button class="pr-tile ${on ? 'on' : ''}" data-pr-jump="${k}" aria-label="${l}${on ? ', done' : ''}">
        <span class="pr-g" aria-hidden="true">${on ? '✓' : g}</span><b>${i + 1} · ${l}</b><span class="muted small">${s}</span></button>`; }).join('')}</div>
      <p class="muted small">One practice keeps Faith's rite on Home; all three raise the pillar. Grace, not a score.</p></section>`;
}
const presenceCard = () => stillCard({ id: 'pr-presence', eyebrow: '1 · Presence', right: tick('presence'), done: practiceDone('presence') });
function weekCard() {
  const ks = weekKeys(), t = todayKey(), L = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return `<section class="card faith-week"><p class="eyebrow">This week with God</p>
      <div class="fw-grid"><span></span>${L.map((l, i) => `<span class="fw-d ${ks[i] === t ? 'now' : ''}">${l}</span>`).join('')}
      ${PRACTICES.map(([k, g, l]) => `<span class="fw-l">${l}</span>${ks.map(key => `<span class="fw-dot ${practiceDone(k, key) ? 'ok' : ''} ${key > t ? 'later' : ''}" title="${l} · ${key}"></span>`).join('')}`).join('')}</div>
      <p class="muted small">A gap is simply a place to pick up again. His mercies are new every morning (${refLink('Lamentations 3:22-23')}).</p></section>`;
}
function presence() {
  return `${howTo('About Presence', ['Presence is time with God before anything else: phone down, heart open.', 'Choose a few minutes of stillness. You don\'t need words, and you don\'t need to empty your mind. Rest in who He is.', 'When the timer ends, Presence is ticked for today.'])}
    ${presenceCard()}
    ${sabbathCard()}
    ${weekCard()}`;
}

// ---------- Gift of the Spirit for today (17 Nov 2026) ----------
// Choose one gift to step into today, with one practical action. Gifts from Romans 12:6-8 and 1 Corinthians 12:7-11.
// Given by the Spirit for the good of others (1 Corinthians 12:7), never a measure of worth. Drafts for Sefiel's check.
const GIFTS = [
  ['🤲', 'Serving', 'Do one practical job for someone at church, home or work, without being asked.', 'Romans 12:7'],
  ['📖', 'Teaching', 'Explain one truth from today\'s reading to someone in a sentence or two.', 'Romans 12:7'],
  ['💬', 'Encouragement', 'Send one message that strengthens someone\'s faith or courage.', 'Romans 12:8'],
  ['🎁', 'Giving', 'Give something today, money, time or a meal, generously and quietly.', 'Romans 12:8'],
  ['🧭', 'Leadership', 'Take the lead on one thing that helps others move forward, diligently.', 'Romans 12:8'],
  ['💗', 'Mercy', 'Sit with someone who is hurting, and show kindness cheerfully.', 'Romans 12:8'],
  ['🦉', 'Wisdom', 'Ask God for wisdom on one real decision, then act on what He shows you.', '1 Corinthians 12:8'],
  ['💡', 'Knowledge', 'Study one passage deeply today and write what it reveals about God.', '1 Corinthians 12:8'],
  ['⛰️', 'Faith', 'Pray boldly for one specific thing that only God can do.', '1 Corinthians 12:9'],
  ['🩹', 'Healing', 'Offer to pray for someone who is sick, with care and with their permission.', 'James 5:14-15'],
  ['✨', 'Miracles', 'Pray for a breakthrough in a situation that looks impossible, and expect God to move.', '1 Corinthians 12:10'],
  ['🕊️', 'Prophecy', 'Ask God for a word that builds someone up, and share it humbly; test it by Scripture.', '1 Corinthians 14:3'],
  ['⚖️', 'Discernment', 'Before one decision today, pause and test it against the Word and the Spirit\'s peace.', '1 John 4:1'],
  ['🗣️', 'Tongues', 'If this is a gift you have received, spend a few minutes praying in the Spirit.', '1 Corinthians 14:2'],
  ['🔤', 'Interpretation', 'Ask God what He is saying through something you heard today, and write it down.', '1 Corinthians 14:13'],
];
const giftIndex = () => { const p = day().giftPick; return Number.isInteger(p) ? p : ((Math.floor(Date.parse(todayKey()) / 864e5) % GIFTS.length) + GIFTS.length) % GIFTS.length; };
function giftCard() {
  const i = giftIndex(), [e, n, act, ref] = GIFTS[i], done = !!day().giftDone;
  return `<section class="card gift-card ${done ? 'is-done' : ''}"><p class="eyebrow">Gift of the Spirit · today</p>
    <div class="gift-head"><span class="gift-e" aria-hidden="true">${e}</span><label class="grow"><span class="sr">Choose a gift</span><select data-gift-pick>${GIFTS.map(([g, nm], k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${g} ${nm}</option>`).join('')}</select></label></div>
    <p class="gift-act">${esc(act)}</p><p class="small">${refLink(ref)}</p>
    <button class="btn ${done ? '' : 'primary'} wide" data-gift-done>${done ? '✓ Stepped into it today (undo)' : 'I did it'}</button>
    <p class="muted small">“To each is given the manifestation of the Spirit for the common good” (${refLink('1 Corinthians 12:7')}). Pick the one you want or need to grow in today.</p></section>`;
}

// ---------- Today ----------
function today() {
  const p = planToday(), f = FOCUS[new Date().getDay()];
  const [ref, shows, truth] = p.reading;
  const done = p.doneToday;
  const open = (state.faith.prayers || []).filter(x => !x.answered).length;
  return `${howTo('How to spend time with God', [
      'Find a quiet place. Start with Presence: a few still minutes with Him.',
      'Pages: read today\'s passage slowly, twice if you can. Notice one thing it shows you about God, and about you.',
      'Prayer: talk with Him, using the simple guide.',
      'Ten minutes is a great start. One practice is enough on a hard day.',
    ])}
    ${practicesCard()}
    ${professCard()}
    ${presenceCard()}
    <section class="card reading practice ${done ? 'is-done' : ''}" id="pr-pages">
      <div class="row between center"><p class="eyebrow">2 · Pages</p><button class="btn small ${done ? 'ghost' : ''}" data-faith-done aria-pressed="${done}">${done ? '✓ Done' : 'Mark done'}</button></div>
      <div class="row between"><p class="muted small">${esc(p.plan.title)} · Day ${p.idx + 1} of ${p.plan.days.length}</p>${gate('faith.plans', '<a class="small" href="#/faith/plans">Change plan</a>')}</div>
      ${planMap(p.id)}
      <p class="h2">${refLink(ref)}</p>
      <p>${esc(shows)}</p>
      <div class="passage" data-passage="${esc(ref)}"><p class="muted small">Loading the passage…</p></div>
      <div class="row gap wrap">${speakBtn('[data-passage]')}</div>
      <p class="truth"><span class="eyebrow">Speak this truth</span>${esc(truth)}</p>
      ${p.finished ? `<p class="muted small">You've finished this plan. Pick another in <a href="#/faith/plans">Plans</a>.</p>` : ''}
    </section>
${gate('faith.lectio', lectioCard(p))}
${prayCard(f)}
    ${gate('faith.prayerlist', `<a class="card ev-card" href="#/faith/prayer"><p class="eyebrow">Prayer list</p><p class="h3">${open ? `${open} you're bringing to God` : 'Who or what are you bringing to God?'}</p><p class="muted small">Add a name or a need, and tick it when He answers.</p></a>`)}
${gate('faith.gift', giftCard())}
${weekCard()}`;
}

// ---------- Plan map (14 Nov 2026) ----------
// One dot per day, read days in gold, today's day ringed. Tap a dot to open that passage.
// No "behind" or "missed" counts: a gap is simply a place to pick up again.
function planMap(id, full = false) {
  const plan = PLANS[id], prog = state.faith.progress[id] || {}, t = todayKey(), cur = planToday();
  const dates = Object.values(prog).sort(), last = dates[dates.length - 1];
  const gap = last && !cur.doneToday && daysBetween(last, t) > 1 && !cur.finished;
  const dot = (d, i) => { const r = pr(d[0]); const href = r ? `#/faith/read/${r.b}/${r.c}/${r.v1 || ''}/${r.v2 || ''}` : '#/faith';
    return `<a class="ref pm-dot ${prog[i] ? 'ok' : ''} ${id === cur.id && i === cur.idx ? 'now' : ''}" href="${href}" title="Day ${i + 1}: ${esc(d[0])}" aria-label="Day ${i + 1}, ${esc(d[0])}${prog[i] ? ', read' : ''}"></a>`; };
  return `<div class="pm ${full ? 'full' : ''}">${plan.days.map(dot).join('')}</div>
    ${gap ? `<p class="small pm-note">Pick up where you left off: Day ${cur.idx + 1}. His mercies are new this morning.</p>` : ''}`;
}

// ---------- Lectio Divina (14 Nov 2026) ----------
// An old way of praying Scripture: read, reflect, respond, rest. Optional, beside the normal reading.
// Anchors: Psalm 1:2; Joshua 1:8 [for Sefiel's check]. Rest is resting in God with His Word, never emptying the mind.
const LECTIO = [
  ['Read', 'lectio', 'Read the passage above slowly, twice. Aloud if you can. Let the words land before you move on.'],
  ['Reflect', 'meditatio', 'Which word or phrase stays with you? Stay with it. Turn it over. What does it show you about God?'],
  ['Respond', 'oratio', 'Talk to God about it: thanks, confession, a request, whatever it stirs. Your prayer is saved to your journal.'],
  ['Rest', 'contemplatio', 'Be still before Him. Not emptying your mind, but resting in God with His Word. Nothing to say or do.'],
];
function lectioCard(p) {
  const L = day().lectio;
  if (!L) return `<section class="card lectio-intro"><div class="row between center"><div><p class="eyebrow">Go slower today?</p><p class="h3">Pray this passage · <em class="serif-em">Lectio Divina</em></p></div><button class="btn small" data-lectio-start>Begin</button></div>
      <p class="muted small">An old way of praying Scripture, practised in the church since at least the Rule of Saint Benedict (500s) and set out in four movements by Guigo II (1100s). "His delight is in the law of the LORD, and in His law he meditates day and night." ${refLink('Psalm 1:2')}</p></section>`;
  const i = Math.min(L.i, 4);
  const dots = LECTIO.map((x, n) => `<span class="pd ${n < i ? 'ok' : ''} ${n === i ? 'on' : ''}">${n + 1}</span>`).join('');
  if (i >= 4) return `<section class="card lectio is-done"><div class="row between"><p class="eyebrow">Lectio Divina · ${esc(p.reading[0])}</p><div class="pdots">${dots}</div></div>
      <p class="h2 amen">Amen.</p>${L.word ? `<p class="lectio-word">“${esc(L.word)}”</p>` : ''}<p class="muted small">Carry that word into the day. ${L.prayer ? 'Your prayer is in your <a href="#/faith/journal">journal</a>.' : ''}</p>
      <button class="link small" data-lectio-again>Pray through again</button></section>`;
  const [name, latin, prompt] = LECTIO[i];
  return `<section class="card lectio"><div class="row between"><p class="eyebrow">Lectio Divina · ${esc(p.reading[0])}</p><div class="pdots">${dots}</div></div>
      <p class="pray-step"><span class="pray-l">${i + 1}</span>${name} <span class="lectio-latin">${latin}</span></p>
      <p class="pray-prompt">${esc(prompt)}</p>
      ${i === 1 ? `<label class="sr" for="lectio-word">The word or phrase</label><input id="lectio-word" maxlength="80" placeholder="One word or phrase" value="${esc(L.word || '')}">` : ''}
      ${i === 2 ? `<label class="sr" for="lectio-prayer">Your prayer</label><textarea id="lectio-prayer" rows="3" maxlength="600" placeholder="Pray it in your own words.">${esc(L.prayer || '')}</textarea>` : ''}
      ${i === 3 ? `<div class="row gap wrap lectio-rest">${[1, 3, 5].map(m => `<button class="btn small ghost" data-lectio-rest="${m}">${m} min of stillness</button>`).join('')}</div>` : ''}
      <div class="row between"><button class="link small" data-lectio-back ${i === 0 ? 'hidden' : ''}>Back</button><button class="btn primary" data-lectio-next>${i === 3 ? 'Amen' : 'Next'}</button></div></section>`;
}

// ---------- Bible ----------
function bible(params) {
  let b, c, v1 = null, v2 = null;
  if (params[0] === 'read') { b = +params[1]; c = +params[2]; v1 = +params[3] || null; v2 = +params[4] || v1; }
  else ({ b, c } = state.faith.bible.last);
  b = Math.max(0, Math.min(65, b || 0)); c = Math.max(1, c || 1);
  return `<section class="card reader" data-reader data-b="${b}" data-c="${c}" data-v1="${v1 || ''}" data-v2="${v2 || ''}">
      <div class="reader-nav">
        <select data-book aria-label="Book">${BOOKS.map((n, i) => `<option value="${i}" ${i === b ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <select data-chapter aria-label="Chapter"><option>${c}</option></select>
      </div>
      <form class="reader-jump" data-jump><input name="q" placeholder="Go to… e.g. John 3:16 or Psalm 23" aria-label="Go to reference"><button class="btn small">Go</button></form>
      <h2 class="reader-title">${esc(BOOKS[b])} ${c}</h2>
      <div class="row gap wrap">${speakBtn('[data-verses]')}</div>
      <div class="verses" data-verses><p class="muted">Loading the Bible… (the first time takes a moment, then it works offline)</p></div>
      <div class="row between"><button class="btn ghost" data-prev>← Previous</button><button class="btn ghost" data-next>Next →</button></div>
      <p class="muted small">Berean Standard Bible (public domain). Tap a verse to save it. <a href="${nkjvUrl(b, c)}" target="_blank" rel="noopener">Read this chapter in NKJV ↗</a> · <a href="${tptUrl(b, c)}" target="_blank" rel="noopener">TPT ↗</a></p>
    </section>
    ${state.faith.bible.saved.length ? `<section class="card"><p class="eyebrow">Saved verses</p><p>${refs(state.faith.bible.saved.slice().reverse())}</p></section>` : ''}`;
}

// ---------- Plans ----------
function plans() {
  const active = state.faith.plan;
  return `${howTo('About reading plans', ['Each plan is a short passage a day, with one truth to hold onto.', 'Choose one that fits what you\'re walking through. You can switch any time; your progress is kept.', 'If you\'re new, start with "Start Here".'])}
    ${Object.entries(PLANS).map(([id, p]) => {
      const prog = state.faith.progress[id] || {}, n = Object.keys(prog).length, on = id === active;
      return `<section class="card plan ${on ? 'on' : ''}">
        <div class="row between"><div><p class="h3">${esc(p.title)}</p><p class="muted small">${esc(p.for)}</p></div>
        ${on ? '<span class="pill">Current</span>' : `<button class="btn small" data-plan="${id}">Choose</button>`}</div>
        <div class="bar"><i style="width:${n / p.days.length * 100}%"></i></div><p class="muted small">${n} of ${p.days.length} days</p>
        ${on ? planMap(id, true) : n >= p.days.length ? '<p class="small amber">Walked through. A quiet record of time in the Word.</p>' : ''}
        ${on ? `<ol class="plan-days">${p.days.map((d, i) => `<li class="${prog[i] ? 'ok' : ''}">${refLink(d[0])} <span class="muted small">${esc(d[1])}</span></li>`).join('')}</ol>` : ''}
      </section>`;
    }).join('')}`;
}

// ---------- Journal ----------
// 17 Nov 2026: Journal and Prayer now do different things.
// Journal = LISTENING and REMEMBERING: what God is showing you, written down so you can look back (Ebenezer).
// Prayer = TALKING to God and WATCHING Him answer: requests, your people, and answered prayers.
const J_KINDS = [['heard', '👂', 'What God showed me'], ['gratitude', '🙌', 'Thankful for'], ['learning', '📖', 'From the Word'], ['struggle', '🧳', 'What I\'m carrying']];
const J_PROMPTS = ['Where did you notice God today?', 'What is one line from Scripture that stayed with you?', 'What is God teaching you in this season?', 'What are you grateful for that you nearly missed?', 'What do you sense He is asking of you?', 'Where did you feel weak, and where was He strong?', 'What would you tell your future self about this week?'];
function journal() {
  const list = state.faith.journal.slice().reverse(), t = todayKey();
  const prompt = J_PROMPTS[Math.floor(Date.parse(t) / 864e5) % J_PROMPTS.length];
  const back = [[7, 'A week ago'], [30, 'A month ago'], [90, 'Three months ago'], [365, 'A year ago']].map(([n, l]) => [l, state.faith.journal.filter(j => j.date === addDays(t, -n))]).filter(([, e]) => e.length);
  const kind = k => J_KINDS.find(x => x[0] === k) || (k === 'prayer' ? ['prayer', '🙏', 'Prayer'] : ['note', '📝', 'Note']);
  return `<section class="card j-hero"><p class="eyebrow">Journal 📝 · listening and remembering</p><p class="h3">${esc(prompt)}</p>
      <p class="muted small">Write what God is showing you. Prayer requests live in the Prayer tab; this is your story with Him, kept so you can look back.</p>
      <div class="j-kinds" role="radiogroup" aria-label="Kind of entry">${J_KINDS.map(([id, e, l], i) => `<label class="j-kind"><input type="radio" name="jk" value="${id}" ${i === 0 ? 'checked' : ''}><span><i>${e}</i>${l}</span></label>`).join('')}</div>
      <textarea rows="5" data-jtext placeholder="${esc(prompt)}"></textarea>
      <button class="btn primary wide" data-jsave>Save to my journal</button>
    </section>
    ${back.length ? `<section class="card j-back"><p class="eyebrow">🪨 Look back · remember what He has done</p>${back.map(([l, es]) => es.map(j => `<div class="j-old"><p class="j-when">${l} · ${kind(j.kind)[1]} ${esc(kind(j.kind)[2])}</p><p class="pre">${esc(j.text)}</p></div>`).join('')).join('')}
      <p class="muted small">“I will remember the works of the LORD” (${refLink('Psalm 77:11')}).</p></section>` : ''}
    ${list.length ? `<div class="j-timeline">${list.map(j => `<article class="j-entry"><span class="j-dot" aria-hidden="true">${kind(j.kind)[1]}</span><div class="card entry"><div class="row between"><p class="eyebrow">${esc(kind(j.kind)[2])} · ${fmtDate(j.date)}</p><button class="link small" data-jdel="${j.id}">Delete</button></div><p class="pre">${esc(j.text)}</p></div></article>`).join('')}</div>`
      : '<p class="muted center-text">No entries yet. Start with one thing God showed you today.</p>'}`;
}

// ---------- Mount ----------
// Morning prayer: one step at a time (P · R · A · Y), with today's theme woven into each step.
function prayCard(f) {
  const st = day().pray ||= { i: 0, notes: {} }, steps = ['p', 'r', 'a', 'y'], i = Math.min(st.i, 4);
  const dots = steps.map((k, n) => `<span class="pd ${n < i ? 'ok' : ''} ${n === i ? 'on' : ''}">${PRAY[n][0]}</span>`).join('');
  if (i >= 4) return `<section class="card pray-card practice is-done" id="pr-prayer"><div class="row between"><p class="eyebrow">3 · Prayer · ${esc(f.title)}</p><div class="pdots">${dots}</div></div>
      <p class="h2 amen">Amen.</p><p class="muted">You met with your Father this morning. Carry this into the day:</p>
      ${steps.filter(k => st.notes[k]).map(k => `<p class="small"><b>${f[k][0]}:</b> ${esc(st.notes[k])}</p>`).join('') || ''}
      <button class="link small" data-pray-again>Pray through again</button></section>`;
  const k = steps[i], [name, prompt] = f[k], base = PRAY[i][2];
  return `<section class="card pray-card practice ${practiceDone('prayer') ? 'is-done' : ''}" id="pr-prayer"><div class="row between center"><p class="eyebrow">3 · Prayer · ${esc(f.title)}</p>${tick('prayer')}</div><div class="pdots">${dots}</div>
      <p class="pray-step"><span class="pray-l">${PRAY[i][0]}</span>${name}</p>
      <p class="pray-prompt">${esc(prompt)}</p>
      <p class="muted small">${esc(base)}</p>
      <label class="sr" for="pray-note">A word to God</label>
      <textarea id="pray-note" rows="2" maxlength="300" placeholder="Pray it in your own words. Write a line if it helps.">${esc(st.notes[k] || '')}</textarea>
      <div class="row between"><button class="link small" data-pray-back ${i === 0 ? 'hidden' : ''}>Back</button><button class="btn primary" data-pray-next>${i === 3 ? 'Amen' : 'Next'}</button></div></section>`;
}

export function mount(root, params) {
  mountSpeak(root);
  mountWrite(root);
  // The owner's own goal (30 Nov 2026): the tracker is switched on for Aziel once; clients turn it on in Modules.
  if (isCoach() && !state.faith.writeAuto) { state.faith.writeAuto = true; setOn('faith.write', true); save(); rerender(); return; }
  const pst = () => day().pray ||= { i: 0, notes: {} };
  const keepNote = () => { const ta = root.querySelector('#pray-note'); if (ta) { const k = ['p', 'r', 'a', 'y'][pst().i]; pst().notes[k] = ta.value.trim(); } };
  root.querySelector('[data-pray-next]')?.addEventListener('click', () => { keepNote(); pst().i++; if (pst().i >= 4) setPractice('prayer', true); save(); rerender(); });
  root.querySelectorAll('[data-pr-tick]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.prTick, on = !practiceDone(k); setPractice(k, on); if (on) toast(k === 'presence' ? 'Amen. He is with you.' : 'Amen.'); save(); rerender(); }));
  root.querySelectorAll('[data-pr-jump]').forEach(b => b.addEventListener('click', () => root.querySelector('#pr-' + b.dataset.prJump)?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
  root.querySelector('[data-pray-back]')?.addEventListener('click', () => { keepNote(); pst().i = Math.max(0, pst().i - 1); save(); rerender(); });
  root.querySelector('[data-pray-again]')?.addEventListener('click', () => { pst().i = 0; save(); rerender(); });
  // Lectio Divina: one movement at a time; finishing marks today's reading done.
  const keepLectio = () => { const L = day().lectio; if (!L) return; const w = root.querySelector('#lectio-word'), pz = root.querySelector('#lectio-prayer'); if (w) L.word = w.value.trim(); if (pz) L.prayer = pz.value.trim(); };
  root.querySelector('[data-lectio-start]')?.addEventListener('click', () => { day().lectio = { i: 0 }; save(); rerender(); });
  root.querySelector('[data-lectio-back]')?.addEventListener('click', () => { keepLectio(); day().lectio.i--; save(); rerender(); });
  root.querySelector('[data-lectio-again]')?.addEventListener('click', () => { day().lectio = { i: 0 }; save(); rerender(); });
  root.querySelectorAll('[data-lectio-rest]').forEach(b => b.addEventListener('click', () => {
    timer.start('lectio', 'Rest in His presence', [{ label: 'Be still', sec: +b.dataset.lectioRest * 60, kind: 'work' }], { onDone: () => { setPractice('presence', true); save(); toast('Amen.'); if (location.hash.startsWith('#/faith')) rerender(); } });
  }));
  root.querySelector('[data-lectio-next]')?.addEventListener('click', () => {
    keepLectio(); const L = day().lectio, p = planToday();
    if (L.i === 2 && L.prayer && !L.saved) { state.faith.journal.push({ id: uid(), date: todayKey(), kind: 'prayer', text: `${p.reading[0]}${L.word ? ` · “${L.word}”` : ''}\n${L.prayer}` }); L.saved = true; }
    L.i++;
    if (L.i >= 4) { if (!p.doneToday) (state.faith.progress[p.id] ||= {})[p.idx] = todayKey(); setPractice('pages', true); if (L.prayer) setPractice('prayer', true); }
    save(); rerender();
  });
  mountRoom(root);
  root.querySelector('[data-gift-pick]')?.addEventListener('change', e => { const d = day(); d.giftPick = +e.target.value; d.giftDone = false; save(); rerender(); });
  root.querySelector('[data-gift-done]')?.addEventListener('click', () => { const d = day(); d.giftDone = !d.giftDone; if (d.giftDone) { setStep('faith', true); toast('Amen. Used for the good of others.'); } save(); rerender(); });
  // Today: load the passage text and the "done" button.
  const pass = root.querySelector('[data-passage]');
  if (pass) {
    const r = parseRef(pass.dataset.passage.split(',')[0]);
    getBible().then(bb => {
      const vs = r ? passageText(bb, r) : [];
      pass.innerHTML = vs.length ? vs.map(v => `<p class="verse" data-pv="${esc(BOOKS[r.b])} ${r.c}:${v.v}"><sup>${v.v}</sup> ${esc(v.t)}</p>`).join('') + `<div class="row gap wrap pass-acts"><button type="button" class="lib-chip" data-pass-all>📤 Share or save this passage</button></div><p class="muted small">BSB · Tap any verse to save, share or study it · <a href="${nkjvUrl(r.b, r.c)}" target="_blank" rel="noopener">Read in NKJV ↗</a> · <a href="${tptUrl(r.b, r.c)}" target="_blank" rel="noopener">TPT ↗</a></p>` : '';
      pass.querySelectorAll('[data-pv]').forEach(p => p.addEventListener('click', () => { p.classList.add('tapped'); setTimeout(() => p.classList.remove('tapped'), 600); verseSheet(p.dataset.pv); }));
      pass.querySelector('[data-pass-all]')?.addEventListener('click', () => verseSheet(pass.dataset.passage.split(',')[0].trim()));
    }).catch(() => { pass.innerHTML = '<p class="muted small">Tap the reference above to read it.</p>'; });
  }
  root.querySelector('[data-faith-done]')?.addEventListener('click', () => {
    const p = planToday(), prog = (state.faith.progress[p.id] ||= {});
    if (p.doneToday) { delete prog[p.idx]; setPractice('pages', false); }
    else { prog[p.idx] = todayKey(); setPractice('pages', true); toast('Pages done. God is with you.'); }
    save(); rerender();
  });

  root.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => { state.faith.plan = b.dataset.plan; save(); toast('Plan chosen'); go('#/faith'); }));

  root.querySelector('[data-jsave]')?.addEventListener('click', () => {
    const text = root.querySelector('[data-jtext]').value.trim();
    if (!text) return toast('Write something first');
    state.faith.journal.push({ id: uid(), date: todayKey(), kind: root.querySelector('input[name="jk"]:checked').value, text });
    save(); toast('Saved'); rerender();
  });
  root.querySelectorAll('[data-jdel]').forEach(b => b.addEventListener('click', async () => {
    if (!(await confirmBox('Delete this entry?', 'Delete'))) return;
    state.faith.journal = state.faith.journal.filter(j => j.id !== b.dataset.jdel); save(); rerender();
  }));

  const reader = root.querySelector('[data-reader]');
  if (reader) mountReader(reader);
}

function mountReader(el) {
  const b = +el.dataset.b, c = +el.dataset.c, v1 = +el.dataset.v1 || null, v2 = +el.dataset.v2 || v1;
  state.faith.bible.last = { b, c }; save();
  const open = (bb, cc, a = '', z = '') => go(`#/faith/read/${bb}/${cc}/${a}/${z}`);
  el.querySelector('[data-book]').addEventListener('change', e => open(+e.target.value, 1));
  el.querySelector('[data-chapter]').addEventListener('change', e => open(b, +e.target.value));
  el.querySelector('[data-jump]').addEventListener('submit', e => {
    e.preventDefault();
    const r = parseRef(e.target.q.value);
    if (!r) return toast('Try a reference like "John 3:16" or "Psalm 23"');
    open(r.b, r.c, r.v1 || '', r.v2 || '');
  });
  getBible().then(bible => {
    const chs = bible[b].chapters, cc = Math.min(c, chs.length);
    el.querySelector('[data-chapter]').innerHTML = chs.map((_, i) => `<option value="${i + 1}" ${i + 1 === cc ? 'selected' : ''}>${i + 1}</option>`).join('');
    const saved = new Set(state.faith.bible.saved);
    el.querySelector('[data-verses]').innerHTML = chs[cc - 1].map((t, i) => {
      const v = i + 1, lab = `${BOOKS[b]} ${cc}:${v}`;
      return `<p class="verse ${v1 && v >= v1 && v <= v2 ? 'hl' : ''} ${saved.has(lab) ? 'saved' : ''}" data-v="${v}" id="v${v}"><sup>${v}</sup> ${esc(t)}</p>`;
    }).join('');
    if (v1) setTimeout(() => el.querySelector('#v' + v1)?.scrollIntoView({ block: 'center' }), 50);
    el.querySelector('[data-verses]').addEventListener('click', e => {
      const p = e.target.closest('[data-v]'); if (!p) return;
      // 17 Nov 2026: a tap opens the verse's actions: save and highlight, or make a declaration or a prayer.
      const lab = `${BOOKS[b]} ${cc}:${p.dataset.v}`;
      p.classList.add('tapped'); setTimeout(() => p.classList.remove('tapped'), 600);
      verseSheet(lab, on => p.classList.toggle('saved', on));
    });
    el.querySelector('[data-prev]').onclick = () => cc > 1 ? open(b, cc - 1) : b > 0 && open(b - 1, bible[b - 1].chapters.length);
    el.querySelector('[data-next]').onclick = () => cc < chs.length ? open(b, cc + 1) : b < 65 && open(b + 1, 1);
  }).catch(err => { el.querySelector('[data-verses]').innerHTML = `<p class="bad-text">Couldn't load the Bible (${esc(err.message)}). Check your connection and try again.</p>`; });
}
