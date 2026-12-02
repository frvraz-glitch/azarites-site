// Bible book names and reference parsing (shared by the reader, plans and Field modules).
export const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'];

const ALIASES = {
  gen: 0, ge: 0, gn: 0, ex: 1, exo: 1, exod: 1, lev: 2, lv: 2, num: 3, nm: 3, deut: 4, dt: 4, josh: 5, jos: 5, judg: 6, jdg: 6, rut: 7, ru: 7,
  '1sam': 8, '1sa': 8, '2sam': 9, '2sa': 9, '1kgs': 10, '1ki': 10, '1kings': 10, '2kgs': 11, '2ki': 11, '2kings': 11, '1chr': 12, '1ch': 12, '2chr': 13, '2ch': 13,
  ezr: 14, neh: 15, ne: 15, est: 16, esth: 16, jb: 17, ps: 18, psa: 18, psalm: 18, pss: 18, prov: 19, pr: 19, prv: 19, eccl: 20, ecc: 20, ec: 20, qoh: 20,
  song: 21, sos: 21, songofsongs: 21, ss: 21, isa: 22, is: 22, jer: 23, je: 23, lam: 24, la: 24, ezek: 25, eze: 25, dan: 26, da: 26, hos: 27, ho: 27, jl: 28, joe: 28,
  am: 29, amo: 29, obad: 30, ob: 30, jon: 31, jnh: 31, mic: 32, mi: 32, nah: 33, na: 33, hab: 34, hb: 34, zeph: 35, zep: 35, hag: 36, hg: 36, zech: 37, zec: 37, mal: 38, ml: 38,
  matt: 39, mt: 39, mat: 39, mk: 40, mrk: 40, mar: 40, lk: 41, luk: 41, jn: 42, jhn: 42, joh: 42, ac: 43, act: 43, rom: 44, ro: 44, rm: 44,
  '1cor': 45, '1co': 45, '2cor': 46, '2co': 46, gal: 47, ga: 47, eph: 48, phil: 49, php: 49, col: 50, '1thess': 51, '1th': 51, '2thess': 52, '2th': 52,
  '1tim': 53, '1ti': 53, '2tim': 54, '2ti': 54, tit: 55, phlm: 56, phm: 56, heb: 57, jas: 58, jam: 58, '1pet': 59, '1pe': 59, '1pt': 59, '2pet': 60, '2pe': 60, '2pt': 60,
  '1jn': 61, '1jo': 61, '1john': 61, '2jn': 62, '2jo': 62, '2john': 62, '3jn': 63, '3jo': 63, '3john': 63, jud: 64, jude: 64, rev: 65, re: 65, rv: 65,
};

export function bookIndex(name) {
  const k = name.toLowerCase().replace(/[\s.]/g, '');
  const full = BOOKS.findIndex(b => b.toLowerCase().replace(/\s/g, '') === k);
  if (full >= 0) return full;
  if (k in ALIASES) return ALIASES[k];
  const pre = BOOKS.findIndex(b => b.toLowerCase().replace(/\s/g, '').startsWith(k));
  return pre;
}

// "Gal 4:4-7" | "Psalm 23" | "1 John 3:1-3" → { b, c, v1, v2 }
export function parseRef(ref) {
  const m = String(ref).trim().match(/^((?:[1-3]\s*)?[A-Za-z][A-Za-z.\s]*?)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  if (!m) return null;
  const b = bookIndex(m[1]);
  if (b < 0) return null;
  return { b, c: +m[2], v1: m[3] ? +m[3] : null, v2: m[4] ? +m[4] : (m[3] ? +m[3] : null) };
}
export const refLabel = (r) => `${BOOKS[r.b]} ${r.c}${r.v1 ? ':' + r.v1 + (r.v2 && r.v2 !== r.v1 ? '–' + r.v2 : '') : ''}`;


// YouVersion holds the NKJV licence, so full NKJV reading opens there (version 114).
export const USFM = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL','MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV'];
export const nkjvUrl = (b, c) => `https://www.bible.com/bible/114/${USFM[b]}.${c}.NKJV`;
// The Passion Translation opens on YouVersion too (version 1849); TPT is copyrighted, so it is linked, never copied.
export const tptUrl = (b, c) => `https://www.bible.com/bible/1849/${USFM[b]}.${c}.TPT`;
export const NKJV_NOTICE = 'Scripture quotations marked NKJV are taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission. All rights reserved.';
