# Azarites store and member app: going live

Built 2 Dec 2026 on the `store` branch. **main is still the live GitHub Pages site, untouched.**
Everything below is an account step only you can do (sign-ups, payments, keys). Each one switches on part of the site;
anything not yet set up shows a plain "not switched on yet" message instead of breaking.

## How the pieces fit

```
Instagram / Facebook / TikTok / YouTube
   │  bio links azarites.com/ig · /fb · /tt · /yt   (each visit tagged with its channel)
   ▼
azarites.com  (public)                      ── free tools: email in → download + the Letter (Kit)
   home · /shop · /free/<tool> · /letter    ── one-time buys: downloads, one-on-one calls, cohorts, payment links
   │                                         ── Stripe (card, Apple Pay, Google Pay) or PayPal
   ▼
/join  → Stripe membership → private email link → member profile
   ▼
azarites.com/app  (private: the server checks membership before sending any file)
   the Azarites app (Coach): Faith, Fitness, Family, Field, RITES 30, AI Coach, prayer wall, DMs with Coach Az
/account  library, bookings, receipts, cancel in one click, delete account
/admin    you only: revenue by channel, members, leads, waitlists, applications, bookings, payment links
```

## Step 1. Cloudflare (hosting, database, files): free plan is enough to start

1. Sign up at dash.cloudflare.com (your account).
2. **Workers & Pages → Create → Pages → Connect to Git** → pick `frvraz-glitch/azarites-site`.
   - Production branch: `main` (after Step 8). For now set it to `store` to preview.
   - Build command: *(leave empty)*. Build output directory: `public`.
3. **Storage & Databases → D1 → Create** → name it `azarites`. Copy its id into `wrangler.toml` (`database_id`), or tell Claude the id.
   Then **D1 → azarites → Console**: paste all of `schema.sql` and run it.
4. **R2 → Create bucket** → `azarites-files` (only needed once you sell paid downloads).
5. Pages project → **Settings → Bindings**: add D1 `DB` → azarites, and R2 `FILES` → azarites-files.
6. Pages project → **Settings → Variables and Secrets**: add the secrets from the steps below. Start with:
   - `SESSION_SECRET`: a long random string. In Terminal: `openssl rand -hex 32`
   - `OWNER_EMAIL`: the email you'll sign in with. That account becomes the coach and admin.

## Step 2. Stripe (card, Apple Pay, Google Pay, memberships)

1. Sign up or sign in at dashboard.stripe.com. Fill in the business details (ABN, bank account).
2. Stay in **Test mode** first. **Developers → API keys** → copy the secret key → `STRIPE_SECRET_KEY`.
3. **Developers → Webhooks → Add endpoint** → `https://azarites.com/api/stripe/webhook` (or the `*.pages.dev` preview URL while testing).
   Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`,
   `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`, `charge.refunded`.
   Copy the signing secret → `STRIPE_WEBHOOK_SECRET`.
4. **Settings → Billing → Customer portal**: turn on "Cancel subscriptions" and "Update payment methods". This is the one-click cancel.
5. **Settings → Payment methods**: Apple Pay and Google Pay are on by default; add the domain `azarites.com` under Apple Pay once live.
6. Coupons: create them in **Products → Coupons → Promotion codes**. Checkout already accepts codes.
7. Test with card `4242 4242 4242 4242`, any future date, any CVC. When happy, swap to the **live** secret key and a live webhook.

## Step 3. PayPal (optional, one-time purchases)

developer.paypal.com → Apps & Credentials → create an app → `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV=sandbox`.
Switch to the Live credentials and `PAYPAL_ENV=live` when ready. Memberships stay on Stripe (cards, Apple Pay, Google Pay).

## Step 4. Email: sign-in links, receipts, access links (Resend)

resend.com → add domain `azarites.com` → add the DNS records it shows (in Cloudflare DNS once the domain is there) →
create an API key → `RESEND_API_KEY`, and `MAIL_FROM` = `Azarites <rites@azarites.com>`.

## Step 5. Sign-in with Google, Apple and mobile

- **Google**: console.cloud.google.com → new project → OAuth consent screen (External, app name Azarites, logo, privacy URL `https://azarites.com/privacy`) →
  Credentials → OAuth client ID → Web → Authorised redirect URI `https://azarites.com/api/auth/google/callback` → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
  Asks only for name and email, so Google's review is light.
- **Apple** (needs the Apple Developer Program, US$99 a year): Identifiers → App ID with Sign in with Apple → Services ID (this is `APPLE_CLIENT_ID`) →
  configure domain `azarites.com` and return URL `https://azarites.com/api/auth/apple/callback` → Keys → new key with Sign in with Apple → download the .p8.
  Set `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and `APPLE_PRIVATE_KEY` (the whole .p8 text).
- **Mobile (SMS)**: twilio.com → Verify → create a service → `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID`. About US$0.05 per sign-in text.

## Step 6. Claude for the AI Coach inside the app

console.anthropic.com → API key → `ANTHROPIC_API_KEY`. Also set a monthly spend limit there as a backstop.
On claude.ai the app used your Claude plan; on azarites.com each answer is billed to this key. Three guards are built in (`lib/ai.js`):

- **Monthly budget:** `AI_MONTHLY_BUDGET_USD` (default US$40). You get one email at 80%; at 100% the AI Coach rests until the 1st and members see a plain message. The admin shows this month's spend.
- **Per member:** `AI_DAILY_PER_MEMBER` (default 30 answers a day).
- **Short answers:** low effort and a 1,200-token ceiling.

**Model choice** (`AI_MODEL` in wrangler.toml or Cloudflare variables). Rough cost of one typical coach answer (about 3,000 words of context in, a short reply out):

| Model | US$ per answer | Answers in US$40 | Note |
|---|---|---|---|
| `claude-opus-5-5` (default) | about 0.02 | about 2,000 | Most capable; best for pastoral nuance |
| `claude-sonnet-5-5` | about 0.01 | about 4,000 | Strong, half the cost |
| `claude-haiku-5-5` | about 0.0006 | about 65,000 | Cheapest; lighter judgement |

At A$20 a month per member, a member asking three questions a day costs about US$1.80 a month on Opus, US$0.90 on Sonnet, or under US$0.10 on Haiku.
The functions install the official Anthropic SDK from `package.json` automatically on each Cloudflare build.

## Step 7. Kit (the Letter)

Kit → Settings → Developer → API key (v4) → `KIT_API_KEY`. Buyers and free-tool sign-ups are tagged (`lead: …`, `bought: …`, `member`).
The home page and /letter keep using your existing Kit form 10254409.

## Step 8. Switch azarites.com over (on your yes, same day)

1. Test everything on the `*.pages.dev` preview with Stripe test mode (buy, join, sign in each way, open /app, cancel, refund).
2. Merge `store` into `main`; set the Pages production branch to `main`.
3. Pages project → **Custom domains** → add `azarites.com` and `www.azarites.com`. Cloudflare shows the DNS change; it replaces the GitHub Pages records.
4. GitHub repo → Settings → Pages → turn GitHub Pages off once Cloudflare serves the site.
5. Swap Stripe and PayPal to live keys.

## Keeping the app in step

The app's source stays in the vault (`🕹️ Coaching/`). After any app change: `./scripts/sync-app.sh`, commit, push.
Cloudflare redeploys by itself. The claude.ai Coach artifact can keep running for you; members use azarites.com/app.

## What it costs at the start

Cloudflare free · Stripe 1.7% + A$0.30 per domestic card · PayPal about 2.6% + A$0.30 · Resend free to 3,000 emails a month ·
Twilio about US$0.05 a text · Apple Developer US$99 a year · Claude API pay per use · Kit as now.
