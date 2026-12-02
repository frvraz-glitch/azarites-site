// Frame: mental and emotional health. How you see things, named honestly before God.
// Christ-centred and evidence-aware: Scripture first, then simple practices from the research on mood.
// Not therapy. Anything heavy goes to a doctor, counsellor, pastor and the human coach (Help tab).
import { state, save, day, todayKey, uid } from '../store.js';
import { isOn, moduleShelf, onCount } from '../modules.js';
import { esc, head, tabs, howTo, refLink, fmtDate, toast, confirmBox, ring } from '../ui.js';
import { frameToday, setStep } from '../progress.js';
import { AREAS, SCALE } from '../data/life.js';
import { rerender, go } from '../app.js';
import { KINDS, FEEL } from '../data/truth.js';
import { getSampler, ERRORS } from '../ai.js';
import { wellbeingTab, mountWellbeing, who5Due } from './growth.js';
import { checkCard, mountCheck } from './checkin.js';
import { declareTab, mountDeclare, addDecl, decls, THEMES } from './declare.js';
import { speakBar, mountSpeakBar } from './speak.js';

// 24 Nov 2026: Today and Help are core (Help is never hidden). The rest are Modules.
const SUB_ALL = [['#/frame', 'Today', 'today'], ['#/frame/transform', 'Transform', 'transform', 'frame.transform'], ['#/frame/declare', 'Library', 'declare', 'frame.library'], ['#/frame/thoughts', 'Thoughts', 'thoughts', 'frame.thoughts'], ['#/frame/care', 'Care', 'care', 'frame.care'], ['#/frame/wellbeing', 'Wellbeing', 'wellbeing', 'frame.wellbeing'], ['#/frame/help', 'Help', 'help']];
const SUBS = () => SUB_ALL.filter(x => !x[3] || isOn(x[3]));
const FEELINGS = ['Peaceful', 'Thankful', 'Hopeful', 'Tired', 'Anxious', 'Sad', 'Angry', 'Lonely', 'Ashamed', 'Overwhelmed', 'Numb', 'Other'];

export function render(params) {
  const sub = params[0] || 'today';
  const body = sub === 'transform' ? transform(params[1]) : sub === 'declare' ? declareTab() : sub === 'thoughts' ? thoughts() : sub === 'care' ? care() : sub === 'wellbeing' ? wellbeingTab() : sub === 'help' ? help() : today();
  return head('Frame', 'Your mind and heart, rooted in the Word.') + tabs(SUBS(), sub) + body
    + (sub === 'today' ? (onCount('frame') ? '<a class="mod-more small" href="#/modules/frame">Add or remove Frame modules <span>Modules</span></a>' : '') + (onCount('frame') ? '' : moduleShelf('frame', [['frame.transform', '#/frame/transform'], ['frame.library', '#/frame/declare'], ['frame.thoughts', '#/frame/thoughts'], ['frame.care', '#/frame/care'], ['frame.wellbeing', '#/frame/wellbeing']])) : '');
}

// Set your mind: begin the day rooted in the Word and led by the Spirit, and let Truth shape mind and heart.
// [passage, the truth in one line]. Each is addressed to believers in its own context.
const TRUTHS = [ // first-person, TPT-style declarations (22 Nov 2026)
  ['Colossians 3:1-3', 'Today, I set my heart and mind on the heavenly realm, where Christ sits enthroned, for my life is hidden in Him.'],
  ['Romans 8:5-6', 'Today, I yield my mind to the Spirit of YHWH, and His life and peace flow through me.'],
  ['Philippians 4:8', 'Today, I fasten my thoughts on what is true, noble, pure and lovely, and I let beauty fill my mind.'],
  ['Romans 12:1-2', 'Today, I am transformed from the inside out as the Spirit of YHWH renews the way I think.'],
  ['Ephesians 4:22-24', 'Today, I am renewed by the Spirit of YHWH, putting away the old and putting on the new.'],
  ['Lamentations 3:21-23', 'Today, I call His faithfulness to mind, and hope rises in me; His mercies are new this morning.'],
  ['Psalm 1:1-3', 'Today, I delight in His Word, and I am planted like a flourishing tree beside His streams.'],
  ['Proverbs 4:20-23', 'Today, I keep His words close and guard my heart, for the wellspring of my life flows from it.'],
  ['John 8:31-32', 'Today, I abide in His Word, and His truth sets me free.'],
  ['Psalm 119:9-11', 'Today, I treasure His Word in my heart, and it keeps my path pure.'],
  ['Hebrews 12:1-2', 'Today, I lay aside every weight and fix my eyes on Jesus, the Author and Finisher of my faith.'],
  ['Isaiah 26:3-4', 'Today, my mind is stayed on Him, and He keeps me in perfect, unbroken peace.'],
  ['2 Timothy 1:7', 'Today, I walk in the Spirit He has given me: mighty power, overflowing love and a sound mind.'],
  ['Psalm 139:23-24', 'Today, I open my heart to You, Father; search me, know me, and lead me in the way everlasting.'],
];
const truthFor = k => { const d = Math.floor(Date.parse(k) / 864e5); return TRUTHS[((d % TRUTHS.length) + TRUTHS.length) % TRUTHS.length]; };

// 26 Nov 2026 (Aziel): a module that is switched on now lives inside Frame Today as a working card,
// not only as a tile at the foot of the page. Each card does the first step right here and opens the full tab.
let tfPending = '';
function liveModules(t) {
  const on = ['frame.transform', 'frame.library', 'frame.thoughts', 'frame.care', 'frame.wellbeing'].filter(isOn);
  if (!on.length) return '';
  const card = (id, e, eyebrow, body, href, cta) => `<section class="card lm-card" data-lm="${id}"><div class="lm-head"><span class="lm-e" aria-hidden="true">${e}</span><p class="eyebrow">${eyebrow}</p>${href ? `<a class="lm-open small" href="${href}">${cta || 'Open'} →</a>` : ''}</div>${body}</section>`;
  const out = [];
  if (isOn('frame.transform')) {
    const last = (state.frame.truths || []).slice(-1)[0];
    const lastDecl = last ? String(last.declare || '').split(/\n+/).map(l => l.replace(/\*\*/g, '').replace(/^["“]|["”]$/g, '').trim()).filter(Boolean)[0] : '';
    out.push(card('transform', '🔁', 'Transform', `<p class="lm-q">Carrying something heavy?</p>
      <form class="lm-tf" data-lm-tf><label class="sr" for="lm-tf-in">What are you carrying?</label><textarea id="lm-tf-in" rows="2" maxlength="1200" placeholder="Name the thought, worry or lie as it is."></textarea>
        <button class="btn primary wide">Bring it to the Truth →</button></form>
      ${lastDecl ? `<p class="lm-last"><span>Last truth you received</span>${esc(lastDecl.slice(0, 180))}</p>` : ''}`, '#/frame/transform', 'Transform'));
  }
  if (isOn('frame.library')) {
    const mine = decls(), pool = mine.length ? mine : THEMES.flatMap(([th, , , lines]) => lines.map(([text, ref]) => ({ text, ref, theme: th })));
    const d = pool[((Math.floor(Date.parse(t) / 864e5) % pool.length) + pool.length) % pool.length];
    out.push(card('library', '📚', mine.length ? `Declare today · from your ${mine.length} saved` : 'Declare today', `<blockquote class="lm-decl">${esc(d.text)}</blockquote>${d.ref ? `<p class="lm-ref">${refLink(d.ref)}</p>` : ''}
      <div class="row gap wrap"><a class="btn small" href="#/frame/declare">${mine.length ? 'Declare them all ▶' : 'Build my library'}</a>${mine.length ? '' : `<button type="button" class="btn small ghost" data-lm-keep="${esc(d.theme)}|${esc(d.ref)}|${esc(d.text)}">+ Keep this one</button>`}</div>`, '#/frame/declare', 'Library'));
  }
  if (isOn('frame.thoughts')) {
    const th = (state.frame.thoughts || []).slice(-1)[0];
    out.push(card('thoughts', '⚖️', 'Thought test', th ? `<p class="lm-q">Last swap · ${fmtDate(th.date)}</p><div class="lm-swap"><span class="lm-lie">${esc(String(th.tho || '').slice(0, 120))}</span><span class="lm-arrow" aria-hidden="true">→</span><span class="lm-true">${esc(String(th.truth || '').slice(0, 140))}</span></div>
      ${th.after != null && th.before != null ? `<p class="lm-meter"><span>Feeling ${th.before}/10</span><i style="--b:${th.before * 10}%;--a:${th.after * 10}%"></i><span>${th.after}/10</span></p>` : ''}`
      : '<p class="lm-q">A heavy thought on repeat? Test it against what is true.</p>', '#/frame/thoughts', th ? 'New swap' : 'Start'));
  }
  if (isOn('frame.care')) {
    const done = day().care || {}, n = CARE.filter(c => done[c[0]]).length;
    out.push(card('care', '🌿', `Care · ${n} of ${CARE.length} today`, `<div class="lm-care">${CARE.map(([id, e, name]) => `<button type="button" class="lm-ct ${done[id] ? 'on' : ''}" data-care-tick="${id}" aria-pressed="${!!done[id]}" title="${esc(name)}"><span>${e}</span><small>${esc(name)}</small></button>`).join('')}</div>
      <p class="muted small">Tap one when you've done it. A gift, not a score.</p>`, '#/frame/care', 'Why these'));
  }
  if (isOn('frame.wellbeing')) {
    const hist = [...(state.growth?.who5 || [])].sort((a, b) => a.date.localeCompare(b.date)), l = hist[hist.length - 1], due = who5Due(t);
    out.push(card('wellbeing', '📈', 'Wellbeing check', `<div class="lm-wb"><div>${l ? `<p class="lm-score">${l.score}<small> / 100</small></p><p class="muted small">${fmtDate(l.date)}</p>` : '<p class="lm-q">Five questions, one minute.</p>'}</div>
      ${hist.length > 1 ? `<div class="gw-spark lm-spark">${hist.slice(-8).map(h => `<span style="height:${Math.max(6, h.score)}%"></span>`).join('')}</div>` : ''}</div>
      ${due ? '<a class="btn primary small wide" href="#/frame/wellbeing">Your check is ready · take it now →</a>' : ''}`, '#/frame/wellbeing', 'Open'));
  }
  return `<div class="lm-wrap"><p class="lm-title">Your Frame modules</p>${out.join('')}</div>`;
}

function today() {
  const t = todayKey(), logs = frameToday(t), m = day(t).mind;
  const [ref, truth] = m?.ref ? [m.ref, m.truth] : truthFor(t);
  const set = m?.line && !m.editing;
  return `${howTo('How Frame works', ['Start early: read today\'s truth in its chapter before the phone, the news or the feeds.', 'Pray it in: ask the Holy Spirit to make it real in you. Change is His work; your part is where you set your mind.', 'Write one line to carry into the day. That counts as today\'s Frame step.', 'Come back to your line at midday and before sleep.'])}
    ${speakBar()}
    ${checkCard()}
    ${mindFlow(t, ref, truth, m, set)}
    ${liveModules(t)}
    <details class="card howto heavy" ${logs.length ? 'open' : ''}><summary><span class="eyebrow">What's on your heart today?</span></summary>
      <p class="small">Feelings are real and worth bringing to God; they are not the final word. Name it, hand it over, then go back to the truth above. ${refLink('1 Peter 5:7')}</p>
      <form data-feel><div class="choice-row">${FEELINGS.map(f => `<label class="choice"><input type="radio" name="fl" value="${f}"><span>${f}</span></label>`).join('')}</div>
        <textarea name="note" rows="2" placeholder="Optional: say it to God in your own words." aria-label="Note"></textarea>
        <button class="btn">Bring it to God</button></form>
      ${logs.length ? feelAnswer(logs[logs.length - 1].feeling) : ''}
      ${logs.length ? `<ul class="log-list">${logs.map(l => `<li><span>${esc(l.feeling)}</span><span>${esc(l.note || '')}</span><button class="link small" data-delfeel="${l.id}" aria-label="Delete">×</button></li>`).join('')}</ul>` : ''}
      <p class="small">A thought on repeat? Use <a href="#/frame/thoughts">Thoughts</a> to take it to the truth.</p>
    </details>
    <p class="muted small note">If you feel unsafe or are thinking about harming yourself, call 000 or Lifeline 13 11 14 now. <a href="#/frame/help">More help</a></p>`;
}

// Set your mind, one card at a time: Word (tap to reveal) -> Speak it -> Spirit -> Carry (one line) -> a calm finish.
// State: day.mind {ref, truth, line, at, editing} is unchanged; day.mindFlow {i, seen} only remembers which card you are on.
const MF = ['Word', 'Speak it', 'Spirit', 'Carry'];
function mindFlow(t, ref, truth, m, set) {
  const fl = day(t).mindFlow ||= { i: 0 };
  if (set) return `<section class="card set-mind mf-done is-done" aria-live="polite"><p class="eyebrow">Set your mind · today</p>
    <svg class="mf-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M20 33l8 8 17-18"/></svg>
    <p class="mf-fin">Mind set for today</p>
    <p class="mind-line">${esc(m.line)}</p>
    <p class="muted small mf-sub">${esc(truth)} ${refLink(ref)}</p>
    <div class="row gap wrap"><button class="link small" data-mind-edit>Change my line</button><button class="link small" data-mf-again>Go through it again</button></div>
    <p class="muted small">Come back to your line at midday and before sleep.</p></section>`;
  const i = Math.max(0, Math.min(fl.i || 0, 3)), seen = !!fl.seen || i > 0;
  const dots = MF.map((n, k) => `<span class="mf-d ${k < i ? 'ok' : ''} ${k === i ? 'on' : ''}" title="${n}"></span>`).join('');
  const nav = (next, last) => `<div class="row between mf-nav"><button class="link small" data-mf-back ${i === 0 ? 'hidden' : ''}>Back</button>${next}</div>`;
  let body;
  if (i === 0) body = `<p class="mf-step"><span class="ms-n">1</span>Receive the Word</p>
      <button type="button" class="mf-reveal ${seen ? 'open' : ''}" data-mf-reveal aria-expanded="${seen}"><span class="mind-truth mf-t">${esc(truth)}</span><span class="mf-hint small">Tap to reveal today's truth</span></button>
      <p class="small mf-ref ${seen ? '' : 'veil'}">${refLink(ref)} · tap to read the whole passage</p>
      ${nav(`<button class="btn primary" data-mf-next ${seen ? '' : 'disabled'}>Next</button>`)}`;
  else if (i === 1) body = `<p class="mf-step"><span class="ms-n">2</span>Speak it</p>
      <p class="mind-truth mf-big">${esc(truth)}</p>
      <div class="mf-breath" aria-hidden="true"><i></i></div>
      <p class="muted small mf-sub">Take a slow breath. Then say it out loud, gently, as a son to his Father.</p>
      ${nav('<button class="btn primary" data-mf-next>I\'ve said it</button>')}`;
  else if (i === 2) body = `<p class="mf-step"><span class="ms-n">3</span>Invite the Spirit</p>
      <p class="mind-truth mf-big">"Shape my mind and heart today, and lead me into Your perfect peace."</p>
      <p class="muted small mf-sub">Pray it in your own words. Change is His work; your part is where you set your mind. ${refLink('Romans 8:6')}</p>
      ${nav('<button class="btn primary" data-mf-next>Amen</button>')}`;
  else body = `<p class="mf-step"><span class="ms-n">4</span>Carry it</p>
      <p class="muted small">${esc(truth)} ${refLink(ref)}</p>
      <form data-mind class="stack"><label class="sr" for="mind-line">Today I set my mind on</label>
        <textarea id="mind-line" rows="2" maxlength="200" placeholder="Today I set my mind on…">${esc(m?.line || '')}</textarea>
        <div class="row between mf-nav"><button type="button" class="link small" data-mf-back>Back</button><button class="btn primary">Set my mind</button></div></form>`;
  return `<section class="card set-mind mf" data-mf data-dir="${fl.dir || 1}"><div class="row between"><p class="eyebrow">Set your mind · ${MF[i]}</p><div class="mf-dots" aria-label="Step ${i + 1} of 4">${dots}</div></div>
    <div class="mf-card" key="${i}" aria-live="polite">${body}</div></section>`;
}

// ---------- Transform: bring the lie, receive the Truth, declare it ----------
const T_RULES = `You help a Christian in the AZR Coach app bring a thought, worry, fear, doubt, temptation, lie or sense of spiritual attack to the Truth of God's Word.
Answer in exactly these five parts, each starting with its heading on its own line:
## The lie
One sentence naming the lie or distortion underneath what they wrote. Gentle, no shame.
## The truth
Two to four Bible passages, each on its own line as "Reference: the truth in one plain sentence". Use passages addressed to believers, read in their own context; never lift a promise God made to a particular person or nation as if it were a personal guarantee. Paraphrase rather than quote unless you are sure of the NKJV wording.
## Declare it
Two or three short first-person declarations, each ending with its reference in brackets, spoken to God or over oneself, drawn straight from those passages. Make them bold, passionate and expressive: vivid, heartfelt, worshipful language that stirs faith (for example "Fear does not own me. God has filled me with His Spirit of power, love and a sound mind (2 Timothy 1:7)."), while staying faithful to what the passage actually says. No exclamation marks. No "I command", "I claim", "I manifest", no prosperity or word-faith language.
## A tool for today
One simple, evidence-informed practice (for example slowing the breath, writing and testing the thought as in CBT, getting sleep, moving, telling a trusted person). Say "associated with" for observational findings. One or two sentences.
## Next step
One sentence: who to tell (their human coach, pastor or a mature believer) or what to do next.
Framework: every answer follows 2 Corinthians 10:5 (take the thought captive and bring it to Christ) and Romans 12:2 (be transformed by the renewing of the mind); name these where it helps. Rules: Christ is the hero; the Spirit renews, our part is to set our minds and stand. Sonship first: they are loved before they do anything. If they describe spiritual attack, take it seriously and point to Christ's victory (Colossians 2:15, James 4:7, Ephesians 6:10-18) without speculation, naming spirits or deliverance procedures, and note gently that tiredness, illness, isolation or unconfessed sin can feel similar. Never diagnose; you are not a therapist. If they mention self-harm, suicide, abuse or danger, begin with care and give: in Australia 000 in an emergency, Lifeline 13 11 14, 1800RESPECT 1800 737 732; and urge them to tell their human coach and someone nearby today. Always capitalise pronouns that refer to God, Jesus or the Holy Spirit (He, Him, His, You, Your, Yours when speaking to Him). Write the reference in each Truth line as "Book chapter:verse:" at the start. Under 220 words. Plain words.`;

function kindCard(k) {
  return `<section class="card truth-out"><p class="eyebrow">${esc(k.name)}</p>
    <p class="t-h">The lie</p><p class="muted">${esc(k.lie)}</p>
    <p class="t-h">The truth</p><ul class="t-list">${k.truths.map(([r, t]) => `<li><span>${esc(t)}</span> ${refLink(r)}</li>`).join('')}</ul>
    <p class="t-h">Declare it, out loud</p><p class="t-declare">${esc(k.declare)}</p>
    <p class="t-h">A tool for today</p><p><b>${esc(k.tool[0])}.</b> ${esc(k.tool[1])} <a class="small" href="${k.tool[2]}">Open</a></p>
    <button class="btn" data-t-save="${k.id}">Save to my truths</button></section>`;
}
// 17 Nov 2026: the AI answer is laid out as five calm sections (lie, truth, declare, tool, next step) with room to breathe,
// instead of one block of text. Light markdown (**bold**, *italic*) is honoured; references become Bible links.
const inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>');
const lines = body => body.split('\n').map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean);
const REF_RE = /^((?:[1-3]\s?)?[A-Z][a-z]+(?:\s(?:of\s)?[A-Z][a-z]+)*\.?\s\d+(?::\d+(?:[-–]\d+)?)?)/;
function refOrText(r) { try { return refLink(r); } catch { return esc(r); } }
const T_SEC = [
  [/lie/i, 'lie', '✕', 'The lie'],
  [/truth/i, 'truth', '✦', 'The truth'],
  [/declare/i, 'declare', '🗣', 'Declare it, out loud'],
  [/tool/i, 'tool', '🛠', 'A tool for today'],
  [/next/i, 'next', '👣', 'Next step'],
];
function aiSection(head, body) {
  const [, key, ic, label] = T_SEC.find(([re]) => re.test(head)) || [null, 'other', '•', head];
  const ls = lines(body); let inner;
  if (key === 'truth') inner = `<ul class="t-tiles">${ls.map(l => { const m = l.replace(/\*\*/g, '').match(/^(.+?):\s+(.+)$/); const ref = m && REF_RE.test(m[1].trim()) ? m[1].trim() : null;
    return `<li>${ref ? `<span class="t-tile-ref">${refOrText(ref)}</span><span class="t-tile-t">${inl(m[2])}</span>` : `<span class="t-tile-t">${inl(l)}</span>`}</li>`; }).join('')}</ul>`;
  else if (key === 'declare') inner = declList(body);
  else if (key === 'tool') { const t = ls.join(' '), m = t.match(/^(.+?[.!?])\s+(.*)$/); inner = `<p class="t-tool">${m ? `<b>${inl(m[1].replace(/\*\*/g, ''))}</b> ${inl(m[2])}` : inl(t)}</p>`; }
  else if (key === 'lie') inner = `<p class="t-lie">${inl(ls.join(' '))}</p>`;
  else inner = ls.map(l => `<p>${inl(l)}</p>`).join('');
  return `<div class="t-sec ts-${key}"><p class="t-h"><span class="t-ic" aria-hidden="true">${ic}</span>${esc(label)}</p>${inner}</div>`;
}
const declList = t => lines(String(t || '')).map(l => { l = l.replace(/^["“]\s*/, '').replace(/["”]\s*\.?$/, '').replace(/[.]?["”]?$/, ''); const m = l.match(/^(.*?)\s*[([]([^()[\]]+\d[^()[\]]*)[)\]]\s*[.!]?["”]?$/); return `<blockquote class="t-decl">${inl(m ? m[1] : l)}${m ? `<cite>${refOrText(m[2].trim())}</cite>` : ''}</blockquote>`; }).join('');
function aiCard(text) {
  const chunks = text.split(/^#{1,3}\s*/m).filter(c => c.trim());
  const parts = chunks.map(c => { const [h, ...rest] = c.split('\n'); return rest.join('\n').trim() ? aiSection(h.trim(), rest.join('\n')) : ''; }).join('');
  return parts || `<p class="pre">${esc(text)}</p>`;
}
const TF_IC = { fear: '😨', worry: '🌀', doubt: '❓', shame: '🫥', attack: '🛡️', identity: '🪞', stronghold: '⛓️', temptation: '🔥' };
function transform(kindId) {
  const k = KINDS.find(x => x.id === kindId), saved = (state.frame.truths || []).slice().reverse();
  return `${howTo('How Transform works', ['Write what you are carrying, as it is. On a phone, tap the keyboard microphone to speak it.', 'Two verses frame it: take every thought captive (2 Corinthians 10:5) and be transformed by the renewing of your mind (Romans 12:2).', 'Tap "Bring it to the Truth". You get the lie named, what God says, words to declare and one tool for today.', 'Read the passages in their chapters, then say the declaration out loud.', 'No AI? Pick what it is below for a ready answer from Scripture.'])}
    <section class="card tf-card"><p class="eyebrow">Transform ⚔️</p><p class="tf-title">Bring it to the Truth</p>
      <p class="tf-sub">Bring the thought. Expose the lie. Declare the truth.</p>
      <div class="tf-anchor">
        <blockquote><span class="tf-n">1 · Take it captive</span>“We demolish arguments and every pretension that sets itself up against the knowledge of God, and we take captive every thought to make it obedient to Christ.”<cite>${refLink('2 Corinthians 10:5')} (NIV)</cite></blockquote>
        <blockquote><span class="tf-n">2 · Be renewed</span>“Do not conform to the pattern of this world, but be transformed by the renewing of your mind.”<cite>${refLink('Romans 12:2')} (NIV)</cite></blockquote>
      </div>
      <div class="tf-flow" aria-hidden="true"><span>✍️ Name it</span><i></i><span>📖 Truth</span><i></i><span>🗣 Declare</span></div>
      <form data-transform class="tf-form"><label class="tf-q" for="t-in">What are you carrying right now?</label>
        <textarea id="t-in" rows="4" maxlength="1200" placeholder="A thought, worry, fear, doubt or temptation. Type it, or tap the keyboard mic to speak it."></textarea>
        <button class="btn primary wide">Bring it to the Truth →</button></form>
      <div class="tf-or"><span>or pick what it is</span></div>
      <div class="tf-kinds">${KINDS.map(x => `<a class="tf-kind ${x.id === kindId ? 'on' : ''}" href="#/frame/transform/${x.id}"><span aria-hidden="true">${TF_IC[x.id] || '•'}</span>${esc(x.name)}</a>`).join('')}</div>
    </section>
    <div data-t-out>${k ? kindCard(k) : ''}</div>
    ${saved.length ? `<section class="card"><p class="eyebrow">My truths</p><ul class="journal">${saved.slice(0, 20).map(x => `<li><div class="row between"><span class="muted small">${fmtDate(x.date)}</span><button class="link small" data-t-del="${x.id}" aria-label="Delete">Delete</button></div>${x.input ? `<p class="muted small">${esc(x.input)}</p>` : ''}${declList(x.declare)}</li>`).join('')}</ul></section>` : ''}
    <p class="muted small note">AI can make mistakes; test everything by the Word ${refLink('Acts 17:11')}. Not a substitute for a pastor, doctor or counsellor. In crisis call 000 or Lifeline 13 11 14.</p>`;
}
function saveTruth(entry) { (state.frame.truths ||= []).push({ id: uid(), date: todayKey(), ...entry }); save(); }

function feelAnswer(feeling) {
  const a = FEEL[feeling] || FEEL.Other;
  return `<div class="truth-out feel-answer"><p class="t-h">The truth</p><p class="mind-truth">${esc(a[1])}</p><p class="small">${refLink(a[0])}</p>
    <p class="t-h">Declare it, out loud</p><p class="t-declare">${esc(a[2])}</p>
    <p class="t-h">One step now</p><p>${esc(a[3])}</p>
    <p class="small"><a href="#/frame/transform">Go deeper in Transform</a></p></div>`;
}

// 17 Nov 2026: help for the "What is true?" step. When someone is struggling it is hard to see past the thought,
// so there are ready questions (from CBT thought records), and an AI helper that names the thinking trap,
// offers balanced alternative thoughts and truths from Scripture. Tap any line to drop it into the box.
const SWAP_Q = [
  'What evidence do I have for and against this thought?',
  'What would I say to a brother who thought this?',
  'Is this a fact, or a feeling?',
  'What is the most likely outcome, not the worst?',
  'Will this matter in a year?',
  'What does God say about me in this?',
];
const SW_RULES = `You help a Christian man in the AZR Coach app with the "What is true?" step of a thought record (CBT-style, rooted in Scripture). He may be struggling and find it hard to see past the thought, so do the noticing for him, gently.
Reply in exactly this format, nothing else:
Trap: <the one thinking trap most present, named plainly, e.g. All-or-nothing thinking, Catastrophising, Mind reading, Fortune telling, Labelling, Should statements, Discounting the positive, Emotional reasoning, Personalising> - <one short line on how it shows up here>
Alt: <a balanced, believable alternative thought in first person, one sentence>
Alt: <another, one sentence>
Alt: <another, one sentence>
Truth: <a first-person truth drawn from a passage addressed to believers> (<Book chapter:verse>)
Truth: <another> (<Book chapter:verse>)
Ask: <one gentle question that helps him test the thought>
Rules: warm, plain, no shame, no hype, no exclamation marks. Alternatives must be realistic, not forced positivity. Capitalise pronouns for God. Never diagnose. If he mentions self-harm, suicide, abuse or danger, write only: Help: Please call Lifeline 13 11 14 or 000 now, and tell your coach and someone near you today.`;
function swapOut(text) {
  const ls = text.split('\n').map(l => l.trim()).filter(Boolean), get = k => ls.filter(l => l.toLowerCase().startsWith(k + ':')).map(l => l.slice(k.length + 1).trim());
  const help = get('help')[0]; if (help) return `<div class="sw-crisis"><p><b>${esc(help)}</b></p><a class="btn" href="#/frame/help">Who to call</a></div>`;
  const trap = get('trap')[0], alts = get('alt'), truths = get('truth'), ask = get('ask')[0];
  const pick = t => `<button type="button" class="sw-pick" data-sw-pick="${esc(t)}"><span>${esc(t)}</span><i aria-hidden="true">＋</i></button>`;
  return `${trap ? `<div class="sw-trap"><span aria-hidden="true">🪤</span><p><b>${esc(trap.split(/\s[-–]\s/)[0])}</b>${trap.includes(' - ') || trap.includes(' – ') ? `<br><span class="muted">${esc(trap.split(/\s[-–]\s/).slice(1).join(' - '))}</span>` : ''}</p></div>` : ''}
    ${alts.length ? `<p class="sw-h">Another way to see it · tap to use</p>${alts.map(pick).join('')}` : ''}
    ${truths.length ? `<p class="sw-h">What God says · tap to use</p>${truths.map(pick).join('')}` : ''}
    ${ask ? `<p class="sw-ask">❓ ${esc(ask)}</p>` : ''}`;
}
function thoughts() {
  const list = state.frame.thoughts.slice().reverse();
  return `${howTo('The thought swap', ['Write what happened, in one line.', 'Write the thought that went through your mind, and how strong the feeling was (0–10).', 'Ask: what is true here? What does God say? What would I tell a friend?', 'Rate the feeling again. It may not drop to zero, and that is fine.'])}
    <section class="card"><p class="eyebrow">Thought swap</p><p class="h3">Take the thought to the truth</p>
      <p class="muted small">Paul speaks of taking every thought captive to Christ (${refLink('2 Corinthians 10:5')}) and of dwelling on what is true and honourable (${refLink('Philippians 4:8')}). This exercise is also close to a standard CBT thought record, an approach with a strong research base for anxiety and low mood.</p>
      <form class="stack" data-thought>
        <label>What happened?<input name="sit" required></label>
        <label>The thought I told myself<textarea name="tho" rows="2" required></textarea></label>
        <label>How strong was the feeling at first? <span class="muted small">0 to 10</span><input type="number" name="before" min="0" max="10" value="5" required></label>
        <label>What is true? What does God say?<textarea name="truth" rows="3" required></textarea></label>
        <div class="sw-help"><p class="sw-h">Stuck? Try one of these</p>
          <div class="sw-chips">${SWAP_Q.map(q => `<button type="button" class="sw-chip" data-sw-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
          <button type="button" class="btn ghost wide sw-ai" data-sw-ai>✨ Help me see it differently</button>
          <div data-sw-out></div></div>
        <label>How strong is the feeling now? <span class="muted small">0 to 10</span><input type="number" name="after" min="0" max="10" value="4" required></label>
        <button class="btn primary">Save</button></form></section>
    ${list.length ? `<section class="card"><p class="eyebrow">Your swaps</p><ul class="journal">${list.map(x => `<li><div class="row between"><span class="muted small">${fmtDate(x.date)} · ${x.before} → ${x.after}</span><button class="link small" data-delthought="${x.id}" aria-label="Delete">Delete</button></div>
      <p><b>${esc(x.sit)}</b></p><p class="muted small">I thought: ${esc(x.tho)}</p><p>${esc(x.truth)}</p></li>`).join('')}</ul></section>` : ''}`;
}

// 17 Nov 2026: Care as tiles. Each has one small thing to do today; tap to see why it helps, tick it when done.
const CARE = [
  ['sleep', '🌙', 'Sleep', 'Same bedtime and wake time tonight', 'Poor sleep is associated with low mood and anxiety, and sleep problems are a common early sign.', '#/fitness/rest', 'Psalm 127:2'],
  ['move', '🚶', 'Move', 'A 10-minute walk counts', 'Regular activity is associated with better mood, and reviews of trials find it helps depressive symptoms.', '#/fitness', ''],
  ['light', '☀️', 'Daylight', 'Ten minutes outside after waking', 'Morning light helps keep your body clock steady, which supports sleep and mood.', '', ''],
  ['people', '🤝', 'People', 'Message or call one person', 'Loneliness is associated with poorer mental health. Connection is part of how God made us.', '#/family', 'Hebrews 10:24-25'],
  ['breath', '🌬️', 'Breathe', 'Five slow breaths, long out-breath', 'Long, slow out-breaths calm the body. Pair them with a short prayer.', '#/fitness/rest', 'Psalm 46:10'],
  ['thanks', '🙏', 'Give thanks', 'Name three specific gifts from today', 'Naming specific things you are thankful for can lift mood a little over time. It does not replace dealing with what hurts.', '#/faith/journal', '1 Thessalonians 5:18'],
  ['scroll', '📵', 'Limit the scroll', 'One hour with no feed', 'Heavy social media use is associated with lower wellbeing for some people. Notice what a feed does to your frame.', '#/sabbath', 'Philippians 4:8'],
];
let careOpen = null;
function care() {
  const done = day().care || {}, n = CARE.filter(c => done[c[0]]).length;
  return `<section class="card care-card"><div class="row between center"><div><p class="eyebrow">Care 🌿</p><p class="h3">Small things that care for the mind</p>
      <p class="muted small">${n ? `${n} of ${CARE.length} today. Each one is a gift, not a score.` : 'Pick one or two today. Tap a tile to see why it helps.'}</p></div>${ring(n / CARE.length, { size: 56, label: `${n}/${CARE.length}`, color: '#7fd1b9' })}</div>
    <div class="care-grid">${CARE.map(([id, e, t, act, why, href, ref]) => `<div class="care-tile ${done[id] ? 'done' : ''} ${careOpen === id ? 'open' : ''}">
      <button type="button" class="care-face" data-care-open="${id}" aria-expanded="${careOpen === id}"><span class="care-e">${e}</span><b>${t}</b><span class="care-act">${act}</span></button>
      ${careOpen === id ? `<div class="care-why"><p>${esc(why)}</p>${ref ? `<p class="care-ref">${refLink(ref)}</p>` : ''}${href ? `<a class="small" href="${href}">Open →</a>` : ''}</div>` : ''}
      <button type="button" class="care-tick" data-care-tick="${id}" aria-pressed="${!!done[id]}" aria-label="${done[id] ? 'Done today' : 'Mark done today'}">${done[id] ? '✓ Done' : 'Did it'}</button></div>`).join('')}</div>
    <p class="muted small">General, widely recommended habits. "Associated with" means research links them, not that they cure or prevent anything.</p></section>`;
}

function help() {
  return `<section class="card"><p class="eyebrow">Help</p><p class="h3">You don't have to carry this alone</p>
    <p>Seek help from a doctor or counsellor if low mood, anxiety or numbness lasts more than a couple of weeks, gets in the way of daily life, or you feel unsafe. Seeking help is wise, and it is not a lack of faith. Tell someone you trust, and your coach.</p>
    <ul class="ideas">
      <li><b>Emergency</b><span class="muted small">In Australia call <a href="tel:000">000</a>. Elsewhere, your local emergency number.</span></li>
      <li><b>Lifeline (24/7)</b><span class="muted small"><a href="tel:131114">13 11 14</a> · text 0477 13 11 14</span></li>
      <li><b>Suicide Call Back Service</b><span class="muted small"><a href="tel:1300659467">1300 659 467</a></span></li>
      <li><b>Beyond Blue</b><span class="muted small"><a href="tel:1300224636">1300 22 4636</a></span></li>
      <li><b>1800RESPECT</b><span class="muted small"><a href="tel:1800737732">1800 737 732</a></span></li>
    </ul>
    <p class="muted small">If you are thinking about harming yourself, please call one of these now, then tell someone near you. You matter to God and to the people around you. ${refLink('Psalm 34:18')}</p>
    <div class="row gap wrap"><a class="btn" href="#/connect">Message your coach</a><a class="btn ghost" href="#/connect/ai">Ask the AI coach</a></div></section>`;
}

export function mount(root) {
  mountSpeakBar(root);
  mountWellbeing(root, rerender);
  mountDeclare(root);
  mountCheck(root);
  root.querySelector('[data-lm-tf]')?.addEventListener('submit', e => { e.preventDefault(); const v = root.querySelector('#lm-tf-in').value.trim(); if (!v) return toast('Write what you are carrying first'); tfPending = v; location.hash = '#/frame/transform'; });
  root.querySelector('[data-lm-keep]')?.addEventListener('click', e => { const [th, r, ...x] = e.currentTarget.dataset.lmKeep.split('|'); addDecl(x.join('|'), r, th); toast('Kept in your library'); rerender(); });
  if (tfPending) { const ta = root.querySelector('#t-in'), f = root.querySelector('[data-transform]'); if (ta && f) { ta.value = tfPending; tfPending = ''; setTimeout(() => f.requestSubmit(), 0); } }
  root.querySelector('[data-transform]')?.addEventListener('submit', async e => {
    e.preventDefault();
    const input = root.querySelector('#t-in').value.trim(); if (!input) { toast('Write what you are carrying first.'); return; }
    const out = root.querySelector('[data-t-out]'), sample = await getSampler();
    if (!sample) { out.innerHTML = '<section class="card"><p class="small">The AI part works when AZR Coach is opened from its claude.ai link. Pick what it is above for a ready answer from Scripture.</p></section>'; return; }
    out.innerHTML = '<section class="card truth-out"><p class="eyebrow">The Truth</p><div data-t-stream><p class="muted">Bringing it to the Word…</p></div></section>';
    const box = out.querySelector('[data-t-stream]');
    try {
      const r = await sample([{ role: 'user', content: `${T_RULES}\n\nWhat they are carrying:\n${input}` }], { cache: false, onText: ({ text }) => { box.innerHTML = aiCard(text); } });
      box.innerHTML = aiCard(r.text) + '<div class="row gap wrap"><button class="btn primary" data-t-decl-ai>🗣 Add to My declarations</button><button class="btn" data-t-save-ai>Save to my truths</button></div>';
      box.querySelector('[data-t-decl-ai]').addEventListener('click', () => { const n = [...box.querySelectorAll('.t-decl')].filter(q => { const c = q.cloneNode(true); c.querySelector('cite')?.remove(); return addDecl(c.textContent, q.querySelector('cite')?.textContent || ''); }).length; toast(n ? `${n} added to My declarations` : 'Already in My declarations'); });
      const m = r.text.match(/##\s*Declare it\s*\n([\s\S]*?)(\n##|$)/i);
      box.querySelector('[data-t-save-ai]').addEventListener('click', () => { saveTruth({ input, declare: (m ? m[1] : r.text).trim().slice(0, 600) }); toast('Saved'); rerender(); });
    } catch (err) { box.innerHTML = `<p class="small">${esc(err?.text || ERRORS[err?.code] || 'Couldn\'t reach the AI just now. Pick what it is above for a ready answer.')}</p>`; }
  });
  root.querySelectorAll('[data-t-save]').forEach(b => b.addEventListener('click', () => { const k = KINDS.find(x => x.id === b.dataset.tSave); saveTruth({ kind: k.id, input: '', declare: k.declare }); toast('Saved'); rerender(); }));
  root.querySelectorAll('[data-t-del]').forEach(b => b.addEventListener('click', () => { state.frame.truths = (state.frame.truths || []).filter(x => x.id !== b.dataset.tDel); save(); rerender(); }));
  root.querySelector('[data-mind]')?.addEventListener('submit', e => {
    e.preventDefault();
    const line = root.querySelector('#mind-line').value.trim();
    if (!line) { toast('Write one line to carry today.'); return; }
    const t = todayKey(), [ref, truth] = truthFor(t);
    day(t).mind = { ref, truth, line, at: Date.now() }; setStep('frame', true); day(t).mindFlow = { i: 0 }; save(); toast('Mind set. Come back to it at midday.'); rerender();
  });
  root.querySelector('[data-mind-edit]')?.addEventListener('click', () => { day().mind.editing = true; day().mindFlow = { i: 3, seen: true, dir: 1 }; save(); rerender(); });
  root.querySelector('[data-mf-again]')?.addEventListener('click', () => { day().mind.editing = true; day().mindFlow = { i: 0, seen: true, dir: -1 }; save(); rerender(); });
  // Guided "Set your mind": tap or swipe between cards.
  window.speechSynthesis?.cancel();
  const mf = root.querySelector('[data-mf]');
  if (mf) {
    const fl = () => day().mindFlow ||= { i: 0 };
    const step = d => { const f = fl(); if (d > 0 && f.i === 0 && !f.seen) return reveal(); const n = Math.max(0, Math.min(3, f.i + d)); if (n === f.i || (d > 0 && f.i === 3)) return; window.speechSynthesis?.cancel(); f.i = n; f.dir = d; save(); rerender(); };
    const reveal = () => { fl().seen = true; save(); mf.querySelector('[data-mf-reveal]')?.classList.add('open'); mf.querySelector('[data-mf-reveal]')?.setAttribute('aria-expanded', 'true'); mf.querySelector('.mf-ref')?.classList.remove('veil'); mf.querySelector('[data-mf-next]')?.removeAttribute('disabled'); };
    mf.querySelector('[data-mf-reveal]')?.addEventListener('click', reveal);
    mf.querySelector('[data-mf-next]')?.addEventListener('click', () => step(1));
    mf.querySelectorAll('[data-mf-back]').forEach(b => b.addEventListener('click', () => step(-1)));
    mf.querySelector('[data-mf-speak]')?.addEventListener('click', e => {
      const ss = window.speechSynthesis, b = e.currentTarget; if (!ss) return;
      if (ss.speaking) { ss.cancel(); b.textContent = '▶ Hear it read'; return; }
      const u = new SpeechSynthesisUtterance(mf.querySelector('.mf-big').textContent.replace(/YHWH/g, 'Yahweh')); u.lang = 'en-AU'; u.rate = 0.82; u.pitch = 0.95;
      u.onend = u.onerror = () => { b.textContent = '▶ Hear it read'; };
      b.textContent = '■ Stop'; ss.speak(u);
    });
    let x0 = null, y0 = 0;
    mf.addEventListener('touchstart', e => { if (e.target.closest('textarea,a,button')) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    mf.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1); }, { passive: true });
    mf.addEventListener('keydown', e => { if (e.target.closest('textarea,input')) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
  }
  root.querySelector('[data-feel]')?.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target.querySelector('input[name="fl"]:checked');
    if (!f) return toast('Tap a feeling first');
    state.frame.log.push({ id: uid(), date: todayKey(), feeling: f.value, note: e.target.note.value.trim() });
    save(); rerender(); document.querySelector('.feel-answer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  root.querySelectorAll('[data-delfeel]').forEach(b => b.addEventListener('click', () => { state.frame.log = state.frame.log.filter(x => x.id !== b.dataset.delfeel); save(); rerender(); }));
  root.querySelectorAll('[data-care-open]').forEach(b => b.addEventListener('click', () => { careOpen = careOpen === b.dataset.careOpen ? null : b.dataset.careOpen; rerender(); }));
  root.querySelectorAll('[data-care-tick]').forEach(b => b.addEventListener('click', () => { const d = day(), id = b.dataset.careTick; d.care ||= {}; d.care[id] = !d.care[id]; if (d.care[id]) { navigator.vibrate?.(12); toast('Well done. Thank You, Lord.'); } save(); rerender(); }));
  const th = root.querySelector('[data-thought]');
  if (th) {
    const box = th.querySelector('[name="truth"]');
    const drop = t => { box.value = (box.value.trim() ? box.value.trim() + '\n' : '') + t; box.focus(); box.dispatchEvent(new Event('input')); };
    th.querySelectorAll('[data-sw-q]').forEach(b => b.addEventListener('click', () => { box.placeholder = b.dataset.swQ; box.focus(); th.querySelectorAll('.sw-chip').forEach(x => x.classList.toggle('on', x === b)); }));
    th.querySelector('[data-sw-out]').addEventListener('click', e => { const b = e.target.closest('[data-sw-pick]'); if (b) { drop(b.dataset.swPick); b.classList.add('used'); } });
    th.querySelector('[data-sw-ai]').addEventListener('click', async () => {
      const sit = th.querySelector('[name="sit"]').value.trim(), tho = th.querySelector('[name="tho"]').value.trim(), out = th.querySelector('[data-sw-out]');
      if (!tho) { toast('Write the thought first'); th.querySelector('[name="tho"]').focus(); return; }
      const sample = await getSampler();
      if (!sample) { out.innerHTML = '<p class="muted small">The AI helper works when the app is opened from its claude.ai link. The questions above can help in the meantime.</p>'; return; }
      out.innerHTML = '<p class="muted small sw-wait">Looking at it with you…</p>';
      try {
        const r = await sample([{ role: 'user', content: `${SW_RULES}\n\nWhat happened: ${sit || '(not given)'}\nThe thought: ${tho}` }], { cache: false });
        out.innerHTML = swapOut(r.text || '');
      } catch (err) { out.innerHTML = `<p class="small">${esc(err?.text || ERRORS[err?.code] || 'Couldn\'t reach the AI just now. Try one of the questions above.')}</p>`; }
    });
  }
  root.querySelector('[data-thought]')?.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target;
    state.frame.thoughts.push({ id: uid(), date: todayKey(), sit: f.sit.value.trim(), tho: f.tho.value.trim(), before: Math.max(0, Math.min(10, +f.before.value || 0)), truth: f.truth.value.trim(), after: Math.max(0, Math.min(10, +f.after.value || 0)) });
    save(); toast('Saved'); rerender();
  });
  root.querySelectorAll('[data-delthought]').forEach(b => b.addEventListener('click', async () => {
    if (await confirmBox?.('Delete this thought swap?')) { state.frame.thoughts = state.frame.thoughts.filter(x => x.id !== b.dataset.delthought); save(); rerender(); }
  }));
}
