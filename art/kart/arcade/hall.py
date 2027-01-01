"""The hall itself and its big pieces: walls with the light of the neon painted on, bowling lanes and their pit, air hockey table, the big claw machine, the bar.
All sizes come from shared/kart/tracks/rooms.ts; the floor lies at -3 there and at 0 here."""
from arckit import *
from machines import BLACK, CHROME, DARK, GREY, STEEL, grab, toy, COLS

X, Z, H = 280., 220., 128.
PINK, CYAN, VIO, WARM = lin('ff2e92'), lin('1fb8ff'), lin('8a3cff'), lin('ffc890')
# neon lines around the walls: height and colour per side. The room file puts the tubes there.
NEON = {'-z': ((95, PINK), (86, CYAN)), '+z': ((95, CYAN), (86, PINK)), '-x': ((95, CYAN), (86, VIO)), '+x': ((95, PINK), (86, CYAN))}
LAMPS = [(x, z) for x in (-210, -98, 14, 126, 238) for z in (-154, -14, 126)]
# what shines onto the floor: x, z, colour, how far
POOLS = [*[(-15 + (i - 2.5) * 31.7, -172, c, 26) for i, c in enumerate((CYAN, PINK, CYAN, WARM, VIO, PINK))], *[(-232, -80 + (i - 2) * 31, c, 26) for i, c in enumerate((CYAN, PINK, WARM, CYAN, VIO))], *[(62 + (i - 1) * 30, 138, c, 24) for i, c in enumerate((PINK, CYAN, VIO))], *[(62 + (i - 1) * 30, 52, c, 24) for i, c in enumerate((CYAN, VIO, PINK))],
         *[(x, 172, c, 26) for x, c in ((-114, WARM), (-82, WARM), (-50, CYAN), (-20, PINK), (16, WARM), (54, CYAN), (84, VIO), (114, WARM))], *[(224, z, c, 30) for z, c in ((60, PINK), (110, CYAN), (160, PINK))], (-66, 46, WARM, 34), (-66, 114, WARM, 34), (-45, -90, PINK, 30), (-190, -170, WARM, 40), (-220, 180, CYAN, 40)]
def panel(x0, x1, ys, nx, f):
    """A wall piece in the x-y plane that looks to +z, with corners to paint on."""
    xs = np.linspace(x0, x1, nx + 1); m = len(xs); V = [(x, y, 0) for y in ys for x in xs]; return P(V, [(r * m + c, r * m + c + 1, (r + 1) * m + c + 1, (r + 1) * m + c) for r in range(len(ys) - 1) for c in range(nx)], 'wall:ffffff', 30).paint(f)
def shell():
    parts, k = {}, [0]
    def add(*ps): k[0] += 1; parts[f'{k[0]:03d}'] = ((0, 0, 0), flat(*ps))
    # floor: the carpet, brighter where the machines stand, darker below them
    nx, nz = lo(35, 21), lo(27, 17); gx, gz = np.linspace(-X, X, nx + 1), np.linspace(-Z, Z, nz + 1)
    def carpet(V):
        c = np.tile(A(.40, .38, .52), (len(V), 1))
        for x, z, col, r in POOLS: c += np.exp(-((V[:, 0] - x) ** 2 + (V[:, 2] - z) ** 2) / r ** 2)[:, None] * col * .75
        for x, z in LAMPS: c += np.exp(-((V[:, 0] - x) ** 2 + (V[:, 2] - z) ** 2) / 50 ** 2)[:, None] * .26
        return np.clip(c, 0, 1)
    for i0 in range(0, nx, lo(5, 3)):
        for j0 in range(0, nz, lo(5, 3)):
            a, b = gx[i0:i0 + lo(5, 3) + 1], gz[j0:j0 + lo(5, 3) + 1]; m = len(a); V = [(x, 0, z) for z in b for x in a]; add(P(V, [((r + 1) * m + c, (r + 1) * m + c + 1, r * m + c + 1, r * m + c) for r in range(len(b) - 1) for c in range(m - 1)], 'carpet:ffffff').paint(carpet))
    # walls
    ys = lo([0, 6, 30, 60, 76, 82, 86, 90.5, 95, 99, 106, 116, H], [0, 30, 70, 82, 90.5, 100, 112, H]); base, low = lin('4a3c8c'), lin('231c44')
    for side, L, D, ry in (('-z', X, Z, 0), ('+z', X, Z, 180), ('-x', Z, X, 90), ('+x', Z, X, -90)):
        n = 8 if L == X else 6; w = 2 * L / n
        def f(V, side=side):
            y = V[:, 1]; c = mix(low, base, step(0, 70, y)) * (1 - .35 * step(104, H, y))[:, None]
            for h, col in NEON[side]: c = c + np.exp(-np.abs(y - h) / 9.)[:, None] * col * .62 + np.exp(-np.abs(y - h) / 30.)[:, None] * col * .12
            return np.clip(c, 0, 1)
        for i in range(n):
            x0 = -L + i * w; q = [panel(x0, x0 + w, ys, lo(3, 1), f)]
            # a pillar at each joint, with light from below and above
            if i: q += [s.at(x0) for s in (panel(-5, 5, ys, 1, lambda V: f(V) * .74).at(z=4), panel(-4, 0, ys, 1, lambda V: f(V) * .5).at(ry=90).at(5), panel(0, 4, ys, 1, lambda V: f(V) * .5).at(ry=-90).at(-5))]
            q += [quad((x0, 7, .5), (x0 + w, 7, .5), (x0 + w, 0, .5), (x0, 0, .5), 'gloss:15122a', (0, 0, 1)), quad((x0, 7, 0), (x0 + w, 7, 0), (x0 + w, 7, .5), (x0, 7, .5), 'gloss:3a2f6a', (0, 1, 0))]; add(at(q, 0, 0, -D), ) if ry == 0 else add(each(q, lambda p: p.at(0, 0, -D).at(ry=ry)))
    # ceiling: dark tiles in a light frame, some of them are lamps
    t = 28.; nx, nz = int(2 * X / t), 16; tz = 2 * Z / nz
    def up(V):
        c = np.tile(lin('2e2a4c'), (len(V), 1)); d = np.minimum(X - abs(V[:, 0]), Z - abs(V[:, 2])); c = c + np.exp(-d / 26)[:, None] * mix(PINK, CYAN, step(-60, 60, V[:, 0] * .5 + V[:, 2])) * .22
        for x, z in LAMPS: c += np.exp(-np.maximum(0, np.maximum(abs(V[:, 0] - x), abs(V[:, 2] - z)) - 14) / 12)[:, None] * lin('8a7cc0') * .55
        return np.clip(c, 0, 1)
    for i0 in range(0, nx, 4):
        for j0 in range(0, nz, 4):
            x0, x1, z0, z1 = -X + i0 * t, -X + min(nx, i0 + 4) * t, -Z + j0 * tz, -Z + min(nz, j0 + 4) * tz; a, b = np.linspace(x0, x1, lo(4, 2) + 1), np.linspace(z0, z1, lo(4, 2) + 1); m = len(a); V = [(x, H, z) for z in b for x in a]
            q = [P(V, [(r * m + c, r * m + c + 1, (r + 1) * m + c + 1, (r + 1) * m + c) for r in range(len(b) - 1) for c in range(m - 1)], 'wall:ffffff').paint(up)]; w = .55
            q += [quad((x - w, H - .3, z0), (x + w, H - .3, z0), (x + w, H - .3, z1), (x - w, H - .3, z1), 'gloss:4c4676', (0, -1, 0)) for x in np.linspace(x0, x1, 5)[:-1]] + [quad((x0, H - .3, z - w), (x1, H - .3, z - w), (x1, H - .3, z + w), (x0, H - .3, z + w), 'gloss:4c4676', (0, -1, 0)) for z in np.linspace(z0, z1, 5)[:-1]]
            add(q)
    for x, z in LAMPS: add(bx(x, H - .9, z, 25.5, .8, 25, 'glow:c8bce0', 0))
    # a silver pipe for the air under the ceiling
    for z in (-98, 70):
        for i in range(7): add(tube([(-X + i * 80, 114, z), (-X + i * 80 + 80, 114, z)], 5.2, 'metal:6a6590', lo(12, 7), ends='oo'), *hi(ring(5.5, .5, 'metal:8a84b0', 12, 4, 'x').at(-X + i * 80 + 40, 114, z)), *[rod((-X + i * 80 + 40, 119, z), (-X + i * 80 + 40, H, z), .3, DARK, 4)])
    return [], parts

# ---------------------------------------------------------------- bowling
def lanes():
    """Three lanes, 102 x 330, hardly higher than the floor. The far end looks to -z."""
    parts = {}; WOOD, DEEP, CAP = 'floor:e2b06a', 'floor:8a5230', 'gloss:2c2054'; z = [-165, -99, -33, 33, 97]
    for s in range(4):
        a, b = z[s], z[s + 1]; q = []; m, d = (a + b) / 2, b - a
        flat_ = lambda x, w, y, mat: quad((x - w / 2, y, b), (x + w / 2, y, b), (x + w / 2, y, a), (x - w / 2, y, a), mat, (0, 1, 0))
        for k, c in enumerate((-34, 0, 34)):
            q.append(flat_(c, 18, 1, WOOD).paint(lambda V: .72 + .5 * step(-60, -165, V[:, 2]))); q += [*[flat_(c + i * 11, 4, .25, 'plastic:1a1830') for i in (-1, 1)], *[quad((c + i * 9, .25, a), (c + i * 9, .25, b), (c + i * 9, 1, b), (c + i * 9, 1, a), DEEP, (i, 0, 0)) for i in (-1, 1)]]
            if s == 2: q += [face([(-.6, 0), (.6, 0), (0, 3.4)], DEEP).at(rx=-90).at(c + i * 2.5, 1.04, 20 + abs(i) * 4) for i in range(-3, 4)]
            if s == 3: q += [face(circle((0, 0), .5, 8), DEEP).at(rx=-90).at(c + i * 2.5, 1.04, 66) for i in range(-3, 4)]
        for c, w in ((-49, 4), (-17, 8), (17, 8), (49, 4)):
            q += [flat_(c, w, .9, CAP)] + [quad((c + i * w / 2, .25, a), (c + i * w / 2, .25, b), (c + i * w / 2, .9, b), (c + i * w / 2, .9, a), CAP, (i, 0, 0)) for i in (-1, 1)]; q.append(flat_(c, .9, .98, 'glow:8c3ce0' if abs(c) < 20 else 'glow:2890d8'))
            if w > 5: q += [flat_(c + i * 2.6, .5, .96, 'metal:8a84a8') for i in (-1, 1)]
        q += [quad((i * 51, 0, a), (i * 51, 0, b), (i * 51, .9, b), (i * 51, .9, a), CAP, (i, 0, 0)) for i in (-1, 1)]; parts[f'z{s}'] = ((0, 0, 0), q)
    q = [quad((-51, 1, 165), (51, 1, 165), (51, 1, 97), (-51, 1, 97), 'floor:c08850', (0, 1, 0)), quad((-51, 1.04, 98), (51, 1.04, 98), (51, 1.04, 96.6), (-51, 1.04, 96.6), BLACK, (0, 1, 0)), quad((-51, 0, 165), (51, 0, 165), (51, 1, 165), (-51, 1, 165), DEEP, (0, 0, 1))] + [quad((i * 51, 0, 97), (i * 51, 0, 165), (i * 51, 1, 165), (i * 51, 1, 97), DEEP, (i, 0, 0)) for i in (-1, 1)]
    q += [face(circle((0, 0), .55, 8), DEEP).at(rx=-90).at(c + i * 2.5, 1.04, zz) for c in (-34, 0, 34) for i in range(-3, 4) for zz in hi_((118, 146))]; parts['end'] = ((0, 0, 0), q); return [], parts
def hi_(x): return () if LOW[0] else x
PIN = [(0, 0), (1.9, 0), (2.25, .5), (2.9, 4), (3.1, 6.6), (2.75, 9.6), (1.95, 12.6), (1.5, 15), (1.45, 16.4, 'gloss:d02a24'), (1.5, 17.3, 'gloss:f6f2e8'), (1.58, 18, 'gloss:d02a24'), (1.7, 18.9, 'gloss:f6f2e8'), (1.95, 20.4), (2.0, 22), (1.75, 23.6), (1.05, 24.7), (0, 25)]
def pin(h, seg=18, mat='gloss:f6f2e8', big=False):
    """A bowling pin of height h: white, two red rings around the neck. big: stays round in the simple version, where one drives close by."""
    q = PIN if not LOW[0] or big else [PIN[i] for i in (0, 2, 4, 6, 7, 8, 9, 10, 11, 13, 15, 16)]; return lathe([(r * h / 25, y * h / 25, *m) for r, y, *m in q], mat, lo(seg, 18 if big else max(6, seg // 2)), 60)
def pit():
    """Where the lanes end: a dark room behind them, the board with pictures above (from y 19), big pins and a shelf. Middle of its front: x 170, z -185."""
    V, IN = 'gloss:3a2078', 'wall:140f26'; o = [bx(-52.5, 0, -4, 3, 65, 44, V, .4), bx(52.5, 0, -4, 3, 65, 44, V, .4), quad((-51, 0, -18), (51, 0, -18), (51, 20, -18), (-51, 20, -18), IN, (0, 0, 1)), quad((-51, .3, 20), (51, .3, 20), (51, .3, -18), (-51, .3, -18), 'dark:100c1c', (0, 1, 0)), quad((-51, 19, -18), (51, 19, -18), (51, 19, 0), (-51, 19, 0), 'dark:181226', (0, -1, 0))]
    o += [bx(0, 19, -8, 102, 46, 16, V, .6), bx(0, 64, -6, 108, 2, 22, 'gloss:5a36a8', .4), *[bx(x, 0, (z + 23) / 2, 2.4, 19, 23 - z, 'gloss:2c1c58', .3) for x, z in ((-15, 5), (11, 15))], rect(0, 21, 101, .8, 'glow:d8c8ff', .4)]
    # light behind the pins
    o += [rect(-1.2, 10, 25, 14, 'glow:3c2470', -17.5), *[quad((a, 18.8, -1), (b, 18.8, -1), (b, 18.8, -5), (a, 18.8, -5), 'glow:d0c0f0', (0, -1, 0)) for a, b in ((-48, -18), (-13, 11), (16, 48))]]
    # three pictures: a ball that flies, a strike, a planet
    for i, x in enumerate((-34, 0, 34)):
        bg = ('glow:241060', 'glow:3c0c50', 'glow:101c60')[i]; o += [rect(x, 42.5, 32, 38, 'gloss:16102c', .35), rect(x, 42.5, 30, 36, bg, .5), glowline([(x - 15.4, 24), (x + 15.4, 24), (x + 15.4, 61), (x - 15.4, 61)], ('glow:28a0d8', 'glow:d83088', 'glow:28a0d8')[i], .45, True).at(z=.9)]
    c = lambda x, y, r, m, z: face(circle((x, y), r, lo(20, 10)), m, z); B = -34
    o += [face([(B + 4, 47), (B - 14, 40), (B - 14, 36), (B + 4, 41)], 'glow:b8701c', .6), face([(B + 2, 43), (B - 14, 33), (B - 14, 30), (B + 3, 38)], 'glow:b82c60', .62), c(B + 5, 43, 7.6, 'glow:2068b8', .68), c(B + 3.4, 45, 5.2, 'glow:3c98d8', .7), *[c(B + a, b, 1.05, 'dark:0a1020', .74) for a, b in ((6, 46.4), (8.6, 44.6), (8, 47.6))], *[face(star(r), 'glow:c8b048', .66).at(B + a, b) for a, b, r in ((-9, 54, 2.2), (-2, 56, 1.4), (10, 30, 1.8), (-4, 28, 1.3))]]
    o += [face(star(15, 9, .62), 'glow:c87818', .6).at(0, 42), face(star(10.5, 9, .62, 80), 'glow:d8c040', .64).at(0, 42)]; flatpin = [(r * s, y) for s in (1, -1) for r, y in ([(1.9, 0), (3.1, 6.6), (2.2, 12), (1.45, 16), (2.0, 21), (1.3, 24.4)] if s == 1 else [(1.3, 24.4), (2.0, 21), (1.45, 16), (2.2, 12), (3.1, 6.6), (1.9, 0)])]
    for a, x, y in ((28, -5.5, 32), (-28, 5.5, 32), (0, 0, 32)): o += [face([(p[0] * .72, p[1] * .72) for p in flatpin], 'glow:c8c0b8', .7 + (a == 0) * .06).at(rz=a).at(x, y), rect(0, 11.6, 2.3, .9, 'glow:b82018', .74 + (a == 0) * .06).at(rz=a).at(x, y)]
    o += [c(34, 42, 9, 'glow:a02c78', .66), c(32.4, 44.4, 6, 'glow:d05c98', .68), strip([(34 + math.cos(t) * 15, 42 + math.sin(t) * 3.6 - math.cos(t) * 3) for t in np.linspace(-3.6, .5, lo(16, 8))], 1.5, 'glow:d8b048', ).at(z=.74), *[face(star(r), 'glow:58b8c8', .66).at(34 + a, b) for a, b, r in ((-11, 55, 1.8), (10, 56, 2.2), (-10, 29, 2), (11, 28, 1.2))]]
    # five pins as tall as a door, leaning like a hand of cards
    for i, a in enumerate((34, 17, 0, -17, -34)): o += each([pin(30 - abs(a) * .1, 16)], lambda p: p.at(rz=a).at(26 - a * .26, 65.6 + abs(a) * .03, -4 - abs(i - 2) * 1.6))
    return o
def strike():
    """The sign above the pit: a jagged star of tube with the word in it."""
    e = [(math.cos(t) * (33 if i % 2 == 0 else 24), math.sin(t) * (15.5 if i % 2 == 0 else 10.5)) for i, t in enumerate(np.arange(20) * TAU / 20 + .16)]; return [face(e, 'dark:120c22', 0), glowline(e, 'glow:d82868', .6, True).at(z=.9), *at(neon('STRIKE', 9.5, 'glow:d8a8c8', .07, .1), 0, -4.8, 1.1)]

# ---------------------------------------------------------------- air hockey
def hockey():
    """110 x 56, the ice at y 32, rims only on the long sides. Cars drive along it on top, and across below at x 27."""
    BLUE, ICE = 'gloss:1c2c78', 'gloss:eef4fa'; q = rounded([(-55, -28), (55, -28), (55, 28), (-55, 28)], 4, lo(3, 1)); o = [slab(q, 9, BLUE, 'y').at(y=27.45), quad((-54, 32, 26), (54, 32, 26), (54, 32, -26), (-54, 32, -26), ICE, (0, 1, 0))]
    for s in (-1, 1):
        o += [bx(0, 31.9, s * 27, 109, 2.1, 2, 'gloss:d8342c', .5), *[bx(x, 31.8, s * 26.9, 5, 2.3, 2.4, CHROME, .5) for x in (-52, 52)]]
        face_ = lambda p: p.at(ry=0 if s > 0 else 180).at(0, 0, s * 28.05); o += each([rect(0, 30.6, 102, .7, 'glow:28a8d8'), rect(0, 24.2, 104, .8, 'gloss:f0a020'), *[face(star(r), m, .02).at(x, y) for x, y, r, m in [(-46 + i * 11.5, 27.4 + (i % 2) * .8 - .4, 1.5 if i % 3 else 2.1, ('gloss:f6d860', 'gloss:f06a9a', 'gloss:7ad8f0')[i % 3]) for i in range(9)][::lo(1, 2)]]], face_)
        o += each([rect(0, 27.5, 18, 3.4, BLACK), *hi(rect(0, 29.5, 19, .5, CHROME)), rect(-20, 27.5, 9, 2, 'gloss:f06a9a'), rect(20, 27.5, 9, 2, 'gloss:7ad8f0')], lambda p: p.at(ry=90 * s).at(s * 55.05))
    Y = 32.05; up = lambda p, x=0., z=0., y=Y: p.at(rx=-90).at(x, y, z); ringf = lambda r, m, w=.9: strip([(math.cos(a) * r, math.sin(a) * r) for a in np.arange(lo(28, 14)) * TAU / lo(28, 14)], w, m, True)
    o += [up(rect(0, 0, 1.4, 52, 'gloss:d8342c')), *[up(rect(x, 0, 1.2, 52, 'gloss:2860d0')) for x in (-19, 19)], up(ringf(13, 'gloss:2860d0')), *[up(ringf(7.5, 'gloss:d8342c', .7), x, z) for x in (-37, 37) for z in (-17, 17)], *[up(face(circle((0, 0), 1.3, 10), 'gloss:d8342c'), x, z, Y + .01) for x in (-37, 37) for z in (-17, 17)]]
    o += [bx(s * 46, 1.2, 0, 12, 22, 36, 'gloss:141c4c', .8) for s in (-1, 1)] + [bx(s * 46, 0, 0, 13, 1.4, 37, BLACK, .3) for s in (-1, 1)] + [quad((s * 46 + k * 6.05, 20, -15), (s * 46 + k * 6.05, 20, 15), (s * 46 + k * 6.05, 20.8, 15), (s * 46 + k * 6.05, 20.8, -15), 'glow:a83cd0', (k, 0, 0)) for s in (-1, 1) for k in (-1, 1)] + [bx(x, 22.5, 0, .9, .5, 48, 'glow:8c3ce0', 0) for x in (18, 36)]
    o += [lathe([(2.6, 0), (2.7, .3), (2.7, 1), (2.5, 1.3), (0, 1.3)], 'gloss:1c1c24', lo(18, 9), 50).at(-23, 32, 20.5)]
    for x, z, c in ((34, -20.5, 'gloss:d8342c'), (-40, 21, 'gloss:28a860')): o += [lathe([(2.9, 0), (3, .5), (2.9, 1.5), (2.3, 1.9), (1.2, 2.1), (1, 3), (1.25, 4.2), (.9, 4.9), (0, 5)], c, lo(18, 9), 55).at(x, 32, z)]
    return o

# ---------------------------------------------------------------- the big claw machine
def bigclaw():
    """40 x 40 x 83. A tunnel goes through its foot along z (16 wide, 16 high), cars cross the cabin along x (floor at 34, openings 16 wide)."""
    BODY, SIDE, EDGE, PINK_ = 'gloss:7a2ab0', 'gloss:58208c', 'glow:d8a828', 'glow:d83088'; o = [bx(s * 14, 0, 0, 12, 17, 39.6, BODY, .5) for s in (-1, 1)] + [bx(0, 16, 0, 40, 18, 40, BODY, .6), bx(0, 69, 0, 40, 14, 40, BODY, .7)]
    o += [quad((-8, .15, -20), (8, .15, -20), (8, .15, 20), (-8, .15, 20), 'dark:1c142c', (0, 1, 0)), *[bx(0, 15.5, z, 15.8, .5, 1, 'glow:28a0d8', 0) for z in np.linspace(-16, 16, lo(5, 3))]]
    for s in (-1, 1):      # front and back
        f = lambda p: p.at(ry=0 if s > 0 else 180).at(0, 0, 20.06 * s); arch = [(-8.5, 0), (-8.5, 12), (-5, 16.4), (5, 16.4), (8.5, 12), (8.5, 0)]
        o += each([strip(arch, 1.1, 'glow:28a0d8'), *[face([(x * 8, 0), (x * 8, 11.8), (x * 8, 12), (x * 4.6, 16.1), (x * 8, 16.1)], BODY) for x in ()], rect(0, 32.2, 39, 1, EDGE), rect(0, 20.2, 39, .8, EDGE), *at(printed('GRABBO', 7, 'gloss:f6d860', .19), 0, 22.6, .05), *hi(*at(printed('GRABBO', 7, 'gloss:38105c', .3), .4, 22.2, .02)), *[face(star(r), m, .04).at(x, y) for x, y, r, m in ((-14, 12, 2.6, 'gloss:f06a9a'), (-13, 5, 1.7, 'gloss:7ad8f0'), (14, 12, 2.6, 'gloss:7ad8f0'), (13, 5, 1.7, 'gloss:f6d860'))]], f)
        o += each([rect(0, 76, 36, 10.6, 'glow:40125c', .05), *at(printed('CLAW-A-LOT', 5.2, EDGE, .19, gap=.22), 0, 73.4, .12), *[lathe([(.75, 0), (.6, .7), (0, 1)], ('glow:d8b050', PINK_)[i % 2], lo(6, 4)).at(rx=90).at(-18.3 + i * lo(3.33, 6.1), y, 0) for i in range(lo(12, 7)) for y in (70.2, 81.8)]], f)
        # left and right: the gates for the cars
        g = lambda p: p.at(ry=90 * s).at(20.06 * s, 0, 0); gate = [(-8.6, 34.3), (-8.6, 58), (-5.6, 61), (5.6, 61), (8.6, 58), (8.6, 34.3)]; o += each([strip([(-19, 32.2), (19, 32.2)], 1, EDGE), *[face([(-19 + k * 5.4, 27.6), (-16.4 + k * 5.4, 27.6), (-13.8 + k * 5.4, 30.8), (-16.4 + k * 5.4, 30.8)], ('gloss:f0b820', 'gloss:1c1824')[k % 2], .03) for k in range(7)], *[face(star(r), m, .04).at(x, y) for x, y, r, m in ((-12, 12, 4, 'gloss:f6d860'), (12, 13, 3.4, 'gloss:f06a9a'), (0, 20, 3, 'gloss:7ad8f0'), (-3, 7, 1.8, 'gloss:f6f2e8'))], rect(0, 76, 36, 10.6, 'glow:40125c', .05), *[face(star(3.8), EDGE, .12).at(x, 76) for x in (-12, 0, 12)]], g)
        o += [glowline(gate, PINK_, .7).at(ry=90 * s).at(20.1 * s, 0, 0)]
        for z in (-1, 1): o += [bx(s * 19, 34, z * 19, 2, 35, 2, CHROME, .3), bx(s * 19, 34, z * 9, 1.6, 27, 1.2, CHROME, .2)]
        o += [bx(0, 34, s * 19.6, 36, 1.2, .8, CHROME, 0), bx(0, 67.6, s * 19.6, 36, 1.4, .8, CHROME, 0)]
        o += [quad((a, 40, 19.6 * s), (a + .8, 40, 19.6 * s), (a + 12.8, 66, 19.6 * s), (a + 12, 66, 19.6 * s), 'glow:3c4656', (0, 0, s)) for a in hi_((-14, -11.4, 2))]
    o += [quad((-19, 34.1, -19), (19, 34.1, -19), (19, 34.1, 19), (-19, 34.1, 19), 'plush:5a2a78', (0, 1, 0)), quad((-19, 68.9, -19), (19, 68.9, -19), (19, 68.9, 19), (-19, 68.9, 19), 'glow:9c8c68', (0, -1, 0)), *[bx(x, 65, 0, 1, 1.6, 38, STEEL, 0) for x in (-8, 8)], bx(0, 63.6, 0, 18, 1.6, 3, STEEL, .2), bx(0, 64, 0, 6, 4, 6, DARK, .5)]
    # toys on both sides of the way
    K = ['bear', 'bunny', 'chick', 'blob']
    for s in (-1, 1):
        ry = 0 if s < 0 else 180
        for i, (x, k, c, z, y, b) in enumerate([(-13.5, 'bear', 'b98a5a', 14.6, 0, 1.45), (-5, 'bunny', 'f0a6c0', 14.8, 0, 1.25), (3.4, 'chick', 'f6d860', 14.6, 0, 1.3), (12.6, 'blob', '9ad4f0', 14.4, 0, 1.5), (-9, 'chick', '8ce0a8', 16.6, 9.5, 1.05), (0, 'bear', 'f4f0ea', 16.6, 9, 1.15), (8.6, 'bunny', 'c8a0e8', 16.6, 9.6, 1.1), (-15, 'blob', 'e8607a', 16.8, 16, .9), (4.6, 'blob', 'f0905a', 17, 17.5, .85)][:lo(9, 7)]): o += toy(k, c, b, x=x * (1 if s < 0 else -1), y=34 + y, z=s * z, ry=ry + (i * 37 % 50) - 25, rz=(i * 53 % 24) - 12 if y else 0)
    return o

# ---------------------------------------------------------------- bar
def bar():
    """130 wide, 36 deep, 45 high, front to +z; behind it a lit shelf that reaches up the wall."""
    TOP, WOOD = 'wood:6a3c28', 'wood:3c2030'; o = [bx(0, 0, 10, 128, 42, 12, WOOD, .5), bx(0, 42, 9, 130, 3, 18, TOP, .8), bx(0, 0, 17, 129, 3, 2, BLACK, .2), bx(-62, 0, -6, 6, 42, 22, WOOD, .5), bx(62, 0, -6, 6, 42, 22, WOOD, .5), bx(-62, 42, -7, 7, 3, 22, TOP, .6), bx(62, 42, -7, 7, 3, 22, TOP, .6)]
    for i in range(8):
        x = -56 + i * 16; o += [bx(x, 7, 15.9, 13.6, 30, .8, 'gloss:5c2050', .3), strip([(x - 5.6, 9.6), (x + 5.6, 9.6), (x + 5.6, 34.4), (x - 5.6, 34.4)], .6, ('glow:d83088', 'glow:28a0d8')[i % 2], True).at(z=16.4)]
    o += [rod((-63, 8, 18.6), (63, 8, 18.6), .8, CHROME, lo(8, 4)), bx(0, 40.4, 16.3, 128, .7, .6, 'glow:d8a040', 0)]
    # shelf at the wall with bottles and cups in front of light
    o += [bx(0, 44, -23, 120, 46, 1, 'glow:4c1c60', 0), *[bx(0, y, -21, 120, 1.2, 6, 'gloss:20162c', .2) for y in (48, 62, 76)], *[bx(x, 44, -21, 2, 47, 6.4, 'gloss:20162c', .2) for x in (-60, -20, 20, 60)], bx(0, 90, -21, 124, 2, 7, 'gloss:20162c', .3)]
    C = ['glow:307848', 'glow:a84c18', 'glow:28689c', 'glow:a02c48', 'glow:98802c', 'glow:6c34a0']; bottle = [(1.5, 0), (1.6, .6), (1.6, 5.4), (.6, 7.4), (.55, 9.4), (0, 9.5)][::lo(1, 1)]; cup = [(1.1, 0), (1.6, 3.6), (1.7, 3.8), (0, 3.8)]; s = 5
    for r, y in enumerate((49.2, 63.2, 77.2)):
        for i in range(lo(18, 10)):
            s = s * 16807 % 2147483647; x = -57 + (i + .5) * 114 / lo(18, 10); k = s % 6; x += (s % 100) / 100 - .5
            if min(abs(x - q) for q in (-20, 20)) < 2.2: continue
            o += [lathe([(a * 1.1, b * (1 + (s % 7) * .03)) for a, b in (bottle if s % 5 else cup)], C[k] if s % 5 else 'gloss:f0e8e0', lo(6, 4), 50).at(x, y, -20.6)]
    # on the bar: two slush machines, a popcorn box, cups
    for x, c in ((-36, 'glow:b02858'), (-27, 'glow:2070b0')): o += [bx(x, 45, 7, 8, 5, 10, 'gloss:e8e4e0', .5), lathe([(3.2, 0), (3.4, .4), (3.4, 7.4), (3, 8.2), (0, 8.4)], c, lo(14, 7), 50).at(x, 50, 6), lathe([(3.5, 0), (3.5, 1), (0, 1.6)], 'gloss:e8e4e0', lo(14, 7), 50).at(x, 58.2, 6), bx(x, 46, 12.6, 1.4, 2.4, 1.6, BLACK, .2)]
    o += [bx(30, 45, 7, 13, 4, 11, 'gloss:c02c28', .5), bx(30, 49, 7, 12, 10, 10, 'glow:6c5020', 0), bx(30, 59, 7, 13.4, 3, 11.4, 'gloss:c02c28', .6), *[bx(30 + i * 6, 49, 7 + k * 5, .8, 10, .8, CHROME, 0) for i in (-1, 1) for k in (-1, 1)], *[ball(1.5, 1.3, 1.5, 'plush:f6e6b0', lo(7, 4), lo(4, 3)).at(30 + (i % 5 - 2) * 2.3, 50.5 + (i // 5) * 1.5, 11 - (i % 3)) for i in range(lo(20, 8))]]
    for i, x in enumerate((-8, -3.6, .8, 50)): o += [lathe([(1.1, 0), (1.7, 4.6), (1.85, 4.8), (0, 4.9)], ('gloss:f0e8e0', 'gloss:e0507a', 'gloss:28b4c8', 'gloss:f0e8e0')[i], lo(10, 5), 50).at(x, 45, 11 - i), *hi(rod((x + .3, 49, 11 - i), (x + 1.2, 53.6, 10.4 - i), .2, 'gloss:f6f6f6', 4))]
    return o
MODELS = {'shell': shell, 'lanes': lanes, 'pit': pit, 'strike': strike, 'hockey': hockey, 'bigclaw': bigclaw, 'bar': bar}
