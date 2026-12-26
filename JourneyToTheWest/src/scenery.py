"""Backdrops: sky, cloud, peak, wave, flame, palace, tree, and the comic's effect lines."""
from chars import *

def sky(p, w, h, *st): p.fill(box(-3, -3, w + 3, h + 3), ('v', [(i / (len(st) - 1), c) for i, c in enumerate(st)]))
def disc(p, x, y, r, col='#ff6a3d', glow=None, rings=0):
    if glow:
        for i, k in enumerate((1.9, 1.55, 1.25)): p.fill(ell(x, y, r * k), glow, .16 + i * .08)
    p.fill(ell(x, y, r), col)
    for i in range(rings): p.fill(ell(x, y, r * (1.3 + i * .28)).difference(ell(x, y, r * (1.3 + i * .28) - 3)), col, .7)
def stars(p, w, h, n=40, col='#fff6d0'):
    for _ in range(n): x, y, r = p.rng.uniform(0, w), p.rng.uniform(0, h), p.rng.uniform(.8, 2.8); p.fill(ell(x, y, r), col, p.rng.uniform(.5, 1))
def rays(p, cx, cy, R, n=24, col='#fff', op=.35, a0=0, frac=.5, r0=0):
    g = []
    for i in range(n):
        a = a0 + 360 * i / n; b = a + 360 / n * frac
        g.append(poly((cx + r0 * math.cos(rad(a)), cy + r0 * math.sin(rad(a))), (cx + R * math.cos(rad(a)), cy + R * math.sin(rad(a))), (cx + R * math.cos(rad(b)), cy + R * math.sin(rad(b))), (cx + r0 * math.cos(rad(b)), cy + r0 * math.sin(rad(b)))))
    p.fill(MultiPolygon([q for q in g if q.geom_type == 'Polygon' and q.area > 0]).buffer(0), col, op)
def focus(p, cx, cy, w, h, n=70, col=INK, inner=.55, op=.9, wd=9):
    R = math.hypot(w, h); g = []
    for i in range(n):
        a = 2 * math.pi * (i + p.rng.uniform(-.3, .3)) / n; r = inner * min(w, h) * p.rng.uniform(.85, 1.35); e = p.rng.uniform(.3, 1) * wd / R
        ax, ay = math.cos(a) * r * (w / min(w, h)) ** .6, math.sin(a) * r * (h / min(w, h)) ** .6
        g.append(Polygon([(cx + ax, cy + ay), (cx + R * math.cos(a - e), cy + R * math.sin(a - e)), (cx + R * math.cos(a + e), cy + R * math.sin(a + e))]))
    p.fill(unary_union([fix(q) for q in g]).intersection(box(-4, -4, w + 4, h + 4)), col, op)
def speed(p, w, h, ang=0, n=40, col='#fff', op=.8, wd=6, L=(.25, .7)):
    dx, dy = math.cos(rad(ang)), math.sin(rad(ang)); D = math.hypot(w, h)
    for _ in range(n):
        u, v = p.rng.uniform(-.5, .5) * D, p.rng.uniform(-.55, .55) * D; l = p.rng.uniform(*L) * D * .5; cx, cy = w / 2 + dx * u - dy * v, h / 2 + dy * u + dx * v
        p.line([(cx - dx * l, cy - dy * l), (cx, cy), (cx + dx * l, cy + dy * l)], p.rng.uniform(.4, 1) * wd, col, t0=0, t1=0, op=op)

def cloud(p, x, y, s=1, col='#ffffff', edge=None, ink=3, flip=False, op=1, sh=.12, shc=None, seed=0):
    """Scroll-headed auspicious cloud."""
    with p.at(x, y, s, flip=flip):
        g = uni(ell(-62, 4, 34, 24), ell(-22, -18, 38, 34), ell(26, -8, 40, 32), ell(66, 8, 30, 20), tube('-120,22 -60,20 10,22 70,20 130,26', [6, 26, 34, 28, 5]))
        p.ink(g, col, ink, sh=sh, sd=.1, shc=shc, line=edge or INK, op=op)
        e = edge or INK
        for cx, cy, r, a in ((-22, -18, 21, 200), (28, -6, 22, 180), (-62, 6, 14, 190)): p.line(spiral(cx, cy, r, 1.35, a), 3.2 if ink else 2.4, e, t0=.15, t1=.5, op=op)
        p.line([(-104, 24), (-40, 30), (30, 27), (96, 26)], 2.4, e, op=op)
def cloudbank(p, x0, x1, y, r=46, col='#fff', h=200, edge=None, ink=3, sh=.1, shc=None, curl=True, op=1):
    n = max(3, int((x1 - x0) / (r * 1.15))); P = []
    for i in range(n + 1): P.append((x0 + (x1 - x0) * i / n + p.rng.uniform(-.2, .2) * r, y + p.rng.uniform(-.45, .35) * r, r * p.rng.uniform(.75, 1.2)))
    g = uni(box(x0 - r, y, x1 + r, y + h), *[ell(a, b, q, q * .86) for a, b, q in P]); p.ink(g, col, ink, sh=sh, sd=.02, shc=shc, line=edge or INK, op=op)
    if curl:
        for i, (a, b, q) in enumerate(P):
            if i % 2 == 0: p.line(spiral(a, b + q * .1, q * .62, 1.3, 200, 1 if i % 4 else -1), 3, edge or INK, t0=.15, t1=.5, op=op)
def wisps(p, w, ys, col='#fff', op=.7):
    for y in ys:
        x = p.rng.uniform(-.1, .5) * w; L = p.rng.uniform(.4, .9) * w; p.fill(tube([(x, y), (x + L * .3, y - 5), (x + L * .7, y + 3), (x + L, y)], [1, 15, 17, 1]), col, op)

def peak(p, x, base, w, h, top='#2f8f86', bot='#d8efd9', ink=3, seed=0, hatch=1, snow=None, sh=.2, cap=None, rough=1):
    """One karst peak, blue-green at the crown, fading into mist."""
    R = random.Random(seed + int(x) * 7); L, Rt = [], []
    for i in range(6):
        t = i / 5; k = w / 2 * (t ** .75) * 1.0; j = lambda: R.uniform(-.07, .07) * w * rough
        L.append((x - k + j() * (i > 0), base - h * (1 - t) + R.uniform(-.02, .02) * h * (i > 0))); Rt.append((x + k + j() * (i > 0) + w * .02, base - h * (1 - t) + R.uniform(-.02, .02) * h * (i > 0)))
    P = L[::-1] + [(x + R.uniform(-.03, .03) * w, base - h * 1.03)] + Rt; P += [(x + w * .5, base + 30), (x - w * .5, base + 30)]
    g = blob(P, 6); p.ink(g, ('v', [(0, top), (.55, mix(top, bot, .45)), (1, bot)]), ink, sh=0)
    s = g.difference(mv(g, -w * .16, -h * .02)).difference(box(x - w, base - h * .12, x + w, base + 60)); p.fill(s, dark(top, .25), sh * 1.6)
    if snow: p.ink(g.intersection(blob([(x - w, base - h * 1.2), (x + w, base - h * 1.2), (x + w, base - h * .74), (x + w * .1, base - h * .62), (x, base - h * .74), (x - w * .09, base - h * .6), (x - w * .16, base - h * .72), (x - w, base - h * .7)])).buffer(0), snow, ink * .7, sh=.1)
    if hatch:
        for i in range(int(5 + w / 40)):
            a = R.uniform(-.8, .8); t = R.uniform(.12, .62); k = w / 2 * (t ** .75) * a; y = base - h * (1 - t); l = h * R.uniform(.08, .2)
            p.line([(x + k, y), (x + k * 1.12 + 3, y + l * .5), (x + k * 1.18, y + l)], 3.2, dark(top, .5), t0=.2, t1=.02, op=.75)
def range_(p, w, base, hs, top, bot, ink=3, seed=1, wd=1.5, **k):
    n = len(hs)
    for i, h in sorted(enumerate(hs), key=lambda q: -q[1]): peak(p, w * (i + .5) / n, base, w / n * wd, h, top, bot, ink, seed + i, **k)

def sea(p, w, y, h, col='#1f7f9c', foam='#eafaf6', rows=4, amp=16, ink=3, seed=0, curl=True):
    for r in range(rows):
        t = r / max(rows - 1, 1); yy = y + h * r / rows; A = amp * (.6 + t); L = 78 * (.7 + t * .8); c = mix(lite(col, .4), dark(col, .25), t); P = []; off = (r * 37 + seed * 13) % L
        X = np.arange(-L, w + L * 2, L)
        g = [(-L, y + h + 60)]
        for x in X: x -= off; g += [(x, yy + A * .5), (x + L * .3, yy - A * .1), (x + L * .56, yy - A)] + [(x + L * .8, yy + A * .1)]
        g += [(w + L * 2, y + h + 60)]
        s = ' '.join(f'{a:.0f},{b:.0f}' + ('!' if i in (0, len(g) - 1) or (i > 0 and (i - 1) % 4 == 2) else '') for i, (a, b) in enumerate(g)); G = blob(s, 5); p.ink(G, c, ink, sh=0)
        for x in X:
            x -= off; p.line([(x + L * .08, yy + A * .55), (x + L * .32, yy + A * .1), (x + L * .53, yy - A * .72)], 5 + 3 * t, foam, t0=.05, t1=.4)
            if curl: p.line([(x + L * .3, yy + A * 1.1), (x + L * .5, yy + A * .8), (x + L * .72, yy + A * 1.2)], 3, foam, op=.7)
def splash(p, x, y, s=1, col='#8fdcec', n=9, foam='#eafaf6'):
    with p.at(x, y, s):
        g = []
        for i in range(n):
            t = i / (n - 1) * 2 - 1; r = p.rng.uniform(.72, 1.15) * (125 - 62 * t * t); bx = t * 72; tx = t * 126; w = p.rng.uniform(7, 11)
            g.append(blob(f'{bx-22},14 {bx-11+t*12},{-r*.42} {tx-w-t*6},{-r*.86} {tx},{-r-w*.6} {tx+w},{-r*.88} {bx+12+t*24},{-r*.4} {bx+22},14', 7))
            p.ink(ell(tx * 1.14, -r - p.rng.uniform(16, 34), p.rng.uniform(4, 8)), col, 2.4)
        G = uni(*g); p.ink(G, col, 3, sh=.2, sd=.03); p.fill(uni(*[scl(q, .42, .66, (q.centroid.x, 6)) for q in g]), foam)
        p.ink(blob('-125,10 -92,-16 -60,-2 -30,-22 0,-8 30,-24 62,-4 94,-16 125,10 60,26 -60,26'), foam, 2.8, sh=.1)

def flames(p, x0, x1, y, h, cols=('#c2202b', '#f2622a', '#ffb52e', '#fff1a0'), n=9, ink=3, seed=0, depth=60):
    R = random.Random(seed + 5)
    for j, c in enumerate(cols):
        k = 1 - j * .24; g = [box(x0 - 20, y - 2, x1 + 20, y + depth)]
        for i in range(n):
            x = x0 + (x1 - x0) * (i + .5 + R.uniform(-.25, .25)) / n; w = (x1 - x0) / n * 1.5 * (k * .6 + .4); H = h * k * R.uniform(.6, 1.12); q = R.choice((-1, 1)) * w * .22
            g.append(blob(f'{x-w*.5},{y+6} {x-w*.42+q*.3},{y-H*.3} {x-w*.05-q},{y-H*.62} {x+q*1.5},{y-H}! {x+w*.24+q*.2},{y-H*.6} {x+w*.26},{y-H*.4} {x+w*.46+q},{y-H*.55}! {x+w*.5},{y-H*.2} {x+w*.5},{y+6}', 6))
        p.ink(uni(*g), c, ink if j == 0 else 0, sh=0)
def smoke(p, x, y, s=1, col='#4a3d55', n=5):
    for i in range(n): cloud(p, x + p.rng.uniform(-30, 30) * s, y - i * 48 * s, s * (.6 + i * .16), mix(col, '#ffffff', i * .07), ink=2.6, flip=i % 2 == 0)

def rock(p, x, y, s=1, col='#7d8a86', flip=False):
    with p.at(x, y, s, flip=flip):
        p.ink(blob('-70,20! -62,-20 -40,-34! -22,-62 10,-58! 34,-40 52,-22! 74,-6 80,20!'), col, 3.2, sh=.3, sd=.2, hi=.3, hd=.05); p.lines(['-40,-34 -30,-8 -34,8', '10,-58 16,-26 6,-4', '52,-22 44,0 50,14'], 3, dark(col, .55))
def grass(p, x, y, s=1, col='#3f7a45', n=6):
    with p.at(x, y, s):
        for i in range(n): a = -26 + 52 * i / (n - 1); p.line([(a * .5, 0), (a * .7, -14), (a * 1.3, -30 + abs(a) * .4)], 5, col, t0=1, t1=.02)
def ground(p, w, h, pts, col='#c9a15f', sh=.2, ink=3, tufts=0, tcol='#3f7a45', lines=3):
    P = _parse_pts(pts); g = Polygon(np.vstack([curve(pts), [(w + 20, h + 20), (-20, h + 20)]])); g = fix(g); p.ink(g, col, ink, sh=0)
    if sh: p.fill(g.difference(mv(g, 0, -26)).difference(box(-50, h - 1, w + 50, h + 60)), lite(col, .3), .8)
    for _ in range(lines): x = p.rng.uniform(0, w); y = p.rng.uniform(.6, .95) * h; p.line([(x - 40, y), (x, y + 3), (x + 46, y - 2)], 3, dark(col, .35), op=.6)
    C = curve(pts)
    for _ in range(tufts): i = p.rng.randrange(1, len(C) - 1); grass(p, C[i][0], C[i][1] + p.rng.uniform(4, 40), p.rng.uniform(.5, .9), tcol)
    return g
def _parse_pts(s): return s
def pine(p, x, y, s=1, flip=False, trunk='#6b4030', leaf='#2f7d5b'):
    with p.at(x, y, s, flip=flip):
        p.ink(uni(tube('0,0 -10,-70 14,-140 0,-220 24,-280', [34, 26, 22, 17, 8]), tube('4,-130 50,-160 92,-168', [16, 12, 7]), tube('0,-190 -46,-214 -80,-212', [14, 10, 6])), trunk, 3.2, sh=.35, hi=.2)
        for cx, cy, w in ((96, -178, 62), (-84, -226, 58), (30, -292, 70), (44, -222, 44), (-20, -262, 46)):
            g = blob(f'{cx-w},{cy+10} {cx-w*.8},{cy-12} {cx-w*.4},{cy-22} {cx},{cy-32} {cx+w*.45},{cy-22} {cx+w*.85},{cy-10} {cx+w},{cy+10} {cx+w*.4},{cy+16} {cx-w*.4},{cy+16}'); p.ink(g, leaf, 3, sh=.35, hi=.3, hd=.08)
            for i in range(7): a = -66 + 22 * i; p.line([(cx + a * w / 90, cy + 8), (cx + a * w / 78, cy - 14 + abs(a) * .12)], 2.4, dark(leaf, .5), t0=.8)
def peachtree(p, x, y, s=1, flip=False, fruit=1, bloom=0, leaf='#4a9a52', seed=3):
    R = random.Random(seed)
    with p.at(x, y, s, flip=flip):
        p.ink(uni(tube('0,0 8,-60 -14,-120 10,-190', [40, 30, 25, 16]), tube('-8,-104 -60,-150 -120,-160', [20, 15, 8]), tube('0,-130 56,-170 124,-166', [20, 15, 8])), '#7a4a35', 3.2, sh=.35, hi=.2)
        L = [(-120, -180, 52), (-64, -214, 58), (4, -246, 64), (70, -218, 58), (126, -184, 50), (0, -190, 48)]
        g = uni(*[ell(a, b, r, r * .82) for a, b, r in L]); p.ink(g, leaf if not bloom else '#ff9fb6', 3.2, sh=.28, sd=.12, hi=.3, hd=.04)
        for a, b, r in L:
            for _ in range(5): u, v = a + R.uniform(-.7, .7) * r, b + R.uniform(-.6, .6) * r; p.line([(u - 7, v), (u, v - 5), (u + 7, v)], 2.6, dark(leaf, .45) if not bloom else '#d9577c')
        if fruit:
            for a, b, r in L[:5] + [(30, -170, 40), (-40, -166, 40)]: peach(p, a + R.uniform(-.4, .4) * r, b + r * .55, .62)
def peach(p, x, y, s=1, r=0, bite=0):
    with p.at(x, y, s, r):
        g = blob('0,-20! 14,-24 25,-8 20,12 4,28! -14,20 -25,4 -22,-16 -10,-24')
        if bite: g = g.difference(uni(ell(22, -8, 12), ell(26, 8, 11)))
        p.ink(g, '#ffb09a', 3, sh=.0); p.fill(g.difference(mv(g, -8, -7)), '#f0607a'); p.line('0,-20 -5,0 2,24', 2.4, '#d0405f'); p.ink(blob('0,-20! 14,-38 32,-34! 20,-20'), '#4a9a52', 2.4)
def bamboo(p, x, y, h, w=12, col='#5fa85a', seed=0):
    R = random.Random(seed + int(x)); n = max(3, int(h / 60)); dx = R.uniform(-14, 14)
    for i in range(n): a, b = (x + dx * i / n, y - h * i / n), (x + dx * (i + 1) / n, y - h * (i + 1) / n + 3); p.ink(tube([a, b], [w, w * .95]), col, 2.8, sh=.35, hi=.35)
    for i in range(2, n + 1):
        q = (x + dx * i / n, y - h * i / n); s = R.choice((-1, 1))
        for a in (-20, 15, 48): p.ink(blob(f'{q[0]},{q[1]}! {q[0]+s*22},{q[1]+a*.3-7} {q[0]+s*50},{q[1]+a}! {q[0]+s*22},{q[1]+a*.3+8}'), dark(col, .1), 2.2, sh=.2)
def waterfall(p, x, y, w, h, col='#bfeef0'):
    p.fill(box(x, y, x + w, y + h), ('v', [(0, '#e9fffb'), (.5, col), (1, '#f4fffd')]))
    n = int(w / 13)
    for i in range(n): a = x + w * (i + .5) / n; o = p.rng.uniform(0, .5) * h; p.line([(a, y + o * .6), (a + p.rng.uniform(-4, 4), y + h * .5), (a, y + h * p.rng.uniform(.7, 1))], p.rng.uniform(3, 8), p.rng.choice(('#5fb9cc', '#ffffff', '#88d3de')), op=.8)
    p.line([(x, y), (x + 3, y + h * .5), (x - 3, y + h)], 5, t0=1, t1=1); p.line([(x + w, y), (x + w - 4, y + h * .5), (x + w + 3, y + h)], 5, t0=1, t1=1)

def roof(p, x, y, w, h=60, col='#e2432f', rid=GOLD, tiles=True):
    """Upturned-eave roof, centred on x, eaves at y."""
    g = blob(f'{x-w*.36},{y-h}! {x},{y-h*1.02} {x+w*.36},{y-h}! {x+w*.42},{y-h*.42} {x+w*.6},{y-h*.18}! {x+w*.5},{y+h*.04} {x},{y+h*.02} {x-w*.5},{y+h*.04} {x-w*.6},{y-h*.18}! {x-w*.42},{y-h*.42}'); p.ink(g, col, 3.2, sh=.25, sd=.1)
    if tiles:
        for i in range(1, int(w / 16)): t = i / int(w / 16) * 2 - 1; p.line([(x + t * w * .35, y - h * .95), (x + t * w * .41, y - h * .4), (x + t * w * .52, y - h * .02)], 2.4, dark(col, .5), t0=1, t1=1)
    p.ink(tube([(x - w * .38, y - h * 1.02), (x, y - h * 1.06), (x + w * .38, y - h * 1.02)], [h * .16, h * .16]), rid, 2.8, sh=.3, hi=.5)
    for q in (-1, 1): p.ink(blob(f'{x+q*w*.36},{y-h*.98}! {x+q*w*.4},{y-h*1.3} {x+q*w*.34},{y-h*1.4}! {x+q*w*.33},{y-h*1.12}'), rid, 2.4)
    p.ink(tube([(x - w * .6, y - h * .14), (x - w * .48, y + h * .03), (x, y + h * .06), (x + w * .48, y + h * .03), (x + w * .6, y - h * .14)], [h * .08, h * .13, h * .13, h * .13, h * .08]), rid, 2.4, sh=.3)
def hall(p, x, y, w, h, col='#e2432f', wall='#fff0cf', pil='#c42033', tiers=1, rid=GOLD, door=True, rh=None):
    """Palace hall standing on y."""
    H = h / tiers
    for t in range(tiers):
        ww = w * (1 - .2 * t); yy = y - H * t; R = rh or H * .42; p.ink(box(x - ww * .42, yy - H * .62, x + ww * .42, yy), wall, 3, sh=.2)
        n = 5
        for i in range(n): a = x - ww * .4 + ww * .8 * i / (n - 1); p.ink(rect(a - ww * .022, yy - H * .62, ww * .044, H * .62), pil, 2.6, sh=.35)
        if door and t == 0: p.ink(rect(x - ww * .085, yy - H * .44, ww * .17, H * .44), '#5a2440', 2.6, sh=.3)
        roof(p, x, yy - H * .55, ww, R, col, rid)
def pagoda(p, x, y, w, n=5, col='#e2432f', wall='#fff0cf', k=.55, rid=GOLD):
    for i in range(n):
        ww = w * (1 - .11 * i); hh = w * k; yy = y - i * hh * .92; p.ink(box(x - ww * .32, yy - hh, x + ww * .32, yy), wall, 2.8, sh=.25); p.ink(blob([(x - ww * .09, yy), (x - ww * .09, yy - hh * .4), (x, yy - hh * .55), (x + ww * .09, yy - hh * .4), (x + ww * .09, yy)]), '#5a2440', 2.2); roof(p, x, yy - hh * .72, ww, hh * .4, col, rid, tiles=ww > 60)
    t = y - n * w * k * .92; p.ink(tube([(x, t + w * .06), (x, t - w * .35)], [w * .07, w * .02]), rid, 2.4); p.ink(ell(x, t - w * .08, w * .07), rid, 2.4, hi=.6)
def lotus(p, x, y, w, col='#ff9fb6'):
    for row, (k, c) in enumerate(((1, dark(col, .12)), (.8, col))):
        n = 7 if row == 0 else 6
        for i in sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2)):
            a = (i / (n - 1) - .5) * 2; X = x + a * w * .46 * k; h = w * .2; p.ink(blob(f'{X-w*.1},{y+h*.5} {X-w*.1+a*w*.05},{y-h*.2} {X+a*w*.1},{y-h*.75}! {X+w*.1+a*w*.05},{y-h*.2} {X+w*.1},{y+h*.5} {X},{y+h*.75}'), c, 3, sh=.2, hi=.4)
def halo(p, x, y, r, col='#fff3a8', rim=GOLD, flame=0):
    if flame: rays(p, x, y, r * 1.5, 32, rim, .55, r0=r)
    p.fill(ell(x, y, r), col, .75); g = ell(x, y, r).difference(ell(x, y, r * .92)); p.ink(g, rim, 2, sh=0)
def scroll(p, x, y, s=1, r=0, open_=0, text=True, col='#fff3d0'):
    with p.at(x, y, s, r):
        if open_:
            p.ink(box(-open_, -34, open_, 34), col, 3, sh=.08)
            if text:
                for i in range(int(open_ * 2 / 17) - 1):
                    a = open_ - 16 - i * 17
                    for j in range(5): p.fill(rect(a - 4, -27 + j * 11.5, 7.5, 7.5 if (i * j) % 3 else 5, 1), '#4a3340')
            for q in (-1, 1): p.ink(rect(q * open_ - 8, -40, 16, 80, 6), '#a86a35', 3, sh=.35, hi=.4); p.ink(rect(q * open_ - 5, -50, 10, 12, 3), GOLD, 2.4); p.ink(rect(q * open_ - 5, 38, 10, 12, 3), GOLD, 2.4)
        else:
            p.ink(rect(-44, -12, 88, 24, 10), col, 3, sh=.28, hi=.4); p.ink(rect(-10, -13, 20, 26, 2), '#e2432f', 2.6, sh=.2); 
            for q in (-1, 1): p.ink(rect(q * 48 - 5, -8, 10, 16, 4), '#a86a35', 2.4)
def impact(p, x, y, r, col='#ffe14a', col2='#ffffff', n=14, seed=1, ink=4):
    R = random.Random(seed); 
    def star(k): return fix(Polygon([(x + math.cos(math.pi * i / n) * r * k * (R.uniform(.85, 1.2) if i % 2 == 0 else .56), y + math.sin(math.pi * i / n) * r * k * (R.uniform(.85, 1.2) if i % 2 == 0 else .56)) for i in range(2 * n)]))
    p.ink(star(1), col, ink, sh=0); p.fill(star(.66), col2)
def plantain(p, x, y, s=1, r=0, col='#3fae6a'):
    """Princess Iron Fan's leaf; handle at the origin, blade upward."""
    with p.at(x, y, s, r):
        p.ink(tube([(0, 10), (0, -50)], [11, 9]), '#8a4b2a', 3, sh=.35); g = blob('0,-46! -40,-60 -78,-110 -86,-180 -58,-250 0,-290! 58,-250 86,-180 78,-110 40,-60'); p.ink(g, col, 3.6, sh=.25, sd=.12, hi=.35, hd=.03)
        for q in (-1, 1):
            for i in range(6): y0 = -78 - i * 32; p.line([(0, y0), (q * 26, y0 - 22), (q * (62 - max(0, i - 2) ** 2 * 4.2), y0 - 30)], 3.6, dark(col, .4), t0=.8)
        p.line([(0, -48), (0, -284)], 6, GOLD, t0=1, t1=.3); p.ink(ell(0, -48, 9), '#e2432f', 2.6, hi=.6)
def furnace(p, x, y, s=1, fire=1, lid=1, crack=0, r=0):
    with p.at(x, y, s, r):
        for q in (-1, 1): p.ink(tube([(q * 70, -30), (q * 86, 4), (q * 76, 40)], [30, 24, 18]), '#7a5a2a', 3, sh=.4)
        p.ink(blob('-96,-150! 96,-150! 118,-100 112,-50 70,-8 0,0 -70,-8 -112,-50 -118,-100'), '#c9922f', 4, sh=.35, sd=.14, hi=.5, hd=.04)
        p.ink(rect(-108, -164, 216, 22, 8), GOLD, 3.2, sh=.3, hi=.6)
        for q in (-1, 1): p.ink(blob(f'{q*100},-120! {q*140},-134 {q*152},-176 {q*132},-196! {q*136},-164 {q*124},-150 {q*104},-146!'), GOLD, 3, sh=.3)
        for i, t in enumerate(((1, 1, 1), (0, 1, 0), (1, 0, 0), (0, 0, 1), (1, 0, 1))):
            a = -72 + i * 36; dy = -(abs(a) * .12)
            for j, b in enumerate(t):
                Y = -124 + j * 11 - dy * .4
                if b: p.fill(rect(a - 12, Y, 24, 6), '#4a2a18')
                else: p.fill(rect(a - 12, Y, 10, 6), '#4a2a18'); p.fill(rect(a + 2, Y, 10, 6), '#4a2a18')
        mo = blob('-38,-18! -42,-58 0,-78 42,-58 38,-18! 0,-12'); p.ink(mo, '#3a1420', 3)
        if fire:
            with p.group(clip=mo): flames(p, -40, 40, -10, 66, n=3, ink=0, depth=20)
        if lid: p.ink(blob('-90,-164! -70,-200 0,-222 70,-200 90,-164!'), '#c9922f', 3.4, sh=.35, hi=.5); p.ink(ell(0, -230, 14), GOLD, 3, hi=.6)
def throne(p, x, y, s=1, col=GOLD):
    with p.at(x, y, s): p.ink(blob('-70,120! -78,-60 -96,-100! -56,-108 -30,-140 0,-160 30,-140 56,-108 96,-100! 78,-60 70,120!'), col, 3.6, sh=.3, sd=.1, hi=.5, hd=.03); p.ink(blob('-54,100! -56,-50 0,-104 56,-50 54,100!'), '#c42033', 3, sh=.2)
def pillarrow(p, w, h, n=4, col='#c42033', base='#fff0cf', dw=30):
    for i in range(n): x = w * (i + .5) / n; p.ink(rect(x - dw / 2, -10, dw, h + 20), col, 3.4, sh=.35, sd=.3, hi=.3); p.line(np.c_[x + np.sin(np.linspace(0, 12, 60)) * dw * .42, np.linspace(0, h, 60)], 4, GOLD, t0=1, t1=1)
def seal(p, x, y, t, s=1, col='#d8322b', r=-3):
    """Red name-seal; han characters stacked."""
    n = len(t); cols = 1 if n <= 3 else 2; rows = math.ceil(n / cols); q = 40 * s
    X, Y = p.pt(x, y)
    def f():
        g = rot(rect(X, Y, cols * q + 12, rows * q + 12, 5), r, (X, Y)); p.path(uni(g.buffer(1.6), mv(g.buffer(1.4), 1.5, 2)), INK); p.path(g, col)
        for i, c in enumerate(t):
            cx = X + 6 + q * (cols - 1 - i // rows) + q / 2; cy = Y + 6 + q * (i % rows) + q * .86; p.raw(f'<text x="{cx:.1f}" y="{cy:.1f}" text-anchor="middle" font-family="Yuji" font-size="{q*.94:.1f}" fill="#fff6e0" transform="rotate({r} {X:.1f} {Y:.1f})">{c}</text>')
    p._over(f)
def chapter(p, x, y, n, title, han, w=470, col='#d8322b', size=54):
    """Chapter tab with title and seal."""
    seal(p, x, y, han, .92); L = 2 if len(han) > 3 else 1
    X = x + (L * 37 + 12) + 14
    p.sfx(title, X + tw(title, 'ttl', size) / 2 + 4, y + 68, size, '#fff3c9', k='ttl', ol=None, w=6, d=(3, 4), track=1)
    p.label(n, X + 3, y + 18, 21, '#fff', 'say')
