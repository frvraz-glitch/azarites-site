// Coach's Nexus config: every screen, module, plan and action; the ecosystem (owner sees Studio and the vault).
import { initNexus, vaultLink } from './nexus.js';
import { state } from './store.js';
import { MODULES, STAGES } from './data/field.js';
import { PLANS } from './data/faith.js';
import { parseRef, refLabel } from './data/refs.js';
import { isCoach } from './connect.js';

export const STUDIO_URL = 'https://claude.ai/artifact/V6JkZaU2F2hbGGD4fnXGiK';

const SCREENS = [
  ['🏠', 'Home', 'Today at a glance: the One Thing, five steps, check-in', '#/home', 'Today'],
  ['✝️', 'Faith · Today', 'Today\'s reading and a prayer guide', '#/faith', 'Faith'],
  ['📖', 'Bible', 'The whole Bible (KJV)', '#/faith/bible', 'Faith'],
  ['🗺️', 'Reading plans', 'Choose a plan for your season', '#/faith/plans', 'Faith'],
  ['✍️', 'Journal', 'Thankful, praying, learning', '#/faith/journal', 'Faith'],
  ['🙏', 'Prayer list', 'What you are praying for, with answered dates', '#/faith/prayer', 'Faith'],
  ['🖼️', 'Verse card maker', 'Make a card from any verse and save it as an image', '#/faith/cards', 'Faith'],
  ['🤫', 'Be still', 'A silent timer with Psalm 46:10', '#/faith', 'Faith'],
  ['🔊', 'Read aloud', 'Hear today\'s passage read to you', '#/faith', 'Faith'],
  ['🌙', 'Evening review', 'What God did, what to confess, what to carry (Psalm 139:23–24)', '#/evening', 'Today'],
  ['🕊️', 'Sabbath and focus setup', 'Set up an iPhone Sabbath Focus, Deep work Focus and downtime', '#/sabbath', 'Faith'],
  ['⏳', 'Phone-down timer', 'Count quietly with the phone face down; minutes only', '#/sabbath', 'Faith'],
  ['🧠', 'Frame · Today', 'One truth from the Word to carry', '#/frame', 'Frame'],
  ['🔁', 'Transform a thought', 'Name the lie, hear what God says', '#/frame/transform', 'Frame'],
  ['⚖️', 'Thought test', 'Test a heavy thought against the truth', '#/frame/thoughts', 'Frame'],
  ['📈', 'Wellbeing check', 'Five questions every two weeks (WHO-5)', '#/frame/wellbeing', 'Frame'],
  ['🌿', 'Care habits', 'Small habits for mind and mood', '#/frame/care', 'Frame'],
  ['🆘', 'Get help', 'Who to call, and when', '#/frame/help', 'Frame'],
  ['🏃', 'Move', 'Your plan and minutes toward 150 a week', '#/fitness', 'Fitness'],
  ['🚶', 'Guided walk or run', 'A voice and Scripture cues as you go', '#/fitness', 'Fitness'],
  ['📅', 'Programme weeks', 'A gentle four or six week build for walking or running', '#/fitness', 'Fitness'],
  ['🌙', 'Rest and breath prayer', 'Breathe with a short prayer; sleep habits', '#/fitness/rest', 'Fitness'],
  ['🥗', 'Fuel', 'Water vessel, fuel check, simple food habits', '#/fitness/fuel', 'Fitness'],
  ['🕊️', 'How is your soul?', 'One tap, and a Psalm for where you are', '#/fitness/fuel', 'Fitness'],
  ['❤️', 'Family', 'Love one person on purpose today', '#/family', 'Family'],
  ['🧭', 'Your Path', 'Identity → Vision → Mission → Calling → Assignment → Goals', '#/field', 'Field'],
  ['📜', 'My Blueprint', 'Your one-page summary', '#/field/blueprint', 'Field'],
  ['👣', 'Weekly steps', 'This week\'s step on your path', '#/field/steps', 'Field'],
  ['🤝', 'Share my step with a brother', 'Send this week\'s step to one brother (Proverbs 27:17)', '#/field/steps', 'Field'],
  ['💬', 'Message my coach', 'Private messages with your human coach', '#/connect', 'Coach'],
  ['✨', 'AI coach', 'Think it through with Claude, any time', '#/connect/ai', 'Coach'],
  ['📊', 'Where your week went', 'Days with a step in SPIRIT, SOUL, SOMA, SOCIAL and STEWARD', '#/home', 'Today'],
  ['🪨', 'Your journey', 'Intake → first audit → 7x7 Life Reset → monthly audits → stones', '#/journey', 'Coach'],
  ['🌱', 'Begin a 7x7 Life Reset', 'Choose the day your seven weeks begin', '#/journey/start', 'Coach'],
  ['🧭', 'Weekly Alignment Audit™', 'Your week, four reflections, sent to your coach', '#/audit', 'Coach'],
  ['🗓️', 'Monthly Alignment Audit™', 'SPIRIT · SOUL · SOMA · SOCIAL · STEWARD, with last month\'s outline', '#/audit/month', 'Coach'],
  ['📈', 'Audit history', 'Past audits and coach notes', '#/audit/history', 'Coach'],
  ['🗣️', 'Send feedback', 'What\'s helping and what\'s in the way', '#/feedback', 'Coach'],
  ['👤', 'Me and settings', 'Profile, backup, support numbers', '#/me', 'Me'],
];

function items() {
  const out = SCREENS.map(([ic, t, s, href, g]) => ({ ic, t, s, href, g, k: g }));
  if (isCoach()) out.push({ ic: '🛡️', t: 'Coach view', s: 'Your clients: last audit, a step to assign, messages', href: '#/coach', g: 'Coach' });
  for (const m of MODULES) {
    const st = STAGES.find(s => s.id === m.stage);
    out.push({ ic: state.field.done[m.id] ? '✓' : String(st?.n || '·'), t: m.title, s: `${st?.name || ''} · ${m.min || 10} min`, href: `#/field/m/${m.id}`, g: 'Path modules', k: st?.q });
  }
  for (const [id, p] of Object.entries(PLANS)) out.push({ ic: '📘', t: p.title, s: p.for, href: '#/faith/plans', g: 'Reading plans', k: id });
  return out;
}

function eco() {
  const out = [
    { ic: '📸', t: '@azarites on Instagram', s: 'Christ-centred formation', url: 'https://www.instagram.com/azarites/', g: 'Follow along' },
    { ic: '🙋', t: '@azagape on Instagram', s: 'Aziel\'s own channel', url: 'https://www.instagram.com/azagape/', g: 'Follow along' },
    { ic: '📖', t: 'Read in NKJV (YouVersion)', s: 'Open the Bible app', url: 'https://www.bible.com/bible/114/JHN.1.NKJV', g: 'Follow along' },
  ];
  if (isCoach()) out.push(
    { ic: '🎬', t: 'Azarites Studio', s: 'Content pipeline, team, vision, finance', url: STUDIO_URL, g: 'Owner' },
    { ic: '🗂️', t: 'CEO Desk (vault)', s: 'Your one page of decisions', url: vaultLink('1 Command Centre/CEO Desk'), g: 'Owner' },
    { ic: '🧑‍🏫', t: 'Coaching OS (vault)', s: 'Client files and programmes', url: vaultLink('6 Build/Coaching'), g: 'Owner' },
    { ic: '🤝', t: 'Ask Chiz for a client summary', s: 'Claude: coaching operations', prompt: 'Chiz, summarise this week across my AZR Coach clients (messages, audits, feedback) and draft one reply per client for my review.', g: 'Owner' },
  );
  return out;
}

function ref(q) {
  if (!/\d/.test(q)) return null;
  const r = parseRef(q); if (!r) return null;
  return { label: refLabel(r), href: `#/faith/read/${r.b}/${r.c}/${r.v1 || ''}/${r.v2 || ''}` };
}

export const startNexus = go => initNexus({ app: 'coach', go, items, eco, ref });
