// Custom AI chat. The conversation stays in this browser; each question goes to the server, which checks access.
import { $, esc, api, chrome } from '../store.js';
chrome();
const ai = new URLSearchParams(location.search).get('ai') || 'coach-az';
const KEY = 'az.ask.' + ai;
let thread = [];
try { thread = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(thread.slice(-40))); } catch {} };
const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');

function draw() {
  $('#main').innerHTML = `<div class="in mid" style="padding:40px 16px 64px"><div class="stack" style="margin-bottom:20px"><p class="lab">Custom AI</p><h1 style="font-size:clamp(28px,5vw,40px)">Coach Az AI</h1>
    <p class="muted small">An AI helper, not Aziel himself. For anything weighty, message Coach Az in the app. In an emergency, call your local emergency number.</p></div>
    <div class="chat"><div class="thread" id="th" aria-live="polite">${thread.length ? thread.map(m => `<div class="bub ${m.role === 'user' ? 'me' : ''}">${fmt(m.content)}</div>`).join('') : '<p class="muted small">Ask about a verse, a habit, a hard week, a next step.</p>'}</div>
    <form id="f"><label class="sr" for="q">Your question</label><textarea id="q" rows="1" placeholder="Ask anything…" required></textarea><button class="btn primary" id="go">Ask</button></form></div>
    ${thread.length ? '<p style="margin-top:10px"><button class="link small" id="clear">Clear this chat</button></p>' : ''}</div>`;
  const th = $('#th'); th.scrollTop = th.scrollHeight;
  $('#clear')?.addEventListener('click', () => { thread = []; save(); draw(); });
  $('#f').addEventListener('submit', async e => {
    e.preventDefault();
    const q = $('#q').value.trim(); if (!q) return;
    thread.push({ role: 'user', content: q }); save(); draw();
    $('#th').insertAdjacentHTML('beforeend', '<div class="bub muted" id="wait">Thinking…</div>');
    $('#go').disabled = true;
    try { const d = await api('/api/ai/chat', { ai, messages: thread }); thread.push({ role: 'assistant', content: d.text }); }
    catch (err) {
      if (err.status === 401) return location.replace('/signin/?next=' + encodeURIComponent(location.pathname + location.search));
      thread.push({ role: 'assistant', content: err.status === 403 ? 'Coach Az AI comes with the Azarites membership.' : err.message || 'The AI Coach couldn\'t answer just now. Try again in a moment.' });
    }
    save(); draw();
  });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#f').requestSubmit(); } });
}
draw();
