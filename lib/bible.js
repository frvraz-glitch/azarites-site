// The Berean Standard Bible, looked up on the server so the AI Coach quotes it word for word.
// The text is the vault BSB that the member app already ships (public/app/data/bsb.json, synced by
// scripts/sync-app.sh): [{ name: 'Genesis', chapters: [[verse1, verse2, ...], ...] }, ...]. It is read once per
// worker through the static-assets binding (which skips the /app sign-in gate) and kept in memory.

let BIBLE = null;
let INDEX = null;

const ALIASES = {
  psalm: 'psalms', ps: 'psalms', psa: 'psalms', 'song of songs': 'song of solomon', song: 'song of solomon', songs: 'song of solomon',
  gen: 'genesis', ex: 'exodus', exod: 'exodus', lev: 'leviticus', num: 'numbers', deut: 'deuteronomy', josh: 'joshua',
  judg: 'judges', prov: 'proverbs', eccl: 'ecclesiastes', eccles: 'ecclesiastes', isa: 'isaiah', jer: 'jeremiah',
  lam: 'lamentations', ezek: 'ezekiel', dan: 'daniel', hos: 'hosea', obad: 'obadiah', mic: 'micah', nah: 'nahum',
  hab: 'habakkuk', zeph: 'zephaniah', hag: 'haggai', zech: 'zechariah', mal: 'malachi', matt: 'matthew', mt: 'matthew',
  mk: 'mark', lk: 'luke', jn: 'john', rom: 'romans', gal: 'galatians', eph: 'ephesians', phil: 'philippians',
  col: 'colossians', heb: 'hebrews', jas: 'james', rev: 'revelation', revelations: 'revelation', philem: 'philemon',
  // after a leading 1/2/3
  cor: 'corinthians', thess: 'thessalonians', thes: 'thessalonians', tim: 'timothy', pet: 'peter', pt: 'peter',
  sam: 'samuel', sa: 'samuel', kgs: 'kings', ki: 'kings', chr: 'chronicles', chron: 'chronicles', john: 'john',
};

function key(name) {
  let k = String(name).toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
  k = k.replace(/^(i{1,3})\s/, (_, r) => r.length + ' ').replace(/^(first|second|third)\s/, (_, w) => ({ first: 1, second: 2, third: 3 })[w] + ' ');
  const m = k.match(/^([123]) ?(.*)$/);
  if (m) { const rest = ALIASES[m[2]] || m[2]; return `${m[1]} ${rest}`; }
  return ALIASES[k] || k;
}

export async function loadBible(env) {
  if (BIBLE) return BIBLE;
  const r = await env.ASSETS.fetch(new Request('https://assets.local/app/data/bsb.json'));
  if (!r.ok) throw new Error('BSB not found: ' + r.status);
  setBible(await r.json());
  return BIBLE;
}

export function setBible(data) {
  BIBLE = data;
  INDEX = new Map(data.map((b, i) => [key(b.name), i]));
}

// "John 3:16-17", "1 Corinthians 6:19–20", "Psalm 23", "Rom 8:14-17", "John 3:36-4:2", "Ps 23:1,4"
export function parseRef(ref) {
  const s = String(ref || '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  const m = s.match(/^((?:[123]|i{1,3}|first|second|third)?\s?[a-z .]+?)\s*(\d+)(?::([\d,\s-]+|\d+-\d+:\d+))?$/i);
  if (!m) return null;
  const book = key(m[1]);
  const chapter = Number(m[2]);
  const spec = (m[3] || '').replace(/\s/g, '');
  const parts = [];
  if (!spec) parts.push({ c: chapter, from: 1, to: Infinity });
  else if (/^\d+-\d+:\d+$/.test(spec)) { // across chapters: 3:36-4:2
    const [v1, rest] = spec.split('-'); const [c2, v2] = rest.split(':').map(Number);
    parts.push({ c: chapter, from: Number(v1), to: Infinity });
    for (let c = chapter + 1; c < c2; c++) parts.push({ c, from: 1, to: Infinity });
    parts.push({ c: c2, from: 1, to: v2 });
  } else for (const piece of spec.split(',').filter(Boolean)) {
    const [a, b] = piece.split('-').map(Number);
    parts.push({ c: chapter, from: a, to: b || a });
  }
  return { book, parts };
}

const MAX_VERSES = 40;

export function lookup(ref) {
  if (!BIBLE) throw new Error('Bible not loaded');
  const p = parseRef(ref);
  if (!p || !INDEX.has(p.book)) return { error: `Couldn't read "${ref}". Use a form like "John 3:16-17" or "Psalm 23".` };
  const book = BIBLE[INDEX.get(p.book)];
  const lines = []; let n = 0;
  for (const { c, from, to } of p.parts) {
    const ch = book.chapters[c - 1];
    if (!ch) return { error: `${book.name} has ${book.chapters.length} chapters.` };
    const end = Math.min(to, ch.length);
    if (from < 1 || from > ch.length) return { error: `${book.name} ${c} has ${ch.length} verses.` };
    for (let v = from; v <= end; v++) {
      if (++n > MAX_VERSES) return { reference: ref, text: lines.join('\n'), note: `Stopped at ${MAX_VERSES} verses; ask for a shorter passage.` };
      lines.push(`${c}:${v} ${ch[v - 1]}`);
    }
  }
  return { reference: ref, book: book.name, text: lines.join('\n') };
}
