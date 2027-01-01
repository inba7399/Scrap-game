"""Small things of the arcade: what the tracks need (crates, rack, hood, curtains, ferns, covered machines, the lights of the hidden ways), what moves (balls, pins, disco ball, claw), stools and neon signs."""
from arckit import *
from hall import pin
from machines import BLACK, CHROME, DARK, GREY, STEEL, both_, grab, toy

def crate():
    """Drinks crate 13 x 13, 8 high, white: the room gives it a colour and piles them up. Bottle tops look out."""
    M, D = 'plastic:ffffff', 'plastic:b8b8b8'
    if LOW[0]: o = [drop(bx(0, 0, 0, 13, 7.9, 13, M, 0), (0, -1, 0), (0, 1, 0)), rect(0, 0, 11.6, 11.6, 'dark:181420').at(rx=-90).at(0, 7.2, 0)]; return o + [rect(0, 5.9, 4.2, 1.5, 'dark:181420', 6.56).at(ry=a) for a in (0, 90, 180, 270)]
    o = [bx(0, 0, 0, 12.6, .6, 12.6, D, 0), quad((-6, 6.2, -6), (6, 6.2, -6), (6, 6.2, 6), (-6, 6.2, 6), 'dark:181420', (0, 1, 0))]
    for a in range(4): o += each([bx(0, 0, 6.1, 13, 1.6, .8, M, .2), bx(0, 6.9, 6.1, 13, 1.1, .8, M, .2), bx(0, 2.6, 6, 11.6, 2.4, .5, M, .1), bx(-4.4, 4.9, 6, 3.6, 2.2, .5, M, 0), bx(4.4, 4.9, 6, 3.6, 2.2, .5, M, 0), rect(0, 4, 12, 7, 'dark:221c2c', 5.7), bx(6.05, 0, 6.05, .9, 8, .9, M, .2), *[bx(x, .8, 6.3, .5, 6.6, .4, D, 0) for x in (-3.2, 3.2)], rect(0, 3.8, 4.6, 1.5, 'gloss:f4f0e6', 6.28)], lambda p: p.at(ry=a * 90))
    return o + [lathe([(1.05, 0), (1.1, .5), (0, .7)], ('gloss:d8a830', 'gloss:c02c28', 'gloss:e8e4da')[(i * 3 + j) % 3], 7).at(-4.2 + i * 2.8, 6.6, -4.2 + j * 2.8) for i in range(4) for j in range(4)]
def rack():
    """Rack with bowling balls, 8 wide, 13 deep, 16 high (13 above y = 0)."""
    C = ('a82cc0', '2078d0', 'd83868', '28a878', 'e08c20', '5038c8', 'c83028', '1c98b8', '903cd0'); o = [bx(x, 0, z, 1, 15.4, 1, STEEL, .2) for x in (-3.3, 3.3) for z in (-5.9, 5.9)] + [bx(0, 15, 0, 7.8, .9, 13, 'gloss:2c1c58', .3), bx(0, 0, 0, 7.8, .8, 13, 'gloss:2c1c58', .2)]
    for r, y in enumerate((1.6, 6.2, 10.8)):
        o += [rod((x, y - .5, -6), (x, y - .5, 6), .3, STEEL, lo(6, 3)) for x in (-1.5, 1.5)]
        for i in range(3): o.append(marble(1.95, C[r * 3 + i], lo(14, 8), lo(9, 5), r + i).at(ry=i * 70).at(0, y + 1.5, -4 + i * 4))
    return o
def marble(r, c, seg=24, rings=14, seed=0):
    """A bowling ball: cloudy colour with lighter veins."""
    a = lin(c); return ball(r, r, r, 'gloss:ffffff', seg, rings).paint(lambda V: mix(a * .28, np.minimum(1, a * 1.25 + .03), step(.25, .75, noise(V / r, 1.8, seed))) + step(.50, .62, 1 - 2 * abs(noise(V / r, 2.3, seed + 5) - .5))[:, None] * step(.9, 1, 1 - 2 * abs(noise(V / r, 2.3, seed + 5) - .5))[:, None] * .5)
def bowl():
    """A rolling ball of radius 2; its way is +z."""
    o = [marble(2, 'b030d8', lo(28, 14), lo(18, 9), 3)]; 
    for x, y in ((-.42, .3), (.42, .3), (0, -.45)): o.append(face(circle((0, 0), .24, lo(12, 7)), 'dark:08060c').at(z=2.012).at(rx=-math.degrees(y / 2), ry=math.degrees(x / 2)))
    return o + [ring(2.004, .05, 'glow:8c30c0', lo(28, 14), 4).at(k=(1, .9, 1)).at(rz=90)]
def pins():
    """Ten pins on a circle of radius 3, each its own node with its foot as the middle."""
    return [], {f'pin{i}': ((x, 0, z), [pin(3.9, 12).at(x, 0, z)]) for i, (x, z) in enumerate([(c * 1.5 - r * .75, -2 + r * 1.3) for r in range(4) for c in range(r + 1)])}
def disco():
    """A ball of little mirrors, radius 1.8, on a cable of 26."""
    R = 1.8; n, m = lo(20, 10), lo(11, 6); V, F, M = [], [], []; C = ['chrome:f4f6ff', 'chrome:a8b4d8', 'chrome:d8c8f0', 'glow:c04890', 'glow:3898c0', 'chrome:f4f6ff', 'glow:b8b0c8']
    for i in range(m):
        for j in range(n):
            q = [(a, b) for a, b in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]; k = len(V); V += [(R * math.sin(math.pi * a / m) * math.sin(TAU * b / n), R * math.cos(math.pi * a / m), R * math.sin(math.pi * a / m) * math.cos(TAU * b / n)) for a, b in q]; F.append((k + 3, k + 2, k + 1, k)); M.append(C[(i * 7 + j * 5 + i * j) % 7])
    b = P(V, F, M, 4); c = np.array(b.V)[np.array(b.T)]; f = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); b = b if (f * c.mean(1)).sum() > 0 else P(V, [q[::-1] for q in F], M, 4)
    return [lathe([(.5, 0), (.5, .5), (.2, .7), (0, .8)], CHROME, lo(10, 5)).at(0, R - .1, 0), rod((0, R, 0), (0, 26, 0), .13, 'metal:8a90a0', lo(5, 3))], {'ball': ((0, 0, 0), [b])}
def motor():
    """What the disco ball hangs from: a box with lamps on two long rods. Its middle is where the cable ends."""
    o = [bx(0, 0, 0, 9, 4, 9, 'gloss:2c1c58', .6), lathe([(1.4, 0), (1.2, -1.4), (0, -1.6)][::-1], CHROME, lo(10, 5))]
    for a in range(4): o += each([rect(0, 2, 6, 1.6, ('glow:d83088', 'glow:28a0d8')[a % 2], 4.55)], lambda p: p.at(ry=a * 90))
    return o + [rod((x, 4, 0), (x, 99, 0), .35, 'metal:5a5678', lo(6, 3)) for x in (-3, 3)]
def claw(): """The big claw in the cabin, radius about 2, cable of 27.""" ; return [rod((0, 1, 0), (0, 27, 0), .2, 'dark:22222a', lo(6, 3)), *each(grab(1.2, 2, 2.0), lambda p: p.at(k=(1, 1, 1))), *hi(ring(1.05, .16, 'glow:d83088', 14, 4).at(0, 1.5, 0))]
def hood():
    """The hood of the ball return: 13 wide, 26 long along z, open at both ends; stands on y = 0 and ends at 10.1. Cars drive through (11 wide)."""
    C, L = 'gloss:3a2490', 'gloss:e8e0f4'; prof = lambda w, h, r: [(-w, 0), *[(-w + r - r * math.cos(a), h - r + r * math.sin(a)) for a in np.linspace(0, math.pi / 2, lo(5, 3))], *[(w - r + r * math.sin(a), h - r + r * math.cos(a)) for a in np.linspace(0, math.pi / 2, lo(5, 3))], (w, 0)]; a, b = A(prof(6.5, 10.1, 3.6)), A(prof(5.5, 9.2, 2.9)); n = len(a); o = []
    zs = [-13, -9, -8, 8, 9, 13]
    for z0, z1, c in zip(zs, zs[1:], (C, L, C, L, C)): V = np.vstack([np.column_stack([a, np.full(n, z0)]), np.column_stack([a, np.full(n, z1)])]); o.append(P(V, [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], c, 40)); o[-1] = o[-1] if (np.cross(V[1] - V[0], V[n] - V[0]) @ A(-1, .2, 0)) > 0 else P(V, [(i + n, i + 1 + n, i + 1, i) for i in range(n - 1)], c, 40)
    V = np.vstack([np.column_stack([b, np.full(n, -13)]), np.column_stack([b, np.full(n, 13)])]); o.append(P(V, [(i + n, i + 1 + n, i + 1, i) for i in range(n - 1)], 'dark:1c1634', 40)); o[-1] = o[-1] if (np.cross(V[n + 1] - V[n], V[0] - V[n]) @ A(1, 0, 0)) > 0 else P(V, [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], 'dark:1c1634', 40)
    for s in (-1, 1): V = np.vstack([np.column_stack([a, np.full(n, 13. * s)]), np.column_stack([b, np.full(n, 13. * s)])]); o.append(facing(P(V, [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], 'glow:28a0d8', 30), (0, 0, s)))
    o += [quad((x * 5.44, 4, z), (x * 5.44, 4, z + 3), (x * 5.44, 4.8, z + 3), (x * 5.44, 4.8, z), 'glow:c89a28', (-x, 0, 0)) for x in (-1, 1) for z in (-10, -4, 2, 8)]; return o + [face(circle((0, 5.2), 2.1, lo(16, 8)), m, .03 + k).at(ry=90 * s).at(6.5 * s, 0, 0) for s in (-1, 1) for m, k in (('gloss:e0507a', 0),)]
def curtain():
    """Black rubber strips, 14 wide, 14 high, with gaps: cars drive through."""
    o = [bx(0, 13.2, 0, 14, .8, 1, STEEL, .1)]; n = 9
    for i in range(n): x = -6.2 + i * 1.55; w, t = .68, (-1) ** i * .22; V = [(x - w, 13.4, t), (x + w, 13.4, t), (x + w, .6 + (i % 3) * .3, t * 2.2 + .5 * math.sin(i * 2)), (x - w, .6 + (i % 3) * .3, t * 2.2 + .5 * math.sin(i * 2) - .3)]; o += [quad(*V, 'rubber:2a2634', (0, 0, 1)), quad(*V, 'rubber:2a2634', (0, 0, -1)), quad(*[(a, b * .0 + (1.9 if j < 2 else 1.3) + (i % 3) * .3, c + .05) for j, (a, b, c) in enumerate([V[0], V[1], V[2], V[3]])], 'glow:b88c20', (0, 0, 1))] if not LOW[0] or i % 2 == 0 else [quad(*V, 'rubber:2a2634', (0, 0, 1)), quad(*V, 'rubber:2a2634', (0, 0, -1))]
    return o
def fern():
    """Big plastic fern in a pot, 12 x 9, 25 high: long fronds that hang over, each with leaflets on both sides. Soft: cars may touch it."""
    o = [lathe([(2.6, 0), (3.5, 5.0), (3.9, 5.2), (3.9, 6.4), (3.3, 6.4), (3.1, 5.6), (0, 5.6)], 'gloss:d8501c', lo(14, 7), 40)]; n = lo(13, 9)
    for i in range(n):
        f = ((i * 5) % n) / n; h, out = 8 + 12.5 * f, 6.4 - 2.6 * f; p = curve([(0, 5.6, 0), (out * .22, 5.6 + h * .66, 0), (out * .66, 5.6 + h * .99, 0), (out * 1.08, 5.6 + h * .70, 0)], 16); t = unit(np.gradient(p, axis=0)); V, F = [], []
        for k in range(3, 16, lo(1, 2)):
            w = (2.9 if k < 9 else 2.9 * (17 - k) / 8) * (.55 + .15 * min(k, 6) / 2); s = lo(.62, 1.15)
            for sd in (-1, 1): j = len(V); V += [p[k] - t[k] * s, p[k] + t[k] * s, p[k] + t[k] * 1.5 + A(0, -.28 * w, sd * w)]; F.append((j, j + 1, j + 2) if sd > 0 else (j + 1, j, j + 2))
        g = lin(('4fb046', '2f8a44', '74c452')[i % 3]); o += [q.paint(lambda V: g * (.34 + .72 * step(6, 20, V[:, 1]))[:, None]).at(ry=i * 137.5).at(k=(1, 1, .76)) for q in (P(V, F, 'leaf:ffffff', 20), P(V, [x[::-1] for x in F], 'leaf:ffffff', 20))]; o.append(tube(p[::lo(2, 4)], .16, 'leaf:2f6a30', 3, ends='oo').at(ry=i * 137.5).at(k=(1, 1, .76)))
    return o
def old():
    """Two old machines under a dusty sheet, 26 x 46, 63 high. One sign still glows through a corner that slipped."""
    def f(a, v):      # around and up: a rounded box with folds that open towards the hem
        t = a * TAU; c, s = np.cos(t), np.sin(t); q = (abs(c) ** 5 + abs(s) ** 5) ** (-1 / 5); two = 1 + .0 * v; top = 62 - 3.5 * abs(np.sin(s * q * 1.45 + .2)) ; y = 5 + (top - 5) * v; w = 1 - .07 * v; fold = (1 - v) ** 1.3 * (.55 * np.sin(t * 17 + 1) + .5 * np.sin(t * 9 + v * 3)); return np.stack([(c * q * 12.3 * w + c * fold) * two, y + (1 - v) * .8 * np.sin(t * 9), s * q * 22.2 * w + s * fold], -1)
    na, nv = lo(64, 22), lo(8, 3); g = np.array([[f(i / na, j / nv) for i in range(na)] for j in range(nv + 1)]); rings = [g[j] for j in range(nv + 1)]; c = g[-1].mean(0) + A(0, .6, 0)
    for k in (.86, .5): rings.append((g[-1] - c) * A(k, 1, k) + c + A(0, 1.0 - .2 * k, 0))
    V = np.vstack(rings + [c + A(0, .9, 0)]); m = len(rings); F = [(j * na + i, (j + 1) * na + i, (j + 1) * na + (i + 1) % na, j * na + (i + 1) % na) for j in range(m - 1) for i in range(na)] + [((m - 1) * na + i, m * na, (m - 1) * na + (i + 1) % na) for i in range(na)]
    p = P(V, F, 'cloth:ffffff', 80); col = lin('9a90b8'); p = p.paint(lambda V: col * (.55 + .5 * step(0, 62, V[:, 1]) + .22 * (noise(V, .35) - .5))[:, None]); o = [p, bx(0, 0, 11, 22, 6, 20, 'dark:181422', .2), bx(0, 0, -11, 22, 6, 20, 'dark:181422', .2)]
    for s in (-1, 1): o += each([rect(0, 40, 15, 10, 'glow:28603c', 13.0), *at(printed('ZZZ', 5, 'glow:68d878', .2), 0, 37.6, 13.15)], lambda q: q.at(ry=90 * s).at(0, 0, 10 * s)) if s > 0 else []
    return o
def arrow():
    """Head of the light in the mouth of a hidden way: an arrow of tube that points down, 1.4 wide. It stands on top of a post."""
    return [tube([(0, 4.6, 0), (0, .5, 0)], .2, 'glow:f0b020', lo(6, 4)), *[tube([(s * .55, 1.5, 0), (0, .35, 0)], .2, 'glow:f0b020', lo(6, 4)).at(ry=r) for s in (-1, 1) for r in (0, 90)], lathe([(0, 4.5), (.62, 4.9), (.66, 5.4), (0, 5.9)], 'glow:f0c860', lo(10, 5), 60)]
def post(): """Its post, 1 high: the room makes it as long as it must be."""; return [bx(0, 0, 0, .7, 1, .7, 'gloss:1f5fd0', 0)]
def stool():
    """Bar stool, 34 high: red seat, chrome leg, ring for the feet."""
    return [lathe([(5.4, 0), (5.2, .7), (1.6, 1.6), (.8, 2.4), (.8, 29)], CHROME, lo(18, 8), 40), ring(4, .42, CHROME, lo(20, 9), lo(6, 4)).at(0, 11, 0), *[rod((.7 * math.sin(a), 11, .7 * math.cos(a)), (4 * math.sin(a), 11, 4 * math.cos(a)), .3, CHROME, lo(5, 3)) for a in (0, 2.1, 4.2)], lathe([(1, 28.6), (5.2, 29.4, 'metal:c8ccd4'), (5.5, 30.6, 'gloss:c02430'), (5.5, 32.4), (4.6, 33.6), (0, 34)], STEEL, lo(20, 9), 50)]
def bigpin(): """A giant pin, 34 high, stands on the floor."""; return [pin(34, 26, big=True)]
def lanepin(): """One of the ten at the end of the middle lane, 15 high."""; return [pin(15, 14)]
def panda(): """A plush toy as big as a car for the top of a machine."""; return toy('bear', 'f0a6c0', 1.0)
def chick(): return toy('chick', 'f6d860', 1.0)
# ---- neon signs: a dark board, the word and a little picture of tube. Middle at 0, front to +z
def board(w, h, mat, r=3.5): q = rounded([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], r, lo(3, 1)); return [slab(q, 1, 'dark:100a20', 'z').at(z=-.5), glowline(grow(q, -1.1), mat, .55, True).at(z=.7)]
def sign0():
    """Glowtown, for the back wall."""
    a = neon('GLOW', 15, 'glow:d8307c', .05); b = neon('TOWN', 15, 'glow:2c98d8', .05); wa, wb = width('GLOW', 15, .34), width('TOWN', 15, .34); return [*board(wa + wb + 17, 25, 'glow:7c34d8', 6), *at(a, -wb / 2 - 2.4, -7.5, .9), *at(b, wa / 2 + 2.4, -7.5, .9)]
def sign1():
    """Bleep bloop, for the left wall."""
    return [*at(neon('BLEEP', 12, 'glow:38b858', .055, .15), -4, 1.5, .8), *at(neon('BLOOP', 12, 'glow:d8307c', .055, .15), 6, -13.5, .8), glowline([(-34, -4), (-26, -4), (-26, 4)], 'glow:2c98d8', .5), glowline([(38, 3), (30, 3), (30, -5)], 'glow:2c98d8', .5), *[glowline([(x, y), (x + 2.2, y), (x + 2.2, y + 2.2), (x, y + 2.2)], 'glow:d8a828', .4, True) for x, y in ((-36, 10), (-31, 13), (34, -14), (38, -11))]]
def sign2():
    """Snacks, with a cup, for the wall above the bar."""
    cup = [glowline([(-4.4, 5), (-3, -7), (3, -7), (4.4, 5)], 'glow:2c98d8', .5, True), glowline([(1, 5), (2.6, 11), (5, 12)], 'glow:d8a828', .5), glowline([(-3.9, 1), (3.9, 1)], 'glow:d8307c', .5)]; return [*board(68, 20, 'glow:d8307c', 5), *at(neon('SNACKS', 10.5, 'glow:d8a050', .06), 7, -5.2, .9), *at(cup, -25, 0, 1)]
def sign3():
    """Prizes, with a star, for the front wall."""
    return [*board(66, 19, 'glow:2c98d8', 5), *at(neon('PRIZES', 10.5, 'glow:b848d8', .06), 6.5, -5.2, .9), glowline(star(6.6), 'glow:d8a828', .5, True).at(-24, -.4, 1)]
def sign4():
    """A rocket of tube with a planet, without words."""
    return [glowline([(0, 14), (4, 7), (4, -6), (-4, -6), (-4, 7)], 'glow:b8b0c8', .5, True), glowline([(4, -1), (8, -8), (4, -6)], 'glow:d8307c', .5), glowline([(-4, -1), (-8, -8), (-4, -6)], 'glow:d8307c', .5), glowline([(-2, -8), (0, -15), (2, -8)], 'glow:d88c20', .55), glowline(circle((0, 4), 2, lo(10, 6)), 'glow:2c98d8', .4, True), glowline(circle((17, 9), 5, lo(18, 12)), 'glow:38b858', .5, True), glowline([(17 + math.cos(t) * 9, 9 + math.sin(t) * 2.2 + math.cos(t) * 2) for t in np.linspace(-3.5, .4, lo(14, 10))], 'glow:38b858', .4), glowline(star(2.6, 4, .3), 'glow:d8a828', .35, True).at(-14, 10), glowline(star(1.9, 4, .3), 'glow:d8a828', .35, True).at(13, -9)]
def sign5():
    """A ball that hits two pins, of tube."""
    p = [(1.9, 0), (3.1, 6.6), (2.2, 12), (1.45, 16), (2.0, 21), (0, 25)]; q = [(x * .8, y * .8) for x, y in p] + [(-x * .8, y * .8) for x, y in p[-2::-1]]; return [glowline(q, 'glow:c8c0d0', .45, True).at(rz=-14).at(7, -10), glowline(q, 'glow:c8c0d0', .45, True).at(rz=-34).at(13, -9), glowline(circle((-7, -4), 6, lo(20, 14)), 'glow:2c98d8', .5, True), *[glowline(circle((-7 + a, -2.4 + b), .7, 5), 'glow:2c98d8', .3, True) for a, b in hi_(((-1.4, 1), (1, 1.6), (.2, -.6)))], *[glowline([(-15, y), (-24, y)], 'glow:d8307c', .45) for y in (-8, -4, 0)]]
def hi_(x): return () if LOW[0] else x
MODELS = {'crate': crate, 'rack': rack, 'bowl': bowl, 'pins': pins, 'disco': disco, 'motor': motor, 'claw': claw, 'hood': hood, 'curtain': curtain, 'fern': fern, 'old': old, 'arrow': arrow, 'post': post, 'stool': stool, 'bigpin': bigpin, 'lanepin': lanepin, 'panda': panda, 'chick': chick, 'sign0': sign0, 'sign1': sign1, 'sign2': sign2, 'sign3': sign3, 'sign4': sign4, 'sign5': sign5}
