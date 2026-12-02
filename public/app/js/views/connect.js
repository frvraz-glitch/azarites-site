// Coach Connect: talk to your Azarites human coach, or the Azarites AI Coach.
import { state, save } from '../store.js';
import { esc, head, tabs, toast, refLink, md } from '../ui.js';
import { ready, cache, myId, watchClient, sendMessage, markSeen, setLive, shareRhythm } from '../connect.js';
import { syncRhythm } from '../rhythm.js';
import { buildInput, getSampler, ERRORS } from '../ai.js';
import { rerender } from '../app.js';

const SUB = [['#/connect', 'Human coach', 'human'], ['#/connect/ai', 'AI coach', 'ai']];
const coachName = () => state.profile.coachName || 'Az';
const time = at => new Date(at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });

export function render(params) {
  const sub = params[0] === 'ai' ? 'ai' : 'human';
  return head('Coach Connect', 'Real people and smart tools, walking with you.', 'Connect') + tabs(SUB, sub) + (sub === 'ai' ? ai() : human());
}

// ---------- Human coach ----------
function threadHTML() {
  const msgs = cache.messages[myId()] || [];
  if (!msgs.length) return `<div class="bubble from-coach"><p>Hi${state.profile.name ? ' ' + esc(state.profile.name) : ''}, it's ${esc(coachName())}. I'm really glad you're here. Message me any time: what you're celebrating, what you're carrying, or a question. I read every message myself and reply as soon as I can.</p><span class="meta">${esc(coachName())} · welcome</span></div>`;
  return msgs.map(m => `<div class="bubble from-${m.from}"><p class="pre">${esc(m.text)}</p><span class="meta">${m.from === 'coach' ? esc(coachName()) : 'You'} · ${time(m.at)}</span></div>`).join('');
}
function human() {
  if (!ready()) return `<section class="card"><p class="h3">Your human coach</p>
    <p class="small">Messaging your coach works when you open the app from your claude.ai link while signed in.</p>
    ${state.profile.coachContact ? `<p class="small">Until then, reach ${esc(coachName())} at <b class="select">${esc(state.profile.coachContact)}</b>.</p>` : '<p class="muted small">You can add your coach\'s contact details on the Me screen.</p>'}</section>`;
  return `<section class="card coach-intro"><div class="avatar">${esc(coachName()[0] || 'A')}</div><div><p class="h3">${esc(coachName())}, your coach</p>
      <p class="muted small">A real person who cares how you're doing. Messages are private between you and your coach. Weekly calls are booked with your coach.</p></div></section>
    <section class="thread" data-thread aria-live="polite">${threadHTML()}</section>
    <form class="composer" data-send><label class="sr" for="msg">Message</label><textarea id="msg" rows="2" placeholder="Write to ${esc(coachName())}…"></textarea><button class="btn primary">Send</button></form>
    <label class="mod-row ${state.profile.shareRhythm !== false ? 'on' : ''}"><span class="mod-txt"><b>Let ${esc(coachName())} see my rhythm</b><span>Only how many days this week had a step, and the last day with one. Never what you read, wrote or logged. It helps your coach know when to reach out.</span></span><input type="checkbox" class="switch" data-share-rhythm ${state.profile.shareRhythm !== false ? 'checked' : ''} aria-label="Let my coach see my rhythm"></label>
    <p class="muted small note">Not for emergencies. If you're in danger or crisis, call 000 or Lifeline 13 11 14 (Australia).</p>`;
}

// ---------- AI coach ----------
function aiThread() {
  const msgs = state.ai.messages;
  const hello = `<div class="bubble from-ai"><p>Hi${state.profile.name ? ' ' + esc(state.profile.name) : ''}, I'm your AI Coach. I can help you think things through, plan a next step, or find Scripture for what you're facing. I know what you've shared in the app. For anything personal or heavy, your human coach is the best place to go.</p><span class="meta">AI coach</span></div>`;
  return hello + msgs.map(m => `<div class="bubble from-${m.role === 'user' ? 'client' : 'ai'}">${m.role === 'user' ? `<p class="pre">${esc(m.text)}</p>` : `<div class="md">${md(m.text)}</div>`}<span class="meta">${m.role === 'user' ? 'You' : 'AI coach'}</span></div>`).join('');
}
const STARTERS = ['Help me plan my week', 'I\'m feeling anxious today', 'What does the Bible say about rest?', 'I missed a few days. How do I start again?'];
function ai() {
  return `<section class="thread" data-ai-thread aria-live="polite">${aiThread()}</section>
    ${state.ai.messages.length ? '' : `<div class="chips starters">${STARTERS.map(s => `<button class="chip" type="button" data-starter="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}
    <form class="composer" data-ask><label class="sr" for="ask">Message the AI coach</label><textarea id="ask" rows="2" placeholder="Ask anything…"></textarea><button class="btn primary">Send</button></form>
    <div class="row between"><p class="muted small">AI can make mistakes. Check Scripture in context ${refLink('Acts 17:11')}. It is coaching and education, not treatment. In an emergency call 000; for crisis support call Lifeline 13 11 14 (Australia).</p>${state.ai.messages.length ? '<button class="link small" data-clear-ai>Clear chat</button>' : ''}</div>`;
}

// ---------- mount ----------
export function mount(root, params) {
  const scrollEnd = el => el && (el.scrollTop = el.scrollHeight, el.lastElementChild?.scrollIntoView({ block: 'end' }));
  if (params[0] !== 'ai') {
    if (!ready()) return;
    watchClient(); markSeen();
    root.querySelector('[data-share-rhythm]')?.addEventListener('change', e => { state.profile.shareRhythm = e.target.checked; state.profile.rhythmTold = true; save(); syncRhythm(shareRhythm); toast(e.target.checked ? 'Your coach can see your rhythm' : 'Rhythm sharing is off'); e.target.closest('.mod-row').classList.toggle('on', e.target.checked); });
    const th = root.querySelector('[data-thread]');
    scrollEnd(th);
    // New messages update the thread in place, so a half-typed message is never lost.
    setLive(() => { const n = root.querySelector('[data-thread]'); if (n) { n.innerHTML = threadHTML(); scrollEnd(n); markSeen(); } });
    root.querySelector('[data-send]').addEventListener('submit', async e => {
      e.preventDefault();
      const ta = root.querySelector('#msg'), text = ta.value.trim(); if (!text) return;
      ta.value = ''; ta.disabled = true;
      try { await sendMessage(text); } catch { ta.value = text; toast('Couldn\'t send. Check your connection and try again.'); }
      ta.disabled = false; ta.focus();
    });
    return;
  }
  const th = root.querySelector('[data-ai-thread]'); scrollEnd(th);
  const ask = async text => {
    text = text.trim(); if (!text) return;
    const sample = await getSampler();
    if (!sample) { toast('The AI Coach works when the app is opened from its claude.ai link.'); return; }
    state.ai.messages.push({ role: 'user', text, at: Date.now() });
    save();
    const t = root.querySelector('[data-ai-thread]');
    t.innerHTML = aiThread() + '<div class="bubble from-ai"><div class="md" data-stream><p>Thinking…</p></div><span class="meta">AI coach</span></div>';
    root.querySelector('.starters')?.remove();
    scrollEnd(t);
    const out = t.querySelector('[data-stream]');
    try {
      const r = await sample(buildInput(state.ai.messages), { cache: false, onText: ({ text: x }) => { out.innerHTML = md(x); scrollEnd(t); } });
      state.ai.messages.push({ role: 'assistant', text: r.text, at: Date.now() });
      state.ai.messages = state.ai.messages.slice(-60);
      save();
      if (!root.querySelector('[data-clear-ai]')) {
        const b = document.createElement('button'); b.className = 'link small'; b.dataset.clearAi = ''; b.textContent = 'Clear chat';
        b.addEventListener('click', () => { state.ai.messages = []; save(); rerender(); });
        root.querySelector('[data-ask]')?.nextElementSibling?.appendChild(b);
      }
    } catch (e) {
      out.textContent = e?.text ? e.text : (ERRORS[e?.code] || 'The AI Coach couldn\'t answer just now. Try again in a moment.');
      if (e?.text) { state.ai.messages.push({ role: 'assistant', text: e.text, at: Date.now() }); save(); }
    }
  };
  root.querySelector('[data-ask]').addEventListener('submit', e => { e.preventDefault(); const ta = root.querySelector('#ask'); const v = ta.value; ta.value = ''; ask(v); });
  root.querySelectorAll('[data-starter]').forEach(b => b.addEventListener('click', () => ask(b.dataset.starter)));
  root.querySelector('[data-clear-ai]')?.addEventListener('click', () => { state.ai.messages = []; save(); rerender(); });
}
