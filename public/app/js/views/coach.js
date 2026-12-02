// Coach view: only the artifact's owner (the coach) ever sees this screen.
// Roster of clients, each client's DM thread, the audits they sent (with a note back) and their feedback.
// Clients' private logs stay private: the coach sees only what each client chose to send.
import { esc, head, tabs, icons, fmtDate, toast } from '../ui.js';
import { isCoach, cache, watchRoster, watchClient, sendMessage, markSeen, saveCoachNote, coachUnread, setLive, assignStep, setClientModules } from '../connect.js';
import { MODULES, META } from '../modules.js';
import { PILLARS, PILLAR_IDS } from '../ui.js';
import { weekStart, addDays } from '../ui.js';
import { todayKey } from '../store.js';
import { FACES } from './audit.js';
import { AREAS } from '../data/life.js';
import { rerender } from '../app.js';
import { rhythmChip } from '../rhythm.js';

const when = at => at ? new Date(at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

export function render(params) {
  if (!isCoach()) return head('Coach', '') + '<p class="muted">This screen is for your coach only.</p>';
  const [id, sub = 'chat'] = params;
  if (!id) return roster();
  const c = (cache.roster || []).find(x => x.id === id) || { id, name: 'Client' };
  const T = [[`#/coach/${id}`, 'Messages', 'chat'], [`#/coach/${id}/audits`, `Audits${(cache.audits[id] || []).length ? ' · ' + cache.audits[id].length : ''}`, 'audits'], [`#/coach/${id}/feedback`, `Feedback${(cache.feedback[id] || []).length ? ' · ' + cache.feedback[id].length : ''}`, 'feedback']];
  return `<a class="back" href="#/coach">${icons.back}All clients</a>` + head(esc(c.name || 'Client'), c.lastAt ? `Last activity ${when(c.lastAt)}` : '', 'Coach view') + glance(id, c) + tabs(T, sub)
    + (sub === 'audits' ? audits(id) : sub === 'feedback' ? feedback(id) : chat(id));
}

function roster() {
  const list = cache.roster;
  return head('Your clients', 'Only you see this screen. You see what each client sends you: messages, audits and feedback.', 'Coach view')
    + (list == null ? '<p class="muted">Loading…</p>'
      : !list.length ? '<section class="card"><p class="h3">No clients yet</p><p class="small">A client appears here when they first message you, send an Alignment Audit or give feedback. Share the app from its Share menu, then ask them to say hello in Coach Connect.</p></section>'
      : `<ul class="roster">${list.map(c => `<li><a href="#/coach/${c.id}" class="${coachUnread(c) ? 'unread' : ''}">
          <span class="avatar">${esc((c.name || '?')[0])}</span>
          <span class="r-main"><b>${esc(c.name || 'Client')}</b>${stageChip(c)}${quietChip(c)}<span class="muted small">${c.lastFrom === 'coach' ? 'You: ' : ''}${esc(c.lastText || (c.lastAuditAt ? 'Sent an Alignment Audit' : c.lastFeedbackAt ? 'Sent feedback' : ''))}</span></span>
          <span class="r-side small muted">${when(Math.max(c.lastAt || 0, c.lastAuditAt || 0, c.lastFeedbackAt || 0))}${coachUnread(c) ? '<i class="dot-new" aria-label="New"></i>' : ''}</span></a></li>`).join('')}</ul>`);
}

// What a client chose to share of their rhythm (counts only). A quiet stretch is a prompt to reach out, never a mark against them.
const quietChip = c => { const r = rhythmChip(c.rhythm); return r ? `<span class="jr-chip rh-chip${r.quiet ? ' quiet' : ''}">${esc(r.text)}</span>` : ''; };
// The stage each client shares from their journey screen (clients/<id>.journey). Older clients haven't shared one yet.
const stageChip = c => `<span class="jr-chip${c.journey ? '' : ' none'}">${esc(c.journey?.label || (c.lastAuditAt ? 'Audit sent · stage not shared yet' : 'Stage not shared yet'))}</span>`;


// One card per client (15 Nov 2026): stage, last message, last audit with its numbers, and the step you set this week.
// Only what the client chose to send. Their private logs are never read.
const STATUS = { sent: 'Sent, waiting for them to see it', accepted: 'They made it their step', later: 'They will come back to it', declined: 'They chose another step' };
function glance(id, c) {
  const a = (cache.audits[id] || [])[0], m = (cache.messages[id] || []).slice(-1)[0], as = cache.summary[id]?.assign || c.assign;
  const wk = weekStart(todayKey());
  const auditLine = !a ? '<p class="muted small">No audit sent yet.</p>' : a.kind === 'monthly'
    ? `<p class="small"><b>Monthly ${esc(a.month)}:</b> ${FACES.map(([f, n]) => `${n} ${a.faces?.[f]?.score ?? '–'}`).join(' · ')}</p>${a.change ? `<p class="small muted">Their change: ${esc(a.change)}</p>` : ''}`
    : `<p class="small"><b>Week of ${a.week ? fmtDate(a.week) : ''}:</b> ${a.stats ? `check-ins ${a.stats.checkins ?? 0}${a.stats.checkins ? ' · averages ' + AREAS.map(x => `${x.name} ${a.stats.avg?.[x.id] ?? '–'}`).join(' ') : ''}` : 'sent'}</p>${a.next ? `<p class="small muted">Their next step: ${esc(a.next)}</p>` : ''}`;
  return `<section class="card glance"><p class="eyebrow">At a glance</p>
    <p class="small">${stageChip(c)}${quietChip(c)}</p>
    ${c.rhythm ? '' : '<p class="muted small">Rhythm not shared yet (they haven\'t opened the app since the update, or switched it off).</p>'}
    ${auditLine}
    <p class="small muted">${m ? `Last message (${m.from === 'coach' ? 'you' : 'them'}, ${when(m.at)}): ${esc(m.text.slice(0, 90))}` : 'No messages yet.'}</p>
    <hr class="sep">
    <p class="eyebrow">A step for this week</p>
    ${as ? `<p class="small"><b>${esc(as.text)}</b>${as.week && as.week < wk ? ' <span class="muted">(last week)</span>' : ''}<br><span class="muted">${STATUS[as.status] || ''}</span></p>` : '<p class="muted small">Nothing set yet.</p>'}
    <form class="row gap task-add" data-assign><label class="sr" for="as-in">One step for this week</label><input id="as-in" class="grow" maxlength="140" placeholder="One small step for ${esc(c.name || 'them')}"><button class="btn small">Send</button></form></section>` + modsCard(id, c);
}

// Modules for this client (24 Nov 2026). Switch them on after the Alignment Audit; their phone updates live.
// "Suggested" marks the modules for the pillar with the lowest score in their last monthly audit.
const FACE_PILLAR = { spirit: 'faith', soul: 'frame', soma: 'fitness', social: 'family', steward: 'field' };
let modsOpen = false;
const modsOf = (id, c) => cache.summary[id]?.mods || c.mods || null;
function suggestedPillar(id) {
  const a = (cache.audits[id] || []).find(x => x.kind === 'monthly'); if (!a?.faces) return null;
  const scored = FACES.map(([f]) => [f, Number(a.faces[f]?.score)]).filter(([, n]) => !isNaN(n));
  if (!scored.length) return null;
  scored.sort((x, y) => x[1] - y[1]); return FACE_PILLAR[scored[0][0]];
}
function modsCard(id, c) {
  const m = modsOf(id, c), on = m?.on || {}, sug = suggestedPillar(id), n = Object.keys(on).filter(k => META[k]).length;
  const groups = [['home', 'Home'], ...PILLAR_IDS.map(p => [p, PILLARS[p].name])];
  return `<details class="card coach-mods"${modsOpen ? ' open' : ''}><summary><span class="eyebrow">Modules</span>
      <span class="small">${n ? `${n} of ${MODULES.length} on` : 'Core only'}${m?.at ? ` <span class="muted">· changed by ${m.from === 'coach' ? 'you' : 'them'} ${when(m.at)}</span>` : ''}</span></summary>
    <p class="muted small">${m ? 'Switch on what fits this season. Their app updates straight away; they can still change it themselves.' : 'They haven\'t opened the app since modules arrived. Anything you switch on here reaches them when they do.'}${sug ? ` Their lowest score in the last monthly audit was <b>${esc(PILLARS[sug].name)}</b>, so those modules are marked.` : ''}</p>
    ${groups.map(([g, name]) => `<div class="mod-group compact"><p class="eyebrow">${esc(name)}${g === sug ? ' <span class="mod-sug">Suggested</span>' : ''}</p>
      ${MODULES.filter(x => x[1] === g).map(([mid, , emoji, title, line]) => `<label class="mod-row ${on[mid] ? 'on' : ''}">
        <span class="mod-emo" aria-hidden="true">${emoji}</span><span class="mod-txt"><b>${esc(title)}</b><span>${esc(line)}</span></span>
        <input type="checkbox" class="switch" data-cmod="${mid}" ${on[mid] ? 'checked' : ''} aria-label="${esc(title)} for ${esc(c.name || 'this client')}"></label>`).join('')}</div>`).join('')}
    <p class="muted small">What each module is and when to use it: the Modules wiki in the repo (🕹️ Coaching/modules).</p></details>`;
}

function threadHTML(id) {
  const msgs = cache.messages[id];
  if (msgs == null) return '<p class="muted small">Loading…</p>';
  if (!msgs.length) return '<p class="muted small">No messages yet.</p>';
  return msgs.map(m => `<div class="bubble ${m.from === 'coach' ? 'from-client' : 'from-coach'}"><p class="pre">${esc(m.text)}</p><span class="meta">${m.from === 'coach' ? 'You' : 'Client'} · ${when(m.at)}</span></div>`).join('');
}
function chat(id) {
  return `<section class="thread" data-thread>${threadHTML(id)}</section>
    <form class="composer" data-reply><label class="sr" for="reply">Reply</label><textarea id="reply" rows="2" placeholder="Reply with care…"></textarea><button class="btn primary">Send</button></form>`;
}

function audits(id) {
  const list = cache.audits[id];
  if (list == null) return '<p class="muted">Loading…</p>';
  if (!list.length) return '<p class="muted">No audits sent yet.</p>';
  return list.map(a => `<section class="card audit-card">
    <p class="eyebrow">${a.kind === 'monthly' ? `Monthly · ${esc(a.month)}` : `Week of ${a.week ? fmtDate(a.week) : ''}`} · sent ${when(a.at)}</p>
    ${a.kind === 'monthly'
      ? `${FACES.map(([f, n, , col]) => `<div class="face-row"><b style="color:${col}">${n}</b><span class="score-sm">${a.faces?.[f]?.score ?? '–'}${a.previous?.[f] != null ? `<small> (was ${a.previous[f]})</small>` : ''}</span><span class="small">${esc(a.faces?.[f]?.evidence || '')}</span></div>`).join('')}${a.change ? `<p class="small"><b>One change:</b> ${esc(a.change)}</p>` : ''}`
      : `${a.stats ? `<p class="small">Days per pillar: Faith ${a.stats.steps?.faith ?? 0} · Fitness ${a.stats.steps?.fitness ?? 0} · Family ${a.stats.steps?.family ?? 0} · Field ${a.stats.steps?.field ?? 0} · Frame ${a.stats.steps?.frame ?? 0}. ${a.stats.minutes} min moved, ${a.stats.love} acts of love, ${a.stats.modules} modules, ${a.stats.checkins} check-ins.</p>
         ${a.stats.checkins ? `<p class="muted small">Check-in averages: ${AREAS.map(x => `${x.name} ${a.stats.avg?.[x.id] ?? '–'}`).join(' · ')}</p>` : ''}` : ''}
        ${a.health && Object.keys(a.health).length ? `<p class="muted small">Health: ${Object.entries(a.health).map(([k, v]) => `${{ sleep: 'sleep', stepsDay: 'steps/day', weight: 'kg', rhr: 'resting HR' }[k] || k} ${esc(v)}`).join(' · ')}</p>` : ''}
        ${[['seen', 'Saw God'], ['well', 'Went well'], ['returned', 'Returned'], ['next', 'Next step']].map(([k, l]) => a[k] ? `<p class="small"><b>${l}:</b> ${esc(a[k])}</p>` : '').join('')}`}
    <label class="field"><span>Your note back</span><textarea rows="3" data-note="${esc(a.id)}">${esc(a.coachNote || '')}</textarea></label>
    <button class="btn small" data-save-note="${esc(a.id)}">${a.coachNote ? 'Update note' : 'Send note'}</button>${a.coachNoteAt ? `<span class="muted small"> Sent ${when(a.coachNoteAt)}</span>` : ''}
  </section>`).join('');
}

function feedback(id) {
  const list = cache.feedback[id];
  if (list == null) return '<p class="muted">Loading…</p>';
  if (!list.length) return '<p class="muted">No feedback yet.</p>';
  return list.map(f => `<section class="card"><p class="eyebrow">${esc(f.area)} · ${when(f.at)}${f.rating ? ` · ${f.rating}/5` : ''}</p>
    ${f.good ? `<p class="small"><b>Working:</b> ${esc(f.good)}</p>` : ''}${f.hard ? `<p class="small"><b>In the way:</b> ${esc(f.hard)}</p>` : ''}${f.idea ? `<p class="small"><b>Ideas:</b> ${esc(f.idea)}</p>` : ''}</section>`).join('');
}

export function mount(root, params) {
  if (!isCoach()) return;
  watchRoster();
  const [id, sub = 'chat'] = params;
  if (!id) { setLive(() => rerender()); return; }
  watchClient(id); markSeen(id);
  root.querySelector('[data-assign]')?.addEventListener('submit', async e => {
    e.preventDefault();
    const text = root.querySelector('#as-in').value.trim(); if (!text) return;
    try { await assignStep(id, text, weekStart(todayKey())); toast('Sent'); rerender(); } catch { toast('Couldn\'t send. Try again.'); }
  });
  root.querySelector('.coach-mods')?.addEventListener('toggle', e => { modsOpen = e.target.open; });
  root.querySelectorAll('[data-cmod]').forEach(i => i.addEventListener('change', async () => {
    const c = (cache.roster || []).find(x => x.id === id) || {};
    const on = { ...(modsOf(id, c)?.on || {}) };
    if (i.checked) on[i.dataset.cmod] = todayKey(); else delete on[i.dataset.cmod];
    i.closest('.mod-row').classList.toggle('on', i.checked);
    try { await setClientModules(id, on); } catch { i.checked = !i.checked; i.closest('.mod-row').classList.toggle('on', i.checked); toast('Couldn\'t save. Try again.'); }
  }));
  if (sub === 'chat') {
    const th = root.querySelector('[data-thread]'); th.lastElementChild?.scrollIntoView({ block: 'end' });
    setLive(() => { const n = root.querySelector('[data-thread]'); if (n) { n.innerHTML = threadHTML(id); n.lastElementChild?.scrollIntoView({ block: 'end' }); markSeen(id); } });
    root.querySelector('[data-reply]').addEventListener('submit', async e => {
      e.preventDefault();
      const ta = root.querySelector('#reply'), text = ta.value.trim(); if (!text) return;
      ta.value = '';
      try { await sendMessage(text, id); } catch { ta.value = text; toast('Couldn\'t send. Try again.'); }
    });
  } else {
    setLive(() => { if (!root.contains(document.activeElement) || document.activeElement === document.body) rerender(); });
  }
  root.querySelectorAll('[data-save-note]').forEach(b => b.addEventListener('click', async () => {
    const note = root.querySelector(`[data-note="${CSS.escape(b.dataset.saveNote)}"]`).value.trim();
    if (!note) return toast('Write a note first');
    try { await saveCoachNote(id, b.dataset.saveNote, note); toast('Note sent'); } catch { toast('Couldn\'t send the note. Try again.'); }
  }));
}
