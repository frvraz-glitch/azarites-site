/* Azarites funnel forms (Night Build 2, 4 Dec 2026).
   Every form posts to the Kit form "Newsletter site" with the download name and where the person came from.
   Kit tags and the welcome sequence are set by automations inside Kit. */
const KIT_FORM_ID = '10254409';
const SOW = { enabled: false, url: '' };   // turn on when Aziel chooses a giving link

const SOURCES = { dm: 'instagram-dm', azagape: 'azagape', bio: 'azarites-bio', yt: 'youtube', email: 'email' };
const qs = new URLSearchParams(location.search);

/* 19 Dec 2026: one bio page per account, used on every platform.
   Put ?p=tt (or ig, fb, yt, th) on the bio link in each platform's profile,
   and every link on the page carries it, so Kit shows which platform each sign-up came from,
   for example lead_source "azagape-tiktok". With no ?p= nothing changes. */
const PLATFORMS = { ig: 'instagram', tt: 'tiktok', fb: 'facebook', yt: 'youtube', th: 'threads' };
if (document.body && document.body.classList.contains('bio') && PLATFORMS[qs.get('p')]) {
  const plat = PLATFORMS[qs.get('p')];
  document.querySelectorAll('.blinks a[href^="/"]').forEach(a => {
    const u = new URL(a.getAttribute('href'), location.origin);
    const base = u.searchParams.get('src');
    if (!base || u.pathname.endsWith('.pdf') || u.pathname.endsWith('.jpg')) return;
    u.searchParams.set('src', base + '-' + plat);
    a.setAttribute('href', u.pathname + u.search);
  });
}

const src = qs.get('src');
const srcBase = src ? String(src).split('-')[0] : '', srcPlat = src && src.includes('-') ? String(src).split('-').slice(1).join('-') : '';
const leadSource = SOURCES[src] || (SOURCES[srcBase] && srcPlat ? SOURCES[srcBase] + '-' + srcPlat : (src ? String(src).slice(0, 40) : 'azarites.com'));
const store = (k, v) => { try { v === undefined ? null : sessionStorage.setItem(k, v); return sessionStorage.getItem(k); } catch { return null; } };
if (src) store('az_src', leadSource);
const source = store('az_src') || leadSource;

const FALLBACK = {
  'rites30': '/assets/guides/Azarites-RITES-30-Field-Guide.pdf',
  'audit': '/assets/free/Azarites-Alignment-Audit.pdf',
  'rite-faith': '/assets/guides/rites/Rite-01-Faith.pdf',
  'rite-frame': '/assets/guides/rites/Rite-02-Frame.pdf',
  'rite-fitness': '/assets/guides/rites/Rite-03-Fitness.pdf',
  'rite-family': '/assets/guides/rites/Rite-05-Family.pdf',
  'rite-field': '/assets/guides/rites/Rite-04-Field.pdf',
  'azagape-loved': '/assets/guides/AZAGAPE-Loved-Not-Earned.pdf',
};

async function send(f, download) {
  const body = new URLSearchParams({
    email_address: f.email.value.trim(),
    first_name: f.first_name.value.trim(),
    'fields[rite_download]': download,
    'fields[lead_source]': source,
  });
  if (f.consult_time && f.consult_time.value.trim()) body.set('fields[consult_time]', f.consult_time.value.trim().slice(0, 200));
  const r = await fetch(`https://app.kit.com/forms/${KIT_FORM_ID}/subscriptions`, { method: 'POST', body, headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('kit ' + r.status);
}

document.querySelectorAll('form.eform[data-download]').forEach(f => {
  const download = f.dataset.download, msg = f.querySelector('.msg'), go = f.querySelector('button[type=submit]');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    msg.textContent = '';
    if (!f.first_name.value.trim()) { msg.textContent = 'Add your first name.'; f.first_name.focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) { msg.textContent = 'Check your email address.'; f.email.focus(); return; }
    if (!f.consent.checked) { msg.textContent = 'Tick the box so we can email you.'; return; }
    go.disabled = true; msg.textContent = 'Sending…';
    try {
      await send(f, download);
      location.href = '/thanks/?r=' + encodeURIComponent(download);
    } catch (err) {
      go.disabled = false;
      const pdf = FALLBACK[download];
      // 17 Dec 2026: a consultation request must never be lost, so offer a second way to reach Aziel.
      msg.innerHTML = pdf
        ? 'We couldn’t reach our mail service just now. <a href="' + pdf + '">Open it here</a>, and try again later for the emails.'
        : download === 'consult'
          ? 'We couldn’t reach our mail service just now. Try again in a minute, or message <a href="https://instagram.com/azagape" target="_blank" rel="noopener">@azagape</a> on Instagram with the times that suit.'
          : 'We couldn’t reach our mail service just now. Please try again in a minute.';
    }
  });
});

/* Thanks page: put the right download first, or a different message for the waitlist and consultations. */
if (window.AZ_THANKS) {
  const r = qs.get('r') || 'rites30', first = document.getElementById('t-first');
  const li = first && first.closest('li');
  if (window.AZ_THANKS[r] && li) {
    li.querySelector('b').textContent = window.AZ_THANKS[r][0];
    first.href = window.AZ_THANKS[r][1];
  } else if (li && (r === 'founding' || r === 'consult')) {
    li.querySelector('b').textContent = r === 'founding' ? 'You’re on the founding waitlist' : 'We’ll email you about a time';
    li.querySelector('p').textContent = r === 'founding'
      ? 'We’ll write when founding places open. Nothing is charged by joining the list.'
      : 'Aziel will reply by email with a time that suits. In the meantime, RITES 30 is free.';
    first.textContent = 'Get RITES 30'; first.href = '/rites30/';
  }
  // 16 Dec 2026: don't offer the step they just took. After the Audit, step 2 is RITES 30; after a consult request, step 3 is the founding waitlist.
  const steps = document.querySelectorAll('#t-steps li');
  const swap = (li, b, p, href) => { if (!li) return; li.querySelector('b').textContent = b; li.querySelector('p').textContent = p; li.querySelector('a').href = href; };
  if (r === 'audit') swap(steps[1], 'Start RITES 30', 'Thirty days, one small act a day, across the five RITES. Free.', '/rites30/');
  if (r === 'consult') swap(steps[2], 'Join the founding waitlist', 'Hear first when founding places open. Nothing is charged by joining.', '/founding/');
}

/* Sow: hidden until a giving link is set. */
if (SOW.enabled && SOW.url) {
  const s = document.getElementById('sow');
  if (s) { s.hidden = false; document.getElementById('sow-link').href = SOW.url; }
}
