// December Reset (1 Dec 2026 to 9 Jan 2027): a 40-day whole-life reset as two Modules. Food is raw, apart from beef, eggs and fish.
//   fitness.reset -> #/reset            Today (six anchors, day plan), Week (rhythm, phases, training), Food, Juice, Ten (ten health principles)
//   fitness.shop  -> #/reset/shop       A tick-off shopping list, with room for your own items
// General guidance only. Ticks are private to the person (state.reset) and are never sent to the coach.
import { state, save, todayKey } from '../store.js';
import { esc, head, tabs, howTo, refLink, daysBetween, toast, icons } from '../ui.js';
import { isOn } from '../modules.js';
import { rerender } from '../app.js';

const START = '2026-12-01', DAYS = 40;
const bag = () => { const r = (state.reset ||= {}); r.anchors ||= {}; r.shop ||= {}; r.extra ||= []; return r; };

const ANCHORS = [
  ['wake', '🌅', 'Wake and light', 'Up at your set time, then 10 to 20 minutes outside. Sunscreen on.'],
  ['move', '🏃', 'Move', 'Today\'s session, or a 30-minute walk at the least.'],
  ['plate', '🥗', 'Raw plate, every meal', 'Start with the raw part: fruit, salad, sprouts, soaked nuts. Beef, eggs and fish are the only cooked foods.'],
  ['juice', '🥒', 'One vegetable juice', '200 to 250 mL with lunch. With a meal, never in place of one.'],
  ['calm', '🫁', 'Breathe or pray, twice', 'Morning: power breathing, three thanks, pray over the day. Night: five slow minutes before bed.'],
  ['people', '🤝', 'One real connection', 'A conversation, a call, a walk or church.'],
];

const PHASES = [
  [1, 10, 'Reset and remove', 'Hope', 'Set the wake time. Walk daily. Two easy strength sessions. Clear grains, dairy, sugar, coffee and packaged food from the house. Start the juice and stock up on fresh sprouts. Book a GP check-up.'],
  [11, 20, 'Build', 'Peace', 'Three strength sessions, two steady sessions and one short interval session. Prep twice a week. A walk with a friend.'],
  [21, 30, 'Deepen', 'Joy', 'Add a little weight or a few reps. Longer steady sessions. Keep the anchors through Christmas. Go to a gathering and stay 45 minutes. Longer prayer or journalling.'],
  [31, 40, 'Integrate', 'Love', 'New Year\'s Eve to 9 January. Host one small catch-up. Do the day 40 review and choose three anchors to keep.'],
];

// Monday first. [day, 7am movement, kitchen, mind / social / spirit]
const WEEK = [
  ['Monday', 'Strength A', 'Juice batch', 'Message two people to plan the week\'s catch-ups'],
  ['Tuesday', 'Steady walk, ride or easy jog, 30 to 45 min', '', 'Today\'s social step'],
  ['Wednesday', 'Strength B', 'Prep (45 min, evening): wash leaves, top up sprouts. Juice batch', 'Midweek check: am I keeping the anchors?'],
  ['Thursday', 'Steady walk, ride or easy jog, 30 to 45 min', '', 'Phone call to family'],
  ['Friday', 'Strength A or B, swapping each week. Short intervals from week 2', 'Juice batch', 'Catch-up in person, or an event'],
  ['Saturday', 'Long walk, swim or ride before 8:30 am', 'Shop for the week', 'This week\'s social stretch. One act of service'],
  ['Sunday', 'Rest. A gentle walk only', 'Prep (45 min, afternoon): wash leaves, top up sprouts. Juice batch', 'Church, Sabbath rest, weekly review, one journal prompt'],
];

const DAYPLAN = [
  ['6:00', 'Wake. A big glass of water. No phone for 30 minutes.'],
  ['6:05', 'Outside: a 15-minute walk in the morning light. Then ten minutes to prime the day: power breathing, three things you are thankful for, and prayer over the day ahead.'],
  ['6:30', 'Breakfast: fruit and soaked nuts first, then eggs.'],
  ['7:00', 'Today\'s movement, finished before the heat.'],
  ['12:00', 'Lunch: raw salad with sprouts first, then fish or beef, with your juice. A 10-minute walk after eating.'],
  ['3:00', 'Snack: fruit with soaked nuts or peanuts. Water.'],
  ['5:00', 'Social media window: 30 minutes, one block.'],
  ['5:30', 'Easy walk, or 10 minutes of stretching.'],
  ['6:30', 'Dinner: raw plate first, then beef or fish.'],
  ['7:30', 'Kitchen closed until breakfast. Put tomorrow\'s nuts on to soak and make tomorrow\'s juice.'],
  ['9:30', 'Screens away, phone charging outside the bedroom. Ten minutes of stretching. Journal three lines: a win, a lesson, one thing to change.'],
  ['9:45', 'Five slow minutes of breathing, or Scripture and prayer.'],
  ['10:00', 'Lights out. Bedroom cool, dark and quiet.'],
];

const STRENGTH = [
  ['Strength A', [['Goblet squat or leg press', '2 x 10', '3 x 8 to 10'], ['Push-up or dumbbell bench press', '2 x 8 to 10', '3 x 8 to 10'], ['Dumbbell or cable row', '2 x 10', '3 x 10'], ['Plank', '2 x 30 s', '3 x 30 to 45 s']]],
  ['Strength B', [['Romanian deadlift (dumbbells)', '2 x 10', '3 x 8 to 10'], ['Overhead press', '2 x 10', '3 x 8'], ['Lat pulldown or assisted chin-up', '2 x 10', '3 x 8 to 10'], ['Split squat', '2 x 8 each leg', '3 x 8 each leg'], ['Dead bug', '2 x 8 each side', '3 x 10 each side']]],
];

const LADDER = [
  ['Greet one person and make small talk', 'Message two friends to catch up'],
  ['Ask one real question in a conversation', 'A walk with a friend'],
  ['Introduce yourself to someone new', 'Go to a gathering and stay 45 minutes, phone away'],
  ['Share something personal with someone you trust', 'Host or organise a small catch-up'],
];
const PROMPTS = ['What drains me, and what refuels me?', 'When did I feel most like myself this year?', 'What am I avoiding, and what am I grieving?', 'Who do I want to be next year?', 'What has this reset shown me so far?', 'Which three anchors will I keep?'];

const MEALS = [
  ['Breakfast', 'Seasonal fruit first (mango, pawpaw, berries), a handful of soaked almonds or walnuts, then three eggs.'],
  ['Lunch', 'Big raw salad: cos, cucumber, carrot, beetroot, tomato, avocado and a big handful of broccoli sprouts or sprout mix, with olive oil, lemon and cracked black pepper. Then fish or eggs.'],
  ['Dinner', 'Raw plate first: zucchini ribbons, grated carrot and beetroot, cabbage slaw, fresh herbs, olive oil and lime. Then grass-finished beef or wild fish, cooked plain.'],
  ['Rule of thumb', 'Beef at one meal a day at most. Fish or eggs at the others. Plants are the bulk of every plate.'],
  ['Snack', 'Fruit, soaked peanuts or almonds, fresh coconut, cucumber and carrot sticks, a boiled egg.'],
];
const SWAPS = [
  ['Raw fruit and vegetables, seasonal, organic where you can', 'In. The base of every meal'],
  ['Broccoli sprouts and fresh sprout mixes', 'In. A handful or two a day'],
  ['Nuts, peanuts and sesame seeds, soaked overnight; fresh coconut', 'In. Daily'],
  ['Grass-finished beef, pastured eggs, wild fish and seafood', 'In. The only cooked foods'],
  ['Olive oil, lemon, lime, ginger, black pepper, cumin, coriander, fresh herbs', 'In. This is your flavour'],
  ['Raw honey', 'Optional. A teaspoon at most'],
  ['Onion, garlic, chili, eggplant, asafoetida', 'Out'],
  ['Dairy of every kind', 'Out'],
  ['Grains, bread, rice, oats, lentils, potatoes and every other cooked or starchy food', 'Out'],
  ['Sugar, jaggery, sweets and soft drink', 'Out'],
  ['Coffee (decaf too), caffeinated tea and energy drinks', 'Out'],
  ['Alcohol, cigarettes and recreational drugs', 'Out'],
  ['Fast food and anything processed, packaged, tinned or dried', 'Out'],
  ['Other meat, and processed meat', 'Out'],
  ['Peanut butter and other nut butters', 'Out'],
];
const BATCH = ['Buy broccoli sprouts and a fresh sprout mix twice a week. Keep them in the fridge, check the use-by date and rinse before eating.', 'Put tomorrow\'s nuts and peanuts in water every night. Drain and rinse in the morning.', 'Wash salad leaves and spin them dry. Chop firm vegetables no more than a day ahead.', 'Cook beef for two days at most. Boil six eggs.', 'Make salads at the meal, not the day before. Fresh is the rule.'];

const JUICE_RULES = [
  'At least three parts vegetable to one part fruit.',
  'Always with a meal, never in place of one. No juice-only days.',
  'Make it on Monday, Wednesday, Friday and Sunday evenings. Each batch covers two days.',
  'Fill glass jars to the brim, seal and keep at 5°C or colder. Best within 24 hours. Throw out after 48.',
  'Wash everything under running water and scrub firm produce.',
  'Leave out spinach, silverbeet, beet greens, rhubarb and star fruit. In juice they carry a lot of oxalate, which is hard on the kidneys.',
  'Recipes 3 and 8 two or three times a week, not daily.',
  'Stir a spoon of pulp back into a salad to keep some fibre. Compost the rest.',
];
const JUICES = [
  ['Daily Green', '1 continental cucumber, 3 celery stalks, 2 kale leaves, 4 cos leaves, 1 green apple, 2 cm ginger, mint', 'The everyday base'],
  ['Carrot Gold', '4 carrots, 1 peeled orange, 2 cm ginger, 1 cm fresh turmeric, a pinch of black pepper stirred in', 'Mild and sweet'],
  ['Beet Red', '1 small beetroot (no leaves), 2 carrots, 1 green apple, half a cucumber', 'Good before a training day'],
  ['Watermelon Cooler', '2 cups watermelon, half a cucumber, mint, a small pinch of salt', 'For hot days. Drink it the same day'],
  ['Tropical Green', '1 cup pineapple, 1 cucumber, 4 cos leaves, 2 cm ginger', 'When greens feel hard'],
  ['Savoury Garden', '2 tomatoes, 1 red capsicum, 2 celery stalks, half a cucumber, basil, a pinch of salt', 'The least sweet'],
  ['Purple Ginger', 'A quarter of a red cabbage, 1 green apple, 1 cucumber, 2 cm ginger', 'Deep colour, sharp taste'],
  ['Broccoli Stem Green', '2 broccoli stems and a few florets, 1 green apple, 1 cucumber, 2 celery stalks, a small wedge of lemon', 'Uses the stems you would throw out'],
];
const ROTATION = [['Mon, Tue', '1 Daily Green'], ['Wed, Thu', '2 Carrot Gold or 7 Purple Ginger'], ['Fri, Sat', '8 Broccoli Stem Green or 5 Tropical Green'], ['Sun', '6 Savoury Garden or 4 Watermelon Cooler']];

// Ten health principles, fitted to this reset. [title, what it means, how it shows up here]
const TEN = [
  ['Master your breath', 'Breath is the fastest way to change how you feel.', 'Power breathing each morning in a 1 : 4 : 2 rhythm: breathe in for 3 seconds, hold for 12, out for 6. Ten rounds, sitting down. Shorten the hold if you feel light-headed.'],
  ['Water-rich, living food', 'Aim for about 70% of what you eat to be water-rich plants.', 'The raw plate does this: cucumber, cos, celery, tomato, watermelon, citrus, mango. Drink water through the day as well.'],
  ['Train with purpose', 'Blend steady aerobic work with strength work.', 'Two steady sessions, two or three strength sessions and a long Saturday session. See the Week tab.'],
  ['Eat for energy', 'Quality over quantity. Eat calmly and on a schedule.', 'Three meals inside twelve hours. Sit down, phone away, and take three slow breaths before the first bite.'],
  ['An empowered mind', 'Check your thoughts and feelings every day, and let go of what limits you.', 'Morning: three thanks and prayer over the day. Night: journal three lines. Take every thought captive.'],
  ['Support your structure', 'Posture and alignment hold your energy up.', 'Ten minutes of stretching most evenings. Stand and reset your posture every hour you sit. See a physio or chiropractor about pain that lingers.'],
  ['Cut processed food', 'Additives and poor fats drag you down. Olive oil and nuts lift you.', 'Already the rule: nothing packaged, tinned or fast. Olive oil, avocado, coconut and soaked nuts are your fats.'],
  ['Moderate meat', 'One meat-based meal a day, with plants as the bulk.', 'Beef at one meal a day at most. Fish or eggs at the others. Raw plants fill half the plate or more.'],
  ['Rethink dairy', 'Dairy tires and bloats many people without them knowing.', 'Dairy is out for all 40 days. Notice your energy, gut and skin. Bring it back after day 40 only if you miss it, and watch what happens.'],
  ['Break free from acid habits', 'Caffeine, alcohol, sugar and nicotine drain more than they give.', 'All four are out for the 40 days. Expect a flat first week, then steadier energy.'],
];
const PRIME = ['Sit tall. Ten rounds of power breathing: in for 3, hold for 12, out for 6.', 'Name three things you are thankful for, and feel each one.', 'Walk through the day ahead in prayer. See yourself keeping the six anchors and doing the hard thing well.'];

// [group, [[id, item, amount]]]. Ids are kept short and never reused, so ticks survive wording changes.
// Retired ids (do not reuse): crn swp frz yog chk mnc fsh tof leg oat brd ric pot chi hum tea mng spj
export const SHOP = [
  ['Juice vegetables', [['cuc', 'Continental cucumbers', '4'], ['cel', 'Celery', '1 bunch'], ['car', 'Carrots', '1.5 kg'], ['cos', 'Cos lettuce', '2'], ['kal', 'Kale', '1 bunch'], ['cab', 'Red cabbage', 'half'], ['bro', 'Broccoli with stems', '2 heads'], ['bee', 'Beetroot, bulbs only', '3 small'], ['gin', 'Fresh ginger', '1 piece'], ['tur', 'Fresh turmeric', 'small piece'], ['min', 'Mint', '1 bunch'], ['bas', 'Basil', '1 bunch']]],
  ['Juice fruit', [['app', 'Green apples', '6'], ['pin', 'Pineapple', '1'], ['wat', 'Watermelon', 'quarter'], ['ora', 'Oranges', '3'], ['lem', 'Lemons', '4']]],
  ['Vegetables to eat raw', [['tom', 'Tomatoes', '6'], ['cap', 'Red capsicum', '3'], ['zuc', 'Zucchini', '3'], ['avo', 'Avocados', '4'], ['sal', 'Salad leaves', '2 bags'], ['sld', 'Extra carrots, cucumber and beetroot for salads', 'as needed'], ['hrb', 'Coriander and parsley', '1 bunch each'], ['lim', 'Limes', '4']]],
  ['Fruit to eat', [['man', 'Mangoes', '4'], ['ban', 'Bananas', '6'], ['ber', 'Berries, fresh', '500 g'], ['stn', 'Stone fruit or lychees', 'a bag'], ['paw', 'Pawpaw or papaya', '1'], ['coc', 'Fresh coconut', '1']]],
  ['Beef, eggs and fish', [['egg', 'Pastured eggs', '2 dozen'], ['bef', 'Grass-finished beef, steak or mince', '1.5 kg'], ['wfs', 'Wild-caught fish, fresh', '4 fillets'], ['oys', 'Fresh oysters, mussels or prawns (optional)', '']]],
  ['Sprouts, nuts and seeds', [['bsp', 'Broccoli sprouts', '3 punnets'], ['smx', 'Fresh sprout mix (Harris Farm)', '2 punnets'], ['pnt', 'Raw peanuts, unsalted, skins on', '500 g'], ['wal', 'Walnuts, raw', '250 g'], ['alm', 'Almonds, raw', '250 g'], ['ses', 'Sesame seeds', '1 bag']]],
  ['Flavour', [['oil', 'Extra virgin olive oil', '1 bottle'], ['pep', 'Black peppercorns', '1'], ['cum', 'Cumin and coriander seed', '1 each'], ['slt', 'Sea salt', '1'], ['hny', 'Raw honey (optional)', '1 small jar']]],
  ['Set-up, once', [['jui', 'Cold press juicer', '1'], ['jar', 'Glass jars with lids, about 300 mL', '6 to 8'], ['spn', 'Salad spinner', '1'], ['nmb', 'Fine strainer or nut milk bag', '1'], ['con', 'Glass food containers', 'a set'], ['bot', 'Steel or glass water bottle', '1'], ['sun', 'SPF 50+ sunscreen', '1'], ['hat', 'Hat for morning walks', '1']]],
  ['Optional (ask your GP or pharmacist first)', [['cre', 'Creatine monohydrate powder', ''], ['om3', 'Fish oil', ''], ['mag', 'Magnesium glycinate', '']]],
];

const dayNo = () => daysBetween(START, todayKey()) + 1;
const phaseOf = n => PHASES.find(p => n >= p[0] && n <= p[1]);
const weekNo = n => Math.max(1, Math.ceil(n / 7));
// Social steps and phases move every ten days.
const weekIx = n => Math.min(3, Math.max(0, Math.floor((n - 1) / 10)));
const dowIx = () => (new Date().getDay() + 6) % 7;
const tbl = (heads, rows, cls = '') => `<div class="table-wrap"><table class="rs-tbl ${cls}"><thead><tr>${heads.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r.on ? ' class="on"' : ''}>${(r.cells || r).map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const fold = (title, inner, open = false) => `<details class="rs-fold"${open ? ' open' : ''}><summary>${esc(title)}</summary>${inner}</details>`;
const NOTE = `<p class="muted small note">General guidance, not medical advice. If you have a health condition, take medication or feel low for more than two weeks, see your GP. In a crisis call Lifeline on 13 11 14, or 000.</p>`;

const SUBS = () => [['#/reset', 'Today', 'today'], ['#/reset/week', 'Week', 'week'], ['#/reset/food', 'Food', 'food'], ['#/reset/juice', 'Juice', 'juice'], ['#/reset/ten', 'Ten', 'ten'], ...(isOn('fitness.shop') ? [['#/reset/shop', 'Shop', 'shop']] : [])];

function today() {
  const n = dayNo(), ph = phaseOf(n), t = bag().anchors[todayKey()] || {}, done = ANCHORS.filter(a => t[a[0]]).length;
  const banner = n < 1 ? `<p class="h3">Starts in ${1 - n} day${1 - n === 1 ? '' : 's'}</p><p class="muted small">Use the time to shop and set your wake time.</p>`
    : n > DAYS ? `<p class="h3">The ${DAYS} days are done</p><p class="muted small">Choose three anchors to keep. The page still works any day you want it.</p>`
    : `<p class="h3">Day ${n} of ${DAYS}</p><p class="muted small">Week ${weekNo(n)} · ${esc(ph[2])} · ${esc(ph[3])}</p><div class="rs-bar"><i style="width:${Math.round(n / DAYS * 100)}%"></i></div>`;
  const w = WEEK[dowIx()];
  return `<section class="card rs-day"><p class="eyebrow">December Reset</p>${banner}</section>`
    + howTo('How the reset works', [
      'Do the <b>six anchors</b> each day. Everything else is extra.',
      'Tick each one as you go. Your ticks stay private on your device.',
      'Missed a day? Start again at the next meal. A missed day loses nothing.',
      'Every meal is raw plants first. Beef, eggs and fish are the only cooked foods.',
      'Juice sits beside your meals. It never replaces them.',
    ])
    + `<section class="card"><p class="eyebrow">Today's six anchors · ${done} of 6</p><ul class="rs-list">${ANCHORS.map(([id, emo, title, line]) => `<li class="${t[id] ? 'on' : ''}">
        <button type="button" class="gs-tick" data-rs-a="${id}" aria-pressed="${t[id] ? 'true' : 'false'}" aria-label="${esc(title)}">✓</button>
        <span class="rs-txt"><b><span aria-hidden="true">${emo}</span> ${esc(title)}</b><span>${esc(line)}</span></span></li>`).join('')}</ul>
      <p class="muted small">Bonus: screens down by 9:30 pm, lights out by 10.</p></section>`
    + `<section class="card"><p class="eyebrow">${esc(w[0])}</p><ul class="rs-kv"><li><span>Move</span><b>${esc(w[1])}</b></li>${w[2] ? `<li><span>Kitchen</span><b>${esc(w[2])}</b></li>` : ''}<li><span>People and spirit</span><b>${esc(w[3])}</b></li>
      ${n >= 1 && n <= DAYS ? `<li><span>Social step</span><b>${esc(LADDER[weekIx(n)][0])}</b></li>` : ''}</ul></section>`
    + fold('The day, hour by hour', tbl(['Time', 'What'], DAYPLAN) + `<p class="muted small">Hot day? Train before 8 am or after 5:30 pm, drink more water, and use sunscreen and a hat whenever the UV index is 3 or more.</p>`)
    + `<p class="muted small note">“His mercies never fail. They are new every morning” (${refLink('Lamentations 3:22-23')}). You are not earning anything here. You are looking after what you have been given.</p>` + NOTE;
}

function week() {
  const n = dayNo(), d = dowIx();
  return `<section class="card"><p class="eyebrow">The week</p><p class="muted small">Every week follows the same seven days, so you never have to decide what today is.</p>
      ${tbl(['Day', 'Move (7 am)', 'Kitchen', 'People and spirit'], WEEK.map((r, i) => ({ cells: r, on: i === d })), 'rs-week')}</section>`
    + `<section class="card"><p class="eyebrow">Four phases</p><ol class="rs-phases">${PHASES.map(p => `<li class="${n >= p[0] && n <= p[1] ? 'on' : ''}"><p><b>Days ${p[0]} to ${p[1]} · ${esc(p[2])}</b> <span class="jr-chip">${esc(p[3])}</span></p><p class="muted small">${esc(p[4])}</p></li>`).join('')}</ol></section>`
    + fold('Strength sessions', STRENGTH.map(([name, rows]) => `<p class="rs-sub">${esc(name)}</p>${tbl(['Exercise', 'Week 1', 'Weeks 2 to 6'], rows)}`).join('')
      + `<p class="muted small">Stop each set with two or three reps still in you. Add a little weight when every set feels easy. About 35 to 45 minutes.</p>`)
    + fold('Steady sessions and intervals', `<ul class="rs-plain"><li><b>Steady (Tuesday, Thursday).</b> A brisk walk, ride or easy jog at a pace where you can still talk in full sentences. 30 minutes in week 1, building to 40 to 45.</li>
      <li><b>Intervals (Friday, from week 2).</b> Warm up for five minutes, then six rounds of 30 seconds hard and 90 seconds easy, on a bike or an uphill walk. Cooler mornings only.</li>
      <li><b>Every day.</b> 7,000 to 9,000 steps, and ten minutes of stretching most evenings.</li></ul>`)
    + fold('Social steps, phase by phase', tbl(['Phase', 'Each day', 'This phase\'s stretch'], LADDER.map((r, i) => ({ cells: [String(i + 1), ...r], on: n >= 1 && n <= DAYS && weekIx(n) === i })))
      + `<p class="muted small">Nerves rise, then settle. That settling is how it gets easier.</p>`)
    + fold('Sunday journal prompts', `<ol class="rs-plain">${PROMPTS.map(p => `<li>${esc(p)}</li>`).join('')}</ol>`)
    + fold('Weekly review (Sunday, 10 minutes)', `<ul class="rs-plain"><li>How did I sleep, and how were my energy and mood, out of 10?</li><li>What helped this week? What got in the way?</li><li>One change for next week.</li></ul>`)
    + fold('Christmas, New Year and day 40', `<ul class="rs-plain"><li>Keep the wake time, the morning light and a walk. Let the rest flex.</li><li>Eat before a party: eggs, beef or fish with a raw plate. Bring a fruit platter or a salad you can eat, and hold water with lime and mint.</li><li>Leave when you planned to, so tomorrow's wake time holds.</li>
      <li><b>31 December, 20 minutes.</b> Look back over the year. Write ten things you are thankful for, and what you are leaving behind.</li>
      <li><b>9 January, day 40, 45 minutes.</b> Look back over the 40 days. Finish “This year I am someone who…” five times. Choose three anchors to keep, and tell one person you trust. Bring other foods back one at a time, a few days apart.</li></ul>`)
    + NOTE;
}

function food() {
  return `<section class="card"><p class="eyebrow">The plate, every meal</p><ul class="rs-kv"><li><span>Raw first</span><b>Half the plate or more: salad, raw vegetables, sprouts. Eat this part first</b></li><li><span>Protein</span><b>One to two palms: grass-finished beef, pastured eggs or wild fish. Sprouts and soaked nuts add a little more</b></li>
      <li><span>Fruit</span><b>One or two fists, seasonal</b></li><li><span>Fat</span><b>A thumb or two: olive oil, avocado, coconut, soaked nuts and seeds</b></li></ul>
      <p class="muted small">Everything is raw apart from the beef, eggs and fish. Three meals inside about twelve hours, for example 7:30 am to 7:30 pm.</p></section>`
    + `<section class="card"><p class="eyebrow">Meal ideas</p><ul class="rs-kv">${MEALS.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul></section>`
    + fold('What is in and what is out', tbl(['Food', 'These 40 days'], SWAPS), true)
    + fold('Flavour without onion, garlic or chili', `<ul class="rs-plain"><li>Cracked black pepper takes the place of chili.</li><li>Lemon or lime, ginger, cumin, coriander and fresh herbs do the rest.</li><li>Olive oil and a pinch of sea salt on every salad.</li></ul>`)
    + fold('Prep twice a week (45 minutes)', `<ol class="rs-plain">${BATCH.map(b => `<li>${esc(b)}</li>`).join('')}</ol><p class="muted small">Sunday afternoon and Wednesday evening.</p>`)
    + (isOn('fitness.shop') ? `<a class="btn primary wide" href="#/reset/shop">🛒 Open the shopping list</a>` : `<a class="mod-more" href="#/modules/fitness">Shopping list <span>Module</span></a>`)
    + `<p class="muted small note">Eat enough. This plan has no grains or starch, so if you feel weak, dizzy or cold, or your training drops off, add more fruit, eggs, beef and nuts, and see your GP if it does not lift. Raw sprouts can carry food-poisoning bacteria: keep them cold, eat them before the use-by date and throw out any that smell off or look slimy.</p>` + NOTE;
}

function juice() {
  return `<section class="card"><p class="eyebrow">One glass with lunch</p><p>200 to 250 mL of mostly-vegetable juice each day, with a second glass on training days if you want it.</p></section>`
    + `<section class="card"><p class="eyebrow">Rules</p><ul class="rs-plain">${JUICE_RULES.map(r => `<li>${esc(r)}</li>`).join('')}</ul></section>`
    + `<section class="card"><p class="eyebrow">Eight recipes · about 250 to 350 mL each</p><ol class="rs-juices">${JUICES.map(([name, what, why]) => `<li><p><b>${esc(name)}</b> <span class="muted small">${esc(why)}</span></p><p class="muted small">${esc(what)}</p></li>`).join('')}</ol></section>`
    + fold('A simple rotation', tbl(['Days', 'Juice'], ROTATION))
    + NOTE;
}

function ten() {
  return `<section class="card rs-day"><p class="eyebrow">Ten principles</p><p class="h3">The why behind the six anchors</p><p class="muted small">Ten health principles, each fitted to this reset. Nothing new to tick: the anchors already carry them.</p></section>`
    + `<section class="card"><p class="eyebrow">Morning priming · 10 minutes</p><ol class="rs-plain">${PRIME.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>`
    + `<section class="card"><ol class="rs-juices">${TEN.map(([t, what, here]) => `<li><p><b>${esc(t)}</b></p><p class="muted small">${esc(what)}</p><p class="small">${esc(here)}</p></li>`).join('')}</ol></section>`
    + `<p class="muted small note">Adapted from Tony Robbins, “The Core Principles of Health”. “Your body is a temple of the Holy Spirit” (${refLink('1 Corinthians 6:19-20')}).</p>` + NOTE;
}

function shop() {
  const b = bag(), all = SHOP.flatMap(g => g[1]), got = all.filter(i => b.shop[i[0]]).length + b.extra.filter(x => x.done).length, total = all.length + b.extra.length;
  const row = (id, name, amt, on, own) => `<li class="${on ? 'on' : ''}"><button type="button" class="gs-tick" data-rs-i="${esc(id)}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${esc(name)}">✓</button>
    <span class="rs-txt"><b>${esc(name)}</b>${amt ? `<span>${esc(amt)}</span>` : ''}</span>${own ? `<button type="button" class="link small" data-rs-del="${esc(id)}" aria-label="Remove ${esc(name)}">Remove</button>` : ''}</li>`;
  return `<section class="card rs-day"><p class="eyebrow">Shopping list · week 1</p><p class="h3">${got} of ${total} in the trolley</p><div class="rs-bar"><i style="width:${total ? Math.round(got / total * 100) : 0}%"></i></div>
      <p class="muted small">Amounts are for one person for a week. Tick as you shop. Clear the ticks each Saturday and use it again.</p></section>`
    + SHOP.map(([g, items]) => `<section class="card"><p class="eyebrow">${esc(g)}</p><ul class="rs-list">${items.map(([id, name, amt]) => row(id, name, amt, !!b.shop[id])).join('')}</ul></section>`).join('')
    + `<section class="card"><p class="eyebrow">Your own items</p>${b.extra.length ? `<ul class="rs-list">${b.extra.map(x => row('x:' + x.id, x.t, '', !!x.done, true)).join('')}</ul>` : '<p class="muted small">Add anything else you need.</p>'}
      <form class="row gap" data-rs-add><input type="text" name="t" maxlength="60" placeholder="Add an item" aria-label="Add an item" autocomplete="off"><button class="btn sm">Add</button></form></section>`
    + `<div class="row gap center"><button type="button" class="link small" data-rs-clear>Clear all ticks</button></div>` + NOTE;
}

export function render(params) {
  const sub = ['week', 'food', 'juice', 'ten', 'shop'].includes(params[0]) ? params[0] : 'today';
  const body = sub === 'week' ? week() : sub === 'food' ? food() : sub === 'juice' ? juice() : sub === 'ten' ? ten() : sub === 'shop' ? shop() : today();
  const resetOn = isOn('fitness.reset');
  return `<a class="back" href="#/fitness">${icons.back}Fitness</a>`
    + (sub === 'shop' ? head('Shopping list', 'Raw, fresh food for the week.') : head('December Reset', '40 days to reset body, mind, people and spirit.'))
    + (resetOn ? tabs(SUBS(), sub) : '') + body;
}

export function mount(root) {
  const on = (sel, fn) => root.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el, bag())));
  on('[data-rs-a]', (el, b) => { const t = (b.anchors[todayKey()] ||= {}), id = el.dataset.rsA; if (t[id]) delete t[id]; else t[id] = 1; save(); rerender(); if (ANCHORS.every(x => t[x[0]])) toast('All six today. Well done.'); });
  on('[data-rs-i]', (el, b) => { const id = el.dataset.rsI; if (id.startsWith('x:')) { const x = b.extra.find(y => 'x:' + y.id === id); if (x) x.done = !x.done; } else if (b.shop[id]) delete b.shop[id]; else b.shop[id] = 1; save(); rerender(); });
  on('[data-rs-del]', (el, b) => { b.extra = b.extra.filter(y => 'x:' + y.id !== el.dataset.rsDel); save(); rerender(); });
  on('[data-rs-clear]', (el, b) => { b.shop = {}; b.extra.forEach(x => { x.done = false; }); save(); toast('Ticks cleared'); rerender(); });
  root.querySelector('[data-rs-add]')?.addEventListener('submit', e => {
    e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return;
    bag().extra.push({ id: Math.random().toString(36).slice(2, 8), t }); save(); rerender();
  });
}
