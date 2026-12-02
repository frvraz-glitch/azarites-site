#!/usr/bin/env python3
"""Rebuilds the Our God Is / We Are pack in chrome mono (Aziel, 2 Dec 2026: "Stick with chrome mono everywhere").

Runs the original builders from the vault unchanged (source/build_a4.py, build_social.py, lines.py), with this
Mac's paths, then:
  - gold (#F2C14E, #A87B12) becomes white on dark pages and near-black on the cream pages,
  - fonts load from Google Fonts (same four families) instead of a cloud session's local files,
  - the printed label drops the translation name (no translation names on Azarites assets), keeping the credit,
  - Chrome renders the A4 PDF and the two 1179x2556 lock screens, then zips them for the site.
Run: python3 resources/our-god-is/build.py
"""
import os, re, shutil, subprocess, sys, tempfile, zipfile

VAULT = '/Users/danewaller/Library/Mobile Documents/iCloud~md~obsidian/Documents/AZ Brain/🧠 Brain'
SRC = f'{VAULT}/7 Library/Inspiration/Design Library/Documents/Our God Is - We Are/source'
LOGO = f'{VAULT}/4 Brand/Azarites/Logo/mark-light.svg'
SITE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'assets', 'free'))
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
GFONTS = '@import url("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=EB+Garamond:ital@1&family=Instrument+Sans:wdth,wght@75..100,400..700&family=JetBrains+Mono:wght@500&display=swap");'

work = tempfile.mkdtemp(prefix='ogi-')
for f in ('lines.py', 'build_a4.py', 'build_social.py'):
    s = open(f'{SRC}/{f}').read()
    s = re.sub(r"^S = .*$", f"S = {work!r}", s, flags=re.M)
    s = re.sub(r"^LOGO = .*$", f"LOGO = {LOGO!r}", s, flags=re.M)
    open(f'{work}/{f}', 'w').write(s)

for script in ('build_a4.py', 'build_social.py'):
    subprocess.run([sys.executable, f'{work}/{script}'], cwd=work, check=True)

def mono(html, cream_accent='#0B0B0C'):
    head, sep, body = html.partition('</style>')
    head = re.sub(r'@font-face\{[^}]*\}', '', head)
    head = re.sub(r'\bMono\b', '"JetBrains Mono"', head)
    head = re.sub(r'\bGara\b', '"EB Garamond"', head)
    head = re.sub(r'\bInst\b', '"Instrument Sans"', head)
    head = head.replace('<style>', '<style>' + GFONTS, 1)  # after the renames, so the URL stays intact
    head = head.replace('--gold:#F2C14E', '--gold:#FFFFFF').replace('--gold:#A87B12', f'--gold:{cream_accent}')
    head = head.replace('#F2C14E', '#FFFFFF')
    body = body.replace('SCRIPTURE: BSB · ', 'SCRIPTURE · ').replace('SCRIPTURE · BSB', 'SCRIPTURE')
    return head + sep + body

a4 = mono(open(f'{work}/a4.html').read())
open(f'{work}/a4.html', 'w').write(a4)
social = mono(open(f'{work}/social.html').read())
style = social[:social.index('</style>') + len('</style>')]
walls = re.findall(r'<section class="s w">.*?</section>', social, re.S)
assert len(walls) == 2, len(walls)
names = ['Azarites-Wallpaper-Our-God-Is.jpg', 'Azarites-Wallpaper-In-Christ-We-Are.jpg']
for i, w in enumerate(walls):
    open(f'{work}/wall{i}.html', 'w').write(f'<!doctype html><html><head><meta charset="utf-8">{style}<style>html,body{{margin:0;background:#0D0D0E}}.s{{margin:0}}</style></head><body>{w}</body></html>')

def chrome(*args):
    prof = tempfile.mkdtemp()
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-first-run', f'--user-data-dir={prof}', '--hide-scrollbars', '--virtual-time-budget=10000', *args], check=True, stderr=subprocess.DEVNULL)
    shutil.rmtree(prof, ignore_errors=True)

out = f'{work}/out'; os.makedirs(out)
chrome('--no-pdf-header-footer', f'--print-to-pdf={out}/Azarites-Our-God-Is-We-Are-A4.pdf', f'file://{work}/a4.html')
for i, n in enumerate(names):
    chrome('--window-size=1179,2556', f'--screenshot={work}/wall{i}.png', f'file://{work}/wall{i}.html')
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '90', f'{work}/wall{i}.png', '--out', f'{out}/{n}'], check=True, stdout=subprocess.DEVNULL)

zpath = f'{SITE}/Azarites-Our-God-Is-We-Are.zip'
with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
    for n in ['Azarites-Our-God-Is-We-Are-A4.pdf', *names]:
        z.write(f'{out}/{n}', n)
subprocess.run(['sips', '-Z', '900', '-s', 'format', 'jpeg', '-s', 'formatOptions', '75', f'{out}/{names[0]}', '--out', f'{SITE}/our-god-is-cover.jpg'], check=True, stdout=subprocess.DEVNULL)
print('built', zpath, '| preview files in', out)
