// Sabbath and focus setup guide (15 Nov 2026, Coach C8 first half). A web app cannot block other apps, so this
// walks a person through setting up iOS Focus, Screen Time downtime and a phone-down timer on their own phone.
// Rest is a gift, never a performance (Mark 2:27): no streaks, no scores, no claims about health or results.
// The timer saves minutes only (day().phoneDownMin), never sent to the coach. Scripture pairings are a draft for Sefiel.
// The one-task focus block is NOT here: it waits on Emetiel's grade.
import { day, save } from '../store.js';
import { esc, head, howTo, refLink, toast } from '../ui.js';
import { ringTimer, mountRingTimer } from '../ringtimer.js';
import { rerender } from '../app.js';

// 17 Nov 2026: each guide is a one-step-at-a-time walkthrough with a phone picture, so it is easy to follow while
// holding the phone. Each step: [emoji, where on the phone, what to do, optional tip].
const GUIDES = [
  ['sabbath', '🕊️', 'A Sabbath Focus', 'Quiet the phone for your day of rest.', [
    ['⚙️', 'Settings › Focus', 'Open <b>Settings</b>, then tap <b>Focus</b>.'],
    ['➕', 'Focus', 'Tap <b>+</b> (top right), then <b>Custom</b>.'],
    ['🕊️', 'New Focus', 'Name it <b>Sabbath</b>. Pick an icon and colour.', 'Then tap Customise Focus.'],
    ['👨‍👩‍👦', 'People', 'Choose who can still reach you.', 'Family, your brother, your pastor.'],
    ['📱', 'Apps', 'Allow only what you want.', 'Phone and Messages are a good start.'],
    ['⏰', 'Add Schedule › Time', 'Set your day and hours.', 'e.g. Sunday, sunrise to sunset.'],
    ['🌅', 'Customise Screens', 'Optional: pick a quiet Lock Screen and hide badges.'],
    ['✅', 'Control Centre', 'Tap <b>Done</b>. Swipe down any time and tap <b>Focus › Sabbath</b>.'],
  ]],
  ['deep', '🎯', 'A Deep work Focus', 'For the hours you want one thing in front of you.', [
    ['⚙️', 'Settings › Focus', 'Open <b>Settings</b>, then tap <b>Focus</b>.'],
    ['➕', 'Focus', 'Tap <b>+</b>, choose <b>Work</b> or <b>Custom</b>.', 'Name it Deep work.'],
    ['🧭', 'People & Apps', 'Allow only what you truly need.', 'Everything else can wait.'],
    ['⏰', 'Add Schedule', 'Optional: set your usual work hours.', 'Or start it by hand when you sit down.'],
    ['💬', 'Focus Status', 'Turn on <b>Focus Status</b>.', 'Messages lets people know you are focused.'],
    ['✅', 'Control Centre', 'Done. Swipe down and tap the Focus to end it.'],
  ]],
  ['downtime', '🌙', 'Screen Time downtime', 'A set time each day when only chosen apps stay open.', [
    ['⚙️', 'Settings › Screen Time', 'Open <b>Settings</b>, then <b>Screen Time</b>.', 'If it is off, tap Turn On Screen Time.'],
    ['🌙', 'Downtime › Schedule', 'Tap <b>Downtime</b>, then <b>Schedule</b>.'],
    ['🕘', 'Schedule', 'Set the times.', 'e.g. 9 pm to 6 am, every day.'],
    ['📖', 'Always Allowed', 'Choose apps that stay open.', 'Phone, Messages, your Bible app.'],
    ['🔐', 'Screen Time Passcode', 'Optional: let someone you trust set a passcode.', 'Not your own phone passcode.'],
    ['✅', 'All set', 'Downtime closes apps. A Focus quiets notifications. Both can run together.'],
  ]],
];
const phone = (g, i) => { const [e, where, t, tip] = g[4][i]; return `
  <div class="sx-phone" aria-hidden="true"><div class="sx-notch"></div><div class="sx-screen">
    <p class="sx-where">${where}</p><div class="sx-emoji">${e}</div><div class="sx-rows"><i></i><i></i><i></i></div></div></div>
  <div class="sx-text" aria-live="polite"><p class="sx-count">Step ${i + 1} of ${g[4].length}</p><p class="sx-do">${t}</p>${tip ? `<p class="sx-tip">${tip}</p>` : ''}</div>`; };
const stepper = (g, i = 0) => `<div class="sx" data-sx="${g[0]}" data-i="${i}">
  <div class="sx-stage">${phone(g, i)}</div>
  <div class="sx-dots" role="tablist" aria-label="Steps">${g[4].map((_, k) => `<button type="button" class="${k === i ? 'on' : k < i ? 'done' : ''}" data-sx-go="${k}" aria-label="Step ${k + 1}"></button>`).join('')}</div>
  <div class="row gap sx-nav"><button type="button" class="btn ghost" data-sx-prev ${i ? '' : 'disabled'}>← Back</button>
  <button type="button" class="btn primary grow" data-sx-next>${i === g[4].length - 1 ? 'Done ✓' : 'Next →'}</button></div></div>`;

const MINS = [15, 30, 60, 90];
// 17 Nov 2026: what the phone is put down FOR. The time is given to something, not just taken from the phone.
const PURPOSES = [
  ['pray', '🙏', 'Prayer', 'Talk with God, or sit with Him in silence.', ['With God', 'Pray', 'He is near']],
  ['word', '📖', 'Scripture', 'Read slowly, and let one line stay with you.', ['In the Word', 'Read slowly', 'Let it speak']],
  ['people', '👨‍👩‍👦', 'My people', 'Full attention for the person in front of you.', ['Be present', 'Listen well', 'Love on purpose']],
  ['rest', '🌿', 'Rest', 'A walk, a nap, a meal, the sky. Receive the gift.', ['Rest', 'Breathe', 'Rest is a gift']],
  ['work', '🎯', 'One task', 'One thing in front of you, done well.', ['One thing', 'Stay with it', 'Work as unto Him']],
];
let pdFor = 'pray';
const pdWords = () => JSON.stringify((PURPOSES.find(p => p[0] === pdFor) || PURPOSES[0])[4]);

export function render() {
  const d = day(), m = d.phoneDownMin || 0;
  return head('Sabbath and focus', 'Set your phone up to serve your rest, not to rule it.') + howTo('How this works', [
      'A web app cannot block other apps. These cards walk you through doing it on your own iPhone, in its Settings.',
      'Tap a card, then follow one step at a time with your phone in hand. Menu names can vary a little between iOS versions.',
      'The timer below simply counts quietly while your phone rests. It saves minutes only.',
    ])
    + `<section class="card sab-frame"><p class="eyebrow">Draft for Sefiel to check</p>
      <p class="serif-quote">“Remember the Sabbath day, to keep it holy… For in six days the LORD made the heavens and the earth, the sea, and all that is in them, and rested the seventh day.”</p>
      <p class="muted small">${refLink('Exodus 20:8-11')}</p>
      <p class="serif-quote">“The Sabbath was made for man, and not man for the Sabbath.”</p>
      <p class="muted small">${refLink('Mark 2:27')}. Rest is a gift from God. It is not a task to get right, and nothing here is scored.</p></section>`
    + GUIDES.map(g => { const [id, ic, t, sub, steps] = g; return `<details class="card sab-guide" id="sab-${id}"><summary><span class="sab-ic">${ic}</span><span class="grow"><b>${t}</b><br><span class="muted small">${sub} · ${steps.length} steps</span></span></summary>
        ${stepper(g)}</details>`; }).join('')
    + `<section class="card rt-card pd-card"><p class="eyebrow">Phone-down timer 📵</p><p class="h3">Put the phone down to make room. What is the room for?</p>
      <p class="muted small">The phone is not the enemy; it just fills every gap. Choose what you are giving this time to, set a length, and put it face down.
      “Walk circumspectly… redeeming the time” (${refLink('Ephesians 5:15-16')}, draft for Sefiel).</p>
      <div class="pd-for" role="radiogroup" aria-label="What this time is for">${PURPOSES.map(([k, e, n]) => `<button type="button" class="pd-opt ${k === pdFor ? 'on' : ''}" role="radio" aria-checked="${k === pdFor}" data-pd-for="${k}"><span class="pd-e">${e}</span><span>${n}</span></button>`).join('')}</div>
      <p class="pd-hint" data-pd-hint>${(PURPOSES.find(p => p[0] === pdFor) || PURPOSES[0])[3]}</p>
      ${ringTimer({ id: 'phonedown', mins: MINS, hue: 'ice', words: (PURPOSES.find(p => p[0] === pdFor) || PURPOSES[0])[4] })}
      <p class="muted small center-text">The screen can lock; a soft tone sounds at the end. Only the minutes are saved, on this device.</p>
      ${m ? `<p class="pd-today">🕊️ Today: <b>${m} min</b> with the phone down</p>` : ''}</section>
    <p class="muted small note">No streaks and no targets. Rest on a day you do not manage it is still rest.</p>`;
}

export function mount(root) {
  const open = (location.hash.match(/#\/sabbath\/(\w+)/) || [])[1];
  if (open) root.querySelector('#sab-' + open)?.setAttribute('open', '');
  const guides = root.querySelectorAll('.sab-guide');
  guides.forEach(gd => gd.addEventListener('click', e => {
    const box = e.target.closest('[data-sx]'); if (!box) return;
    const g = GUIDES.find(x => x[0] === box.dataset.sx), n = g[4].length; let i = +box.dataset.i;
    if (e.target.closest('[data-sx-next]')) { if (i === n - 1) { toast(`${g[2]} is set. Rest well.`); box.closest('details').open = false; i = 0; } else i++; }
    else if (e.target.closest('[data-sx-prev]')) i = Math.max(0, i - 1);
    else if (e.target.closest('[data-sx-go]')) i = +e.target.closest('[data-sx-go]').dataset.sxGo;
    else return;
    const back = i < +box.dataset.i;
    box.outerHTML = stepper(g, i);
    const nb = root.querySelector(`[data-sx="${g[0]}"] .sx-stage`); nb?.classList.add(back ? 'from-left' : 'from-right');
  }));
  // Swipe left or right on the phone picture.
  let x0 = null;
  guides.forEach(gd => gd.addEventListener('touchstart', e => { if (e.target.closest('.sx-stage')) x0 = e.touches[0].clientX; }, { passive: true }));
  guides.forEach(gd => gd.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, box = e.target.closest('[data-sx]'); x0 = null; if (!box || Math.abs(dx) < 40) return;
    box.querySelector(dx < 0 ? '[data-sx-next]' : '[data-sx-prev]')?.click(); }));
  const pd = root.querySelector('.pd-card');
  pd?.querySelectorAll('[data-pd-for]').forEach(b => b.addEventListener('click', () => {
    pdFor = b.dataset.pdFor; const P = PURPOSES.find(p => p[0] === pdFor);
    pd.querySelectorAll('[data-pd-for]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    pd.querySelector('[data-pd-hint]').textContent = P[3];
    const box = pd.querySelector('[data-rt]'); box.dataset.rtWords = pdWords();
    if (!pd.classList.contains('rt-running')) box.querySelector('[data-rt-word]').textContent = P[4][0];
  }));
  mountRingTimer(pd?.querySelector('[data-rt]'), { title: 'Phone down', label: () => 'Phone down · ' + (PURPOSES.find(p => p[0] === pdFor) || PURPOSES[0])[2], onDone: mins => {
    const d = day(); d.phoneDownMin = (d.phoneDownMin || 0) + mins; save(); toast('Welcome back. Thank You, Lord.'); navigator.vibrate?.(200); rerender();
  } });
}

// Small card for the Faith screen.
export function sabbathCard() {
  return `<a class="card ev-card" href="#/sabbath"><p class="eyebrow">Sabbath and focus</p><p class="h3">Set your phone up for rest</p><p class="muted small">Step-by-step iPhone setup, and a quiet phone-down timer.</p></a>`;
}
