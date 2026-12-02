// Coach Connect: what a client shares with their human coach, and the coach's side of it.
// Shared items live under clients/<clientId>/ in the Coach artifact database:
//   clients/<id>                 summary (name, last message, who sent it, when each side last looked)
//   clients/<id>/messages/<m>    the DM thread
//   clients/<id>/audits/<a>      weekly and monthly Alignment Audits the client sent (with the coach's note)
//   clients/<id>/feedback/<f>    feedback the client sent
// Access rules (declared at publish): only that client and the artifact's owner (the coach) can read or write
// a client's subtree. Editors cannot. Everything else a client logs stays in their private data/users/<id>/.
import { conn } from './cloud.js';
import { state, save } from './store.js';

export const ready = () => !!(conn.db && conn.id);
export const isCoach = () => ready() && conn.owner;
export const myId = () => conn.id;

const summary = id => conn.db.doc(`clients/${id}`);
const sub = (id, name) => conn.db.collection(`clients/${id}/${name}`);

async function merge(ref, data) {
  try { await ref.update(data); }
  catch (e) { if (e?.code === 'invalid_argument') await ref.set(data); else throw e; }
}

// ---------- live cache: one subscription per thing, shared by every render ----------
export const cache = { roster: null, summary: {}, messages: {}, audits: {}, feedback: {} };
const subs = new Map();
let live = null;          // the open screen's in-place updater (keeps typed text)
let onAny = () => {};     // badge updater, set by the shell
export const setLive = fn => { live = fn; };
export const setOnAny = fn => { onAny = fn; };
const notify = () => { try { live?.(); } catch (e) { console.warn(e); } try { onAny(); } catch {} };

function watch(key, ref, store) {
  if (subs.has(key) || !ready()) return;
  subs.set(key, ref.onSnapshot(s => { store(s); notify(); }, () => subs.delete(key)));
}
// Cloud documents arrive frozen; copy them so screens can sort or edit without a read-only error.
const plain = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
const docs = s => s.docs.filter(d => d.exists).map(d => ({ id: d.id, ...plain(d.data()) }));

export function watchClient(id = conn.id) {
  if (!ready()) return;
  watch('sum:' + id, summary(id), s => { cache.summary[id] = s.exists ? plain(s.data()) : null; if (id === conn.id) adoptModules(cache.summary[id]); });
  watch('msg:' + id, sub(id, 'messages').orderBy('at').limit(300), s => { cache.messages[id] = docs(s); });
  watch('aud:' + id, sub(id, 'audits'), s => { cache.audits[id] = docs(s).sort((a, b) => (b.at || 0) - (a.at || 0)); });
  watch('fb:' + id, sub(id, 'feedback'), s => { cache.feedback[id] = docs(s).sort((a, b) => (b.at || 0) - (a.at || 0)); });
}
export function watchRoster() {
  if (!isCoach()) return;
  watch('roster', conn.db.collection('clients'), s => { cache.roster = docs(s).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)); });
}

// ---------- unread ----------
export function clientUnread() {
  const s = cache.summary[conn.id];
  return !!(s && s.lastFrom === 'coach' && (s.lastAt || 0) > (s.clientSeenAt || 0));
}
export const coachUnread = c => !!(c && ((c.lastFrom === 'client' && (c.lastAt || 0) > (c.coachSeenAt || 0)) || ((c.lastAuditAt || 0) > (c.coachSeenAt || 0)) || ((c.lastFeedbackAt || 0) > (c.coachSeenAt || 0))));
export const rosterUnread = () => (cache.roster || []).filter(coachUnread).length;

const lastStamp = {};
export async function markSeen(id = conn.id) {
  if (!ready()) return;
  const key = isCoach() && id !== conn.id ? 'coachSeenAt' : 'clientSeenAt';
  const s = cache.summary[id];
  // Nothing new since the last "seen" stamp: don't write. Without this the coach's own write comes back as a
  // snapshot, which marks seen again, and so on without end.
  const latest = Math.max(s?.lastAt || 0, key === 'coachSeenAt' ? Math.max(s?.lastAuditAt || 0, s?.lastFeedbackAt || 0) : 0);
  if (s && (s[key] || 0) >= latest) return;
  // Belt and braces (a device clock can sit behind the other side's): at most one stamp every 5 seconds per thread.
  const now = Date.now(), tk = key + ':' + id;
  if (now - (lastStamp[tk] || 0) < 5000) return;
  lastStamp[tk] = now;
  await merge(summary(id), { [key]: now }).catch(() => {});
}

// ---------- writes ----------
const clientName = () => state.profile.name || 'A client';

export async function sendMessage(text, clientId = conn.id) {
  const from = isCoach() && clientId !== conn.id ? 'coach' : 'client';
  const at = Date.now();
  await sub(clientId, 'messages').add({ from, text, at });
  const patch = { lastAt: at, lastFrom: from, lastText: text.slice(0, 140) };
  if (from === 'client') { patch.name = clientName(); patch.clientSeenAt = at; } else patch.coachSeenAt = at;
  await merge(summary(clientId), patch);
}

export async function sendAudit(id, body) {
  const at = Date.now();
  await sub(conn.id, 'audits').doc(id).set({ ...body, at });
  await merge(summary(conn.id), { name: clientName(), lastAuditAt: at });
}

export async function saveCoachNote(clientId, auditId, note) {
  const at = Date.now();
  await sub(clientId, 'audits').doc(auditId).update({ coachNote: note, coachNoteAt: at });
  await merge(summary(clientId), { lastAt: at, lastFrom: 'coach', lastText: 'Left a note on your Alignment Audit', coachSeenAt: at });
}

// The client's journey stage (a label such as "7x7 · Week 3, day 2"), so the coach's roster shows it. Never entries.
export async function shareJourney(j) {
  await merge(summary(conn.id), { name: clientName(), journey: { ...j, at: Date.now() } });
}

// The client's rhythm, only when they switched it on (26 Nov 2026): days with a step this week and the last day with one.
// Counts only, never entries. null clears it when they switch it off.
export async function shareRhythm(r) {
  await merge(summary(conn.id), { name: clientName(), rhythm: r ? { ...r, at: Date.now() } : null });
}

export async function sendFeedback(body) {
  const at = Date.now();
  await sub(conn.id, 'feedback').add({ ...body, at });
  await merge(summary(conn.id), { name: clientName(), lastFeedbackAt: at });
}

// ---------- weekly step assigned by the coach (15 Nov 2026) ----------
// Stored on the client's own summary doc (clients/<id>.assign), so only that client and the coach can read it.
// The client chooses whether to make it their step for the week; the coach sees "waiting", "accepted" or the client's own note.
export async function assignStep(clientId, text, week) {
  await merge(summary(clientId), { assign: { text, week, at: Date.now(), status: 'sent' } });
}
export async function answerAssign(status) {
  const a = cache.summary[conn.id]?.assign; if (!a) return;
  await merge(summary(conn.id), { assign: { ...a, status, answeredAt: Date.now() } });
}
export const myAssign = () => cache.summary[conn.id]?.assign || null;

// ---------- modules, set by the coach or the client (24 Nov 2026) ----------
// The client's module switches are mirrored on their summary doc (clients/<id>.mods = { on, at, from }), so the
// coach can see and change them from Coach view. The newest change wins, from either side. Only the switches are
// shared, never what the client wrote inside a module.
export async function setClientModules(clientId, on) {
  await merge(summary(clientId), { mods: { on, at: Date.now(), from: 'coach' } });
}
let pushT = null;
export function pushMyModules() {
  if (!ready()) return;
  clearTimeout(pushT);
  pushT = setTimeout(() => {
    const b = state.modules || { on: {} };
    merge(summary(conn.id), { name: clientName(), mods: { on: { ...b.on }, at: b.at || Date.now(), from: 'client' } }).catch(() => {});
  }, 700);
}
function adoptModules(s) {
  const b = (state.modules ||= { on: {} }), m = s?.mods;
  if (m && (m.at || 0) > (b.at || 0)) {
    state.modules = { on: { ...(m.on || {}) }, at: m.at, from: m.from };
    save();
    if (m.from === 'coach') dispatchEvent(new CustomEvent('azr-modules', { detail: { from: 'coach' } }));
  } else if (!m && Object.keys(b.on).length) pushMyModules(); // share the client's existing set the first time
}
