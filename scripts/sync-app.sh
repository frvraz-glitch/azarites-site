#!/bin/sh
# Copies the Azarites Coach app from the vault into the private member area of azarites.com (public/app/),
# then wires in the Azarites runtime so it uses azarites.com sign-in, data and AI instead of claude.ai.
# The vault stays the source; run this after any change to the app, then commit and push.
set -eu
SRC="/Users/danewaller/Library/Mobile Documents/iCloud~md~obsidian/Documents/AZ Brain/🕹️ Coaching"
DEST="$(cd "$(dirname "$0")/.." && pwd)/public/app"
mkdir -p "$DEST"
rsync -a --delete \
  --exclude 'private/' --exclude '*.md' --exclude 'artifact.html' --exclude 'modules/' \
  --exclude '* 2' --exclude '* 2/' --exclude '.DS_Store' \
  "$SRC/" "$DEST/"
cp "$(dirname "$0")/../public/js/az-runtime.js" "$DEST/az-runtime.js"
cp "$(dirname "$0")/../public/css/app-theme.css" "$DEST/css/az-theme.css"
# Chrome mono everywhere (Aziel, 2 Dec 2026): gold written straight into the app's CSS and scripts becomes white.
# Only the azarites.com copy changes; the vault source is untouched.
find "$DEST/css" "$DEST/js" -type f \( -name '*.css' -o -name '*.js' \) -print0 | xargs -0 sed -i '' -E \
  -e 's/#[Ee]0[Bb]84[Ff]/#FFFFFF/g' -e 's/#[Ff]2[Cc]14[Ee]/#FFFFFF/g' \
  -e 's/rgba\( *224, *184, *79/rgba(255, 255, 255/g'
# Load the runtime before the app, and name it Azarites.
python3 - "$DEST/index.html" "$DEST/manifest.webmanifest" <<'PY'
import sys, json
idx, man = sys.argv[1], sys.argv[2]
s = open(idx).read()
if 'az-runtime.js' not in s:
    s = s.replace('<script type="module" src="js/app.js"></script>', '<script src="az-runtime.js"></script>\n  <script type="module" src="js/app.js"></script>')
if 'az-theme.css' not in s:
    s = s.replace('<link rel="stylesheet" href="css/app.css">', '<link rel="stylesheet" href="css/app.css">\n  <link rel="stylesheet" href="css/az-theme.css">')
s = s.replace('background: #0E1020;', 'background: #060607;').replace('content="#0E1020"', 'content="#060607"')
s = s.replace('<title>AZR Coach</title>', '<title>Azarites</title>').replace('content="AZR Coach"', 'content="Azarites"')
s = s.replace('<meta name="viewport"', '<meta name="robots" content="noindex, nofollow">\n  <meta name="viewport"', 1) if 'name="robots"' not in s else s
open(idx, 'w').write(s)
m = json.load(open(man))
m.update(name='Azarites', short_name='Azarites', start_url='/app/#/home', scope='/app/', id='/app/')
json.dump(m, open(man, 'w'), indent=2)
PY
echo "Synced app to $DEST"
