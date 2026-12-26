"""Packs the page images as WebP and writes the web reader."""
import base64, html, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
from fontTools.ttLib import TTFont
from PIL import Image
OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); TOP = os.path.dirname(HERE)
if '--html' not in sys.argv:
  with ThreadPoolExecutor(4) as ex: list(ex.map(lambda n: Image.open(f'{OUT}/p{n:02d}.png').convert('RGB').save(f'{TOP}/pages/p{n:02d}.webp', quality=86, method=5), range(1, 25)))
def woff(f):
    b = io.BytesIO(); t = TTFont(f'{HERE}/fonts/{f}.ttf'); t.flavor = 'woff2'; t.save(b); return base64.b64encode(b.getvalue()).decode()
def page(n):
    d = json.load(open(f'{OUT}/p{n:02d}.json')); lazy = '' if n < 4 else ' loading="lazy"'; words = ' / '.join(d['script'])
    return (f'<figure class="page" id="p{n}" data-n="{n}"><img src="pages/p{n:02d}.webp" width="1500" height="2121" alt="{html.escape(d["alt"])}"{lazy} decoding="async">'
            + (f'<figcaption class="sr">Words on this page: {html.escape(words)}</figcaption>' if words else '') + '</figure>')
groups = [[1]] + [[n, n + 1] for n in range(2, 24, 2)] + [[24]]
book = '\n'.join('<div class="spread">' + '\n'.join(map(page, g)) + '</div>' for g in groups)
t = open(f'{HERE}/reader.html').read().replace('{{BOOK}}', book).replace('{{UI}}', woff('ShantellSans-600')).replace('{{TTL}}', woff('LondrinaSolid-900'))
open(f'{TOP}/index.html', 'w').write(t); print('index.html', len(t) // 1024, 'KB')
