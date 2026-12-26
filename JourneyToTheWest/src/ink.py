"""Ink engine: splines -> shapely geometry -> brush-weighted SVG. Page units: 1000 x 1414 (A-series)."""
import math, os, random, re
from contextlib import contextmanager
import numpy as np
from PIL import ImageFont
from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.environ.get('JW_FONTS', os.path.join(HERE, 'fonts'))
W, H = 1000, 1414
INK = '#1a1220'
PAPER = '#fffaf0'
rad = math.radians


# ---------- colour ----------
def _rgb(c):
    c = c.lstrip('#')
    if len(c) == 3: c = ''.join(q * 2 for q in c)
    return [int(c[i:i + 2], 16) for i in (0, 2, 4)]
def mix(a, b, t):
    a, b = _rgb(a), _rgb(b)
    return '#%02x%02x%02x' % tuple(round(p + (q - p) * t) for p, q in zip(a, b))
def dark(c, t=.3): return mix(c, '#2b0f46', t)
def lite(c, t=.4): return mix(c, '#fffdf0', t)


# ---------- geometry ----------
def _parse(s):
    if not isinstance(s, str):
        return np.array(s, float), [False] * len(s)
    P, C = [], []
    for t in s.split():
        C.append(t.endswith('!'))
        x, y = t.rstrip('!').split(',')
        P.append((float(x), float(y)))
    return np.array(P), C

def _run(P, n):
    """Centripetal Catmull-Rom through an open run of points."""
    if len(P) < 3: return P
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    return _cr(P, n)

def _cr(P, n):
    d = np.maximum(np.linalg.norm(np.diff(P, axis=0), axis=1), 1e-6) ** .5
    t = np.concatenate([[0], np.cumsum(d)])
    out = []
    u = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(1, len(P) - 2):
        h = t[i + 1] - t[i]
        m0 = ((P[i] - P[i-1]) / (t[i] - t[i-1]) - (P[i+1] - P[i-1]) / (t[i+1] - t[i-1]) + (P[i+1] - P[i]) / h) * h
        m1 = ((P[i+1] - P[i]) / h - (P[i+2] - P[i]) / (t[i+2] - t[i]) + (P[i+2] - P[i+1]) / (t[i+2] - t[i+1])) * h
        out.append((2*u**3 - 3*u**2 + 1) * P[i] + (u**3 - 2*u**2 + u) * m0 + (-2*u**3 + 3*u**2) * P[i+1] + (u**3 - u**2) * m1)
    out.append(P[-2][None])
    return np.vstack(out)

def curve(s, n=9):
    """Open spline -> Nx2 array. '!' marks a corner."""
    P, C = _parse(s)
    cut = [0] + [i for i in range(1, len(P) - 1) if C[i]] + [len(P) - 1]
    segs = [_run(P[a:b + 1], n) for a, b in zip(cut, cut[1:])]
    return np.vstack([q if i == 0 else q[1:] for i, q in enumerate(segs)])

def blob(s, n=9):
    """Closed spline -> Polygon. '!' marks a corner."""
    P, C = _parse(s)
    if any(C):
        k = C.index(True)
        P = np.vstack([P[k:], P[:k + 1]]); C = C[k:] + C[:k + 1]
        cut = [i for i, c in enumerate(C) if c]
        Q = np.vstack([_run(P[a:b + 1], n)[:-1] for a, b in zip(cut, cut[1:])])
    else:
        Q = _cr(np.vstack([P[-1], P, P[0], P[1]]), n)[:-1]
    return fix(Polygon(Q))

def fix(g):
    if not g.is_valid: g = g.buffer(0)
    return g

def tube(c, w, n=9, caps=True):
    """Variable-width limb along a centreline."""
    Q = curve(c, n) if isinstance(c, str) or len(c) > 2 else np.linspace(c[0], c[1], 6)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))])
    s /= max(s[-1], 1e-6)
    r = np.interp(s, np.linspace(0, 1, len(w)), w) / 2
    cs = [Point(q).buffer(max(k, .05), 10) for q, k in zip(Q, r)]
    g = unary_union([cs[i].union(cs[i + 1]).convex_hull for i in range(len(cs) - 1)])
    return g if caps else g.difference(Point(0, 0).buffer(0))

def ell(x, y, rx, ry=None, rot=0):
    g = affinity.scale(Point(0, 0).buffer(1, 24), rx, ry or rx)
    if rot: g = affinity.rotate(g, rot, origin=(0, 0))
    return affinity.translate(g, x, y)
def rect(x, y, w, h, r=0):
    g = box(x, y, x + w, y + h)
    return g.buffer(-r).buffer(r) if r else g
def poly(*p): return fix(Polygon(p))
def uni(*g): return unary_union([q for q in g])
def mv(g, dx, dy): return affinity.translate(g, dx, dy)
def rot(g, a, o=(0, 0)): return affinity.rotate(g, a, origin=o)
def scl(g, x, y=None, o=(0, 0)): return affinity.scale(g, x, y if y is not None else x, origin=o)
def fk(o, a, L): return (o[0] + math.sin(rad(a)) * L, o[1] + math.cos(rad(a)) * L)
def arc(cx, cy, r, a0, a1, n=24, ry=None):
    t = np.radians(np.linspace(a0, a1, n))
    return np.c_[cx + r * np.cos(t), cy + (ry or r) * np.sin(t)]
def spiral(cx, cy, r, turns=1.4, a0=0, sgn=1, n=26, r1=0):
    t = np.linspace(0, 1, n)
    a = math.radians(a0) + sgn * t * turns * 2 * math.pi
    R = r + (r1 - r) * t
    return np.c_[cx + R * np.cos(a), cy + R * np.sin(a)]

def _ring(c): return 'M' + 'L'.join('%.1f %.1f' % (x, y) for x, y in list(c)[:-1]) + 'Z'
def d_of(g, tol=.12):
    if g.is_empty: return ''
    g = g.simplify(tol)
    gs = g.geoms if hasattr(g, 'geoms') else [g]
    out = ''
    for q in gs:
        if q.geom_type != 'Polygon' or q.is_empty: continue
        out += _ring(q.exterior.coords) + ''.join(_ring(i.coords) for i in q.interiors)
    return out


# ---------- text ----------
FF = {'say': ('Shantell', 'ShantellSans-600.ttf'), 'bold': ('ShantellB', 'ShantellSans-800.ttf'),
      'ttl': ('Londrina', 'LondrinaSolid-900.ttf'), 'sfx': ('Bangers', 'Bangers-400.ttf'), 'han': ('Yuji', 'YujiBoku-400.ttf'), 'mantra': ('WenKai', 'LXGWWenKaiTC-700.ttf')}
_fc = {}
def font(k):
    if k not in _fc: _fc[k] = ImageFont.truetype(os.path.join(FONTS, FF[k][1]), 200)
    return _fc[k]
def tw(t, k, size): return font(k).getlength(t) * size / 200
def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
def glyphs(text, k, size, track=0):
    """Text as shapely geometry, baseline at y=0, starting x=0."""
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    key = 'tt' + k
    if key not in _fc: _fc[key] = TTFont(os.path.join(FONTS, FF[k][1]))
    f = _fc[key]; gs = f.getGlyphSet(); cm = f.getBestCmap(); u = size / f['head'].unitsPerEm
    x = 0; out = []
    for ch in text:
        gn = cm.get(ord(ch), '.notdef'); pen = DecomposingRecordingPen(gs); gs[gn].draw(pen)
        rings = []; cur = []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                p0 = cur[-1]; A = list(a)
                on = []
                for i in range(len(A) - 1):
                    e = A[-1] if i == len(A) - 2 else ((A[i][0] + A[i+1][0]) / 2, (A[i][1] + A[i+1][1]) / 2)
                    on.append((A[i], e))
                for c, e in on:
                    for t in (.25, .5, .75, 1):
                        cur.append(((1-t)**2*p0[0] + 2*t*(1-t)*c[0] + t*t*e[0], (1-t)**2*p0[1] + 2*t*(1-t)*c[1] + t*t*e[1]))
                    p0 = e
            elif op == 'curveTo':
                p0 = cur[-1]; c1, c2, e = a
                for t in (.2, .4, .6, .8, 1):
                    cur.append(tuple((1-t)**3*p0[i] + 3*t*(1-t)**2*c1[i] + 3*t*t*(1-t)*c2[i] + t**3*e[i] for i in (0, 1)))
            elif op in ('closePath', 'endPath'):
                if len(cur) > 2: rings.append(cur)
        g = None
        P = [(fix(Polygon(r)), Polygon(r).exterior.is_ccw) for r in rings]
        if P:
            big = max(P, key=lambda q: q[0].area)[1]
            g = unary_union([q for q, c in P if c == big]).difference(unary_union([q for q, c in P if c != big]) if any(c != big for _, c in P) else Point(0, 0).buffer(0))
            out.append(affinity.translate(affinity.scale(g, u, -u, origin=(0, 0)), x, 0))
        x += gs[gn].width * u + track
    return out, x


# ---------- pen ----------
class Pen:
    def __init__(s, seed=1):
        s.o = []; s.defs = []; s.M = [np.eye(3)]; s.k = 1.0; s.nid = 0; s.rec = None
        s.faces = []; s.rng = random.Random(seed)

    # transforms
    @contextmanager
    def at(s, x=0, y=0, sc=1, r=0, flip=False, k=None):
        a = rad(r); c, q = math.cos(a), math.sin(a); fx = -1 if flip else 1
        m = np.array([[c * sc * fx, -q * sc, x], [q * sc * fx, c * sc, y], [0, 0, 1]])
        s.M.append(s.M[-1] @ m); k0 = s.k
        s.k = k if k is not None else s.k * sc ** .62
        try: yield s
        finally: s.M.pop(); s.k = k0
    def tr(s, g):
        m = s.M[-1]
        return affinity.affine_transform(g, [m[0, 0], m[0, 1], m[1, 0], m[1, 1], m[0, 2], m[1, 2]])
    def pt(s, x, y):
        v = s.M[-1] @ np.array([x, y, 1]); return float(v[0]), float(v[1])
    def scale(s): return math.hypot(s.M[-1][0, 0], s.M[-1][1, 0])

    # raw output
    def raw(s, t): s.o.append(t)
    def paint(s, f, g=None):
        if not isinstance(f, tuple): return f
        kind = f[0]; s.nid += 1; i = f'g{id(s) % 99991}_{s.nid}'
        st = f[-1]
        stops = ''.join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else '') + '/>' for o, c, *a in st)
        if kind == 'v': s.defs.append(f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1">{stops}</linearGradient>')
        elif kind == 'h': s.defs.append(f'<linearGradient id="{i}" x1="0" y1="0" x2="1" y2="0">{stops}</linearGradient>')
        elif kind == 'r': s.defs.append(f'<radialGradient id="{i}" cx="{f[1]}" cy="{f[2]}" r="{f[3]}">{stops}</radialGradient>')
        return f'url(#{i})'
    def path(s, g, f, op=1):
        d = d_of(g)
        if d: s.raw(f'<path d="{d}" fill="{s.paint(f)}"' + (f' opacity="{op}"' if op != 1 else '') + '/>')

    # drawing
    def fill(s, g, f, op=1): s.path(s.tr(g), f, op)
    def ink(s, g, f, w=3, sh=.3, sd=None, hi=0, hd=None, line=INK, shc=None, op=1):
        """Filled shape, outline heavier away from the light (upper left), with cel shadow and rim light."""
        g = fix(s.tr(g))
        if g.is_empty: return
        k = w * s.k
        if w:
            s.path(uni(g.buffer(k * .5), mv(g.buffer(k * .42), k * .42, k * .55)), line, op)
        if s.rec is not None: s.rec.append(g)
        s.path(g, f, op)
        x0, y0, x1, y1 = g.bounds; m = min(x1 - x0, y1 - y0)
        c = f if not isinstance(f, tuple) else f[-1][len(f[-1]) // 2][1]
        if sh:
            q = sd if sd is not None else .2
            dx, dy = (m * q, m * q * .75)
            s.path(g.difference(mv(g, -dx, -dy)), shc or dark(c, sh), op)
        if hi:
            q = (hd or .07) * m; e = g.buffer(-k * .5)
            s.path(e.difference(mv(e, q, q * 1.1)), lite(c, hi), op)
    def line(s, c, w=3, f=INK, t0=.12, t1=.05, op=1, n=9, bulge=1):
        """Tapered brush stroke."""
        Q = curve(c, n) if isinstance(c, str) else np.array(c, float)
        m = s.M[-1]; Q = Q @ m[:2, :2].T + m[:2, 2]
        d = np.gradient(Q, axis=0); L = np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]
        N = np.c_[-d[:, 1], d[:, 0]] / L
        u = np.linspace(0, 1, len(Q))
        a = t0 + (1 - t0) * np.minimum(1, u / .35) ** .7; b = t1 + (1 - t1) * np.minimum(1, (1 - u) / .5) ** .8
        r = (w * s.k / 2 * np.minimum(a, b) * bulge)[:, None]
        A = np.vstack([Q + N * r, (Q - N * r)[::-1]])
        s.raw('<path d="M' + 'L'.join('%.1f %.1f' % tuple(q) for q in A) + f'Z" fill="{f}"' + (f' opacity="{op}"' if op != 1 else '') + '/>')
    def lines(s, cs, *a, **k):
        for c in cs: s.line(c, *a, **k)
    @contextmanager
    def contour(s, w=5, halo=None):
        """Everything inked inside gets one heavier outer contour (and optional light halo)."""
        i = len(s.o); prev = s.rec; s.rec = []
        yield s
        gs = s.rec; s.rec = prev
        if gs:
            u = unary_union([g.buffer(.4) for g in gs]); k = w * s.k
            tmp = s.o; s.o = []
            if halo: s.path(u.buffer(k * 1.9), halo)
            s.path(uni(u.buffer(k * .5), mv(u.buffer(k * .45), k * .45, k * .6)), INK)
            s.o, new = tmp, s.o
            s.o[i:i] = new
            if prev is not None: prev.extend(gs)
    @contextmanager
    def group(s, op=1, clip=None, extra=''):
        c = ''
        if clip is not None:
            s.nid += 1; i = f'c{id(s) % 99991}_{s.nid}'
            s.defs.append(f'<clipPath id="{i}"><path d="{d_of(s.tr(clip))}"/></clipPath>'); c = f' clip-path="url(#{i})"'
        s.raw(f'<g{c}' + (f' opacity="{op}"' if op != 1 else '') + f'{extra}>')
        yield s
        s.raw('</g>')
    def dots(s, g, f, step=9, r0=.4, r1=3.4, axis='y', op=1, inv=False, ang=0):
        """Halftone screen, dot size ramping across the shape."""
        g = s.tr(g); x0, y0, x1, y1 = g.bounds; out = []
        from shapely import contains_xy
        xs = np.arange(x0 - step, x1 + step, step); ys = np.arange(y0 - step, y1 + step, step * .5)
        for j, y in enumerate(ys):
            X = xs + (step / 2 if j % 2 else 0); ok = contains_xy(g, X, np.full(len(X), y))
            for x, o in zip(X, ok):
                if not o: continue
                t = (y - y0) / max(y1 - y0, 1) if axis == 'y' else (x - x0) / max(x1 - x0, 1)
                if inv: t = 1 - t
                r = r0 + (r1 - r0) * t
                if r > .35: out.append('M%.1f %.1fa%.1f %.1f 0 1 0 %.1f 0a%.1f %.1f 0 1 0 %.1f 0' % (x - r, y, r, r, 2*r, r, r, -2*r))
        s.raw(f'<path d="{"".join(out)}" fill="{f}"' + (f' opacity="{op}"' if op != 1 else '') + '/>')
    def face(s, x, y, r):
        a, b = s.pt(x, y); s.faces.append((a, b, r * s.scale()))


# ---------- page ----------
class Page(Pen):
    def __init__(s, n, bg=PAPER, alt='', seed=None):
        super().__init__(seed or n * 7 + 3)
        s.n = n; s.bg = bg; s.alt = alt; s.top = []; s.boxes = []; s.warn = []; s.cur = None; s.script = []
    @contextmanager
    def panel(s, x, y, w, h, bg=None, shape=None, border=5, gap=None):
        """Clip to a panel; inside, (0,0) is its top-left corner."""
        g = box(0, 0, w, h) if shape is None else Polygon(shape)
        with s.at(x, y):
            s.cur = s.tr(g); n0 = len(s.faces); s.k = 1
            with s.group(clip=g):
                if bg is not None: s.fill(g.buffer(2), bg)
                yield (w, h)
            if border:
                q = s.tr(g); s.path(q.buffer(border * .5, join_style=2).difference(q.buffer(-border * .5, join_style=2)), INK)
            keep = []
            for f in s.faces[n0:]:
                if s.cur.buffer(f[2]).contains(Point(f[0], f[1])): keep.append(f)
            s.faces[n0:] = keep
    def _over(s, f):
        keep = s.o; s.o = []
        f(); s.top += s.o; s.o = keep

    def _rich(s, t, size, k='say'):
        """-> list of (word, fontkey); *word* is bold."""
        out = []; b = False
        for w in t.split(' '):
            st = w.startswith('*'); en = w.rstrip('.,!?…—:;"\'').endswith('*') and len(w) > 1
            if st: b = True
            out.append((w.replace('*', ''), 'bold' if b else k))
            if en: b = False
        return out
    def _wrap(s, t, width, size, k='say'):
        lines = []
        for para in t.split('\n'):
            ws = s._rich(para, size, k); sp = tw(' ', k, size)
            def go(mx):
                L = [[]]; c = 0
                for w, f in ws:
                    n = tw(w, f, size)
                    if L[-1] and c + sp + n > mx: L.append([]); c = 0
                    c += (sp if L[-1] else 0) + n; L[-1].append((w, f))
                return L
            L = go(width); n = len(L); lo = max(tw(w, f, size) for w, f in ws); hi = width
            for _ in range(12):   # narrowest width with the same line count = balanced lines
                m = (lo + hi) / 2
                if len(go(m)) <= n: hi = m
                else: lo = m
            lines += go(hi)
        wd = [sum(tw(w, f, size) for w, f in l) + tw(' ', k, size) * (len(l) - 1) for l in lines]
        return lines, wd
    def _text(s, lines, cx, y, size, lh, fill, anchor='middle', ls=0):
        for i, l in enumerate(lines):
            sp = ''.join((f'<tspan font-family="{FF[f][0]}">' + esc(w) + '</tspan>' + (' ' if j < len(l) - 1 else '')) for j, (w, f) in enumerate(l))
            s.raw(f'<text x="{cx:.1f}" y="{y + i * lh:.1f}" text-anchor="{anchor}" font-family="Shantell" font-size="{size}" fill="{fill}" xml:space="preserve">{sp}</text>')

    def say(s, t, x, y, w=220, tail=None, kind='say', size=19.8, fill='#ffffff', col=INK, tw_=20, bend=0, who=''):
        """Speech balloon centred on x,y in current coordinates."""
        cx, cy = s.pt(x, y); T = s.pt(*tail) if tail else None
        t = t.upper(); s.script.append((who, t.replace('*', '')))
        L, wd = s._wrap(t, w, size); lh = size * 1.13; tw0, th = max(wd), lh * len(L)
        def f():
            rx, ry = tw0 / 2 * 1.12 + 15, th / 2 * 1.13 + 13
            if kind == 'shout':
                n = 22; r = random.Random(len(t) * 13 + int(cx)); P = []
                for i in range(n):
                    a = 2 * math.pi * i / n; e = (1.32 + r.random() * .22) if i % 2 == 0 else 1.05
                    q = 2.6; ca, sa = math.cos(a), math.sin(a)
                    P.append((cx + rx * e * math.copysign(abs(ca) ** (2/q), ca), cy + ry * e * math.copysign(abs(sa) ** (2/q), sa)))
                g = fix(Polygon(P))
            else:
                a = np.linspace(0, 2 * math.pi, 90, endpoint=False); q = 2.7
                ca, sa = np.cos(a), np.sin(a)
                g = Polygon(np.c_[cx + rx * np.sign(ca) * np.abs(ca) ** (2/q), cy + ry * np.sign(sa) * np.abs(sa) ** (2/q)])
                if kind == 'think':
                    n = max(9, int((rx + ry) / 17)); g = uni(g, *[ell(cx + rx * .93 * math.copysign(abs(math.cos(b)) ** .75, math.cos(b)), cy + ry * .9 * math.copysign(abs(math.sin(b)) ** .75, math.sin(b)), 26, 19) for b in np.linspace(0, 2 * math.pi, n, endpoint=False)])
            parts = [g]
            if T:
                vx, vy = T[0] - cx, T[1] - cy; D = math.hypot(vx, vy); nx, ny = -vy / D, vx / D
                if kind == 'think':
                    e = LineString([(cx, cy), T]).difference(g); 
                    for u, r_ in ((.3, 9), (.62, 6), (.95, 3.6)):
                        q_ = e.interpolate(u, normalized=True); parts.append(Point(q_).buffer(r_))
                else:
                    b0 = (cx + vx * .12, cy + vy * .12); mid = (cx + vx * .6 + nx * bend, cy + vy * .6 + ny * bend)
                    l = curve([(b0[0] + nx * tw_, b0[1] + ny * tw_), (mid[0] + nx * tw_ * .42, mid[1] + ny * tw_ * .42), T])
                    r_ = curve([T, (mid[0] - nx * tw_ * .42, mid[1] - ny * tw_ * .42), (b0[0] - nx * tw_, b0[1] - ny * tw_)])
                    parts[0] = uni(g, fix(Polygon(np.vstack([l, r_]))))
            for q_ in parts:
                if kind == 'whisper':
                    s.path(q_, fill); s.raw(f'<path d="{d_of(q_)}" fill="none" stroke="{INK}" stroke-width="2.4" stroke-dasharray="8 6"/>')
                else:
                    s.path(uni(q_.buffer(1.5), mv(q_.buffer(1.3), 1.2, 1.7)), INK); s.path(q_, fill)
            s._text(L, cx, cy - th / 2 + lh * .5 + size * .335, size, lh, col)
            s.boxes.append(('say', t[:24], (cx - rx, cy - ry, cx + rx, cy + ry), T))
        s._over(f)
    def cap(s, t, x, y, w=260, size=18.4, fill='#fff3c9', col=INK, anchor='l', pad=11):
        """Caption box; x,y is its top-left (or top-right with anchor='r')."""
        x, y = s.pt(x, y); s.script.append(('caption', t.replace('*', '')))
        L, wd = s._wrap(t, w - 2 * pad, size); lh = size * 1.19; bw, bh = max(wd) + 2 * pad, lh * len(L) + 2 * pad - 5
        if anchor == 'r': x -= bw
        if anchor == 'c': x -= bw / 2
        if anchor == 'bl': y -= bh
        if anchor == 'br': y -= bh; x -= bw
        def f():
            g = box(x, y, x + bw, y + bh)
            s.path(uni(g.buffer(1.6, join_style=2), mv(g.buffer(1.4, join_style=2), 2.2, 3)), INK); s.path(g, fill)
            s._text(L, x + pad, y + pad + size * .74, size, lh, col, 'start')
            s.boxes.append(('cap', t[:24], (x, y, x + bw, y + bh), None))
        s._over(f)
        return bw, bh
    def sfx(s, t, x, y, size=90, f='#ffd23c', r=0, ol='#fff', w=7, k='sfx', bow=0, track=2, grow=0, over=True, sh=INK, d=(5, 7)):
        """Lettered sound effect: glyph outlines, optional bow and size ramp."""
        gs, wd = glyphs(t, k, size, track); X, Y = s.pt(x, y); sc = s.scale(); out = []
        n = max(len(gs) - 1, 1)
        for i, g in enumerate(gs):
            u = i / n - .5; z = 1 + grow * u; c = g.centroid
            g = affinity.scale(g, z, z, origin=(c.x, 0)); g = mv(g, -wd / 2, -bow * (1 - 4 * u * u))
            g = affinity.rotate(g, bow * u * 8 / max(wd, 1) * 57 * .5, origin=(c.x - wd / 2, 0))
            out.append(g)
        def draw():
            G = [mv(rot(affinity.scale(g, sc, sc, origin=(0, 0)), r), X, Y) for g in out]
            U = unary_union(G)
            if ol: 
                b = U.buffer(w * 1.6); s.path(uni(b, mv(b, *d)), sh); s.path(U.buffer(w), ol)
            b = U.buffer(w * .5); s.path(uni(b, mv(b, d[0] * .4, d[1] * .4)), sh)
            for g in G: s.path(g, f)
        s._over(draw) if over else draw()
    def label(s, t, x, y, size=24, fill=INK, k='ttl', anchor='start', op=1, r=0):
        x, y = s.pt(x, y)
        s._over(lambda: s.raw(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{FF[k][0]}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" opacity="{op}"' + (f' transform="rotate({r} {x:.1f} {y:.1f})"' if r else '') + f'>{esc(t)}</text>'))
    def svg(s):
        s.lint()
        num = '' if s.n in (1,) else ''
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{"".join(s.defs)}</defs>'
                f'<rect width="{W}" height="{H}" fill="{s.bg}"/>{"".join(s.o)}{"".join(s.top)}{num}</svg>')
    def lint(s):
        B = s.boxes
        for i, (k, t, b, T) in enumerate(B):
            if b[0] < 14 or b[1] < 14 or b[2] > W - 14 or b[3] > H - 14: s.warn.append(f'p{s.n} {k} "{t}" off page {[round(q) for q in b]}')
            for k2, t2, c, _ in B[i + 1:]:
                ox, oy = min(b[2], c[2]) - max(b[0], c[0]), min(b[3], c[3]) - max(b[1], c[1])
                if ox > 6 and oy > 6: s.warn.append(f'p{s.n} "{t}" overlaps "{t2}" by {ox:.0f}x{oy:.0f}')
            for fx, fy, fr in s.faces:
                if fr < 17: continue
                q = box(*b).intersection(Point(fx, fy).buffer(fr * .85)).area / (math.pi * (fr * .85) ** 2)
                if q > .08: s.warn.append(f'p{s.n} "{t}" covers {q:.0%} of face at {fx:.0f},{fy:.0f} r{fr:.0f}')
