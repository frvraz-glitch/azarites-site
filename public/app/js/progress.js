// Progress helpers shared by Home and the pillar screens: what's done today, plan position, next module.
import { state, day, todayKey } from './store.js';
import { weekStart, addDays, PILLAR_IDS } from './ui.js';
import { PLANS } from './data/faith.js';
import { MODULES, STAGES, modulesOf } from './data/field.js';

export const fitnessToday = (k = todayKey()) => state.fitness.log.filter(l => l.date === k);
export const familyToday = (k = todayKey()) => state.family.log.filter(l => l.date === k);
export const frameToday = (k = todayKey()) => state.frame.log.filter(l => l.date === k);

export function stepDone(p, k = todayKey()) {
  const d = state.days[k];
  if (d?.steps?.[p]) return true;
  if (p === 'fitness') return fitnessToday(k).length > 0;
  if (p === 'family') return familyToday(k).length > 0;
  if (p === 'frame') return !!d?.mind?.line || (state.frame.truths || []).some(x => x.date === k) || frameToday(k).length > 0 || state.frame.thoughts.some(x => x.date === k);
  if (p === 'field') return Object.values(state.field.done).includes(k) || state.field.steps.some(s => s.doneAt === k);
  return false;
}
export const stepsDone = (k = todayKey()) => PILLAR_IDS.filter(p => stepDone(p, k)).length;

export function setStep(p, on, k = todayKey()) { day(k).steps[p] = on; }

// Reading plan position: the next unread day, or today's reading if it was finished today.
export function planToday() {
  const id = PLANS[state.faith.plan] ? state.faith.plan : 'start';
  const plan = PLANS[id];
  const prog = state.faith.progress[id] || {};
  const t = todayKey();
  const doneTodayIdx = Object.keys(prog).find(i => prog[i] === t);
  const count = Object.keys(prog).length;
  const idx = doneTodayIdx != null ? +doneTodayIdx : Math.min(count, plan.days.length - 1);
  return { id, plan, idx, reading: plan.days[idx], doneToday: doneTodayIdx != null, finished: count >= plan.days.length && doneTodayIdx == null, count };
}

export const moduleDone = id => !!state.field.done[id];
export const nextModule = () => MODULES.find(m => !moduleDone(m.id)) || null;
export function stageStatus(stageId) {
  const ms = modulesOf(stageId);
  const done = ms.filter(m => moduleDone(m.id)).length;
  return { done, total: ms.length, complete: done === ms.length, started: done > 0 };
}
export const pathPct = () => MODULES.filter(m => moduleDone(m.id)).length / MODULES.length;
export const currentStage = () => { const m = nextModule(); return m ? STAGES.find(s => s.id === m.stage) : STAGES[STAGES.length - 1]; };

export const thisWeek = () => weekStart(todayKey());
export const weekStep = () => state.field.steps.find(s => s.week === thisWeek());
export const weekKeys = () => Array.from({ length: 7 }, (_, i) => addDays(thisWeek(), i));
export const minutesThisWeek = () => { const ks = new Set(weekKeys()); return state.fitness.log.filter(l => ks.has(l.date)).reduce((s, l) => s + (+l.min || 0), 0); };

// Five faces, one per pillar (17 Nov 2026): SPIRIT/Faith, SOUL/Frame, SOMA/Fitness, SOCIAL/Family, STEWARD/Field.
// Which of the days in `keys` had a step in each face. Counts of days, never a score of worth.
export const FACE_META = [['spirit', 'SPIRIT', '#b3a4f0'], ['soul', 'SOUL', '#7fd1b9'], ['soma', 'SOMA', '#e39a6a'], ['social', 'SOCIAL', '#e08a9c'], ['steward', 'STEWARD', '#7db4e0']];
export function faceActive(face, k) {
  const d = state.days[k] || {};
  if (face === 'spirit') return stepDone('faith', k) || !!d.prayed || state.faith.journal.some(j => j.date === k) || Object.values(state.faith.progress || {}).some(p => Object.values(p).includes(k));
  if (face === 'soul') return stepDone('frame', k) || !!d.soul || !!d.review;
  if (face === 'soma') return stepDone('fitness', k) || (d.water || 0) >= Math.ceil((state.fitness.waterGoal || 8) / 2) || Object.keys(d.fuelCheck || {}).length >= 3;
  if (face === 'social') return stepDone('family', k);
  if (face === 'steward') return stepDone('field', k);
  return false;
}
export const faceDays = keys => Object.fromEntries(FACE_META.map(([f]) => [f, keys.filter(k => faceActive(f, k)).length]));
export const lastWeekKeys = () => Array.from({ length: 7 }, (_, i) => addDays(weekStart(todayKey()), i - 7));

// ---------- Faith's three daily practices (20 Nov 2026, Aziel: "Presence, Pages, and Prayer") ----------
// They are the same three Faith rites as Home's Temple (day().rites['faith.<k>']), so a tick in either place shows in both.
// One practice is Faith's step for the day; all three raise the pillar. Grace, not a score.
export const PRACTICES = [
  ['presence', '🤍', 'Presence', 'Be still with Him'],
  ['pages', '📖', 'Pages', 'Read His Word'],
  ['prayer', '🙏', 'Prayer', 'Talk with Him'],
];
export const practiceDone = (k, key = todayKey()) => !!state.days[key]?.rites?.['faith.' + k];
export function setPractice(k, on) {
  const d = day(); d.rites ||= {}; d.rites['faith.' + k] = !!on;
  if (k === 'prayer' && on) d.prayed = true;
  setStep('faith', PRACTICES.some(([x]) => d.rites['faith.' + x]) || !!d.giftDone);
}
