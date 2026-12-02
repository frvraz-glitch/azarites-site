// The Temple: five pillars (Faith, Fitness, Frame, Field, Family), one daily practice each (18 Nov 2026).
// Tap a column or a practice when it is done; that raises the pillar and counts as that pillar's daily step.
// "Do you not know that your body is a temple of the Holy Spirit?" (1 Corinthians 6:19). The Temple is a
// picture of a whole life offered to God (Romans 12:1), never a score of worth.
import { state, save, day, todayKey } from '../store.js';
import { esc, PILLARS, LOGO, ring, sheet, closeSheet, toast } from '../ui.js';
import { setStep, stepDone } from '../progress.js';
import { whenLine, smallFor, byTime, daySheet, planned } from '../rhythm.js';

// 18 Nov 2026 (Aziel): fifteen rites were too many. Each pillar now has ONE daily practice that gathers its three
// parts into a single step. Tap it (or its column) when it is done: that raises the pillar and counts as the day's step.
// The parts stay listed on the card as a guide, never as extra boxes to tick.
export const RITES = {
  faith: [{ k: 'day', g: '📖', l: 'Word and prayer', d: 'Read today\'s passage slowly, pray (praise, repent, ask, yield), then sit in His presence, phone away.', parts: ['📖 Pages', '🙏 Prayer', '🤍 Presence'], href: '#/faith' }],
  fitness: [{ k: 'day', g: '💪', l: 'Move and fuel', d: 'Move your body (walk, run or train), drink water through the day and eat whole foods.', parts: ['🚶 Move', '💧 Water', '🥚 Fuel'], href: '#/fitness' }],
  frame: [{ k: 'day', g: '🕯️', l: 'Renew your mind', d: 'Set your mind on one truth from God\'s Word, say it aloud, then be still before Him with a slow breath prayer.', parts: ['🕯️ Set your mind', '🗣️ Speak the truth', '🌬️ Be still'], href: '#/frame' }],
  field: [{ k: 'day', g: '🎯', l: 'Vision to One Thing', d: 'Declare your vision and goals, then a deep-work block to complete your One Thing.', parts: ['🌄 Vision and Goals', '⏳ Deep Work', '✅ One Thing'], href: '#/field' }],
  family: [{ k: 'day', g: '🤝', l: 'Love on purpose', d: 'Pray for your people by name, then love one on purpose with today\'s fruit of the Spirit.', parts: ['🕊️ Pray', '🤝 Love one', '🍇 Fruit'], href: '#/family' }],
};
// 26 Nov 2026 (Aziel: RITES-PLAIN): clients see the plain defaults above. Aziel's own wording for his two practices is kept
// as his personal overrides, set once on his devices (the app's owner) and synced with the rest of state.temple.
const OWNER_RITES = { fitness: { d: 'Sunrise and cold shower; run, gym, kriya or Flow60; 3 L of water and whole foods.', parts: ['🌅 Sunrise and cold', '🏋️ Train', '🥚 Fuel'] }, frame: { d: 'Set your mind on one truth, declare it (Metanoia), then be still: breath prayer, Priming, Magma State or SMK.', parts: ['🕯️ Set your mind', '🔥 Metanoia', '🌬️ Be still'] } };
export function keepOwnerRites() {
  const t = (state.temple ||= {}); if (t.ownerRites) return;
  t.rites ||= {};
  for (const p of Object.keys(OWNER_RITES)) if (!t.rites[p]?.length) t.rites[p] = [{ k: 'day', ...OWNER_RITES[p] }];
  t.ownerRites = true; save();
}
// Left to right, matching the tab bar (17 Nov 2026: flipped so Faith comes first).
export const ORDER = ['faith', 'fitness', 'frame', 'field', 'family'];
// 17 Nov 2026 (Aziel): Faith is the pillar shown first; when its three rites are done the panel moves on to the next.
export const FLOW = ['faith', 'fitness', 'frame', 'field', 'family'];


// 17 Nov 2026: the Fruit of the Spirit rite is one concrete act a day, one fruit at a time (Galatians 5:22–23).
const FRUIT = [
  ['❤️', 'Love', 'Do one job at home for someone without being asked'],
  ['😊', 'Joy', 'Tell someone one thing you\'re thankful for about them'],
  ['🕊️', 'Peace', 'Make peace: send the message that settles one tension'],
  ['⏳', 'Patience', 'Let someone finish talking before you answer, all day'],
  ['🤲', 'Kindness', 'Buy a coffee or a meal for someone, or help with a task'],
  ['🌱', 'Goodness', 'Speak well of someone who isn\'t in the room'],
  ['🪨', 'Faithfulness', 'Keep one promise you made, or follow up on one you forgot'],
  ['🌿', 'Gentleness', 'Lower your voice and soften your words in one hard moment'],
  ['🛡️', 'Self-control', 'Phone away at the table or in one conversation'],
];
// 17 Nov 2026: the client can choose today's fruit from a drop-down; otherwise it rotates by day.
export const FRUITS = FRUIT;
export const fruitIndex = () => { const p = day().fruitPick; return Number.isInteger(p) ? p : ((Math.floor(Date.parse(todayKey()) / 864e5) % 9) + 9) % 9; };
export const fruitToday = () => FRUIT[fruitIndex()];
export function ritesFor(p) {
  const own = state.temple?.rites?.[p] || [];
  return RITES[p].map((r, i) => ({ ...r, ...(own[i]?.k === r.k ? own[i] : {}), k: r.k, href: r.href }));
}
// 22 Nov 2026: a pillar page can tick its practice part by part (Faith: Presence, Pages, Prayer). When every part is
// done there, the pillar's practice on Home ticks itself too. Keys match the order of each practice's `parts`.
const PART_KEYS = { faith: ['pages', 'prayer', 'presence'] };
const partDone = (d, p, i) => !!PART_KEYS[p] && !!d.rites?.[`${p}.${PART_KEYS[p][i]}`];
const allParts = (d, p) => !!PART_KEYS[p] && PART_KEYS[p].every(k => d.rites?.[`${p}.${k}`]);
const lit = (d, p, k) => !!d.rites?.[`${p}.${k}`] || (k === 'day' && allParts(d, p));
const raised = (d, p) => RITES[p].every(r => lit(d, p, r.k));

// ---------- the drawing ----------
const VW = 1000, VH = 760;
const COLS = ORDER.map((p, i) => ({ p, cx: 150 + i * 175 }));
const SHAFT_TOP = 268, SHAFT_BOT = 628, BW = 104, TW = 90; // shaft from capital to base; bottom and top widths
const STONE_H = (SHAFT_BOT - SHAFT_TOP) / 3;
const wAt = y => TW + (BW - TW) * ((y - SHAFT_TOP) / (SHAFT_BOT - SHAFT_TOP));

function stonePoly(cx, i) { // one stone now spans the whole shaft
  const y0 = SHAFT_TOP, y1 = SHAFT_BOT;
  const a = wAt(y0) / 2, b = wAt(y1) / 2;
  return { pts: `${cx - a},${y0} ${cx + a},${y0} ${cx + b},${y1} ${cx - b},${y1}`, y0, y1, w: (a + b) };
}
function flutes(cx, y0, y1) {
  let s = '';
  for (let f = -3; f <= 3; f++) {
    const x0 = cx + f * (wAt(y0) / 8), x1 = cx + f * (wAt(y1) / 8);
    s += `<line x1="${x0.toFixed(1)}" y1="${y0 + 4}" x2="${x1.toFixed(1)}" y2="${y1 - 4}"/>`;
  }
  return s;
}

function templeSVG(d) {
  const T = todayKey();
  const cols = COLS.map(({ p, cx }) => {
    const rites = ritesFor(p), color = PILLARS[p].color;
    const stones = rites.map((r, i) => {
      const s = stonePoly(cx, i), on = lit(d, p, r.k), key = `${p}.${r.k}`;
      return `<g class="ts ${on ? 'on' : ''} ${lastTap === key ? 'pop' : ''}" style="--pc:${color}" role="button" tabindex="0" data-rite="${key}" aria-pressed="${on}" aria-label="${PILLARS[p].name}: ${esc(r.l)}${on ? ' (done)' : ''}">
        <polygon class="ts-body" points="${s.pts}"/><polygon class="ts-tint" points="${s.pts}"/><polygon class="ts-shade" points="${s.pts}"/>
        <g class="ts-fl">${flutes(cx, s.y0, s.y1)}</g>
        <text class="ts-g" x="${cx}" y="${((s.y0 + s.y1) / 2 + 13).toFixed(1)}">${r.g}</text></g>`;
    }).join('');
    // capital (echinus + abacus) and base (torus + plinth)
    const cap = `<path class="t-cap" d="M${cx - TW / 2 - 4},${SHAFT_TOP} Q${cx},${SHAFT_TOP - 30} ${cx + TW / 2 + 4},${SHAFT_TOP} Z"/><rect class="t-aba" x="${cx - 62}" y="${SHAFT_TOP - 30}" width="124" height="16" rx="2"/>`;
    const base = `<rect class="t-torus" x="${cx - BW / 2 - 8}" y="${SHAFT_BOT}" width="${BW + 16}" height="12" rx="6"/><rect class="t-plinth" x="${cx - BW / 2 - 14}" y="${SHAFT_BOT + 12}" width="${BW + 28}" height="14" rx="2"/>`;
    return `<g class="tcol ${raised(d, p) ? 'raised' : ''}" style="--pc:${color}">${cap}${stones}${base}</g>`;
  }).join('');
  const tri = Array.from({ length: 9 }, (_, i) => `<rect class="t-tri" x="${118 + i * 96}" y="196" width="18" height="34" rx="2"/>`).join('');
  // 22 Nov 2026: the Temple in the Lovers Comet / Eternal Cosmos look of the new AZR mark: a liquid-chrome temple on an
  // indigo starfield, the chrome orbit of the mark ringing it, and one gold comet arriving over the roof.
  // 22 Nov 2026: the real AZR mark (the 3D liquid-chrome render), not a redraw.
  const mark = `<circle cx="500" cy="118" r="54" fill="url(#tg-gold-glow)" opacity=".35"/><image href="img/azarites-mark.png" x="452" y="66" width="96" height="96" preserveAspectRatio="xMidYMid meet"/>`;
  return `<svg class="temple-svg" viewBox="0 0 ${VW} ${VH}" role="group" aria-label="Your Temple">
    <defs>
      <linearGradient id="tg-chrome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d5d8de"/><stop offset=".55" stop-color="#4a4e58"/><stop offset=".8" stop-color="#eef1f5"/><stop offset="1" stop-color="#7d8494"/></linearGradient>
      <linearGradient id="tg-stone" x1="0" x2="1"><stop offset="0" stop-color="#7d8494"/><stop offset=".18" stop-color="#eef1f5"/><stop offset=".36" stop-color="#ffffff"/><stop offset=".58" stop-color="#9aa1ae"/><stop offset=".78" stop-color="#3f434d"/><stop offset="1" stop-color="#b9c0cb"/></linearGradient>
      <linearGradient id="tg-shade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
      <linearGradient id="tg-roof" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f9"/><stop offset=".4" stop-color="#b9c0cb"/><stop offset=".62" stop-color="#565b66"/><stop offset=".85" stop-color="#e6ebf2"/><stop offset="1" stop-color="#8a92a3"/></linearGradient>
      <linearGradient id="tg-step" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dde4"/><stop offset=".5" stop-color="#7d8494"/><stop offset="1" stop-color="#2c2f37"/></linearGradient>
      <radialGradient id="tg-sky" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#1c2160"/><stop offset=".45" stop-color="#0d1030" stop-opacity=".9"/><stop offset="1" stop-color="#05060b" stop-opacity="0"/></radialGradient>
      <radialGradient id="tg-gold-glow"><stop offset="0" stop-color="#e8b864" stop-opacity=".9"/><stop offset="1" stop-color="#e8b864" stop-opacity="0"/></radialGradient>
      <linearGradient id="tg-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8893a" stop-opacity="0"/><stop offset=".7" stop-color="#c8893a" stop-opacity=".7"/><stop offset="1" stop-color="#ffe6a8"/></linearGradient>
      <linearGradient id="tg-tymp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2160"/><stop offset="1" stop-color="#0b0d26"/></linearGradient>
      <filter id="tg-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>
    </defs>
    <rect class="t-sky" x="-40" y="-20" width="1080" height="780" rx="28" fill="#05060b"/>
    <rect x="-40" y="-20" width="1080" height="780" rx="28" fill="url(#tg-sky)"/>
    <g class="t-stars"><circle cx="313" cy="97" r="0.9" fill="#f3ede2" opacity="0.84"/><circle cx="70" cy="373" r="2.2" fill="#f3ede2" opacity="0.37"/><circle cx="430" cy="45" r="0.9" fill="#a59e94" opacity="0.60"/><circle cx="846" cy="79" r="1.1" fill="#a59e94" opacity="0.92"/><circle cx="582" cy="254" r="1.1" fill="#f3ede2" opacity="0.68"/><circle cx="111" cy="268" r="2.2" fill="#f3ede2" opacity="0.69"/><circle cx="564" cy="436" r="0.9" fill="#a59e94" opacity="0.69"/><circle cx="169" cy="62" r="0.9" fill="#a59e94" opacity="0.39"/><circle cx="188" cy="435" r="1.6" fill="#f3ede2" opacity="0.63"/><circle cx="949" cy="231" r="1.1" fill="#f3ede2" opacity="0.77"/><circle cx="229" cy="368" r="2.2" fill="#a8dcff" opacity="0.88"/><circle cx="743" cy="184" r="0.9" fill="#f3ede2" opacity="0.66"/><circle cx="145" cy="219" r="1.6" fill="#a8dcff" opacity="0.37"/><circle cx="678" cy="489" r="2.2" fill="#f3ede2" opacity="0.55"/><circle cx="341" cy="318" r="1.6" fill="#f3ede2" opacity="0.85"/><circle cx="971" cy="303" r="0.9" fill="#f3ede2" opacity="0.79"/><circle cx="298" cy="370" r="1.6" fill="#f3ede2" opacity="0.78"/><circle cx="910" cy="222" r="1.6" fill="#f3ede2" opacity="0.45"/><circle cx="94" cy="38" r="1.3" fill="#f3ede2" opacity="0.79"/><circle cx="392" cy="587" r="1.6" fill="#f3ede2" opacity="0.45"/><circle cx="396" cy="178" r="1.1" fill="#a8dcff" opacity="0.87"/><circle cx="265" cy="266" r="1.3" fill="#a8dcff" opacity="0.92"/><circle cx="130" cy="113" r="1.1" fill="#f3ede2" opacity="0.36"/><circle cx="851" cy="117" r="1.3" fill="#f3ede2" opacity="0.44"/><circle cx="537" cy="390" r="1.3" fill="#f3ede2" opacity="0.76"/><circle cx="516" cy="395" r="0.9" fill="#a8dcff" opacity="0.89"/><circle cx="797" cy="560" r="2.2" fill="#a8dcff" opacity="0.59"/><circle cx="388" cy="308" r="1.6" fill="#f3ede2" opacity="0.46"/><circle cx="1014" cy="282" r="0.9" fill="#f3ede2" opacity="0.71"/><circle cx="79" cy="363" r="2.2" fill="#f3ede2" opacity="0.92"/><circle cx="621" cy="45" r="1.1" fill="#a59e94" opacity="0.58"/><circle cx="642" cy="611" r="2.2" fill="#f3ede2" opacity="0.63"/><circle cx="92" cy="312" r="1.6" fill="#a8dcff" opacity="0.64"/><circle cx="61" cy="65" r="1.3" fill="#f3ede2" opacity="0.64"/><circle cx="704" cy="330" r="1.1" fill="#a59e94" opacity="0.57"/><circle cx="701" cy="585" r="2.2" fill="#f3ede2" opacity="0.94"/><circle cx="885" cy="446" r="1.3" fill="#a59e94" opacity="0.57"/><circle cx="147" cy="494" r="2.2" fill="#a59e94" opacity="0.82"/><circle cx="319" cy="143" r="1.1" fill="#f3ede2" opacity="0.84"/><circle cx="754" cy="145" r="2.2" fill="#a8dcff" opacity="0.56"/><circle cx="1" cy="18" r="1.3" fill="#a8dcff" opacity="0.51"/><circle cx="704" cy="612" r="1.6" fill="#f3ede2" opacity="0.92"/><circle cx="357" cy="141" r="1.1" fill="#a8dcff" opacity="0.47"/><circle cx="187" cy="399" r="2.2" fill="#f3ede2" opacity="0.64"/><circle cx="662" cy="512" r="0.9" fill="#f3ede2" opacity="0.90"/><circle cx="799" cy="480" r="1.6" fill="#f3ede2" opacity="0.61"/><circle cx="644" cy="56" r="1.6" fill="#a8dcff" opacity="0.59"/><circle cx="974" cy="464" r="1.1" fill="#f3ede2" opacity="0.37"/><circle cx="596" cy="298" r="1.1" fill="#a59e94" opacity="0.85"/><circle cx="1009" cy="421" r="1.3" fill="#f3ede2" opacity="0.68"/><circle cx="109" cy="9" r="0.9" fill="#a59e94" opacity="0.80"/><circle cx="118" cy="631" r="1.1" fill="#f3ede2" opacity="0.37"/><circle cx="196" cy="321" r="2.2" fill="#f3ede2" opacity="0.51"/><circle cx="414" cy="84" r="1.3" fill="#a8dcff" opacity="0.75"/><circle cx="834" cy="331" r="2.2" fill="#f3ede2" opacity="0.67"/><circle cx="525" cy="12" r="1.6" fill="#f3ede2" opacity="0.72"/><circle cx="793" cy="96" r="1.1" fill="#a8dcff" opacity="0.72"/><circle cx="98" cy="40" r="2.2" fill="#a59e94" opacity="0.68"/><circle cx="801" cy="68" r="2.2" fill="#f3ede2" opacity="0.50"/><circle cx="264" cy="494" r="2.2" fill="#a8dcff" opacity="0.69"/><circle cx="776" cy="584" r="1.6" fill="#f3ede2" opacity="0.72"/><circle cx="506" cy="328" r="1.3" fill="#a8dcff" opacity="0.65"/><circle cx="826" cy="325" r="1.1" fill="#a59e94" opacity="0.88"/><circle cx="969" cy="166" r="2.2" fill="#f3ede2" opacity="0.85"/><circle cx="115" cy="78" r="1.6" fill="#f3ede2" opacity="0.39"/><circle cx="225" cy="47" r="1.3" fill="#f3ede2" opacity="0.89"/><circle cx="134" cy="458" r="1.3" fill="#f3ede2" opacity="0.50"/><circle cx="115" cy="299" r="0.9" fill="#a8dcff" opacity="0.88"/><circle cx="143" cy="427" r="1.1" fill="#f3ede2" opacity="0.77"/><circle cx="1024" cy="258" r="1.6" fill="#f3ede2" opacity="0.56"/><circle cx="68" cy="234" r="1.3" fill="#a59e94" opacity="0.63"/><circle cx="715" cy="246" r="2.2" fill="#a59e94" opacity="0.53"/><circle cx="988" cy="72" r="1.1" fill="#f3ede2" opacity="0.40"/><circle cx="258" cy="580" r="1.1" fill="#f3ede2" opacity="0.80"/><circle cx="839" cy="544" r="1.3" fill="#a8dcff" opacity="0.44"/><circle cx="944" cy="365" r="1.3" fill="#f3ede2" opacity="0.52"/><circle cx="818" cy="117" r="0.9" fill="#f3ede2" opacity="0.91"/><circle cx="643" cy="513" r="0.9" fill="#a59e94" opacity="0.86"/><circle cx="41" cy="552" r="1.6" fill="#f3ede2" opacity="0.55"/><circle cx="556" cy="593" r="1.3" fill="#a59e94" opacity="0.43"/><circle cx="529" cy="153" r="0.9" fill="#f3ede2" opacity="0.51"/><circle cx="162" cy="597" r="1.3" fill="#a59e94" opacity="0.81"/><circle cx="277" cy="320" r="1.1" fill="#f3ede2" opacity="0.56"/><circle cx="-11" cy="160" r="0.9" fill="#f3ede2" opacity="0.79"/><circle cx="554" cy="121" r="1.6" fill="#f3ede2" opacity="0.91"/><circle cx="83" cy="524" r="1.6" fill="#a8dcff" opacity="0.68"/><circle cx="912" cy="621" r="1.3" fill="#f3ede2" opacity="0.94"/><circle cx="333" cy="533" r="1.1" fill="#a8dcff" opacity="0.94"/><circle cx="1011" cy="536" r="0.9" fill="#f3ede2" opacity="0.73"/><circle cx="903" cy="276" r="0.9" fill="#f3ede2" opacity="0.75"/></g>
    <g class="t-comet"><path d="M560,40 L900,-6" stroke="url(#tg-trail)" stroke-width="5" stroke-linecap="round" transform="rotate(0)"/><circle cx="905" cy="-7" r="34" fill="url(#tg-gold-glow)"/><circle cx="905" cy="-7" r="8" fill="#ffe6a8"/></g>
    <ellipse class="t-orbit-back" cx="500" cy="430" rx="520" ry="120" fill="none" stroke="url(#tg-chrome)" stroke-width="5" stroke-opacity=".55" transform="rotate(-8 500 430)"/>
    <ellipse cx="500" cy="728" rx="470" ry="20" fill="#000" opacity=".55"/>
    <path class="t-roof" d="M70,170 L500,42 L930,170 Z"/>
    <path class="t-tymp" d="M128,160 L500,62 L872,160 Z"/>
    ${mark}
    <rect class="t-cornice" x="56" y="166" width="888" height="22" rx="3"/>
    <rect class="t-frieze" x="80" y="188" width="840" height="48"/>${tri}
    <rect class="t-arch" x="72" y="236" width="856" height="16" rx="2"/>
    ${cols}
    <rect class="t-step s1" x="48" y="654" width="904" height="22" rx="3"/>
    <rect class="t-step s2" x="26" y="676" width="948" height="22" rx="3"/>
    <rect class="t-step s3" x="4" y="698" width="992" height="24" rx="3"/>
    <path d="M1015,358 L1015,364 L1014,370 L1011,377 L1007,384 L1002,391 L995,398 L987,405 L977,412 L966,419 L954,427 L941,434 L926,441 L911,449 L894,456 L876,463 L857,470 L837,477 L816,484 L794,490 L772,497 L749,503 L725,509 L700,515 L675,521 L649,526 L623,531 L597,536 L570,541 L544,545 L517,549 L490,552 L463,556 L436,559 L409,561 L383,564 L357,565 L331,567 L306,568 L281,569 L257,569 L234,569 L211,569 L189,568 L168,567 L148,565 L129,563 L110,561 L93,558 L77,555 L62,552 L49,548 L36,544 L25,540 L15,536 L7,531 L-0,525 L-6,520 L-10,514 L-13,508 L-15,502" fill="none" stroke="#05060b" stroke-opacity=".7" stroke-width="12" stroke-linecap="round" transform="translate(0 4)"/><path class="t-orbit-front" d="M1015,358 L1015,364 L1014,370 L1011,377 L1007,384 L1002,391 L995,398 L987,405 L977,412 L966,419 L954,427 L941,434 L926,441 L911,449 L894,456 L876,463 L857,470 L837,477 L816,484 L794,490 L772,497 L749,503 L725,509 L700,515 L675,521 L649,526 L623,531 L597,536 L570,541 L544,545 L517,549 L490,552 L463,556 L436,559 L409,561 L383,564 L357,565 L331,567 L306,568 L281,569 L257,569 L234,569 L211,569 L189,568 L168,567 L148,565 L129,563 L110,561 L93,558 L77,555 L62,552 L49,548 L36,544 L25,540 L15,536 L7,531 L-0,525 L-6,520 L-10,514 L-13,508 L-15,502" fill="none" stroke="url(#tg-chrome)" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
}

let lastTap = '', selP = null;
// 17 Nov 2026: link your goals to your daily rites. Each rite can carry one short goal note (private to the client),
// written in the app or loaded from a file ({"notes": {"faith.pages": "..."}}).
const notes = () => ((state.temple ||= {}).notes ||= {});
const note = (p, k) => notes()[`${p}.${k}`] || '';
const count = (d, p) => RITES[p].filter(r => lit(d, p, r.k)).length;

// Today's Rites (16 Nov 2026): the Temple and the five daily steps in one card. One rite (or anything logged on that
// pillar's page) is the pillar's step for the day; all three raise the pillar. Pick a pillar to see its three rites.
export function templeCard() {
  const d = day(), n = ORDER.filter(p => raised(d, p)).length;
  const [fg, fn, fa] = fruitToday();
  const goalLine = p => { const ns = Object.entries(notes()).filter(([k]) => k.startsWith(p + '.')).map(([, v]) => v); return ns.length ? `<ul class="rp-goals">${ns.map(v => `<li>🎯 ${esc(v)}</li>`).join('')}</ul>` : ''; };
  // 26 Nov 2026: each practice can carry its moment in the day, and a small version for a full day (js/rhythm.js).
  const small = !!d.small, next = planned().length ? byTime().find(p => !lit(d, p, 'day') && !stepDone(p)) : null;
  const html = `<section class="card temple rites-card ${n === 5 ? 'kept' : ''}" aria-label="Today's Rites">
    <div class="row between center"><div><p class="eyebrow">Today's Rites</p>
      <p class="h3">${n === 5 ? 'All five pillars raised. Rest in Him.' : n ? `${n} of 5 pillars raised today` : 'Five practices, one for each pillar.'}</p></div>
      ${ring(n / 5, { size: 52, label: `${n}/5` })}</div>
    <div class="temple-stage">${templeSVG(d)}
      <div class="temple-labels">${COLS.map(({ p: q, cx }) => `<span class="tl ${raised(d, q) ? 'full' : ''}" style="--pc:${PILLARS[q].color};left:${(cx / VW * 100).toFixed(2)}%"><b>${PILLARS[q].name}</b><span><i class="${raised(d, q) ? 'on' : ''}"></i></span></span>`).join('')}</div>
    </div>
    <ul class="rp-list rp-five">${ORDER.map(p => { const r = ritesFor(p)[0], on = lit(d, p, r.k); return `<li class="rp ${on ? 'on' : ''}" style="--pc:${PILLARS[p].color}">
        <button type="button" class="rp-tick" data-rite="${p}.${r.k}" aria-pressed="${on}" aria-label="${esc(r.l)}${on ? ' (done)' : ''}"><span aria-hidden="true">${on ? '✓' : r.g}</span></button>
        <a class="rp-t" href="${r.href}"><span class="rp-p">${PILLARS[p].name}${p === next ? ' <i class="rp-next">Next</i>' : ''}</span><b>${esc(r.l)}</b><small>${small ? esc(smallFor(p)) : esc(r.d)}</small>
          ${small ? '' : `<span class="rp-parts">${(r.parts || []).map((x, i) => `<i class="${partDone(d, p, i) ? 'on' : ''}">${partDone(d, p, i) ? '✓ ' : ''}${esc(x)}</i>`).join('')}</span>`}
          ${whenLine(p) ? `<span class="rp-when">${esc(whenLine(p))}</span>` : ''}
          ${p === 'family' ? `<span class="rp-fruit">${fg} ${esc(fn)}: ${esc(fa)}</span>` : ''}${goalLine(p)}</a>
        <button type="button" class="rp-link" data-rite-note="${p}.day" aria-label="Link a goal for ${esc(r.l)}">${notes()[p + '.day'] ? '✎' : '🎯+'}</button>
        ${p === 'family' ? `<label class="rp-pick"><span class="sr">Choose today's fruit</span><select data-fruit-pick>${FRUIT.map(([g, nm], i) => `<option value="${i}" ${i === fruitIndex() ? 'selected' : ''}>${g} ${nm}</option>`).join('')}</select></label>` : ''}</li>`; }).join('')}</ul>
    <div class="row gap wrap center rp-tools"><button type="button" class="chip" data-plan-day>${planned().length ? 'Plan my day' : 'Plan when each one happens'}</button><button type="button" class="chip ${small ? 'on' : ''}" data-small-day aria-pressed="${small}">${small ? 'Small versions on' : 'Full day? Small versions'}</button></div>
    ${small ? '<p class="muted small center-text">A small step is still a step. His love for you doesn\'t change with the size of it.</p>' : ''}
    <div class="row gap wrap center rp-tools"><button type="button" class="link small" data-notes-load>Load goal links from a file</button></div>
    <p class="muted small center-text">Tap a column or a practice when it's done. His mercies are new every morning (Lamentations 3:22–23).</p>
  </section>`;
  lastTap = '';
  return html;
}

export function mountTemple(root, rerender) {
  root.querySelector('[data-plan-day]')?.addEventListener('click', () => daySheet(rerender));
  root.querySelector('[data-small-day]')?.addEventListener('click', () => { const d = day(); d.small = !d.small; save(); rerender(); });
  root.querySelectorAll('[data-rite-note]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); const key = b.dataset.riteNote, cur = notes()[key] || '';
    const s = sheet(`<p class="eyebrow">Link a goal</p><p class="h3">Which goal does this rite serve?</p>
      <form class="stack" data-note-form><label class="sr" for="rn-t">Goal note</label><input id="rn-t" maxlength="120" value="${esc(cur)}" placeholder="e.g. Write the Gospel of John by hand">
      <p class="muted small">It shows under the rite each day, so the daily step stays tied to the bigger goal.</p>
      <div class="row gap"><button class="btn primary grow">Save</button>${cur ? '<button type="button" class="btn ghost" data-note-clear>Remove</button>' : ''}</div></form>`);
    s.querySelector('[data-note-form]').addEventListener('submit', ev => { ev.preventDefault(); const v = s.querySelector('#rn-t').value.trim(); if (v) notes()[key] = v; else delete notes()[key]; save(); closeSheet(); rerender(); });
    s.querySelector('[data-note-clear]')?.addEventListener('click', () => { delete notes()[key]; save(); closeSheet(); rerender(); });
  }));
  root.querySelector('[data-notes-load]')?.addEventListener('click', () => {
    const inp = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    inp.onchange = async () => { try { const j = JSON.parse(await inp.files[0].text()), n = j.notes || j; let c = 0;
      for (const [k, v] of Object.entries(n)) if (/^(faith|fitness|frame|field|family)\.\w+$/.test(k) && typeof v === 'string') { notes()[k] = v.slice(0, 120); c++; }
      save(); toast(`${c} goal links loaded`); rerender(); } catch { toast('That file could not be read'); } };
    inp.click();
  });
  root.querySelector('[data-fruit-pick]')?.addEventListener('change', e => { day().fruitPick = +e.target.value; save(); rerender(); });
  root.querySelectorAll('[data-rite]').forEach(b => {
    if (b.tagName.toLowerCase() !== 'button') b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
    b.addEventListener('click', e => {
      e.preventDefault();
      const key = b.dataset.rite, [p] = key.split('.'), d = day();
      if (!d.rites?.[key] && allParts(d, p)) { toast(`Done in ${PILLARS[p].name}: all three parts are ticked there.`); return; }
      d.rites ||= {}; d.rites[key] = !d.rites[key]; lastTap = d.rites[key] ? key : ''; selP = p;
      setStep(p, count(d, p) > 0); // anything logged on the pillar's page still counts through stepDone
      if (d.rites[key]) navigator.vibrate?.(12);
      save(); rerender();
    });
  });
}
