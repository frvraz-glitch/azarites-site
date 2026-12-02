// Modules (24 Nov 2026). Feedback from the first two people who saw the draft: "too involved and overwhelming".
// So the app now has a small core that everyone sees (Home's five rites and one guided practice per pillar),
// and every deeper feature is a Module, off until the coach and client turn it on after the Alignment Audit.
// The full write-up of each module (what it is, who it's for, Scripture, evidence) lives in the repo wiki:
// 🕹️ Coaching/modules/<id>.md
import { state, save } from './store.js';
import { esc, PILLARS } from './ui.js';
import { pushMyModules } from './connect.js';

// [id, pillar, emoji, title, one line, why (Scripture or evidence, with its level)]
export const MODULES = [
  ['home.onething', 'home', '🎯', 'The One Thing', 'A short task list for the day, with one task that moves your mission forward.', 'Implementation intentions are associated with better follow-through (meta-analysis, Gollwitzer & Sheeran 2006).'],
  ['home.pillars', 'home', '📊', 'Pillars this week', 'A dot for each day you stepped into each pillar.', 'Self-monitoring is associated with better habit change (meta-analysis, Harkin et al. 2016).'],
  ['home.rhythm', 'home', '✨', '28-day rhythm', 'The last 28 days drawn as stars.', 'Lamentations 3:22–23: a record of grace, not a streak.'],
  ['home.evening', 'home', '🌙', 'Evening review', 'Three questions to close the day with God.', 'Psalm 139:23–24; an evening examen in the Christian tradition.'],

  ['faith.lectio', 'faith', '🕯️', 'Slow reading (Lectio)', 'Now part of the core Word and prayer exercise on Faith → Today: Read, Reflect, Respond, Rest. Always on.', 'Psalm 1:2; Lectio Divina, an old practice of the church.'],
  ['faith.plans', 'faith', '🗺️', 'Reading plans', 'Choose a reading plan for your season.', 'Acts 17:11.'],
  ['faith.prayerlist', 'faith', '🙏', 'Prayer list', 'Names and needs you bring to God, with answered dates.', 'Philippians 4:6–7.'],
  ['faith.journal', 'faith', '✍️', 'Journal', 'Thankful, praying, learning.', 'Gratitude journaling is associated with small gains in wellbeing (meta-analysis, Davis et al. 2016).'],
  ['faith.cards', 'faith', '🖼️', 'Verse cards', 'Design a card from any verse and save it as an image.', 'Deuteronomy 6:6–9.'],
  ['faith.gift', 'faith', '🕊️', 'Gift of the Spirit', 'One gift of the Spirit to practise today, with a place to do it.', 'Romans 12:6–8; 1 Corinthians 12:4–11.'],
  ['faith.write', 'faith', '✍️', 'Write the Word', 'Hand-copy a book of the Bible and tick each chapter when it is written.', 'Deuteronomy 17:18–19.'],
  ['faith.sabbath', 'faith', '⏳', 'Sabbath and focus', 'Set up your phone for rest, and a phone-down timer.', 'Mark 2:27.'],

  ['fitness.programme', 'fitness', '📅', 'Programme weeks', 'A gentle four-week walk or six-week run/walk build.', 'Progressive, gradual increases are recommended for new exercisers (ACSM guidelines).'],
  ['fitness.plans', 'fitness', '🏋️', 'Strength and gym plans', 'Home strength circuits and gym supersets, guided one move at a time.', 'Muscle-strengthening 2+ days a week (WHO 2020 guidelines).'],
  ['fitness.rest', 'fitness', '🌙', 'Rest and breath prayer', 'Paced breathing with a short prayer, and sleep habits.', 'Slow breathing is associated with lower stress (systematic review, Zaccaro et al. 2018).'],
  ['fitness.reset', 'fitness', '🌅', 'December Reset', 'A 40-day reset: six daily anchors, a weekly rhythm, raw food and juice.', 'Exercise is linked with fewer depressive symptoms (network meta-analysis of trials, Noetel et al. 2024). 1 Corinthians 6:19–20.'],
  ['fitness.shop', 'fitness', '🛒', 'Shopping list', 'A tick-off whole-food shopping list for the week, with room for your own items.', 'A Mediterranean-style diet improved mood in a 12-week trial (SMILES, Jacka et al. 2017). General guidance only.'],
  ['fitness.fuel', 'fitness', '🥗', 'Fuel', 'A water vessel, a three-question fuel check and a Psalm for your soul.', 'General guidance only; see a dietitian for anything specific.'],

  ['frame.transform', 'frame', '🔁', 'Transform', 'Bring a thought, expose the lie, declare the truth.', '2 Corinthians 10:5; cognitive restructuring has strong evidence (CBT meta-analyses, Hofmann et al. 2012).'],
  ['frame.library', 'frame', '📚', 'Declaration library', 'Truths and declarations to keep and speak.', 'Romans 10:17.'],
  ['frame.thoughts', 'frame', '⚖️', 'Thought test', 'Test a heavy thought against what is true.', 'Philippians 4:8; CBT thought records.'],
  ['frame.care', 'frame', '🌿', 'Care habits', 'Small habits linked with better mood.', 'Exercise, sleep and connection are associated with better mood (umbrella reviews).'],
  ['frame.wellbeing', 'frame', '📈', 'Wellbeing check (WHO-5)', 'Five questions every two weeks, private to you.', 'WHO-5 is a validated wellbeing scale (systematic review, Topp et al. 2015).'],

  ['field.goals', 'field', '🎯', 'SMART goals', 'One goal card per pillar, with progress and ideas.', 'Specific, challenging goals improve performance (Locke & Latham, goal-setting research).'],
  ['field.path', 'field', '🧭', 'Your Path and Blueprint', 'Identity, vision, mission, calling and assignment, gathered into one page.', 'Ephesians 2:10; draws on Chazown (Groeschel) and Ikigai, held under Scripture.'],
  ['field.dump', 'field', '🧠', 'Brain dump', 'Empty your head, then turn one line into this week\'s step.', 'Making a plan for unfinished goals is associated with fewer intrusive thoughts about them (experiments, Masicampo & Baumeister 2011).'],

  ['family.ideas', 'family', '💡', 'Ways to love', 'Ideas for loving someone on purpose, with a "surprise me".', 'Romans 12:10.'],
  ['family.wall', 'family', '🧱', 'Community prayer wall', 'Share a need with the community and pray for theirs.', 'Galatians 6:2.'],
];

export const META = Object.fromEntries(MODULES.map(([id, pillar, emoji, title, line, why]) => [id, { id, pillar, emoji, title, line, why }]));
const bag = () => (state.modules ||= { on: {} });
// 2 Dec 2026 (Aziel): Lectio is joined with prayer into one core exercise, so it has no switch.
// 30 Nov 2026 (Aziel): Transform / Metanoia is part of the core for everyone, so it is always on and has no switch.
export const CORE = new Set(['frame.transform', 'faith.lectio']);
export const isOn = id => CORE.has(id) || !!bag().on[id];
export function setOn(id, on) { if (CORE.has(id)) return; const b = bag(); if (on) b.on[id] = new Date().toISOString().slice(0, 10); else delete b.on[id]; b.at = Date.now(); b.from = 'client'; save(); pushMyModules(); }
export const gate = (id, html) => isOn(id) ? html : '';
export const onCount = pillar => MODULES.filter(m => (!pillar || m[1] === pillar) && !CORE.has(m[0]) && isOn(m[0])).length;

// Shown in place of a module's screen when it is off (an old link, a bookmark).
export const locked = id => {
  const m = META[id];
  return `<section class="card mod-locked"><p class="eyebrow">Module</p><p class="h3">${m.emoji} ${esc(m.title)}</p>
    <p class="muted">${esc(m.line)}</p><p class="muted small">This isn't switched on for you yet. Your coach adds modules with you after your Alignment Audit.</p>
    <a class="btn ghost" href="#/modules">See modules</a></section>`;
};

// A quiet link at the foot of each pillar page to the modules that are on for it.
export function moduleShelf(pillar, links) {
  const on = links.filter(([id]) => isOn(id));
  if (!on.length) return `<a class="mod-more" href="#/modules/${pillar}">More for ${PILLARS[pillar]?.name || 'this pillar'} <span>Modules</span></a>`;
  return `<section class="mod-shelf"><p class="eyebrow">Your modules</p><div class="mod-grid">${on.map(([id, href]) => `<a class="mod-tile" href="${href}"><span>${META[id].emoji}</span><b>${esc(META[id].title)}</b></a>`).join('')}</div>
    <a class="mod-more small" href="#/modules/${pillar}">Add or remove</a></section>`;
}
