# Builds the standalone website into web/dist from the same sources as the Claude artifact.
import os, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('index.src.html').read()
for k, f in [('/*ART*/', 'img/art.js'), ('/*ENGINE*/', 'engine.js'), ('/*APP*/', 'app.js')]:
    src = src.replace(k, open(f).read())
src = src.replace('/*SENSEI*/', open('sensei.js').read())
src = src.replace('<link rel="artifact-thumbnail" href="thumb.jpg">\n', '')
src = src.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
title_end = src.index('</title>') + len('</title>')
head_extra = src[:title_end]
body = src[title_end:]
# pull the font links + style into the head
style_start = body.index('<link rel="preconnect"'); style_end = body.index('</style>') + len('</style>')
head_extra += body[style_start:style_end]
body = body[:style_start] + body[style_end:]
base = os.environ.get('KILLERS_URL', '')
meta = f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#5a1324">
<meta name="description" content="The card game that ends friendships. Beulah, Bougné, Susan and Lucy rule the table.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Killers">
<meta property="og:title" content="Killers">
<meta property="og:description" content="Beulah. Bougné. Susan. Lucy. Never disrespect Beulah. Pull up a chair.">
<meta property="og:image" content="{base}thumb.jpg">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{base}thumb.jpg">
<style>:root{{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}body{{margin:0;font-size:14px}}img{{max-width:100%}}</style>'''
fb = '''<script src="firebase-config.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>
<script src="adapter.js"></script>
<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));</script>'''
html = f'<!doctype html>\n<html lang="en">\n<head>\n{meta}\n{head_extra}\n{fb}\n</head>\n<body>\n{body}\n</body>\n</html>\n'
out = 'web/dist'
os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'index.html'), 'w').write(html)
for f in ['adapter.js', 'sw.js', 'manifest.webmanifest']:
    shutil.copy(os.path.join('web', f), out)
if not os.path.exists(os.path.join(out, 'firebase-config.js')):
    shutil.copy('web/firebase-config.js', out)
for f in ['thumb.jpg', 'icon-512.png', 'icon-192.png', 'icon-180.png', 'icon-32.png']:
    shutil.copy(os.path.join('brand', f), out)
open(os.path.join(out, '.nojekyll'), 'w').write('')
print('built', out, len(html))
