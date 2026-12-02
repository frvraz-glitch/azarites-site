// Outbound messages: email (Resend), SMS codes (Twilio Verify), list tags (Kit).
import { esc } from './util.js';

export const emailReady = env => !!(env.RESEND_API_KEY && env.MAIL_FROM);

// One plain, on-brand template: black ground, white type, one button.
export function layout({ title, intro = '', button, url, after = '' }) {
  return `<!doctype html><html><body style="margin:0;background:#060607;color:#F2F0EC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#060607"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" style="max-width:520px;border:1px solid #24262B;background:#0E0F11"><tr><td style="padding:36px 32px">
<p style="margin:0 0 28px;font:600 12px/1 monospace;letter-spacing:.28em;color:#A2A7B0">AZARITES</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#FFFFFF">${esc(title)}</h1>
${intro ? `<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#C9CCD2">${intro}</p>` : ''}
${button ? `<p style="margin:0 0 24px"><a href="${esc(url)}" style="display:inline-block;background:#FFFFFF;color:#060607;padding:14px 22px;font-weight:600;text-decoration:none">${esc(button)}</a></p>` : ''}
${after ? `<p style="margin:0;font-size:14px;line-height:1.6;color:#A2A7B0">${after}</p>` : ''}
</td></tr></table>
<p style="margin:20px 0 0;font-size:12px;color:#6B7079">Azarites · azarites.com · If you're struggling, reach out to someone you trust. In an emergency, call your local emergency number.</p>
</td></tr></table></body></html>`;
}

export async function sendEmail(env, { to, subject, html, text, attachments, headers }) {
  if (!emailReady(env)) {
    console.log('[email not configured] to', to, subject, text || '');
    return false;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, html, text, attachments, ...(headers ? { headers } : {}) }),
  });
  if (!r.ok) console.warn('[email] failed', r.status, await r.text());
  return r.ok;
}

// ---------- SMS sign-in codes (Twilio Verify holds and checks the code) ----------
export const smsReady = env => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_VERIFY_SID);
const twilio = async (env, path, form) => {
  const r = await fetch(`https://verify.twilio.com/v2/Services/${env.TWILIO_VERIFY_SID}/${path}`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form),
  });
  return r.ok ? r.json() : null;
};
export const sendSmsCode = (env, phone) => twilio(env, 'Verifications', { To: phone, Channel: 'sms' });
export async function checkSmsCode(env, phone, code) {
  const r = await twilio(env, 'VerificationCheck', { To: phone, Code: code });
  return r?.status === 'approved';
}

// ---------- Kit: add to the list with tags (optional) ----------
export async function kitTag(env, email, tags = [], firstName = '') {
  if (!env.KIT_API_KEY || !email) return;
  const h = { 'X-Kit-Api-Key': env.KIT_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' };
  try {
    await fetch('https://api.kit.com/v4/subscribers', { method: 'POST', headers: h, body: JSON.stringify({ email_address: email, first_name: firstName || undefined }) });
    for (const name of tags) {
      const t = await fetch('https://api.kit.com/v4/tags', { method: 'POST', headers: h, body: JSON.stringify({ name }) }).then(r => r.json()).catch(() => null);
      const id = t?.tag?.id;
      if (id) await fetch(`https://api.kit.com/v4/tags/${id}/subscribers`, { method: 'POST', headers: h, body: JSON.stringify({ email_address: email }) });
    }
  } catch (e) { console.warn('[kit]', e); }
}
