// AZR Coach: app shell, router and tab bar.
import './keys.js'; // first: copies old frvr.* storage keys to azr.* before anything reads them
import { state, save, requestPersistence } from './store.js';
import { icons, esc, LOGO, toast, sheet } from './ui.js';
import * as timer from './timer.js';
import { startCloud, onCloud } from './cloud.js';
import { getBible, passageText } from './bible.js';
import { parseRef, refLabel, nkjvUrl, tptUrl } from './data/refs.js';

import * as welcome from './views/welcome.js';
import * as home from './views/home.js';
import * as faith from './views/faith.js';
import * as fitness from './views/fitness.js';
import * as family from './views/family.js';
import * as field from './views/field.js';
import * as frame from './views/frame.js';
import * as me from './views/me.js';
import * as connect from './views/connect.js';
import * as audit from './views/audit.js';
import * as feedback from './views/feedback.js';
import * as coachView from './views/coach.js';
import * as journey from './views/journey.js';
import * as evening from './views/evening.js';
import * as sabbath from './views/sabbath.js';
import * as modulesView from './views/modules.js';
import * as rites30 from './views/rites30.js';
import * as profess from './views/profess.js';
import * as reset from './views/reset.js';
import { isOn, locked } from './modules.js';
import { syncAmbient } from './ambient.js';
import { startNexus } from './nexus-coach.js';
import { startDepth } from './depth.js';
import { verseSheet } from './library.js';
import { nexusButton } from './nexus.js';
import { setLive, setOnAny, watchClient, watchRoster, clientUnread, rosterUnread, isCoach, ready } from './connect.js';

// Five pillars in the bar; Home is a floating circle at the bottom right (easy for the thumb).
const TABS = [
  ['faith', 'Faith', icons.faith],
  ['fitness', 'Fitness', icons.fitness],
  ['frame', 'Frame', icons.frame],
  ['field', 'Field', icons.field],
  ['family', 'Family', icons.family],
];
const ROUTES = { welcome, home, faith, fitness, family, field, frame, me, connect, audit, feedback, coach: coachView, journey, evening, sabbath, modules: modulesView, rites30, profess, reset };
// 24 Nov 2026: screens that belong to a Module. When the module is off, the screen shows a quiet card instead.
const ROUTE_MOD = { sabbath: 'faith.sabbath', evening: 'home.evening', 'faith/plans': 'faith.plans', 'faith/cards': 'faith.cards', 'faith/journal': 'faith.journal', 'faith/prayer': 'faith.prayerlist',
  'fitness/rest': 'fitness.rest', 'fitness/fuel': 'fitness.fuel', 'frame/transform': 'frame.transform', 'frame/declare': 'frame.library', 'frame/thoughts': 'frame.thoughts', 'frame/care': 'frame.care', 'frame/wellbeing': 'frame.wellbeing',
  reset: 'fitness.reset', 'reset/shop': 'fitness.shop', 'field/goals': 'field.goals', 'field/blueprint': 'field.path', 'field/m': 'field.path' };
const modOf = (route, params) => ROUTE_MOD[route + '/' + (params[0] || '')] || ROUTE_MOD[route];
const TAB_OF = { connect: 'home', audit: 'home', feedback: 'home', coach: 'home', me: 'home', journey: 'home', evening: 'home', sabbath: 'faith', modules: 'home', rites30: 'home', profess: 'faith', reset: 'fitness' };

// Plain-words help for each tab, opened by the ? button.
const HELP = {
  home: ['Home is your day at a glance.', [
    '<b>Today\'s Rites</b>: one simple practice for each of the five pillars. Tap one when it\'s done.',
    '<b>Plan my day</b>: give each practice a moment (after breakfast, before bed) and add quiet reminders to your phone\'s calendar. Start with one.',
    '<b>Full day?</b> Switch on the small versions. A small step is still a step, and a missed day loses nothing.',
    'Each pillar page has one guided practice. Start there.',
    '<b>Modules</b>: deeper tools, switched on with your coach after your Alignment Audit. Find them at the foot of Home.',
    '<b>✦ Go anywhere</b>: tap the gold star to jump to any screen or Bible verse.',
  ]],
  faith: ['Faith is three daily practices: Presence, Pages and Prayer.', [
    '<b>Presence</b>: a still timer with Psalm 46:10 and a soft tone. When it ends, Presence is ticked.',
    '<b>Pages</b>: today\'s reading, read slowly. Tap the speaker to hear it. <b>Bible</b> opens the whole BSB.',
    '<b>Prayer</b>: a simple guided prayer, one step at a time.',
    'One practice keeps Faith\'s rite on Home. All three raise the pillar.',
  ]],
  fitness: ['Fitness is about caring for the body God gave you: move, rest and fuel.', [
    '<b>Move</b>: pick a starting plan and log what you do. The ring fills toward 150 minutes a week.',
    '<b>Programme weeks</b>: start a four-week walk or six-week run/walk build. Repeat or move on any week; there is no behind.',
    '<b>Guided walk or run</b>: a tone and a buzz tell you when to change pace, and a short Scripture shows on screen as you go. Keep the screen on.',
    '<b>Rest</b>: breathing with a short prayer, and simple sleep habits.',
    '<b>Fuel</b>: a water vessel that fills one glass per tap, a three-question fuel check (no calories), and "How is your soul?": tap what is nearest and get a Psalm for it.',
    'If you have a health condition, check with your doctor before starting.',
  ]],
  family: ['Family is about loving your people on purpose: family, friends and church.', [
    'Add the people who matter most to you.',
    'Each day, love one person on purpose and log it.',
    'Need an idea? Try one from "Ways to love".',
  ]],
  field: ['Field is your purpose: who God made you to be and what He\'s given you to do.', [
    '<b>Your Path</b> is a step-by-step journey: Identity, Vision, Mission, Calling, Assignment, Goals, and Move forward.',
    'Each step has short modules (5–15 minutes): a little teaching, Scripture, and a few questions.',
    'Your answers build <b>My Blueprint</b>, a one-page summary you can share with your coach.',
    '<b>A brother to walk with</b>: on Weekly steps, name one brother and share this week\'s step with him through your phone\'s share sheet. You choose the person and press send.',
    'Go in order the first time. Come back and update it as life changes.',
  ]],
  connect: ['Coach Connect is where you talk with your coaches.', [
    '<b>Human coach</b>: private messages with your coach, a real person who cares how you\'re doing.',
    '<b>AI coach</b>: chat any time to think things through, plan a step or find Scripture. It knows what you\'ve shared in the app.',
    'For anything personal or heavy, message your human coach.',
  ]],
  audit: ['The Alignment Audit™ helps you and your coach see how you\'re really going.', [
    '<b>Weekly</b>: your week\'s numbers fill in by themselves. Add four short reflections and send it before your weekly call.',
    '<b>Monthly</b>: score SPIRIT (Faith), SOUL (Frame), SOMA (Fitness), SOCIAL (Family) and STEWARD (Field) from 0 to 10, with a line of evidence each, and choose one change.',
    'The monthly audit draws your five scores as a shape, with last month dashed in gold. Your coach can reply with a note on each audit. Scores are a map, not your worth.',
  ]],
  frame: ['Frame is your mind and heart, rooted in the Word and shaped by the Truth.', [
    '<b>Today</b>: receive one truth from Scripture, invite the Holy Spirit, and write one line to carry. That is your Frame step.',
    '<b>Transform</b>: write or speak what you\'re carrying. Get the lie named, what God says, words to declare and one tool for today.',
    '<b>Something heavy?</b> Name it and hand it to God, then go back to the truth.',
    '<b>Thoughts</b>: test a heavy thought against what is true and what God says.',
    '<b>Care</b>: small habits linked with better mood. <b>Help</b>: who to call, and when to see a professional.',
    '<b>Wellbeing</b>: five questions every two weeks (the WHO-5), scored out of 100, private to you. A low score points you to people who can help.',
  ]],
  journey: ['Your journey shows where you are on the coaching path.', [
    'Five stages: <b>Intake</b>, your <b>first Alignment Audit™</b>, the <b>7x7 Life Reset</b> (seven weeks, then a Day 50 Jubilee rest), <b>monthly audits</b>, and <b>Ebenezer stones</b> along the way.',
    'Each stage fills in from what you already do. The gold button is your one next step.',
    'Nothing is ever taken away. Step off and come back: that\'s a return, not a restart.',
    'Your coach sees only which stage you\'re on, never your entries.',
    'If your coach sets you a step for the week, it appears on Home. You choose whether to take it up.',
  ]],
  evening: ['Evening closes the day with God.', [
    'Read Psalm 139:23–24, then answer three short questions: what God did, what to confess, what to carry to tomorrow.',
    'Confession is bringing something into the light, knowing He is faithful to forgive (1 John 1:9). There is nothing to earn.',
    'It is private to you. Skip any night; there is no streak.',
  ]],
  sabbath: ['Sabbath and focus sets your phone up for rest.', [
    'Step-by-step cards for an iPhone <b>Focus</b> called Sabbath, a <b>Deep work</b> Focus, and <b>Screen Time</b> downtime. A web app cannot block apps itself, so you set these in your own Settings.',
    'The <b>phone-down timer</b> counts quietly and saves minutes only, on this device.',
    'Rest is a gift (Mark 2:27), not a score. No streaks, no targets.',
  ]],
  reset: ['The December Reset is 40 days of simple daily anchors, from 1 December to 9 January.', [
    '<b>Today</b>: tick the six anchors as you go. Your ticks are private to you.',
    '<b>Week</b>: the same seven-day rhythm every week, four ten-day phases, and the training sessions.',
    '<b>Food</b> and <b>Juice</b>: the plate, meal ideas and eight vegetable-first recipes. Juice goes with meals, never in place of them.',
    '<b>Ten</b>: ten health principles behind the anchors, and the ten-minute morning priming.',
    '<b>Shop</b>: a tick-off list for the week. Add your own items and clear the ticks each Saturday.',
    'General guidance only. See your GP about anything medical.',
  ]],
  modules: ['Modules keep the app simple.', [
    'Everyone starts with the core: Today\'s five rites on Home and one guided practice on each pillar.',
    'Modules are deeper tools. After your Alignment Audit, you and your coach switch on only the ones that fit this season.',
    'Turning a module off hides it; nothing you wrote is lost.',
  ]],
  feedback: ['Feedback helps shape this app.', ['Tell your coach what\'s helping, what\'s in the way and what you\'d love to see. Every message is read.']],
  coach: ['Coach view (only you see this).', ['Your clients, their messages, the audits they send and their feedback. Clients\' private logs stay private.', '<b>At a glance</b>: open a client to see their stage, last audit, last message and the step you set this week on one card.', '<b>A step for this week</b>: type one small step and send it. The client chooses whether to make it their step; you see if they did.']],
  me: ['Your profile and settings.', [
    'Change your name and add your coach\'s details.',
    'Your entries are private to you. Download a backup now and then, and restore it on a new phone.',
  ]],
};

// 22 Nov 2026: remember the screen you were on, so a reload (claude.ai reloads the page when the app updates, and phones
// reload apps left in the background) brings you back there instead of Home. Home only when you tap Home.
const ROUTE_KEY = 'azr.route';
const lastRoute = () => { try { const r = JSON.parse(localStorage.getItem(ROUTE_KEY) || 'null'); return r && Date.now() - r.at < 12 * 36e5 && /^#\/[\w/%-]*$/.test(r.h) ? r.h : null; } catch { return null; } };
const keepRoute = h => { try { localStorage.setItem(ROUTE_KEY, JSON.stringify({ h, at: Date.now() })); } catch {} };
let routeHash = (location.hash.startsWith('#/') && location.hash) || lastRoute() || '#/home';
export function go(h) {
  routeHash = h; keepRoute(h);
  try { history.replaceState(null, '', h); } catch { try { location.hash = h; } catch {} }
  rerender({ keepScroll: false });
}
window.__go = go;

function parseHash() {
  const h = routeHash.replace(/^#\/?/, '') || 'home';
  const [route, ...rest] = h.split('/');
  let r = ROUTES[route] ? route : 'home';
  if (!state.profile.onboarded) r = 'welcome';
  return { route: r, params: rest.map(decodeURIComponent) };
}

let current = null;
export function rerender({ keepScroll = true } = {}) {
  const { route, params } = parseHash();
  const mod = ROUTES[route];
  const main = document.getElementById('main');
  const y = window.scrollY;
  const key = route + '/' + params.join('/');
  setLive(null);
  try {
    const m = modOf(route, params);
    if (m && !isOn(m)) main.innerHTML = `<a class="back" href="#/${TAB_OF[route] || route}">${icons.back}Back</a>` + locked(m);
    else { main.innerHTML = mod.render(params); mod.mount?.(main, params); }
  } catch (err) {
    console.error(`[AZR Coach] #/${key} failed`, err);
    main.innerHTML = `<section class="card"><p class="eyebrow">Something went wrong</p><p class="h3">This screen didn't load.</p>
      <p class="muted small">Your data is safe. ${esc(String(err?.message || err).slice(0, 120))}</p>
      <a class="btn primary" href="#/home">Back to Home</a></section>`;
  }
  if (key !== current) { window.scrollTo(0, 0); current = key; }
  else if (keepScroll) window.scrollTo(0, y);
  document.body.dataset.route = route;
  document.querySelectorAll('.tabbar a, .home-fab').forEach(a => a.classList.toggle('on', a.dataset.tab === (TAB_OF[route] || route)));
  const label = { me: 'Me', welcome: 'Welcome', connect: 'Connect', audit: 'Alignment Audit', coach: 'Coach view', journey: 'Your journey', evening: 'Evening', sabbath: 'Sabbath and focus', modules: 'Modules', rites30: 'RITES 30', profess: 'Profess this daily', reset: 'December Reset' }[route] || route[0].toUpperCase() + route.slice(1);
  document.title = `Azarites · ${label}`;
}

function shell() {
  document.getElementById('app').innerHTML = `
    <header class="topbar">
      <a href="#/home" class="brand" aria-label="Home"><span class="logo">${LOGO}</span><span class="wordmark"><img src="img/azarites-wordmark.svg" alt="Azarites"><small>COACH</small></span></a>
      <a href="#/me" id="sync-pill" class="sync-pill" hidden></a>
      <a href="#/fitness/rest" id="timer-pill" class="timer-pill" hidden></a>
      <a href="#/coach" id="coach-pill" class="coach-pill" hidden>Coach<i id="coach-badge" hidden></i></a>
      ${nexusButton()}
      <a href="#/connect" class="icon-btn chat-btn" aria-label="Coach Connect">${icons.chat}<i id="chat-badge" class="badge" hidden></i></a>
      <button type="button" class="icon-btn" id="help-btn" aria-label="How this screen works">${icons.help}</button>
      <a href="#/me" class="icon-btn" aria-label="Me and settings">${icons.me}</a>
    </header>
    <main id="main" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main">
      ${TABS.map(([id, label, ic]) => `<a href="#/${id}" data-tab="${id}"><span class="ic">${ic}</span><span>${label}</span></a>`).join('')}
    </nav>
    <a href="#/home" class="home-fab" data-tab="home" aria-label="Home">${icons.home}</a>`;
  document.getElementById('help-btn').addEventListener('click', () => {
    const { route } = parseHash();
    const [title, lines] = HELP[route] || HELP.home;
    sheet(`<p class="eyebrow">How this works</p><p class="h3">${title}</p><ul class="help-list">${lines.map(l => `<li>${l}</li>`).join('')}</ul>
      <p class="muted small">New here? The <a href="#/home" data-close-sheet>Home</a> screen has a "Start here" guide.</p>`);
  });
}

function timerPill() {
  const pill = document.getElementById('timer-pill');
  timer.subscribe(s => {
    syncAmbient(s);
    if (!s) { pill.hidden = true; document.querySelectorAll('[data-breath]').forEach(el => el.classList.remove('running')); return; }
    // The Be still timer shows as its own circle in Faith, so the top pill steps aside while that card is on screen.
    pill.hidden = !!document.querySelector(`[data-rt="${String(s.id)}"]`);
    pill.setAttribute('href', String(s.id).startsWith('still') ? '#/faith' : s.id === 'phonedown' ? '#/sabbath' : '#/fitness/rest'); // the Faith timer stays in Faith
    pill.innerHTML = `<span class="dot"></span>${esc(s.phase.label)} · ${timer.fmt(s.leftMs / 1000)}`;
    document.querySelectorAll('[data-breath]').forEach(el => {
      el.classList.add('running');
      el.dataset.kind = s.phase.kind;
      const l = el.querySelector('[data-b-label]'); if (l) l.textContent = s.phase.label;
      const w = el.querySelector('[data-b-word]'); if (w) w.textContent = s.phase.kind === 'inhale' ? el.dataset.w1 : s.phase.kind === 'exhale' ? el.dataset.w2 : '';
      const t = el.querySelector('[data-b-time]'); if (t) t.textContent = timer.fmt(s.leftMs / 1000);
      el.style.setProperty('--dur', s.phase.sec + 's');
    });
  });
}

function syncPill() {
  const el = document.getElementById('sync-pill');
  const LABEL = { connecting: 'Connecting…', syncing: 'Saving…', cloud: 'Synced', error: 'Offline' };
  onCloud(c => {
    el.hidden = c.mode === 'local';
    el.dataset.mode = c.mode;
    el.textContent = LABEL[c.mode] || '';
    el.title = c.error || (c.mode === 'cloud' ? 'Saved to your private cloud space' : '');
    document.querySelectorAll('[data-sync-status]').forEach(n => n.innerHTML = syncText(c));
  });
}
function badges() {
  const cb = document.getElementById('chat-badge'); if (cb) cb.hidden = !clientUnread();
  const rb = document.getElementById('coach-badge'); if (rb) { const n = isCoach() ? rosterUnread() : 0; rb.hidden = !n; rb.textContent = n || ''; }
}
export function syncText(c) {
  if (c.mode === 'cloud' || c.mode === 'syncing') return `<span class="ok-text">● Synced</span> Your entries save to your own private space and appear on every device where you open this app.${c.lastSync ? ` <span class="muted">Last saved ${c.lastSync.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.</span>` : ''}`;
  if (c.mode === 'connecting') return 'Connecting to your private cloud space…';
  if (c.error) return `<span class="amber">●</span> ${esc(c.error)}`;
  return 'Your entries are saved on this device only. Open the app from your claude.ai link while signed in to sync between devices.';
}

async function boot() {
  shell();
  startNexus(go);
  timerPill();
  syncPill();
  const cloudReady = startCloud(() => rerender());
  setOnAny(badges);
  // The coach changed this client's modules from Coach view: show them now, unless the client is mid-typing.
  addEventListener('azr-modules', () => { toast('Your coach updated your modules'); const a = document.activeElement; if (!a || !/INPUT|TEXTAREA/.test(a.tagName)) rerender(); });
  cloudReady.then(() => { if (ready()) { watchClient(); if (isCoach()) { watchRoster(); document.getElementById('coach-pill').hidden = false; } badges(); } });
  // First visit on a new device: wait briefly for the cloud copy so the welcome doesn't show to someone who already did it.
  if (!state.profile.onboarded && window.claude?.use) {
    document.getElementById('main').innerHTML = '<p class="muted center-text" style="padding:60px 0">Loading your space…</p>';
    await Promise.race([cloudReady, new Promise(r => setTimeout(r, 5000))]);
  }
  addEventListener('hashchange', () => { if (location.hash.startsWith('#/') && location.hash !== routeHash) { routeHash = location.hash; keepRoute(routeHash); rerender({ keepScroll: false }); } });
  // Scripture references open in a pop-up over the current screen, so the reader stays where they were.
  document.addEventListener('click', e => {
    const a = e.target.closest('a.ref[href^="#/faith/read/"]'); if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    const [b, c, v1, v2] = a.getAttribute('href').split('/').slice(3).map(x => x === '' ? 0 : +x);
    const r = { b, c, v1, v2 }, label = refLabel(r);
    sheet(`<p class="eyebrow">Read</p><p class="h3">${esc(label)}</p><div class="passage" data-pop><p class="muted small">Loading…</p></div>
      <div class="row gap wrap pop-acts"><a class="btn primary small" href="#/faith/read/${b}/${c}/${v1 || ''}/${v2 || ''}">📖 Open the chapter</a><a class="btn small ghost" href="${nkjvUrl(b, c)}" target="_blank" rel="noopener">NKJV ↗</a><a class="btn small ghost" href="${tptUrl(b, c)}" target="_blank" rel="noopener">TPT ↗</a></div><p class="muted small">BSB</p>`);
    getBible().then(bb => {
      const vs = passageText(bb, r), box = document.querySelector('[data-pop]'); if (!box) return;
      box.innerHTML = vs.length ? vs.map(v => `<p class="verse" data-pv="${esc(refLabel({ b, c, v1: v.v }))}"><sup>${v.v}</sup> ${esc(v.t)}</p>`).join('') + '<p class="muted small">Tap a verse to save it, or turn it into a declaration or prayer.</p>' : '<p class="muted small">Couldn\'t find that passage.</p>';
      box.addEventListener('click', e => { const p = e.target.closest('[data-pv]'); if (p) verseSheet(p.dataset.pv); });
    }).catch(() => { const box = document.querySelector('[data-pop]'); if (box) box.innerHTML = '<p class="muted small">The Bible is still downloading. Try again in a moment.</p>'; });
  }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#/"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (a.closest('.sheet')) document.querySelectorAll('.sheet-wrap').forEach(w => w.remove());
    go(a.getAttribute('href'));
  });
  addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) toast('Something went wrong. Your data is safe.'); });
  try { if (location.hash !== routeHash) history.replaceState(null, '', routeHash); } catch {}
  rerender();
  startDepth();
  requestPersistence();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !location.hostname.endsWith('claude.ai') && !location.hostname.endsWith('claudeusercontent.com')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
export { save };
boot();
