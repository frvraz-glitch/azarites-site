// AZR Coach: sign-in and cloud sync (claude.ai artifact database).
// Each person's data lives in their own private folder, data/users/<id>/, which nobody else can read,
// not even the artifact's owner. One document per section, plus one per month of daily records,
// so no document comes near the 256 KiB limit.
// Outside claude.ai (a PWA install, a local server) there is no claude.use and the app stays on the device.
import { state, onChange, replaceState, defaults } from './store.js';

const SECTIONS = ['profile', 'faith', 'fitness', 'family', 'field', 'frame', 'reviews', 'checks', 'ai', 'audits', 'temple', 'growth', 'journey', 'modules', 'prefs', 'reset'];
// 30 Nov 2026: 'modules' and 'prefs' were missing, so every sync rebuilt the state without them and the module
// switches (and the sound setting) snapped back off. They now sync like every other section.
const LATE = ['modules', 'prefs', 'reset']; // 'reset' (December Reset ticks) added 1 Dec 2026 for the same reason
const PRE_SYNC_KEY = 'azr.coaching.v1.pre-sync';

export const cloud = { mode: 'local', error: '', lastSync: null };
// What other modules (Coach Connect, the coach view) need: the database, this viewer's id and whether they own the app.
export const conn = { db: null, id: null, owner: false };
const subs = new Set();
export const onCloud = fn => { subs.add(fn); fn(cloud); return () => subs.delete(fn); };
const emit = () => subs.forEach(fn => fn(cloud));
const set = patch => { Object.assign(cloud, patch); emit(); };

let col = null;              // the viewer's collection: data/users/<id>
let applying = false;        // true while remote data is being applied (no upload)
let readOnly = false;
const sent = new Map();      // doc id → JSON last written or received
let ready = null;

// One spelling for a document whatever order its keys come back in (2 Dec 2026). The cloud returns a saved document
// with its keys in its own order, so the plain text of what was sent and what came back differed, and every save was
// taken for a change from another device: the whole screen was redrawn about a second after each tap or pause in
// typing. Comparing in this form means the app's own saves are recognised and ignored.
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(y => [y, x[y]])) : x);

// ---------- state ⇄ documents ----------
function toDocs(st) {
  const out = {};
  for (const k of SECTIONS) { if (st[k] === undefined) continue; out[k] = Array.isArray(st[k]) ? { v: st[k] } : st[k]; }
  for (const [key, d] of Object.entries(st.days || {})) {
    const id = 'days-' + key.slice(0, 7);
    (out[id] ||= { days: {} }).days[key] = d;
  }
  return out;
}
function fromDocs(docs) {
  const st = defaults();
  for (const [id, body] of Object.entries(docs)) {
    if (id.startsWith('days-')) Object.assign(st.days, body.days || {});
    else if (SECTIONS.includes(id)) st[id] = Array.isArray(st[id]) ? (body.v || []) : body;
  }
  return st;
}

// ---------- upload: only changed documents, one write at a time ----------
let timer = null, writing = false, again = false, pending = false;
function schedule() {
  if (applying || !col || readOnly) return;
  pending = true;
  clearTimeout(timer); timer = setTimeout(flush, 1200);
}
async function flush() {
  if (writing) { again = true; return; }
  writing = true; pending = false; set({ mode: 'syncing' });
  try {
    const docs = toDocs(state);
    for (const [id, body] of Object.entries(docs)) {
      const json = JSON.stringify(body), key = canon(JSON.parse(json));
      if (sent.get(id) === key) continue;
      await writeWithRetry(() => col.doc(id).set(JSON.parse(json)));
      sent.set(id, key);
    }
    // Months that no longer exist (after "Start over") are removed.
    for (const id of [...sent.keys()]) {
      if (id.startsWith('days-') && !docs[id]) { await writeWithRetry(() => col.doc(id).delete()); sent.delete(id); }
    }
    set({ mode: 'cloud', error: '', lastSync: new Date() });
  } catch (e) {
    if (e?.code === 'invalid_argument' && !cloud.lastSync) {
      // The viewer can read the page but not save (Viewer or Commenter access).
      readOnly = true;
      set({ mode: 'local', error: 'Your access lets you view but not save to the cloud. Ask your coach for Contributor access. Your entries stay on this device.' });
    } else if (e?.code === 'quota_exceeded') {
      set({ mode: 'error', error: 'The cloud storage is full. Your entries are safe on this device; let your coach know.' });
    } else {
      set({ mode: 'error', error: 'Couldn\'t sync just now. Your entries are safe on this device and will sync when you\'re back online.' });
    }
  } finally {
    writing = false;
    if (again) { again = false; schedule(); }
  }
}
async function writeWithRetry(fn) {
  try { return await fn(); }
  catch (e) {
    if (e?.code !== 'unavailable') throw e;
    await new Promise(r => setTimeout(r, 600 + Math.random() * 900));
    return fn();
  }
}

// ---------- apply what the cloud holds ----------
let waiting = false;
function applyRemote(docsById, rerender) {
  const remote = fromDocs(docsById);
  // A section the cloud has never held keeps this device's copy (it uploads on the next save).
  for (const k of LATE) if (!(k in docsById) && state[k] !== undefined) remote[k] = JSON.parse(JSON.stringify(state[k]));
  if (canon(JSON.parse(JSON.stringify(remote))) === canon(JSON.parse(JSON.stringify(state)))) return;
  applying = true;
  try { replaceState(remote); } finally { applying = false; }
  // A real change from another device: redraw, but never under someone's fingers. If they are typing, wait until
  // they leave the field.
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'range') { if (!waiting) { waiting = true; addEventListener('focusout', () => { waiting = false; setTimeout(() => rerender?.(), 50); }, { once: true }); } return; }
  rerender?.();
}

// ---------- start ----------
// Resolves once the first cloud read has landed (or the app has settled on local mode).
export function startCloud(rerender) {
  ready ||= (async () => {
    if (!window.claude?.use) return; // not on claude.ai
    set({ mode: 'connecting' });
    const giveUp = setTimeout(() => { if (cloud.mode === 'connecting') set({ mode: 'error', error: 'Can\'t reach the cloud yet. Your entries are saved on this device.' }); }, 10000);
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user ? await user.id() : null;
      if (!id) { clearTimeout(giveUp); set({ mode: 'local', error: '' }); return; }
      col = db.collection('data/users/' + id);
      conn.db = db; conn.id = id; conn.owner = await user.isOwner().catch(() => false);
      const snap = await col.get();
      clearTimeout(giveUp);
      const docs = {};
      snap.docs.forEach(d => { if (d.exists) { docs[d.id] = d.data(); sent.set(d.id, canon(d.data())); } });
      if (snap.empty) {
        // First time in the cloud: upload what this device has (if anything) and carry on.
        set({ mode: 'cloud', lastSync: new Date() });
        if (state.profile.onboarded) flush();
      } else {
        // The cloud copy wins. Keep this device's copy once, just in case.
        if (state.profile.onboarded) { try { localStorage.setItem(PRE_SYNC_KEY, JSON.stringify(state)); } catch {} }
        applyRemote(docs, rerender);
        set({ mode: 'cloud', lastSync: new Date() });
      }
      // Live: changes from the person's other devices.
      col.onSnapshot(s => {
        if (s.metadata.hasPendingWrites || writing || pending) return;
        let changed = false; const all = {};
        s.docs.forEach(d => {
          if (!d.exists) return;
          const body = d.data(), json = canon(body);
          all[d.id] = body;
          if (sent.get(d.id) !== json) { changed = true; sent.set(d.id, json); }
        });
        if (changed) { applyRemote(all, rerender); set({ mode: 'cloud', lastSync: new Date() }); }
      }, () => set({ mode: 'error', error: 'Live sync paused. Reload the app to reconnect.' }));
      onChange(schedule);
    } catch (e) {
      clearTimeout(giveUp);
      set({ mode: 'error', error: 'Couldn\'t connect to the cloud. Your entries are saved on this device.' });
      console.warn('[AZR Coach] cloud', e);
    }
  })();
  return ready;
}

// Saves still waiting go out now (e.g. before "Start over" or leaving the page).
export const syncNow = () => { if (col && !readOnly) { clearTimeout(timer); return flush(); } };
if (typeof window !== 'undefined') addEventListener('pagehide', () => { if (pending) syncNow(); });
export const isSignedIn = () => !!col;
