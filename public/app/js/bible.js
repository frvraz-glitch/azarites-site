// Loads the full Berean Standard Bible (BSB, public domain) once, caches it in IndexedDB for offline use.
// Switched from the KJV on 27 Nov 2026 (Aziel's rule: BSB on screen). data/kjv.json is still in the app, unused.
import { idbGet, idbSet } from './store.js';

// Bundled with the app (data/bsb.json, built from the official BSB text, BSB-publishing/bsb-data). No CDN fallback: a KJV fallback would mix translations.
const SOURCES = ['data/bsb.json'];
let mem = null;
let inflight = null;

export function bibleReady() { return !!mem; }

export async function getBible(onProgress) {
  if (mem) return mem;
  if (inflight) return inflight;
  inflight = (async () => {
    const cached = await idbGet('cache', 'bsb').catch(() => null);
    if (cached) { mem = cached; return mem; }
    let res = null, lastErr = null;
    for (const src of SOURCES) {
      try { const r = await fetch(src); if (r.ok) { res = r; break; } lastErr = new Error('HTTP ' + r.status); } catch (e) { lastErr = e; }
    }
    if (!res) throw new Error('Bible download failed (' + (lastErr?.message || 'offline') + ')');
    let text;
    const total = +res.headers.get('content-length') || 4600000;
    if (res.body && onProgress) {
      const reader = res.body.getReader(); const chunks = []; let got = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProgress(Math.min(1, got / total)); }
      text = new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
    } else text = await res.text();
    const raw = JSON.parse(text.replace(/^﻿/, ''));
    // Strip the source's translator notes in braces, e.g. "{was}".
    mem = raw.map(bk => ({ name: bk.name, chapters: bk.chapters.map(ch => ch.map(v => v.replace(/\{([^}]*)\}/g, '$1'))) }));
    await idbSet('cache', 'bsb', mem).catch(() => {});
    return mem;
  })();
  try { return await inflight; } finally { inflight = null; }
}

export function passageText(bible, r) {
  const ch = bible[r.b]?.chapters[r.c - 1];
  if (!ch) return [];
  const a = r.v1 || 1, z = r.v2 || (r.v1 ? r.v1 : ch.length);
  const out = [];
  for (let v = a; v <= Math.min(z, ch.length); v++) out.push({ v, t: ch[v - 1] });
  return out;
}

export function search(bible, q, limit = 120) {
  const needle = q.toLowerCase().trim();
  if (needle.length < 3) return [];
  const out = [];
  for (let b = 0; b < bible.length; b++) {
    const chs = bible[b].chapters;
    for (let c = 0; c < chs.length; c++) for (let v = 0; v < chs[c].length; v++) {
      if (chs[c][v].toLowerCase().includes(needle)) { out.push({ b, c: c + 1, v: v + 1, t: chs[c][v] }); if (out.length >= limit) return out; }
    }
  }
  return out;
}
