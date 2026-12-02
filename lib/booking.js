// Call booking: open times from SETTINGS.bookingHours in the owner's time zone, minus held and booked slots.
// A slot is held for 10 minutes while the buyer pays; the unique index on bookings(start_at) stops double booking.
import { SETTINGS } from '../content/catalog.js';
import { all, run, one } from './db.js';
import { uid, now } from './util.js';

export const HOLD_MS = 10 * 60 * 1000;

// Offset (ms) of a time zone at a given instant, e.g. Australia/Brisbane → +10h.
function tzOffset(tz, at) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(at)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - at;
}
// Wall-clock time in tz → UTC epoch ms.
function zoned(tz, y, m, d, h, mi) {
  const guess = Date.UTC(y, m, d, h, mi);
  return guess - tzOffset(tz, guess - tzOffset(tz, guess));
}
function partsIn(tz, at) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(new Date(at)).map(x => [x.type, x.value]));
  return { y: +p.year, m: +p.month - 1, d: +p.day, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
}

export async function openSlots(env, product) {
  const tz = env.OWNER_TZ || 'Australia/Brisbane';
  const H = SETTINGS.bookingHours, len = (product.call?.minutes || 60) * 60000, step = len + H.bufferMin * 60000;
  const [sh, sm] = H.start.split(':').map(Number), [eh, em] = H.end.split(':').map(Number);
  const t = now(), earliest = t + H.noticeHours * 3600000, latest = t + H.horizonDays * 864e5;
  const taken = await all(env, `SELECT start_at, end_at FROM bookings WHERE end_at > ? AND (status = 'confirmed' OR (status = 'held' AND hold_expires > ?))`, t, t);
  const out = [];
  for (let i = 0; i <= H.horizonDays; i++) {
    const day = partsIn(tz, t + i * 864e5);
    if (!H.days.includes(day.dow)) continue;
    const open = zoned(tz, day.y, day.m, day.d, sh, sm), close = zoned(tz, day.y, day.m, day.d, eh, em);
    for (let s = open; s + len <= close; s += step) {
      if (s < earliest || s > latest) continue;
      if (taken.some(b => s < b.end_at + H.bufferMin * 60000 && s + len + H.bufferMin * 60000 > b.start_at)) continue;
      out.push(s);
    }
  }
  return { tz, slots: [...new Set(out)].sort((a, b) => a - b) };
}

// Hold a slot for this checkout. Returns the booking id, or null if someone else has it.
export async function holdSlot(env, product, startAt, { userId, email }) {
  const { slots } = await openSlots(env, product);
  if (!slots.includes(startAt)) return null;
  await run(env, `DELETE FROM bookings WHERE status = 'held' AND hold_expires < ?`, now());
  const id = uid('b_');
  try {
    await run(env, `INSERT INTO bookings (id, user_id, email, product, start_at, end_at, status, hold_expires, created_at) VALUES (?, ?, ?, ?, ?, ?, 'held', ?, ?)`,
      id, userId || null, email || null, product.slug, startAt, startAt + (product.call?.minutes || 60) * 60000, now() + HOLD_MS, now());
  } catch { return null; }
  return id;
}

export const bookingById = (env, id) => one(env, 'SELECT * FROM bookings WHERE id = ?', id);

// A calendar file for the confirmation email and the account page.
export function ics({ id, start, end, title, url }) {
  const f = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Azarites//Booking//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${id}@azarites.com`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
    `SUMMARY:${title}`, `DESCRIPTION:Your video link arrives by email before the call. Manage it at ${url}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
