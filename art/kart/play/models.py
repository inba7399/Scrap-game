"""Playroom Railway: wooden toys on a braided rug. Building blocks are about 6 units wide (4 cm), a domino is 12 high."""
from common.kit import *
import common.kit as kit

# Every model is built twice: once as it is, and once plain, with sharp edges and fewer sides, for phones and for far away (written as '<id>~').
LOW = False
less = lambda n, k=.6, lo=4: max(lo, round(n * k)) if LOW else n
def thin(P, tol):
    """Leaves out points of an outline that lie nearly on the line between others; where the material changes a point stays."""
    keep = [0] + [i for i in range(1, len(P) - 1) if len(P[i]) > 2] + [len(P) - 1]; o = set(keep)
    def go(a, b):
        if b - a < 2: return
        p, q = A(P[a][:2]), A(P[b][:2]); d = q - p; L = np.linalg.norm(d) + 1e-9; e = [abs(d[0] * (P[i][1] - p[1]) - d[1] * (P[i][0] - p[0])) / L if L > 1e-6 else math.dist(P[i][:2], p) for i in range(a + 1, b)]; k = int(np.argmax(e))
        if e[k] > tol: o.add(a + 1 + k); go(a, a + 1 + k); go(a + 1 + k, b)
    for a, b in zip(keep, keep[1:]): go(a, b)
    return [P[i] for i in sorted(o)]
def box(w, h, d, mat, b=.06, top=None): return kit.box(w, h, d, mat, 0 if LOW else b, top)
def lathe(prof, mat, seg=12, sharp=38, **k): return kit.lathe(thin(prof, .07 * max(max(p[0] for p in prof), .4 * abs(prof[-1][1] - prof[0][1]))) if LOW and len(prof) > 3 else prof, mat, less(seg, .62, 5), sharp, **k)
def cyl(r, h, mat, seg=12, b=0.): return lathe([(0, 0), (r, 0), (r, h), (0, h)] if LOW or not b else [(0, 0), (r - b, 0), (r, b), (r, h - b), (r - b, h), (0, h)], mat, seg, 40)
def ell(rx, ry, rz, mat, seg=10, rings=6): return kit.ell(rx, ry, rz, mat, less(seg, .62, 5), less(rings, .62, 3))
def lump(rx, ry, rz, mat, seg=10, rings=6, *a): return kit.lump(rx, ry, rz, mat, less(seg, .65, 5), less(rings, .65, 3), *a)
def tube(pts, r, mat, seg=6, n=None, **k): return kit.tube(pts, r, mat, less(seg, .6, 3), less(n, .6, 2) if n else None, **k)
def rod(a, b, r, mat, seg=6, **k): return kit.rod(a, b, r, mat, less(seg, .6, 3), **k)
def ring(R, r, mat, seg=16, sec=6, part=1.): return kit.ring(R, r, mat, less(seg, .6, 5), less(sec, .6, 3), part)
def coil(R, r, h, turns, mat, per=10, sec=5): return kit.coil(R, r, h, turns if not LOW else turns * .7, mat, less(per, .6, 5), less(sec, .6, 3))
def plate(out, th, mat, side=None, b=0., **k): return kit.plate(out, th, mat, side, 0 if LOW else b, **k)
def stitches(*a, **k): return G() if LOW else kit.stitches(*a, **k)
def rivet(*a): return G() if LOW else kit.rivet(*a)
def bulbs(pts, r, **k): return sum((kit.ell(r, r * 1.3, r, BULB, 4, 2).at(p[0], p[1] - r, p[2]) for p in pts), G()) if LOW else kit.bulbs(pts, r, **k)
def front(g): return G(*[Part(p.V, [f for f in p.F if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[2] > 1e-6], p.M[0], p.sharp) for p in g.p])          # only what looks to +z
def words(text, h, mat, th=.05, w=.16): g = kit.words(text, h, mat, th, w); return front(g) if LOW else g

BEECH, MID, DARKW = 'wood:dcb583', 'wood:c99d66', 'wood:9c6f40'
R, B, Y, V, O, W, K = (f'paint:{c}' for c in ('c23b2e', '2f6da8', 'e6b02e', '4f9150', 'dc7a2f', 'f1e8d6', '2b2622'))
TIN, TIN2 = 'metal:93abab', 'metal:6f8789'
SIDES = ((0, 0), (90, 1), (180, 0), (270, 1))


# ---------------------------------------------------------------- building blocks
def cube(w, h, d, mat, seed=0, b=.32): return box(w, h, d, mat, b).vary(.06, 5, seed)
def way(w, h, d, r, mat, foot=0., b=.28, n=9, seed=0):
    """A block with a round way through it, r wide to each side, straight up to foot."""
    t = np.linspace(math.pi, 0, less(n, .6) + 1); q = [(-w / 2, 0)] + ([(-r, 0)] if foot else []) + [(math.cos(a) * r, foot + math.sin(a) * r) for a in t] + ([(r, 0)] if foot else []) + [(w / 2, 0), (w / 2, h), (-w / 2, h)]; return plate(q, d, mat, b=b).vary(.06, 6, seed)
def gable(w, h, d, mat): return plate([(-w / 2, 0), (w / 2, 0), (0, h)], d, mat, b=.25)
def spire(w, h, mat): return lathe([(0, 0), (w * .70, 0), (w * .70, .5), (.25, h), (0, h + .1)], mat, 4, 30, turn=45)
def cone(r, h, mat): return lathe([(0, 0), (r - .2, 0), (r, .3), (.3, h - .15), (0, h)], mat, 12, 40)
def drumb(r, h, mat): return cyl(r, h, mat, 12, b=.28)
def star(r, mat, th=.2, k=.46):
    g = plate([(math.sin(i * math.pi / 5) * r * (1 if i % 2 == 0 else k), math.cos(i * math.pi / 5) * r * (1 if i % 2 == 0 else k)) for i in range(10)], th, mat); return front(g) if LOW else g
def disc(r, mat, th=.1, seg=10): return dot(r, mat, less(seg, .7, 5)).at(z=th) if LOW else lathe([(r, 0), (r * .96, th), (0, th)], mat, seg, 40).at(pitch=90)          # lies on a wall that looks to +z


def dot(r, mat, seg=7):
    seg = min(seg, 4) if LOW and r < .7 else seg; return G(Part([A(math.cos(q) * r, math.sin(q) * r, 0) for q in np.arange(seg) * TAU / seg], [tuple(range(seg))], mat))      # a flat painted spot that looks to +z


def castle():
    """Stands across the road: y = 0 is the road, the floor is 3.8 below. Free inside: 18.6 wide, 13 high; 24 long."""
    g = G(); y0 = -3.8
    for z in (-1, 1):
        g += way(26, 19.6, 5.4, 9.3, BEECH, 7.6, seed=z + 2, n=12).at(0, y0, z * 9.2) + gable(9.4, 4.8, 5, R).at(0, 15.8, z * 9.2)
        for x in (-1, 1): g += cube(4.2, 3.2, 4.6, B if x * z > 0 else Y).at(x * 8.4, 15.8, z * 9.2, yaw=4 * x * z)
        for i, x in enumerate((-10.9, 0, 10.9)): g += disc(1.0 if i == 1 else .8, (Y, R, Y)[i], .16, 12).at(x, 14.4 if i == 1 else 9.5, z * 11.92, yaw=0 if z > 0 else 180)
    for x in (-1, 1):
        for z in (-1, 1):
            a = [(R, Y, V, B), (B, V, Y, R)][(x * z + 1) // 2]; g += (way(7.2, 7, 7.2, 2, BEECH, 1.6, n=6) + cube(6.8, 6.2, 6.8, a[0], 1).at(y=7, yaw=3 * z) + cube(6.4, 5.4, 6.4, BEECH, 2).at(y=13.2, yaw=-4 * x) + cube(7.8, 1.7, 7.8, a[1], 3).at(y=18.6, yaw=2) + drumb(2.9, 4.6, a[2]).at(y=20.3) + cone(4.1, 6.8, R).at(y=24.9)).at(x * 16.8, y0, z * 9.4, yaw=90)
        g += way(11.4, 8.6, 4.4, 3.1, MID, 2, n=7).at(x * 16.2, y0, 0, yaw=90) + cube(4.4, 4.6, 5.2, (Y, B)[x > 0], 5).at(x * 16.2, y0 + 8.6, -2.9) + cube(4.4, 4.6, 5.2, (R, V)[x > 0], 6).at(x * 16.2, y0 + 8.6, 2.9) + cube(4.8, 1.4, 11.2, BEECH, 7).at(x * 16.2, y0 + 13.2, 0)
        g += rod((x * 16.8, 27.6, -9.4), (x * 16.8, 34.2, -9.4), .2, DARKW, 5) + plate([(0, 0), (0, 3), (5, 1.5)], .16, f'felt:{RED if x > 0 else MUSTARD}').at(x * 16.8 + .1, 31, -9.4)
    return g
def tower_a(): return cube(5.6, 7, 6, BEECH, 1).at(-5.4) + cube(5.6, 7, 6, BEECH, 2).at(5.4) + way(17, 7.4, 6, 4.6, R, 0, seed=3).at(y=7) + cube(7.4, 6, 6, Y, 4).at(-3.4, 14.4, yaw=3) + cube(6, 6, 6, B, 5).at(4.2, 14.4, yaw=-5) + cube(15.6, 1.8, 6.6, BEECH, 6).at(y=20.4) + gable(9, 5, 5.6, R).at(-2.4, 22.2) + drumb(2.2, 4, V).at(5.2, 22.2)
def tower_b(): return cube(8.6, 5, 8.6, B, 1) + drumb(3, 6.4, BEECH).at(y=5) + cube(8.4, 1.8, 8.4, Y, 2).at(y=11.4, yaw=10) + cube(6, 6, 6, R, 3).at(y=13.2, yaw=-6) + drumb(2.7, 5, V).at(y=19.2) + cone(4.2, 6.6, Y).at(y=24.2)
def tower_c():
    g = cube(20, 2, 7, MID, 9).at(y=16.8) + spire(6.4, 6, R).at(-6.4, 25.2) + spire(6.4, 6, B).at(6.4, 25.2) + way(7.6, 6.4, 5.6, 2.2, Y, 1.4, n=6).at(y=18.8)
    for x in (-1, 1): g += way(6.4, 8.4, 6.4, 1.9, BEECH, 2, n=6).at(x * 6.6, 0, 0, yaw=90) + cube(6, 8.4, 6, V if x > 0 else O, 3 + x).at(x * 6.6, 8.4, 0, yaw=4 * x) + cube(5.6, 6.4, 5.6, BEECH, 6 + x).at(x * 6.4, 18.8)
    return g
def heap():
    """Blocks that fell over."""
    r = np.random.RandomState(4); g = G()
    for i, (x, z, y) in enumerate(((0, 0, 0), (6.8, 1.4, 0), (-6.4, 2.2, 0), (2.4, 7, 0), (3.2, .8, 5.4))): g += cube(5.4, 5.4, 5.4, (R, B, Y, V, BEECH)[i], i).at(x, y, z, yaw=r.uniform(0, 90))
    return g + drumb(2.2, 6, O).at(-3, 2.2, 7.6, yaw=70, pitch=90) + gable(8, 4.4, 4, B).at(9.4, 0, 8, yaw=40) + way(10, 5, 4, 2.9, BEECH, 0, n=6).at(-9.6, 0, 9.4, yaw=-30)
def abc(ch, frame, ink, seed=0):
    """A letter on four sides, 7.4 wide."""
    g = cube(7.4, 7.4, 7.4, frame, seed, .5)
    for yaw, q in SIDES: g += (plate([(-2.9, .85), (2.9, .85), (2.9, 6.5), (-2.9, 6.5)], .1, W) + words(ch, 3.5, ink[q], .12, .19).at(0, 1.9, .06)).at(z=3.72).at(yaw=yaw)
    return g
PIPS = {1: '4', 2: '08', 3: '048', 4: '0268', 5: '02468', 6: '035268'}
def domino(col, a, b, ink=W):
    """Stands on its short side, 6.4 x 12.6 x 2.3, dots on both sides."""
    g = box(6.4, 12.6, 2.3, col, .38)
    for s in (0, 180):
        q = box(5.0, .3, .06, ink, 0).at(0, 6.15, 1.16)
        for n, y in ((a, 9.5), (b, 3.1)):
            for c in PIPS[n]: i = int(c); q += dot(.64, ink).at((i % 3 - 1) * 1.75, y + (1 - i // 3) * 1.75, 1.19)
        g += q.at(yaw=s)
    return g
ROW = ((R, 3, 5), (Y, 2, 6), (B, 4, 1), (V, 6, 3), (O, 1, 4), (R, 5, 2), (B, 2, 3), (Y, 4, 4))
def dominoes():
    """Eight in a row along z, 5.6 apart, each its own piece that turns about its lower front edge."""
    g = G()
    for i, (c, a, b) in enumerate(ROW): g.move(f'm_d{i}', (0, 0, i * 5.6 + 1.15), domino(c, a, b, W if c != Y else K).at(0, 0, i * 5.6))
    return g


# ---------------------------------------------------------------- rug, railway, bridge
RUG = ['c08189', 'd9c9a8', '6a9c9b', '5d7fa6', 'd3ad5a', 'dccbaa', 'b96a56', '7d9a62', 'd8c6a4', '86709a']
def rug(w=.0238, n=21):
    """Half of the rug, 100 units wide and long, stretched in the game, which lays it twice. Braids sewn into an oval, each strand one slanted face."""
    V, F, M = [], [], []
    for i in range(n):
        a0, a1 = 1 - i * w * 2, 1 - (i + 1) * w * 2; N = max(4, int((32 if LOW else 60) * (a0 + a1) / 2)); e = math.pi / N; t = np.arange(N) * e; h = RUG[i % len(RUG)]; c = [''.join(f'{min(255, int(int(h[q:q + 2], 16) * f)):02x}' for q in (0, 2, 4)) for f in (.92, 1.0, 1.08)]
        P = lambda k, y, a: A(math.sin(a) * 50 * k, y, math.cos(a) * 50 * k); lo = max(a1, .004)
        for j, a in enumerate(t):
            for (k0, y0, d0), (k1, y1, d1), m in ((((a0, -.42, 0), (lo, -.42, .9), c[j % 3]),) if LOW else (((a0, -.42, 0), ((a0 + a1) / 2, .25, .9), c[j % 3]), (((a0 + a1) / 2, .25, .9), (lo, -.42, 0), c[(j + 1) % 3]))): q = len(V); V += [P(k0, y0, a + d0 * e), P(k0, y0, a + (1 + d0) * e), P(k1, y1, a + (1 + d1) * e), P(k1, y1, a + d1 * e)]; F.append((q, q + 1, q + 2, q + 3)); M.append(f'knit:{m}')
    g = G(Part(V, F, M, 75)); return g if not LOW else g.at(y=.4)
def railway(rx=46., rz=56.):
    """The small railway: a closed oval of wood with two grooves; the train drives on it (y = 0 is its ground, 1.3 high)."""
    N = 36 if LOW else 66; t = np.arange(N) * TAU / N; X = [-2.9, -2.7, -1.75, -1.05, 1.05, 1.75, 2.7, 2.9]; H = [.0, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, .0]; V, F, M = [], [], []
    for a in t:
        p = A(math.sin(a) * rx, 0, math.cos(a) * rz); o = unit(A(math.sin(a) * rz, 0, math.cos(a) * rx)); V += [p + o * x + A(0, h, 0) for x, h in zip(X, H)]
    m = len(X)
    for i in range(N):
        k = (i + 1) % N; c = (BEECH, 'wood:d3a870')[i // 6 % 2]
        for j in range(m - 1): F.append((i * m + j, k * m + j, k * m + j + 1, i * m + j + 1)); M.append(DARKW if j in (2, 4) else MID if j in (0, 6) else c)
    g = G(Part(V, F, M, 30))
    for i in range(0, 0 if LOW else N, 6): p = V[i * m] * .5 + V[i * m + 7] * .5; g += lathe([(.85, 0), (.8, .04), (0, .04)], DARKW, 8, 30).at(p[0], 1.31, p[2])
    return g
def pier():
    """Under the bridge: 10.1 high, made lower in the game where the road lies lower; 15.4 across the road."""
    return way(15.4, 10.1, 4.6, 5.0, BEECH, 3.0, b=.34, seed=3)
def pier_b():
    """The same out of blocks."""
    return cube(4.8, 4.2, 4.8, B, 1).at(-5) + cube(4.8, 4.2, 4.8, R, 2).at(5) + cube(4.4, 4.1, 4.4, BEECH, 3).at(-5, 4.2, yaw=5) + cube(4.4, 4.1, 4.4, Y, 4).at(5, 4.2, yaw=-4) + cube(15.4, 1.8, 4.8, MID, 5).at(y=8.3)
def wheels(x, zs, r, col, y=None):
    g = G()
    for z in zs:
        for s in (-1, 1): g += (lathe([(0, 0), (r, 0), (r, .55, W), (r * .5, .62, col), (0, .7)], col, 10, 35)).at(s * x, y or r, z, roll=-90 * s)
    return g
def engine():
    """11 long, drives to +z."""
    g = box(4.4, 1.3, 11, R, .22).at(y=1.3) + lathe([(0, 0), (1.9, 0), (1.95, .25, B), (1.95, 5.6, Y), (2.05, 5.7), (2.05, 6.2), (1.5, 6.5), (0, 6.6)], B, 14, 40).at(0, 4.4, -1.5, pitch=90) + box(4.5, 4.0, 3.4, B, .25).at(0, 2.6, -3.4) + box(5.2, .7, 4.4, R, .25).at(0, 6.6, -3.4)
    g += lathe([(0, 0), (.75, 0), (.7, 1.6), (1.15, 2.6, K), (1.1, 2.75), (.7, 2.5), (0, 2.5)], R, 10, 40).at(0, 6.0, 3.4) + lathe([(.8, 0), (.8, .7), (.45, 1.15), (0, 1.25)], BRASS, 9, 50).at(0, 6.1, .7) + lathe([(.55, 0), (.6, .3), (0, .5)], 'amber:ffc45a', 8).at(0, 5.0, 5.0, pitch=90)
    for x in (-1, 1): g += box(.1, 1.7, 1.7, 'gloss:2d3b46', 0).at(x * 2.26, 4.4, -3.4) + rod((x * 2.75, 1.5, -2.8), (x * 2.75, 1.5, 2.8), .22, BRASS, 5)
    for i, (x, y, z, r) in enumerate(((0, 9.6, 3.1, 1.0), (.3, 11, 2.2, 1.35), (-.2, 12.6, .9, 1.65))): g += lump(r, r * .9, r, 'cotton:f4f0e8', 7, 5, .16, 2.4, i)
    return g + wheels(1.9, (-3.6, 0, 3.6), 1.5, Y) + lathe([(.6, 0), (.6, .5), (0, .5)], STEEL, 8).at(0, 1.8, 5.5, pitch=90) + lathe([(.6, 0), (.6, .5), (0, .5)], STEEL, 8).at(0, 1.8, -5.5, pitch=-90)
def wagon(kind):
    g = box(4.4, 1.2, 9, (V, Y, O)[kind], .22).at(y=1.3) + wheels(1.9, (-2.8, 2.8), 1.35, (R, B, V)[kind]) + lathe([(.6, 0), (.6, .4), (0, .4)], STEEL, 8).at(0, 1.8, 4.5, pitch=90)
    if kind == 0:
        for x, y in ((-1.15, 3.4), (1.15, 3.4), (0, 5.2)): g += lathe([(0, 0), (1.05, 0), (1.1, .1, 'wood:7b5233'), (1.1, 7.7, 'wood:e2bf8c'), (1.05, 7.8), (0, 7.8)], 'wood:e2bf8c', 9, 40).at(x, y, -3.9, pitch=90)
    elif kind == 1:
        for x in (-1, 1): g += box(.5, 1.9, 8.6, B, .12).at(x * 1.95, 2.5, 0)
        g += box(4.2, 1.9, .5, B, .12).at(0, 2.5, 4.05) + box(4.2, 1.9, .5, B, .12).at(0, 2.5, -4.05)
        for i, z in enumerate((2.5, 0, -2.5)): g += peg((RED, '4f9150', '8f6f9c')[i], i).at(0, 2.4, z, k=1.25)
    else:
        for i in range(9): g += lump(1.0, .9, 1.0, ('gloss:c23b2e', 'gloss:2f6da8', 'gloss:e6b02e', 'gloss:4f9150')[i % 4], 7, 4, .02).at((i % 2 - .5) * 1.9, 3.1 + (i == 8) * 1.2, (i // 2 - 1.8) * 2.0)
        for x in (-1, 1): g += box(.4, 1.4, 8.6, BEECH, 0).at(x * 2.0, 2.5, 0)
    return g

def train():
    """Engine and three wagons as own pieces, all at the origin; the game puts them on the rails around it."""
    g = G()
    for i, m in enumerate((engine(), wagon(0), wagon(1), wagon(2))): g.move(f'm_t{i}', (0, 0, 0), m)
    return g


# ---------------------------------------------------------------- little wooden people and their village
def peg(col, hat=0, fine=False):
    """A turned wooden doll, 4 high."""
    n = 9 if fine else 6; c = f'paint:{col}'; g = lathe([(1.0, 0), (.95, .5), (.72, 1.9), (.42, 2.25, 'paint:e9c79b'), (.84, 2.85), (.78, 3.5), (0, 4.0)], c, n, 75) if not fine else lathe([(0, 0), (.95, 0), (1.0, .25), (.72, 1.9), (.42, 2.25, 'paint:e9c79b'), (.80, 2.75), (.84, 3.2), (.62, 3.7), (0, 3.95)], c, n, 60)
    for x in () if LOW else (-1, 1): g += (dot(.11, 'gloss:1c1614', 5) if not fine else box(.16, .2, .06, 'gloss:1c1614', 0)).at(x * .27, 3.1, .84, yaw=x * 16)
    if hat == 0: g += lathe([(1.0, 3.45), (.62, 3.6), (.55, 4.35), (0, 4.4)], K, n, 40)
    if hat == 1: g += lathe([(.88, 3.3), (.7, 3.85), (0, 4.2)], 'wood:6b4226', n, 60)
    if hat == 2: g += lathe([(.84, 3.4), (0, 4.9)], f'felt:{MUSTARD}', n, 60)
    return g
def pegs(seed=1):
    """Spectators on steps of blocks; they look to +z."""
    r = np.random.RandomState(seed); g = cube(15, 1.6, 7.5, MID, 1) + cube(15, 1.8, 5, BEECH, 2).at(0, 1.6, -1.25) + cube(15, 1.8, 2.5, (B, R)[seed % 2], 3).at(0, 3.4, -2.5); cs = ['c23b2e', '2f6da8', 'e6b02e', '4f9150', '8f6f9c', 'dc7a2f', '3f9a92', 'e8dcc4']
    for row in range(3):
        for i in range(5): g += peg(cs[r.randint(8)], r.randint(4)).at((i - 2) * 2.8 + r.uniform(-.3, .3), (1.6, 3.4, 5.2)[row] + r.choice([0, 0, .5]), 2.5 - row * 2.5, yaw=r.uniform(-20, 20), roll=r.uniform(-6, 6), k=1.02)
    return g
def house(col, roof, w=9, h=7.5, d=8, chimney=True):
    g = cube(w, h, d, col, 2) + gable(w + 1.6, 4.6, d + 1, roof).at(y=h)
    for s in (0, 180): g += (box(2.2, 3.8, .14, B if roof == R else R, 0) + box(1.7, 1.7, .14, 'gloss:33424c', 0).at(3, 3.6) + box(1.7, 1.7, .14, 'gloss:33424c', 0).at(-3, 3.6) + disc(.8, W, .1, 8).at(0, h + 1.5, .5)).at(0, 0, d / 2).at(yaw=s)
    for s in (90, 270): g += sum((box(1.8, 2, .14, 'gloss:33424c', 0).at(x, 3.2, w / 2) for x in (-1.9, 1.9)), G()).at(yaw=s)
    return g + (box(1.5, 3.6, 1.5, MID, .15).at(w * .28, h + 1.6, 0) if chimney else G())
def station():
    """The stop of the small railway, its platform edge to +z."""
    g = cube(26, 1.6, 9, MID, 1).at(0, 0, 1) + box(26.2, .3, .9, Y, 0).at(0, 1.6, 5.0) + house(W, R, 13, 7, 6, False).at(-3, 1.6, -1) + lathe([(1.7, 0), (1.7, .3, W), (1.4, .34), (0, .34)], K, 14, 40).at(-3, 10.4, 2.5, pitch=90) + box(.18, 1.1, .1, K, 0).at(-3, 10.4, 2.9) + box(.8, .18, .1, K, 0).at(-2.6, 10.4, 2.9)
    for x in (6.6, 11.6): g += rod((x, 1.6, 1.5), (x, 7.4, 1.5), .3, DARKW, 6)
    g += plate([(5.4, 5), (12.8, 5), (12.8, 7.6), (5.4, 7.6)], .4, B, b=.08).at(z=1.9) + words('TOYTOWN', 1.1, W, .1, .2).at(9.1, 5.7, 2.14, k=(.88, 1, 1))
    for i, x in enumerate((5.4, 8.4, 11)): g += peg(('8f6f9c', 'c23b2e', '3f9a92')[i], i).at(x, 1.6, 3.2, yaw=(i - 1) * 25, k=1.1)
    return g
def tree(kind):
    g = lathe([(0, 0), (1.9, 0), (1.9, .5), (.5, .6), (.45, 3.2)], MID, 8, 40)
    if kind: return g + lathe([(0, 2.6), (3.0, 2.6), (3.05, 3), (.9, 6.4), (2.2, 6.4), (2.2, 6.7), (.2, 10.6), (0, 10.7)], V, 10, 35)
    return g + lathe([(0, 2.8), (1.8, 3.2), (2.9, 4.8), (2.9, 6.2), (1.9, 7.9), (0, 8.5)], 'paint:7ba045', 10, 60)
def knob():
    """Peg on the wooden rim of the road."""
    return lathe([(.36, -.6), (.36, 1.55, R), (.5, 1.7), (.5, 2.05), (0, 2.35)], BEECH, 7, 50)
def signal():
    """An arm that says go."""
    g = cube(3.4, 1.2, 3.4, R, 1) + rod((0, 1, 0), (0, 13, 0), .42, W, 7) + lathe([(.5, 0), (.75, .5), (0, 1.3)], R, 8).at(y=13) + box(5.6, 1.4, .4, R, .1).at(2.2, 10.2, .5, roll=32) + box(.8, 1.4, .46, W, 0).at(3.3, 10.6, .5, roll=32)
    return g + sum((box(1.6, 1.6, .9, K, .1).at(0, y, .3) + disc(.55, m, .2, 8).at(0, y + .8, .75) for y, m in ((7.4, 'glow:7fe08a'), (5.6, 'gloss:5a1d18'))), G())


# ---------------------------------------------------------------- jack-in-the-box
def jester(r=1., fine=True):
    """Head of the jack, its middle at 0, r = half its width: a wooden ball with a felt hat of three horns."""
    s, q = (12, 8) if fine else (9, 6); g = ell(1, 1.02, .97, 'paint:efcfa6', s, q) + ell(.21, .21, .21, 'gloss:c23b2e', 7, 5).at(0, -.02, 1.02) + tube([(-.44, -.34, .86), (-.2, -.52, .86), (.2, -.52, .86), (.44, -.34, .86)], .055, 'gloss:8e2a22', 4)
    for x in (-1, 1): g += disc(.17, W, .02, 8).at(x * .34, .24, .885, yaw=x * 20, pitch=-14) + disc(.095, 'gloss:1c1614', .03, 7).at(x * .33, .22, .905, yaw=x * 20, pitch=-14) + disc(.18, 'paint:e08a74', .02, 7).at(x * .58, -.18, .76, yaw=x * 38)
    g += lathe([(1.03, .30), (1.08, .44, f'felt:{MUSTARD}'), (1.04, .56), (.82, .82), (0, 1.02)], f'felt:{MUSTARD}', s, 50)
    for a, c in ((-1, f'felt:{RED}'), (1, 'felt:2f6da8'), (0, 'felt:4f9150')):
        p = [(a * .25, .66, -.05), (a * .75, 1.35, -.1 if a else .1), (a * 1.35, 1.45, 0 if a else -.42), (a * 1.62, .95, .1 if a else -1.15)] if a else [(0, .7, -.1), (0, 1.45, -.35), (0, 1.55, -.95), (0, 1.15, -1.35)]; g += tube(p, [.62, .50, .30, .12], c, 7, 6 if fine else 3, sharp=90) + ell(.17, .17, .17, BRASS, 6, 4).at(*p[-1])
    n = 14; a = np.arange(n) * TAU / n; k = np.where(np.arange(n) % 2, 1.42, 1.12); V = [A(0, -.80, 0)] + [A(math.sin(t) * f, -.98 - .10 * (i % 2), math.cos(t) * f) for i, (t, f) in enumerate(zip(a, k))] + [A(0, -1.12, 0)]
    g += G(Part(V, [(0, i + 1, (i + 1) % n + 1) for i in range(n)] + [(n + 1, (i + 1) % n + 1, i + 1) for i in range(n)], [f'felt:{RED}' if i // 2 % 2 else f'felt:{CREAM}' for i in range(n)] * 2, 20)); return g.at(k=r)
def jack():
    """The one that pops out of the road: the middle of the ball is the origin, its spring reaches 6 down."""
    return jester(1.72, False).at(y=.1) + coil(.95, .17, 4.6, 5, 'metal:b9bec2', 7, 4).at(y=-6.2)
def jackbox():
    """The big box, 24 wide: the lid is open, the spring and the head are own pieces."""
    S = 24; H = 20; g = box(S - 1.4, H - 1.4, S - 1.4, DARKW, 0).at(y=.7) + box(S - 3, .1, S - 3, 'cloth:3a2a30', 0).at(y=H - .4)
    for yaw, q in SIDES:
        f = plate([(-S / 2 + 1, 1), (S / 2 - 1, 1), (S / 2 - 1, H - 1), (-S / 2 + 1, H - 1)], .4, (R, B)[q]).at(z=S / 2 - .5) + star(6.4, Y, .3).at(0, H / 2, S / 2 - .12) + star(3.6, (B, R)[q], .3).at(0, H / 2, S / 2 + .06)
        for y in (0, H - 2.2): f += box(S, 2.2, 1.2, Y, .2).at(0, y, S / 2 - .3)
        f += box(2.2, H - 4.4, 1.2, Y, .2).at(-S / 2 + 1.1, 2.2, S / 2 - .3) + box(2.2, H - 4.4, 1.2, Y, .2).at(S / 2 - 1.1, 2.2, S / 2 - .3)
        for x in (-1, 1): f += sum((disc(.42, W, .1, 7).at(x * 8.3, y, S / 2 - .28) for y in (4.2, H - 4.2)), G())
        g += f.at(yaw=yaw)
    lid = box(S, 1.4, S, Y, .3) + box(S - 3.4, .3, S - 3.4, 'cloth:7a2f3a', 0).at(y=-.3) + star(5, R, .3).flat().at(0, 1.5, 0); g += lid.at(0, 0, S / 2).at(0, H, -S / 2, pitch=-112)
    g += rod((S / 2, H * .55, 3), (S / 2 + 2.6, H * .55, 3), .45, STEEL, 6) + box(.8, 5.4, 1.2, STEEL, .15).at(S / 2 + 2.6, H * .55 - 5, 3) + lathe([(0, 0), (.9, .1), (1.15, 1.3), (.8, 2.6), (0, 2.7)], R, 8, 60).at(S / 2 + 2.6, H * .55 - 4.4, 3, roll=-90)
    g.move('m_spring', (0, H - 1, 0), coil(3.4, .42, 12, 6, 'metal:b9bec2', 9, 4).at(y=H - 1)); g.move('m_head', (0, H + 11, 0), jester(6.2).at(y=H + 16.6)); return g
def hole():
    """Lies on the road where the small jack comes out."""
    n = 16; V, F, M = [], [], []; a = np.arange(n) * TAU / n
    for r, y in ((2.15, .05), (2.25, .16), (3.1, .16), (3.3, 0)): V += [A(math.sin(q) * r, y, math.cos(q) * r) for q in a]
    for z in range(3): F += [(z * n + i, (z + 1) * n + i, (z + 1) * n + (i + 1) % n, z * n + (i + 1) % n) for i in range(n)]; M += [(K, Y)[i // 2 % 2] for i in range(n)]
    F.append(tuple(range(n))); M.append('felt:120e0c'); return G(Part(V, F, M, 30))


# ---------------------------------------------------------------- tin robot
def robot(big=False):
    """A tin man with a key in his back, 22 high; the legs and the key are own pieces. The small one is made from the same parts."""
    n = 12 if big else 8; b = .5 if big else .6; g = box(9, 1.6, 5.2, TIN2, .3).at(y=6.8) + box(11, 8.4, 7, TIN, b).at(y=8.2) + cyl(1.7, 1.2, TIN2, n).at(y=16.4) + box(8.2, 6.0, 6.4, TIN, b).at(y=17.4)
    g += box(7.6, 5.2, .3, 'gloss:22333c', .1).at(0, 9.8, 3.5) + sum((lathe([(1.15, 0), (1.15, .3, W), (.92, .34), (0, .34)], BRASS, n, 40).at(x, 13.2, 3.62, pitch=90) + box(.14, .8, .06, 'paint:c23b2e', 0).at(x, 13.2, 3.98, roll=35 * x) for x in (-1.8, 1.8)), G()) + sum((disc(.42, ('glow:ff7a52', 'glow:ffd27a', 'glow:8fe39a', 'glow:7ec8f0')[i], .22, 7).at((i - 1.5) * 1.6, 11, 3.64) for i in range(4)), G())
    for x in (-1, 1):
        g += lathe([(1.45, 0), (1.45, .5, 'glow:fff1c4'), (1.1, .56), (.55, .60, K), (.5, .72), (0, .74)], 'metal:b9bec2', n, 40).at(x * 1.95, 21, 3.1, pitch=90) + lathe([(1.2, 0), (1.2, .9), (.5, 1.1), (.5, 1.7, 'gloss:c23b2e'), (.75, 1.9), (0, 2.5)], TIN2, n, 40).at(x * 4.0, 20.4, 0, roll=-90 * x)
        g += lathe([(1.7, 0), (1.7, 1.2), (1.2, 1.7), (0, 1.8)], 'gloss:c23b2e', n, 45).at(x * 5.4, 14.6, 0, roll=-90 * x) + tube([(x * 6.8, 14.6, 0), (x * 7.7, 12.2, .2), (x * 7.7, 9.6, 1.4)], 1.0, 'metal:b9bec2', 7 if big else 5, 4 if big else 2) + ring(1.25, .5, 'gloss:c23b2e', 9 if big else 6, 5 if big else 4, .72).at(x * 7.7, 8.0, 1.9, pitch=90, yaw=90, roll=130)
    g += sum((box(.5, 1.0, .16, TIN2, 0).at((i - 2) * .95, 18.1, 3.25) for i in range(5)), G()) + rod((0, 23.3, 0), (0, 25, 0), .2, STEEL, 5) + ell(.6, .6, .6, 'gloss:c23b2e', 7, 5).at(0, 25.4, 0)
    if big: g += sum((rivet(.24, 'metal:c9ced0', 5).at(x * 4.9, y, 3.5, pitch=90) for x in (-1, 1) for y in (9, 11.4, 13.8, 15.9)), G())
    for x, s in ((-1, 'm_right'), (1, 'm_left')): g.move(s, (x * 2.6, 7.2, 0), box(3, 5.4, 3.2, 'metal:b9bec2', .25).at(x * 2.6, 1.8, 0) + box(4.2, 2.2, 6.8, 'gloss:c23b2e', .5).at(x * 2.6, 0, .8))
    if big: g += join([m for _, m in g.moving.values()]); g.moving = {}
    k = rod((0, 0, 0), (0, 0, -2.6), .45, BRASS, 6) + sum((ring(1.5, .42, BRASS, 9 if big else 7, 4).at(pitch=90).at(x * 1.7, 0, -3.4) for x in (-1, 1)), G()); g.move('m_key', (0, 12.6, -3.5), k.at(0, 12.6, -3.5)); return g
def small_robot():
    """For the road: 4.6 high, the origin 1.8 above its feet."""
    k = 4.6 / 23.5; q = robot(); g = q.at(y=-1.8, k=k); g.moving = {n: (p * k - A(0, 1.8, 0), m.at(y=-1.8, k=k)) for n, (p, m) in q.moving.items()}; return g


# ---------------------------------------------------------------- big toys
def drum():
    g = lathe([(0, 0), (9.6, 0, Y), (10.2, .1), (10.2, 1.8, R), (9.6, 1.9), (9.6, 10.1, Y), (10.2, 10.2), (10.2, 11.9), (9.5, 12, 'paper:f0e6d0'), (0, 12.05)], Y, 22, 40); z = []
    for i in range(11): a, b = i * TAU / 11, (i + .5) * TAU / 11; z += [A(math.sin(a) * 9.95, 10.2, math.cos(a) * 9.95), A(math.sin(b) * 9.95, 1.8, math.cos(b) * 9.95)]
    g += tube(z, .2, 'rope:efe5d0', 4, closed=True)
    for x, w in ((-1, 25), (1, -30)): g += (rod((0, 0, -8), (0, 0, 7), .42, DARKW, 6) + ell(1.0, 1.0, 1.3, BEECH, 7, 5).at(0, 0, 7.6)).at(x * 2.4, 12.8 + (x > 0) * .8, 0, yaw=w)
    return g
CHUTE = ((13, 36), (-10, 31), (10, 24.5), (-10, 18), (12, 11.5))        # x and height where a marble turns; themes/play.ts knows the same numbers
def marblerun():
    """Tower with four channels between two yellow frames, 40 high."""
    g = cube(34, 1.6, 13, MID, 1) + cube(9, 5, 9, R, 2).at(12.6, 1.6, 0)
    for x in (-1, 1):
        for z in (-1, 1): g += box(2, 40, 2, (Y, R)[x > 0], .25).at(x * 13.8, 1.6, z * 4.2)
        g += box(2.4, 2, 10.6, B, .25).at(x * 13.8, 41.6, 0) + box(1.6, 1.8, 7, BEECH, 0).at(x * 13.8, 14, 0) + box(1.6, 1.8, 7, BEECH, 0).at(x * 13.8, 28, 0)
    for i in range(4):
        (x0, y0), (x1, y1) = CHUTE[i], CHUTE[i + 1]; m = (B, R, V, O)[i]; d = A(x1 - x0, y1 - y0, 0); L = float(np.linalg.norm(d)) + 3; q = box(L, .7, 4, m, .12) + box(L, 1.8, .7, m, .12).at(z=1.95) + box(L, 1.8, .7, m, .12).at(z=-1.95) + box(.7, 3, 4, m, .12).at(x=(L / 2) * (1 if x1 > x0 else -1))
        g += q.at((x0 + x1) / 2, (y0 + y1) / 2 - 1.9, 0, roll=math.degrees(math.atan2(d[1], d[0])) + (180 if d[0] < 0 else 0) if d[0] > 0 else math.degrees(math.atan2(-d[1], -d[0])))
    g += lathe([(1.6, 0), (4.6, 4), (4.9, 4), (4.9, 4.5), (4.3, 4.5), (1.4, .6)], R, 12, 40).at(12, 37, 0) + spire(8, 5, R).at(-13.8, 43.6, 0)
    for i in range(6): g += marble(('2f7f8a', 'c23b2e', 'e6b02e')[i % 3]).at(12.6 + (i % 3 - 1) * 2.6, 7.8, (i // 3 - .5) * 2.8)
    return g + box(9, 1.6, .6, B, .1).at(12.6, 6.6, 4.3) + box(9, 1.6, .6, B, .1).at(12.6, 6.6, -4.3)
def marble(c='c23b2e', r=1.25):
    g = ell(r, r, r, f'gloss:{c}', 9, 6); p = g.p[0]
    for i, f in enumerate(p.F):
        v = p.V[list(f)].mean(0)
        if abs(math.sin(math.atan2(v[0], v[2]) * 1.5 + v[1] * 1.1)) < .3: p.M[i] = 'gloss:f4ecd8'
    return g
def tunnel():
    """Cardboard, 44 long, y = 0 is the road and the floor 3 below; free inside 18.4 wide and 10 high."""
    n = less(14, .65); t = np.linspace(math.pi, 0, n - 1); ar = lambda q: np.array([(-9.3 - q, -3)] + [(math.cos(a) * (9.3 + q), 3 + math.sin(a) * (7.2 + q)) for a in t] + [(9.3 + q, -3)]); I, Q = ar(0), ar(.6); k = len(I); g = G(); Z = np.linspace(-22, 22, 7)
    for P, m, s in ((Q, 'card:c49a6c', 1), (I, 'card:a67c50', -1)):
        V = [A(x, y, z) for z in Z for x, y in P]; F = [(j * k + i, (j + 1) * k + i, (j + 1) * k + i + 1, j * k + i + 1) for j in range(6) for i in range(k - 1)]; g += G(Part(V, F if s > 0 else [f[::-1] for f in F], m, 40))
    for z in (-1, 1):                                                                              # black and yellow edges
        for i in range(k - 1):
            m = (K, Y)[i % 2]; a, b, c, d = Q[i], Q[i + 1], I[i + 1], I[i]; e = lambda p, u: A(p[0], p[1], z * (22 + u)); o = lambda p, f: (p[0] * f, p[1] * f + 3 * (1 - f)); a2, b2 = o(a, 1.02), o(b, 1.02); F = [(0, 1, 2, 3), (4, 5, 6, 7), (8, 9, 10, 11)]; V = [e(a2, .05), e(b2, .05), e(c, .05), e(d, .05), e(a2, .05), e(a2, -2.2), e(b2, -2.2), e(b2, .05), e(d, .05), e(c, .05), e(o(c, .99), -1.8), e(o(d, .99), -1.8)]
            F = F if z < 0 else [f[::-1] for f in F]; g += G(Part(V, F, m, 20))
    for z in (-9, 7): g += tube([A(x * 1.01, y * 1.01, z) for x, y in Q[1:-1]], (1.3, .06), 'paper:dcc79a', 4, ends='oo', sharp=20)
    L = [A(0, 9.9 - .5 * (i % 2), -20 + i * 4) for i in range(11)]; return g + tube(L, .06, 'aged:4a3524', 3) + bulbs(L[1::2], .42)
def chute():
    """Beside the road, +z looks at it: the ball falls into the hole (the origin, level with the road) and rolls back below."""
    n = 14; a = np.arange(n) * TAU / n; H = 2.1; g = G()
    for i in range(n):                                                                             # a board with a round hole
        k = (i + 1) % n; o = lambda q: A(math.sin(q), 0, math.cos(q)); sq = lambda v: v * (3.4 / max(abs(v[0]), abs(v[2]))); p, q = o(a[i]), o(a[k]); g += G(Part([p * H, sq(p), sq(q), q * H, p * H - A(0, 2.6, 0), q * H - A(0, 2.6, 0)], [(0, 1, 2, 3), (0, 3, 5, 4)], [Y if i % 4 < 2 else K, 'wood:6a4526'], 20))
    g += G(Part([A(math.sin(q) * 2.2, -2.5, math.cos(q) * 2.2) for q in a], [tuple(range(n))], 'felt:120e0c'))
    for x in (-1, 1): g += box(.8, 4.0, 8.4, B, .15).at(x * 3.7, -3, .4) + box(1.4, 9.4, 1.4, R, .2).at(x * 3.8, -3, 4.0)
    return g + box(8.2, 1.4, .8, B, .15).at(0, -1.0, -3.5) + box(6.8, .4, 1.6, MID, 0).at(0, -.45, 4.1) + box(11, 1.8, 1.8, W, .2).at(0, 6.4, 4.0) + sum((box(1.3, 1.84, 1.84, R, 0).at((i - 1.5) * 2.7, 6.38, 4.0) for i in range(4)), G())
def ball(r=1.7, seg=12, rings=8):
    g = ell(r, r, r, W, seg, rings); p = g.p[0]
    for i, f in enumerate(p.F): v = p.V[list(f)].mean(0); a = int((math.atan2(v[0], v[2]) / TAU % 1) * 6); p.M[i] = W if abs(v[1]) > r * .88 else (R, W, B, W, Y, W)[a] if seg > 13 else (R, Y, B, W, V, O)[a]
    return g
def toychest():
    """46 wide, open and full."""
    w, d, h = 46, 26, 22; g = box(w - 1, h - 2.4, d - 1, 'paint:3f7f9a', 0, top='cloth:33262a').at(y=1).vary(.05, 8, 1)
    for yaw, L, z in ((0, w, d / 2), (180, w, d / 2), (90, d, w / 2), (270, d, w / 2)): g += (box(L + .4, 2.4, .9, W, .15).at(0, 0, z) + box(L + .4, 2.4, .9, W, .15).at(0, h - 2.4, z) + box(2.4, h - 4.8, .9, W, .1).at(-L / 2 + 1, 2.4, z) + box(2.4, h - 4.8, .9, W, .1).at(L / 2 - 1, 2.4, z)).at(yaw=yaw)
    g += star(5.4, Y, .4).at(0, 11, d / 2 + .1) + sum((star(2.8, (R, V)[x > 0], .4).at(x * 14, 11, d / 2 + .1) for x in (-1, 1)), G()) + (box(w + 1, 1.8, d + 1, 'paint:3f7f9a', .3) + box(w - 4, .4, d - 4, W, 0).at(y=-.3)).at(0, 0, d / 2).at(0, h, -d / 2, pitch=-104)
    g += ball(8, 14, 8).at(-12, h + 2.6, 0, yaw=30, roll=25) + cube(8, 8, 8, R, 2).at(2, h - 2, 3, yaw=25, roll=14) + cube(7, 7, 7, V, 3).at(9.5, h - 2, -4, yaw=50, pitch=12) + drumb(3, 12, Y).at(16, h - 5, 3, roll=-24) + way(12, 7, 5, 3.4, BEECH, 1, n=7).at(1, h + 2, -6, yaw=-20, roll=9)
    return g + crayon('4f8f94', 24).at(14, h + 7, -3, pitch=-55, yaw=30)
def teddy():
    """Sits, 46 high."""
    F, F2, P = 'fur:c08a4e', 'fur:b47e44', 'felt:ecd9b4'; E = lambda rx, ry, rz, m, x, y, z, n=12, k=8, **q: ell(rx, ry, rz, m, n, k).at(x, y, z, **q)
    g = E(11.5, 13, 10.5, F, 0, 12.6, 0, 14, 9) + E(7.6, 8.8, 4, P, 0, 12, 7.6) + E(10.4, 9.6, 9.6, F, 0, 33.4, 1.2, 14, 10) + E(5.2, 4.1, 4.4, P, 0, 30.6, 9.4) + E(1.7, 1.25, 1.0, 'gloss:2a1d1a', 0, 32.4, 13.5, 8, 5) + tube([(0, 31.4, 13.8), (0, 29.6, 13.5), (-1.7, 28.7, 12.9)], .17, 'knit:3a2620', 4) + tube([(0, 29.6, 13.5), (1.7, 28.7, 12.9)], .17, 'knit:3a2620', 4)
    for x in (-1, 1):
        g += E(3.9, 3.9, 2.1, F2, x * 8.2, 41.6, 0) + E(2.5, 2.5, 1.2, P, x * 8.2, 41.6, 1.3, 9, 5) + E(1.05, 1.15, .7, 'gloss:1c1614', x * 3.8, 34.8, 9.9, 8, 5) + E(5.4, 5.4, 9.2, F2, x * 9.4, 5.2, 11.5, yaw=x * 18) + E(4.4, 4.7, 1.2, P, x * 12.1, 5.3, 19.6, 10, 5, yaw=x * 18)
        g += tube([(x * 8.4, 22.5, 1), (x * 13.6, 18.6, 4), (x * 14.4, 12.6, 8.6)], [4.0, 3.9, 3.5], F2, 9, 5, ends='rr', sharp=90) + sum((stitches([(x * (10.4 + i * 1.7), 2.8 + (i == 1) * -.6, 20.9), (x * (10.4 + i * 1.7), 4.4, 21)], 'knit:5a3a26', 1.4, 0, .3, (0, 0, 1)) for i in range(3)), G())
        g += lump(4.8, 3.2, 1.7, f'felt:{RED}', 8, 5, .1, 1.6, 2).at(x * 4.7, 24.2, 9.4, roll=x * 10, yaw=x * 16)
    return g + E(1.7, 1.7, 1.5, f'felt:{RED}', 0, 24.2, 10.4, 7, 5) + stitches([(0, 25.5 - i * 2.4, 11.5 - (i - 3) ** 2 * .16) for i in range(3)][::-1], 'knit:5a3a26', .8, .5, .25, (0, 0, 1)) + tube([(-9, 24, 0), (-6, 23.8, 7.6), (0, 23.6, 9.6), (6, 23.8, 7.6), (9, 24, 0)], (.5, 1.1), f'felt:{RED}', 4, 8, ends='oo')
def crayon(c='f0ece4', L=26., r=1.5):
    """Lies along z. The plain one takes its colour from the tint."""
    w, p = f'gloss:{c}', f'paper:{c}'; return lathe([(0, 0), (r * .94, 0), (r * .94, 2), (r, 2, p), (r, 3.2, K), (r, 4, p), (r, L - 7.6, K), (r, L - 6.8, p), (r, L - 5.6, w), (r * .94, L - 5.6), (r * .94, L - 4.4), (r * .36, L - .2), (0, L)], w, 9, 40).at(0, 0, -L / 2, pitch=90).at(y=r)
COLS = ('c23b2e', 'dc7a2f', 'e6b02e', '4f9150', '3f9a92', '2f6da8', '8f6f9c', 'c98a93')
def crayonbox():
    """Stands, 26 high, eight colours look out; front to +z."""
    g = box(17, 18, 7.4, 'paper:e6b02e', .15) + box(15.6, .1, 6, 'paper:6a4a1a', 0).at(y=18) + plate([(-8.5, 0), (8.5, 0), (8.5, 7), (6.5, 9), (-6.5, 9), (-8.5, 7)], .24, 'paper:e6b02e').at(0, 18, -3.7, pitch=-24) + box(17.06, 5.4, 7.46, 'paper:4f9150', 0).at(y=5.4)
    for i, c in enumerate(COLS): x = (i % 4 - 1.5) * 3.7; g += lathe([(1.45, 0), (1.45, 3.2, f'gloss:{c}'), (1.35, 3.2), (1.35, 4.2), (.5, 7.6), (0, 7.8)], f'paper:{c}', 8, 40).at(x, 16.6 + (i * 7 % 5) * .3, -1.6 + i // 4 * 3.2)
    return g + star(3.4, R, .2).at(-4.4, 14.4, 3.8, k=(.7, .7, 1)) + words('8', 3.6, W, .16, .2).at(0, 6.2, 3.8) + star(2.6, Y, .16).at(5.4, 8, 3.8, k=(.7, .7, 1)) + star(2.6, Y, .16).at(-5.4, 8, 3.8, k=(.7, .7, 1))
def storybook():
    """A picture book that stands half open like a screen, 36 high; the pictures look to +z."""
    w, h = 27, 36; g = G()
    for s in (-1, 1):
        q = box(w, h, .8, 'cloth:b8433a', .1).at(w / 2, 0, 0) + box(w - 1.4, h - 1.6, 1.4, 'paper:efe6d2', 0).at(w / 2 - .4, .8, .9); P = lambda pts, c, z=0.: plate(pts, .1, f'paper:{c}').at(z=1.72 + z)
        q += P([(1, 1.6), (w - 2, 1.6), (w - 2, h - 2), (1, h - 2)], 'a9cfd8') + P([(1, 1.6), (w - 2, 1.6), (w - 2, 11)] + [(w - 2 - (w - 3) * i / 7, 11 + 2.6 * math.sin(i * .9 + s)) for i in range(1, 8)], '8fb35f', .08)
        if s > 0: q += lathe([(3.6, 0), (3.4, .1), (0, .1)], 'paper:f0c24a', 14).at(18, 27, 1.8, pitch=90) + P([(4, 9), (13, 9), (13, 17), (4, 17)], 'f1e8d6', .16) + P([(3, 17), (14, 17), (8.5, 23)], 'c23b2e', .2) + P([(7, 9), (10, 9), (10, 14), (7, 14)], '2f6da8', .24)
        else: q += sum((lathe([(r, 0), (r * .95, .1), (0, .1)], 'paper:f7f2e6', 10).at(x, y, 1.8, pitch=90) for x, y, r in ((8, 27, 2.4), (11, 28, 3), (14.4, 27, 2.2))), G()) + P([(16, 8), (18, 8), (18, 14), (16, 14)], '7a5233', .16) + lathe([(4.4, 0), (4.3, .1), (0, .1)], 'paper:4f7f3c', 12).at(17, 17, 1.9, pitch=90) + P([(4, 7), (12, 7), (12, 10), (10, 10), (10, 13), (7, 13), (7, 10), (4, 10)], 'dc7a2f', .2)
        q += plate([(2.4, 2.4), (w - 2.4, 2.4), (w - 2.4, h - 2.4), (2.4, h - 2.4)], .1, 'paper:e6b02e').at(z=-.44) + plate([(3.4, 3.4), (w - 3.4, 3.4), (w - 3.4, h - 3.4), (3.4, h - 3.4)], .1, 'paper:2f6da8').at(z=-.52) + star(6.6, 'paper:f1e8d6', .1).at(w / 2, h / 2, -.6) + star(3.6, 'paper:c23b2e', .1).at(w / 2, h / 2, -.68)
        g += (q if s > 0 else q.at(k=(-1, 1, 1))).at(yaw=-s * 24)
    return g
def rings():
    """Rings on a stick, 25 high."""
    g = lathe([(0, 0), (8, 0), (8.2, .4), (8.2, 1.4), (7.6, 1.9), (0, 1.95)], BEECH, 16, 40) + rod((0, 1.8, 0), (0, 22, 0), .9, BEECH, 7); y = 1.9
    for i, c in enumerate((R, O, Y, V, B, 'paint:8f6f9c')): r = 7.6 - i * .85; h = 3.1 - i * .12; g += lathe([(1, 0), (r - 1, 0), (r, h * .3), (r, h * .7), (r - 1, h), (1, h)], c, 15, 70).at(y=y); y += h
    return g + ell(2.6, 2.6, 2.6, R, 10, 7).at(y=y + 2)
def skittle(c=R): return lathe([(0, 0), (1.5, 0), (1.7, .4), (2.3, 3.4), (2.0, 6), (1.1, 8.6), (.95, 9.2, c), (1.0, 9.9, W), (1.35, 11), (1.2, 12.2), (0, 13)], W, 10, 70)
def spinning_top():
    """Tin top, 13 high; it stands on its tip and is turned in the game."""
    g = lathe([(0, 0), (.4, .3), (.6, 1.4, 'metal:c0c6c8'), (2.6, 2.4, 'gloss:c23b2e'), (5.4, 4.6, 'gloss:e6b02e'), (6.6, 6.2, 'gloss:2f6da8'), (6.2, 7.6, 'gloss:e6b02e'), (4.0, 8.9, 'gloss:4f9150'), (1.4, 9.7, 'metal:c0c6c8'), (.5, 9.9), (.5, 13)], 'metal:c0c6c8', 16, 50) + lathe([(0, 0), (1.2, .2), (1.3, 1), (0, 1.8)], R, 9, 60).at(y=12.6)
    return g + sum((star(1.1, W, .16).at(0, 5.6, 6.25, pitch=-32).at(yaw=i * 72) for i in range(5)), G())
def xylophone():
    g = plate([(-15, 0), (15, 0), (15, 1.8), (-15, 1.8)], 1.6, DARKW, b=.15).at(0, 0, 5.6, yaw=-6) + plate([(-15, 0), (15, 0), (15, 1.8), (-15, 1.8)], 1.6, DARKW, b=.15).at(0, 0, -5.6, yaw=6)
    for i, c in enumerate(COLS): L = 18 - i * 1.15; x = -13.2 + i * 3.77; g += box(3.1, .8, L, f'paint:{c}', .16).at(x, 1.9, 0) + rivet(.34, STEEL, 5).at(x, 2.7, L * .33) + rivet(.34, STEEL, 5).at(x, 2.7, -L * .33)
    for s, c in ((-1, R), (1, B)): g += (rod((0, 0, -8), (0, 0, 8), .3, BEECH, 5) + ell(1.1, 1.1, 1.1, c, 8, 6).at(0, 0, 8.4)).at(s * 5, 3.8, 1, yaw=s * 32 + 90)
    return g
def duck():
    """Pull-along duck, 15 high, looks to +z."""
    B1 = [(-8, 2), (-5, .6), (4.6, .6), (7.4, 3), (6.4, 6.4), (4.6, 7.4), (5.4, 9), (8.8, 9.6), (8.8, 10.6), (6.4, 11.6), (4.4, 13.6), (1.2, 13.8), (-1, 11.6), (-.8, 8.4), (-3, 6.8), (-6.4, 7.6), (-9.4, 7.8)]; g = plate(B1, 3.4, Y, b=.35)
    for s in (-1, 1): g += plate([(-5.6, 3), (-1, 2.2), (2.2, 4.4), (-1, 6.2), (-6.6, 6)], .8, O, b=.15).at(z=s * 2.0) + disc(.6, K, .1, 8).at(3.2, 11.2, s * 1.72, yaw=0 if s > 0 else 180)
    g += plate([(5.8, 9.2), (9.6, 9.4), (9.6, 10.5), (6, 11)], 3.7, O, b=.2); g = g.at(y=2.2, yaw=-90) + box(5, 1, 13, V, .2).at(y=1.7) + wheels(2.6, (-4.4, 4.4), 1.9, R)
    return g + tube([(0, 2.4, 6.6), (.6, .5, 10), (-1, .3, 14), (1.4, .3, 18)], .2, 'rope:efe5d0', 4, 8) + ell(1, 1, 1, R, 7, 5).at(1.6, 1, 18.6)
def abacus():
    g = box(26, 2, 6, DARKW, .25) + box(26, 1.6, 2, DARKW, .2).at(y=24)
    for x in (-1, 1): g += box(1.8, 23, 2, DARKW, .2).at(x * 12, 1.6, 0)
    for i in range(6):
        y = 5 + i * 3.5; g += rod((-11.4, y, 0), (11.4, y, 0), .2, STEEL, 4, ends='oo'); n = (7, 4, 6, 3, 5, 2)[i]
        for j in range(8): g += kit.lathe([(.35, 0), (1.5, .9), (.35, 1.8)], (R, B, Y, V, O, 'paint:8f6f9c')[i], 4 if LOW else 7, 75).at((-11 + j * 1.9) if j < n else (11 - (8 - j) * 1.9), y, 0, roll=-90)
    return g
def plane():
    """Wooden toy plane, 20 across, on a thread: it circles to the right around the origin, 30 away."""
    g = lathe([(0, 0), (.8, .1), (1.5, 4, R), (2.0, 9), (2.1, 14, Y), (1.8, 16.4), (0, 16.6)], R, 10, 50).at(0, 0, -9, pitch=90) + box(21, .7, 4.6, Y, .25).at(0, -1, 2) + box(8, .5, 2.8, Y, .18).at(0, .3, -7.6) + plate([(0, 0), (3, 0), (1.6, 3.6), (.4, 3.6)], .5, B, b=.1).at(0, .4, -9, yaw=-90) + peg('2f6da8', 1).at(0, .6, .6, k=.9)
    for x in (-1, 1): g += rod((x * 1.4, -1.2, 3.6), (x * 2.2, -3.4, 3.6), .24, DARKW, 4) + disc(1.2, B, .6, 9).at(x * 2.0, -3.4, 3.6, yaw=x * 90) + disc(1.5, W, .08, 10).at(x * 7, -.3, 2, pitch=-90) + disc(.8, B, .12, 8).at(x * 7, -.3, 2, pitch=-90)
    g = g.at(-30, 0, 0, roll=-14); g.move('m_prop', (-30, 0, 7.8), (lathe([(.7, 0), (.6, .7), (0, 1)], K, 8, 50).at(0, 0, 7.6, pitch=90) + box(8, 1.0, .3, BEECH, .08).at(0, -.5, 8.0)).at(-30)); return g + rod((-30, 1.5, 0), (0, 90, 0), .06, 'rope:e8dfcc', 3, ends='oo')
def car(c=B, c2=Y):
    """Wooden car, 13 long, looks to +z."""
    q = [(-6.4, 1.4), (6.4, 1.4), (6.6, 3.6), (3.4, 4.4), (1.6, 7), (-3.4, 7), (-5, 4.6), (-6.6, 4.2)]; g = plate(q, 5.4, c, b=.4).at(yaw=-90)
    for s in (-1, 1): g += plate([(-3.6, 4.5), (-.6, 4.5), (-.6, 6.3), (-2.8, 6.3)], .1, 'gloss:33424c').at(yaw=-90).at(s * 2.72) + plate([(.1, 4.5), (2.6, 4.5), (1.3, 6.3), (.1, 6.3)], .1, 'gloss:33424c').at(yaw=-90).at(s * 2.72) + disc(.55, 'amber:ffc45a', .2, 7).at(s * 1.7, 2.9, 6.5)
    return g + wheels(2.5, (-4, 4), 1.7, c2)


# ---------------------------------------------------------------- the room
def window():
    """130 wide, 190 high, with curtains; the light comes in to +z."""
    w, h = 130, 190; g = plate([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], .4, 'glow:e4eef2').shade(lambda V: np.where(V[:, 1:2] > h / 2, A(1.0, 1.0, 1.0), A(.86, .95, .74)))
    for x in (-1, 0, 1): g += box(5 if x else 3.4, h + 6, 6, 'paint:f4eee0', .5).at(x * w / 2, -3, 1)
    for y, t in ((-3, 5), (h * .33, 3), (h * .66, 3), (h, 5)): g += box(w + 4, t, 5, 'paint:f4eee0', .4).at(0, y, 1)
    g += box(w + 22, 3, 14, 'paint:f4eee0', .6).at(0, -5, 6) + rod((-w * .74, h + 14, 8), (w * .74, h + 14, 8), 1.6, BRASS, 7)
    for s in (-1, 1):
        n = 12; X = np.linspace(w * .38, w * .72, n + 1); V = [A(s * (x + (y < 90) * (w * .72 - x) * .32), y, 7 + 3.2 * (i % 2)) for y in (-30, 78, h + 13) for i, x in enumerate(X)]; F = [(r * (n + 1) + i, r * (n + 1) + i + 1, (r + 1) * (n + 1) + i + 1, (r + 1) * (n + 1) + i) for r in range(2) for i in range(n)]; g += G(Part(V, F if s > 0 else [f[::-1] for f in F], 'cloth:d98f6a', 70)) + box(17, 4, 9, 'cloth:e6b02e', .8).at(s * w * .66, 74, 8)
    return g
def shelf():
    """Low cupboard with toys, 130 wide, 66 high; front to +z."""
    w, h, d = 130, 66, 26; g = box(w, 3, d, W, .4) + box(w + 4, 3, d + 2, W, .5).at(y=h) + box(w, h, 1, 'paint:d9e0d6', 0).at(z=-d / 2) + box(w, 2.4, d - 1, W, .2).at(y=32)
    for i in range(5): g += box(2.6, h - 2, d - 1, W, .2).at((i - 2) * (w - 2.6) / 4, 2, 0)
    r = np.random.RandomState(3)
    for c in range(4):
        for y in (3, 34.4):
            x0 = (c - 1.5) * (w - 2.6) / 4; k = (c + (y > 9)) % 4
            if k == 0:
                x = x0 - 13
                while x < x0 + 11: t = r.uniform(2.2, 4.4) * (2 if LOW else 1); g += box(t - .15, r.uniform(19, 27), 18, f'cloth:{("b8433a", "3f6a8a", "d8a84c", "5f8a5a", "8f6f9c", "e0d2b4")[r.randint(6)]}', 0).at(x + t / 2, y, 0); x += t
            elif k == 1: g += box(25, 14, 18, ('paint:3f7f9a', 'paint:c8705a')[c % 2], .4).at(x0, y, 0) + disc(2, W, .3, 9).at(x0, y + 7.4, 9)
            elif k == 2: g += ball(9, 14, 8).at(x0 - 3, y + 9, 0, yaw=40) + cube(8, 8, 8, V, 1).at(x0 + 9, y, 2, yaw=20)
            else: g += cube(9, 9, 9, R, 1).at(x0 - 8, y, 0) + cube(9, 9, 9, Y, 2).at(x0 + 3, y, 0, yaw=12) + cube(8, 8, 8, B, 3).at(x0 - 3, y + 9, 0, yaw=-9) + cone(3.6, 8, R).at(x0 + 11, y, 0)
    return g


MODELS = dict(castle=castle, tower_a=tower_a, tower_b=tower_b, tower_c=tower_c, heap=heap, abc_a=lambda: abc('A', R, (B, V), 1), abc_b=lambda: abc('E', B, (R, O), 2), abc_c=lambda: abc('C', Y, (V, R), 3), dom_r=lambda: domino(R, 5, 3), dom_b=lambda: domino(B, 2, 6), dom_y=lambda: domino(Y, 4, 1, K), dom_g=lambda: domino(V, 3, 4), dominoes=dominoes,
    rug=rug, railway=railway, pier=pier, pier_b=pier_b, train=train, station=station, house_a=lambda: house(W, R), house_b=lambda: house(Y, B, 7.6, 9, 7), tree_a=lambda: tree(1), tree_b=lambda: tree(0), pegs=pegs, signal=signal, knob=knob,
    jack=jack, jackbox=jackbox, hole=hole, robot=small_robot, bigrobot=lambda: robot(True), drum=drum, marblerun=marblerun, marble=marble, tunnel=tunnel, chute=chute, ball=ball, bigball=lambda: ball(11, 18, 12), toychest=toychest, teddy=teddy, crayon=crayon, crayonbox=crayonbox, storybook=storybook, rings=rings, skittle=skittle, top=spinning_top, xylo=xylophone, duck=duck, abacus=abacus, plane=plane, car=car, window=window, shelf=shelf)


def plain(fn):
    def go():
        global LOW
        LOW = True
        try: return fn()
        finally: LOW = False
    return go
# What stands at the walls is far away and blurred: only plain. The rug is so big that it is always drawn whole, so phones get a plain one.
MODELS.update(window=plain(window), shelf=plain(shelf), rug_plain=plain(rug))
MODELS.update({f'{k}~': plain(f) for k, f in list(MODELS.items()) if k not in ('window', 'shelf', 'rug_plain')})
