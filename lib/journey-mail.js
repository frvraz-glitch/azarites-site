// Member emails that bring people back to RITES 30 (built 2 Dec 2026). Copy is DRAFT until Aziel approves it.
//
//   1. Welcome: the access email sent on joining (lib/login.js sendAccessEmail), now with how to start.
//   2. Eve: "Tomorrow is day 1", the day before a member's RITES 30 starts (or 31 Dec for members who haven't picked a date).
//   3. Nudge: when a member on days 4–30 hasn't ticked an act for three days running. At most two per track, a week apart.
//
// The daily job (POST /api/cron/daily) runs once a morning (Brisbane), called by a small Cloudflare cron Worker.
// It reads each member's RITES 30 progress from their synced app data (docs: col "data/users/<id>", id "journey"),
// and records what it sent in docs col "mail" (id = user id), so nothing is sent twice. Members can stop these emails
// from the link in every one; sign-in codes and receipts still come.
import { all, one, run } from './db.js';
import { now, sign, esc } from './util.js';
import { sendEmail, layout } from './notify.js';
import { act as actOf } from '../public/app/js/data/rites30.js';

export const DEFAULT_START = '2027-01-01';
const MAX_PER_RUN = 90; // Resend free plan: 100 emails a day, leave room for sign-in codes and receipts

// "YYYY-MM-DD" for a date in a time zone.
export const dayKey = (tz, d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Australia/Brisbane', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const toUTC = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 864e5);
export const addDays = (k, n) => new Date(toUTC(k) + n * 864e5).toISOString().slice(0, 10);

// Pure: what to send one member today. Returns null or { kind, day, start }.
export function planFor({ today, journey, mail }) {
  if (mail?.stop) return null;
  const r = journey?.rites30 || {};
  const start = r.start || '';
  const tomorrow = addDays(today, 1);
  // Eve: their own start date is tomorrow, or they haven't picked one and tomorrow is the shared day 1.
  const eveFor = start === tomorrow ? start : (!start && tomorrow === DEFAULT_START ? DEFAULT_START : null);
  if (eveFor) return mail?.eve === eveFor ? null : { kind: 'eve', day: 1, start: eveFor };
  if (!start) return null;
  const n = daysBetween(start, today) + 1; // today's day number
  if (n < 4 || n > 30) return null;
  const done = Object.values(r.done || {}).filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)).sort();
  const last = done.length ? done[done.length - 1] : addDays(start, -1);
  if (daysBetween(last, today) < 4) return null; // ticked something in the last three days (yesterday, or the two before)
  const sent = (mail?.nudges?.[start] || []).slice().sort();
  if (sent.length >= 2) return null;
  if (sent.length && daysBetween(sent[sent.length - 1], today) < 7) return null;
  return { kind: 'nudge', day: n, start };
}

// Pure: the email for a plan.
export function emailFor(env, plan, { name, stopUrl }) {
  const site = env.SITE_URL || 'https://azarites.com';
  const hi = name ? `${esc(name.split(' ')[0])}, ` : '';
  const stop = `You're getting this because you're an Azarites member walking RITES 30. <a href="${esc(stopUrl)}" style="color:#A2A7B0">Stop RITES 30 reminders</a>.`;
  if (plan.kind === 'eve') {
    const [a, ref] = actOf(1, plan.start);
    return {
      subject: 'Tomorrow is day 1',
      text: `${name ? name.split(' ')[0] + ', t' : 'T'}omorrow is day 1 of RITES 30: thirty days, one act a day.\n\nDay 1: ${a} (${ref})\n\nNothing to earn. You start loved.\n\nOpen the app: ${site}/app/#/rites30\n\nStop RITES 30 reminders: ${stopUrl}`,
      html: layout({
        title: 'Tomorrow is day 1',
        intro: `${hi}RITES 30 starts tomorrow: thirty days, one act a day, each week a little heavier. Nothing to earn. You start loved.<br><br><b>Day 1:</b> ${esc(a)} <span style="color:#A2A7B0">(${esc(ref)})</span><br><br>“…He who began a good work in you will carry it on to completion until the day of Christ Jesus.” <span style="color:#A2A7B0">Philippians 1:6</span>`,
        button: plan.start === DEFAULT_START ? 'Open RITES 30' : 'Open day 1', url: `${site}/app/#/rites30`,
        after: `${plan.start === DEFAULT_START ? 'In the app, tap <b>Begin</b> on RITES 30 if you haven\'t yet. ' : ''}On iPhone, add the app to your home screen: open azarites.com/app in Safari, tap Share, then Add to Home Screen.<br><br>${stop}`,
      }),
    };
  }
  const [a, ref] = actOf(plan.day, plan.start);
  return {
    subject: `Day ${plan.day} is waiting`,
    text: `${name ? name.split(' ')[0] + ', m' : 'M'}issing a few days doesn't undo anything. RITES 30 isn't a streak to protect; it's a rhythm to come back to.\n\nToday, day ${plan.day}: ${a} (${ref})\n\n"…His mercies never fail. They are new every morning; great is Your faithfulness!" (Lamentations 3:22–23)\n\nOpen today's act: ${site}/app/#/rites30\n\nStop RITES 30 reminders: ${stopUrl}`,
    html: layout({
      title: `Day ${plan.day} is waiting`,
      intro: `${hi}missing a few days doesn't undo anything. RITES 30 isn't a streak to protect; it's a rhythm to come back to.<br><br><b>Today, day ${plan.day}:</b> ${esc(a)} <span style="color:#A2A7B0">(${esc(ref)})</span><br><br>“…His mercies never fail. They are new every morning; great is Your faithfulness!” <span style="color:#A2A7B0">Lamentations 3:22–23</span>`,
      button: 'Open today\'s act', url: `${site}/app/#/rites30`,
      after: `If something heavier is going on, reply to this email or message Coach Az in the app. You don't have to walk it alone.<br><br>${stop}`,
    }),
  };
}

export const stopLink = async env => async userId => `${env.SITE_URL}/api/email/stop?t=${encodeURIComponent(await sign(env.SESSION_SECRET, { typ: 'stop', uid: userId }))}`;

async function getMail(env, userId) {
  const r = await one(env, 'SELECT data FROM docs WHERE col = ? AND id = ?', 'mail', userId);
  try { return r ? JSON.parse(r.data) : {}; } catch { return {}; }
}
export async function setMail(env, userId, data) {
  await run(env, `INSERT INTO docs (col, id, data, updated_at) VALUES ('mail', ?, ?, ?)
    ON CONFLICT(col, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`, userId, JSON.stringify(data), now());
}
export async function stopMail(env, userId) { await setMail(env, userId, { ...(await getMail(env, userId)), stop: now() }); }

// The daily job. Returns a summary; dry = true plans without sending or recording.
export async function runDaily(env, { dry = false } = {}) {
  const today = dayKey(env.OWNER_TZ);
  const t = now();
  const members = await all(env, `SELECT u.id, u.email, u.name FROM users u
    JOIN entitlements e ON e.user_id = u.id AND e.key = 'app' AND e.status = 'active' AND (e.ends_at IS NULL OR e.ends_at > ?)
    WHERE u.email IS NOT NULL`, t);
  const link = await stopLink(env);
  const out = { today, members: members.length, eve: 0, nudge: 0, skipped: 0, failed: 0, capped: false };
  let sentCount = 0;
  for (const m of members) {
    const jr = await one(env, 'SELECT data FROM docs WHERE col = ? AND id = ?', `data/users/${m.id}`, 'journey');
    let journey = {}; try { journey = jr ? JSON.parse(jr.data) : {}; } catch {}
    const mail = await getMail(env, m.id);
    const plan = planFor({ today, journey, mail });
    if (!plan) { out.skipped++; continue; }
    if (sentCount >= MAX_PER_RUN) { out.capped = true; break; }
    if (dry) { out[plan.kind]++; continue; }
    const email = emailFor(env, plan, { name: m.name, stopUrl: await link(m.id) });
    const ok = await sendEmail(env, { to: m.email, ...email, headers: { 'List-Unsubscribe': `<${await link(m.id)}>` } });
    if (!ok) { out.failed++; continue; }
    sentCount++; out[plan.kind]++;
    if (plan.kind === 'eve') mail.eve = plan.start;
    else { mail.nudges ||= {}; (mail.nudges[plan.start] ||= []).push(today); }
    await setMail(env, m.id, mail);
  }
  return out;
}
