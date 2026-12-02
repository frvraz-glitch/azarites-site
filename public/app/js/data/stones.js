// Ebenezer stones: milestones on the journey. Not points or trophies, but stones of remembrance,
// like the one Samuel set up: "Thus far the LORD has helped us" (1 Samuel 7:12).
// Nothing is ever taken away, and coming back after a gap counts as a stone of its own.
import { state } from '../store.js';
import { MODULES } from './field.js';
import { PLANS } from './faith.js';
import { stepsDone } from '../progress.js';
import { addDays, weekStart } from '../ui.js';

function returns() {
  // A day with a step, after two or more days without any.
  const keys = Object.keys(state.days).filter(k => stepsDone(k) > 0).sort();
  let n = 0;
  for (let i = 1; i < keys.length; i++) if (keys[i] > addDays(keys[i - 1], 2)) n++;
  return n;
}
function best150() {
  const byWeek = {};
  for (const l of state.fitness.log) { const w = weekStart(l.date); byWeek[w] = (byWeek[w] || 0) + (+l.min || 0); }
  return Object.values(byWeek).some(m => m >= 150);
}

export function stones() {
  const faithDays = Object.values(state.faith.progress).reduce((s, p) => s + Object.keys(p).length, 0);
  const planDone = Object.entries(state.faith.progress).some(([id, p]) => PLANS[id] && Object.keys(p).length >= PLANS[id].days.length);
  const a = state.field.answers, r = returns();
  return [
    ['first-word', 'First time with God in the app', faithDays >= 1, 'James 4:8'],
    ['seven-days', 'Seven days in the Word', faithDays >= 7, 'Psalm 119:105'],
    ['plan', 'Finished a reading plan', planDone, 'Isaiah 40:8'],
    ['identity', 'Wrote who you are in Christ', !!a.id_statement?.trim(), '2 Corinthians 5:17'],
    ['first-move', 'First movement logged', state.fitness.log.length > 0, '1 Corinthians 6:19-20'],
    ['week-150', 'A full week of movement (150 min)', best150(), '1 Timothy 4:8'],
    ['love-10', 'Ten acts of love', state.family.log.length >= 10, '1 Corinthians 13:4-7'],
    ['vision', 'Wrote your vision', !!a.vi_statement?.trim(), 'Habakkuk 2:2'],
    ['calling', 'Named your calling', !!a.ca_statement?.trim(), 'Ephesians 2:10'],
    ['path', 'Walked the whole path', MODULES.every(m => state.field.done[m.id]), 'Philippians 1:6'],
    ['audit', 'First Alignment Audit', state.reviews.length > 0, 'Lamentations 3:40'],
    ['returned', r > 1 ? `Came back ${r} times` : 'Came back after a gap', r > 0, 'Lamentations 3:22-23'],
  ].map(([id, title, earned, ref]) => ({ id, title, earned, ref }));
}
