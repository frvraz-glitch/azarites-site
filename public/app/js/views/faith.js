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
    + (sub === 'today' ? moduleShelf('faith', [['faith.plans', '#/faith/plans'], ['faith.prayerlist', '#/faith/prayer'], ['faith.journal', '#/faith/journal'], ['faith.cards', '#/faith/cards'], ['faith.gift', '#/faith'], ['faith.sabbath', '#/sabbath']]) : '');
}

// ---------- The three practices ----------
const tick = (k, a = '✓ Done', b = 'Mark done') => { const on = practiceDone(k); return `<button class="btn small ${on ? 'ghost' : ''}" data-pr-tick="${k}" aria-pressed="${on}">${on ? a : b}</button>`; };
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
// 2 Dec 2026 (Aziel): the day's practice can be done here, not only ticked. Each gift's panel follows its own act.
// Fields: 'who' (a person: logged as an act of love in Family when Done), 'line' (one line), 'draft' (words to write
// first; the app never sends them). Everything is optional and stays on the day's own record (day().gift).
const GIFT_DO = [
  [['who', 'Who did you serve?'], ['line', 'What you did']],
  [['who', 'Who did you tell?'], ['draft', 'The truth, in a sentence or two']],
  [['who', 'Who is it for?'], ['draft', 'Write the message here first']],
  [['who', 'Who did you give to?'], ['line', 'What you gave']],
  [['line', 'The one thing you led'], ['line', 'Who it helped']],
  [['who', 'Who did you sit with?'], ['line', 'What you did']],
  [['line', 'The decision'], ['line', 'What you did about it']],
  [['line', 'The passage'], ['draft', 'What it reveals about God']],
  [['draft', 'The one thing you are asking God for']],
  [['who', 'Who did you offer to pray for?'], ['line', 'What happened']],
  [['draft', 'The situation you are bringing to God']],
  [['who', 'Who is it for?'], ['draft', 'The word, and the Scripture you tested it by']],
  [['line', 'The decision'], ['draft', 'What the Word says about it']],
  [['line', 'When you prayed']],
  [['draft', 'What you heard, and what you sense God is saying']],
];
const giftBag = i => { const d = day(); if (!d.gift || d.gift.i !== i) d.gift = { i, v: {} }; return d.gift; };
function giftPanel(i) {
  const g = giftBag(i), people = state.family.people || [];
  return `<div class="gift-do"><p class="eyebrow">Do it here</p>${GIFT_DO[i].map(([kind, label], k) => kind === 'who'
    ? `<label class="field"><span>${label}</span>${people.length ? `<select data-gift-f="${k}" data-gift-who><option value="">Choose, or write a name below</option>${people.map(x => `<option value="${esc(x.id)}" ${g.v[k] === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}
        <input data-gift-f="${k}n" maxlength="60" placeholder="${people.length ? 'Or a name' : 'A name'}" value="${esc(g.v[k + 'n'] || '')}"></label>`
    : `<label class="field"><span>${label}</span>${kind === 'draft' ? `<textarea rows="2" data-gift-f="${k}" maxlength="600" placeholder="Optional">${esc(g.v[k] || '')}</textarea>` : `<input data-gift-f="${k}" maxlength="140" placeholder="Optional" value="${esc(g.v[k] || '')}">`}</label>`).join('')}
    ${GIFT_DO[i].some(f => f[0] === 'draft') ? '<button type="button" class="link small" data-gift-copy>Copy what I wrote</button>' : ''}</div>`;
}
function giftCard() {
  const i = giftIndex(), [e, n, act, ref] = GIFTS[i], done = !!day().giftDone;
  return `<section class="card gift-card ${done ? 'is-done' : ''}"><p class="eyebrow">Gift of the Spirit · today</p>
    <div class="gift-head"><span class="gift-e" aria-hidden="true">${e}</span><label class="grow"><span class="sr">Choose a gift</span><select data-gift-pick>${GIFTS.map(([g, nm], k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${g} ${nm}</option>`).join('')}</select></label></div>
    <p class="gift-act">${esc(act)}</p><p class="small">${refLink(ref)}</p>
    ${done ? '' : giftPanel(i)}
    <button class="btn ${done ? '' : 'primary'} wide" data-gift-done>${done ? '✓ Stepped into it today (undo)' : 'Done'}</button>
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
      'Word and prayer: read today\'s passage slowly, then pray it in four short parts: Read, Reflect, Respond, Rest. Every note is optional.',
      'Ten minutes is a great start. One practice is enough on a hard day.',
    ])}
    ${practicesCard()}
    ${professCard()}
    ${presenceCard()}
    <section class="card reading practice wp-card ${done ? 'is-done' : ''}" id="pr-pages">
      <div class="row between center"><p class="eyebrow">2 · Word and prayer</p><button class="btn small ${done ? 'ghost' : ''}" data-faith-done aria-pressed="${done}">${done ? '✓ Pages done' : 'Mark Pages done'}</button></div>
      <div class="row between"><p class="muted small">${esc(p.plan.title)} · Day ${p.idx + 1} of ${p.plan.days.length}</p>${gate('faith.plans', '<a class="small" href="#/faith/plans">Change plan</a>')}</div>
      ${planMap(p.id)}
      <p class="h2">${refLink(ref)}</p>
      <p>${esc(shows)}</p>
      ${wpOpen(p) === 0 ? `<div class="passage" data-passage="${esc(ref)}"><p class="muted small">Loading the passage…</p></div>
      <div class="row gap wrap">${speakBtn('[data-passage]')}</div>
      <p class="truth"><span class="eyebrow">Speak this truth</span>${esc(truth)}</p>` : ''}
      ${p.finished ? `<p class="muted small">You've finished this plan. Pick another in <a href="#/faith/plans">Plans</a>.</p>` : ''}
      ${wpCard(p, f)}
    </section>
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

// ---------- Word and prayer (2 Dec 2026) ----------
// One exercise, four parts, for today's passage: Read · Praise, Reflect · Repent, Respond · Ask, Rest · Yield.
// It joins the old Lectio Divina flow and the P·R·A·Y stepper. State: day().wp = { i, notes: {p,r,a,y}, word, rested, jid }.
// Anchors: Psalm 1:2, 1 John 1:9, Luke 22:42, Psalm 46:10 [for Sefiel's check]. Rest is resting in God with His Word, never emptying the mind.
const WP = [
  ['Read', 'Praise', 'p', 'Read it slowly, twice if you can, aloud if you can. What do you see of God here? Thank Him for it.', 'A line of thanks, if you like'],
  ['Reflect', 'Repent', 'r', 'Where does it show you have gone your own way? Turn back, and receive His forgiveness.', 'A line, if it helps'],
  ['Respond', 'Ask', 'a', 'Pray it back to Him in your own words: for others first, then for yourself.', 'Pray it in your own words. A line if it helps.'],
  ['Rest', 'Yield', 'y', '“Not my will, but Yours.” Be still before Him. Not emptying your mind, but resting in God with His Word. Nothing to say or do.', 'What you are giving Him, if you like'],
];
// Today's exercise state. Someone part-way through the old P·R·A·Y or Lectio lands on the nearest part; notes are kept.
function wpState() {
  const d = day();
  if (!d.wp) {
    const pr = d.pray || {}, lc = d.lectio || {}, notes = { ...(pr.notes || {}) };
    if (lc.prayer && !notes.a) notes.a = lc.prayer;
    d.wp = { i: Math.min(4, Math.max(pr.i || 0, lc.i || 0)), notes, word: lc.word || '', rested: false };
  }
  return d.wp;
}
function wpSummary(W) { const p = planToday(); return [`${p.reading[0]}${W.word ? ` · “${W.word}”` : ''}`, ...WP.filter(x => W.notes[x[2]]).map(x => `${x[1]}: ${W.notes[x[2]]}`)].join('\n'); }
const wpOpen = () => Math.min(wpState().i, 4);
function wpCard(p, f) {
  const W = wpState(), i = Math.min(W.i, 4), [ref] = p.reading;
  const steps = `<ol class="wp-steps" aria-label="Four parts">${WP.map((x, n) => `<li class="${n < i ? 'ok' : ''} ${n === i ? 'on' : ''}" ${n === i ? 'aria-current="step"' : ''}><b>${n < i ? '✓' : n + 1}</b><span>${x[0]}</span><i>${x[1]}</i></li>`).join('')}</ol>`;
  if (i >= 4) return `<div class="wp" id="pr-prayer"><p class="eyebrow">Word and prayer</p>${steps}
      <p class="h2 amen">Amen.</p>${W.word ? `<p class="lectio-word">“${esc(W.word)}”</p>` : ''}<p class="muted">You met with your Father over His Word. Carry this into the day:</p>
      ${WP.filter(x => W.notes[x[2]]).map(x => `<p class="small"><b>${x[1]}:</b> ${esc(W.notes[x[2]])}</p>`).join('')}
      <button class="link small" data-wp-again>Pray through again</button></div>`;
  const [name, act, k, prompt, ph] = WP[i], fl = f[k][1];
  return `<div class="wp" id="pr-prayer"><div class="row between center"><p class="eyebrow">Word and prayer</p>${tick('prayer', '✓ Prayed', 'Mark prayed')}</div>${steps}
      <p class="pray-step"><span class="pray-l">${i + 1}</span>${name} <span class="lectio-latin">· ${act}</span></p>
      <p class="pray-prompt">${esc(prompt)}</p>
      ${i === 1 ? `<label class="wp-lab" for="wp-word">Which word or phrase stays with you?</label><input id="wp-word" maxlength="80" placeholder="One word or phrase" value="${esc(W.word || '')}" autocomplete="off">
        <p class="muted small">His forgiveness is promised: ${refLink('1 John 1:9')}.</p>` : ''}
      ${i >= 2 ? `<p class="wp-focus small"><b>${esc(f[k][0])}:</b> ${esc(fl)}</p>` : ''}
      ${i === 2 ? `<p class="muted small">${esc(PRAY[2][2])}</p>` : ''}
      ${i === 3 ? `<p class="muted small">${refLink('Luke 22:42')} · ${refLink('Psalm 46:10')}</p>
        <div class="row gap wrap wp-rest">${[1, 3, 5].map(m => `<button class="btn small ghost" data-wp-rest="${m}">${m} min of stillness</button>`).join('')}</div>
        ${W.rested ? '<p class="small wp-kept">✓ You rested with Him.</p>' : ''}` : ''}
      <label class="sr" for="wp-note">Your note, optional</label>
      <textarea id="wp-note" rows="2" maxlength="400" placeholder="${esc(ph)}">${esc(W.notes[k] || '')}</textarea>
      <div class="row between"><button class="link small wp-back" data-wp-back ${i === 0 ? 'hidden' : ''}>Back</button><button class="btn primary" data-wp-next>${i === 3 ? 'Amen' : 'Next'}</button></div></div>`;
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
export function mount(root, params) {
  mountSpeak(root);
  mountWrite(root);
  // The owner's own goal (30 Nov 2026): the tracker is switched on for Aziel once; clients turn it on in Modules.
  if (isCoach() && !state.faith.writeAuto) { state.faith.writeAuto = true; setOn('faith.write', true); save(); rerender(); return; }
  root.querySelectorAll('[data-pr-tick]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.prTick, on = !practiceDone(k); setPractice(k, on); if (on) toast(k === 'presence' ? 'Amen. He is with you.' : 'Amen.'); save(); rerender(); }));
  root.querySelectorAll('[data-pr-jump]').forEach(b => b.addEventListener('click', () => root.querySelector('#pr-' + b.dataset.prJump)?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
  // Word and prayer: one part at a time. Notes save as you type (debounced, never rebuilding the page under the cursor).
  const keepWP = () => { const W = wpState(), i = W.i, w = root.querySelector('#wp-word'), ta = root.querySelector('#wp-note'); if (i >= 4) return; if (w) W.word = w.value.trim(); if (ta) W.notes[WP[i][2]] = ta.value.trim(); };
  const journalWP = () => {
    const W = wpState(); if (!W.word && !WP.some(x => W.notes[x[2]])) return;
    const text = wpSummary(W), j = W.jid && state.faith.journal.find(e => e.id === W.jid);
    if (j) j.text = text; else { W.jid = uid(); state.faith.journal.push({ id: W.jid, date: todayKey(), kind: 'prayer', text }); }
  };
  let typing = null;
  root.querySelectorAll('#wp-note, #wp-word').forEach(el => el.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { keepWP(); save(); }, 500); }));
  root.querySelectorAll('#wp-note, #wp-word').forEach(el => el.addEventListener('blur', () => { clearTimeout(typing); keepWP(); save(); }));
  root.querySelector('[data-wp-back]')?.addEventListener('click', () => { clearTimeout(typing); keepWP(); const W = wpState(); W.i = Math.max(0, W.i - 1); save(); rerender(); });
  root.querySelector('[data-wp-again]')?.addEventListener('click', () => { const W = wpState(); W.i = 0; save(); rerender(); });
  root.querySelectorAll('[data-wp-rest]').forEach(b => b.addEventListener('click', () => {
    timer.start('wordprayer', 'Rest in His presence', [{ label: 'Be still', sec: +b.dataset.wpRest * 60, kind: 'work' }], { onDone: () => {
      setPractice('presence', true); wpState().rested = true; save(); toast('Amen. Presence is done for today.');
      // Never rebuild the page while someone is typing.
      if (location.hash.startsWith('#/faith') && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) rerender();
    } });
  }));
  root.querySelector('[data-wp-next]')?.addEventListener('click', () => {
    clearTimeout(typing); keepWP(); const W = wpState(), p = planToday();
    if (W.i === 0) { if (!p.doneToday) (state.faith.progress[p.id] ||= {})[p.idx] = todayKey(); setPractice('pages', true); }
    if (W.i === 2) { setPractice('prayer', true); journalWP(); }
    if (W.i === 3) { setPractice('prayer', true); journalWP(); toast('Amen.'); }
    W.i = Math.min(4, W.i + 1);
    save(); rerender();
  });
  mountRoom(root);
  root.querySelector('[data-gift-pick]')?.addEventListener('change', e => { const d = day(); d.giftPick = +e.target.value; d.giftDone = false; save(); rerender(); });
  // Typed words are kept as they are typed; the screen is never redrawn under the cursor.
  root.querySelectorAll('[data-gift-f]').forEach(el => el.addEventListener('input', () => { giftBag(giftIndex()).v[el.dataset.giftF] = el.value; save(); }));
  root.querySelector('[data-gift-copy]')?.addEventListener('click', async () => { const t = [...root.querySelectorAll('textarea[data-gift-f]')].map(x => x.value.trim()).filter(Boolean).join('\n'); if (!t) return toast('Nothing written yet'); try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Select the text and copy it'); } });
  root.querySelector('[data-gift-done]')?.addEventListener('click', () => { const d = day(); d.giftDone = !d.giftDone;
    if (d.giftDone) { setStep('faith', true);
      // A named person makes it an act of love in Family too (same shape as Family's own log).
      const i = giftIndex(), g = giftBag(i), wk = GIFT_DO[i].findIndex(f => f[0] === 'who');
      if (wk >= 0 && (g.v[wk] || (g.v[wk + 'n'] || '').trim()) && !g.logged) {
        const what = GIFT_DO[i].map((f, k) => f[0] !== 'who' ? (g.v[k] || '').trim() : '').filter(Boolean)[0] || GIFTS[i][1];
        state.family.log.push({ id: uid(), date: todayKey(), personId: g.v[wk] || '', how: ((g.v[wk] ? '' : (g.v[wk + 'n'] || '').trim() + ': ') + what).slice(0, 200) }); g.logged = true; }
      toast('Amen. Used for the good of others.'); }
    save(); rerender(); });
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
