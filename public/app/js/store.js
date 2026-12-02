// AZR Coach: local-first store.
// Everything a client writes stays on their own device (localStorage), with a backup file they can
// export and restore. Large data (the Bible text) lives in IndexedDB.

const KEY = 'azr.coaching.v1';
const listeners = new Set();

export const todayKey = (d = new Date()) => {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function defaults() {
  return {
    version: 1,
    profile: { name: '', started: null, onboarded: false, hope: '', focus: '', coachName: '', coachContact: '', startHidden: false },
    days: {},
    faith: { plan: 'start', progress: {}, journal: [], bible: { last: { b: 42, c: 1 }, saved: [] } },
    fitness: { plan: 'walk', planPicked: false, weekGoal: 150, log: [], waterGoal: 8 },
    family: { people: [], log: [] },
    field: { answers: {}, done: {}, ikigai: { love: '', gifts: '', need: '', provide: '' }, goals: [], steps: [], nye: { statement: '', goals: {}, dump: [] } }, // nye: Vision Statement, list = the year's SMART goals (blank per pillar until written; goals{} = old v67 edits) and the brain dump
    frame: { log: [], thoughts: [] }, // Frame: mental and emotional health
    temple: { rites: {} }, // the person's own wording for their Temple rites
    reviews: [],
    checks: [], // the Life Check (five areas), kept over time
    ai: { messages: [] },           // AI Coach conversation (private)
    audits: { monthly: {}, sent: {} }, // monthly Alignment Audits; ids sent to the coach
    journey: { resets: [], shared: '' }, // 7x7 Life Reset blocks ({ start }); the stage label last shared with the coach
    growth: { invites: {}, who5: [] }, // weekly invitations kept; WHO-5 wellbeing checks (private)
  };
}

function deepMerge(base, saved) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return saved === undefined ? base : saved;
  const out = { ...base };
  for (const k of Object.keys(saved || {})) out[k] = k in base ? deepMerge(base[k], saved[k]) : saved[k];
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? deepMerge(defaults(), JSON.parse(raw)) : defaults();
  } catch (e) {
    console.warn('State load failed, using defaults', e);
    return defaults();
  }
}

export const state = load();

let saveTimer = null;
const writeNow = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.error('Save failed', e); } };
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; writeNow(); }, 120);
  listeners.forEach(fn => fn());
}
function flush() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; writeNow(); } }
if (typeof window !== 'undefined') {
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}
export const onChange = fn => (listeners.add(fn), () => listeners.delete(fn));

// One record per day, made on first use.
const dayBase = () => ({
  steps: { faith: false, fitness: false, family: false, field: false, frame: false },
  check: null,      // { spirit, mind, heart, body, people } each 1–5
  water: 0,
  prayed: false,
  gratitude: '',
});
export function day(key = todayKey()) {
  const d = (state.days[key] ||= dayBase());
  // A day saved by an older version or a backup may miss fields; fill them so counters never become NaN.
  const base = dayBase();
  for (const k of Object.keys(base)) if (d[k] === undefined || (k === 'water' && !Number.isFinite(d.water))) d[k] = base[k];
  d.steps = { ...base.steps, ...d.steps };
  return d;
}

export function replaceState(next) {
  // A deep copy first: data from the claude.ai cloud arrives frozen (read-only), and the app edits state in place.
  const merged = deepMerge(defaults(), JSON.parse(JSON.stringify(next || {})));
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, merged);
  writeNow();
  listeners.forEach(fn => fn());
}
export function resetAll() { replaceState(defaults()); }

export const exportJSON = () => JSON.stringify({ exportedAt: new Date().toISOString(), app: 'azr-coach', state }, null, 2);

// ---------- IndexedDB (Bible cache) ----------
let dbp = null;
function db() {
  return dbp ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('frvr-coaching', 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('cache')) req.result.createObjectStore('cache'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => resolve(r && 'result' in r ? r.result : undefined);
    t.onerror = () => reject(t.error);
  });
}
export const idbGet = (store, key) => tx(store, 'readonly', s => s.get(key));
export const idbSet = (store, key, val) => tx(store, 'readwrite', s => s.put(val, key));

export async function requestPersistence() {
  try { if (navigator.storage?.persist) return await navigator.storage.persist(); } catch {}
  return false;
}
