// Azarites runtime for the member app on azarites.com.
// The Coach app was written for claude.ai, where it reaches its database, the signed-in person, Claude and
// downloads through window.claude.use(name). This file gives it the same four things, backed by azarites.com's
// own server (/api/db/*, /api/me, /api/ai/sample). Every call is checked on the server: signed in, a member,
// and allowed to touch that exact document (see lib/access.js). Nothing here can widen access.
(() => {
  if (window.claude?.use) return; // running on claude.ai: leave its runtime alone

  const err = (code, message) => Object.assign(new Error(message || code), { code });
  async function api(path, payload) {
    let r;
    try {
      r = await fetch(path, { method: payload ? 'POST' : 'GET', credentials: 'same-origin', headers: payload ? { 'Content-Type': 'application/json' } : {}, body: payload ? JSON.stringify(payload) : undefined });
    } catch { throw err('unavailable', 'Offline'); }
    if (r.status === 401) { location.href = '/signin/?next=' + encodeURIComponent(location.pathname); throw err('unauthenticated'); }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = err(data.code || (r.status === 403 ? 'permission_denied' : r.status === 429 ? 'rate_limited' : r.status === 413 || r.status === 404 ? 'invalid_argument' : 'unavailable'), data.error);
      if (['budget', 'rate_limited', 'not_configured'].includes(e.code) && path.startsWith('/api/ai/')) e.text = data.error; // the app shows e.text as the coach's reply
      throw e;
    }
    return data;
  }

  const me = api('/api/me').then(d => d.user);

  // ---------- documents ----------
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const docSnap = (id, data) => ({ id, exists: data != null, data: () => clone(data), metadata: { hasPendingWrites: false } });
  const querySnap = docs => ({ docs: docs.map(d => docSnap(d.id, d.data)), empty: !docs.length, size: docs.length, metadata: { hasPendingWrites: false } });
  const split = path => { const p = String(path).split('/'); return { col: p.slice(0, -1).join('/'), id: p[p.length - 1] }; };

  // Live updates: a shared poller per collection or document. Fast while the app is on screen, slow when hidden.
  const pollers = new Map();
  function poll(key, read, cb, onErr) {
    let p = pollers.get(key);
    if (!p) {
      p = { subs: new Set(), last: null, timer: null };
      const tick = async () => {
        try {
          const v = await read(), j = JSON.stringify(v);
          if (j !== p.last) { p.last = j; p.subs.forEach(s => s.cb(v)); }
        } catch (e) { p.subs.forEach(s => s.onErr?.(e)); }
        p.timer = setTimeout(tick, document.hidden ? 30000 : 6000);
      };
      p.kick = () => { clearTimeout(p.timer); tick(); };
      pollers.set(key, p);
      tick();
    } else if (p.last != null) setTimeout(() => cb(JSON.parse(p.last)), 0);
    const sub = { cb, onErr };
    p.subs.add(sub);
    return () => { p.subs.delete(sub); if (!p.subs.size) { clearTimeout(p.timer); pollers.delete(key); } };
  }
  const kick = col => pollers.forEach((p, k) => { if (k.startsWith('c:' + col) || k.startsWith('d:' + col + '/')) setTimeout(p.kick, 300); });
  addEventListener('visibilitychange', () => { if (!document.hidden) pollers.forEach(p => p.kick()); });

  function docRef(col, id) {
    const read = async () => (await api('/api/db/get', { col, id })).doc?.data ?? null;
    return {
      id, path: col + '/' + id,
      async get() { return docSnap(id, await read()); },
      async set(data) { await api('/api/db/set', { col, id, data: clone(data) }); kick(col); },
      async update(data) { await api('/api/db/set', { col, id, data: clone(data), merge: true }); kick(col); },
      async delete() { await api('/api/db/delete', { col, id }); kick(col); },
      onSnapshot(cb, onErr) { return poll('d:' + col + '/' + id, read, v => cb(docSnap(id, v)), onErr); },
    };
  }
  function query(col, order = null, max = null) {
    const read = async () => {
      let docs = (await api('/api/db/get', { col })).docs || [];
      if (order) docs = docs.slice().sort((a, b) => { const x = a.data?.[order.f], y = b.data?.[order.f]; return (x > y ? 1 : x < y ? -1 : 0) * (order.dir === 'desc' ? -1 : 1); });
      if (max) docs = order?.dir === 'desc' ? docs.slice(0, max) : docs.slice(-max);
      return docs;
    };
    return {
      orderBy: (f, dir = 'asc') => query(col, { f, dir }, max),
      limit: n => query(col, order, n),
      async get() { return querySnap(await read()); },
      onSnapshot(cb, onErr) { return poll('c:' + col + JSON.stringify([order, max]), read, v => cb(querySnap(v)), onErr); },
    };
  }
  function collection(col) {
    return Object.assign(query(col), {
      path: col,
      doc: id => docRef(col, id || crypto.randomUUID().replace(/-/g, '').slice(0, 20)),
      async add(data) { const r = await api('/api/db/set', { col, data: clone(data) }); kick(col); return docRef(col, r.id); },
    });
  }
  const db = { collection, doc: path => { const { col, id } = split(path); return docRef(col, id); } };

  // ---------- the person ----------
  const user = {
    id: async () => (await me)?.id || null,
    isOwner: async () => (await me)?.role === 'owner',
    name: async () => (await me)?.name || '',
    email: async () => (await me)?.email || '',
  };

  // ---------- Claude ----------
  async function sample(messages, opts = {}) {
    const d = await api('/api/ai/sample', { messages });
    opts.onText?.({ text: d.text });
    return { text: d.text };
  }

  // ---------- downloads ----------
  const downloads = {
    async save({ filename, data, mimeType }) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType || (typeof data === 'string' ? 'text/plain' : 'application/octet-stream') });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename || 'download';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    },
  };

  const caps = { db, user, sample, downloads };
  window.claude = {
    azarites: true,
    async use(name) {
      if (!(name in caps)) throw err('not_granted', name + ' is not available');
      if (!(await me)) throw err('unauthenticated');
      return caps[name];
    },
  };
})();
