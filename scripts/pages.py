#!/usr/bin/env python3
"""Writes the HTML shells for the store, account and member pages. Each page's logic is in public/js/pages/<name>.js.
Run after changing the shared head: python3 scripts/pages.py"""
import os
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')
HEAD = '''<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#060607">
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}<link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://azarites.com/assets/og-azarites.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,700;125,800&family=Instrument+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="/css/store.css">
</head>
<body{attrs}>
<main id="main">{main}</main>
<noscript><p class="in" style="padding:40px 16px">This page needs JavaScript. You can still reach us at rites@azarites.com.</p></noscript>
<script type="module" src="/js/pages/{script}.js"></script>
</body>
</html>
'''
PAGES = [
  # path, script, title, description, private, body attrs
  ('shop/index.html', 'shop', 'Shop · Azarites', 'Free tools, the Azarites membership, one-to-one sessions and cohorts. Christ-centred formation for men.', False, ''),
  ('p/index.html', 'product', 'Azarites', 'Christ-centred formation for men.', False, ''),
  ('join/index.html', 'product', 'Membership · Azarites', 'The Azarites app, RITES 30, the AI Coach, the prayer wall and a line to Coach Az. Cancel any time.', False, ' data-slug="azarites-app"'),
  ('signin/index.html', 'signin', 'Sign in · Azarites', 'Sign in with Google, Apple, your email or your mobile.', True, ''),
  ('account/index.html', 'account', 'Your account · Azarites', 'Your library, bookings and membership.', True, ''),
  ('checkout/success/index.html', 'success', 'Thank you · Azarites', 'Your order is confirmed.', True, ''),
  ('learn/index.html', 'learn', 'Learn · Azarites', 'Your course.', True, ''),
  ('ask/index.html', 'ask', 'Ask · Azarites', 'Your Custom AI.', True, ''),
  ('letter/index.html', 'letter', 'The Azarites Letter', 'Letters for men who want all of life brought under Christ.', False, ''),
  ('pay/index.html', 'pay', 'Pay · Azarites', 'A secure payment to Azarites.', True, ''),
  ('admin/index.html', 'admin', 'Admin · Azarites', 'Owner dashboard.', True, ''),
]
for path, script, title, desc, private, attrs in PAGES:
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    main = '<div class="in"><div class="skel" style="margin:56px 0"></div></div>'
    with open(full, 'w') as f:
        f.write(HEAD.format(title=title, desc=desc, robots='<meta name="robots" content="noindex">\n' if private else '', attrs=attrs, main=main, script=script))
print('wrote', len(PAGES), 'pages')
