"""The cast. Local units: a standing figure is roughly 400 high, a head roughly 120."""
from ink import *

GOLD = '#f6b92c'; RED = '#d8322b'; TEAL = '#1f8f8a'; CREAM = '#fff0d2'
FUR = '#e8963a'; FURL = '#ffc56b'; FACE = '#ffdfbd'

# ---------- shared face parts ----------
def eye(p, x, y, w, h, side=1, tilt=0, op=1, gaze=(0, 0), iris='#e39a00', white='#fffdf2', ir=.92, lw=3, pupil=INK, closed='down', lash=0):
    with p.at(x, y, r=tilt * side):
        if op <= .15:
            b = h * .55 if closed == 'down' else -h * .55
            p.line([(-w, 0), (-w * .5, b * .75), (0, b), (w * .5, b * .75), (w, 0)], lw * 1.5, t0=.5, t1=.5); return
        t = -h * op; b = h * .7 * min(1, op + .15)
        g = blob(f'{-w},{h*.1}! {-w*.45},{t*.88} {w*.3},{t} {w},{-h*.05}! {w*.4},{b*.85} {-w*.4},{b}')
        p.ink(g, white, w=lw * .8, sh=0)
        gx, gy = gaze[0] * w * .42, gaze[1] * h * .35 - h * .06; r = h * ir * min(1, .55 + op * .5)
        i = ell(gx, gy, r).intersection(g); p.fill(i, dark(iris, .35)); p.fill(ell(gx, gy + r * .12, r * .82).intersection(g), iris)
        p.fill(ell(gx, gy + r * .35, r * .5, r * .35).intersection(g), lite(iris, .5))
        p.fill(ell(gx, gy, r * .45).intersection(g), pupil)
        p.fill(ell(gx - r * .35, gy - r * .38, r * .25).intersection(g), '#fff')
        p.line([(-w * 1.05, h * .12), (-w * .45, t * .95), (w * .3, t * 1.06), (w * 1.12, -h * .1)] if not lash else [(-w * 1.05, h * .12), (-w * .45, t * .95), (w * .3, t * 1.06), (w * 1.05, -h * .1), (w * 1.35, -h * .45)] , lw * 1.9, t0=.35, t1=.3)

def brow(p, x, y, w, side, ang, th=6, f=INK):
    """ang>0 = angry (inner end down)."""
    with p.at(x, y, r=-ang * side):
        p.line([(-side * w, 0), (-side * w * .3, -th * .55), (side * w, th * .2)], th, f, t0=.75, t1=.1)

def mouth(p, x, y, w, kind='smile', lw=3, fang=False, lip=None, r=0):
    T = '#8c1b2c'; TG = '#ef6d6d'; WH = '#fffdf5'
    with p.at(x, y, r=r):
        if kind == 'smile': p.line([(-w, -w * .12), (-w * .4, w * .16), (w * .4, w * .16), (w, -w * .14)], lw, t0=.3, t1=.3)
        elif kind == 'smirk': p.line([(-w * .8, w * .06), (0, w * .16), (w * .6, 0), (w * 1.05, -w * .34)], lw * 1.1, t0=.2, t1=.5)
        elif kind == 'flat': p.line([(-w * .7, 0), (0, w * .04), (w * .7, 0)], lw, t0=.4, t1=.4)
        elif kind == 'frown': p.line([(-w * .85, w * .22), (-w * .3, -w * .1), (w * .3, -w * .1), (w * .85, w * .22)], lw, t0=.3, t1=.3)
        elif kind == 'o': p.ink(ell(0, w * .1, w * .34, w * .46), T, lw, sh=0); p.fill(ell(0, w * .36, w * .2, w * .16), TG)
        else:
            S = {'grin': f'{-w},{-w*.18}! {-w*.4},{w*.02} {w*.4},{w*.02} {w},{-w*.2}! {w*.62},{w*.36} 0,{w*.52} {-w*.62},{w*.36}',
                 'open': f'{-w*.9},{-w*.2}! {-w*.3},{-w*.1} {w*.3},{-w*.1} {w*.9},{-w*.22}! {w*.62},{w*.55} 0,{w*.86} {-w*.6},{w*.55}',
                 'shout': f'{-w*.72},{-w*.5} 0,{-w*.62} {w*.72},{-w*.5} {w*.92},{w*.3} {w*.5},{w*.88} {-w*.5},{w*.88} {-w*.92},{w*.3}',
                 'cry': f'{-w*.5},{-w*.32} 0,{-w*.46} {w*.5},{-w*.32} {w*.86},{w*.46} 0,{w*.3} {-w*.86},{w*.46}',
                 'grit': f'{-w},{-w*.24} 0,{-w*.34} {w},{-w*.24} {w*.92},{w*.3} 0,{w*.38} {-w*.92},{w*.3}'}[kind]
            g = blob(S); p.ink(g, WH if kind in ('grit',) else T, lw, sh=0)
            if kind == 'grit':
                p.line([(-w * .95, w * .02), (0, w * .05), (w * .95, w * .02)], lw * .7, t0=1, t1=1)
                for k in (-.6, -.3, 0, .3, .6): p.line([(w * k, -w * .27), (w * k, w * .3)], lw * .6, t0=1, t1=1)
            else:
                y0 = g.bounds[1]; hh = g.bounds[3] - y0
                if kind != 'cry': p.fill(mv(g, 0, -hh * .72).intersection(g), WH)
                p.fill(ell(0, g.bounds[3] - hh * .06, w * .5, hh * .3).intersection(g), TG)
                if fang:
                    for q in (-1, 1): p.fill(poly((q * w * .56, y0), (q * w * .34, y0), (q * w * .43, y0 + hh * .55)).intersection(g), WH)
            if kind in ('grin', 'open'): 
                for q in (-1, 1): p.line([(q * w * .92, -w * .34), (q * w * 1.12, -w * .16), (q * w * 1.05, 0)], lw * .8, t0=.3, t1=.3)

def tears(p, x, y, s, side=1):
    p.ink(blob(f'{x},{y}! {x+side*s*.5},{y+s*1.1} {x},{y+s*1.7} {x-side*s*.5},{y+s*1.1}'), '#a9e6ff', 1.4, sh=0)

E_ = dict(brow=8, op=1, gaze=(.2, 0), mouth='grin', look=(.35, 0), tilt=0)

# ---------- Sun Wukong ----------
def wk_head(p, brow_=10, op=1, gaze=(.3, 0), m='grin', look=(.35, 0), hat='band', tilt=0, tear=0, moss=0, eyes='gold', r=0, wound=0):
    """Head centred on 0,0; radius about 62."""
    lx, ly = look; X = lx * 11; Y = ly * 8
    with p.at(0, 0, r=r):
        p.face(X * .6, 4, 58)
        for s in (-1, 1):                                   # ears
            e = ell(s * 63 - X * .7, -14, 19, 23); p.ink(e, FUR, 3); p.fill(ell(s * 63 - X * .7 + 1, -11, 11, 15), '#f7a58a')
        if hat == 'crown': feathers(p, X)
        skull = blob('0,-66 32,-60 55,-38 62,-8 78,8! 60,14 72,36! 50,36 50,56! 26,56 0,66 -26,56 -50,56! -50,36 -72,36! -60,14 -78,8! -62,-8 -55,-38 -32,-60')
        p.ink(skull, FUR, 3.4, sh=.26, sd=.1, hi=.45, hd=.045)
        for s in (-1, 1):                                   # cheek fur
            for a, b in ((22, 50), (32, 40), (44, 26)): p.line([(s * (a + 24), b - 18), (s * (a + 22), b + 2)], 2.4, dark(FUR, .4), t0=.2)
        mask = blob(f'{X},{-28+Y}! {X+15},{-42+Y} {X+36},{-37+Y} {X+47},{-14+Y} {X+42},{8+Y} {X+31},{21+Y} {X+34},{38+Y} {X+20},{54+Y} {X},{59+Y} {X-20},{54+Y} {X-34},{38+Y} {X-31},{21+Y} {X-42},{8+Y} {X-47},{-14+Y} {X-36},{-37+Y} {X-15},{-42+Y}')
        mask = mask.intersection(skull.buffer(-3))
        p.ink(mask, FACE, 2, sh=.16, sd=.06)
        for s in (-1, 1):                                   # painted red eye-sweeps
            w = blob(f'{X+s*5},{12+Y}! {X+s*8},{-10+Y} {X+s*22},{-25+Y} {X+s*46},{-34+Y}! {X+s*45},{-10+Y} {X+s*36},{8+Y} {X+s*22},{14+Y}').intersection(mask)
            p.fill(w, '#e2432f'); p.fill(w.difference(mv(w, 0, -5)), '#b8242a')
        for s in (-1, 1):
            big = 1 + .08 * s * lx
            eye(p, X + s * 23, -4 + Y, 14.5 * big, 12.5, s, -14, op, gaze, '#ffb300', '#fff6c9' if eyes == 'gold' else '#fff', lw=2.6)
            brow(p, X + s * 24, -25 + Y - (4 if brow_ < 0 else 0), 18, s, brow_, 8)
        # nose and muzzle
        p.fill(blob(f'{X-9},{14+Y} {X},{9+Y} {X+9},{14+Y} {X+6},{20+Y} {X},{22+Y} {X-6},{20+Y}'), '#c9583f')
        p.fill(ell(X - 4, 17 + Y, 2.2, 1.8), INK); p.fill(ell(X + 4, 17 + Y, 2.2, 1.8), INK)
        for s in (-1, 1): p.line([(X + s * 13, 17 + Y), (X + s * 27, 25 + Y), (X + s * 30, 38 + Y)], 2, dark(FACE, .45), t0=.2)
        mouth(p, X + lx * 2, 37 + Y, 22, m, 3, fang=True)
        if tear:
            for s in (-1, 1): tears(p, X + s * 28, 8 + Y, 9 * tear, s)
        # hair tuft & hats
        if hat in ('none', 'band', 'moss', 'leaf'):
            t = blob('-34,-54! -34,-68 -26,-80! -20,-72 -14,-70! -14,-84 -4,-96! 0,-82 8,-74! 14,-84 24,-88! 20,-76 34,-54! 0,-50'); p.ink(t, FUR, 3, sh=.2, hi=.4)
        if hat == 'band':
            b = tube(f'-60,{-26+Y*.4} {-30+X*.4},{-45+Y*.6} {X*.7},{-48+Y*.6} {30+X*.4},{-45+Y*.6} 60,{-26+Y*.4}', [9, 9, 9]); p.ink(b, GOLD, 2.6, sh=.35, hi=.7)
            for s in (-1, 1):
                c = spiral(X * .8 + s * 9, -55 + Y * .6, 9, 1.1, 90 - s * 90 + 90 * 0, s * 1, r1=2)
                p.line(c, 9, INK, t0=.7, t1=.5); p.line(c, 5, GOLD, t0=.7, t1=.5)
        elif hat == 'crown':
            c = blob('-50,-38! -46,-64 -58,-84! -34,-74 -24,-92! -12,-80 0,-108! 12,-80 24,-92! 34,-74 58,-84! 46,-64 50,-38! 24,-50 0,-53 -24,-50')
            p.ink(c, GOLD, 3.2, sh=.35, sd=.08, hi=.6)
            p.ink(tube('-52,-36 -26,-49 0,-52 26,-49 52,-36', [11, 11]), '#e2432f', 2.4)
            p.ink(ell(X * .4, -70, 10, 12), RED, 2.4, hi=.7); 
            for s in (-1, 1): p.ink(ell(s * 28, -63, 5.5), TEAL, 2, hi=.6)
        if moss:
            for x, y, s_ in ((-34, -58, 20), (0, -70, 24), (30, -60, 19), (-60, 12, 13), (58, 30, 12)):
                g = uni(*[ell(x + math.cos(a) * s_ * .6, y + math.sin(a) * s_ * .4, s_ * .45) for a in np.linspace(0, 6.28, 7)]); p.ink(g, '#6d9a3b', 2.4, sh=.3, hi=.3)
            for x, y, a in ((-20, -78, -8), (6, -88, 6), (24, -76, 14)): p.line([(x, y), (x + a * .5, y - 14), (x + a * 1.5, y - 26)], 4, '#3f7430', t1=.05)

def feathers(p, X=0):
    for s, c in ((-1, 0), (1, 0)):
        q = f'{s*20},-80 {s*40},-150 {s*92},-190 {s*150},-172 {s*176},-120'
        g = tube(q, [4, 11, 13, 10, 3]); p.ink(g, '#e2432f', 3, sh=.3)
        C = curve(q, 8)
        for i in range(5, len(C) - 2, 3): p.fill(ell(*C[i], 5.2, 2.8, math.degrees(math.atan2(*(C[i+1] - C[i-1])[::-1])) + 90), '#ffd65c')
        p.line(C, 1.6, INK)

def fist(p, at, ang, s=1, fill=FUR, w=3, side=1):
    with p.at(at[0], at[1], s, -ang):
        p.ink(blob('-13,-8 -15,8 -11,21 2,25 14,20 16,6 13,-8 0,-12'), fill, w, sh=.25, hi=.3)
        for x in (-5, 2.5, 9.5): p.line([(x, 9), (x + .5, 22)], 2, dark(fill, .6))
        p.ink(blob('-15,2 -17,12 -8,17 5,14 6,7 -4,5'), fill, w * .8, sh=.2)
def palm(p, at, ang, s=1, fill=FUR, w=3, side=1, spread=16, thumb=1):
    with p.at(at[0], at[1], s, -ang, flip=side < 0):
        fs = [tube([(x * .8, 12), fk((x * .8, 14), a, L)], [9.5, 8.5, 7]) for x, a, L in ((-9, -spread * 1.3, 25), (-3, -spread * .4, 30), (4, spread * .4, 29), (10, spread * 1.3, 23))]
        if thumb: fs.append(tube([(-10, 2), (-20, 9), (-25, 19)], [10, 9, 7]))
        p.ink(uni(blob('-12,-8 -15,6 -10,18 0,20 10,18 14,5 11,-8 0,-12'), *fs), fill, w, sh=.22)
def point(p, at, ang, s=1, fill=FUR, w=3, side=1):
    with p.at(at[0], at[1], s, -ang, flip=side < 0):
        p.ink(uni(blob('-12,-8 -14,6 -10,18 2,22 13,17 15,5 12,-8 0,-12'), tube([(-7, 12), (-8, 28), (-8, 42)], [10, 9, 6.5])), fill, w, sh=.22)
        for x in (1, 7.5): p.line([(x, 10), (x, 20)], 2, dark(fill, .6))
HANDS = dict(fist=fist, palm=palm, point=point)

def staff_(p, c, ang, a=170, b=170, w=11, col='#3a1c2b'):
    """Gold-banded cudgel centred on c; ang as limb angles."""
    P, Q = fk(c, ang, a), fk(c, ang + 180, b); L = a + b
    p.ink(tube([P, Q], [w, w]), col, 3, sh=.45, hi=.35, hd=.012)
    for e, o in ((P, ang + 180), (Q, ang)):
        g = tube([e, fk(e, o, min(34, L * .12))], [w * 1.28, w * 1.28]); p.ink(g, GOLD, 2.8, sh=.4, hi=.8, hd=.05)
        q = fk(e, o, min(44, L * .16)); p.ink(tube([q, fk(q, o, 4)], [w * 1.2, w * 1.2]), GOLD, 2)

def boot(p, at, ang, col='#22304f', s=1, trim=GOLD):
    with p.at(at[0], at[1], s, -ang):
        if trim is None:
            p.ink(blob('-13,-30! -13,-8 -16,10 -8,15 20,15 40,13 46,4 34,-3 18,-8 12,-28!'), col, 3, sh=.3, hi=.25, hd=.05)
            for x in (24, 33): p.line([(x, 1), (x + 3, 12)], 2, dark(col, .6))
            return
        g = blob('-14,-34! -15,-6 -16,12! 4,13 30,13 44,4! 38,-6 22,-8 14,-16 13,-34!'); p.ink(g, col, 3, sh=.35, hi=.25, hd=.05)
        p.ink(poly((-17, 9), (42, 7), (42, 14), (-17, 15)), '#fff6e0', 2, sh=.2)
        p.ink(rect(-17, -38, 33, 9, 3), trim, 2.2)

def legs(p, hip, a, L=(62, 62), w=(40, 34, 20), col='#22304f', bootc='#22304f', foot=None, order=(0, 1), gap=15, wrap='#fff1d6', trim=GOLD, bs=1):
    J = []
    for i in order:
        o = (hip[0] + (gap if i else -gap), hip[1]); t, s_ = a[i]; k = fk(o, t, L[0]); f = fk(k, s_, L[1])
        g = tube([o, k, f], w)
        p.ink(g, col if i == order[1] else dark(col, .18), 3, sh=.3, hi=.18, hd=.05)
        if wrap: p.ink(tube([fk(k, s_, L[1] * .45), f], [w[2] * 1.15, w[2]]), wrap, 2.4, sh=.18)
        fa = (foot[i] if foot else (s_ * .55 if s_ < 0 else s_ * .4)); boot(p, fk(f, s_, 14), fa, bootc, bs, trim); J.append((f, fa))
    return J

def arm(p, sh, a, L=(52, 48), sleeve=None, skin=FUR, w=(24, 20, 15), cuff=1.35, hand='fist', bracer=None, hs=.95, side=1, part=.62, wa=None):
    e = fk(sh, a[0], L[0]); h = fk(e, a[1], L[1])
    p.ink(tube([sh, e, h], w), skin, 3, sh=.28, hi=.2, hd=.05)
    if sleeve:
        m = fk(e, a[1], L[1] * part); p.ink(tube([sh, e, m], [w[0] * 1.25, w[1] * 1.3, w[1] * cuff * 1.2]), sleeve, 3, sh=.3, hi=.25, hd=.05)
    if bracer: p.ink(tube([fk(e, a[1], L[1] * .4), fk(e, a[1], L[1] * .96)], [w[2] * 1.45, w[2] * 1.25]), bracer, 2.8, sh=.35, hi=.5)
    hp = fk(h, a[1], 9); HANDS[hand](p, hp, a[1] if wa is None else wa, hs, skin, 3, side); return hp

def tail(p, o, pts, s=1):
    P = [(o[0] + x, o[1] + y) for x, y in pts]; p.ink(tube(P, [13, 13, 12, 14, 7]), FUR, 3, sh=.28, hi=.35, hd=.02)

TIGER = '#f3a53a'
def tiger_skirt(p, w=1, col=TIGER, sway=0):
    g = blob(f'-36,-14! 36,-14! 48,20 {54+sway},58! {38+sway},50 {30+sway},66! {14+sway},54 {2+sway},70! {-12+sway},55 {-26+sway},66! {-36+sway},51 {-52+sway},58! -47,20')
    p.ink(g, col, 3.2, sh=.28, sd=.12)
    for q in ('-44,8 -30,12 -20,8', '-48,28 -32,34 -22,28', '-46,46 -34,48 -28,44', '42,6 28,10 20,6', '46,26 32,32 22,26', '46,46 36,48 30,42', '-6,20 0,30 6,20', '-10,44 0,52 8,42'):
        C = curve(q, 5); p.line(C, 6, INK, t0=.05, t1=.05)

def wukong(p, x, y, s=1, flip=False, r=0, fit='pilgrim', lean=0, la=(-30, 20), ra=(35, 70), ll=(-18, -4), rl=(18, 4), lh='fist', rh='fist', face=None, staff=None, tailp=None, hs=.92, foot=None, back=None, front=None, sway=0, contour=5, halo=None, cape=0, headr=0, legsoff=False, armsback=False, headoff=(0, 0), staffat='r', wa=(None, None), scarf=True):
    """x,y is the hip. Limb angles: 0 down, + forward (right), 180 up."""
    f = dict(hat={'pilgrim': 'band', 'king': 'crown', 'bare': 'none', 'monk': 'none'}.get(fit, 'none')); f.update(face or {})
    with p.at(x, y, s, r, flip), p.contour(contour, halo):
        tunic = {'pilgrim': '#ffc22e', 'king': '#ffc22e', 'bare': FUR, 'monk': '#8fb6c9'}[fit]; trou = {'pilgrim': '#22304f', 'king': '#a51f33', 'bare': FUR, 'monk': '#3f5872'}[fit]
        nk = fk((0, 0), 180 - lean, 100); ux = (math.cos(rad(lean)), math.sin(rad(lean)))
        S1 = (nk[0] - ux[0] * 30 - ux[1] * -8, nk[1] - ux[1] * 30 + 12); S2 = (nk[0] + ux[0] * 26, nk[1] + ux[1] * 26 + 12)
        if cape:
            c = cape if isinstance(cape, str) else '-26,-104! 24,-104! 10,-20 -30,40 -80,96! -96,70 -112,84! -104,40 -70,-30'
            p.ink(blob(c), RED, 3.4, sh=.35, sd=.14, hi=.25, hd=.03)
            for q in ('-10,-90 -30,-20 -70,60', '-22,-90 -60,-20 -96,50'): p.line(q, 3, dark(RED, .45))
        if back: back(p)
        if tailp is not False: tail(p, (-14, 6), tailp or [(0, 0), (-38, 22), (-70, 2), (-78, -40), (-54, -62)])
        A = dict(skin=FUR, sleeve=None if fit == 'bare' else tunic, bracer={'king': GOLD, 'pilgrim': '#22304f'}.get(fit))
        HL = arm(p, S1, la, hand=lh, side=-1, wa=wa[0], **{**A, 'sleeve': A['sleeve'] and dark(tunic, .15)}) if not armsback else None
        if staff and staffat == 'l': staff_(p, HL, *staff); HANDS[lh](p, HL, la[1] if wa[0] is None else wa[0], .95, FUR, 3, -1)
        if not legsoff:
            if fit == 'bare': legs(p, (0, 0), (ll, rl), w=(36, 28, 18), col=FUR, bootc=FUR, foot=foot, wrap=None, trim=None, bs=.9)
            else: legs(p, (0, 0), (ll, rl), col=trou, foot=foot, bootc='#22304f' if fit != 'king' else '#1c1c30')
        with p.at(0, 0, r=lean):                                         # torso
            t = blob('-40,-92 -22,-104 0,-106 22,-104 38,-92 35,-50 34,4! 0,10 -34,4! -36,-50')
            p.ink(t, tunic, 3.2, sh=.3, sd=.13, hi=.25, hd=.04)
            if fit == 'bare':
                b = blob('0,-88 22,-70 24,-34 0,-6 -24,-34 -22,-70'); p.fill(b, FURL)
                g = blob('-34,-12! 34,-12! 44,20 34,46! 22,32 12,52! 0,36 -14,52! -24,32 -38,44! -44,18'); p.ink(g, '#5d9440', 3, sh=.35, hi=.3)
                for a in (-26, -9, 9, 26): p.line([(a, -6), (a * 1.1, 34)], 2.4, '#2f5a2b')
            else:
                p.fill(poly((-10, -106), (14, -106), (34, -52), (4, -46)).intersection(t), '#fffaf0' if fit != 'king' else GOLD)
                p.line('-14,-105 2,-60 6,-8', 3.4); p.line('16,-105 6,-74 2,-60', 3)
                if fit == 'king':                                        # gold scale mail
                    m = blob('-36,-86! 34,-86! 36,-40 34,-8! 0,0 -34,-8! -38,-40'); p.ink(m, GOLD, 3, sh=.35, sd=.12, hi=.5, hd=.04)
                    for j in range(5):
                        for i in range(-3, 4):
                            c = arc(i * 12 + (6 if j % 2 else 0), -80 + j * 15, 7, 10, 170, 7); 
                            if m.buffer(-3).contains(Point(*c[3])): p.line(c, 2.2, dark(GOLD, .5), t0=.6, t1=.6)
                    p.ink(ell(-2, -56, 13), '#e2432f', 2.6, hi=.6)
                    for q in (-1, 1): p.ink(blob(f'{q*24},-98 {q*46},-94 {q*54},-74 {q*38},-70 {q*24},-80'), GOLD, 3, sh=.35, hi=.6)
                    g = blob('-36,-10! 36,-10! 50,26 46,54! 0,44 -46,54! -50,26'); p.ink(g, GOLD, 3, sh=.3)
                    for j in (8, 22, 36): p.line([(-46 - j * .1, j), (0, j - 8), (46 + j * .1, j)], 2.6, dark(GOLD, .5), t0=.6, t1=.6)
                elif fit == 'monk':
                    p.ink(blob(f'-35,-8! 35,-8! {48+sway},50 {44+sway},74! 0,68 {-44+sway},74! {-48+sway},50'), tunic, 3, sh=.3)
                    p.line('4,-4 8,34 4,68', 3)
                else: tiger_skirt(p, sway=sway)
                p.ink(tube([(-37, -6), (0, 0), (37, -6)], [15, 15]), '#e2432f' if fit != 'monk' else '#fff1d6', 3, sh=.3, hi=.3)
                if fit == 'pilgrim': p.ink(blob('-4,-4! 10,-4! 16,30 22,54! 8,50 2,56! 2,24'), '#e2432f', 2.6, sh=.3); 
        h0 = fk(nk, 180 - lean - f.get('tilt', 0), 48)
        if fit in ('pilgrim', 'king') and scarf:
            p.ink(blob(f'{nk[0]-30},{nk[1]+2} {nk[0]},{nk[1]-12} {nk[0]+30},{nk[1]+2} {nk[0]+24},{nk[1]+18} {nk[0]},{nk[1]+24} {nk[0]-26},{nk[1]+18}'), '#e2432f', 3, sh=.3, hi=.3)
        with p.at(h0[0] + headoff[0], h0[1] + headoff[1], hs): 
            f.pop('tilt', None); wk_head(p, r=headr + lean * .4, **f)
        if front: front(p)
        L = (52, 48); e = fk(S2, ra[0], L[0]); hh = fk(fk(e, ra[1], L[1]), ra[1], 9)
        if staff and staffat == 'r': staff_(p, hh, *staff)
        HR = arm(p, S2, ra, hand=rh, side=1, wa=wa[1], **A)
    return HL, HR

# ---------- people ----------
SKIN = '#ffd9b3'
def ears_long(p, col, X, y=2, L=1.0):
    for s in (-1, 1): p.ink(blob(f'{s*40-X*.6},{y-14} {s*54-X*.6},{y-16} {s*55-X*.6},{y+6} {s*50-X*.6},{y+22*L} {s*44-X*.6},{y+20*L} {s*40-X*.6},{y+6}'), col, 2.6, sh=.2)

def hum(p, skin=SKIN, look=(.35, 0), brow_=0, op=.8, gaze=(.2, 0), m='smile', iris='#5b3520', fem=0, hair=None, back=None, hat=None, beard=None,
        browc=INK, browth=5, ear=1.0, blush=0, lip=None, urna=None, old=0, tear=0, r=0, lash=0, shape=None, eyew=11, eyeh=9, closed='down', shadow=.18):
    """Generic human head, centred, about 110 high."""
    lx, ly = look; X = lx * 11; Y = ly * 7
    with p.at(0, 0, r=r):
        p.face(X * .5, 2, 50)
        if back: back(p, X, Y)
        ears_long(p, skin, X, 2, ear)
        f = blob(shape or ('0,-56 31,-49 44,-24 42,6 31,32 13,50 0,54 -13,50 -31,32 -42,6 -44,-24 -31,-49' if fem else '0,-56 32,-50 46,-24 45,8 37,33 18,51 0,55 -18,51 -37,33 -45,8 -46,-24 -32,-50'))
        p.ink(f, skin, 3.2, sh=shadow, sd=.09, hi=.3, hd=.035)
        if blush:
            for s in (-1, 1): p.fill(ell(X + s * 27, 19 + Y, 9, 5.5).intersection(f), '#ff8f7a', .5 * blush)
        for s in (-1, 1):
            eye(p, X + s * 19, 0 + Y, eyew * (1 + .08 * s * lx), eyeh, s, -6 if fem else -3, op, gaze, iris, '#fff', lw=2.3, lash=lash if s else 0, closed=closed)
            brow(p, X + s * 20, -17 + Y - (2 if fem else 0), 13, s, brow_, browth, browc)
        p.line([(X + lx * 5 + 1, 3 + Y), (X + lx * 5 + 7, 16 + Y), (X + lx * 5 - 1, 19 + Y)], 2.4, dark(skin, .5), t0=.2, t1=.3)
        mouth(p, X + lx * 2, 33 + Y, 11 if fem else 14, m, 2.6)
        if lip and m in ('smile', 'smirk', 'flat', 'frown'): p.ink(blob(f'{X-7+lx*2},{33+Y}! {X-3+lx*2},{30+Y} {X+lx*2},{32+Y} {X+3+lx*2},{30+Y} {X+7+lx*2},{33+Y}! {X+lx*2},{39+Y}'), lip, 1.4, sh=.2)
        if urna: p.ink(ell(X, -28 + Y, 3.6), urna, 1.4, sh=0)
        if old:
            for s in (-1, 1):
                p.line([(X + s * 13, 18 + Y), (X + s * 23, 27 + Y), (X + s * 22, 38 + Y)], 1.8, dark(skin, .5)); p.line([(X + s * 32, -2 + Y), (X + s * 39, 4 + Y)], 1.8, dark(skin, .5)); p.line([(X + s * 14, 9 + Y), (X + s * 26, 11 + Y)], 1.6, dark(skin, .45))
            for k in (-34, -40): p.line([(X - 16, k + Y), (X, k - 2 + Y), (X + 16, k + Y)], 1.7, dark(skin, .45))
        if tear:
            for s in (-1, 1): tears(p, X + s * 22, 8 + Y, 8 * tear, s)
        if beard: beard(p, X, Y)
        if hair: hair(p, X, Y)
        if hat: hat(p, X, Y)

def lotus_hat(p, X, Y):
    """The five-panel ritual crown."""
    for s in (-1, 1): p.ink(blob(f'{s*44},-34! {s*54},-26 {s*60},20 {s*56},58! {s*46},56! {s*48},10'), '#e2432f', 2.6, sh=.3); 
    for x, h, w in ((-38, -88, 13), (38, -88, 13), (-20, -102, 15), (20, -102, 15), (0, -114, 17)):
        x += X * .5; g = blob(f'{x-w},-40! {x-w*1.05},{h*.72} {x},{h}! {x+w*1.05},{h*.72} {x+w},-40!'); p.ink(g, '#e2432f', 3, sh=.3, sd=.14)
        p.fill(blob(f'{x-w*.55},-46! {x-w*.6},{h*.72} {x},{h*.88}! {x+w*.6},{h*.72} {x+w*.55},-46!'), GOLD); p.fill(ell(x, h * .68, w * .28, w * .34), '#e2432f')
    p.ink(tube(f'-50,-32 {-26+X*.4},-43 {X*.6},-46 {26+X*.4},-43 50,-32', [12, 12]), GOLD, 2.8, sh=.35, hi=.7)
def monk_hair(p, X, Y):
    for x in (-10, 0, 10):
        for y in (-46, -40): p.fill(ell(x + X * .8, y, 1.7), '#c08a62')

def tang(p, hat=True, **k):
    d = dict(brow_=0, op=.75, m='smile', iris='#4a3226', browth=4.5, ear=1.25, blush=.5, look=(.35, .05)); d.update(k)
    hum(p, '#ffe0c2', hat=lotus_hat if hat else monk_hair, **d)

def curls(p, X, Y):
    g = blob('-48,-18! -52,-46 -34,-66 0,-72 34,-66 52,-46 48,-18! 34,-36 0,-42 -34,-36'); bun = blob('-22,-62 -24,-84 0,-98 24,-84 22,-62')
    p.ink(bun, '#27407a', 3, sh=.3); p.ink(g, '#27407a', 3, sh=.3)
    for j, y in enumerate(range(-94, -16, 10)):
        for i in range(-6, 7):
            q = Point(i * 10 + (5 if j % 2 else 0), y)
            if uni(g, bun).buffer(-4).contains(q): p.line(spiral(q.x, q.y, 4, 1.1), 1.8, '#0e1c40', t0=.6)
    p.ink(ell(0, -72, 6), '#e2432f', 2, hi=.6)
def buddha_head(p, **k):
    d = dict(brow_=-3, op=.42, m='smile', browth=4, ear=2.1, urna='#e2432f', look=(0, .1), gaze=(0, .4), iris='#5b3520', eyew=13, browc='#8a4a10', lip='#d9602f'); d.update(k)
    hum(p, '#ffcf52', hair=curls, shadow=.22, **d)

def veil(p, X, Y):
    p.ink(blob('-46,-20! -50,-52 -26,-74 0,-80 26,-74 50,-52 46,-20! 30,-40 0,-48 -30,-40'), '#20203a', 3, sh=.2)
    c = blob(f'-30,-46! -34,-66 -22,-84! -14,-72 0,-100! 14,-72 22,-84! 34,-66 30,-46! 0,-54'); p.ink(c, GOLD, 2.8, sh=.3, hi=.7); p.ink(ell(0, -68, 6), '#7fd6c8', 2, hi=.6)
def veil_back(p, X, Y):
    p.ink(blob('0,-104 34,-94 60,-56 62,0 74,60 88,120! -88,120! -74,60 -62,0 -60,-56 -34,-94'), '#ffffff', 3.4, sh=.14, shc='#bcd4ec', sd=.1)
    p.fill(blob('0,-84 44,-60 50,0 52,70 -52,70 -50,0 -44,-60'), '#20203a')
def guanyin_head(p, **k):
    d = dict(brow_=-6, op=.5, m='smile', fem=1, browth=3.4, ear=1.7, urna='#e2432f', look=(.15, .1), lip='#e0474c', blush=.6, lash=0, iris='#4a3226'); d.update(k)
    hum(p, '#fff0e2', back=veil_back, hair=veil, **d)

def bead_crown(p, X, Y):
    p.ink(blob('-44,-26! -46,-60 -20,-74 20,-74 46,-60 44,-26! 0,-42'), INK, 3); p.ink(rect(-30, -82, 60, 20, 3), GOLD, 3, sh=.3)
    p.ink(poly((-62, -92), (62, -92), (70, -78), (-70, -78)), '#22304f', 3.2, sh=.3, hi=.4)
    for i in range(7):
        x = -57 + i * 19
        for j in range(4): p.ink(ell(x, -70 + j * 9.5 + (3 if i in (0, 6) else 0), 3.4), ('#e2432f', '#ffe9a8', '#39a99b', '#ffe9a8')[j], 1.2, sh=0)
def beard_black(p, X, Y, c=INK, L=1.0, w=1.0):
    p.ink(blob(f'{X-15*w},{40+Y}! {X},{46+Y} {X+15*w},{40+Y}! {X+12*w},{70*L+Y} {X+2},{104*L+Y}! {X-11*w},{72*L+Y}'), c, 2.4, sh=.2)
    for s in (-1, 1): p.line([(X + s * 2, 25 + Y), (X + s * 13, 27 + Y), (X + s * 24, 38 + Y), (X + s * 25, 54 + Y)], 5.5, c, t0=.5, t1=.05)
def beard_white(p, X, Y, L=1.0):
    WHT = '#fbfbff'
    p.ink(blob(f'{X-38},{16+Y}! {X-22},{36+Y} {X-14},{41+Y}! {X},{45+Y} {X+14},{41+Y}! {X+22},{36+Y} {X+38},{16+Y}! {X+36},{70*L+Y} {X+14},{118*L+Y} {X},{140*L+Y}! {X-16},{116*L+Y} {X-37},{70*L+Y}'), WHT, 3, sh=.16, shc='#b9c3df', sd=.2)
    for x in (-14, 0, 14): p.line([(X + x, 56 + Y), (X + x * .8, 84 * L + Y), (X + x * .3, 116 * L + Y)], 2, '#9aa6c8')
    for s in (-1, 1): p.ink(blob(f'{X},{24+Y}! {X+s*14},{22+Y} {X+s*30},{34+Y} {X+s*36},{54+Y}! {X+s*20},{44+Y} {X+s*6},{32+Y}'), WHT, 2.2, sh=0)
def topknot(col, pin=GOLD, bald=0):
    def f(p, X, Y):
        p.ink(ell(0, -76, 17, 16), col, 3, sh=.2)
        if not bald: p.ink(blob('-47,-10! -50,-44 -28,-64 0,-68 28,-64 50,-44 47,-10! 36,-34 0,-46 -36,-34'), col, 3, sh=.2, hi=.2)
        p.ink(rect(-15, -68, 30, 9, 3), pin, 2.4, sh=.3)
        p.line([(-30, -76), (30, -80)], 5, INK, t0=1, t1=1); p.line([(-29, -76), (29, -80)], 2.6, pin, t0=1, t1=1)
    return f
def brows_white(p, X, Y):
    for s in (-1, 1): p.ink(blob(f'{X+s*8},{-17+Y}! {X+s*20},{-25+Y} {X+s*38},{-20+Y} {X+s*46},{8+Y}! {X+s*34},{-10+Y} {X+s*18},{-14+Y}'), '#fbfbff', 2, sh=0)
def sage_head(p, col='#fbfbff', skin='#ffd2a6', bald=1, L=1.0, **k):
    d = dict(brow_=-6, op=.55, m='smile', old=1, ear=1.3, look=(.3, .1)); d.update(k)
    hum(p, skin, hair=lambda p, X, Y: (topknot(col, bald=bald)(p, X, Y), brows_white(p, X, Y)), beard=lambda p, X, Y: beard_white(p, X, Y, L), browth=.1, **d)
def emperor_head(p, **k):
    d = dict(brow_=4, op=.75, m='flat', look=(.25, 0)); d.update(k); hum(p, '#ffd9b3', hat=bead_crown, beard=beard_black, **d)
def tang_emperor(p, **k):
    def hat(p, X, Y):
        for s in (-1, 1): p.ink(blob(f'{s*40},-52! {s*80},-60 {s*104},-50! {s*80},-44 {s*40},-42!'), INK, 2.6)
        p.ink(blob('-48,-30! -50,-60 -30,-66! -30,-92 0,-100 30,-92 30,-66! 50,-60 48,-30! 0,-44'), '#1d2036', 3.2, hi=.35); p.ink(ell(X * .3, -52, 7), GOLD, 2.2, hi=.6)
    d = dict(brow_=0, op=.8, m='smile', look=(.25, 0)); d.update(k); hum(p, '#ffd0a0', hat=hat, beard=beard_black, **d)

def maiden_hair(col='#20182e', pin='#ff7f9e', loops=1):
    def f(p, X, Y):
        if loops:
            for s in (-1, 1):
                a = uni(ell(s * 20, -84, 19, 24, s * 24)).difference(ell(s * 21, -86, 8, 12, s * 24)); p.ink(a, col, 3, hi=.25)
        p.ink(blob(f'-47,14! -54,-26 -38,-62 0,-72 38,-62 54,-26 47,14! 42,-18 {26+X},-36 {X+4},-46! {X-26},-36 -42,-18'), col, 3, hi=.28, hd=.05)
        for s in (-1, 1): p.line([(s * 46, 8), (s * 50, 40), (s * 44, 70)], 7, col, t0=.8, t1=.05)
        for k in range(5): p.ink(ell(-32 + 7.5 * math.cos(k * 1.257), -50 + 7.5 * math.sin(k * 1.257), 5.5), pin, 1.8, sh=.15)
        p.ink(ell(-32, -50, 4), GOLD, 1.4)
    return f
def maiden_back(col):
    return lambda p, X, Y: p.ink(blob('0,-66 44,-50 56,0 58,70 46,120! -46,120! -58,70 -56,0 -44,-50'), col, 3.2, hi=.15)
def bone_maiden(p, **k):
    d = dict(brow_=-4, op=.85, m='smile', look=(.35, .05), blush=.9, lip='#d8322b', lash=1, iris='#7a2f8f'); d.update(k)
    hum(p, '#fff1ea', fem=1, browth=3.2, hair=maiden_hair(), back=maiden_back('#20182e'), eyeh=10, **d)
def fan_princess(p, **k):
    def h(p, X, Y):
        maiden_hair('#3a1420', '#ffd23c', 0)(p, X, Y)
        p.ink(blob('-20,-60! -30,-86 -10,-110 14,-106 28,-84 20,-60!'), '#3a1420', 3, hi=.3)
        for s in (-1, 1): p.ink(blob(f'{s*16},-66! {s*46},-92 {s*76},-88! {s*58},-76 {s*40},-60!'), GOLD, 2.6, hi=.6); 
        p.ink(ell(0, -66, 9), RED, 2.2, hi=.6)
    d = dict(brow_=16, op=.8, m='frown', look=(.3, 0), lip='#c2182b', lash=1, iris='#1f8f8a', blush=.5); d.update(k)
    hum(p, '#ffe3cc', fem=1, browth=5, hair=h, back=maiden_back('#3a1420'), eyeh=10, **d)
def old_woman(p, **k):
    def h(p, X, Y):
        p.ink(ell(0, -72, 20, 17), '#dcdce6', 3, sh=.2); p.ink(blob('-47,4! -52,-34 -30,-62 0,-66 30,-62 52,-34 47,4! 36,-28 0,-42 -36,-28'), '#dcdce6', 3, sh=.2)
        p.line([(-28, -78), (28, -68)], 4, '#7a4a2a', t0=1, t1=1)
    d = dict(brow_=-14, op=.6, m='frown', old=1, look=(.35, .1)); d.update(k); hum(p, '#eec59c', hair=h, browc='#9a9aa8', **d)
def ferryman(p, **k):
    def h(p, X, Y): p.ink(blob('-88,-24! -40,-52 0,-104! 40,-52 88,-24! 40,-32 0,-36 -40,-32'), '#e8c25e', 3.2, sh=.3, sd=.12); p.lines(['0,-100 -20,-60 -56,-32', '0,-100 0,-60 -6,-36', '0,-100 22,-62 50,-32'], 2.4, dark('#e8c25e', .5))
    d = dict(op=.4, m='smile', look=(.2, .1), brow_=-4, ear=1.8, urna='#e2432f'); d.update(k); hum(p, '#ffce86', hat=h, **d)

def skull(p, x=0, y=0, s=1, r=0, glow='#ff4d6d', col='#fbf4df', jaw=8, hair=0):
    with p.at(x, y, s, r):
        p.face(0, 0, 48)
        if hair: p.ink(blob('0,-74 44,-62 66,-10 80,50 60,120! 50,60 0,20 -50,60 -66,126! -82,50 -66,-10 -44,-62'), '#20182e', 3)
        p.ink(blob(f'-30,30! 30,30! 27,{50+jaw} 0,{58+jaw} -27,{50+jaw}'), col, 3, sh=.25)
        p.ink(blob('0,-60 34,-54 50,-24 46,4 34,20 30,38! -30,38! -34,20 -46,4 -50,-24 -34,-54'), col, 3.4, sh=.22, sd=.1)
        for q in (-1, 1):
            e = blob(f'{q*8},-2 {q*14},-20 {q*32},-20 {q*36},-2 {q*24},10'); p.fill(e, INK)
            if glow: p.fill(ell(q * 22, -5, 7), glow); p.fill(ell(q * 22, -6, 3), '#fff')
        p.fill(blob('0,6! 7,20 -7,20'), INK)
        for x_ in range(-24, 25, 8): p.line([(x_, 29), (x_, 40)], 2.2, INK, t0=1, t1=1); 
        for x_ in range(-20, 21, 8): p.line([(x_, 34 + jaw), (x_, 43 + jaw)], 2.2, INK, t0=1, t1=1)

# ---------- robes ----------
def pray(p, at, skin, s=1):
    with p.at(at[0], at[1], s): p.ink(blob('-9,18! -11,-6 -6,-28 1,-38 7,-28 11,-6 10,18!'), skin, 2.8, sh=.2); p.line([(1, -34), (1, 14)], 2, dark(skin, .5))
def sleeve(p, sh, a, L, col, wide=58, skin=SKIN, hand='palm', trim=None, w0=30, side=1, wa=None, hs=.72):
    e = fk(sh, a[0], L[0]); h = fk(e, a[1], L[1]); hp = fk(h, a[1], 4)
    if hand: HANDS[hand](p, hp, a[1] if wa is None else wa, hs, skin, 3, side)
    dx, dy = math.sin(rad(a[1])), math.cos(rad(a[1])); nx, ny = -dy, dx
    drop = wide * (.35 + .65 * abs(dx)); q = 1 if ny * 1 > 0 else -1
    top = (h[0] - nx * q * 12, h[1] - ny * q * 12); bot = (h[0] + nx * q * 14 - dx * 6, h[1] + ny * q * 14 + drop)
    arm_ = tube([sh, e, h], [w0 * 1.15, w0 * 1.1, w0 * .95])
    bag = blob([e, top, (h[0] + dx * 4, h[1] + dy * 4), bot, ((e[0] + h[0]) / 2, (e[1] + h[1]) / 2 + drop * .72)])
    g = uni(arm_, bag); p.ink(g, col, 3, sh=.28, sd=.16, hi=.2, hd=.04)
    if trim:
        t = tube([top, (h[0] + dx * 5, h[1] + dy * 5), bot], [8, 9, 9]).intersection(g.buffer(1)); p.ink(t, trim, 2)
    p.line([e, ((e[0] + h[0]) / 2, (e[1] + h[1]) / 2 + drop * .4)], 2.4, dark(col, .5))
    return hp

def robed(p, x, y, s=1, flip=False, r=0, head=None, robe='#fff', inner='#fff', trim=None, belt=None, la=(-20, 30), ra=(25, 60), lh='palm', rh='palm', skin=SKIN,
          pose='stand', lean=0, kasaya=None, hs=.92, back=None, front=None, wide=54, contour=5, halo=None, headr=0, prayer=False, holdl=None, holdr=None, sway=0, folds=3, scarf=None, hem=None, wa=(None, None), staffat='r'):
    """Figure in a long robe; x,y is the hip, floor is y+165."""
    with p.at(x, y, s, r, flip), p.contour(contour, halo):
        nk = fk((0, 0), 180 - lean, 98); ux = (math.cos(rad(lean)), math.sin(rad(lean)))
        S1 = (nk[0] - ux[0] * 30, nk[1] - ux[1] * 30 + 14); S2 = (nk[0] + ux[0] * 28, nk[1] + ux[1] * 28 + 14)
        if back: back(p, nk)
        L = (50, 46)
        if prayer: la, ra = (24, 118), (-10, 92) if False else (18, 104)
        if holdl: holdl(p, fk(fk(fk(S1, la[0], L[0]), la[1], L[1]), la[1], 4))
        if lh is not None or prayer: sleeve(p, S1, la, L, dark(robe, .14), wide, skin, None if prayer else lh, trim, side=-1, wa=wa[0])
        hc = hem or robe
        if pose == 'stand':
            if skin: 
                for q in (-1, 1): p.ink(blob(f'{q*18-10+sway},156 {q*18+18+sway},156 {q*18+24+sway},170 {q*18-12+sway},170'), INK, 2)
            g = blob(f'-34,-10! 34,-10! {46+sway*.4},50 {60+sway},150! {44+sway},158 {30+sway},150! {10+sway},162 {-10+sway},152! {-30+sway},160 {-60+sway},150! {-46+sway*.4},50')
            p.ink(g, hc, 3.2, sh=.26, sd=.13, hi=.2, hd=.03)
            for i in range(folds): 
                k = (i + .5) / folds * 2 - 1; p.line([(k * 24, 4), (k * 32 + sway * .4, 70), (k * 46 + sway, 142)], 3, dark(hc, .45))
            if trim: p.line([(-58 + sway, 146), (-30 + sway, 155), (-10 + sway, 147), (10 + sway, 157), (30 + sway, 145), (58 + sway, 146)], 5, trim, t0=1, t1=1)
        elif pose == 'lotus':
            g = blob('-36,-14! 36,-14! 70,20 118,40 124,62 80,76 0,80 -80,76 -124,62 -118,40 -70,20'); p.ink(g, hc, 3.4, sh=.28, sd=.12, hi=.2, hd=.03)
            for q in ('-28,10 -60,44 -108,52', '28,10 60,44 108,52', '-90,68 -20,44 60,66', '-40,72 10,56 96,64'): p.line(q, 3.2, dark(hc, .45))
        elif pose == 'ride':
            g = blob('-36,-12! 34,-12! 62,20 60,60 50,104! 26,112! 10,60 -10,50 -52,44 -50,10'); p.ink(g, hc, 3.2, sh=.28, sd=.13)
            for q in ('10,8 40,40 40,98', '-10,6 14,40 28,90'): p.line(q, 3, dark(hc, .45))
            boot(p, (40, 122), 12, '#22304f', .85)
        elif pose == 'kneel':
            g = blob('-34,-10! 34,-10! 74,30 86,66 60,76 -70,78 -96,64 -60,24'); p.ink(g, hc, 3.2, sh=.28, sd=.13)
            for q in ('10,8 40,40 50,68', '-10,8 -40,40 -70,66'): p.line(q, 3, dark(hc, .45))
        with p.at(0, 0, r=lean):
            t = blob('-42,-88 -24,-102 0,-104 24,-102 42,-88 38,-40 37,6! 0,14 -37,6! -38,-40'); p.ink(t, robe, 3.2, sh=.26, sd=.13, hi=.22, hd=.04)
            p.fill(poly((-15, -104), (17, -104), (5, -62)).intersection(t), inner)
            p.line('-17,-104 4,-60 26,-20', 4 if not trim else 7, trim or INK, t0=1, t1=.5); p.line('19,-104 12,-80 4,-62', 4 if not trim else 7, trim or INK, t0=1, t1=.8)
            if belt: p.ink(tube([(-39, -4), (0, 3), (39, -4)], [15, 15]), belt, 3, sh=.3, hi=.3)
            if kasaya:
                k = blob('-44,-92! -26,-106 -12,-104! 6,-50 42,-14! 42,22! 0,20 -40,10! -41,-40').intersection(t.buffer(6)); p.ink(k, kasaya, 3, sh=.3, sd=.12, hi=.25, hd=.03)
                for q in ('-30,-102 -12,-46 40,4', '-43,-72 -26,-26 10,16', '-38,-54 -4,-58', '-36,-22 24,-30', '-12,14 4,-28'): p.line(q, 4, GOLD, t0=1, t1=1)
                p.ink(ell(-14, -84, 7), GOLD, 2.4, hi=.7)
        if scarf: p.ink(blob(f'{nk[0]-28},{nk[1]+4} {nk[0]},{nk[1]-10} {nk[0]+28},{nk[1]+4} {nk[0]+20},{nk[1]+18} {nk[0]},{nk[1]+22} {nk[0]-22},{nk[1]+18}'), scarf, 3, sh=.3)
        p.ink(tube([nk, fk(nk, 180 - lean, 16)], [22, 22]), skin, 2.6, sh=.35)
        h0 = fk(nk, 180 - lean - headr * .3, 47)
        with p.at(h0[0], h0[1], hs, headr): head(p)
        if front: front(p, nk)
        hh = fk(fk(fk(S2, ra[0], L[0]), ra[1], L[1]), ra[1], 4)
        if holdr: holdr(p, hh)
        HR = None
        if prayer: sleeve(p, S2, (-6, 60) if False else (12, -80), (46, 34), robe, wide * .9, skin, None, trim, side=1); pray(p, (nk[0] + 4, nk[1] + 44), skin, 1.05)
        elif rh is not None: HR = sleeve(p, S2, ra, L, robe, wide, skin, rh, trim, side=1, wa=wa[1])
    return HR

def ring_staff(p, h, ang=0, up=250, dn=120, s=1):
    """Nine-ringed pilgrim's staff through hand h."""
    P, Q = fk(h, 180 + ang, up), fk(h, ang, dn); p.ink(tube([P, Q], [7, 7]), '#8a4b2a', 2.8, sh=.35)
    with p.at(P[0], P[1], s, -ang):
        o = blob('0,-52! 20,-34 24,-14 10,2 0,6 -10,2 -24,-14 -20,-34').difference(blob('0,-36! 11,-26 13,-14 5,-5 0,-3 -5,-5 -13,-14 -11,-26')); p.ink(o, GOLD, 2.8, sh=.3, hi=.7)
        for q in (-1, 1):
            for y in (-16, -4): p.line(arc(q * 26, y + 6, 8, 0, 360), 4.4, INK, t0=1, t1=1); p.line(arc(q * 26, y + 6, 8, 0, 360), 2.2, GOLD, t0=1, t1=1)

ROBE = '#fff3dc'; KAS = '#e2392f'
def sanzang(p, x, y, s=1, flip=False, hat=True, staff=True, face=None, **k):
    d = dict(robe='#fff3dc', inner='#ffffff', kasaya=KAS, skin='#ffe0c2', hem='#fff3dc', la=(-14, 24), ra=(38, 96), rh='fist', lh='palm', trim=None, folds=4)
    if staff: d['holdr'] = lambda p, h: ring_staff(p, h, 0, 190, 200)
    d.update(k); fc = face or {}
    return robed(p, x, y, s, flip, head=lambda q: tang(q, hat, **fc), **d)

# ---------- Zhu Bajie ----------
PIGC = '#f4a9a0'
def pig_head(p, look=(.35, 0), brow_=0, op=.8, gaze=(.2, 0), m='open', r=0, tear=0, hat=1, ears=(0, 0), sweat=0):
    lx, ly = look; X = lx * 13; Y = ly * 8
    with p.at(0, 0, r=r):
        p.face(X * .6, 4, 58)
        for s in (-1, 1):
            e = ears[0 if s < 0 else 1]
            g = blob(f'{s*34},-46! {s*62},-66 {s*98},-46 {s*104},-2 {s*84},36! {s*72},4 {s*50},-14!')
            g = rot(g, s * e, (s * 40, -40)); p.ink(g, PIGC, 3.2, sh=.25); q = rot(blob(f'{s*52},-46 {s*78},-48 {s*92},-22 {s*85},16! {s*74},-8 {s*54},-24'), s * e, (s * 40, -40)); p.fill(q, '#d9757c')
        h = blob('0,-62 36,-56 60,-28 66,8 56,42 28,60 0,64 -28,60 -56,42 -66,8 -60,-28 -36,-56'); p.ink(h, PIGC, 3.4, sh=.22, sd=.1, hi=.35, hd=.04)
        for s in (-1, 1): p.fill(ell(X + s * 42, 22 + Y, 12, 8).intersection(h), '#f07f80', .7)
        for s in (-1, 1):
            eye(p, X + s * 25, -14 + Y, 10.5, 9.5, s, 0, op, gaze, '#4a2a1c', '#fff', lw=2.4); brow(p, X + s * 27, -33 + Y, 15, s, brow_, 8, '#3b2430')
            p.line([(X + s * 14, -3 + Y), (X + s * 24, 0 + Y), (X + s * 34, -4 + Y)], 1.8, dark(PIGC, .4))
        mouth(p, X * 1.1, 42 + Y, 24, m, 3)
        for s in (-1, 1): p.ink(blob(f'{X*1.1+s*25},{42+Y}! {X*1.1+s*33},{30+Y} {X*1.1+s*31},{20+Y}! {X*1.1+s*22},{32+Y}'), '#fffbe8', 2, sh=0)
        S = blob(f'{X*1.5-28},{12+Y*1.4} {X*1.5-20},{-6+Y*1.4} {X*1.5},{-10+Y*1.4} {X*1.5+20},{-6+Y*1.4} {X*1.5+28},{12+Y*1.4} {X*1.5+20},{28+Y*1.4} {X*1.5},{32+Y*1.4} {X*1.5-20},{28+Y*1.4}')
        p.ink(S, '#ee8b8b', 3.2, sh=.25, sd=.12, hi=.5, hd=.07)
        for s in (-1, 1): p.fill(ell(X * 1.5 + s * 9.5, 11 + Y * 1.4, 5, 8), '#5e1f33')
        for y in (-13, -19): p.line([(X * 1.3 - 14, y + Y), (X * 1.3, y - 3 + Y), (X * 1.3 + 14, y + Y)], 2, dark(PIGC, .4))
        if hat:
            c = blob('-54,-34! -56,-62 -34,-84 0,-90 34,-84 56,-62 54,-34! 26,-50 0,-53 -26,-50'); p.ink(c, '#2b2f55', 3.2, sh=.3, hi=.3, hd=.05)
            p.ink(tube('-55,-35 -26,-50 0,-53 26,-50 55,-35', [10, 10]), GOLD, 2.6, sh=.3, hi=.6)
        if tear:
            for s in (-1, 1): tears(p, X + s * 30, -4 + Y, 9 * tear, s)
        if sweat: tears(p, 50, -50, 9); tears(p, -56, -40, 8)

def rake(p, c, ang, a=170, b=110):
    P, Q = fk(c, ang, a), fk(c, ang + 180, b); p.ink(tube([P, Q], [9, 9]), '#7a4326', 3, sh=.4)
    with p.at(P[0], P[1], 1, 180 - ang):
        for i in range(9):
            x = -48 + i * 12; p.ink(poly((x - 4, 0), (x + 4, 0), (x, 34)), '#dfe6ee', 2.2, sh=.3)
        p.ink(rect(-55, -9, 110, 15, 5), GOLD, 2.8, sh=.35, hi=.7)
def pig(p, x, y, s=1, flip=False, r=0, lean=0, la=(-35, 20), ra=(40, 60), ll=(-12, -4), rl=(14, 4), lh='fist', rh='fist', face=None, rk=None, hs=1.0, contour=5, halo=None, foot=None, back=None, wa=(None, None), headr=0, load=False, rkat='r', front=None):
    with p.at(x, y, s, r, flip), p.contour(contour, halo):
        BLU = '#33406f'
        nk = fk((0, -6), 180 - lean, 96); S1 = (nk[0] - 46, nk[1] + 26); S2 = (nk[0] + 42, nk[1] + 26)
        if back: back(p)
        if load: pole_load(p, (nk[0] + 6, nk[1] + 12))
        HL = arm(p, S1, la, hand=lh, side=-1, skin=PIGC, sleeve=dark(BLU, .15), w=(30, 25, 19), hs=1.08, wa=wa[0])
        if rk and rkat == 'l': rake(p, HL, *rk); HANDS[lh](p, HL, la[1], 1.08, PIGC, 3, -1)
        legs(p, (0, 22), (ll, rl), L=(50, 52), w=(52, 42, 25), col='#6a4a7a', bootc='#2b2f55', gap=24, foot=foot, bs=1.1)
        with p.at(0, 0, r=lean):
            t = blob('-50,-86 -26,-104 0,-106 26,-104 50,-86 66,-40 68,4 48,38 0,48 -48,38 -68,4 -66,-40'); p.ink(t, BLU, 3.4, sh=.28, sd=.12, hi=.25, hd=.035)
            b = blob('4,-88 26,-70 44,-30 42,12 20,34 -6,32 -28,12 -30,-30 -14,-70'); p.ink(b, PIGC, 3, sh=.2, sd=.1, hi=.4, hd=.05)
            p.line([(6, 10), (9, 14), (6, 18)], 3); p.line([(-16, -48), (0, -40), (12, -46)], 2.4, dark(PIGC, .4)); p.line([(12, -46), (22, -40), (34, -48)], 2.4, dark(PIGC, .4))
            g = blob('-66,18! 0,38 66,18! 72,60 60,80! 30,72 0,86! -30,72 -60,80! -72,58'); p.ink(g, BLU, 3.2, sh=.3); p.ink(tube([(-66, 16), (0, 36), (66, 16)], [15, 15]), GOLD, 3, sh=.3, hi=.5)
            for i in range(9):
                a = math.pi * (i + .5) / 9; q = (40 * math.cos(a), -92 + 40 * math.sin(a)); p.ink(ell(*q, 8), '#c4502c', 2.2, sh=.3, hi=.5)
        h0 = fk(nk, 180 - lean, 42)
        with p.at(h0[0], h0[1], hs): pig_head(p, r=headr, **(face or {}))
        if front: front(p)
        hh = fk(fk(fk(S2, ra[0], 52), ra[1], 48), ra[1], 9)
        if rk and rkat == 'r': rake(p, hh, *rk)
        arm(p, S2, ra, hand=rh, side=1, skin=PIGC, sleeve=BLU, w=(30, 25, 19), hs=1.08, wa=wa[1])

def pole_load(p, c, L=110):
    p.ink(tube([(c[0] - L, c[1] + 10), (c[0], c[1] - 4), (c[0] + L, c[1] + 10)], [8, 9, 8]), '#a86a35', 3, sh=.3)
    for q in (-1, 1):
        x, y = c[0] + q * L * .95, c[1] + 8
        p.line([(x, y), (x - 20, y + 60)], 3, t0=1, t1=1); p.line([(x, y), (x + 20, y + 60)], 3, t0=1, t1=1)
        p.ink(rect(x - 30, y + 56, 60, 52, 9), '#c98a4b', 3, sh=.3, hi=.3); p.ink(rect(x - 34, y + 48, 68, 16, 6), '#e2432f', 2.8, sh=.3); p.line([(x - 28, y + 84), (x + 28, y + 84)], 2.4, dark('#c98a4b', .5))

# ---------- Sha Wujing ----------
SANDC = '#6fb0b8'
def sand_head(p, look=(.35, 0), brow_=6, op=.85, gaze=(.2, 0), m='flat', r=0, wild=0):
    lx, ly = look; X = lx * 12; Y = ly * 8; HR = '#c7372c'
    with p.at(0, 0, r=r):
        p.face(X * .6, 2, 54)
        b = blob('-46,-40! -72,-50 -70,-28! -88,-20 -74,0! -88,18 -68,26! -72,46 -52,44! 52,44! 72,46 68,26! 88,18 74,0! 88,-20 70,-28! 72,-50 46,-40!') if not wild else blob('-30,-60! -60,-96 -62,-62! -104,-66 -84,-34! -120,-14 -86,2! -112,36 -72,34! -80,70 -46,50! 46,50! 80,70 72,34! 112,36 86,2! 120,-14 84,-34! 104,-66 62,-62! 60,-96 30,-60! 20,-104 0,-70! -20,-104')
        p.ink(b, HR, 3.2, sh=.3, hi=.25, hd=.03); ears_long(p, SANDC, X, 2, 1.4)
        for s in (-1, 1): p.line(arc(s * 48 - X * .6, 34, 7, 0, 360), 5, INK, t0=1, t1=1); p.line(arc(s * 48 - X * .6, 34, 7, 0, 360), 2.6, GOLD, t0=1, t1=1)
        f = blob('0,-62 34,-56 48,-28 48,6 42,32 22,50 0,54 -22,50 -42,32 -48,6 -48,-28 -34,-56'); p.ink(f, SANDC, 3.4, sh=.25, sd=.1, hi=.35, hd=.04)
        bd = blob(f'{X-42},{10+Y}! {X-28},{24+Y} {X-16},{24+Y}! {X},{20+Y} {X+16},{24+Y}! {X+28},{24+Y} {X+42},{10+Y}! {X+46},{44+Y} {X+34},{54+Y}! {X+30},{74+Y} {X+16},{66+Y}! {X+8},{88+Y} {X},{74+Y}! {X-12},{86+Y} {X-16},{66+Y}! {X-32},{74+Y} {X-34},{54+Y}! {X-46},{44+Y}'); p.ink(bd, HR, 3, sh=.3, hi=.25, hd=.04)
        for q in (-20, -6, 8, 22): p.line([(X + q, 50 + Y), (X + q * .9, 68 + Y)], 2, dark(HR, .5))
        for s in (-1, 1):
            eye(p, X + s * 20, -6 + Y, 12.5, 11.5, s, 0, op, gaze, '#ffcf3c', '#fffdf0', lw=2.6); brow(p, X + s * 21, -26 + Y, 17, s, brow_, 9, HR); p.lines([[(X + s * 33, -24 + Y), (X + s * 6, -22 + Y)]], .1)
        p.ink(blob(f'{X-9},{16+Y} {X-4},{4+Y} {X+4},{4+Y} {X+10},{16+Y} {X},{21+Y}'), SANDC, 2.4, sh=.25)
        mouth(p, X, 38 + Y, 15, m, 3)
        p.ink(tube(f'-49,-30 {-24+X*.4},-46 {X*.6},-49 {24+X*.4},-46 49,-30', [8, 8]), GOLD, 2.4, hi=.6)
def crescent(p, c, ang, a=175, b=150):
    P, Q = fk(c, ang, a), fk(c, ang + 180, b); p.ink(tube([P, Q], [9, 9]), '#4b2f5c', 3, sh=.4)
    with p.at(P[0], P[1], 1, 180 - ang): p.ink(ell(0, -22, 36, 34).difference(ell(0, -38, 30, 32)), '#e6edf4', 3, sh=.3, hi=.5); p.ink(rect(-9, 2, 18, 16, 4), GOLD, 2.4, sh=.3)
    with p.at(Q[0], Q[1], 1, -ang): p.ink(blob('-9,-14! 9,-14! 28,26! 0,34 -28,26!'), '#e6edf4', 3, sh=.3, hi=.4)
def sand(p, x, y, s=1, flip=False, r=0, lean=0, la=(-30, 14), ra=(35, 80), ll=(-12, -3), rl=(13, 3), lh='fist', rh='fist', face=None, stf=(180,), hs=1.0, contour=5, halo=None, foot=None, load=False, wild=0, wa=(None, None), headr=0, back=None, legsoff=False):
    with p.at(x, y, s, r, flip), p.contour(contour, halo):
        RB = '#7a4f8e' if not wild else '#3f6f5f'
        nk = fk((0, -4), 180 - lean, 106); S1 = (nk[0] - 40, nk[1] + 20); S2 = (nk[0] + 36, nk[1] + 20)
        if back: back(p)
        if load: pole_load(p, (nk[0] + 6, nk[1] + 10))
        sl = None if wild else dark(RB, .15)
        arm(p, S1, la, hand=lh, side=-1, skin=SANDC, sleeve=sl, w=(28, 23, 18), hs=1.02, wa=wa[0])
        if not legsoff: legs(p, (0, 6), (ll, rl), L=(60, 60), w=(44, 36, 22), col='#2f3b52', bootc='#35243f', gap=19, foot=foot, bs=1.08)
        with p.at(0, 0, r=lean):
            t = blob('-46,-90 -26,-108 0,-110 26,-108 46,-90 44,-46 40,8! 0,14 -40,8! -44,-46'); p.ink(t, RB if not wild else SANDC, 3.4, sh=.28, sd=.12, hi=.22, hd=.035)
            if not wild: p.fill(poly((-14, -110), (16, -110), (4, -62)).intersection(t), '#fff3dc'); p.line('-16,-108 4,-60 18,-10', 5, GOLD, t0=1, t1=.6); p.line('18,-108 10,-78 4,-60', 5, GOLD, t0=1)
            else: p.line([(-22, -58), (0, -50), (20, -58)], 2.6, dark(SANDC, .5)); p.line([(0, -50), (0, -14)], 2.4, dark(SANDC, .4))
            g = blob('-41,2! 41,2! 52,46 46,84! 24,76 0,88! -24,76 -46,84! -52,46'); p.ink(g, RB, 3.2, sh=.3); p.line([(4, 12), (7, 80)], 3)
            p.ink(tube([(-42, 2), (0, 9), (42, 2)], [16, 16]), GOLD, 3, sh=.3, hi=.5)
            for i in range(7):                                             # skull necklace
                a = math.pi * (i + .5) / 7; q = (40 * math.cos(a), -92 + 46 * math.sin(a))
                with p.at(q[0], q[1], .2): p.ink(blob('0,-46 40,-30 40,10 24,24 20,44 -20,44 -24,24 -40,10 -40,-30'), '#fbf4df', 9, sh=.2); p.fill(ell(-16, -4, 11), INK); p.fill(ell(16, -4, 11), INK)
        h0 = fk(nk, 180 - lean, 46)
        with p.at(h0[0], h0[1], hs): sand_head(p, r=headr, wild=wild, **(face or {}))
        hh = fk(fk(fk(S2, ra[0], 52), ra[1], 48), ra[1], 9)
        if stf: crescent(p, hh, *stf)
        arm(p, S2, ra, hand=rh, side=1, skin=SANDC, sleeve=None if wild else RB, w=(28, 23, 18), hs=1.02, wa=wa[1])

# ---------- the horse ----------
def horse(p, x, y, s=1, flip=False, gait='walk', saddle=True, rider=None, col='#fdfdff', nod=0, contour=5, halo=None, load=None, r=0, mane=None):
    WHT = col == '#fdfdff'; SH = '#b7c6e6' if WHT else dark(col, .32); MANE = mane or ('#8fd0dd' if WHT else '#4a2c2a')
    G = {'stand': ((4, 0), (-3, 2), (6, -6), (-4, -8)), 'walk': ((26, -8), (-14, -34), (24, -4), (-16, -34)), 'gallop': ((70, 20), (48, -30), (-52, -76), (-28, -60)), 'rear': ((98, 10), (70, -20), (16, -18), (-4, -34))}[gait]
    with p.at(x, y, s, r, flip), p.contour(contour, halo):
        def leg(o, a, w, b): 
            k = fk(o, a[0], 56); f = fk(k, a[1], 56); p.ink(tube([o, k, f], [w, 23, 15]), col, 3, sh=.3, shc=SH if not b else dark(SH, .2))
            with p.at(f[0], f[1], 1, -a[1] * .6): p.ink(blob('-9,-2! 9,-2! 15,17! -13,17!'), '#4a5578', 2.8, sh=.3)
        p.ink(blob('-100,-34! -128,-44 -156,-8 -160,50 -176,96! -140,70 -128,20 -104,0!'), MANE, 3.2, sh=.3, hi=.4, hd=.04)
        for q in ('-108,-28 -138,0 -152,60',): p.line(q, 3, dark(MANE, .4))
        leg((66, 14), G[1], 38, 1); leg((-72, 10), G[3], 46, 1)
        B = blob('-108,-28 -84,-60 -34,-56 16,-52 66,-62 100,-36 104,2 82,34 28,44 -30,42 -80,36 -110,8'); 
        with p.at(60, -40, 1, nod):
            N = mv(blob('-6,-18 22,-62 42,-108 58,-130 74,-138! 78,-160! 92,-134 110,-108 136,-76 142,-62 132,-50 114,-53 96,-66 84,-74 80,-50 70,-6 50,32 8,40'), 0, 0)
            p.ink(N, col, 3.4, sh=.3, shc=SH, sd=.12)
        p.ink(B, col, 3.4, sh=.3, shc=SH, sd=.14)
        leg((84, 12), G[0], 40, 0); leg((-84, 6), G[2], 52, 0)
        with p.at(60, -40, 1, nod):
            p.fill(blob('4,-20 28,-60 46,-100 70,-60 60,0 20,30'), col)
            p.ink(blob('74,-142! 60,-150 44,-128! 32,-122 32,-104! 16,-96 20,-78! 2,-70 8,-50! -12,-40 -4,-20! 14,-34 34,-64 48,-96 66,-122!'), MANE, 3, sh=.28, hi=.4, hd=.05)
            p.ink(blob('80,-140! 100,-132 96,-112! 88,-120 76,-126!'), MANE, 2.6)
            eye(p, 95, -106, 8.5, 7.5, 1, 20, .9, (.1, 0), '#3a78c2', '#fff', lw=2.2); p.fill(ell(133, -67, 3.4, 4.6, 30), INK); p.line([(116, -54), (126, -60), (134, -58)], 2.2)
            p.line(f'100,-88 112,-74 114,-55', 5, INK, t0=1, t1=1); p.line('100,-88 112,-74 114,-55', 2.8, '#e2432f', t0=1, t1=1); p.line('84,-76 100,-88 118,-104', 5, INK, t0=1, t1=1); p.line('84,-76 100,-88 118,-104', 2.8, '#e2432f', t0=1, t1=1); p.ink(ell(101, -88, 5), GOLD, 2, hi=.6)
            p.line('110,-60 70,-30 -20,-24', 4.6, INK, t0=1, t1=1); p.line('110,-60 70,-30 -20,-24', 2.4, '#e2432f', t0=1, t1=1)
        if saddle:
            p.ink(blob('-42,-60! 40,-58! 46,10 30,30! 0,24 -30,32! -48,8'), '#e2432f', 3, sh=.3, hi=.25, hd=.04); p.line('-44,12 -28,24 0,16 28,22 43,6', 5, GOLD, t0=1, t1=1)
            p.ink(blob('-34,-64 -40,-78 -26,-76 0,-64 24,-68 34,-82 44,-76 36,-58 0,-52'), '#8a4b2a', 3, sh=.3)
            p.line('96,-10 84,14 40,0', 6, INK, t0=1, t1=1); p.line('96,-10 84,14 40,0', 3.4, GOLD, t0=1, t1=1); p.ink(ell(84, 12, 7), GOLD, 2.2)
        if load: load(p)
        if rider: rider(p)
def rider_sz(face=None, **k):
    return lambda p: sanzang(p, -4, -74, .92, **{'pose': 'ride', 'staff': False, 'la': (10, 60), 'ra': (30, 78), 'contour': 4, 'face': face, 'rh': 'fist', 'lh': 'fist', **k})

# ---------- dragons ----------
def dragon_head(p, s=1, r=0, col='#2fa39a', mane='#e2432f', m=1, horn=GOLD, belly='#ffe7a6'):
    """Profile facing right; neck joins at 0,0."""
    with p.at(0, 0, s, r):
        p.face(34, -10, 46)
        p.ink(blob('-10,-30! -46,-58 -84,-54! -62,-38 -90,-22! -62,-14 -88,10! -56,12 -70,38! -36,30 -14,30!'), mane, 3, sh=.3, hi=.3, hd=.04)
        for q in ('4,-42 -18,-82 -62,-92! -36,-74 -14,-50 -4,-34!', ): p.ink(blob(q.replace('4,-42', '4,-42!', 1)), horn, 3, sh=.3, hi=.6)
        p.ink(blob('-20,16! 20,12 60,24 92,22! 78,40 40,44 -6,36!'), col, 3, sh=.3); p.fill(blob('10,16! 56,24 86,23! 60,31 20,28'), '#b3283c')
        for x in range(22, 86, 13): p.ink(poly((x, 25 if x > 40 else 21), (x + 8, 26 if x > 40 else 22), (x + 4, 12)), '#fffbe8', 1.6, sh=0)
        p.ink(blob('-24,-28 0,-46 28,-40 44,-22 70,-26 92,-32 108,-16 104,4 84,8 50,8 20,14 -16,22'), col, 3.4, sh=.28, sd=.12, hi=.35, hd=.05)
        for x in range(36, 98, 12): p.ink(poly((x, 7), (x + 8, 6), (x + 4, 19)), '#fffbe8', 1.6, sh=0)
        p.fill(ell(94, -18, 5, 4), INK); p.line('80,-26 94,-30 104,-20', 2.6); eye(p, 32, -20, 11, 10, 1, 8, .85, (.3, 0), '#ffcf3c', '#fffdf0', lw=2.6); p.line('12,-28 30,-38 50,-28', 7, mane, t0=.4, t1=.2)
        for q in ('98,-8 130,-20 150,6 182,-4', '96,0 122,14 140,44 170,46'): p.line(q, 5.4, INK, t0=.9); p.line(q, 3, horn, t0=.9)
def dragon(p, path, w=60, col='#2fa39a', mane='#e2432f', belly='#ffe7a6', hs=1, hr=0, contour=5, tail=1, scale=1, halo=None, horn=GOLD, n=14):
    """Long dragon: path runs from tail to neck."""
    with p.contour(contour, halo):
        C = curve(path, n); g = tube(C, [4, w * .5, w * .85, w, w, w * .9, w * .7]); d = np.gradient(C, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]; N = np.c_[d[:, 1], -d[:, 0]]
        W_ = np.interp(np.linspace(0, 1, len(C)), np.linspace(0, 1, 7), [4, w * .5, w * .85, w, w, w * .9, w * .7]) / 2
        for i in range(4, len(C) - 5, 5): a, b = C[i] + N[i] * W_[i] * .8, C[i + 4] + N[i + 4] * W_[i + 4] * .8; p.ink(fix(Polygon([a, C[i] + N[i] * (W_[i] + w * .3) - d[i] * w * .15, b])), mane, 2.6)
        p.ink(blob([C[0] - d[0] * w * .8 + N[0] * w * .4, C[0] + N[0] * 6, C[0] - N[0] * 6, C[0] - d[0] * w * .8 - N[0] * w * .4, C[0] - d[0] * w * .3]), mane, 2.8)
        p.ink(g, col, 3.4, sh=.3, sd=.04)
        for i in range(2, len(C) - 2, 2):
            for o in (.45, 0): q = C[i] + N[i] * W_[i] * o; a = math.degrees(math.atan2(d[i][1], d[i][0])); p.line(arc(q[0], q[1], W_[i] * .3, a - 75, a + 75, 8), 2.2, dark(col, .45), t0=.5, t1=.5)
        L = np.vstack([C - N * (W_ * .98)[:, None], (C - N * (W_ * .45)[:, None])[::-1]]); p.fill(fix(Polygon(L)).intersection(g), belly)
        for i in range(3, len(C) - 2, 2): p.line([C[i] - N[i] * W_[i] * .45, C[i] - N[i] * W_[i] * .97], 2, dark(belly, .45), t0=1, t1=1)
        with p.at(C[-1][0], C[-1][1]): dragon_head(p, hs, hr, col, mane, horn=horn)
def dragon_king_head(p, look=(.2, 0), brow_=0, op=.9, gaze=(.2, 0), m='open', col='#37a79c', sweat=0):
    lx, ly = look; X = lx * 12; Y = ly * 8
    p.face(X * .5, 4, 56)
    for s in (-1, 1):
        p.ink(blob(f'{s*26},-44! {s*44},-84 {s*80},-104! {s*66},-78 {s*84},-72! {s*58},-62 {s*42},-34!'), GOLD, 3, sh=.3, hi=.5)
        p.ink(blob(f'{s*40},-30! {s*74},-40 {s*96},-18! {s*76},-10 {s*92},14! {s*68},14 {s*74},38! {s*40},34!'), '#1d6f7a', 3, sh=.3)
    p.ink(blob('0,-58 34,-52 52,-24 52,8 58,32 38,54 0,60 -38,54 -58,32 -52,8 -52,-24 -34,-52'), col, 3.4, sh=.25, sd=.1, hi=.35, hd=.04)
    for s in (-1, 1): eye(p, X + s * 23, -14 + Y, 13, 12, s, -6, op, gaze, '#ffb300', lw=2.6); brow(p, X + s * 25, -34 + Y, 18, s, brow_, 10, '#fff')
    mouth(p, X, 38 + Y, 24, m, 3, fang=True)
    p.ink(blob(f'{X-26},{20+Y} {X-20},{6+Y} {X},{0+Y} {X+20},{6+Y} {X+26},{20+Y} {X+12},{27+Y} {X},{24+Y} {X-12},{27+Y}'), lite(col, .25), 3, sh=.25)
    for s in (-1, 1): p.fill(ell(X + s * 11, 14 + Y, 4.4, 3.6), INK); p.line([(X + s * 22, 20 + Y), (X + s * 58, 14 + Y), (X + s * 70, 44 + Y), (X + s * 92, 56 + Y)], 6, INK, t0=.9); p.line([(X + s * 22, 20 + Y), (X + s * 58, 14 + Y), (X + s * 70, 44 + Y), (X + s * 92, 56 + Y)], 3.4, GOLD, t0=.9)
    p.ink(blob('-34,-46! -30,-76 0,-94! 30,-76 34,-46! 0,-56'), GOLD, 3, sh=.3, hi=.6); p.ink(ell(0, -68, 7), RED, 2.2, hi=.6)
    p.ink(blob(f'{X-14},{57+Y}! {X+14},{57+Y}! {X+8},{88+Y} {X},{104+Y}! {X-8},{88+Y}'), '#fff', 2.6, sh=.15, shc='#b9c3df')
    if sweat: tears(p, 56, -50, 9); tears(p, -60, -46, 8)

# ---------- Bull Demon King ----------
def bull_head(p, look=(.3, 0), brow_=20, op=.8, gaze=(.2, 0), m='shout', col='#8d5a4a', r=0, crown=1, white=0):
    lx, ly = look; X = lx * 12; Y = ly * 8
    if white: col = '#eef0fa'
    with p.at(0, 0, r=r):
        p.face(X * .5, 0, 62)
        for s in (-1, 1):
            p.ink(blob(f'{s*34},-44! {s*70},-58 {s*104},-88 {s*106},-136! {s*84},-104 {s*62},-90 {s*22},-70!'), '#f3e3b8', 3.4, sh=.35, hi=.5)
            for k in (.35, .55): p.line([(s * (50 + k * 50), -50 - k * 40), (s * (42 + k * 48), -82 - k * 34)], 3, dark('#f3e3b8', .5), t0=.6, t1=.6)
            p.ink(blob(f'{s*46},-34! {s*84},-46 {s*104},-22 {s*84},-10 {s*50},-10!'), col, 3, sh=.3)
        p.ink(blob('0,-66 38,-58 56,-28 48,6 44,28 46,52 24,70 0,74 -24,70 -46,52 -44,28 -48,6 -56,-28 -38,-58'), col, 3.6, sh=.28, sd=.1, hi=.25, hd=.04)
        p.ink(blob('-26,-60! -34,-84 -14,-78! 0,-96 14,-78! 34,-84 26,-60! 16,-30 4,-42! 0,-22 -6,-42! -18,-30'), INK if not white else '#c3cbe6', 2.6)
        for s in (-1, 1): eye(p, X + s * 25, -12 + Y, 12, 10, s, -14, op, gaze, '#ff5a36', '#fff3c9', lw=3); brow(p, X + s * 26, -30 + Y, 19, s, brow_, 11)
        mouth(p, X, 56 + Y, 24, m, 3.2, fang=True)
        z = blob(f'{X-34},{30+Y} {X-26},{10+Y} {X},{4+Y} {X+26},{10+Y} {X+34},{30+Y} {X+16},{42+Y} {X},{38+Y} {X-16},{42+Y}'); p.ink(z, lite(col, .35) if not white else '#f5b7b7', 3.2, sh=.25)
        for s in (-1, 1): p.fill(ell(X + s * 15, 24 + Y, 7, 6, s * 20), INK)
        p.line(arc(X, 40 + Y, 15, 10, 170), 8, INK, t0=1, t1=1); p.line(arc(X, 40 + Y, 15, 10, 170), 4.6, GOLD, t0=1, t1=1)
def bull(p, x, y, s=1, flip=False, lean=0, la=(-50, 40), ra=(60, 110), ll=(-22, -6), rl=(24, 6), face=None, weapon=None, contour=5, halo=None, cape=1, r=0, lh='fist', rh='fist'):
    with p.at(x, y, s, r, flip), p.contour(contour, halo):
        AR = '#3c2f63'; nk = fk((0, 0), 180 - lean, 118); S1 = (nk[0] - 56, nk[1] + 20); S2 = (nk[0] + 50, nk[1] + 20); sk = '#8d5a4a'
        if cape: p.ink(blob('-46,-120! 46,-120! 70,0 50,120! 0,96 -60,140! -110,110! -80,10'), '#c42033', 3.6, sh=.35)
        arm(p, S1, la, L=(62, 58), hand=lh, side=-1, skin=sk, bracer=GOLD, w=(44, 34, 26), hs=1.35)
        legs(p, (0, 8), (ll, rl), L=(66, 62), w=(58, 46, 28), col='#5a2440', bootc='#2a1f3c', gap=28, bs=1.3)
        with p.at(0, 0, r=lean):
            p.ink(blob('-62,-104 -30,-124 30,-124 62,-104 58,-44 48,10! 0,18 -48,10! -58,-44'), AR, 3.6, sh=.3, sd=.12, hi=.25, hd=.04)
            p.ink(blob('-44,-104! 44,-104! 42,-50 0,-30 -42,-50'), GOLD, 3, sh=.3, hi=.5, hd=.04); p.ink(ell(0, -72, 18), '#c42033', 3, hi=.5)
            p.ink(blob('-50,2! 50,2! 66,56 40,84! 0,66 -40,84! -66,56'), AR, 3.2, sh=.3); p.line('-58,56 -38,74 0,56 38,74 58,56', 5, GOLD, t0=1, t1=1); p.ink(tube([(-50, 2), (0, 12), (50, 2)], [20, 20]), GOLD, 3.2, sh=.3, hi=.5); p.ink(ell(0, 10, 15), '#c42033', 3, hi=.5)
        for sh, q in ((S1, -1), (S2, 1)): p.ink(blob(f'{sh[0]-26},{sh[1]-22} {sh[0]},{sh[1]-34} {sh[0]+26},{sh[1]-22} {sh[0]+32},{sh[1]+16}! {sh[0]},{sh[1]+6} {sh[0]-32},{sh[1]+16}!'), GOLD, 3.2, sh=.35, hi=.6)
        h0 = fk(nk, 180 - lean, 38)
        with p.at(h0[0], h0[1], 1.0): bull_head(p, **(face or {}))
        hh = fk(fk(fk(S2, ra[0], 62), ra[1], 58), ra[1], 10)
        if weapon: weapon(p, hh)
        arm(p, S2, ra, L=(62, 58), hand=rh, side=1, skin=sk, bracer=GOLD, w=(44, 34, 26), hs=1.35)

# ---------- extras ----------
def soldier(p, x, y, s=1, flip=False, col='#3f78b8', spear=True, face=None, la=(-20, 20), ra=(50, 100), plume='#e2432f', contour=4, ll=(-12, -3), rl=(14, 4), lean=0, ang=180, shield=0, legsoff=False):
    def hat(p, X, Y):
        p.ink(blob('0,-76! -8,-100 -2,-122! 10,-104 22,-112! 16,-88 8,-74!'), plume, 2.6, sh=.3)
        p.ink(blob('-50,-14! -52,-48 -28,-76 0,-82 28,-76 52,-48 50,-14! 56,20 44,40! 42,-6 0,-32 -42,-6 -44,40! -56,20'), GOLD, 3, sh=.3, hi=.5)
        p.ink(ell(0, -46, 8), plume, 2)
    with p.at(x, y, s, 0, flip), p.contour(contour):
        nk = fk((0, 0), 180 - lean, 100); S1 = (nk[0] - 32, nk[1] + 14); S2 = (nk[0] + 28, nk[1] + 14)
        arm(p, S1, la, skin=SKIN, sleeve=dark(col, .2), side=-1)
        if not legsoff: legs(p, (0, 0), (ll, rl), col=dark(col, .35), bootc='#2b2036')
        p.ink(blob('-42,-92 0,-106 42,-92 38,-40 40,12! 48,50! 0,58 -48,50! -40,12! -38,-40'), col, 3.2, sh=.3, sd=.12)
        for j in range(4): p.line([(-36, -74 + j * 17), (0, -66 + j * 17), (36, -74 + j * 17)], 2.4, dark(col, .5), t0=.7, t1=.7)
        p.ink(ell(0, -70, 12), GOLD, 2.6, hi=.6); p.ink(tube([(-40, 2), (0, 8), (40, 2)], [13, 13]), GOLD, 2.8, sh=.3)
        with p.at(nk[0], nk[1] - 40, .85): hum(p, SKIN, **{**dict(brow_=14, m='grit', op=.8, hat=hat), **(face or {})})
        hh = fk(fk(fk(S2, ra[0], 52), ra[1], 48), ra[1], 9)
        if spear:
            P, Q = fk(hh, ang, 150), fk(hh, ang + 180, 130); p.ink(tube([P, Q], [7, 7]), '#8a3a2a', 2.6)
            with p.at(P[0], P[1], 1, 180 - ang): p.ink(blob('0,-46! 11,-20 7,0! -7,0! -11,-20'), '#e6edf4', 2.6, sh=.3); p.ink(blob('-9,0! 9,0! 12,20! 0,14 -12,20!'), plume, 2.2)
        arm(p, S2, ra, skin=SKIN, sleeve=col, side=1)

def monkey(p, x, y, s=1, flip=False, col='#b9793f', la=(-140, -160), ra=(140, 160), face=None, hold=None, ll=(-20, 10), rl=(20, -10), contour=4, r=0, sit=False, old=0, leaf=0):
    """Troop monkey."""
    FC = '#ffd9b0'; d = dict(op=.9, m='open', brow_=-6, look=(.3, 0), gaze=(.2, 0)); d.update(face or {}); lx, ly = d['look']; X = lx * 8; Y = ly * 6
    with p.at(x, y, s, r, flip), p.contour(contour):
        p.ink(tube([(-10, 0), (-44, 10), (-62, -20), (-48, -44)], [9, 9, 9, 6]), col, 2.8, sh=.3)
        def limb(o, a, L, side, foot=0):
            k = fk(o, a[0], L); h = fk(k, a[1], L); p.ink(tube([o, k, h], [17, 14, 12]), col, 2.8, sh=.28)
            if foot: p.ink(ell(h[0] + 7, h[1] + 5, 15, 8), FC, 2.6, sh=.2)
            else: palm(p, fk(h, a[1], 4), a[1], .55, FC, 3.4, side)
        limb((-20, -62), la, 32, -1); limb((-12, -2), ll, 28, -1, 1); limb((13, -2), rl, 28, 1, 1)
        p.ink(blob('-24,-66 0,-76 24,-66 28,-30 22,4 0,10 -22,4 -28,-30'), col, 3, sh=.28); p.fill(blob('4,-60 18,-40 15,-8 3,0 -10,-8 -11,-40'), lite(col, .5))
        if leaf: p.ink(blob('-26,-8! 26,-8! 34,22 20,18! 8,30 -4,18! -18,28 -34,18!'), '#5d9440', 2.6)
        with p.at(0, -100):
            p.face(X * .6, 2, 36)
            for q in (-1, 1): p.ink(ell(q * 38 - X * .6, 0, 13, 15), col, 2.8); p.fill(ell(q * 38 - X * .6, 1, 7, 9), FC)
            p.ink(blob('0,-44! 6,-54 8,-42! 34,-34 42,-4 30,28 0,38 -30,28 -42,-4 -34,-34'), col, 3, sh=.26, hi=.3, hd=.05)
            p.ink(blob(f'{X},{-20+Y}! {X+14},{-28+Y} {X+29},{-16+Y} {X+28},{2+Y} {X+24},{20+Y} {X},{31+Y} {X-24},{20+Y} {X-28},{2+Y} {X-29},{-16+Y} {X-14},{-28+Y}').intersection(ell(0, -2, 39, 38)), FC, 2, sh=.15)
            for q in (-1, 1): eye(p, X + q * 12, -5 + Y, 7.5, 8, q, 0, d['op'], d['gaze'], '#5b3520', lw=2); brow(p, X + q * 13, -17 + Y, 8, q, d['brow_'], 4)
            p.fill(ell(X, 6 + Y, 4, 2.6), '#8a4b3a'); mouth(p, X, 16 + Y, 12, d['m'], 2.4)
            if old:
                for q in (-1, 1): p.line([(X + q * 6, 9 + Y), (X + q * 16, 14 + Y), (X + q * 18, 24 + Y)], 1.8, '#a86a4a')
                p.ink(blob(f'{X-16},24! {X},30 {X+16},24! {X+10},50 {X},62! {X-10},50'), '#fff', 2.4, sh=.15, shc='#b9c3df')
        if hold: hold(p, fk(fk(fk((20, -62), ra[0], 32), ra[1], 32), ra[1], 14))
        limb((20, -62), ra, 32, 1)

# ---------- figures with long back hair / veils: hair goes behind the body ----------
def _hb(fn, lean=0):
    def f(p, nk):
        with p.at(nk[0], nk[1] - 47, .92): fn(p)
    return f
def guanyin(p, x, y, s=1, flip=False, face=None, **k):
    def b(p): p.ink(blob('0,-104 36,-94 62,-56 66,10 84,110 100,220 76,250! 40,236 0,250 -40,236 -76,250! -100,220 -84,110 -66,10 -62,-56 -36,-94'), '#ffffff', 3.4, sh=.14, shc='#c3d6ee', sd=.1); p.fill(blob('0,-84 44,-60 52,0 50,60 -50,60 -52,0 -44,-60'), '#20203a')
    d = dict(robe='#fdfbff', inner='#ffd9de', trim='#58c2b2', skin='#fff0e2', belt='#f3b3bd'); d.update(k)
    def hd(q): f = dict(brow_=-6, op=.5, m='smile', fem=1, browth=3.4, ear=1.7, urna='#e2432f', look=(.15, .1), lip='#e0474c', blush=.6, iris='#4a3226'); f.update(face or {}); hum(q, '#fff0e2', hair=veil, **f)
    return robed(p, x, y, s, flip, head=hd, back=_hb(b), **d)
def longhair(col, L=150):
    return lambda p: p.ink(blob(f'0,-68 44,-52 58,-6 62,60 54,{L}! 30,{L-16} 14,{L+10}! -6,{L-10} -24,{L+6}! -40,{L-14} -56,{L}! -62,60 -58,-6 -44,-52'), col, 3.2, hi=.18, hd=.03)
def maiden(p, x, y, s=1, flip=False, face=None, **k):
    d = dict(robe='#fbf7ff', inner='#f7c9da', trim='#b05fc2', belt='#b05fc2', skin='#fff1ea'); d.update(k)
    def hd(q): f = dict(brow_=-4, op=.85, m='smile', look=(.35, .05), blush=.9, lip='#d8322b', lash=1, iris='#7a2f8f'); f.update(face or {}); hum(q, '#fff1ea', fem=1, browth=3.2, hair=maiden_hair(), eyeh=10, **f)
    return robed(p, x, y, s, flip, head=hd, back=_hb(longhair('#20182e')), **d)
def princess(p, x, y, s=1, flip=False, face=None, **k):
    d = dict(robe='#2f9d6b', inner='#ffe9b8', trim=GOLD, belt=RED, skin='#ffe3cc'); d.update(k)
    import types
    def hd(q):
        global maiden_back
        keep = maiden_back; maiden_back = lambda c: (lambda p, X, Y: None)
        try: fan_princess(q, **(face or {}))
        finally: maiden_back = keep
    return robed(p, x, y, s, flip, head=hd, back=_hb(longhair('#3a1420')), **d)
def buddha(p, x, y, s=1, flip=False, face=None, **k):
    d = dict(robe='#e2532f', inner='#ffcf52', skin='#ffcf52', pose='lotus', trim=GOLD, ra=(40, 150), la=(-6, 62)); d.update(k)
    return robed(p, x, y, s, flip, head=lambda q: buddha_head(q, **(face or {})), **d)

def wkb(p, x, y, s=1, flip=False, **k): return wukong(p, x, y + 148 * s, s, flip, **{'tailp': False, **k})   # placed by head centre
def rb(fn, p, x, y, s=1, flip=False, **k): return fn(p, x, y + 145 * s, s, flip, **k)
def fig(head, **d):
    """Make a robed figure from a head painter."""
    def f(p, x, y, s=1, flip=False, face=None, **k): return robed(p, x, y, s, flip, head=lambda q: head(q, **(face or {})), **{**d, **k})
    return f
jade = fig(emperor_head, robe='#ffc22e', trim=RED, belt=RED)
taizong = fig(tang_emperor, robe='#f2a51f', trim=RED, belt='#22304f')
subhuti = fig(sage_head, robe='#8fb6c9', trim='#3b7f8f', belt='#22304f')
laozi = fig(sage_head, robe='#6f5aa8', trim=GOLD, belt=GOLD)
minister = fig(lambda q, **k: sage_head(q, L=.7, **k), robe='#5a8fc4', trim=GOLD, belt=RED, wide=44)
dragonking = fig(dragon_king_head, robe='#2b5fa8', trim=GOLD, belt=RED, skin='#37a79c')
granny = fig(old_woman, robe='#8c7f9e', inner='#e8dff0', belt='#5a4a6a', skin='#eec59c', wide=38)
oldman = fig(sage_head, robe='#a8906a', inner='#fff1d6', belt='#5a4a3a', skin='#ffd2a6', wide=40)
moksa = fig(lambda q, **k: hum(q, SKIN, hair=topknot('#20182e'), **{**dict(brow_=4, m='open', look=(.35, 0)), **k}), robe='#5fa8c9', trim=GOLD, belt=RED)
boatman = fig(ferryman, robe='#4f8f9e', inner='#fff', belt='#e8c25e', skin='#ffce86', wide=36)
