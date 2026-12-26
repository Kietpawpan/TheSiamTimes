"""The book: 24 pages. Each function draws one page; script and staging live together."""
from scenery import *
X0, PW, G = 40, 920, 14
BOTTOM = 1366

def folio(pg):
    s = str(pg.n)
    pg.raw(f'<text x="{W-44 if pg.n % 2 else 44}" y="1395" text-anchor="{"end" if pg.n % 2 else "start"}" font-family="Shantell" font-size="17" fill="{INK if pg.bg == PAPER else "#fff"}">{s}</text>')
def egg(p, x, y, s=1, crack=0, glow=1):
    with p.at(x, y, s):
        if glow: disc(p, 0, -40, 80, '#fff6c0', '#ffe98a')
        g = blob('0,-104 36,-88 58,-44 56,-4 34,26 0,34 -34,26 -56,-4 -58,-44 -36,-88'); p.ink(g, '#a7b8b0', 3.6, sh=.3, sd=.15, hi=.5, hd=.06)
        for a, b, r in ((-20, -60, 6), (14, -76, 4), (26, -16, 7), (-28, -4, 5), (0, 10, 4)): p.fill(ell(a, b, r, r * .7), dark('#a7b8b0', .35))
        if crack:
            c = blob('-6,-100! -14,-76! 4,-58! -12,-34! 8,-12! -2,10! 12,-14! -4,-34! 14,-58! -4,-76! 4,-100!') if crack == 1 else blob('-10,-103! -26,-74! 2,-56! -24,-30! 6,-8! -8,24! 20,-10! 4,-32! 30,-56! 4,-76! 12,-102!'); p.ink(c, '#fff3a0', 2.6, sh=0)

def p1():
    pg = Page(1, bg='#0f4f5c', alt="Cover. Journey to the West. Monkey leaps across a huge red sun with his iron staff, riding a cloud above the other pilgrims on their mountain ridge.")
    with pg.panel(-10, -10, W + 20, H + 20) as (w, h), pg.at(10, 10):
        sky(pg, w, h, '#0c4654', '#1f8a8c', '#8fd0b8', '#ffe6ae', '#ffd08a'); rays(pg, 520, 800, 1300, 40, '#fff3c0', .2)
        disc(pg, 520, 800, 372, '#ef4a2c', '#ffcf70'); disc(pg, 520, 800, 340, '#f9603a')
        range_(pg, w, 1220, [300, 200, 260, 180, 240, 330, 260], '#2f8f8a', '#ffe0a8', 2.6, seed=8, hatch=0); cloudbank(pg, -20, w + 20, 1170, 42, '#fff4dc', 160, edge='#c9895a', ink=2.6)
        cloud(pg, 130, 760, 1.1, '#fff4dc', '#c9895a'); cloud(pg, 890, 660, 1.0, '#fff4dc', '#c9895a', flip=True); cloud(pg, 905, 960, .8, '#fff4dc', '#c9895a')
        k = dict(k='ttl', ol=INK, w=16, over=False, d=(7, 9), track=1); c = '#fff3c9'
        pg.sfx('JOURNEY', 500, 236, 256, c, **k); pg.sfx('TO', 172, 360, 142, '#ffd23c', **{**k, 'w': 12}); pg.sfx('THE', 172, 486, 142, '#ffd23c', **{**k, 'w': 12}); pg.sfx('WEST', 612, 486, 322, c, **k)
        cloud(pg, 520, 1090, 1.75, '#fff', INK)
        wukong(pg, 500, 892, 1.7, lean=8, ra=(112, 96), la=(-104, -146), lh='palm', ll=(-58, -96), rl=(70, -14), staff=(122, 190, 200, 13), cape=1, face=dict(m='grin', brow_=18, op=1.0, look=(.25, -.05), gaze=(.4, 0)), contour=8, tailp=[(0, 0), (-46, 20), (-84, 4), (-96, -36), (-74, -62)])
        pg.ink(blob('-40,1480! -40,1310 160,1282 420,1300 700,1284 900,1300 1060,1276 1060,1480!'), '#12474c', 5, sh=.12, hi=.5, hd=.02); pine(pg, 58, 1310, .62); pine(pg, 966, 1306, .56, True)
        horse(pg, 430, 1212, .66, gait='walk', rider=rider_sz(face=dict(look=(.4, -.1), m='smile'))); pig(pg, 210, 1186, .68, rk=(170, 130, 130), face=dict(m='open', look=(.4, -.3))); sand(pg, 740, 1184, .68, True, stf=(180, 150, 130), load=False, face=dict(m='flat', look=(.4, -.3)))
        seal(pg, 62, 548, '西遊記', 1.5)
        pg.label('A comic in six chapters, from the novel by Wu Cheng\u2019en', 500, 1384, 25, '#fff3c9', 'say', 'middle')
    return pg

def p2():
    pg = Page(2, alt="The travellers. Everyone on this road is being punished for something: Sun Wukong the Monkey King, the monk Sanzang, Zhu Bajie the pig, Sha Wujing the river ogre, and the White Dragon Horse.")
    pg.sfx('Everyone on this road', 500, 102, 70, INK, k='ttl', ol=None, w=0, d=(0, 0)); pg.sfx('is being punished for something.', 500, 174, 70, '#d8322b', k='ttl', ol=None, w=0, d=(0, 0))
    def card(x, y, w, h, cols, name, han, crime, pay, art, rx=None, ry=170):
        pg.script.append(('caption', f'{name}. {crime} {pay}'.replace('|', ' ')))
        with pg.panel(x, y, w, h):
            sky(pg, w, h, *cols); rays(pg, rx or w / 2, ry, 800, 26, '#fff', .16); art()
            g = box(-10, h - 132, w + 10, h + 10); pg.ink(g, INK, 3, sh=0)
            pg.label(name, 16, h - 92, 38 if w > 400 else 34, '#ffd23c', 'ttl'); pg.label(han, w - 16, h - 94, 26, '#ff8a6a', 'han', 'end')
            for i, (a, b) in enumerate(((crime, -66), (pay, -20))):
                for j, t in enumerate(a.split('|')): pg.label(t, 16, h + b + j * 20, 17.2, ('#ffffff', '#a8dcd6')[i], 'say')
    a, b = (PW - G) / 2, (PW - 2 * G) / 3; y1, h1 = 200, 600; y2 = y1 + h1 + G; h2 = BOTTOM - y2
    card(X0, y1, a, h1, ('#c2302a', '#ff9a3a', '#ffd98a'), 'Sun Wukong, the Monkey', '孫悟空', 'Stole the peaches, the wine and the pills.|Then fought the whole of Heaven.', 'Five hundred years under a mountain.', lambda: wukong(pg, 210, 366, 1.18, lean=4, ra=(64, 128), la=(-46, 66), ll=(-20, -6), rl=(26, 0), staff=(166, 150, 130), cape=1, face=dict(m='smirk', op=.75, brow_=6, look=(.3, 0))))
    card(X0 + a + G, y1, a, h1, ('#2f6fae', '#8fc8e6', '#fff0d0'), 'Sanzang, the Master', '三藏', 'In his last life, did not listen|to the Buddha\u2019s sermon.', 'Reborn as a mortal. Must fetch the books.', lambda: sanzang(pg, 226, 352, 1.08, face=dict(m='smile', op=.7, look=(-.2, 0))))
    card(X0, y2, b, h2, ('#7a2f6a', '#e87a9a', '#ffd0c0'), 'Zhu Bajie', '豬八戒', 'Got drunk in Heaven and|pestered the Moon Lady.', 'Thrown out. Landed in a sow.', lambda: pig(pg, 128, 316, .96, rk=(176, 160, 120), ra=(48, 104), face=dict(m='open', op=.7, brow_=-6, look=(.2, 0))))
    card(X0 + b + G, y2, b, h2, ('#1f5f6a', '#5fb0a0', '#ffe3a8'), 'Sha Wujing', '沙悟淨', 'Broke one crystal dish|at a banquet.', '800 lashes, then exile.', lambda: sand(pg, 134, 312, .98, stf=(180, 180, 130), ra=(40, 80), face=dict(m='flat', op=.7, look=(.2, 0))))
    card(X0 + 2 * (b + G), y2, b, h2, ('#2a2f6a', '#6a7fd0', '#cfe0ff'), 'White Dragon', '白龍馬', 'Burned his father\u2019s|precious pearls.', 'Turned into a horse.', lambda: (horse(pg, 166, 316, .8, True, 'stand', saddle=True)))
    return pg

def p3():
    pg = Page(3, alt="Chapter one, The Stone Monkey. A stone on the peak of an island cracks open; a stone monkey is born and light shoots from his eyes to Heaven, where the Jade Emperor decides it is nothing to worry about.")
    with pg.panel(X0, 40, PW, 640) as (w, h):
        sky(pg, w, h, '#2f6fae', '#f2917a', '#ffd48a', '#fff3cf'); rays(pg, 560, 210, 1000, 30, '#fff6c8', .38)
        range_(pg, w, 540, [150, 230, 170, 120, 160, 250, 190], '#8fb7c4', '#ffe6c4', ink=2.2, hatch=0, wd=1.9)
        cloudbank(pg, -20, w + 20, 512, 30, '#fff4dc', 100, edge='#c98f7a', ink=2)
        peak(pg, 380, 590, 260, 230, '#3b9a86', '#cfeec2', seed=4); peak(pg, 760, 590, 280, 270, '#3b9a86', '#cfeec2', seed=9)
        peak(pg, 560, 600, 420, 350, '#1f7f78', '#bfe6b0', 3.6, seed=2)
        waterfall(pg, 548, 370, 34, 210); pine(pg, 420, 560, .5); pine(pg, 716, 566, .46, True); peachtree(pg, 330, 580, .42); peachtree(pg, 800, 584, .4, True)
        egg(pg, 566, 256, .78, 1)
        cloud(pg, 160, 300, .9, '#fff4dc'); cloud(pg, 840, 190, .75, '#fff4dc', flip=True)
        sea(pg, w, 566, 90, rows=3, amp=12)
        chapter(pg, 24, 24, 'Chapter one', 'The Stone Monkey', '石猴')
        pg.cap('Before there were kings or calendars, there was a stone.', 24, 150, 260)
        pg.cap('It sat on the Mountain of Flowers and Fruit, drinking sunlight and moonlight, since the first day of the world.', 24, 470, 330)
    with pg.panel(X0, 694, 286, 330) as (w, h):
        pg.fill(box(0, 0, w, h), '#ffb43a'); rays(pg, 143, 190, 420, 20, '#ffe27a', .8); egg(pg, 143, 214, 1.35, 2, 0)
        pg.sfx('KRAK!', 168, 74, 74, '#fff', r=-8, ol='#d8322b', w=5)
        pg.cap('One morning the wind blew on it.', 12, 262, 200, anchor='l')
    with pg.panel(X0 + 300, 694, PW - 300, 330) as (w, h):
        sky(pg, w, h, '#1d2b5e', '#3e6ca8', '#8fd0dd')
        for a in ((228, 172), (300, 172)): pg.fill(poly((a[0] - 8, a[1]), (a[0] + 8, a[1]), (a[0] + 260, -60), (a[0] + 130, -60)), '#ffe45c', .9); pg.fill(poly((a[0] - 3, a[1]), (a[0] + 3, a[1]), (a[0] + 215, -60), (a[0] + 170, -60)), '#fffbe0')
        for q in (-1, 1): pg.ink(blob(f'{264+q*60},340! {264+q*150},340! {264+q*160},270 {264+q*122},244! {264+q*104},282! {264+q*74},262! {264+q*52},300!'), '#a7b8b0', 3.6, sh=.3, hi=.4)
        wkb(pg, 264, 190, 1.45, fit='bare', la=(-40, 60), ra=(60, 150), rh='palm', face=dict(brow_=-8, op=1.05, m='open', look=(.1, -.4), gaze=(.2, -.8)))
        for x, y, r in ((90, 220, 30), (470, 240, -20), (430, 130, 50), (120, 110, 10)):
            pg.ink(rot(mv(blob('-14,-10! 12,-14! 18,8! -8,14!'), x, y), r, (x, y)), '#a7b8b0', 3, sh=.3)
        pg.cap('Out climbed a monkey. When he opened his eyes, two beams of gold hit the floor of Heaven.', w - 14, 206, 250, anchor='r')
    with pg.panel(X0, 1038, PW, BOTTOM - 1038) as (w, h):
        sky(pg, w, h, '#ffc6b8', '#ffe9c9'); pillarrow(pg, w, h, 5, '#d8322b', dw=34); cloudbank(pg, -10, w + 10, 282, 34, '#fff', 90, edge='#c98f7a', ink=2.4)
        pg.fill(poly((604, 340), (676, 340), (690, -10), (590, -10)), '#ffe45c', .85); pg.fill(poly((626, 340), (654, 340), (660, -10), (620, -10)), '#fffbe0')
        throne(pg, 196, 214, 1.0); robed(pg, 196, 262, 1.0, head=lambda q: emperor_head(q, look=(.8, .2), gaze=(.9, .3), brow_=-6), robe='#ffc22e', trim=RED, belt=RED, ra=(50, 130), la=(-10, 30))
        robed(pg, 520, 262, .84, flip=False, head=lambda q: sage_head(q, look=(-.6, 0), gaze=(-.8, 0), m='open', L=.7), robe='#5a8fc4', trim=GOLD, belt=RED, prayer=True, wide=44)
        soldier(pg, 800, 262, .82, True, face=dict(m='flat', brow_=0, gaze=(.9, .3)), col='#3f8f7a')
        pg.say('What *is* that light?', 372, 52, 170, (258, 100)); pg.say('A monkey, Majesty. Made of stone.', 690, 60, 200, (560, 110)); pg.say('A monkey? Then it is *nothing* to worry about.', 372, 172, 190, (268, 142))
    return pg

def p4():
    pg = Page(4, alt="The stone monkey leaps through the waterfall, finds a cave behind it and is made king. Centuries later he weeps at the thought of death and sails off alone to find the secret of not dying.")
    with pg.panel(X0, 40, 520, 470) as (w, h):
        sky(pg, w, h, '#8fd3d1', '#e9fff0'); peak(pg, 90, 420, 260, 380, '#2f8f86', '#cfeec2', seed=3); peak(pg, 470, 430, 260, 400, '#2f8f86', '#cfeec2', seed=8)
        waterfall(pg, 190, 0, 190, 350); cloudbank(pg, 150, 420, 350, 26, '#fff', 60, edge='#6fb7c4', ink=2.2)
        ground(pg, w, h, '-20,388 120,370 280,392 420,372 560,386', '#8dbb5a', tufts=6)
        for x, y, f, a in ((70, 440, False, (-60, -30)), (176, 456, False, (-140, -160)), (440, 446, True, (40, 90))): monkey(pg, x, y, .86, f, la=a, ra=(100, 140) if x != 176 else (140, 165), face=dict(look=(.3, -.3)), col=('#b9793f', '#a56a3a', '#c98a4b')[x % 3])
        wukong(pg, 310, 392, .62, fit='bare', ra=(150, 170), la=(-30, -60), face=dict(m='grin', look=(-.3, 0)))
        pg.say('Whoever goes in there and comes out *alive* is our king!', 150, 66, 220, (84, 336)); pg.say("Me! I'll go!", 404, 190, 130, (330, 262))
    with pg.panel(X0 + 520 + G, 40, PW - 520 - G, 470) as (w, h):
        waterfall(pg, 0, -5, w, h + 10); rays(pg, 200, 240, 520, 26, '#fff', .55)
        wukong(pg, 205, 270, 1.0, fit='bare', r=18, lean=18, ra=(120, 100), la=(-110, -130), ll=(-70, -95), rl=(50, -40), lh='palm', rh='palm', face=dict(m='shout', brow_=14), tailp=[(0, 0), (-44, 0), (-90, 20), (-128, 0), (-136, -34)])
        pg.sfx('SPLASH!', 206, 440, 84, '#8fe6f2', r=-7, bow=10)
    with pg.panel(X0, 524, PW, 330) as (w, h):
        pg.fill(box(0, 0, w, h), ('h', [(0, '#29405e'), (.5, '#4b7d86'), (1, '#b7f0ea')])); waterfall(pg, 800, 0, 130, h)
        pg.ink(blob('-10,-10! 930,-10! 930,34 780,20 640,52! 600,14 470,30! 440,70 410,24! 250,22 180,62! 140,20 -10,60!'), '#22324a', 3, sh=0)
        ground(pg, w, h, '-20,262 200,252 520,258 940,250', '#5f7f86'); pg.ink(tube('560,262 660,214 780,218 870,262', [20, 22, 22, 20]), '#8a93a8', 3.2, sh=.35)
        for x in (610, 700, 800): pg.ink(tube([(x, 226), (x, 176)], [10, 10]), '#8a93a8', 2.8, sh=.3)
        pg.ink(tube('600,182 700,166 810,182', [9, 9]), '#8a93a8', 2.8, sh=.3)
        pg.ink(rect(70, 210, 150, 20, 6), '#9fb0b4', 3, sh=.3); pg.ink(rect(84, 228, 20, 44), '#8597a0', 3, sh=.3); pg.ink(rect(186, 228, 20, 44), '#8597a0', 3, sh=.3)
        for x in (104, 140, 178): pg.ink(blob(f'{x-15},194! {x+15},194! {x+9},210 {x-9},210'), '#cfe0dc', 2.6, sh=.3)
        pg.ink(rect(270, 150, 112, 108, 8), '#9fb0b4', 3.4, sh=.3, hi=.4); pg.label('水簾洞', 326, 212, 30, '#7c2230', 'han', 'middle')
        bamboo(pg, 446, 262, 170, 10); 
        wukong(pg, 690, 154, .6, fit='bare', ra=(130, 150), la=(-130, -150), lh='palm', rh='palm', face=dict(m='open', look=(-.5, 0), gaze=(-.6, 0)), flip=False)
        pg.say("There's *no water* in here at all! It's a house! Stone beds, stone bowls... there's room for thousands!", 470, 76, 310, (626, 92))
    with pg.panel(X0, 868, 500, BOTTOM - 868) as (w, h):
        sky(pg, w, h, '#ffb86a', '#fff0b8'); rays(pg, 280, 190, 600, 24, '#fff', .3); ground(pg, w, h, '-20,360 280,342 580,360', '#b98a56'); pg.M[-1][0, 2] -= 30
        pg.ink(blob('170,392! 176,250 150,170! 214,190 246,140! 280,176 314,140! 346,190 410,170! 384,250 390,392!'), '#9fb0b4', 3.8, sh=.3, hi=.4)
        wukong(pg, 280, 300, .92, fit='bare', ll=(-60, 10), rl=(60, -10), la=(-40, 40), ra=(140, 160), rh='fist', face=dict(m='grin', look=(0, 0), gaze=(0, 0)), tailp=False)
        peach(pg, 380, 128, .9, 10)
        for i, (x, y, f) in enumerate(((60, 440, 0), (150, 476, 0), (420, 474, 1), (498, 438, 1), (236, 498, 0), (336, 500, 1))): monkey(pg, x, y, .72, bool(f), col=('#b9793f', '#a56a3a', '#c98a4b')[i % 3], face=dict(look=(.3, -.2), op=.5 if i % 2 else .9))
        pg.M[-1][0, 2] += 30; pg.cap('So they made him king.', 14, 14, 260); pg.cap('Three hundred years went by like a picnic.', w - 14, 14, 200, anchor='r')
    with pg.panel(X0 + 514, 868, PW - 514, 260) as (w, h):
        sky(pg, w, h, '#34406e', '#7d86a8')
        monkey(pg, 74, 258, 1.05, False, old=1, col='#a9a3a0', la=(-30, 20), ra=(60, 100), face=dict(m='frown', brow_=-10, op=.6, look=(.6, 0)))
        wkb(pg, 290, 150, 1.1, fit='bare', la=(-20, 20), ra=(20, -10), face=dict(brow_=-16, op=.5, m='cry', look=(-.4, .3), gaze=(-.3, .8), tear=1))
        pg.say('Great King, why are you *crying?*', 118, 48, 170, (92, 118))
    with pg.panel(X0 + 514, 1142, PW - 514, BOTTOM - 1142) as (w, h):
        sky(pg, w, h, '#f2917a', '#ffd48a', '#ffe9b8'); disc(pg, 352, 112, 34, '#fff3c0', '#ffe98a'); sea(pg, w, 158, 70, rows=3, amp=11)
        with pg.at(210, 6):
            pg.ink(poly((40, 172), (170, 168), (176, 184), (36, 188)), '#a86a35', 3, sh=.3); pg.ink(tube([(104, 176), (104, 84)], [7, 5]), '#7a4326', 2.6)
            pg.ink(blob('110,88! 156,102 160,142 110,156!'), '#fff3dc', 2.8, sh=.2); wukong(pg, 72, 126, .28, fit='bare', ra=(60, 80), face=dict(m='flat', look=(.6, 0)))
        pg.cap('"One day Death will send for us, and all this just *stops*." So he built a raft, and went to find someone who knew how not to die.', 14, 14, 232, size=17.4, pad=9)
    return pg

def tiger(pg, x, y, s=1, flip=False, hat=0, m='smile', b_=0, op=.9):
    with pg.at(x, y, s, flip=flip), pg.contour(4):
        pg.ink(tube('-52,-6 -74,-30 -66,-56', [9, 9, 7]), TIGER, 3); 
        for x in (-38, -20, 22, 38): pg.ink(tube([(x, 6), (x, 40)], [17, 14]), TIGER, 3, sh=.3)
        b = blob('-52,-12 -30,-24 20,-24 48,-8 44,18 0,24 -46,18'); pg.ink(b, TIGER, 3, sh=.3)
        for x in (-34, -16, 2): pg.line([(x, -24), (x + 4, -8), (x, 4)], 5, INK, t0=.8)
        for q in (-1, 1): pg.ink(ell(46 + q * 17, -42, 9), TIGER, 2.8)
        pg.ink(ell(46, -22, 27, 24), TIGER, 3, sh=.25); pg.fill(ell(50, -12, 14, 10), '#fff6e0'); pg.fill(ell(50, -19, 5, 3.4), INK)
        for q in (-1, 1): eye(pg, 48 + q * 11, -28, 6, 5.5, q, -8, op, (.2, 0), '#ffcf3c', lw=2); b_ and brow(pg, 48 + q * 11, -37, 7, q, b_, 4)
        mouth(pg, 50, -8, 8, m, 2); pg.line([(34, -44), (46, -38), (58, -44)], 4)
        if hat:
            with pg.at(46, -24, .52): lotus_hat(pg, 0, 0)

def p5():
    pg = Page(5, alt="After ten years the monkey finds the sage Subhuti, who names him Sun Wukong, teaches him seventy-two transformations and the cloud somersault, then sends him home and forbids him to say who taught him.")
    with pg.panel(X0, 40, 330, 420) as (w, h):
        sky(pg, w, h, '#a9d8e6', '#fdf3d6'); range_(pg, w, 330, [230, 330, 260], '#3c8f94', '#e6f4dc', wd=1.9)
        cloudbank(pg, -10, w + 10, 300, 26, '#fff', 40, edge='#8fb7c4', ink=2.2); hall(pg, 190, 226, 150, 80, col='#3b7f8f', rh=34)
        pg.ink(poly((150, 226), (222, 226), (290, 430), (60, 430)), '#cbbf9f', 3, sh=0)
        for i in range(9): t = i / 9; y = 226 + 204 * t ** 1.2; pg.line([(150 - 90 * t ** 1.2, y), (222 + 68 * t ** 1.2, y)], 2.8, dark('#cbbf9f', .5), t0=1, t1=1)
        pine(pg, 40, 420, .8); wukong(pg, 172, 352, .34, fit='monk', ra=(20, 40), face=dict(hat='none', look=(0, -.6), m='open'), scarf=False)
        pg.cap('It took him ten years to find a teacher.', 14, 14, 230)
    with pg.panel(X0 + 344, 40, PW - 344, 420) as (w, h):
        sky(pg, w, h, '#f7dca6', '#fff3d4'); pillarrow(pg, w, h, 4, '#3b7f8f', dw=26); ground(pg, w, h, '-20,346 300,340 600,346', '#c08a52', lines=2)
        pg.ink(blob('24,352! 36,300 156,290 266,300 276,352!'), '#c42033', 3.2, sh=.3)
        robed(pg, 146, 256, 1.0, head=lambda q: sage_head(q, look=(.5, .3), gaze=(.6, .6), m='smile'), robe='#8fb6c9', trim='#3b7f8f', belt='#22304f', pose='lotus', ra=(60, 130), la=(-10, 40))
        wukong(pg, 468, 330, .92, True, fit='monk', lean=8, la=(30, 100), ra=(40, 110), ll=(-10, -80), rl=(70, 0), face=dict(hat='none', m='open', look=(.6, -.3), gaze=(.5, -.6)), scarf=False)
        pg.say('Your name?', 290, 44, 130, (190, 100)); pg.say("Haven't got one. Nobody complained.", 464, 78, 180, (460, 146)); pg.say('Then you are *Sun Wukong*: the monkey awake to emptiness.', 296, 206, 150, (194, 140))
    with pg.panel(X0, 474, 330, 300) as (w, h):
        pg.fill(box(0, 0, w, h), '#ffdf7a'); focus(pg, 150, 190, w, h, 50, '#f2a62e', .6, .8)
        wkb(pg, 140, 184, .98, fit='monk', scarf=False, la=(-20, 10), ra=(20, 0), face=dict(brow_=-6, op=.25, m='grit', look=(.2, .2), hat='none'))
        pg.ink(tube([(332, 40), (174, 122)], [20, 18]), '#8a4b2a', 3.4, sh=.35, hi=.3)
        impact(pg, 170, 120, 26)
        pg.sfx('TOK TOK TOK', 124, 64, 48, '#fff', r=-7, ol='#d8322b', w=4)
        pg.cap('Three taps on the skull. The class saw a scolding.', 12, 242, 300, size=17.4, pad=9)
    with pg.panel(X0 + 344, 474, PW - 344, 300) as (w, h):
        sky(pg, w, h, '#1c1f4a', '#3a4a8a', '#6f7fc0'); stars(pg, w, 150, 30); disc(pg, 480, 70, 34, '#fff6d0', '#fff6d0')
        ground(pg, w, h, '-20,262 300,256 600,262', '#2b3a66', lines=0)
        fade = [(70, 'm'), (168, 'pine'), (270, 'tiger'), (372, 'bird'), (486, 'fish')]
        cloud(pg, 70, 270, .42, '#cfd8ff', '#5a69a8'); wukong(pg, 70, 212, .42, fit='monk', ra=(140, 150), la=(-40, 20), face=dict(hat='none', m='grin'), scarf=False)
        pine(pg, 172, 268, .46); 
        tiger(pg, 276, 214, .9)
        with pg.at(392, 130, .95), pg.contour(4):                            # crane
            pg.ink(blob('-60,20! -30,-6 6,-10 26,2 14,22 -20,28'), '#fff', 3, sh=.2); pg.ink(blob('-20,0! -44,-50 -84,-66! -72,-46 -90,-40! -66,-26 -76,-16! -40,-2 -6,12'), '#fff', 3, sh=.2)
            pg.ink(blob('0,2! 6,-46 44,-74! 34,-48 52,-44! 34,-28 38,-16! 22,0'), '#fff', 3, sh=.2); pg.ink(tube('20,4 44,-6 52,-24 68,-26', [12, 8, 8, 11]), '#fff', 2.8); pg.fill(ell(68, -30, 6, 3.5), RED); pg.ink(poly((72, -30), (98, -26), (72, -23)), INK, 1)
            for k in (0, 8): pg.line([(-50, 22 + k * .4), (-96, 34 + k)], 3)
        with pg.at(510, 210, .9), pg.contour(4):                             # carp
            splash(pg, 0, 46, .55); pg.ink(blob('-44,-14! -74,-40 -78,-6! -84,22 -46,6!'), '#ff8a4a', 3, sh=.3); pg.ink(blob('-48,-4 -10,-32 34,-26 54,-4 32,16 -12,18'), '#ff8a4a', 3, sh=.3, hi=.4)
            pg.lines([arc(x, y, 7, -80, 80) for x in (-24, -8, 8) for y in (-14, 0)], 2.2, dark('#ff8a4a', .5)); eye(pg, 38, -8, 6, 6, 1, 0, 1, lw=2)
        pg.cap('Monkey understood: *come at the third watch, by the back door.* Night after night he learned seventy-two transformations.', 14, 14, 350)
    with pg.panel(X0, 788, PW, 300) as (w, h):
        sky(pg, w, h, '#1f7fc4', '#8fd8f2', '#e9fbff'); speed(pg, w, h, -8, 34, '#fff', .7, 7)
        for x, y, s in ((90, 250, .8), (330, 272, .9), (600, 262, .8), (850, 250, 1)): cloud(pg, x, y, s, '#fff')
        q = curve('60,220 190,150 300,70 420,120 380,196 300,150 380,60 560,60 700,110'); pg.line(q, 26, '#ffe98a', t0=0, t1=.6, op=.85); pg.line(q, 10, '#fff', t0=0, t1=.6)
        for i, (x, y, r, o) in enumerate(((180, 150, -40, .35), (424, 124, 130, .5), (372, 76, 250, .65))):
            with pg.group(o): wukong(pg, x, y, .3, r=r, fit='monk', ll=(60, -20), rl=(80, 0), la=(90, 120), ra=(80, 100), face=dict(hat='none'), scarf=False, tailp=False)
        cloud(pg, 742, 238, .85, '#fff3c0', '#c98f2e'); wukong(pg, 740, 160, .6, fit='monk', lean=12, ra=(100, 95), la=(-80, -100), ll=(-30, -30), rl=(50, 0), rh='palm', lh='palm', face=dict(hat='none', m='open', look=(.6, 0)), scarf=False)
        pg.cap('Then the cloud somersault: thirty-six thousand miles in a single leap.', 16, 16, 300); pg.sfx('WHOOSH!', 500, 250, 76, '#fff', r=-4, ol='#1f5f9c', w=5)
    with pg.panel(X0, 1102, 440, BOTTOM - 1102) as (w, h):
        sky(pg, w, h, '#e9b56c', '#ffe6b8')
        rb(subhuti, pg, 122, 142, 1.1, face=dict(look=(.4, .1), brow_=10, m='flat', op=.6), la=(-20, 20), ra=(20, 10))
        pg.say('Go home. And *never* tell anyone who taught you.', 322, 78, 180, (184, 148))
    with pg.panel(X0 + 454, 1102, PW - 454, BOTTOM - 1102) as (w, h):
        sky(pg, w, h, '#e9b56c', '#ffe6b8')
        wkb(pg, 350, 150, 1.1, fit='monk', scarf=False, la=(-40, 60), ra=(40, 150), rh='palm', face=dict(brow_=-12, op=1, m='o', look=(-.4, 0), gaze=(-.5, 0)))
        pg.say('Why? What do you think I am going to *do?*', 134, 62, 190, (278, 146)); pg.cap('The Master did not answer. He was a very good judge of character.', 14, 160, 200)
    return pg

def p6():
    pg = Page(6, alt="Monkey visits the Dragon King of the Eastern Sea and takes the great iron pillar that pins down the Milky Way. It shrinks to a needle that he tucks behind his ear.")
    pg_ = pg
    def bubbles(w, h, n=16):
        for _ in range(n): x, y, r = pg.rng.uniform(0, w), pg.rng.uniform(0, h), pg.rng.uniform(3, 9); pg.ink(ell(x, y, r), '#bff3f2', 1.8, sh=0, op=.8); pg.fill(ell(x - r * .3, y - r * .3, r * .3), '#fff')
    def kelp(x, y, H, c='#1f7a6a'):
        for k in (-14, 0, 14): pg.line([(x + k, y), (x + k * 1.4 + 10, y - H * .35), (x + k * 1.2 - 8, y - H * .7), (x + k * 2, y - H)], 14, c, t0=1, t1=.02)
    def fish(x, y, s, c, flip=False, op=1, m='o'):
        with pg.at(x, y, s, flip=flip), pg.contour(4): pg.ink(blob('-34,0! -60,-24 -62,24!'), c, 3, sh=.3); pg.ink(blob('-38,0 -6,-28 30,-20 44,2 28,20 -8,24'), c, 3, sh=.3, hi=.4); eye(pg, 24, -6, 8, 8, 1, 0, op, lw=2.4, iris='#5b3520'); mouth(pg, 38, 10, 7, m, 2)
    with pg.panel(X0, 40, PW, 380) as (w, h):
        sky(pg, w, h, '#0f4a7a', '#1f8fa8', '#7fd6cf'); rays(pg, 520, -120, 700, 26, '#d8fff6', .18, frac=.35)
        hall(pg, 640, 330, 420, 190, '#2fa39a', '#e9fbf2', '#e2607a', tiers=2); kelp(60, 390, 190); kelp(880, 390, 230); 
        ground(pg, w, h, '-20,318 300,308 620,316 940,306', '#e3cf98', lines=5); bubbles(w, 250)
        robed(pg, 640, 252, .86, True, head=lambda q: dragon_king_head(q, brow_=-10, m='smile', sweat=1), robe='#2b5fa8', trim=GOLD, belt=RED, skin='#37a79c', prayer=True)
        wukong(pg, 250, 254, .88, fit='bare', ra=(70, 110), la=(-40, 50), rh='palm', face=dict(m='grin', look=(.5, 0))); fish(810, 290, .8, '#ff9f5a', True); fish(850, 200, .55, '#ffd65c', True)
        pg.cap('The palace of the Eastern Sea, one unannounced visit later.', 14, 14, 240); pg.say('Neighbour! I need a weapon. Something with a bit of *weight* to it.', 444, 62, 230, (302, 128)); pg.say('Of course. Anything. *Please.*', 812, 92, 180, (692, 122))
    with pg.panel(X0, 434, 290, 300) as (w, h):
        sky(pg, w, h, '#1f8fa8', '#7fd6cf'); bubbles(w, h, 8)
        for x, y, a, c in ((60, 220, 30, 0), (230, 236, -40, 1), (250, 120, 20, 2)):
            with pg.at(x, y, .62, a): pg.ink(tube([(0, 110), (0, -90)], [9, 9]), '#8a3a2a', 3); pg.ink([blob('0,-140! 14,-108 8,-86! -8,-86! -14,-108'), blob('-34,-128! 0,-104 34,-128! 26,-84 -26,-84'), blob('-6,-140! 30,-130 34,-84 6,-86!')][c], '#e6edf4', 3, sh=.3)
        wukong(pg, 142, 258, .74, fit='bare', ra=(130, 160), la=(-120, -150), lh='palm', rh='palm', face=dict(m='flat', op=.4, brow_=0, look=(.2, 0), gaze=(.6, -.3)))
        pg.say('Too light. Too light. Is this a *toothpick?*', 146, 42, 200, (150, 108))
    with pg.panel(X0 + 304, 434, PW - 304, 520) as (w, h):
        sky(pg, w, h, '#0c2f5e', '#17648a', '#1f8fa8'); rays(pg, 390, 250, 700, 34, '#ffe98a', .5); kelp(560, 520, 200, '#145a5e'); kelp(30, 520, 150, '#145a5e')
        ground(pg, w, h, '-20,452 300,440 640,452', '#b79d6c')
        pg.fill(rect(300, -10, 180, 480), '#fff6c0', .35); g = rect(326, -20, 128, 480); pg.ink(g, '#33202c', 5, sh=.45, sd=.3, hi=.35)
        for y in (30, 392): pg.ink(rect(316, y, 148, 46, 8), GOLD, 4, sh=.35, hi=.7)
        for i, c in enumerate('如意金箍棒'): pg.label(c, 390, 138 + i * 54, 44, '#ffd65c', 'han', 'middle')
        wukong(pg, 178, 352, .86, fit='bare', ra=(120, 100), la=(-30, 30), rh='palm', face=dict(m='open', look=(.7, -.5), gaze=(.6, -.7), op=1.1, brow_=-10)); bubbles(w, 300, 10)
        pg.cap('In the deepest vault stood the iron that once pinned down the Milky Way. Weight: 13,500 pounds.', 14, 14, 270); pg.say('Oh, *hello.*', 84, 172, 120, (150, 214)); pg.say('If only you were a little *smaller...*', 534, 250, 160, None)
    with pg.panel(X0, 748, 290, 206) as (w, h):
        sky(pg, w, h, '#1f8fa8', '#7fd6cf'); fish(70, 130, 1, '#ff9f5a', op=1.1); fish(222, 150, .9, '#ffd65c', True, 1.1); kelp(150, 210, 90)
        with pg.at(150, 128, .7): dragon_king_head(pg, brow_=-16, m='grit', op=1.1, sweat=1)
        pg.sfx('IT SHRANK!', 146, 42, 40, '#fff', r=-3, ol='#d8322b', w=4)
    with pg.panel(X0, 968, 540, BOTTOM - 968) as (w, h):
        sky(pg, w, h, '#17648a', '#5cc4c4'); focus(pg, 270, 220, w, h, 60, '#d8fff6', .6, .55)
        for r, o in ((168, .5), (146, .7)): pg.fill(ell(270, 200, r, r * .92).difference(ell(270, 206, r * .86, r * .78)), '#ffe98a', o)
        wukong(pg, 268, 250, .98, fit='bare', ra=(120, 150), la=(-110, -80), ll=(-40, -20), rl=(50, -10), staff=(70, 215, 215, 13), face=dict(m='shout', brow_=14, look=(.2, 0)))
        for x, y, r in ((60, 340, 20), (470, 350, -30), (90, 90, 40), (480, 110, 0)): fish(x, y, .7, '#ff9f5a' if x < 300 else '#ffd65c', x > 300, 1.1)
        pg.sfx('WHOOM! WHOOM!', 270, 366, 74, r=-3, bow=8)
    with pg.panel(X0 + 554, 968, PW - 554, BOTTOM - 968) as (w, h):
        pg.fill(box(0, 0, w, h), '#ff8a4a'); rays(pg, 200, 200, 500, 22, '#ffb36b', .8)
        wkb(pg, 176, 200, 1.4, fit='bare', la=(-20, 10), ra=(96, 176), face=dict(brow_=6, op=.6, m='smirk', look=(-.3, 0), gaze=(.9, 0)))
        rays(pg, 266, 182, 44, 10, '#fff6c0', .95, r0=16); pg.ink(tube([(284, 190), (252, 176)], [5, 2]), GOLD, 2.6)
        pg.say('Smaller. Smaller. *There.*', 110, 46, 160, (150, 112))
        pg.cap('By nightfall the Dragon King had written to Heaven. The letter was mostly the word *thief.*', 14, h - 14, 330, size=17.6, anchor='bl')
    return pg

def banner(p, x, y, t, s=1, col='#d8322b', H=330):
    with p.at(x, y, s):
        p.ink(tube([(0, 0), (0, -H)], [10, 8]), '#7a4326', 3, sh=.35); p.ink(ell(0, -H - 6, 9), GOLD, 2.6, hi=.6)
        p.ink(blob(f'6,{-H+6}! 78,{-H+2} 84,{-H+10}! 80,{-H*.55} 90,-70! 66,-86 48,-66! 28,-84 8,-70!'), col, 3.2, sh=.25, hi=.2, hd=.04)
        x_, y_ = p.pt(44, -H + 48); q = p.scale()
        n = len(t)
        for i, c in enumerate(t): X, Y = p.pt(45, -H + 48 + i * min(52, (H - 130) / n)); p.raw(f'<text x="{X:.1f}" y="{Y:.1f}" text-anchor="middle" font-family="Yuji" font-size="{min(46, (H-130)/n)*q:.1f}" fill="#fff3c0">{c}</text>')
def stall(p, w, h):
    for x in range(0, int(w) + 200, 190): p.ink(rect(x - 11, -10, 22, h), '#8a5a35', 3.2, sh=.35, hi=.25)
    p.ink(rect(-10, h * .56, w + 20, 15), '#a86a35', 3, sh=.3); p.ink(rect(-10, h * .74, w + 20, 15), '#a86a35', 3, sh=.3)

def p7():
    pg = Page(7, alt="Chapter two, Havoc in Heaven. Heaven gives Monkey a job minding horses. Insulted, he raises a banner reading Great Sage Equal to Heaven, is put in charge of the peach orchard, and eats everything.")
    with pg.panel(X0, 40, PW, 400) as (w, h):
        sky(pg, w, h, '#7fb8ee', '#ffd9e6', '#fff3d9'); rays(pg, 460, 200, 800, 26, '#fff', .35); pagoda(pg, 90, 330, 92, 4); pagoda(pg, 838, 330, 92, 4); hall(pg, 470, 330, 470, 220, tiers=2)
        cloudbank(pg, -20, w + 20, 330, 42, '#fff', 90, edge='#c98f9a', ink=2.4, shc='#ffd0dc'); cloud(pg, 238, 236, .55); cloud(pg, 716, 214, .5, flip=True)
        jade(pg, 590, 354, .7, True, face=dict(look=(.5, .1)), ra=(50, 110)); dragonking(pg, 330, 382, .7, pose='kneel', prayer=True, face=dict(m='shout', brow_=-12)); minister(pg, 716, 356, .62, True, face=dict(look=(.6, 0)), prayer=True)
        chapter(pg, 22, 18, 'Chapter two', 'Havoc in Heaven', '大鬧天宮', size=48)
        pg.say('He took my *pillar!*', 196, 202, 150, (292, 264)); pg.say('Then find him a job up here. Something dull.', 600, 126, 270, (592, 212))
    with pg.panel(X0, 454, 560, 300) as (w, h):
        pg.fill(box(0, 0, w, h), '#f3c98a'); stall(pg, w, h); horse(pg, 420, 206, .78, True, 'stand', saddle=False, col='#c98a4b', contour=4); horse(pg, 60, 206, .74, False, 'stand', saddle=False, col='#8a5a45', contour=4)
        ground(pg, w, h, '-20,286 300,282 600,286', '#e0b04a')
        wukong(pg, 258, 226, .72, fit='monk', scarf=False, ra=(70, 120), la=(-60, -20), rh='palm', face=dict(hat='none', m='grin', look=(.2, 0), brow_=-4))
        pg.say('Protector of the Horses! How *high* a rank is that?', 214, 42, 270, (256, 92)); pg.say("It isn't, sir. It's below the ranks.", 478, 56, 130, (548, 130))
    with pg.panel(X0 + 574, 454, PW - 574, 300) as (w, h):
        pg.fill(box(0, 0, w, h), '#d8322b'); focus(pg, 173, 180, w, h, 60, '#7c1420', .55, .9)
        wkb(pg, 173, 196, 1.2, fit='monk', scarf=False, la=(-60, -150), ra=(60, 150), face=dict(brow_=24, op=.95, m='shout', hat='none', look=(0, 0), gaze=(0, 0)))
        pg.say("I'm a *stable boy?!*", 173, 48, 260, (173, 150), kind='shout', size=23)
    with pg.panel(X0, 768, 300, 598) as (w, h):
        sky(pg, w, h, '#ff9a5a', '#ffd98a', '#fff3cf'); rays(pg, 150, 330, 700, 26, '#fff', .3); peak(pg, 150, 640, 420, 250, '#2f8f86', '#8fc79a', seed=5)
        banner(pg, 170, 440, '齊天大聖', 1.0, H=404)
        wukong(pg, 112, 342, .72, fit='king', cape=1, la=(-50, 40), ra=(80, 170), face=dict(m='smirk', look=(-.2, 0)))
        for x, y in ((44, 462), (246, 466)): monkey(pg, x, y, .72, x > 100, face=dict(look=(.3, -.3)))
        pg.cap('He walked off the job and wrote himself a better one: *Great Sage, Equal to Heaven.*', 12, h - 12, 276, anchor='bl')
    with pg.panel(X0 + 314, 768, PW - 314, 290) as (w, h):
        sky(pg, w, h, '#bfe9d8', '#fff6d6'); peachtree(pg, 110, 300, .95, seed=5); peachtree(pg, 520, 300, 1.0, True, seed=8); ground(pg, w, h, '-20,262 300,254 640,262', '#8dbb5a', tufts=6)
        pg.ink(tube('640,150 460,168 300,160 200,176', [40, 32, 24, 12]), '#7a4a35', 3.4, sh=.35, hi=.2)
        wukong(pg, 330, 146, .66, fit='king', r=-48, legsoff=False, la=(-110, -60), ra=(80, 160), ll=(60, 40), rl=(95, 60), face=dict(m='grin', op=.5, brow_=-6), tailp=[(0, 0), (-30, 30), (-10, 60), (20, 70)])
        peach(pg, 300, 60, .8, 0, 1); 
        for x, y, r in ((250, 244, 20), (300, 254, -30), (352, 246, 60), (410, 256, 0), (208, 258, 80)): peach(pg, x, y, .5, r, 1)
        pg.cap('To keep the peace, Heaven let him have the title. Then it put him in charge of the orchard of immortal peaches.', w - 14, 14, 240, anchor='r')
    with pg.panel(X0 + 314, 1072, PW - 314, BOTTOM - 1072) as (w, h):
        sky(pg, w, h, '#5a3f8a', '#c98fc0'); stars(pg, w, 120, 16); 
        pg.ink(rect(-10, 232, w + 20, 80), '#c42033', 3, sh=.2); pg.line([(-10, 244), (w + 10, 244)], 5, GOLD, t0=1, t1=1)
        for x, r in ((70, 0), (132, 88), (500, -12), (566, 0)):
            with pg.at(x, 228, .8, r, k=1): pg.ink(blob('-14,-70! 14,-70! 14,-50 34,-26 26,4! -26,4! -34,-26 -14,-50'), '#7fc4c9', 3, sh=.3, hi=.5); pg.ink(rect(-17, -80, 34, 13, 4), GOLD, 2.4)
        for x, y, r in ((430, 214, 80), (396, 226, 0)):
            with pg.at(x, y, .8, r, k=1): pg.ink(uni(ell(0, -10, 22, 22), ell(0, -44, 13, 14)), '#d8842f', 3, sh=.3, hi=.5); pg.ink(rect(-5, -66, 10, 12, 2), '#7a4326', 2.2)
        for i in range(9): pg.ink(ell(330 + i * 9 + pg.rng.uniform(-4, 4), 226 - (i % 3) * 7, 5.5), GOLD, 2, hi=.7)
        wkb(pg, 266, 124, .86, fit='king', la=(-60, -150), ra=(60, 140), face=dict(m='open', op=.35, brow_=-10, look=(.1, 0), tilt=-10), headr=-10)
        for x, y in ((174, 60), (196, 38)): pg.ink(ell(x, y, 7), '#ffe9a8', 2, sh=0)
        pg.cap("Then the wine for the Queen Mother's banquet. Then five gourds of Lao Zi's pills of immortality, like roasted beans.", w - 14, 14, 236, anchor='r')
        pg.say('...I think I should go home now.', 96, 60, 140, (206, 122), kind='whisper') 
    return pg

def p8():
    pg = Page(8, alt="A hundred thousand soldiers of Heaven attack; Monkey fights them all. Captured at last, he cannot be harmed, so Lao Zi seals him in the Eight Trigrams Furnace for forty-nine days. His eyes turn to fire.")
    with pg.panel(X0, 40, PW, 800) as (w, h):
        sky(pg, w, h, '#a3213c', '#f2622a', '#ffc04a', '#ffe9a0'); rays(pg, 460, 400, 1100, 40, '#fff1b0', .35)
        R = random.Random(4)
        cloudbank(pg, -20, w + 20, 150, 40, '#ffcf8a', 80, edge='#a3412c', ink=2.4, shc='#f2915a')
        for i in range(13): soldier(pg, 20 + i * 74, 128 + (i % 3) * 12, .34, i > 6, col=('#3f78b8', '#7a4fa8', '#3f8f7a')[i % 3], contour=3, ang=170 + R.uniform(-12, 12))
        cloudbank(pg, -20, w + 20, 200, 44, '#ffdf9a', 120, edge='#a3412c', ink=2.6, shc='#f7a86a')
        for x, y, r, f, c in ((110, 330, -62, 0, '#3f78b8'), (820, 300, 58, 1, '#7a4fa8'), (90, 600, -112, 0, '#3f8f7a'), (842, 560, 100, 1, '#3f78b8'), (720, 690, 140, 1, '#3f8f7a'), (216, 716, -150, 0, '#7a4fa8')):
            with pg.at(x, y, 1, r): soldier(pg, 0, 60, .62, bool(f), col=c, spear=x in (110, 842), la=(-110, -140), ra=(110, 150), ll=(-50, -20), rl=(50, 20), face=dict(m='shout', brow_=-16, op=1.1))
        for r, o in ((330, .35), (300, .55), (268, .75)): pg.fill(ell(460, 430, r * 1.15, r * .74).difference(ell(460, 446, r * 1.06, r * .62)), '#fff6c8', o)
        impact(pg, 742, 420, 84, seed=5); impact(pg, 176, 470, 66, seed=8)
        wukong(pg, 456, 486, 1.55, fit='king', cape='-26,-104! 24,-104! 0,-40 -60,-10 -120,40! -140,0 -176,-6! -150,-50 -90,-90', lean=10, la=(-70, -120), ra=(98, 86), ll=(-44, -50), rl=(62, -4), staff=(103, 215, 215, 13), face=dict(m='shout', brow_=22, look=(.3, 0)), contour=6, tailp=[(0, 0), (-40, 30), (-80, 30), (-112, 0), (-108, -36)])
        cloudbank(pg, 160, 780, 756, 40, '#fff3cf', 90, edge='#a3412c', ink=2.8)
        pg.cap('Heaven sent a hundred thousand soldiers.', 18, 18, 250); pg.sfx('KRANNNG!', 660, 640, 128, r=-9, bow=22, grow=.25); pg.say('Is that *all* of you?', 250, 262, 160, (440, 262), size=24, kind='shout')
    with pg.panel(X0, 854, 300, 512) as (w, h):
        sky(pg, w, h, '#2b2f55', '#5a5f94'); pg.ink(rect(120, -10, 60, 540), '#8a93a8', 3.4, sh=.35, hi=.3)
        for q in ('286,-10! 214,90! 246,96! 176,204! 226,120! 196,112! 262,-10!',): pg.ink(blob(q), '#ffe45c', 3, sh=0)
        wkb(pg, 150, 236, 1.0, fit='king', armsback=False, la=(-20, 30), ra=(20, -30), ll=(-8, 0), rl=(8, 0), face=dict(m='smirk', op=.45, brow_=-4, hat='none', look=(.1, 0)))
        for y in (318, 344, 370): pg.ink(tube([(94, y), (150, y + 10), (208, y)], [10, 10]), '#cfd6e2', 3, sh=.3)
        for x, y, r in ((52, 300, -40), (250, 260, 30), (60, 200, -70)):
            with pg.at(x, y, .9, r): pg.ink(blob('-7,-40! 7,-40! 9,-4! 2,6! -4,-2! -9,4!'), '#e6edf4', 2.8, sh=.3); pg.ink(rect(-14, -48, 28, 9, 3), GOLD, 2.4); pg.ink(rect(-5, -68, 10, 22, 3), '#8a3a2a', 2.4)
        pg.cap('They caught him at last. Swords snapped on him. Axes bounced. Lightning tickled.', 12, 12, 276); pg.say('Bit lower. Ahh.', 226, 456, 130, (176, 300))
    with pg.panel(X0 + 314, 854, PW - 314, 250) as (w, h):
        pg.fill(box(0, 0, w, h), ('v', [(0, '#3a1a3a'), (1, '#8a2f3a')])); rays(pg, 180, 180, 400, 20, '#f2622a', .3); furnace(pg, 130, 226, .74); laozi(pg, 338, 262, .8, True, rh='palm', ra=(60, 120), face=dict(m='open', look=(.4, 0)))
        pg.say('Ate my pills, did he? Forty-nine days on a *high flame* and we shall have them back.', 496, 96, 170, (386, 142))
    with pg.panel(X0 + 314, 1118, PW - 314, BOTTOM - 1118) as (w, h):
        pg.fill(box(0, 0, w, h), '#1a0d1c'); flames(pg, 0, w, h + 10, 110, ('#5a1424', '#a3213c', '#f2622a', '#ffb52e'), n=11, ink=0, depth=20); smoke(pg, 80, 230, 1, '#33203a', 4); smoke(pg, 540, 230, 1, '#33203a', 4)
        q = Pen
        with pg.at(400, 124, 1.5):
            for s_ in (-1, 1):
                pg.fill(ell(s_ * 26, -4, 34, 26), '#f2622a', .35); pg.fill(ell(s_ * 26, -4, 24, 18), '#ffb52e', .4); eye(pg, s_ * 26, -4, 19, 14, s_, -14, .8, (0, 0), '#ff5a1f', '#ffe45c', lw=3); brow(pg, s_ * 28, -28, 24, s_, 16, 9, '#5a2a2a')
            pg.face(0, 0, 50)
        pg.cap('He wedged himself in the one corner where the draught came in. The fire never touched him. The *smoke* gave him eyes that see through lies.', 14, 14, 226)
    return pg

def hand_up(p, x, y, s=1, col='#ffcf52', fingers=1):
    """The Buddha's open right hand, palm up toward the reader."""
    with p.at(x, y, s), p.contour(6):
        sh = dark(col, .3)
        F = [('-96,-40 -128,-120 -138,-196', [50, 46, 34]), ('-44,-70 -56,-190 -58,-286', [56, 50, 38]), ('16,-78 18,-206 20,-312', [58, 52, 40]), ('74,-66 90,-180 98,-268', [54, 48, 36])]
        for c, w_ in F: p.ink(tube(c, w_), col, 4, sh=.22, hi=.3, hd=.05)
        for c, w_ in F:
            C = curve(c, 9)
            for i in (6, 12): a = C[i]; p.line([(a[0] - 16, a[1] + 3), (a[0], a[1] - 2), (a[0] + 16, a[1] + 3)], 3.4, sh)
        p.ink(tube('92,30 150,-20 186,-90', [66, 56, 38]), col, 4, sh=.22, hi=.3, hd=.05)
        p.ink(blob('-122,-50 -60,-84 0,-88 60,-84 108,-56 118,10 92,80 60,140 -60,140 -104,70 -128,10'), col, 4, sh=.2, sd=.08)
        p.fill(blob('-110,-46 -58,-76 0,-80 60,-76 100,-50 100,-20 0,-44 -108,-14'), col)
        for q in ('-108,-18 -40,-34 30,-20 84,20', '-100,26 -30,4 40,40 60,100', '84,-34 50,20 40,70 46,128'): p.line(q, 4.6, sh)

def p9():
    pg = Page(9, alt="Monkey bursts out of the furnace and wrecks Heaven. The Jade Emperor sends for the Buddha, who offers a wager: jump out of my hand and Heaven is yours.")
    with pg.panel(X0, 40, PW, 420) as (w, h):
        pg.fill(box(0, 0, w, h), ('r', .5, .62, .7, [(0, '#fff6c0'), (.35, '#ffb52e'), (.75, '#e2432f'), (1, '#5a1424')])); rays(pg, 460, 250, 900, 34, '#fff1a0', .5)
        impact(pg, 520, 250, 250, '#ffe14a', '#fffbe0', 18, 4)
        for x, y, r, s in ((180, 330, -30, .7), (760, 340, 24, .7)):
            with pg.at(x, y, s, r): pg.ink(blob('-90,-60! -30,-84! 10,-60! 60,-96! 100,-30 80,40 0,60 -70,40'), '#c9922f', 4, sh=.35, hi=.5)
        with pg.at(716, 90, .7, 24): pg.ink(blob('-90,0! -70,-36 0,-58 70,-36 90,0!'), '#c9922f', 4, sh=.35, hi=.5); pg.ink(ell(0, -66, 14), GOLD, 3)
        flames(pg, 0, w, h + 6, 90, n=14, ink=2.4, depth=10); laozi(pg, 822, 262, .66, r=0, la=(-120, -150), ra=(120, 150), pose='stand', face=dict(m='shout', op=1.1, brow_=-16, look=(-.5, 0)), sway=20)
        wukong(pg, 530, 290, 1.08, fit='king', ra=(120, 165), la=(-120, -90), ll=(-56, -80), rl=(56, -20), staff=(158, 150, 200, 12), face=dict(m='shout', brow_=22, hat='none', look=(0, 0), gaze=(0, 0)), cape=1)
        pg.sfx('BA-DOOOM!', 226, 150, 100, '#fff', r=-10, ol='#d8322b', bow=14, grow=.2); pg.cap('On the forty-ninth day they opened the lid.', w - 14, h - 14, 240, anchor='br')
    with pg.panel(X0, 474, 330, 330) as (w, h):
        sky(pg, w, h, '#ffc6b8', '#ffe9c9'); pillarrow(pg, w, h, 2, '#d8322b'); pg.ink(rect(20, 150, 290, 26, 6), '#8a3a2a', 3.4, sh=.3, hi=.3); pg.ink(rect(36, 176, 24, 170), '#8a3a2a', 3.4, sh=.35); pg.ink(rect(270, 176, 24, 170), '#8a3a2a', 3.4, sh=.35)
        with pg.group(clip=box(-10, 178, 400, 400)): jade(pg, 164, 382, .86, pose='kneel', face=dict(m='shout', brow_=-18, op=1.1, look=(.2, 0)), la=(-100, -160), ra=(100, 160))
        pg.fill(box(62, 177, 268, 190), '#5a2440', .5)
        for x, y, r in ((90, 120, 0), (220, 128, 90)): 
            with pg.at(x, y + 20, .6, r, k=1): pg.ink(blob('-14,-70! 14,-70! 14,-50 34,-26 26,4! -26,4! -34,-26 -14,-50'), '#7fc4c9', 3, sh=.3, hi=.5)
        pg.say('Somebody fetch the *Buddha!*', 166, 58, 220, (164, 216), kind='shout')
    with pg.panel(X0 + 344, 474, PW - 344, 330) as (w, h):
        sky(pg, w, h, '#ffb45a', '#ffe9a8', '#fff8dc'); rays(pg, 380, 130, 700, 36, '#fff', .45); halo(pg, 390, 106, 80, flame=1); cloudbank(pg, 180, 620, 278, 34, '#fff', 90, edge='#d99a5a', ink=2.6); lotus(pg, 390, 284, 250); buddha(pg, 390, 226, .84, face=dict(look=(-.3, .3), gaze=(-.4, .6)))
        cloud(pg, 84, 322, .5); wukong(pg, 84, 272, .36, fit='king', ra=(70, 120), la=(-40, 40), rh='point', face=dict(m='shout', brow_=18, look=(.6, -.5), hat='none'), contour=5)
        pg.say('What is it you *want*, little monkey?', 236, 32, 260, (334, 108)); pg.say("Heaven! Emperors take turns. It's *my* turn.", 116, 140, 170, (92, 206), size=18.6)
    with pg.panel(X0, 818, PW, BOTTOM - 818) as (w, h):
        sky(pg, w, h, '#f2915a', '#ffd48a', '#fff6d6'); rays(pg, 330, 330, 1000, 40, '#fff', .35)
        halo(pg, 800, 198, 175, flame=1)
        pg.ink(tube([(796, 300), (796, 390)], [96, 104]), '#ffcf52', 5, sh=.3); pg.ink(blob('1100,400! 900,364 846,352! 796,392 744,354! 690,372 560,420 440,700! 1100,700!'), '#e2532f', 5, sh=.28); pg.line('846,352 800,410 760,560', 9, GOLD, t0=1); pg.line('820,366 700,420 640,560', 6, dark('#e2532f', .4))
        cloudbank(pg, -20, 500, 500, 40, '#fff', 90, edge='#d99a5a', ink=2.6)
        with pg.at(800, 210, 1.9): buddha_head(pg, look=(-.6, .3), gaze=(-.8, .5), op=.5)
        hand_up(pg, 330, 420, 1.02); wukong(pg, 322, 366, .4, fit='king', ra=(60, 130), la=(-50, 40), face=dict(m='grin', look=(.5, -.4), hat='none'), contour=5)
        pg.say('Then a wager. Jump out of my right hand, and Heaven is *yours.*', 372, 44, 430, (690, 166)); pg.say("That? It isn't even a foot wide! *Done!*", 92, 378, 150, (296, 306)) 
    return pg

def p10():
    pg = Page(10, alt="Monkey somersaults to the end of the universe, finds five pink pillars, signs one of them and leaps back in triumph, only to see his own handwriting on the Buddha's finger.")
    with pg.panel(X0, 40, PW, 270) as (w, h):
        sky(pg, w, h, '#141a4a', '#3a3f8f', '#8f5aa8'); stars(pg, w, h, 60); speed(pg, w, h, -6, 46, '#cfe0ff', .8, 7)
        q = '-20,250 200,190 420,170 660,110'; pg.line(q, 60, '#ffe45c', t0=0, t1=.8, op=.5); pg.line(q, 30, '#fff', t0=0, t1=.8, op=.9)
        for x, y, r, o in ((250, 180, -50, .35), (430, 160, 80, .5), (570, 140, 200, .7)):
            with pg.group(o): wukong(pg, x, y, .34, r=r, fit='king', ll=(60, -20), rl=(80, 0), la=(90, 120), ra=(80, 100), face=dict(hat='none'), tailp=False)
        wukong(pg, 740, 150, .72, fit='king', r=20, lean=40, ra=(130, 110), la=(-60, -90), ll=(-60, -80), rl=(-20, -60), rh='fist', face=dict(m='open', brow_=8, look=(.7, 0), hat='none'), cape='-26,-104! 24,-104! -30,-60 -90,-30 -170,0! -160,-40 -196,-66! -120,-90', headr=-30)
        pg.cap('Thirty-six thousand miles. Then again. Then again.', 14, 14, 230); pg.say("I'm *off!*", 640, 44, 110, (782, 96))
    with pg.panel(X0, 324, 540, 640) as (w, h):
        sky(pg, w, h, '#3b3f94', '#c9789a', '#ffc9a8'); stars(pg, w, 220, 26); C = '#f7b38f'
        for x, y0, wd in ((56, 210, 84), (160, 96, 92), (274, 40, 98), (388, 86, 92), (490, 190, 84)):
            g = blob(f'{x-wd/2},700! {x-wd/2},{y0+70} {x-wd*.36},{y0+14} {x},{y0} {x+wd*.36},{y0+14} {x+wd/2},{y0+70} {x+wd/2},700!'); pg.ink(g, ('v', [(0, C), (.7, '#f29a86'), (1, '#b8627a')]), 4.4, sh=0); pg.fill(g.difference(mv(g, -wd * .22, 0)), '#a84f6a', .45)
            for k in (.32, .6): Y = y0 + 640 * k; pg.line([(x - wd * .34, Y + 4), (x, Y - 4), (x + wd * .34, Y + 4)], 4, '#a84f6a')
        cloudbank(pg, -20, w + 20, 560, 44, '#e9b9d6', 140, edge='#7a3f6a', ink=2.8, shc='#c98fb8'); cloud(pg, 90, 470, .6, '#f4cfe2', '#7a3f6a'); cloud(pg, 470, 486, .6, '#f4cfe2', '#7a3f6a', flip=True)
        for i, c in enumerate('齊天大聖到此一遊'): pg.label(c, 285 if i < 4 else 253, 214 + (i % 4) * 36, 32, INK, 'han', 'middle')
        cloud(pg, 366, 452, .62, '#ffe98a', '#a8742e'); wukong(pg, 366, 384, .52, True, fit='king', ra=(120, 140), la=(-40, 40), face=dict(m='smirk', look=(.4, -.3), hat='none'), front=lambda p: None)
        pg.ink(tube([(322, 318), (302, 296)], [7, 5]), '#8a4b2a', 2.4); pg.ink(blob('306,302! 296,304 288,288! 302,290'), INK, 1)
        pg.cap('At the end of everything stood five pink pillars. He signed the middle one: *The Great Sage was here.*', 14, 14, 214); pg.cap('Then, since nobody was looking, he left a second and less dignified signature at the base.', w - 14, h - 14, 330, anchor='br')
    with pg.panel(X0 + 554, 324, PW - 554, 640) as (w, h):
        sky(pg, w, h, '#ffb45a', '#ffe9a8'); rays(pg, 183, 250, 700, 30, '#fff', .4); halo(pg, 183, 206, 128, flame=1); rb(buddha, pg, 183, 214, 1.4, face=dict(look=(-.1, .4), gaze=(-.2, .9), op=.5), ra=(20, 30), la=(-20, 20))
        cloud(pg, 92, 612, .7); wukong(pg, 92, 552, .5, fit='king', ra=(70, 120), la=(-40, 40), rh='point', face=dict(m='grin', look=(.4, -.5), hat='none'))
        pg.say("Been there. Signed it. Tell the old man to *pack!*", 124, 376, 190, (104, 448)); pg.say('You never left.', 284, 60, 140, (232, 154))
    with pg.panel(X0, 978, 440, BOTTOM - 978) as (w, h):
        sky(pg, w, h, '#ffd98a', '#fff3cf'); C = '#ffcf52'
        pg.ink(blob('60,420! 70,240 90,130 150,110 200,140 206,240 214,420!'), dark(C, .12), 5, sh=.25); pg.ink(blob('300,420! 306,260 330,170 384,160 420,200 440,420!'), dark(C, .12), 5, sh=.25)
        pg.ink(blob('150,420! 150,200 164,60 230,20 296,60 312,200 314,420!'), C, 5.5, sh=.22, hi=.35, hd=.05)
        for y in (150, 160, 290, 300): pg.line([(174, y + 4), (232, y - 4), (290, y + 4)], 4, dark(C, .4))
        for i, c in enumerate('齊天大聖到此一遊'): pg.label(c, 246 if i < 4 else 216, 194 + (i % 4) * 25, 23, INK, 'han', 'middle')
        pg.cap('On the middle finger, still wet:', 14, 14, 160)
    with pg.panel(X0 + 454, 978, PW - 454, BOTTOM - 978) as (w, h):
        pg.fill(box(0, 0, w, h), '#8fd3ee'); focus(pg, 233, 190, w, h, 70, '#1f5f9c', .52, .85)
        wkb(pg, 233, 200, 1.55, fit='king', la=(-50, -150), ra=(50, 150), lh='palm', rh='palm', face=dict(brow_=-18, op=1.25, m='o', look=(0, .1), gaze=(0, .5), hat='none', eyes='w'))
        pg.say('...Oh.', 92, 60, 100, (180, 170), size=26)
    return pg

def p11():
    pg = Page(11, alt="The Buddha turns his hand over and it falls as a five-peaked mountain on top of Monkey, who is pinned beneath it for five hundred years.")
    with pg.panel(X0, 40, PW, 960) as (w, h):
        sky(pg, w, h, '#2a1a4a', '#8a2f5a', '#f2783a', '#ffcf6a'); rays(pg, 460, 760, 1300, 40, '#ffe9a0', .3)
        C = '#ffcf52'
        with pg.contour(7):
            pg.ink(blob('1000,-60! 700,-60! 640,60 660,150 1000,220!'), '#e2532f', 5, sh=.3)
            for c, wd in (('250,270 170,400 128,560', [104, 92, 70]), ('372,300 330,480 312,680', [116, 102, 78]), ('500,310 500,510 498,730', [120, 106, 82]), ('624,290 664,470 686,650', [112, 100, 76]), ('300,170 180,220 70,330', [110, 92, 70])): pg.ink(tube(c, wd), C, 5, sh=.3, hi=.35, hd=.05)
            pg.ink(blob('230,170 300,70 460,20 640,40 740,130 716,250 640,340 460,366 300,344 216,270'), C, 5, sh=.25, sd=.08, hi=.3, hd=.03); pg.fill(blob('250,230 460,150 690,220 670,310 620,340 460,352 300,334 240,280'), C)
            for q in ('330,250 350,290 340,330', '440,262 452,300 446,344', '560,260 566,300 562,340'): pg.line(q, 5, dark(C, .4))
        for x, b, wd, hh, sd in ((128, 1000, 190, 330, 1), (312, 1010, 220, 260, 2), (498, 1010, 230, 214, 3), (690, 1010, 220, 290, 4), (850, 1000, 190, 390, 5)): peak(pg, x, b, wd * 1.25, hh, '#5a4a6a', '#c98a6a', 4, seed=sd)
        for x, y, s in ((90, 610, .9), (330, 720, .7), (520, 790, .8), (700, 690, .9), (860, 560, .8)): cloud(pg, x, y, s, '#ffe3b0', '#8a3f3a', seed=x)
        speed(pg, w, h, 90, 36, '#fff1b0', .5, 8)
        wukong(pg, 470, 912, .46, fit='king', r=-8, la=(-150, -170), ra=(150, 170), lh='palm', rh='palm', ll=(-40, -10), rl=(40, 10), face=dict(m='shout', brow_=-18, op=1.2, look=(0, -.6), gaze=(0, -.7), hat='none'), halo='#fff3c0')
        pg.sfx('DOOOOM', 280, 560, 190, '#fff', r=-6, ol='#d8322b', w=10, bow=24, grow=.25, d=(8, 11)); pg.cap('The Buddha simply turned his hand over.', w - 18, 18, 220, anchor='r')
    wd = (PW - 2 * G) / 3
    for i, (t, bg) in enumerate(((('#8fd3ee', '#e9fff0'), 'spring'), (('#f2a05a', '#ffe0a0'), 'autumn'), (('#8fa8d6', '#eef4ff'), 'snow'))):
        with pg.panel(X0 + i * (wd + G), 1014, wd, BOTTOM - 1014) as (w, h):
            sky(pg, w, h, *t); K = ('#4f8f6a', '#a86a45', '#7f8fb0')[i]
            pg.ink(blob(f'-20,400! -20,80 60,20 150,-10 240,30 330,90 330,400! 214,400! 210,250 150,212 92,250 84,400!'), K, 4, sh=.28, hi=.25, hd=.03); pg.lines(['40,60 60,140 40,200', '250,70 238,150 262,230', '150,20 160,90 140,170'], 5, dark(K, .5))
            pg.fill(blob('92,400! 96,256 150,218 206,256 210,400!'), '#2a1a2e')
            dx = 72 if i == 2 else 0; pg.ink(rot(rect(120 + dx, 74, 64, 92, 3), -3, (150 + dx, 110)), '#ffd23c', 3, sh=.2)
            for j, c in enumerate('唵嘛呢叭咪吽'): X, Y = pg.pt(139 + dx + (1 - j // 3) * 26, 100 + (j % 3) * 27); pg.raw(f'<text x="{X:.0f}" y="{Y:.0f}" font-family="WenKai" font-size="24" text-anchor="middle" fill="#b0202a">{c}</text>')
            with pg.at(150, 286, .82): wk_head(pg, hat='moss', moss=i > 0, brow_=(20, 0, -14)[i], op=(1, .7, .45)[i], m=('grit', 'flat', 'frown')[i], look=((.2, 0), (-.3, .1), (.1, .2))[i], gaze=((.3, 0), (-.5, 0), (.6, .3))[i])
            if i == 0: 
                for _ in range(16): x, y = pg.rng.uniform(0, w), pg.rng.uniform(0, h); pg.ink(ell(x, y, 5, 3, 30), '#ff9fb6', 1.6, sh=0)
            if i == 1:
                for _ in range(16): x, y = pg.rng.uniform(0, w), pg.rng.uniform(0, h); pg.ink(rot(blob(f'{x-8},{y}! {x},{y-5} {x+9},{y}! {x},{y+5}'), pg.rng.uniform(0, 180), (x, y)), '#e2532f', 1.6, sh=0)
            if i == 2:
                pg.ink(blob('-20,110! -20,60 60,0 150,-30 240,10 330,70 330,110! 250,64! 226,90 200,40! 150,50 100,36! 76,80 50,60!'), '#fff', 3, sh=.1, shc='#b7c6e6')
                with pg.at(150, 286, .82): pg.ink(blob('-46,-44! -30,-66 0,-76 32,-66 48,-44! 20,-52 0,-48 -20,-54'), '#fff', 3, sh=.1, shc='#b7c6e6')
                for _ in range(30): pg.fill(ell(pg.rng.uniform(0, w), pg.rng.uniform(0, h), pg.rng.uniform(2, 5)), '#fff')
            if i == 0: pg.cap('The hand became a mountain.', 10, 10, w - 20, size=17.6, pad=8)
            if i == 1: pg.cap('The mountain stayed.', 10, 10, w - 20, size=17.6, pad=8)
            if i == 2: pg.cap('For *five hundred years.*', 10, 10, w - 20, size=17.6, pad=8); pg.say('Hello? Anybody?', 92, 126, 130, (128, 240), size=18.6)
    return pg

def city(p, w, y, seed=2, col=('#c4502c', '#a83a3a', '#8a3f5a'), wall='#ffe2b8', lit=False):
    R = random.Random(seed)
    for row in range(3):
        x = -40 + row * 30
        while x < w + 60:
            ww = R.uniform(90, 150); yy = y + row * 34; hh = R.uniform(34, 50); p.ink(box(x - ww * .38, yy - hh, x + ww * .38, yy + 80), wall, 2.6, sh=.25)
            for q in (-.2, .2): p.fill(rect(x + ww * q - 7, yy - hh * .62, 14, 16), '#ffd23c' if lit else '#7a3a4a')
            roof(p, x, yy - hh * .8, ww, 28, col[(row + int(x)) % 3], '#5a2440'); x += ww * 1.02

def p12():
    pg = Page(12, alt="Chapter three, The Monk from the East. The bodhisattva Guanyin seeks a pilgrim to fetch the scriptures. In the Tang court the monk Xuanzang volunteers and sets out alone.")
    with pg.panel(X0, 40, PW, 440) as (w, h):
        sky(pg, w, h, '#35408a', '#c9789a', '#ffc08a', '#ffe9c0'); stars(pg, w, 140, 20); disc(pg, 640, 190, 128, '#fff0c0', '#ffe9b0')
        range_(pg, w, 372, [90, 140, 110, 160, 120, 90], '#6a5f9a', '#f2b59a', ink=2.2, hatch=0); pagoda(pg, 130, 400, 92, 6, '#8a3f5a', '#ffd9a8'); city(pg, w, 398, lit=True)
        cloud(pg, 640, 330, 1.35, '#fff', '#c98fa8'); guanyin(pg, 640, 226, .84, flip=False, ra=(50, 110), la=(-14, 30), rh='palm', face=dict(look=(-.3, .3), gaze=(-.4, .8)), front=lambda p, nk: None)
        chapter(pg, 22, 20, 'Chapter three', 'The Monk from the East', '取經人', size=48)
        pg.cap('Far in the West the Buddha kept a library of scriptures that could ease the sorrows of the world.', 22, 172, 280)
        pg.say('If we *deliver* them, nobody will value them. Somebody must walk all the way and *ask.*', 806, 318, 196, (690, 122))
    with pg.panel(X0, 494, PW, 380) as (w, h):
        sky(pg, w, h, '#f7cf8a', '#fff0cf'); pillarrow(pg, w, h, 5, '#a51f33', dw=30); ground(pg, w, h, '-20,316 460,312 940,316', '#c98a5a', lines=0); pg.ink(poly((250, 400), (330, 312), (590, 312), (670, 400)), '#c42033', 3, sh=0)
        throne(pg, 176, 236, .92); taizong(pg, 176, 272, .84, ra=(60, 110), rh='palm', face=dict(m='open', look=(.5, 0)))
        for i, (x, f, d) in enumerate(((456, True, dict(look=(-.4, .5), gaze=(-.8, .8), brow_=-10, m='flat')), (564, True, dict(look=(.5, .3), gaze=(.9, .3), brow_=-12, m='flat')), (668, False, dict(look=(-.5, .4), gaze=(-.8, .6), m='flat', brow_=-12)))): minister(pg, x, 290, .74, f, prayer=True, face=d, robe=('#5a8fc4', '#7a9a5a', '#a86a8a')[i])
        sanzang(pg, 814, 282, .86, True, hat=False, staff=False, prayer=True, face=dict(look=(.3, .1), op=.7))
        pg.say('Who will walk to the *Western Heaven* and bring them back?', 350, 56, 230, (228, 116)); pg.say('...', 540, 64, 60, (560, 122)); pg.say('I am nobody in particular. But I will go.', 724, 56, 190, (800, 122)) 
    with pg.panel(X0, 888, 410, BOTTOM - 888) as (w, h):
        sky(pg, w, h, '#ffb86a', '#ffe9b8'); cloud(pg, 330, 210, .6); taizong(pg, 108, 330, 1.0, ra=(50, 88), rh='palm', face=dict(look=(.5, .2), op=.6)); sanzang(pg, 306, 344, .98, True, staff=False, ra=(40, 84), rh='palm', face=dict(look=(.4, .3), op=.6))
        pg.ink(blob('186,244! 236,244! 226,272 196,272'), '#5fb7a8', 3.2, sh=.3, hi=.5); pg.fill(ell(211, 246, 21, 4), '#c42033')
        for x, y in ((206, 222), (214, 230), (210, 212)): pg.fill(ell(x, y, 2.8), '#7a4326')
        pg.cap('Dust from the road went into the farewell cup.', 14, 14, 210)
        pg.say('Drink. A pinch of home outweighs a mountain of foreign gold.', 238, 426, 290, (150, 260), size=19)
    with pg.panel(X0 + 424, 888, PW - 424, BOTTOM - 888) as (w, h):
        sky(pg, w, h, '#4a3f8a', '#d9688a', '#ffb06a', '#ffe0a0'); disc(pg, 360, 250, 74, '#ff6a3d', '#ffd98a'); range_(pg, w, 346, [90, 150, 80, 130], '#7a5f9a', '#f2a58a', ink=2.4, hatch=0)
        ground(pg, w, h, '-20,372 140,350 300,362 520,336', '#a8653f', tufts=5, tcol='#6a5a3a', lines=5)
        horse(pg, 236, 322, .42, rider=rider_sz(), gait='walk', col='#d9b48a'); pg.fill(ell(240, 380, 90, 7), '#5a2440', .35)
        pg.say('How long will it take, Master?', 112, 54, 160, None, size=18.8); pg.say('Two years. Perhaps three.', 338, 104, 170, (248, 214)); pg.cap('It took *fourteen.*', w - 14, h - 14, 200, anchor='br')
    return pg

def talisman(p, x, y, s=1, r=-3):
    with p.at(x, y, s, r):
        p.ink(rect(-36, -52, 72, 104, 3), '#ffd23c', 3, sh=.15)
        for j, c in enumerate('唵嘛呢叭咪吽'): X, Y = p.pt(14 - (j // 3) * 29, -22 + (j % 3) * 31); p.raw(f'<text x="{X:.0f}" y="{Y:.0f}" font-family="WenKai" font-size="{27*p.scale():.1f}" text-anchor="middle" fill="#b0202a" transform="rotate({math.degrees(math.atan2(p.M[-1][1,0], p.M[-1][0,0])):.0f} {X:.0f} {Y:.0f})">{c}</text>')

def p13():
    pg = Page(13, alt="The monk, now called Sanzang, finds Monkey's head sticking out of the mountain, removes the golden seal, and Monkey explodes free after five hundred years and kneels to him.")
    with pg.panel(X0, 40, 530, 400) as (w, h):
        sky(pg, w, h, '#8fd3ee', '#fdf3d6'); range_(pg, w, 330, [150, 210, 260], '#5aa79c', '#e6f4dc', wd=1.9)
        pg.ink(blob('560,-20! 420,30 360,120 330,240 320,420! 560,420!'), '#5f8f6a', 4, sh=.28, hi=.25, hd=.03); ground(pg, w, h, '-20,352 260,346 560,356', '#c9a15f', tufts=5)
        horse(pg, 150, 262, .66, rider=rider_sz(face=dict(m='o', brow_=-12, look=(.6, 0), gaze=(.7, 0), op=1)), gait='stand', col='#d9b48a')
        pg.fill(blob('440,380! 438,300 480,268 526,296 530,380!'), '#2a1a2e')
        with pg.at(484, 324, .56): wk_head(pg, hat='moss', moss=1, look=(-.5, 0), gaze=(-.6, 0), m='shout', brow_=-6)
        pg.say('*Master! Master!* What *kept* you?', 392, 72, 190, (478, 280), kind='shout', size=21)
    with pg.panel(X0 + 544, 40, PW - 544, 400) as (w, h):
        pg.fill(box(0, 0, w, h), '#2a1a2e'); pg.ink(blob('-20,-20! 400,-20! 400,420! 350,420! 344,240 300,130 188,96 80,130 36,240 30,420! -20,420!'), '#5f8f6a', 4, sh=.25)
        with pg.at(188, 282, 1.6): wk_head(pg, hat='moss', moss=1, look=(-.1, .1), m='grin', brow_=-6, op=.95)
        for x, s_ in ((52, 1), (330, -1)): palm(pg, (x, 382), 180 + s_ * 14, 1.5, FUR, 3, s_)
        pg.say("Get me out and I'll walk you to the West. Bodyguard. Cook. *Anything.*", 188, 62, 280, (170, 180))
    with pg.panel(X0, 454, 270, 330) as (w, h):
        sky(pg, w, h, '#8fc8f2', '#eaf8ff'); speed(pg, w, h, -20, 16, '#fff', .9, 5); pg.ink(blob('-20,420! -20,250 100,236 200,252 300,240 300,420!'), '#5f8f6a', 4, sh=.2); 
        sanzang(pg, 78, 262, .74, staff=False, ra=(90, 140), rh='palm', la=(-20, 20), face=dict(look=(.5, -.4), gaze=(.4, -.6), m='o', op=1)); talisman(pg, 204, 116, .8, 24); rays(pg, 204, 116, 92, 16, '#ffe45c', .8, r0=52)
        pg.cap('Six golden words. He bowed, and the wind took them.', 12, h - 12, 246, anchor='bl')
    with pg.panel(X0, 798, 270, BOTTOM - 798) as (w, h):
        sky(pg, w, h, '#ffb86a', '#fff0c4'); rays(pg, 135, 300, 600, 24, '#fff', .35); ground(pg, w, h, '-20,500 130,492 300,500', '#c9a15f')
        wukong(pg, 118, 436, .92, fit='bare', lean=24, la=(30, 120), ra=(46, 122), lh='fist', rh='fist', ll=(-10, -86), rl=(72, -4), face=dict(m='smile', look=(.3, .3), op=.35, tilt=10), headr=14)
        pg.say("Master. I'm *out.*", 128, 92, 120, (150, 258), size=22)
        pg.cap('He had been waiting five hundred years to say it.', 12, h - 12, 246, anchor='bl', size=17.6, pad=8)
    with pg.panel(X0 + 284, 454, PW - 284, BOTTOM - 454) as (w, h):
        pg.fill(box(0, 0, w, h), ('r', .5, .5, .8, [(0, '#fff9d8'), (.3, '#ffd23c'), (.65, '#f2622a'), (1, '#7c1f3a')])); rays(pg, 318, 470, 1100, 36, '#fff3b0', .5); impact(pg, 318, 470, 330, '#ffe14a', '#fffbe0', 20, 6)
        for x, y, s, r in ((90, 190, 1.0, 20), (560, 150, 1.2, -30), (80, 560, 1.3, 60), (580, 520, 1.1, 10), (180, 800, 1.6, -20), (470, 820, 1.7, 30), (320, 90, .8, 80), (600, 740, .8, 50), (30, 380, .7, 0), (480, 60, .6, 10)):
            with pg.at(x, y, s, r, k=1.2): pg.ink(blob('-56,-30! -10,-52! 40,-40! 58,4! 24,44! -34,38! -62,6!'), '#5f8f6a', 3.6, sh=.38, sd=.25, hi=.4)
        wukong(pg, 316, 500, 1.55, fit='bare', ra=(140, 160), la=(-140, -160), ll=(-58, -30), rl=(50, -60), face=dict(m='shout', brow_=16, look=(0, -.2), gaze=(0, -.2), op=1.05), tailp=[(0, 0), (-40, 30), (-86, 22), (-104, -24), (-84, -60)], contour=6, halo='#fff6c8')
        pg.sfx('KRAKA-', 220, 150, 130, '#fff', r=-10, ol='#d8322b', w=8, bow=10); pg.sfx('THOOOM!', 340, 830, 168, '#ffd23c', r=-6, w=9, bow=20, grow=.2, d=(7, 10))
    return pg

def bandit(p, x, y, s=1, flip=False, col='#8a5a3a', **k):
    def hat(p_, X, Y): p_.ink(blob('-48,-20! -52,-50 -26,-70 0,-74 26,-70 52,-50 48,-20! 0,-34'), RED, 3, sh=.3); p_.ink(blob('46,-34! 74,-52 84,-34! 66,-30 78,-12! 48,-24!'), RED, 2.6, sh=.3)
    global _bh
    soldier(p, x, y, s, flip, col, **{**dict(face=dict(hat=hat, beard=lambda p_, X, Y: beard_black(p_, X, Y, L=.72, w=1.8), m='shout', brow_=20)), **k})

def p14():
    pg = Page(14, alt="Monkey kills six bandits and Sanzang is horrified. Tricked into wearing a pretty hat, Monkey finds a gold band fixed on his head that tightens when his master chants.")
    with pg.panel(X0, 40, 560, 340) as (w, h):
        sky(pg, w, h, '#ffcf8a', '#fff3d0'); [bamboo(pg, x, 300, 330, 13) for x in (30, 80, 380, 520)]; ground(pg, w, h, '-20,286 280,280 600,288', '#a8b05a', tufts=6)
        for x, y, c in ((268, 262, '#6a5a7a'), (184, 270, '#8a5a3a'), (100, 262, '#5a7a5a'), (230, 306, '#7a4a4a'), (140, 312, '#4a6a7a'), (52, 308, '#8a7a3a')): bandit(pg, x, y - 18, .6, False, c, ang=164)
        wukong(pg, 446, 274, .84, True, fit='pilgrim', scarf=False, ra=(40, 60), la=(-50, 50), face=dict(hat='none', m='grin', look=(.5, 0), brow_=2))
        pg.say('Your money *and* your horse!', 150, 50, 200, (180, 140)); pg.say('Six robbers? Lovely. Let us share what *you* have stolen.', 408, 46, 230, (430, 102), size=19)
    with pg.panel(X0 + 574, 40, PW - 574, 340) as (w, h):
        pg.fill(box(0, 0, w, h), '#ffd23c'); focus(pg, 173, 170, w, h, 60, '#d8322b', .5, .95, 14); impact(pg, 173, 175, 120, '#fff', '#ffe98a', 16, 9)
        for x, y, r in ((56, 76, -50), (292, 84, 50), (44, 268, -120), (304, 270, 130), (180, 44, 10), (180, 306, 170)):
            with pg.at(x, y, 1, r): bandit(pg, 0, 34, .34, spear=False, la=(-110, -140), ra=(110, 150), ll=(-50, -20), rl=(50, 20))
        pg.sfx('WHAM!', 173, 212, 122, '#fff', r=-8, ol='#1a1220', w=8, bow=8, grow=.2)
    with pg.panel(X0, 394, PW, 300) as (w, h):
        sky(pg, w, h, '#b9a7d6', '#ffe3d0'); [bamboo(pg, x, 280, 300, 13) for x in (60, 880, 830)]; ground(pg, w, h, '-20,256 460,250 940,258', '#a8b05a', tufts=6)
        sanzang(pg, 240, 262, .86, staff=False, ra=(60, 130), la=(-60, -130), rh='palm', lh='palm', face=dict(m='shout', brow_=-18, op=1.1, look=(.5, 0), gaze=(.5, 0)))
        wukong(pg, 664, 270, .84, True, fit='pilgrim', scarf=False, ra=(20, -20), la=(-40, 50), face=dict(hat='none', m='frown', look=(-.2, 0), gaze=(-.8, -.3), brow_=8, op=.6))
        pg.say('You *killed* them!', 112, 52, 130, (206, 122)); pg.say('They were going to kill *us.*', 508, 42, 220, (628, 122))
        pg.say('You could have chased them off! Is there *no* mercy in you?', 452, 172, 220, (280, 136)); pg.say("Five hundred years, and *this* is the thanks I get? I'm going home!", 806, 92, 190, (704, 142), size=19)
    with pg.panel(X0, 708, 420, 312) as (w, h):
        sky(pg, w, h, '#bfe6d6', '#fff6d6'); ground(pg, w, h, '-20,270 200,264 460,272', '#8dbb5a', tufts=5)
        sanzang(pg, 96, 270, .8, staff=False, ra=(50, 92), rh='palm', face=dict(look=(.5, .1), gaze=(.4, .2), brow_=-8, op=.6)); wukong(pg, 330, 282, .82, True, fit='pilgrim', scarf=False, ra=(60, 110), la=(-60, 10), rh='palm', face=dict(hat='none', m='open', look=(.5, .1), op=1, brow_=-8))
        with pg.at(216, 206, .72, -6): pg.ink(blob('-54,14! -50,-30 -24,-56 0,-62 24,-56 50,-30 54,14! 0,4'), '#4a5fb0', 3.6, sh=.3, hi=.4); pg.ink(tube('-56,14 0,4 56,14', [16, 16]), GOLD, 3.4, sh=.3, hi=.6); pg.ink(ell(0, -64, 9), RED, 3)
        rays(pg, 216, 196, 80, 14, '#ffe45c', .7, r0=48); pg.cap('He was back by lunch. Guanyin had left him a gift.', 12, 10, 250, size=17.2, pad=8); pg.say('For *me?*', 338, 52, 120, (334, 116))
    with pg.panel(X0 + 434, 708, PW - 434, 312) as (w, h):
        pg.fill(box(0, 0, w, h), '#5a1f5a'); rays(pg, 330, 190, 600, 34, '#8a2f7a', .8)
        sanzang(pg, 92, 276, .84, hat=True, staff=False, prayer=True, face=dict(op=.1, m='flat', look=(.4, .3), brow_=-10))
        for i in range(6): pg.label('唵嘛呢叭咪吽'[i], 126 + i * 30, 92 - math.sin(i / 5 * math.pi) * 40, 30, '#ffd23c', 'mantra', 'middle', .95)
        wkb(pg, 344, 176, 1.12, fit='pilgrim', scarf=False, la=(-120, 168), ra=(120, -168), lh='palm', rh='palm', face=dict(m='shout', brow_=-14, op=.12, look=(0, 0)), headr=-8)
        for a in range(0, 360, 30): 
            if not 60 < a < 120: q = (344 + math.cos(rad(a)) * 112, 150 + math.sin(rad(a)) * 92); pg.line([q, (344 + math.cos(rad(a)) * 142, 150 + math.sin(rad(a)) * 118)], 7, '#ffd23c', t0=.8, t1=.1)
        pg.sfx('AAAARGH!', 226, 296, 66, '#fff', r=-3, ol='#d8322b', w=5, bow=5)
    with pg.panel(X0, 1034, 520, BOTTOM - 1034) as (w, h):
        sky(pg, w, h, '#f2a56a', '#ffe0b0'); wkb(pg, 380, 172, 1.35, fit='pilgrim', scarf=False, la=(-20, 20), ra=(60, 170), rh='point', face=dict(m='grit', brow_=-4, op=.7, look=(-.4, 0), gaze=(-.8, 0)))
        pg.say('Who taught you *that?*', 208, 52, 170, (308, 158)); pg.cap('The hat fell to pieces. Under it was a band of gold, and it had already taken root.', 14, h - 14, 230, anchor='bl')
    with pg.panel(X0 + 534, 1034, PW - 534, BOTTOM - 1034) as (w, h):
        sky(pg, w, h, '#f2a56a', '#ffe0b0'); rb(sanzang, pg, 262, 206, 1.25, staff=False, la=(-20, 20), ra=(20, 10), face=dict(op=.55, m='smile', look=(-.3, .1), gaze=(-.5, .1), brow_=-6))
        pg.say('Will you *listen* now?', 96, 56, 130, (206, 180)); pg.say('...Yes.', 74, 252, 110, (-6, 236), size=19)
    return pg

def p15():
    pg = Page(15, alt="A river dragon swallows the horse and is turned into a white horse to replace it. Then Monkey disguises himself as a bride to catch a pig monster, Zhu Bajie, who turns out to be waiting for the pilgrims.")
    with pg.panel(X0, 40, PW, 440) as (w, h):
        sky(pg, w, h, '#2f5f8f', '#8fc8d6', '#e9f6e6'); peak(pg, 60, 420, 330, 470, '#3b6f7a', '#a8cfc4', 4, seed=3); peak(pg, 880, 420, 330, 460, '#3b6f7a', '#a8cfc4', 4, seed=6); waterfall(pg, 742, 0, 70, 340)
        with pg.at(920, 0, 1, 0, True): dragon(pg, '330,480 230,420 220,300 350,250 470,320 560,250 510,130 590,110', 74, col='#eaf3ff', mane='#4fb0d0', hs=1.2)
        with pg.at(236, 128, .62, 70): pg.ink(blob('-42,-60! 40,-58! 46,10 30,30! 0,24 -30,32! -48,8'), '#e2432f', 3, sh=.3); pg.line('-44,12 -28,24 0,16 28,22 43,6', 5, GOLD, t0=1, t1=1)
        sea(pg, w, 350, 90, '#2f8fa8', rows=3, amp=16); splash(pg, 600, 372, 1.2); splash(pg, 420, 392, .8)
        pg.ink(blob('-20,460! -20,330 70,316 160,336 190,400 200,460!'), '#7d8a86', 4, sh=.3, hi=.3); wukong(pg, 84, 254, .56, fit='pilgrim', ra=(100, 130), la=(-60, -20), staff=(130, 130, 130), face=dict(m='shout', brow_=18, look=(.5, -.4)))
        pg.sfx('GULP!', 470, 74, 96, '#8fe6f2', r=-6, bow=8); pg.say('That was our *horse!*', 92, 84, 150, (96, 160)); pg.cap('Eagle\'s Sorrow Gorge.', w - 14, 14, 240, anchor='r')
    with pg.panel(X0, 494, 380, 380) as (w, h):
        sky(pg, w, h, '#ffd9e6', '#fff6e0'); rays(pg, 100, 120, 600, 26, '#fff', .5); cloud(pg, 90, 356, 1, '#fff', '#d98fa8'); guanyin(pg, 92, 250, .74, ra=(70, 116), rh='fist', face=dict(look=(.5, .2), gaze=(.5, .4)), holdr=lambda p, q: p.line([q, (q[0] + 26, q[1] - 40), (q[0] + 66, q[1] - 44), (q[0] + 92, q[1] - 14)], 7, '#4a9a52', t0=1))
        horse(pg, 268, 292, .6, True, 'stand', nod=16); 
        for x, y in ((210, 190), (330, 178), (276, 150), (356, 250), (190, 260)): impact(pg, x, y, 13, '#ffe45c', '#fff', 4, x, 2.4)
        pg.say('You ate his horse. You can *be* his horse.', 268, 58, 190, (142, 134))
    with pg.panel(X0 + 394, 494, PW - 394, 380) as (w, h):
        pg.fill(box(0, 0, w, h), ('v', [(0, '#7c1f3a'), (1, '#c4502c')])); 
        for x in (40, 180, 330): pg.ink(tube([(x, -6), (x, 44)], [4, 4]), INK, 1); pg.ink(ell(x, 70, 26, 30), '#ff6a3d', 3, sh=.25, hi=.6); pg.ink(rect(x - 13, 36, 26, 8, 2), GOLD, 2.4); pg.ink(rect(x - 13, 96, 26, 8, 2), GOLD, 2.4)
        X, Y = pg.pt(300, 236); pg.raw(f'<text x="{X:.0f}" y="{Y:.0f}" font-family="{FF["mantra"][0]}" font-size="84" text-anchor="middle" fill="#ffd23c">囍</text>'); ground(pg, w, h, '-20,330 260,326 560,330', '#6a2a2f', lines=0, sh=0); pg.ink(rect(20, 268, 250, 78, 8), '#a51f33', 3.4, sh=.3); pg.ink(rect(20, 254, 250, 24, 10), '#ff8fa3', 3, sh=.2)
        robed(pg, 150, 230, .8, head=lambda q: None, robe='#e2432f', trim=GOLD, belt=GOLD, pose='kneel', prayer=True, inner='#ffe9b8'); tail(pg, (112, 250), [(0, 0), (-38, 20), (-66, -8), (-60, -44)])
        with pg.at(150, 118, .8), pg.contour(5): pg.ink(blob('0,-74 44,-62 58,-10 70,60 86,84! 40,76 0,90! -40,76 -86,84! -70,60 -58,-10 -44,-62'), '#ff5a45', 3.4, sh=.28, hi=.35, hd=.04); pg.lines(['-20,-50 -30,10 -40,66', '24,-50 32,10 40,66'], 3, dark('#ff5a45', .4)); pg.line('-84,82 -40,75 0,88 40,75 84,82', 6, GOLD, t0=1, t1=1)
        pg.ink(rect(392, 40, 140, 300), '#3a1420', 4, sh=.2); pig(pg, 432, 268, .82, True, ra=(80, 120), la=(-60, -110), rh='palm', lh='palm', face=dict(m='open', op=.35, brow_=-10, look=(.4, .1), hat=1), headr=-6, contour=5)
        for x, y in ((372, 178), (352, 146)): pg.ink(blob(f'{x},{y+14}! {x-15},{y-2} {x-8},{y-14} {x},{y-6}! {x+8},{y-14} {x+15},{y-2}'), '#ff8fa3', 2.6, sh=.2)
        pg.say("*Wife!* I'm home! Give us a kiss!", 300, 60, 160, (386, 142)); pg.cap("At Gao village, a monster had married the farmer's daughter.", 12, h - 12, 330, size=17.6, anchor='bl')
    with pg.panel(X0, 888, 450, BOTTOM - 888) as (w, h):
        pg.fill(box(0, 0, w, h), '#ffb43a'); focus(pg, 225, 250, w, h, 60, '#d8322b', .62, .9)
        pg.ink(blob('20,470! 0,330 30,250! 60,300 120,290 200,300 230,360 236,480!'), '#ff5a45', 4, sh=.28); wkb(pg, 128, 236, 1.18, fit='pilgrim', scarf=False, la=(-50, -140), ra=(50, 100), rh='palm', face=dict(m='grin', op=.8, brow_=2, look=(.6, 0), gaze=(.6, 0)))
        pig(pg, 336, 408, 1.08, True, ra=(30, -40), la=(-100, -150), rh='palm', lh='palm', face=dict(m='shout', op=1.25, brow_=-20, look=(.3, 0), sweat=1), lean=-8, contour=5)
        pg.say('Hello, *husband.*', 128, 62, 170, (122, 150), size=22); pg.sfx('EEEEK!', 334, 100, 72, '#fff', r=6, ol='#5a1f5a', w=5)
    with pg.panel(X0 + 464, 888, PW - 464, BOTTOM - 888) as (w, h):
        sky(pg, w, h, '#8fd3ee', '#fdf3d6'); ground(pg, w, h, '-20,400 240,392 500,402', '#8dbb5a', tufts=7); 
        wukong(pg, 96, 326, .86, fit='pilgrim', la=(-40, 50), ra=(30, 60), staff=(10, 90, 210), face=dict(m='smirk', look=(.6, 0), op=.5))
        pig(pg, 310, 364, .98, True, ll=(-40, -86), rl=(60, -30), ra=(60, 130), la=(20, 100), rh='palm', lh='palm', face=dict(m='open', op=1, brow_=-14, look=(.3, -.2), gaze=(.4, -.4)))
        pg.say("The *Scripture Monk?* Why didn't you say so? I've been waiting for him for years!", 286, 70, 290, (292, 206)); pg.say('Is there lunch?', 390, 438, 160, (330, 318), size=19)
    return pg

def p16():
    pg = Page(16, alt="A red-haired river monster attacks Pig, then learns who they are and joins as Friar Sand. His necklace of skulls becomes a raft. The five pilgrims walk west into the sunset.")
    with pg.panel(X0, 40, PW, 430) as (w, h):
        sky(pg, w, h, '#c98a3a', '#ffdc9a', '#fff3d0'); range_(pg, w, 230, [60, 90, 50, 100, 70], '#b98a6a', '#ffe3b8', ink=2.2, hatch=0)
        sea(pg, w, 230, 210, '#d9962f', '#fff3cf', rows=5, amp=22); splash(pg, 560, 320, 1.8, '#f2c46a', foam='#fff3cf'); 
        pg.ink(rect(764, 118, 92, 130, 8), '#9fa6a0', 4, sh=.3, hi=.4); pg.label('流沙河', 810, 0, 1, INK, 'han'); 
        for i, c in enumerate('流沙河'): pg.label(c, 810, 160 + i * 36, 34, '#7c2230', 'han', 'middle')
        sand(pg, 590, 300, 1.06, wild=1, legsoff=True, lean=-6, ra=(84, 100), la=(-110, -150), stf=(158, 170, 150), rh='fist', lh='palm', flip=True, face=dict(m='shout', brow_=22, look=(.4, 0), op=1.05), contour=6)
        pig(pg, 262, 276, .94, lean=8, ra=(96, 110), la=(-70, -30), rk=(128, 120, 130), face=dict(m='shout', brow_=-16, op=1.05, look=(.5, 0), sweat=1)); splash(pg, 268, 392, 1.1, '#f2c46a', foam='#fff3cf')
        pg.ink(blob('-20,460! -20,330 50,322 110,346 126,460!'), '#a8744a', 4, sh=.3); wukong(pg, 56, 272, .46, fit='pilgrim', la=(-40, 50), ra=(30, 50), face=dict(m='smirk', look=(.6, 0), op=.5))
        pg.sfx('RAAAARGH!', 540, 398, 86, '#fff', r=-4, ol='#d8322b', bow=10); pg.cap('The River of Flowing Sands. Not even a goose feather will float on it.', 14, 14, 300); pg.say("He's *good!* Monkey, *help!*", 406, 54, 150, (316, 120)); pg.say('In a minute.', 92, 134, 140, (66, 172), size=18.4)
    with pg.panel(X0, 484, 420, 330) as (w, h):
        sky(pg, w, h, '#ffdc9a', '#fff3d0'); sea(pg, w, 270, 70, '#d9962f', '#fff3cf', rows=2, amp=14); cloud(pg, 90, 306, .9); moksa(pg, 88, 230, .66, ra=(80, 100), rh='point', face=dict(look=(.5, 0)))
        sand(pg, 306, 300, .96, True, wild=1, legsoff=True, ra=(10, 0), la=(-10, 0), stf=None, face=dict(m='o', brow_=-10, look=(.4, 0), op=1, gaze=(.4, 0)))
        pg.say('Wujing! *This* is the monk you were told to wait for!', 128, 50, 220, (104, 120)); pg.say('...Oh.', 334, 48, 90, (306, 88))
    with pg.panel(X0 + 434, 484, PW - 434, 330) as (w, h):
        sky(pg, w, h, '#f2a56a', '#ffe9c0'); disc(pg, 390, 110, 46, '#ff6a3d', '#ffd98a'); sea(pg, w, 230, 40, '#d9962f', '#fff3cf', rows=1, amp=14)
        for i in range(9): x = 92 + i * 38; pg.at; skull(pg, x, 266 + (i % 2) * 5, .4, glow=None, jaw=2)
        horse(pg, 330, 196, .4, gait='stand', saddle=True); sanzang(pg, 236, 188, .42, prayer=True, staff=False, face=dict(op=.2, m='flat', brow_=-8)); sand(pg, 130, 186, .42, stf=(180, 130, 130), ra=(35, 60), face=dict(m='smile', op=.7)); sea(pg, w, 292, 60, '#d9962f', '#fff3cf', rows=2, amp=14)
        pg.cap("He took off his necklace: nine skulls, from the nine pilgrims who had come before. It made an excellent raft.", 14, 14, 380, size=17.8)
    with pg.panel(X0, 828, PW, BOTTOM - 828) as (w, h):
        sky(pg, w, h, '#4a2a6a', '#d9486a', '#ff8a4a', '#ffd48a'); disc(pg, 610, 270, 196, '#ffef9a', '#ffd06a'); cloud(pg, 150, 120, .9, '#ffb08a', '#a83a5a'); cloud(pg, 820, 90, .7, '#ffb08a', '#a83a5a', flip=True); wisps(pg, w, (220, 290, 330), '#ffd9a0', .6)
        range_(pg, w, 470, [100, 150, 90, 130, 170, 100], '#8a3f6a', '#ff9a6a', ink=2.4, hatch=0); ground(pg, w, h, '-20,452 200,428 460,436 700,420 940,440', '#5a2a4a', sh=.1, lines=4, tufts=9, tcol='#7a3a5a')
        sand(pg, 130, 334, .66, load=True, stf=None, ra=(140, 170), la=(-20, 20), ll=(-22, -26), rl=(24, 4), face=dict(m='smile', op=.6)); pig(pg, 310, 338, .68, rk=(196, 130, 130), rkat='r', ra=(60, 130), ll=(-22, -26), rl=(26, 4), face=dict(m='frown', op=.6, brow_=-10))
        horse(pg, 530, 338, .7, rider=rider_sz()); wukong(pg, 770, 330, .74, staff=(104, 150, 150), ra=(60, 160), la=(-40, 40), ll=(-26, -30), rl=(28, 2), face=dict(m='grin', look=(-.4, 0), gaze=(-.6, 0)))
        pg.say('How far *is* it, exactly?', 312, 100, 170, (316, 190)); pg.say('For me? One jump. For him? *Thirty-six thousand miles.*', 748, 94, 260, (766, 172)); pg.say('So we just... *walk?*', 116, 142, 130, (136, 196)) 
        pg.cap('And so there were five.', w - 16, h - 16, 300, anchor='br')
    return pg

def bone(p, x, y, L, r=0, s=1, col='#fbf4df'):
    with p.at(x, y, s, r): p.ink(uni(rect(-L / 2, -5, L, 10), *[ell(q * L / 2, d, 8, 7) for q in (-1, 1) for d in (-6, 6)]), col, 2.8, sh=.25)
def deadtree(p, x, y, s=1, flip=False, col='#4a3a55'):
    with p.at(x, y, s, flip=flip): p.ink(uni(tube('0,0 -8,-60 12,-120 -4,-190 20,-250', [34, 24, 18, 12, 3]), tube('6,-110 50,-140 60,-190 96,-210', [14, 10, 7, 2]), tube('0,-160 -40,-190 -46,-230', [10, 7, 2]), tube('54,-160 90,-160 110,-140', [7, 5, 2])), col, 3.2, sh=.4)
def ribs(p, x, y, s=1, r=0, col='#fbf4df'):
    with p.at(x, y, s, r):
        for i in range(5): p.ink(ell(0, -34 + i * 17, 34 - abs(i - 1.5) * 4, 11).difference(ell(0, -38 + i * 17, 27 - abs(i - 1.5) * 4, 8)), col, 2.4, sh=.25)
        p.ink(rect(-6, -48, 12, 110, 5), col, 2.6, sh=.3)

def p17():
    pg = Page(17, alt="Chapter four, Lady White Bone. In a barren land the Master is hungry and Monkey flies off for fruit. A bone demon disguised as a maiden brings lunch. Monkey returns, sees the skull beneath the face, and strikes.")
    with pg.panel(X0, 40, PW, 420) as (w, h):
        sky(pg, w, h, '#2f2a55', '#7a5f8f', '#c9a8a8', '#e6d0b8'); disc(pg, 700, 110, 46, '#f7ecd0', '#e6d0f0'); range_(pg, w, 330, [170, 260, 140, 230, 180, 280], '#4f456f', '#b79ab0', 2.6, seed=6)
        cloudbank(pg, -20, w + 20, 316, 24, '#cbb6cf', 50, edge='#6a5a8a', ink=2.2); ground(pg, w, h, '-20,352 240,332 520,344 940,330', '#8a7a86', lines=6); deadtree(pg, 60, 370, 1.0); deadtree(pg, 880, 366, .9, True)
        for x, y, r in ((190, 392, 20), (640, 398, -30), (730, 380, 70)): bone(pg, x, y, 40, r, .8)
        skull(pg, 150, 376, .3, -20, None); 
        horse(pg, 560, 312, .5, True, 'stand', rider=rider_sz(face=dict(op=.5, m='frown', brow_=-10))); pig(pg, 700, 314, .52, True, face=dict(m='frown', op=.4, brow_=-12)); sand(pg, 792, 312, .5, True, load=True, stf=None)
        wukong(pg, 330, 298, .62, ra=(60, 130), la=(-40, 50), rh='point', face=dict(m='open', look=(.5, 0), brow_=6))
        chapter(pg, 22, 20, 'Chapter four', 'Lady White Bone', '白骨精', size=50)
        pg.say('I am so very *hungry.*', 600, 64, 170, (566, 188)); pg.say("I'll find us lunch. Stay *here.* Talk to no one. *Especially* anyone nice.", 182, 236, 200, (296, 206), size=19)
    with pg.panel(X0, 474, 320, 400) as (w, h):
        sky(pg, w, h, '#1c1838', '#5a2a5a'); rays(pg, 160, 180, 500, 22, '#7a3a7a', .5); cloudbank(pg, -20, w + 20, 342, 30, '#8a6f9f', 90, edge='#2a1a3a', ink=2.6)
        with pg.at(160, 260, 1.0), pg.contour(5):
            pg.ink(blob('0,-150 60,-130 90,-40 110,60 130,160! -130,160! -110,60 -90,-40 -60,-130'), '#20182e', 3); pg.ink(blob('-50,-6! 0,-20 50,-6! 80,80 96,180! -96,180! -80,80'), '#e9e2f5', 3.4, sh=.25); ribs(pg, 0, 50, .95)
            pg.ink(blob('-50,-6! -16,0 -30,90 -40,180! -96,180! -80,80'), '#cbb8dc', 3, sh=.25); pg.ink(blob('50,-6! 16,0 30,90 40,180! 96,180! 80,80'), '#cbb8dc', 3, sh=.3)
            skull(pg, 0, -70, 1.05, 0)
            for q in (-1, 1): pg.ink(blob(f'{q*30},-116! {q*66},-150 {q*92},-140! {q*70},-122 {q*52},-96!'), GOLD, 2.8, hi=.6)
        pg.say('One bite of that monk, and I live for *ever.*', 160, 54, 220, (160, 132)) 
    with pg.panel(X0 + 334, 474, PW - 334, 400) as (w, h):
        sky(pg, w, h, '#c9b6d6', '#f2dcd0'); range_(pg, w, 280, [110, 160, 120], '#8f7fa8', '#e0cdd0', 2.2, hatch=0); ground(pg, w, h, '-20,316 300,306 620,318', '#a8958f', lines=4); deadtree(pg, 556, 330, .7, True)
        maiden(pg, 126, 292, .9, ra=(40, 92), la=(10, 60), rh='fist', face=dict(m='smile', look=(.5, .1)))
        pg.ink(blob('158,290! 246,290! 236,336 168,336'), '#c98a4b', 3.2, sh=.3); pg.line(arc(202, 290, 42, 180, 360, ry=48), 7, INK, t0=1, t1=1); pg.line(arc(202, 290, 42, 180, 360, ry=48), 3.6, '#c98a4b', t0=1, t1=1)
        for x in (178, 202, 226): pg.ink(ell(x, 284, 15, 12), '#fffbe8', 2.8, sh=.2)
        pig(pg, 340, 310, .82, True, ra=(80, 120), la=(-60, -120), rh='palm', lh='palm', face=dict(m='open', op=1.1, brow_=-12, look=(.5, 0))); sanzang(pg, 480, 304, .8, True, staff=False, prayer=True, face=dict(look=(.5, 0), m='smile'))
        for x, y, s in ((290, 116, 1), (398, 104, 1.2)): pg.ink(scl(blob(f'{x},{y+14}! {x-15},{y-2} {x-8},{y-14} {x},{y-6}! {x+8},{y-14} {x+15},{y-2}'), s, s, (x, y)), '#ff8fa3', 2.6, sh=.2)
        pg.say('Good sirs, you look *hungry.*', 118, 48, 180, (128, 112)); pg.say('A miracle! A miracle with *dumplings!*', 384, 46, 250, (346, 136))
    with pg.panel(X0, 888, 420, BOTTOM - 888) as (w, h):
        pg.fill(box(0, 0, w, h), '#ff9a3a'); rays(pg, 210, 260, 700, 30, '#ffd23c', .8)
        clipL = box(-10, 0, 214, 500); clipR = box(214, 0, 440, 500)
        with pg.group(clip=clipL): rb(maiden, pg, 214, 236, 1.75, face=dict(look=(0, 0), gaze=(-.2, 0), m='smile'), la=(-20, 10), ra=(20, 0))
        with pg.group(clip=clipR):
            pg.fill(box(214, 0, 440, 500), '#3a1440'); rays(pg, 214, 236, 700, 26, '#7a2f7a', .6); pg.ink(blob('214,110 300,130 330,240 350,500! 214,500!'), '#20182e', 4); ribs(pg, 214, 420, 1.7); skull(pg, 214, 240, 1.75, 0)
        pg.faces.clear(); pg.line([(214, -10), (218, 140), (210, 300), (214, 500)], 9, '#fff', t0=1, t1=1)
        pg.cap('Monkey came back with the peaches, and with the eyes the furnace had given him.', 12, h - 12, 396, anchor='bl')
    with pg.panel(X0 + 434, 888, PW - 434, BOTTOM - 888) as (w, h):
        pg.fill(box(0, 0, w, h), '#e2432f'); focus(pg, 270, 270, w, h, 60, '#5a1424', .55, .9, 12); impact(pg, 312, 300, 150, seed=12)
        with pg.at(352, 340, 1, 62): maiden(pg, 0, 0, .7, True, la=(-100, -140), ra=(110, 150), face=dict(op=.1, m='o'))
        wukong(pg, 128, 330, .98, lean=16, ra=(70, 96), la=(-80, -110), ll=(-34, -40), rl=(52, -6), staff=(74, 150, 130), face=dict(m='shout', brow_=22, look=(.5, .1), gaze=(.5, .3)))
        pg.sfx('WHAKK!', 356, 128, 104, r=-7, bow=8, grow=.2); pg.say('She was bringing us *lunch!*', 372, 432, 170, (492, 400))
    return pg

def p18():
    pg = Page(18, alt="The bone demon returns as an old woman, then as an old man. Monkey strikes both, knowing it will cost him. The disguise falls away to a pile of bones, but Pig whispers that it is a trick.")
    wd = (PW - 2 * G) / 3
    with pg.panel(X0, 40, wd, 330) as (w, h):
        sky(pg, w, h, '#9f93bf', '#e6d6d0'); ground(pg, w, h, '-20,286 160,280 320,288', '#a8958f'); deadtree(pg, 256, 300, .72)
        pg.ink(tube([(196, 320), (188, 190)], [8, 9]), '#7a4326', 3); granny(pg, 126, 262, .82, lean=12, ra=(40, 78), rh='fist', face=dict(m='cry', brow_=-18, look=(.4, .1), tear=1))
        pg.say('Daughter? Has anyone seen my *daughter?*', 132, 52, 210, (146, 122))
    with pg.panel(X0 + wd + G, 40, wd, 330) as (w, h):
        pg.fill(box(0, 0, w, h), '#e2432f'); focus(pg, 148, 170, w, h, 50, '#5a1424', .5, .95, 12); impact(pg, 148, 176, 128, seed=3); pg.sfx('WHAKK!', 148, 204, 92, r=-9, bow=6, grow=.2)
        pg.cap('A second husk. The demon slipped away again.', 12, h - 12, w - 24, anchor='bl', size=17.4)
    with pg.panel(X0 + 2 * (wd + G), 40, wd, 330) as (w, h):
        sky(pg, w, h, '#9f93bf', '#e6d6d0'); ground(pg, w, h, '-20,286 160,280 320,288', '#a8958f'); deadtree(pg, 40, 300, .7, True)
        pg.ink(tube([(112, 320), (102, 186)], [8, 10]), '#7a4326', 3); oldman(pg, 174, 262, .82, True, lean=8, ra=(40, 78), rh='fist', face=dict(m='frown', brow_=-20, op=.45, look=(.4, .2)))
        pg.say('First my child. Now my poor old *wife...*', 158, 50, 210, (160, 118))
    with pg.panel(X0, 384, PW, 330) as (w, h):
        pg.fill(box(0, 0, w, h), ('h', [(0, '#5a1f5a'), (.5, '#1c1838'), (1, '#2f5a4a')])); rays(pg, 460, 200, 800, 30, '#fff', .06)
        with pg.group(.55): sanzang(pg, 130, 272, .9, staff=False, prayer=True, face=dict(op=.1, m='flat', brow_=6)); 
        for i in range(6): pg.label('唵嘛呢叭咪吽'[i], 180 + i * 26, 96 - math.sin(i / 5 * math.pi) * 34, 25, '#ffd23c', 'mantra', 'middle', .8)
        with pg.group(.8): skull(pg, 800, 176, 1.15, 6, hair=1)
        wkb(pg, 460, 196, 1.45, scarf=False, la=(-24, 20), ra=(24, -10), face=dict(m='grit', brow_=-4, op=.75, look=(0, .1), gaze=(.3, .2))); tears(pg, 556, 116, 16)
        pg.say('If I strike, Master will say the *spell.*', 258, 262, 190, (392, 206), kind='think'); pg.say("If I don't, he will be *eaten.*", 660, 262, 170, (540, 206), kind='think')
    with pg.panel(X0, 728, 540, BOTTOM - 728) as (w, h):
        pg.fill(box(0, 0, w, h), ('r', .55, .45, .75, [(0, '#fff6c0'), (.4, '#ff8a3a'), (1, '#7c1424')])); rays(pg, 310, 290, 800, 32, '#fff3b0', .5); impact(pg, 320, 290, 220, '#ffe14a', '#fffbe0', 18, 2)
        skull(pg, 356, 196, 1.15, 14); ribs(pg, 330, 372, 1.2, -14)
        for x, y, L, r in ((200, 180, 90, 40), (470, 250, 90, -60), (210, 470, 80, -20), (456, 440, 90, 30), (330, 520, 70, 80), (490, 120, 70, 10)): bone(pg, x, y, L, r)
        wukong(pg, 112, 420, 1.02, lean=20, ra=(120, 100), la=(-70, -110), ll=(-34, -50), rl=(56, -4), staff=(106, 180, 120), face=dict(m='shout', brow_=22, look=(.5, -.1), tear=0))
        pg.sfx('KRAKK!', 392, 592, 128, '#fff', r=-6, ol='#d8322b', bow=10, grow=.2); pg.cap('He struck anyway.', 14, 14, 240, size=20)
    with pg.panel(X0 + 554, 728, PW - 554, 380) as (w, h):
        sky(pg, w, h, '#c9b6d6', '#f2dcd0'); ground(pg, w, h, '-20,318 200,310 400,320', '#a8958f'); ribs(pg, 60, 344, .6, 80); skull(pg, 120, 344, .5, -16, None); bone(pg, 180, 356, 50, 10); bone(pg, 28, 366, 46, -30)
        rb(sanzang, pg, 268, 216, .96, True, staff=False, la=(-20, 20), ra=(30, 60), face=dict(op=1, m='o', brow_=-16, look=(.4, .3), gaze=(.5, .7)))
        pg.say('But... these are *bones.*', 118, 60, 170, (232, 196)); pg.say('A demon, Master. All *three* of them.', 96, 246, 160, (-6, 286), size=18.6)
    with pg.panel(X0 + 554, 1122, PW - 554, BOTTOM - 1122) as (w, h):
        sky(pg, w, h, '#7a5f8f', '#c9a8b8'); rb(sanzang, pg, 288, 172, .94, True, staff=False, la=(-20, 20), ra=(20, 0), face=dict(op=.55, m='frown', brow_=14, look=(0, 0), gaze=(.6, 0)))
        pig(pg, 122, 316, 1.0, ra=(38, 95), la=(-20, 20), rh='palm', face=dict(m='smile', op=.45, brow_=-6, look=(.7, 0), gaze=(.6, 0)))
        pg.say('He made it *look* like bones. To fool you.', 146, 46, 240, (160, 136), kind='whisper', size=18.8)
    return pg

def p19():
    pg = Page(19, alt="Sanzang banishes Monkey, who bows to him from all four sides and flies home weeping. Without him the Master is turned into a tiger, and Pig must trick Monkey into coming back.")
    with pg.panel(X0, 40, PW, 310) as (w, h):
        sky(pg, w, h, '#7a6a9f', '#d9b8b8'); range_(pg, w, 240, [90, 140, 100, 150, 110], '#6a5f8f', '#c9a8b8', 2.2, hatch=0); ground(pg, w, h, '-20,262 400,254 940,264', '#9a8792', lines=4); deadtree(pg, 868, 284, .6, True)
        horse(pg, 256, 206, .62, rider=rider_sz(face=dict(brow_=20, m='shout', look=(.5, .1), op=.8), ra=(70, 96), rh='point')); wukong(pg, 660, 238, .72, True, ra=(50, 110), la=(-50, -110), rh='palm', lh='palm', face=dict(m='open', brow_=-18, op=1, look=(.5, -.2), gaze=(.5, -.3)))
        pg.say('Three killings in one morning. You are no disciple of mine. *Go.*', 452, 52, 260, (282, 106)); pg.say('Master, it was *one* demon!', 820, 60, 160, (702, 128))
    with pg.panel(X0, 364, PW, 430) as (w, h):
        pg.fill(box(0, 0, w, h), ('r', .5, .55, .7, [(0, '#f2dcd0'), (.6, '#9f8fb8'), (1, '#3a2f5a')])); pg.fill(ell(460, 370, 420, 66), '#6a5a86', .6)
        for x, f, s, o in ((252, False, .8, 1), (668, True, .8, 1)): wukong(pg, x, 330, s, f, lean=46, la=(60, 110), ra=(66, 116), lh='palm', rh='palm', ll=(-6, -90), rl=(60, -30), face=dict(m='flat', op=.12, brow_=-16, look=(.3, .5), tear=1), headr=20, scarf=False)
        for x, f in ((120, False), (800, True)): wukong(pg, x, 296, .62, f, lean=46, la=(60, 110), ra=(66, 116), lh='palm', rh='palm', ll=(-6, -90), rl=(60, -30), face=dict(m='flat', op=.12, brow_=-16, look=(.3, .5), tear=1), headr=20, scarf=False)
        sanzang(pg, 460, 340, .92, staff=False, prayer=True, face=dict(op=.12, m='frown', brow_=-12, look=(0, .3)))
        pg.cap('Sanzang turned his back. So Monkey plucked three hairs, became four, and bowed from every side at once. Now, whichever way he turned, his Master had to see him say goodbye.', w / 2, 12, 740, anchor='c')
    with pg.panel(X0, 808, 330, 260) as (w, h):
        sky(pg, w, h, '#2f3f7a', '#6f8fc0', '#a8c8dc'); sea(pg, w, 180, 80, '#2f6f9c', rows=3, amp=12); cloud(pg, 150, 158, .6, '#fff', flip=True); wukong(pg, 150, 118, .42, True, la=(-20, 20), ra=(20, 0), face=dict(m='cry', op=.4, brow_=-18, look=(.2, .4), tear=1.4))
        pg.cap('He wept the whole width of the Eastern Ocean.', 12, h - 12, 260, anchor='bl')
    with pg.panel(X0 + 344, 808, PW - 344, 260) as (w, h):
        pg.fill(box(0, 0, w, h), ('v', [(0, '#3a2f4a'), (1, '#7a5a5a')])); pg.ink(rect(-10, 226, w + 20, 50), '#5a4450', 3, sh=0)
        tiger(pg, 178, 180, 1.35, hat=1, m='frown', b_=-14)
        for x in range(76, 300, 34): pg.ink(tube([(x, 64), (x, 232)], [8, 8]), '#8a93a8', 2.8, sh=.35, hi=.4)
        pg.ink(rect(62, 54, 234, 15, 5), '#8a93a8', 3, sh=.3); pg.ink(rect(62, 224, 234, 15, 5), '#8a93a8', 3, sh=.3)
        pig(pg, 408, 216, .64, True, ra=(60, 150), la=(-20, 20), rh='palm', face=dict(m='flat', op=1, brow_=-16, look=(.5, .1), sweat=1)); sand(pg, 512, 214, .6, True, stf=None, ra=(10, 0), la=(-10, 0), face=dict(m='flat', brow_=-6, look=(.5, .1), op=.8))
        pg.cap('Without him they lasted a few days. Then an ogre turned the Master into a *tiger.*', 12, 10, 330, size=17.4, pad=8) ; pg.say('Someone should fetch Monkey.', 446, 30, 240, (420, 84), size=18.4)
    with pg.panel(X0, 1082, PW, BOTTOM - 1082) as (w, h):
        sky(pg, w, h, '#8fd3d1', '#e9fff0'); peak(pg, 780, 300, 420, 300, '#2f8f86', '#cfeec2', seed=3); waterfall(pg, 740, 60, 76, 200); ground(pg, w, h, '-20,238 460,230 940,240', '#8dbb5a', tufts=8); peachtree(pg, 62, 246, .5)
        pig(pg, 216, 216, .7, ra=(50, 110), la=(-50, 30), rh='palm', face=dict(m='open', op=.5, brow_=-6, look=(.5, 0))); wkb(pg, 640, 142, .98, True, scarf=False, la=(-60, -150), ra=(60, 150), face=dict(m='shout', op=1.1, brow_=24, look=(.4, 0), gaze=(.5, 0)))
        pg.say("I told that ogre you'd be angry. He said if *you* ever came, he'd skin you for a rug.", 426, 70, 260, (262, 128)); pg.say('He said *WHAT?!*', 806, 70, 150, (700, 142), kind='shout', size=23)
    return pg

def p20():
    pg = Page(20, alt="Monkey defeats the ogre and master and disciple make up. Chapter five, The Mountain of Flames: a wall of fire blocks the road, and only Princess Iron Fan's plantain fan can put it out. She blows Monkey away.")
    with pg.panel(X0, 40, PW, 300) as (w, h):
        sky(pg, w, h, '#ffb86a', '#ffe9c0', '#fff6e0'); rays(pg, 470, 140, 800, 28, '#fff', .4); ground(pg, w, h, '-20,256 400,246 940,258', '#a8b05a', tufts=6)
        with pg.at(120, 254, .8, k=1): pg.ink(blob('-110,10 -80,-34 -20,-46 50,-40 100,-14 120,12'), '#8a7a3a', 3.4, sh=.35); pg.line([(-40, -20), (-26, -8)], 4); pg.line([(-26, -20), (-40, -8)], 4); pg.line([(-6, -20), (8, -8)], 4); pg.line([(8, -20), (-6, -8)], 4); pg.ink(blob('-60,-34! -84,-70 -70,-84! -50,-60 -40,-42!'), '#f3e3b8', 3, sh=.3); pg.ink(blob('20,-44! 34,-80 54,-84! 48,-60 44,-40!'), '#f3e3b8', 3, sh=.3)
        for x, y in ((60, 190), (120, 176), (180, 196)): impact(pg, x, y, 13, '#ffe45c', '#fff', 5, x, 2.4)
        sanzang(pg, 420, 232, .8, staff=False, ra=(50, 92), rh='palm', face=dict(op=.6, brow_=-14, m='smile', look=(.5, .1))); wukong(pg, 590, 244, .8, True, ra=(30, 40), la=(-40, 50), face=dict(m='smirk', op=.6, look=(.4, 0), brow_=0))
        pg.cap('It was a short fight.', 14, 14, 200); pg.say('I was *wrong* about you.', 330, 48, 170, (400, 112)); pg.say('I know. Get on the horse, Master.', 730, 72, 190, (628, 128))
    with pg.panel(X0, 354, PW, 520) as (w, h):
        sky(pg, w, h, '#5a1424', '#c2302a', '#ff8a3a', '#ffd06a'); range_(pg, w, 420, [260, 330, 280, 380, 300], '#7c1f2a', '#e2532f', 3, seed=4, hatch=1); flames(pg, -20, w + 20, 420, 270, n=12, seed=2, ink=3); smoke(pg, 80, 170, 1.0, '#5a2a3a', 3); smoke(pg, 850, 150, 1.0, '#5a2a3a', 3)
        ground(pg, w, h, '-20,428 300,418 600,430 940,420', '#8a3f2a', lines=5, sh=.15)
        horse(pg, 330, 402, .54, rider=rider_sz(face=dict(op=.5, m='o', brow_=-16))); pig(pg, 160, 392, .6, ra=(120, 170), la=(-20, 20), rh='palm', face=dict(m='shout', op=.6, brow_=-18, sweat=1)); sand(pg, 500, 396, .58, stf=(180, 150, 130), face=dict(m='flat', op=.6)); wukong(pg, 660, 396, .64, ra=(120, 160), la=(-50, 50), rh='palm', face=dict(m='flat', op=.6, look=(.6, -.2)))
        chapter(pg, 22, 20, 'Chapter five', 'The Mountain of Flames', '火焰山', size=50)
        pg.cap('Two hundred and fifty miles of fire, right across the road.', w - 18, 20, 270, anchor='r'); pg.say('I can smell bacon. Is that *me?*', 148, 210, 170, (170, 272)); pg.say('Only the plantain fan can put it out. I know who *owns* one.', 696, 200, 230, (668, 292))
    with pg.panel(X0, 888, 420, BOTTOM - 888) as (w, h):
        sky(pg, w, h, '#2f6f6a', '#8fc8a8'); pg.ink(blob('-40,520! -40,40 90,30 190,60 260,160 270,520!'), '#4a6a6a', 4, sh=.3); pg.ink(blob('-10,520! 0,180 70,120 150,130 208,220 214,520!'), '#1d2a35', 3.4, sh=0); ground(pg, w, h, '-20,424 200,414 460,426', '#7a8a6a', tufts=4)
        princess(pg, 112, 366, .94, la=(-40, 60), ra=(84, 96), rh='point', face=dict(m='shout', look=(.4, 0))); wukong(pg, 326, 386, .8, True, ra=(50, 100), la=(-40, 50), rh='palm', face=dict(m='grin', op=.7, brow_=-8, look=(.5, 0)))
        pg.say('*You!* You had my son taken away to be a *monk!*', 176, 52, 300, (128, 176)); pg.say('With *excellent* prospects. May I borrow your fan?', 302, 148, 200, (318, 240), size=18.8)
    with pg.panel(X0 + 434, 888, PW - 434, BOTTOM - 888) as (w, h):
        sky(pg, w, h, '#1f7f8f', '#8fd8c8', '#e9fff0'); speed(pg, w, h, -24, 60, '#fff', .8, 9, (.4, .9))
        for q in ('60,420 160,300 260,330 230,400 180,360 260,230 420,150', '40,340 150,220 300,210 420,80', '120,460 280,420 400,300 480,210'): pg.line(q, 22, '#fff', t0=0, t1=.1, op=.8); pg.line(q, 8, '#5fc4b0', t0=0, t1=.1)
        plantain(pg, 60, 480, 1.0, 34); wukong(pg, 340, 150, .74, r=140, la=(-120, -150), ra=(120, 150), lh='palm', rh='palm', ll=(-50, -20), rl=(50, 30), face=dict(m='shout', op=1.2, brow_=-20, look=(0, 0), gaze=(0, 0)))
        pg.sfx('FWOOOOSH!', 236, 380, 100, '#fff', r=-14, ol='#1f8f7a', bow=16, grow=.35); pg.cap('One wave of it. He came down seventeen thousand miles away.', w - 12, h - 8, 250, anchor='br', size=17.6, pad=9)
    return pg

def p21():
    pg = Page(21, alt="Monkey becomes an insect, slips into the princess's tea and kicks from inside until she lends the fan. The fan is a fake; he must fight her husband, the giant white bull. At last forty-nine waves of the real fan bring rain.")
    wd = (PW - 2 * G) / 3
    with pg.panel(X0, 40, wd, 320) as (w, h):
        sky(pg, w, h, '#1f7f8f', '#8fd8c8'); speed(pg, w, h, 0, 26, '#fff', .7, 7); plantain(pg, 24, 330, .72, 26); wukong(pg, 206, 282, .8, la=(-40, 50), ra=(40, 60), face=dict(m='smirk', op=.45, brow_=-2, look=(-.4, 0)))
        pg.cap('He came back with a wind-stopping pill.', 10, 10, w - 20, size=17.6, pad=9); pg.say('Do go on. It *is* a warm day.', 106, 276, 170, (188, 196), size=18.8)
    with pg.panel(X0 + wd + G, 40, wd, 320) as (w, h):
        sky(pg, w, h, '#f2c9a0', '#ffe9d0'); pg.ink(rect(-10, 252, w + 20, 90), '#a51f33', 3, sh=0); pg.ink(ell(148, 262, 124, 22), '#e9f3ee', 3, sh=.2); pg.ink(blob('58,150! 238,150! 224,232 186,262 110,262 72,232'), '#5fb7a8', 4, sh=.28, hi=.4); pg.ink(ell(148, 150, 91, 24), '#e9f7f2', 3.2, sh=0); pg.fill(ell(148, 154, 78, 18), '#b9843a')
        with pg.at(150, 142, .34), pg.contour(5):
            for q in (-1, 1): pg.ink(rot(ell(q * 66, -10, 46, 20), q * -24, (0, 0)), '#dff6ff', 4, sh=.1, op=.95)
            pg.ink(ell(0, 40, 24, 34), '#3a2f4a', 5, sh=.3); wk_head(pg, m='grin')
        for x in (90, 208): pg.line([(x, 120), (x - 10, 96), (x + 8, 74), (x - 4, 48)], 6, '#fff', op=.8)
        pg.cap('So he became the tiniest of insects, and waited for her to take *tea.*', 10, 10, w - 20, size=17.6, pad=9)
    with pg.panel(X0 + 2 * (wd + G), 40, wd, 320) as (w, h):
        pg.fill(box(0, 0, w, h), '#ffb43a'); focus(pg, 148, 200, w, h, 50, '#d8322b', .6, .9); princess(pg, 148, 294, .98, la=(-30, 70), ra=(34, -70), lh='palm', rh='palm', face=dict(m='shout', op=1.2, brow_=-22, look=(0, .2), gaze=(0, .7)))
        pg.say('Now, about that *fan...*', 200, 280, 170, (150, 232), size=19)
        pg.sfx('KICK!', 60, 70, 50, '#fff', r=-12, ol='#5a1f5a', w=4); pg.sfx('KICK!', 232, 72, 50, '#fff', r=12, ol='#5a1f5a', w=4)
    with pg.panel(X0, 374, PW, 640) as (w, h):
        sky(pg, w, h, '#3a0f24', '#a3213c', '#f2622a', '#ffb84a'); flames(pg, -20, w + 20, 560, 420, ('#8a1a2a', '#d9402a', '#ff8a3a', '#ffd06a'), n=11, seed=7, ink=3); rays(pg, 430, 300, 900, 36, '#ffe9a0', .2)
        with pg.at(664, 376, 1.0), pg.contour(8):                                   # the white bull
            for x, y, a in ((60, 120, 20), (210, 130, -14)): pg.ink(tube([(x, y - 40), fk((x, y + 40), a, 90), fk((x, y + 40), a * .2, 220)], [90, 62, 48]), '#dfe6f7', 5, sh=.3)
            pg.ink(blob('-60,-30 20,-120 140,-130 300,-90 340,40 300,170 120,190 -20,150 -90,70'), '#f4f6ff', 5.5, sh=.25, shc='#a8b4dc', sd=.12, hi=.4, hd=.03)
            for q in ('40,-116 60,-60 40,0', '150,-126 170,-70 150,-10', '20,120 60,140 120,130'): pg.line(q, 6, '#a8b4dc')
            for x, y, a in ((-40, 130, -26), (120, 160, 8)): pg.ink(tube([(x, y - 60), fk((x, y), a, 60), fk((x, y), a * .3, 190)], [100, 70, 52]), '#f4f6ff', 5.5, sh=.3, shc='#a8b4dc')
            with pg.at(-80, -30, 2.0, -14): bull_head(pg, white=1, m='shout', look=(-.4, .1), gaze=(-.5, 0))
        wukong(pg, 206, 444, 1.5, lean=12, ra=(96, 84), la=(-70, -120), ll=(-40, -50), rl=(56, -4), staff=(126, 150, 240, 13), face=dict(m='shout', brow_=24, look=(.4, -.1), gaze=(.5, 0)), contour=7, tailp=[(0, 0), (-40, 30), (-76, 26), (-100, -6), (-92, -40)])
        impact(pg, 566, 200, 84, seed=9); pig(pg, 470, 590, .4, ra=(130, 160), la=(-120, -150), rk=(150, 130, 100), face=dict(m='shout', brow_=14, op=1))
        pg.sfx('KRAAASH!', 706, 500, 112, r=-5, bow=14, grow=.2)
        pg.cap('The fan she lent him was a *fake.* The real one belonged to her husband too, and the Bull Demon King was ten thousand feet long that day.', 14, 14, 880)
    with pg.panel(X0, 1028, PW, BOTTOM - 1028) as (w, h):
        sky(pg, w, h, '#3f5f8a', '#7fa8c0', '#bfe0dc'); range_(pg, w, 260, [120, 170, 130, 190, 140], '#4f7f7a', '#a8c8b8', 2.4, seed=4)
        for x, y, s in ((130, 40, .9), (480, 30, 1.0), (800, 44, .9)): cloud(pg, x, y, s, '#8a99b8')
        ground(pg, w, h, '-20,276 460,266 940,278', '#6f9a5a', tufts=12, tcol='#3f8a4a'); wukong(pg, 180, 246, .78, lean=-4, ra=(110, 150), la=(-40, 40), face=dict(m='open', look=(.2, -.3), op=.7), front=None); plantain(pg, 246, 176, .62, 26)
        horse(pg, 760, 226, .56, True, 'stand', rider=rider_sz(face=dict(op=.1, m='smile', brow_=-10, look=(0, -.5)))); pig(pg, 480, 240, .68, ra=(130, 165), la=(-130, -165), rh='palm', lh='palm', face=dict(m='open', op=.12, brow_=-10, look=(0, -.4))); sand(pg, 616, 238, .66, stf=None, ra=(24, 60), la=(-24, -60), rh='palm', lh='palm', face=dict(m='smile', op=.1, look=(0, -.3)))
        for _ in range(120): x, y = pg.rng.uniform(-20, w), pg.rng.uniform(-10, h); pg.line([(x, y), (x - 5, y + 16), (x - 11, y + 34)], 3, '#e6f6ff', t0=.1, t1=.6, op=.75)
        pg.cap('Forty-nine waves of the real one, and the mountain went out like a lamp.', 14, h - 14, 360, anchor='bl')
    return pg

def spider(p, x, y, s=1):
    with p.at(x, y, s), p.contour(4):
        for q in (-1, 1):
            for i, a in enumerate((-50, -15, 20, 50)): k = (q * (60 + abs(a) * .2), a - 26); p.ink(tube([(q * 16, a * .3), k, (q * (86 + i * 3), a + 34)], [9, 7, 4]), '#5a2a5a', 2.6, sh=.3)
        p.ink(ell(0, 16, 36, 32), '#7a3a7a', 3, sh=.3, hi=.4); p.ink(ell(0, -22, 24, 21), '#7a3a7a', 3, sh=.3, hi=.4)
        for q in (-1, 1): eye(p, q * 9, -24, 7, 7, q, -14, .9, iris='#ff4d6d', lw=2)
        mouth(p, 0, -9, 7, 'grin', 2, fang=True)
def turtle(p, x, y, s=1, flip=False, m='smile', op=.8):
    with p.at(x, y, s, flip=flip), p.contour(6):
        p.ink(tube('150,10 200,-24 236,-70', [66, 52, 46]), '#b8cfae', 4, sh=.3, hi=.3, hd=.04)
        for a, b, r in ((-130, 46, 30), (110, 50, -20)): p.ink(rot(ell(a, b, 58, 24), r, (a, b)), '#b8cfae', 4, sh=.3)
        p.ink(blob('-190,26 -176,-30 -90,-78 0,-90 90,-78 172,-30 190,26 100,48 -100,48'), '#e9efe0', 4.4, sh=.28, shc='#a8b89f', sd=.12, hi=.4, hd=.04)
        for q in ('-120,-62 -96,-20 -110,38', '-40,-88 -30,-30 -40,44', '40,-88 34,-30 44,44', '120,-60 100,-20 112,36', '-180,-14 -96,-26 0,-32 98,-26 178,-14'): p.line(q, 4, '#8a9a86', t0=.7, t1=.7)
        g = blob('204,-116 246,-140 296,-124 316,-92 296,-64 244,-56 208,-76'); p.ink(g, '#c6dabb', 4, sh=.28, hi=.35, hd=.05); eye(p, 268, -104, 11, 10, 1, 6, op, (.1, -.3), '#5b3520', lw=2.6); brow(p, 268, -122, 14, 1, -8, 6, '#fff'); mouth(p, 294, -78, 13, m, 2.8, r=-8); p.ink(blob('270,-60! 296,-62! 290,-34 276,-20!'), '#fff', 2.6, sh=.15, shc='#b9c3df'); p.face(262, -96, 46)

def p22():
    pg = Page(22, alt="Four of eighty trials: a false Monkey, spider demons, a frozen river and Red Boy's fire. Chapter six, The Thunder Monastery: they cross the last river in a bottomless boat, and Sanzang sees his own old body float away.")
    wd = (PW - 3 * 10) / 4; H1 = 350
    T = [('The Monkey who was not Monkey', ('#5a2f8a', '#d98fc4')), ('The spider sisters', ('#2a3a4a', '#6f8f8a')), ('The river that froze, and cracked', ('#8fb8e6', '#eef8ff')), ('Red Boy and his fire', ('#5a1424', '#f2622a'))]
    for i, (t, c) in enumerate(T):
        with pg.panel(X0 + i * (wd + 10), 40, wd, H1) as (w, h):
            sky(pg, w, h, *c)
            if i == 0:
                rays(pg, w / 2, 170, 400, 20, '#fff', .15)
                for x, f in ((56, False), (166, True)): wukong(pg, x, 236, .62, f, ra=(96, 120), la=(-60, -20), staff=(140, 110, 110), face=dict(m='grit', brow_=22, look=(.6, 0), gaze=(.6, 0)), scarf=False)
                impact(pg, 111, 132, 26)
            if i == 1:
                for a in range(0, 180, 22): pg.line([(110 - 300 * math.cos(rad(a)), 150 - 300 * math.sin(rad(a))), (110, 150), (110 + 300 * math.cos(rad(a)), 150 + 300 * math.sin(rad(a)))], 3.4, '#e9f3f5', t0=1, t1=1, op=.8)
                for r in (40, 78, 118, 160): pg.line([(110 + r * math.cos(rad(a)), 150 + r * math.sin(rad(a))) for a in range(0, 361, 22)], 3, '#e9f3f5', t0=1, t1=1, op=.8)
                with pg.at(116, 176, .62), pg.contour(5): pg.ink(blob('-50,-20 0,-40 50,-20 58,90 30,190 -30,190 -58,90'), '#f4f8fa', 4, sh=.2, shc='#a8bcc8'); [pg.line([(-56, y), (0, y + 14), (56, y - 6)], 4, '#a8bcc8') for y in range(0, 180, 26)]
                with pg.at(116, 140, .56): tang(pg, True, m='o', op=1.1, brow_=-18, look=(0, 0))
                spider(pg, 48, 96, .5); spider(pg, 184, 248, .56)
            if i == 2:
                range_(pg, w, 160, [60, 90, 50], '#9fb8e0', '#e9f3ff', 2.2, snow='#fff'); pg.ink(poly((-10, 160), (w + 10, 160), (w + 10, 400), (-10, 400)), '#d6ecfa', 3, sh=0); pg.ink(blob('20,250! 70,226! 110,240! 170,222! 210,256! 176,300! 110,288! 50,304!'), '#1f5f8f', 3, sh=0)
                for q in ('20,250! -10,236', '210,256! 240,230', '110,240! 104,200! 126,170', '110,288! 116,360', '50,304! 30,350'): pg.line(q, 5, '#1f5f8f', t1=.1)
                sanzang(pg, 112, 220, .6, staff=False, la=(-120, -150), ra=(120, 150), rh='palm', lh='palm', pose='kneel', face=dict(m='shout', op=1.2, brow_=-20, look=(0, -.2))); pg.ink(blob('46,262! 80,250! 112,266! 150,250! 178,268! 170,306! 60,306!'), '#1f5f8f', 0, sh=0)
                for _ in range(24): pg.fill(ell(pg.rng.uniform(0, w), pg.rng.uniform(0, 220), pg.rng.uniform(2, 4.5)), '#fff')
            if i == 3:
                flames(pg, -20, w + 20, 330, 240, n=6, seed=4, ink=2.6)
                def rh(p, X, Y):
                    p.ink(blob('-44,-26! -48,-54 -24,-68 0,-70 24,-68 48,-54 44,-26! 24,-44 0,-40 -24,-44'), INK, 3, hi=.3); [p.ink(ell(q * 36, -72, 17), INK, 3, hi=.3) for q in (-1, 1)]; [p.ink(rect(q * 32 - 9, -64, 18, 8, 3), RED, 2.2) for q in (-1, 1)]; p.ink(blob(f'{X},{-36} {X+6},{-26} {X},{-18} {X-6},{-26}'), RED, 1.6)
                soldier(pg, 104, 244, .74, col='#d8322b', spear=True, ang=150, ra=(70, 120), face=dict(hat=rh, m='grin', brow_=18, op=.95, look=(.3, 0), blush=1)); 
                for x, y in ((190, 70), (170, 40)): impact(pg, x, y, 18, '#ff8a3a', '#ffe45c', 6, x, 2.4)
            pg.cap(t, 7, h - 8, w - 14, anchor='bl', size=16.4, pad=7)
    pg.cap('Fourteen years on the road. Eighty trials. Four of them:', X0 + 8, 48, wd - 14, size=16.8, pad=8)
    with pg.panel(X0, 404, PW, 430) as (w, h):
        sky(pg, w, h, '#f2a56a', '#ffe0a0', '#fff6d6'); rays(pg, 700, 120, 900, 34, '#fff', .4); peak(pg, 720, 330, 420, 270, '#3f9a8a', '#ffe9b0', seed=3); hall(pg, 716, 118, 150, 62, rh=26); cloudbank(pg, 440, w + 20, 280, 34, '#fff', 60, edge='#d99a5a', ink=2.4); sea(pg, w, 312, 110, '#3f9fb0', rows=3, amp=13)
        pg.ink(blob('-20,460! -20,300 130,288 280,300 320,350 326,460!'), '#8a9a6a', 4, sh=.28, hi=.3, hd=.03); grass(pg, 40, 306, .9); grass(pg, 250, 312, .8)
        pg.ink(blob('470,318! 520,338 660,340 740,312! 716,372 670,386 540,386 496,368').difference(blob('520,350! 680,350! 664,374 640,378 556,378 536,372')), '#a86a35', 4, sh=.3, hi=.3); boatman(pg, 660, 262, .72, True, ra=(30, 50), la=(10, 40), rh='fist', lh=None, face=dict(op=.35)); pg.ink(tube([(612, 128), (574, 408)], [8, 8]), '#7a4326', 3, sh=.35)
        sanzang(pg, 226, 288, .72, staff=False, ra=(60, 120), la=(-60, -120), rh='palm', lh='palm', lean=6, face=dict(m='o', op=1.1, brow_=-18, look=(.6, .2), gaze=(.5, .4))); wukong(pg, 102, 292, .72, ra=(86, 92), la=(-30, 20), rh='palm', face=dict(m='grin', op=.6, look=(.6, 0)))
        chapter(pg, 22, 18, 'Chapter six', 'The Thunder Monastery', '靈山', size=48)
        pg.say('That boat has no *bottom!*', 392, 196, 160, (264, 206)); pg.say('And it has never once sunk.', 832, 238, 150, (694, 172))
        pg.sfx('SHOVE!', 158, 408, 50, '#fff', r=-4, ol='#d8322b', w=5)
    with pg.panel(X0, 848, PW, BOTTOM - 848) as (w, h):
        sky(pg, w, h, '#ffd98a', '#fff6e0'); rays(pg, 460, 120, 900, 40, '#fff', .5); pg.fill(box(0, 240, w, h), ('v', [(0, '#a8dcd6'), (1, '#2f7f94')])); pg.line([(0, 240), (460, 236), (920, 240)], 4, t0=1, t1=1)
        for y, x, L in ((286, 60, 180), (300, 740, 150), (480, 80, 240), (496, 660, 220), (380, 30, 130), (400, 760, 120)): pg.line([(x, y), (x + L / 2, y - 5), (x + L, y)], 6, '#e9fbf6', t0=0, t1=0, op=.8)
        with pg.at(0, 58):
            pg.ink(blob('230,204! 330,240 640,242 740,200! 710,290 630,312 340,312 262,280'), '#a86a35', 4.4, sh=.32, hi=.3, hd=.04)
            with pg.group(clip=box(0, -100, w, 254)):
                pig(pg, 582, 178, .7, True, ra=(40, 90), rh='palm', face=dict(m='open', op=.6, look=(.4, .4), brow_=-8)); sand(pg, 680, 176, .62, True, stf=None, ra=(30, 60), face=dict(m='smile', op=.55, look=(.4, .4)))
                wukong(pg, 462, 172, .72, True, ra=(50, 90), la=(-30, 20), rh='palm', face=dict(m='smile', op=.55, look=(.4, .4), brow_=-8)); sanzang(pg, 338, 170, .8, staff=False, ra=(40, 20), la=(-10, 10), rh='palm', face=dict(m='flat', op=.5, brow_=-12, look=(.1, .6), gaze=(0, .9)))
            pg.ink(blob('230,204! 330,240 640,242 740,200! 716,250 630,268 340,266 256,248'), '#c98a4b', 4, sh=.2)
        with pg.group(.93), pg.at(452, 440, .78, -90):
            sanzang(pg, 0, 0, 1, hat=False, staff=False, prayer=True, face=dict(op=.08, m='flat', brow_=-4, look=(0, 0)))
        for q in ('210,470 290,460 380,470', '570,424 660,414 740,424', '300,404 370,396 430,404', '610,476 690,468 760,478'): pg.line(q, 11, '#d6f3ee', t0=0, t1=0, op=.9)
        pg.say('Oh, that poor man. Who *is* he?', 138, 70, 200, (296, 110)); pg.say("That's *you,* Master. Congratulations.", 634, 44, 330, (494, 106))
    return pg

def p23():
    pg = Page(23, alt="At the Thunder Monastery the pilgrims receive scrolls, find them blank, and are given ones with words. An old turtle dumps them in the river, the eighty-first trial, and they dry the scriptures on the rocks.")
    with pg.panel(X0, 40, PW, 430) as (w, h):
        sky(pg, w, h, '#ffb84a', '#ffe08a', '#fff3c4'); rays(pg, 640, 170, 1000, 44, '#fff', .45); pillarrow(pg, w, h, 4, '#d8322b', dw=30); halo(pg, 640, 104, 104, flame=1); cloudbank(pg, 380, 900, 330, 34, '#fff', 120, edge='#d99a5a', ink=2.6); lotus(pg, 640, 318, 330)
        for x, f in ((478, 0), (806, 1)): robed(pg, x, 262, .68, bool(f), head=lambda q: tang(q, False, op=.4, look=(.3, .1), brow_=-4), robe='#c98a2f', inner='#fff', prayer=True, kasaya='#e2532f', skin='#ffe0c2')
        buddha(pg, 640, 244, 1.08, face=dict(look=(-.3, .3), gaze=(-.5, .7), op=.5)); ground(pg, w, h, '-20,392 460,388 940,394', '#e0a04a', lines=0)
        for x, fn in ((60, lambda x: sand(pg, x, 352, .6, stf=None, ra=(40, 116), la=(30, 110), ll=(-6, -88), rl=(74, -2), face=dict(look=(.6, -.3), m='smile', op=.7))), (164, lambda x: pig(pg, x, 352, .6, ra=(40, 116), la=(30, 110), ll=(-6, -88), rl=(74, -2), face=dict(look=(.6, -.3), op=.7))), (262, lambda x: wukong(pg, x, 352, .62, ra=(46, 120), la=(30, 112), ll=(-6, -88), rl=(74, -2), face=dict(look=(.6, -.3), m='smile', op=.7))), (366, lambda x: sanzang(pg, x, 346, .7, staff=False, pose='kneel', prayer=True, face=dict(look=(.6, -.3), op=.8, m='smile')))): fn(x)
        pg.say('You have come a long way for some paper. Give them the *scriptures.*', 330, 58, 280, (584, 104)); 
    with pg.panel(X0, 484, 450, 270) as (w, h):
        sky(pg, w, h, '#8fc8f2', '#eaf8ff'); cloudbank(pg, -20, w + 20, 236, 28, '#fff', 60, edge='#8fb7d6', ink=2.4); pig(pg, 104, 236, .8, ra=(50, 104), la=(20, 90), face=dict(m='shout', op=1.1, brow_=-14, look=(.5, .3), gaze=(.5, .6))); sand(pg, 366, 236, .74, True, stf=None, ra=(50, 104), la=(20, 90), face=dict(m='o', op=1, brow_=-8, look=(.5, .3), gaze=(.5, .6))); scroll(pg, 236, 190, 1.05, 0, 86, text=False)
        for x, y, r in ((170, 252, 12), (300, 256, -10)): scroll(pg, x, y, .7, r)
        pg.say("There's nothing *on* them!", 236, 48, 260, (134, 104), size=21)
    with pg.panel(X0 + 464, 484, PW - 464, 270) as (w, h):
        sky(pg, w, h, '#ffb84a', '#fff0b8'); rays(pg, 110, 130, 600, 30, '#fff', .4); halo(pg, 110, 130, 100); rb(buddha, pg, 110, 140, 1.12, face=dict(look=(.3, .1), gaze=(.4, .1), op=.45), ra=(20, 0), la=(-20, 20))
        pg.say('The blank ones are the *truest.* But perhaps you people had better take the ones with *words.*', 324, 104, 200, (176, 156))
    with pg.panel(X0, 768, PW, 300) as (w, h):
        sky(pg, w, h, '#7fb8d6', '#e9f6e6'); range_(pg, w, 150, [40, 70, 50, 80, 60], '#8fb7b4', '#e6f4dc', 2.2, hatch=0); sea(pg, w, 170, 60, '#4f9fb4', rows=2, amp=12); turtle(pg, 480, 236, 1.25, op=.7)
        horse(pg, 430, 100, .36, gait='stand', saddle=True, load=lambda p: [scroll(p, -10, -74 - i * 26, 1.1, 0) for i in range(3)]); wukong(pg, 536, 108, .38, ra=(40, 50), la=(-30, 40), face=dict(m='smile')); sanzang(pg, 606, 112, .4, staff=False, face=dict(op=1.1, m='o', brow_=-18, look=(.5, 0))); pig(pg, 340, 112, .38, face=dict(op=.5)); sand(pg, 278, 122, .36, stf=(180, 130, 130), ra=(35, 60)); sea(pg, w, 262, 60, '#4f9fb4', rows=2, amp=12)
        pg.say('And did you ask the Buddha my *question?*', 796, 38, 230, (812, 82), size=18.6); pg.say('...*Ah.*', 700, 124, 80, (630, 62), size=21); pg.cap('The way home. An old turtle they had met once before.', 12, 12, 240)
    with pg.panel(X0, 1082, 420, BOTTOM - 1082) as (w, h):
        sky(pg, w, h, '#4f8fb4', '#bfe6e6'); sea(pg, w, 150, 130, '#4f9fb4', rows=3, amp=16); splash(pg, 210, 200, 1.7)
        for x, y, r in ((70, 90, -40), (330, 70, 30), (260, 40, 70), (120, 40, 10), (380, 150, -20)): scroll(pg, x, y, .8, r)
        for x, fl in ((140, 0), (290, 1)): pg.ink(tube([(x, 214), (x + (12 if fl else -12), 150)], [22, 18]), '#33406f' if fl else '#ffc22e', 3); palm(pg, (x + (13 if fl else -13), 146), 180 + (-8 if fl else 8), .9, PIGC if fl else FUR, 3)
        pg.sfx('SPLOOOSH!', 210, 256, 78, '#fff', r=-4, ol='#1f5f8f', bow=8); pg.cap('Trial number *eighty-one.*', 12, 10, 250, size=17.8)
    with pg.panel(X0 + 434, 1082, PW - 434, BOTTOM - 1082) as (w, h):
        sky(pg, w, h, '#ffd98a', '#fff6e0'); disc(pg, 440, 54, 26, '#ff8a3a', '#ffd98a'); ground(pg, w, h, '-20,214 240,204 500,216', '#c9b98a', lines=3); rock(pg, 236, 246, 1.35); rock(pg, 330, 262, 1.0, flip=True); 
        for x, y, r in ((216, 172, -8), (304, 206, 10)): scroll(pg, x, y, .72, r, 54)
        rb(sanzang, pg, 78, 176, .78, staff=False, ra=(60, 80), rh='palm', face=dict(m='frown', brow_=-16, look=(.5, .2), op=.9)); wukong(pg, 424, 214, .72, True, ra=(20, 30), la=(-40, 50), face=dict(m='smile', op=.5, look=(.3, -.2), brow_=-4))
        pg.say('The last page has *torn!*', 92, 46, 130, (84, 112), size=19); pg.say("So has the sky, here and there. Nothing's *finished,* Master.", 290, 54, 220, (394, 122), size=18.4)
    return pg

def p24():
    pg = Page(24, alt="Home at last, then up to Heaven, where each pilgrim receives a title. Monkey asks for the gold band to be taken off his head, and finds that it is already gone. The end.")
    with pg.panel(X0, 40, PW, 260) as (w, h):
        sky(pg, w, h, '#8fc8f2', '#fdf3d6'); pagoda(pg, 800, 214, 84, 5); city(pg, w, 196, seed=5); ground(pg, w, h, '-20,222 460,216 940,224', '#d9b98a', lines=3); pine(pg, 640, 240, .7)
        horse(pg, 232, 176, .46, gait='walk', saddle=True, load=lambda p: [scroll(p, -10, -74 - i * 26, 1.2, 0) for i in range(3)]); sanzang(pg, 330, 182, .5, face=dict(look=(.5, 0))); wukong(pg, 400, 186, .48, ra=(120, 150), rh='palm', face=dict(m='open')); pig(pg, 140, 188, .5, face=dict(m='open')); sand(pg, 66, 186, .48, load=True, stf=None); taizong(pg, 530, 182, .5, True, ra=(60, 120), la=(-60, -120), rh='palm', lh='palm', face=dict(m='open', look=(.5, 0)))
        pg.cap('Home. Every branch of the temple pine had turned round to point *east.*', w - 14, 12, 250, anchor='r')
    with pg.panel(X0, 314, PW, 640) as (w, h):
        sky(pg, w, h, '#f28a5a', '#ffc86a', '#fff0b0', '#fffbe6'); rays(pg, 460, 170, 1200, 48, '#fff', .45); halo(pg, 460, 122, 112, flame=1); 
        dragon(pg, '60,430 40,250 170,130 300,190 260,300 130,270 150,90 250,60', 44, col='#f4f8ff', mane='#5fb7d6', hs=.8); 
        cloudbank(pg, -20, w + 20, 336, 34, '#fff6e0', 330, edge='#d99a5a', ink=2.6); lotus(pg, 460, 326, 300); buddha(pg, 460, 258, 1.0, face=dict(look=(.2, .3), gaze=(.4, .7), op=.5))
        guanyin(pg, 826, 218, .74, True, face=dict(look=(.3, .2)), prayer=True); cloud(pg, 826, 340, .9, '#fff', '#d99a5a')
        for x, y, r in ((142, 396, 74), (352, 396, 74), (572, 390, 74), (790, 396, 74)): halo(pg, x, y, r)
        cloudbank(pg, -20, w + 20, 600, 40, '#fff', 80, edge='#d99a5a', ink=2.8)
        robed(pg, 142, 520, .82, head=lambda q: tang(q, True, op=.4, m='smile', look=(.1, 0)), robe='#ffe08a', inner='#fff', kasaya=KAS, prayer=True, skin='#ffe0c2')
        robed(pg, 352, 520, .82, head=lambda q: wk_head(q, hat='band', m='smile', op=.6, brow_=-4, look=(0, 0)), robe='#ffc22e', inner='#fff', kasaya='#e2532f', prayer=True, skin=FUR)
        robed(pg, 572, 522, .88, head=lambda q: pig_head(q, m='open', op=.9, brow_=-12, look=(-.2, -.2), gaze=(-.5, -.6), hat=0), robe='#5a6ab0', inner='#fff', kasaya='#c98a2f', skin=PIGC, ra=(50, 110), rh='palm', wide=48)
        robed(pg, 790, 522, .84, head=lambda q: sand_head(q, m='smile', op=.5, look=(-.1, 0)), robe='#8a5fa8', inner='#fff', kasaya=GOLD, prayer=True, skin=SANDC)
        for x, t in ((142, 'Buddha of Sandalwood Merit'), (352, 'Buddha Victorious in Battle'), (572, 'Cleanser of the Altars'), (790, 'Golden Arhat')): pg.cap(t, x, 594, 190, anchor='c', size=16.8, pad=8)
        pg.cap('Heavenly Dragon', 20, 16, 190, size=16.8, pad=8)
        pg.say('And Pig shall clean the altars. By *eating* whatever is left on them.', 640, 74, 190, (512, 120), size=18.4); pg.say('I was *about* to complain.', 648, 292, 170, (594, 398), size=18.8)
    with pg.panel(X0, 968, 450, BOTTOM - 968) as (w, h):
        sky(pg, w, h, '#ffd98a', '#fffbe6'); rays(pg, 225, 420, 700, 26, '#fff', .5); cloudbank(pg, -20, w + 20, 360, 34, '#fff', 60, edge='#d99a5a', ink=2.4)
        sanzang(pg, 330, 352, 1.0, True, staff=False, ra=(14, 40), la=(-10, 20), rh='palm', robe='#ffe08a', hem='#ffe08a', face=dict(m='smile', op=.55, look=(.4, .1), brow_=-6)); robed(pg, 120, 360, 1.0, head=lambda q: wk_head(q, hat='none', m='open', op=.8, brow_=-6, look=(.5, -.1), gaze=(.5, 0)), robe='#ffc22e', inner='#fff', kasaya='#e2532f', skin=FUR, ra=(60, 120), rh='palm', la=(-20, 30))
        pg.say("Master, I'm a Buddha now. Surely you can take this *thing* off my head?", 150, 66, 240, (124, 144)); pg.say('What thing?', 360, 60, 110, (336, 122))
    with pg.panel(X0 + 464, 968, PW - 464, BOTTOM - 968) as (w, h):
        sky(pg, w, h, '#ffe9a8', '#fffdf2'); rays(pg, 228, 210, 700, 30, '#fff', .7); halo(pg, 228, 196, 140)
        wkb(pg, 228, 206, 1.5, fit='pilgrim', scarf=False, la=(-104, 172), ra=(104, -172), lh='palm', rh='palm', face=dict(hat='none', m='smile', op=.55, brow_=-10, look=(0, 0), gaze=(0, -.4), tear=.8))
        pg.cap('He reached up to feel for it.', 14, 14, 160); pg.cap('There was *nothing there.*', 14, h - 14, 170, anchor='bl')
    pg.sfx('The End', 846, 1342, 58, '#d8322b', k='ttl', ol='#fff', w=4, r=4, d=(3, 4))
    return pg
