# Recon: Eden's creator store → Azarites (2 Dec 2026)

Clean-room study of **features and flows only**, from Eden's public pages (no login, no code, no private APIs):
eden.so, /pricing, /whats-new, /features, /features/store, /courses, /communities, /sell-ai, /calendar, /email-marketing.
Plus Eden's 2 Dec 2026 "Mega Update" email Aziel received. Facts are marketing copy, not verified in the product.

## The core loop (Eden)
Post on social → link-in-bio store page → free product for an email → checkout (bump, upsell) → buyer library
(course, community, Custom AI under one login) → email sequences → renewal.

## Azarites' version of the loop
Instagram / Facebook / TikTok / YouTube → azarites.com (bio links tag the channel) → free tool for an email (Kit)
→ one-time buy (call, cohort, download) or membership → private link → member profile → azarites.com/app.
Difference by design: one brand, not a marketplace; the app is the community and the coach line; no fake scarcity,
no countdowns, no popups (Site v4 brief). Low SOUL scores get care and Lifeline, never an offer.

## Screens (S) and flows (F)
S01 Store front `/shop` · S02 Product page `/shop/<slug>`, `/free/<slug>` · S03 Membership `/join` · S04 Checkout (Stripe / PayPal hosted)
S05 Thank-you + upsell `/checkout/success` · S06 Sign in `/signin` · S07 Account `/account` (library, bookings, billing, profile)
S08 Course player `/learn` · S09 Custom AI chat `/ask` · S10 Letter `/letter` · S11 Payment link `/pay` · S12 Admin `/admin` · S13 Member app `/app`

F01 Stranger gets a free tool: S02 → email → download + Letter → membership offer (2 clicks)
F02 Buy a one-on-one: S02 pick time → S04 → S05 → email with link (4 clicks)
F03 Join membership: S03 → S04 → S05 → private link or sign in → S13 (4 clicks)
F04 Apply for coaching: S02 form → admin accepts → payment link S11 → S04
F05 Member returns: S06 (Google/Apple/email/mobile) → S13
F06 Cancel: S07 billing → Stripe portal → cancel (2 clicks)

## Inferred data model → see schema.sql (users, sessions, login_codes, orders, entitlements, subscriptions,
bookings, waitlist, applications, leads, webhook_events, docs, progress, rate).

## Not cloned (skip)
Eden's marketplace and its users, its social scheduling and Discover data, its affiliate network, its creator page builder
(Azarites hand-builds pages instead), its mobile apps (the member app installs from the browser instead).

## Size
L. 13 screens, 6 flows, 14 tables. Hardest parts: payments and their webhooks, four sign-in methods,
and moving the claude.ai app onto our own private data store.
