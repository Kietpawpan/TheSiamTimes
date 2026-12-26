"""python3 build.py OUTDIR [page ...]  draws the pages as SVG and reports any lettering that collides."""
import json, os, re, sys, pages
OUT = sys.argv[1]; which = [int(a) for a in sys.argv[2:]] or range(1, 25); os.makedirs(OUT, exist_ok=True)
for n in which:
    pg = getattr(pages, f'p{n}')(); pages.folio(pg) if n != 1 else None; svg = pg.svg(); ids = {}
    for i in re.findall(r' id="([^"]+)"', svg): ids[i] = f'p{n}-{len(ids)}'                  # unique across the book
    svg = re.sub(r'(id="|url\(#|href="#)([^")]+)', lambda m: m[1] + ids.get(m[2], m[2]), svg)
    open(f'{OUT}/p{n:02d}.svg', 'w').write(svg)
    json.dump(dict(n=n, alt=pg.alt, script=[t for _, t in pg.script]), open(f'{OUT}/p{n:02d}.json', 'w'), ensure_ascii=False)
    for w in pg.warn: print(w)
