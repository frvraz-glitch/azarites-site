// Email sign-in: one email carries both a magic link and a 6-digit code, valid 20 minutes, single use.
import { randomToken, randomDigits, sha256, uid, now } from './util.js';
import { run } from './db.js';
import { sendEmail, layout } from './notify.js';

export const LOGIN_TTL = 20 * 60 * 1000;

export async function createEmailLogin(env, email, next = '/account/', { ttl = LOGIN_TTL } = {}) {
  const link = randomToken(32), code = randomDigits(6);
  await run(env, `INSERT INTO login_codes (id, kind, target, code_hash, link_hash, expires_at, created_at) VALUES (?, 'email', ?, ?, ?, ?, ?)`,
    uid('l_'), email, await sha256(email + ':' + code), await sha256(link), now() + ttl, now());
  const url = `${env.SITE_URL}/api/auth/email/link?t=${encodeURIComponent(link)}&next=${encodeURIComponent(next)}`;
  return { url, code };
}

export async function sendLoginEmail(env, email, next) {
  const { url, code } = await createEmailLogin(env, email, next);
  return sendEmail(env, {
    to: email,
    subject: `Your Azarites sign-in code: ${code}`,
    text: `Sign in to Azarites: ${url}\n\nOr enter this code: ${code}\n\nIt works once, for 20 minutes. If you didn't ask for this, ignore it.`,
    html: layout({
      title: 'Sign in to Azarites',
      intro: `Tap the button, or enter this code on the sign-in page: <b style="font-size:20px;letter-spacing:.18em;color:#fff">${code}</b>`,
      button: 'Sign in', url,
      after: 'It works once, for 20 minutes. If you didn\'t ask for this, you can ignore it.',
    }),
  });
}

// After a purchase: a longer-lived link (48 hours) that signs the buyer in and opens what they bought.
export async function sendAccessEmail(env, email, { title, next, isMember }) {
  const { url } = await createEmailLogin(env, email, next, { ttl: 48 * 3600 * 1000 });
  const intro = isMember
    ? 'Welcome to Azarites. Your membership is active. Tap below to set up your member profile and open the Azarites app. The link is private to you and works once.<br><br><b>Start here:</b> open <b>RITES 30</b> in the app and tap Begin. Thirty days, one act a day, from Friday 1 January or any day you choose. Nothing to earn: you start loved.'
    : `Thank you. <b>${title}</b> is yours. Tap below to open it in your Azarites library. The link is private to you and works once.`;
  return sendEmail(env, {
    to: email,
    subject: isMember ? 'Welcome to Azarites: set up your profile' : `Your ${title}`,
    text: `${isMember ? 'Your Azarites membership is active.' : `${title} is yours.`} Open it here (private, works once, 48 hours): ${url}\n\nAfter that, sign in any time at ${env.SITE_URL}/signin/ with Google or this email.\n\nStart here: open RITES 30 in the app and tap Begin. On iPhone, add the app to your home screen: open azarites.com/app in Safari, tap Share, then Add to Home Screen.`,
    html: layout({
      title: isMember ? 'Your membership is active' : 'It\'s yours',
      intro, button: isMember ? 'Set up my profile' : 'Open my library', url,
      after: `${isMember ? 'On iPhone, add the app to your home screen: open azarites.com/app in Safari, tap Share, then Add to Home Screen. ' : ''}After that, sign in any time at azarites.com/signin with Google or this email. Receipts come from Stripe or PayPal.`,
    }),
  });
}
