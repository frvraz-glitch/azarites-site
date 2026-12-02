// Storage keys moved from frvr.* to azr.* (15 Nov 2026, Aziel: "move storage keys from frvr to azr").
// Runs first, before any module reads localStorage: if the azr.* key is missing and the old frvr.* key
// exists, copy it across. The old key is left in place, so nothing is lost if an older copy of the app opens.
// Imported first by js/app.js. The IndexedDB databases (demo videos, Bible cache) keep their old names.
try {
  const ls = window.localStorage;
  const old = [];
  for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith('frvr.')) old.push(k); }
  for (const k of old) { const n = 'azr.' + k.slice(5); if (ls.getItem(n) === null) ls.setItem(n, ls.getItem(k)); }
} catch {}
