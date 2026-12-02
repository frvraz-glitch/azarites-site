// The Azarites catalogue: every product the store sells or gives away. This file is the source of truth.
// It is bundled into the server (never served as a public file), so private fields (files, knowledge) stay private.
// /api/catalog returns the public view.
//
// Money is in cents, currency from CURRENCY (aud). Status: live | waitlist | apply | draft (draft = hidden from the store).
// Prices and free resources approved by Aziel on 2 Dec 2026 ("yes, update all of the wording, resources … to move this forward").
//
// Types and what a buyer gets:
//   membership  recurring access (grants keys like 'app') through Stripe Billing
//   download    files (free ones are public assets; paid ones stream from R2 after an access check)
//   bundle      several products at one price (grants each slug)
//   course      lessons in sections, progress ticks (content/courses/<slug>.js)
//   cohort      a course with dates and seats, waitlist when closed
//   call        a paid call: pick a time, pay, confirmed (10-minute hold while paying)
//   coaching    apply first; Aziel accepts and sends a payment link
//   ai          a Custom AI chat (content/knowledge/<slug>.md is what it knows)
//   newsletter  paid letter issues (content/letters/)
//   free        free download for an email (lead magnet)
//
// accessDays: for one-time purchases that include time-limited access (e.g. the app with coaching). Blank = lifetime.

export const SETTINGS = {
  storeName: 'Azarites',
  supportEmail: 'rites@azarites.com',       // the inbox buyers can reply to
  bookingHours: {                            // calls in Australia/Brisbane time (OWNER_TZ). Change the days and hours here
    days: [1, 2, 3, 4],                      // Mon–Thu (Fri is Field, Sat review, Sun Sabbath: no calls)
    start: '09:00', end: '15:00', bufferMin: 15, noticeHours: 24, horizonDays: 28,
  },
};

export const PRODUCTS = [
  // ---------- the membership: the Azarites app ----------
  {
    slug: 'azarites-app', type: 'membership', status: 'live', featured: true,
    title: 'Azarites Membership',
    tagline: 'The Azarites app, the fellowship and the Letter, in one place.',
    image: '/assets/mark-3d-chrome.webp',
    description: [
      'Your private Azarites app inside azarites.com: Faith, Fitness, Family and Field, with a plain-words guide on every screen.',
      'RITES 30: thirty days, one act a day, each block a little heavier.',
      'The AI Coach beside you, built to point you to Christ, not to itself.',
      'The prayer wall and a direct line to Coach Az.',
      'Your data is private to you. Cancel in one click, any time.',
    ],
    prices: [
      { id: 'monthly', label: 'Monthly', amount: 2000, interval: 'month' },
    ],
    grants: ['app', 'letter', 'ai:coach-az', 'app-guide'],
  },

  // ---------- one-to-one ----------
  {
    slug: 'consult', type: 'call', status: 'live',
    title: 'One-on-one session with Coach Az',
    tagline: 'One hour. Your hardest face of life, laid out plainly.',
    image: '/assets/coach-az.webp',
    description: [
      'Sixty minutes on a video call with Aziel, founder of Azarites.',
      'Bring the face of life that went quiet first: faith, body, mind, family or work.',
      'You leave with one next step and the verse that carries it.',
      'Coaching and education, not medical or mental health treatment.',
    ],
    prices: [{ id: 'once', label: 'One session', amount: 10000 }],
    call: { minutes: 60 },
    upsell: 'azarites-app',
  },
  {
    slug: 'coaching-6', type: 'coaching', status: 'apply',
    title: 'Coaching: six weeks',
    tagline: 'Six weeks, one call a week, walked with Coach Az.',
    image: '/assets/coach-az.webp',
    description: [
      'Six weekly calls and the Azarites app with your coach in it.',
      'Weekly Alignment Audits that Aziel reads and answers.',
      'Founding rate for the first five clients.',
      'Apply first. If it is a fit, Aziel sends your payment link.',
    ],
    prices: [{ id: 'once', label: 'Six weeks', amount: 50000 }],
    grants: ['coaching-6', 'app'],
    accessDays: 56, // six weeks of calls plus two weeks to finish well
    questions: ['What face of life feels hardest right now?', 'What do you hope is different in six weeks?', 'Where are you on Instagram or YouTube, if anywhere?'],
  },

  // ---------- cohorts ----------
  {
    slug: 'temple-101', type: 'cohort', status: 'waitlist',
    title: 'Temple 101',
    tagline: 'Seven weeks. Four faces. Ten places.',
    image: '/assets/orbit/indigo-0.webp',
    description: [
      'A seven-week cohort across the four faces: spirit, soul, body and relationships.',
      'One call a week, daily portions in the Azarites app, and an audit at the end.',
      'Count the cost up front (Luke 14:28). Join the waitlist to hear first when dates are set.',
    ],
    prices: [{ id: 'once', label: 'Cohort place', amount: 19700 }],
    seats: 10,
    grants: ['temple-101', 'app'],
    accessDays: 90,
  },
  {
    slug: 'founding-7x7', type: 'cohort', status: 'waitlist',
    title: 'Azarites 7x7: founding cohort',
    tagline: 'Seven by seven. Ten founding places. February 2027.',
    image: '/assets/orbit/indigo-3.webp',
    description: [
      'Forty-nine days in blocks of seven, walked together.',
      'Ten founding places. Starts February 2027.',
    ],
    prices: [{ id: 'once', label: 'Founding place', amount: 29700 }],
    seats: 10,
    grants: ['founding-7x7', 'app'],
    accessDays: 90,
  },

  // ---------- free tools (lead magnets: email in, download out) ----------
  // Filled from the finished resources. Files under /assets are public static files.
  // The Alignment Audit is the one featured free invitation (Brand Bible). The others sit quieter, under it.
  {
    slug: 'alignment-audit', type: 'free', status: 'live', featured: true,
    title: 'The Alignment Audit',
    tagline: 'Where you stand on each pillar today, and the first goals to work on.',
    image: '/assets/free/audit-cover.jpg',
    description: [
      'Tool 1 of the Azarites Formation Framework.',
      'Where you stand on each of the five pillars today, and the first goals to work on together.',
      'Allow about 45 minutes. Fill it in on screen, alone or with your coach.',
    ],
    files: [{ name: 'Azarites Alignment Audit (PDF)', path: '/assets/free/Azarites-Alignment-Audit.pdf' }],
    kitTag: 'lead: alignment-audit', upsell: 'azarites-app',
  },
  {
    slug: 'our-god-is-we-are', type: 'free', status: 'draft', // hidden until rebuilt in chrome mono (it uses gold)
    title: 'Our God Is / We Are',
    tagline: 'Who He is, and who you are in Him. Two lock screens and a one-page guide.',
    image: '/assets/free/our-god-is-cover.jpg',
    description: [
      'Two phone lock screens: Our God Is, and We Are.',
      'An A4 page to print, pray through and keep.',
    ],
    files: [{ name: 'Our God Is / We Are pack (2 wallpapers + PDF, zip)', path: '/assets/free/Azarites-Our-God-Is-We-Are.zip' }],
    kitTag: 'lead: our-god-is', upsell: 'azarites-app',
  },
  {
    slug: 'four-faces-wallpapers', type: 'free', status: 'live',
    title: 'Four Faces wallpapers',
    tagline: 'Spirit, Soul, Soma, Social. One lock screen for each face.',
    image: '/assets/free/faces-cover.jpg',
    description: ['Four phone wallpapers (1080×1920), one for each face of the whole man.'],
    files: [{ name: 'Four Faces wallpapers (4 images, zip)', path: '/assets/free/Azarites-Four-Faces-Wallpapers.zip' }],
    kitTag: 'lead: four-faces', upsell: 'azarites-app',
  },
  {
    slug: 'rites-30-field-guide', type: 'free', status: 'live',
    title: 'RITES 30 Field Guide',
    tagline: 'Thirty days, one act a day. The whole walk on paper.',
    image: '/assets/orbit/indigo-1.webp',
    description: ['The field guide for RITES 30: the thirty acts, the weekly rhythm and how to look back.'],
    files: [{ name: 'Azarites RITES 30 Field Guide (PDF)', path: '/assets/guides/Azarites-RITES-30-Field-Guide.pdf' }],
    kitTag: 'lead: rites-30-field-guide', upsell: 'azarites-app',
  },
  {
    slug: 'temple-maxxing', type: 'free', status: 'live',
    title: 'Temple Maxxing Tier List',
    tagline: 'Not every habit is equal. Build from the top tier down.',
    image: '/assets/orbit/indigo-2.webp',
    description: ['Twelve habits in four tiers. Build from the top down.', 'A teaching order for the body, with your identity kept out of it: you are not maxxing to earn a love you already have.'],
    files: [{ name: 'Azarites Temple Maxxing Tier List (PDF)', path: '/assets/guides/Azarites-Temple-Maxxing-Tier-List.pdf' }],
    kitTag: 'lead: temple-maxxing', upsell: 'azarites-app',
  },
  {
    slug: 'habits-10-10', type: 'free', status: 'live',
    title: '10/10 Habits',
    tagline: 'Ten small habits, tracked for thirty days.',
    image: '/assets/orbit/indigo-4.webp',
    description: ['Ten small habits across the whole of life on one page, with a 30-day tracker.', 'Print it or keep it on your phone. Sundays are shaded: rest counts.'],
    files: [{ name: 'Azarites 10/10 Habits (PDF)', path: '/assets/guides/Azarites-10-10-Habits.pdf' }],
    kitTag: 'lead: 10-10-habits', upsell: 'azarites-app',
  },
  {
    slug: 'wallpaper-hidden-with-christ', type: 'free', status: 'live',
    title: 'Wallpaper: Hidden with Christ',
    tagline: 'Colossians 3:3 for your lock screen.',
    image: '/assets/guides/Azarites-Wallpaper-Hidden-With-Christ.jpg',
    description: ['A phone wallpaper for your lock screen. Every time you pick up the phone, the Word first.'],
    files: [{ name: 'Hidden with Christ (phone wallpaper)', path: '/assets/guides/Azarites-Wallpaper-Hidden-With-Christ.jpg' }],
    kitTag: 'lead: wallpaper', upsell: 'azarites-app',
  },

  // ---------- hidden until files and prices exist (status: draft) ----------
  {
    slug: 'wallpaper-pack', type: 'download', status: 'draft',
    title: 'Wallpaper pack', tagline: 'Scripture wallpapers for phone and desktop.',
    description: ['Hidden until the wallpaper files are uploaded and a price is set.'],
    prices: [{ id: 'once', label: 'Pack', amount: 0 }],
    files: [],
  },
  {
    slug: 'ebook-bundle', type: 'bundle', status: 'draft',
    title: 'eBook bundle', tagline: 'The Azarites guides in one bundle.',
    description: ['Hidden until the eBooks, a cover and a price are ready.'],
    prices: [{ id: 'once', label: 'Bundle', amount: 0 }],
    includes: [],
  },
  {
    slug: 'letter-paid', type: 'newsletter', status: 'draft',
    title: 'The Azarites Letter (paid)', tagline: 'The weekly letter, plus the archive.',
    description: ['Included in the membership. Set a price here only to sell the Letter on its own.'],
    prices: [{ id: 'monthly', label: 'Monthly', amount: 0, interval: 'month' }],
    grants: ['letter'],
  },
  {
    slug: 'coach-az-ai', type: 'ai', status: 'draft',
    title: 'Coach Az AI', tagline: 'Ask questions, any hour, pointed to Christ.',
    description: ['Included in the membership. Set a price here to sell it on its own.'],
    prices: [{ id: 'monthly', label: 'Monthly', amount: 0, interval: 'month' }],
    grants: ['ai:coach-az'], ai: 'coach-az',
  },
  {
    slug: 'app-guide', type: 'course', status: 'draft',
    title: 'Start here: the Azarites app', tagline: 'Four short lessons to set up and walk your first week.',
    description: ['Included free with the membership.'],
    prices: [{ id: 'once', label: 'Free', amount: 0 }],
    course: 'app-guide',
  },
];

export const bySlug = slug => PRODUCTS.find(p => p.slug === slug) || null;
export const grantsOf = p => p.grants || (p.type === 'bundle' ? [p.slug, ...(p.includes || [])] : [p.slug]);
export const isRecurring = (p, priceId) => !!(p.prices || []).find(x => x.id === priceId)?.interval;
export const priceOf = (p, priceId) => (p.prices || []).find(x => x.id === priceId) || (p.prices || [])[0] || null;

// The public view: no file keys, no knowledge, no notes.
export function publicProduct(p) {
  const { files, knowledge, ...rest } = p;
  return {
    ...rest,
    files: p.type === 'free' ? (files || []).map(f => ({ name: f.name })) : (files || []).map(f => ({ name: f.name })),
  };
}
