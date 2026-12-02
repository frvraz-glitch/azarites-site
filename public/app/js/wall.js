// Community prayer wall (18 Nov 2026). Clients can share a prayer request with everyone in the AZR Coach community,
// and anyone can tap "I prayed". Shared data lives in the artifact database at wall/<userId> (one doc per person):
//   { name, reqs: [{ id, text, at, answered, anon }], prayed: ["<uid>:<reqId>", ...], at }
// Rules (declared at publish): everyone signed in reads the wall; each person writes only their own doc; the owner
// (the coach) can remove anything. Nothing private is copied here unless the person chooses to share it.
import { conn } from './cloud.js';
import { state } from './store.js';

export const wallReady = () => !!(conn.db && conn.id);
const mine = () => conn.db.doc(`wall/${conn.id}`);
let docs = null, unsub = null; const subs = new Set();
const plain = o => JSON.parse(JSON.stringify(o || {}));
export function watchWall(fn) {
  if (fn) subs.add(fn);
  if (!wallReady() || unsub) return () => subs.delete(fn);
  unsub = conn.db.collection('wall').onSnapshot(s => { docs = s.docs.filter(d => d.exists).map(d => ({ uid: d.id, ...plain(d.data()) })); subs.forEach(f => f()); }, () => { unsub = null; });
  return () => subs.delete(fn);
}
const me = () => (docs || []).find(d => d.uid === conn.id) || { reqs: [], prayed: [] };
async function writeMine(patch) {
  const cur = me(), next = { name: state.profile.name || '', reqs: cur.reqs || [], prayed: cur.prayed || [], ...patch, at: Date.now() };
  await mine().set(next);
}
export async function shareRequest(text, anon) {
  const r = { id: Math.random().toString(36).slice(2, 10), text: String(text).slice(0, 160), at: Date.now(), answered: null, anon: !!anon };
  await writeMine({ reqs: [...(me().reqs || []), r].slice(-20) });
}
export async function removeRequest(id) { await writeMine({ reqs: (me().reqs || []).filter(r => r.id !== id) }); }
export async function markAnswered(id) { await writeMine({ reqs: (me().reqs || []).map(r => r.id === id ? { ...r, answered: r.answered ? null : Date.now() } : r) }); }
export async function togglePrayed(key) { const p = new Set(me().prayed || []); p.has(key) ? p.delete(key) : p.add(key); await writeMine({ prayed: [...p].slice(-400) }); }
export async function coachRemove(uid, id) { const d = (docs || []).find(x => x.uid === uid); if (!d) return; const { uid: _u, ...rest } = d; await conn.db.doc(`wall/${uid}`).set({ ...rest, reqs: (d.reqs || []).filter(r => r.id !== id) }); }
export function wallItems() {
  if (!docs) return null;
  const counts = {}; docs.forEach(d => (d.prayed || []).forEach(k => { counts[k] = (counts[k] || 0) + 1; }));
  const minePrayed = new Set(me().prayed || []);
  return docs.flatMap(d => (d.reqs || []).map(r => ({ ...r, uid: d.uid, key: `${d.uid}:${r.id}`, name: r.anon ? 'Someone' : (d.name || 'A brother'), mine: d.uid === conn.id, count: counts[`${d.uid}:${r.id}`] || 0, iPrayed: minePrayed.has(`${d.uid}:${r.id}`) })))
    .sort((a, b) => (!!a.answered - !!b.answered) || b.at - a.at);
}
