// azarites-cron: a tiny Cloudflare Worker whose only job is to wake the site once a morning.
// Cron trigger: 0 20 * * *  (20:00 UTC = 6:00 am Brisbane). It calls POST <TARGET>/api/cron/daily, which sends the
// RITES 30 "tomorrow is day 1" and "pick it up today" emails (lib/journey-mail.js).
// Settings on the Worker: variable TARGET (https://store.azarites.pages.dev now, https://azarites.com after launch)
// and secret CRON_SECRET (the same value as CRON_SECRET on the Pages project).
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(run(env));
  },
  // Visiting the Worker's own URL does nothing, so it can't be used to send emails.
  async fetch() { return new Response('azarites-cron', { status: 200 }); },
};
async function run(env) {
  const r = await fetch(`${env.TARGET}/api/cron/daily`, { method: 'POST', headers: { Authorization: `Bearer ${env.CRON_SECRET}` } });
  console.log('[azarites-cron]', r.status, await r.text());
}
