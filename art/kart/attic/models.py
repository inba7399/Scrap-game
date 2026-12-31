"""The Attic: trunks, suitcases, books and old toys in dusty golden afternoon light. y = 0 is the floor unless a model says otherwise; +x is the driver's left."""
import math
import numpy as np
from common.kit import *

GOLD, PALE, BLACK = 'metal:c9993f', 'metal:d9b464', 'gloss:241c18'
HIDE, TAN, OLIVE, WINE, NAVY = 'leather:7a4526', 'leather:a8693a', 'leather:5d6443', 'leather:7c332c', 'leather:3c4a5e'
PAGE, LABEL, INK = 'paper:e9dcbc', 'paper:efe2c4', 'paint:33261c'
LIT = 'glow:ffcf7a'

# Every model is made twice: LOW is the simple version for phones and for far away, without bevels, screws, seams and letters and with fewer sides.
import common.kit as K
LOW = False
def box(w, h, d, mat, b=.06, top=None): return K.box(w, h, d, mat, 0 if LOW or min(w, h, d) < .6 or b < .1 else b, top)
def lathe(prof, mat, seg=12, sharp=38, *a, **k):
    if LOW and len(prof) > 4 and max(p[0] for p in prof) < 1.25 and prof[-1][1] - prof[0][1] > 5 and all(len(p) < 3 for p in prof):     # a turned leg becomes a plain stick
        r = sum(p[0] for p in prof) / len(prof); return K.lathe([(r * 1.15, prof[0][1]), (r, prof[-1][1])], mat, 4, 60)
    return K.lathe(prof, mat, max(5, round(seg * .56)) if LOW else seg, sharp, *a, **k)
def cyl(r, h, mat, seg=12, **k): return K.cyl(r, h, mat, max(5, round(seg * .56)) if LOW else seg, **k)
def ell(rx, ry, rz, mat, seg=10, rings=6, **k): return K.ell(rx, ry, rz, mat, max(5, round(seg * .5)) if LOW else seg, max(3, round(rings * .45)) if LOW else rings, **k)
def lump(rx, ry, rz, mat, seg=10, rings=6, *a): return K.lump(rx, ry, rz, mat, max(5, round(seg * .65)) if LOW else seg, max(3, round(rings * .6)) if LOW else rings, *a)
def ring(R, r, mat, seg=16, sec=6, part=1.): return G() if LOW and np.max(r) < .14 else K.ring(R, r, mat, max(8, round(seg * .6)) if LOW else seg, 3 if LOW else sec, part)
def tube(pts, r, mat, seg=6, n=None, ends='ff', **k):
    q = np.ndim(r) == 1 and len(r) == 2 and len(pts) != 2
    if LOW and np.ndim(r) == 0 and r < .15: return G()
    return K.tube(pts, r, mat, (seg if q else max(3, round(seg * .6))) if LOW else seg, max(2, round(n * .5)) if LOW and n else n, ends, **k)
def rod(a, b, r, mat, seg=6, **k): return G() if LOW and r < .11 else K.rod(a, b, r, mat, 3 if LOW else seg, **k)
def plate(o, th, mat, side=None, b=0., **k): return K.plate(o, th, mat, side, 0 if LOW else b, **k)
def front(g):
    """Only what looks along +z: letters and labels that lie on something."""
    o = G()
    for p in g.p:
        n = [np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[2] > 1e-9 for f in p.F]; F = [f for f, k in zip(p.F, n) if k]; u = sorted({i for f in F for i in f}); m = {i: k for k, i in enumerate(u)}; o += G(Part(p.V[u], [tuple(m[i] for i in f) for f in F], [q for q, k in zip(p.M, n) if k], p.sharp, p.C[u]))
    return o
def words(*a): return G() if LOW else front(K.words(*a))
def rivet(*a): return G() if LOW else K.rivet(*a)
def button(r, mat, seg=12): return K.lathe([(r, 0), (r, r * .2), (0, r * .2)], mat, 6, 40) if LOW else K.button(r, mat, seg)
def stitches(*a, **k): return G() if LOW else K.stitches(*a, **k)
def coil(R, r, h, turns, mat, *a): return K.cyl(R + r, h, mat, 6) if LOW else K.coil(R, r, h, turns, mat, *a)
def bulbs(pts, r=.22, *a): return K.bulbs(pts[::2], r * 1.2, *a) if LOW else K.bulbs(pts, r, *a)
def flags(*a, **k): return G() if LOW else K.flags(*a, **k)
def few(*a): return () if LOW else a

def disc(r, w, mat, seg=12, hub=None):
    """A wheel that turns around x."""
    h = hub or mat
    if LOW: return K.lathe([(0, -w * .5), (r, -w * .5, mat), (r, w * .5, h), (0, w * .5)], h, 8, 40).at(roll=90)
    return lathe([(0, -w * .5, h), (r * .30, -w * .5), (r * .70, -w * .2), (r * .76, -w * .5, mat), (r, -w * .5), (r, w * .5), (r * .76, w * .5, h), (r * .70, w * .2), (r * .30, w * .5), (0, w * .5)], mat, seg, 40).at(roll=90)
def cap(x, y, z, s, mat=GOLD):
    """A corner of sheet metal; s says which corner."""
    return box(1.7, 1.7, 1.7, mat, .28).at(x - s[0] * .62, y - s[1] * .62 - .85, z - s[2] * .62)
def slab(w, h, d, mat, b=.3): return box(w, h, d, mat, b)

# --- hazards: the origin is the middle of the ball that hits ------------------------------------------------------------------------------
def engine():
    """Ball of r 1.7; wheels stand 1.6 below the origin, 4.2 long."""
    red, grn = 'paint:b23a2c', 'paint:2f5d52'; g = box(1.75, .32, 4.0, IRON, .06).at(0, -1.12, 0)
    g += lathe([(0, 0), (.80, 0), (.84, .12), (.84, .55, GOLD), (.89, .57), (.89, .72, red), (.84, .74), (.84, 1.72, GOLD), (.90, 1.74), (.90, 2.05), (.70, 2.18, IRON), (.62, 2.12), (0, 2.12)], red, 14, 35).at(0, 0, -.42, pitch=90)
    g += box(1.95, 1.35, 1.35, grn, .08).at(0, -.8, -1.22) + box(1.7, .95, .12, 'paint:e6d6b0', 0).at(0, .55, -.62) + box(1.7, .95, .12, grn, 0).at(0, .55, -1.82)
    for x in (-1, 1): g += box(.16, .95, .16, 'paint:e6d6b0', 0).at(x * .85, .55, -.66) + box(.16, .95, .16, 'paint:e6d6b0', 0).at(x * .85, .55, -1.8) + box(.06, .42, .7, LABEL, 0).at(x * .99, -.45, -1.2)
    g += tube([(-1.2, 1.44, -1.22), (-.6, 1.66, -1.22), (0, 1.72, -1.22), (.6, 1.66, -1.22), (1.2, 1.44, -1.22)], (1.15, .13), 'paint:d9a326', 4, up=(0, 1, 0), sharp=30)
    g += lathe([(.34, 0), (.24, .12), (.24, .72), (.46, 1.05), (.48, 1.2), (.34, 1.22, IRON), (.30, 1.05), (0, 1.0)], GOLD, 9, 40).at(0, .72, 1.12) + lathe([(.40, 0), (.42, .3), (.26, .55), (0, .62)], GOLD, 8, 70).at(0, .72, .12)
    g += lathe([(0, 0), (.30, 0), (.34, .22, LIT), (.24, .30), (0, .34)], GOLD, 10).at(0, .55, 1.72, pitch=90) + box(2.0, .32, .3, red, .05).at(0, -1.1, 2.0)
    for i in range(5): x = (i - 2) * .40; g += rod((x, -.95, 1.95), (x * 1.18, -1.52, 2.55), .09, PALE, 4)
    for x in (-1, 1):
        g += disc(.66, .26, IRON, 12, red).at(x * 1.0, -.94, -1.1) + disc(.48, .26, IRON, 8, red).at(x * 1.0, -1.12, .28) + disc(.48, .26, IRON, 8, red).at(x * 1.0, -1.12, 1.4) + box(.10, .16, 2.4, PALE, 0).at(x * 1.18, -1.12, .15)
    return g + rod((0, -.95, -2.0), (0, -.95, -2.5), .1, IRON, 5)
def wagon():
    """The same size, an open tin wagon full of wool and buttons."""
    blue, cream = 'paint:35618a', 'paint:e6d6b0'; g = box(1.75, .32, 3.7, IRON, .06).at(0, -1.12, 0) + box(2.1, .18, 3.6, cream, 0).at(0, -.82, 0)
    for x in (-1, 1): g += box(.16, 1.15, 3.6, blue, .04).at(x * 1.02, -.7, 0) + box(.08, .22, 3.3, cream, 0).at(x * 1.12, -.25, 0) + box(.26, .16, 3.8, GOLD, .04).at(x * 1.02, .42, 0)
    for z in (-1, 1): g += box(2.0, 1.15, .16, blue, .04).at(0, -.7, z * 1.74) + box(2.2, .16, .26, GOLD, .04).at(0, .42, z * 1.76) + disc(.52, .26, IRON, 10, 'paint:b23a2c').at(1.0, -1.08, z * 1.15) + disc(.52, .26, IRON, 10, 'paint:b23a2c').at(-1.0, -1.08, z * 1.15)
    for i, (x, y, z, r, c) in enumerate(((-.35, .55, 1.0, .82, 'c0563a'), (.42, .62, .1, .86, 'd9a326'), (-.4, .60, -.9, .80, '2fa39a'), (.5, .45, -1.25, .6, 'c97f92'))):
        g += lump(r, r, r, 'knit:' + c, 9, 6, .05, 2, i).at(x, y, z) + ring(r * .97, .08, 'knit:' + c, 10, 3).at(x, y, z, pitch=58, yaw=i * 50)
    return g + rod((0, -.95, 1.8), (0, -.95, 2.4), .1, IRON, 5)
def lamp():
    """Ball of r 1.6; a railway lantern on a chain, 14 up to the hook."""
    g = lathe([(0, -1.75), (1.25, -1.75), (1.35, -1.6), (1.35, -1.2), (1.0, -1.05, 'amber:ffb347'), (1.12, -.5), (1.12, .35), (.95, .8, 'paint:2f5d52'), (1.45, .95), (1.40, 1.1), (.75, 1.6), (.72, 2.0), (.95, 2.1), (.60, 2.5), (0, 2.6)], 'paint:2f5d52', 14, 35)
    g += lathe([(0, 0), (.42, .2), (.50, .6), (0, 1.35)], LIT, 8, 70).at(y=-.95)
    for i in range(5): a = i * TAU / 5; g += rod((math.sin(a) * 1.26, -1.2, math.cos(a) * 1.26), (math.sin(a) * 1.22, .98, math.cos(a) * 1.22), .08, GOLD, 4)
    g += ring(1.28, .08, GOLD, 14, 4).at(y=-.15) + tube([(-1.3, 1.0, 0), (-1.25, 2.6, 0), (0, 3.4, 0), (1.25, 2.6, 0), (1.3, 1.0, 0)], .1, GOLD, 5, 8)
    return g + rod((0, 3.3, 0), (0, 14, 0), .13, 'rope:c9a877', 5) + ring(.34, .1, IRON, 8, 4).at(0, 3.6, 0, pitch=90)

# --- trunks, cases and books that carry the road ------------------------------------------------------------------------------------------
def trunk_body(w, h, d, hide, seed=1, slats=(.22, .52), lid=.76):
    """A closed travelling trunk with wooden battens, straps and brass corners."""
    W, D = w / 2, d / 2; g = box(w - .5, h - .2, d - .5, hide, .2).at(y=.1).vary(.12, 7, seed); wood = 'wood:9a6a3a'
    for x in (-1, 1):
        for y in slats: g += box(.5, h * .075, d - 1.2, wood, .08).at(x * (W - .1), h * y, 0)
        g += box(.55, .5, d - .6, GOLD, .1).at(x * (W - .12), h * lid, 0)
        for z in (-.62, 0, .62): g += box(.6, h - .3, 1.5, wood if z else HIDE, .1).at(x * (W - .16), .15, D * z)
        g += box(.5, 2.5, 2.6, GOLD, .12).at(x * (W + .08), h * lid - 1.6, 0) + box(.3, .8, .5, IRON, 0).at(x * (W + .3), h * lid - 1.0, 0) + box(.4, 1.5, .9, PALE, .08).at(x * (W + .12), h * lid - .3, D * .31) + box(.4, 1.5, .9, PALE, .08).at(x * (W + .12), h * lid - .3, -D * .31)
    for z in (-1, 1):
        for y in slats: g += box(w - 1.2, h * .075, .5, wood, .08).at(0, h * y, z * (D - .1))
        g += box(w - .6, .5, .55, GOLD, .1).at(0, h * lid, z * (D - .12)) + tube([(-2.2, h * .46, z * D), (-1.8, h * .43, z * (D + .7)), (0, h * .41, z * (D + .9)), (1.8, h * .43, z * (D + .7)), (2.2, h * .46, z * D)], (.35, .35), HIDE, 5, 8)
        for x in (-2.2, 2.2): g += rivet(.6).at(x, h * .46, z * (D + .02), pitch=90 * z)
        for x in (-1, 1):
            for y in (0, 1): g += cap(x * W, y * h, z * D, (x, y * 2 - 1, z))
    return g
def tag(text, w, h, x, y, z, side, roll=0, mat=LABEL, ink=INK): return (front(K.plate([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], .06, mat)) + words(text, h * .5, ink, .05).at(0, h * .25, .05)).at(roll=roll).at(x, y, z, yaw=90 * side)
def trunk():
    """Under the high road: 13.6 wide, 13 high, 29 long."""
    g = trunk_body(13.6, 13, 29, OLIVE, 1)
    return g + tag('ZOO', 4.4, 2.6, 6.75, 6.3, 5.6, 1, 6) + tag('SEA', 3.6, 2.2, 6.75, 2.6, -5.5, 1, -8, 'paper:d98f4e') + tag('ALPS', 4.6, 2.4, -6.75, 6.2, -5.4, -1, -5, 'paper:9fc0b8')
def chest():
    """A small box trunk for heaps, 12 x 8 x 8, front towards +z."""
    g = box(12, 5.6, 8, 'wood:7d5130', .15).vary(.14, 4, 3) + tube([(0, 5.7, -4.1), (0, 7.4, -3.2), (0, 8.3, -1.2), (0, 8.5, 0), (0, 8.3, 1.2), (0, 7.4, 3.2), (0, 5.7, 4.1)], (8.3, .3), 'wood:8a5a33', 4, up=(0, 1, 0), sharp=30)
    for s in (-1, 1): g += plate([(-4.1, 5.5), (4.1, 5.5), (3.25, 7.5), (1.25, 8.4), (0, 8.6), (-1.25, 8.4), (-3.25, 7.5)], .5, 'wood:7d5130').at(s * 5.7, 0, 0, yaw=90) + tube([(s * 3.4, 0, 4.15), (s * 3.4, 5.6, 4.2), (s * 3.4, 7.5, 3.3), (s * 3.4, 8.7, 0), (s * 3.4, 7.5, -3.3), (s * 3.4, 5.6, -4.2)], (.55, .14), IRON, 4, up=(1, 0, 0), sharp=30)
    return g + box(2, 2.4, .5, GOLD, .1).at(0, 4.2, 4.1) + box(.4, .9, .3, IRON, 0).at(0, 4.7, 4.4)

def case(w, h, d, hide, belt, seed=0, cell=None):
    """Lies flat, the handle at +x."""
    g = box(w, h, d, hide, .45).vary(.13, 5, seed) + box(w + .12, .22, d + .12, PALE, 0).at(y=h * .56)
    for z in (-.29, .29): g += box(w + .3, h + .26, 1.0, belt, .1).at(0, -.13, d * z) + box(.3, 1.3, 1.5, GOLD, .08).at(w / 2 + .15, h * .3, d * z)
    for x in (-1, 1):
        for z in (-1, 1): g += lathe([(0, -.1), (1.5, -.1), (1.5, h + .1), (0, h + .1)], belt, 8, 40).at(x * (w / 2 - 1.32), 0, z * (d / 2 - 1.32))
    g += tube([(w / 2, h * .5, -1.6), (w / 2 + 1.0, h * .5, -1.3), (w / 2 + 1.0, h * .5, 1.3), (w / 2, h * .5, 1.6)], .3, belt, 5, 7) + box(.3, .8, .6, GOLD, 0).at(w / 2 + .05, h * .4, -d * .13) + box(.3, .8, .6, GOLD, 0).at(w / 2 + .05, h * .4, d * .13)
    return g
def case_a(): return case(14, 4, 10.4, HIDE, TAN, 1) + plate([(math.cos(a) * 1.7, math.sin(a) * 1.7) for a in np.arange(9) * TAU / 9], .06, 'paper:c9553c').flat().at(3.6, 4.05, 0) + tag('PIP', 3.4, 1.8, 0, 0, 0, 0).flat().at(-3.6, 4.05, 1, yaw=20)
def case_b(): return case(14, 4, 10.4, 'cloth:7d3a34', HIDE, 2) + tag('RIO', 3.8, 2.2, 0, 0, 0, 0, 0, 'paper:d9b45a').flat().at(2.8, 4.05, 1, yaw=-14) + plate([(0, 0), (3, 0), (1.5, 2.4)], .06, 'paper:7fa8a0').flat().at(-5, 4.05, 1)

def book(w, h, d, cloth, title='', ink='metal:d9b464', seed=0):
    """Lies flat; the spine looks along +x, the title runs along it."""
    t = h * .09; g = box(w - .9, h - 2 * t, d - .9, PAGE, 0).at(-.1, t, 0).shade(lambda V: .86 + .14 * np.sin(V[:, 1] * 9) ** 2) + box(w, t, d, cloth, 0) + box(w, t, d, cloth, 0).at(y=h - t)
    g += tube([(w / 2 - .25, t * .3, 0), (w / 2 + .30, h * .28, 0), (w / 2 + .42, h * .5, 0), (w / 2 + .30, h * .72, 0), (w / 2 - .25, h - t * .3, 0)], (d / 2, .12), cloth, 4, up=(1, 0, 0), sharp=70)
    for z in few(-.40, -.33, .33, .40): g += box(.22, h * .86, d * .016, ink, 0).at(w / 2 + .36, h * .07, d * z)
    if title: g += words(title, h * .42, ink, .16, .18).at(w / 2 + .46, h * .29, 0, yaw=90)
    return g
def pile(rows, seed):
    g, y, r = G(), 0, np.random.RandomState(seed)
    for w, h, d, c, t, f in rows: g += book(w, h, d, c, t, seed=seed).at(r.uniform(-.25, .25), y, r.uniform(-.4, .4), yaw=r.uniform(-1.6, 1.6) + (180 if f else 0)); y += h
    return g
def pile_a(): return pile([(14.6, 3.4, 22, 'cloth:3f5a4a', 'MOTHS', 0), (14.2, 2.6, 21, 'cloth:a8652f', 'KNOTS', 1), (13.8, 3.6, 21.6, 'cloth:7c332c', 'TALL TALES', 0), (14, 2.4, 21, 'cloth:3c4a6a', 'STARS', 1)], 3)
def pile_b(): return pile([(14.4, 2.8, 21.6, 'cloth:7a5a86', 'BEES', 1), (14.6, 3.6, 22, 'cloth:c09a3e', 'LOST MAPS', 0), (13.9, 2.4, 21, 'cloth:2f6a6a', 'CLOUDS', 1), (14, 3.2, 21.4, 'cloth:8a4a2c', 'OLD SONGS', 0)], 5)
def books():
    """A heap for the floor, spines to the front, 9 high."""
    g = pile([(9, 1.8, 13, 'cloth:7c332c', 'FABLES', 0), (8.6, 1.5, 12, 'cloth:3f5a4a', '', 0), (8.8, 2.0, 12.4, 'cloth:c09a3e', 'STAMPS', 0), (7.6, 1.4, 11, 'cloth:3c4a6a', '', 0)], 8).at(yaw=-90)
    return g + book(7, 1.6, 10, 'cloth:8a4a2c', 'KITES').at(-8.6, 4.9, .8, yaw=-90, roll=62) + (box(5, .16, 7.6, PAGE, 0).at(-2.5, 0, 0, roll=-9) + box(5, .16, 7.6, PAGE, 0).at(2.5, 0, 0, roll=9)).at(0, 7.1, .2, yaw=74)
def gantry():
    """Holds the lamp: y = 0 is the road, the hook hangs at 15.6. Two posts 11 to each side, 13 deep."""
    g = G(); w = 'wood:7a5230'
    for s in (-1, 1): g += box(1.6, 30.5, 1.6, w, .12).at(s * 11, -13, 0).vary(.12, 5, 2) + box(1.0, 7.4, 1.0, w, .08).at(s * 10.8, 10.6, 0, roll=s * 45) + box(4.4, .8, 4.4, 'wood:5d3a20', .12).at(s * 11, -13, 0) + coil(1.15, .22, 1.5, 3, ROPE, 8, 4).at(s * 11, 15.2, 0, k=(1.05, 1, 1.05))
    g += box(28, 1.7, 1.9, 'wood:8a5f36', .14).at(0, 16.4, 0).vary(.14, 6, 4) + tube([(0, 16.6, 0), (0, 15.7, .5), (0, 15.2, 0), (0, 15.6, -.4)], .16, IRON, 5, 6)
    for x in (-10.4, -11.6, 10.4, 11.6): g += rivet(.28, IRON).at(x, 17.3, 1.0, pitch=90)
    return g + flags(sag((-10, 16.3, 1.1), (10, 16.3, 1.1), 2.2, 10), 1.5, ['cloth:a8412f', 'cloth:e2d3ae', 'cloth:5d7f6a', 'cloth:d9a326'], seed=2)

def tunnel():
    """The big open trunk that the short cut goes through. y = 0 is the floor, the road lies 3 up, the way through is 9.5 wide and 7.5 high along z; to the right (-x) it has a second half with drawers."""
    L, R, D, H = 5.9, -13.4, 16, 10.8; hide = 'leather:6b3a2a'; wood = 'wood:a8773f'; g = G(); line = lambda i, j: 'paper:d9c08e' if i % 2 else 'paper:b9826a'
    wall = lambda x, w: box(w, H, 2 * D, hide, .15).at(x, 0, 0).vary(.1, 8, 1)
    g += wall(L - .55, 1.1) + box(R * -1 - 4.8, H, 2 * D, hide, .15).at((R - 4.8) / 2, 0, 0).vary(.1, 8, 2)
    for x, yaw in ((4.78, -90), (-4.72, 90)): g += sheet(2 * D - .4, 7.6, 16, 1, 'paper:d9c08e', .02, skirt=False, cell=line).at(pitch=90).at(x, 7.0, 0, yaw=yaw)
    for x in (4.7, -4.6): g += box(.3, .5, 2 * D, GOLD, 0).at(x, 10.3, 0) + box(.25, 1.1, 2 * D, wood, 0).at(x, 3.2, 0)
    # Lid: a barrel over both halves, inside papered.
    c, hw = (L + R) / 2, (L - R) / 2 + .2; arc = [(math.cos(a) * hw + c, H + .3 + math.sin(a) * 5.6) for a in np.linspace(0, math.pi, 11)]
    g += G(Part([A(x, y, s * D) for s in (1, -1) for x, y in arc], [(i, i + 11, i + 12, i + 1) for i in range(10)], hide, 60)) + G(Part([A((x - c) * .955 + c, H + .3 + (y - H - .3) * .92, s * D) for s in (1, -1) for x, y in arc], [(i, i + 11, i + 12, i + 1)[::-1] for i in range(10)], 'paper:c79a7a', 60))
    for z in (-D + .4, -D * .36, D * .36, D - .4): g += tube([A(x, y + .1, z) for x, y in arc], (.95, .3), wood, 4, up=(0, 0, 1), sharp=50) if abs(z) < 12 else tube([A(x, y + .05, z) for x, y in arc], (.7, .45), GOLD, 4, up=(0, 0, 1), sharp=50)
    for z in (-D * .36, D * .36): g += box(.5, H, 1.9, wood, .08).at(L + .1, 0, z) + box(.5, H, 1.9, wood, .08).at(R - .1, 0, z)
    for x in (L + .1, R - .1): g += box(.55, .7, 2 * D, GOLD, .1).at(x, H - .3, 0) + box(.5, 1.2, 2 * D - 1, wood, .08).at(x, 4.2, 0) + box(.6, 2.6, 3, GOLD, .12).at(x, H - 2.2, 0)
    for z in (-1, 1):
        g += box(8.2, .8, .8, GOLD, .1).at(R + 4.2, H - .4, z * D) + box(7.6, 1.2, .5, wood, .08).at(R + 4.2, 4.2, z * D) + box(.7, H, .9, GOLD, .1).at(L - .3, 0, z * D) + box(.7, H, .9, GOLD, .1).at(-4.9, 0, z * D) + box(.7, H, .9, GOLD, .1).at(R + .3, 0, z * D)
        g += plate([(math.cos(a) * hw * .9, math.sin(a) * 5.0) for a in np.linspace(0, math.pi, 9)][4:] + [(-hw * .9 * .1, 0)], .3, hide).at(c + .6, H + .4, z * (D - .8)) + bulbs(sag((-4.4, 11.6, z * (D - .2)), (5.2, 11.6, z * (D - .2)), .9, 7)[1:-1], .36) + tube(sag((-4.4, 11.6, z * (D - .2)), (5.2, 11.6, z * (D - .2)), .9, 7), .06, 'aged:4a3524', 3)
        g += box(4.6, 9.8, .6, hide, .15).at(R - 2.2, .4, z * (D - 1.5), yaw=z * -35) + box(3.6, 1, .8, wood).at(R - 2.2, 4.6, z * (D - 1.5), yaw=z * -35)
    for z in (-1, 1): g += tag('THIS WAY' if z < 0 else 'MOTHS', 7.0, 2.4, 0, 0, 0, 0).at(R + 4.2, 6.4, z * (D + .3), yaw=0 if z > 0 else 180)
    return g

# --- the big things in the bends ----------------------------------------------------------------------------------------------------------
def horse():
    """Rocking horse, 24 high, looks along +z. The curve of the runners has its middle 30 up."""
    skin, red, mane = 'paint:e2d2b2', 'paint:a83c2e', 'knit:6b4226'; g = ell(3.1, 3.5, 6.2, skin, 12, 7).at(0, 11.6, -.4) + ell(3.0, 3.6, 3.0, skin, 10, 6).at(0, 12.2, 3.8)
    g += tube([(0, 12.6, 4.2), (0, 16.0, 6.4), (0, 19.4, 7.4)], [(2.3, 2.9), (1.7, 2.2), (1.35, 1.8)], skin, 10, 6, 'fr') + tube([(0, 20.0, 6.6), (0, 19.2, 9.2), (0, 17.0, 12.0)], [(1.5, 1.9), (1.45, 1.75), (.95, 1.05)], skin, 10, 6, 'rr') + ell(1.02, .85, .6, 'paint:c98f7a', 8, 5).at(0, 16.75, 12.35)
    for s in (-1, 1):
        g += lathe([(.55, 0), (.4, .9), (0, 1.9)], skin, 6, 70).at(s * .85, 21.2, 6.6, roll=-s * 14, pitch=-14) + ell(.16, .42, .38, BLACK, 7, 5).at(s * 1.42, 19.5, 9.2) + ell(.10, .7, .7, 'paint:d98f7a', 8, 4).at(s * 1.36, 18.0, 10.4) + ell(.12, .16, .16, INK, 5, 3).at(s * .72, 17.0, 12.7)
        for z, q in ((4.2, 1), (-4.6, -1)): g += tube([(s * 1.9, 10.2, z), (s * 2.6, 6.0, z + q * 1.7), (s * 3.1, 2.6, z + q * 4.0)], [1.35, .95, .62], skin, 8, 5) + lathe([(.95, 0), (.8, 1.0), (0, 1.1)], BLACK, 8).at(s * 3.15, 1.75, z + q * 4.4)
        a = np.linspace(-.46, .46, 11); g += tube(np.stack([np.full(11, s * 3.2), 30 - np.cos(a) * 29.3, np.sin(a) * 29.3], 1), (.55, .7), red, 5, up=(0, 1, 0), sharp=80)
        g += rod((s * 3.0, 15.2, 6.6), (s * 1.5, 15.8, 6.2), .3, 'wood:8a5a33', 6) + tube([(s * 1.5, 18.0, 9.9), (s * 2.0, 16.5, 7.6), (s * 1.9, 15.4, 5.0)], .14, HIDE, 4, 5) + tube([(s * 2.9, 14.2, .4), (s * 3.5, 11.4, .6), (s * 3.5, 9.2, .7)], (.28, .1), HIDE, 4, 5) + ring(.75, .16, GOLD, 8, 4).at(s * 3.5, 8.5, .7, roll=90)
        for k, (y, z) in enumerate(((12.8, 2.6), (10.8, -3.8), (13.4, -2.8), (9.8, 1.4))): g += ell(.10, .62, .55, 'paint:b7a58a', 6, 3).at(s * (3.1 * math.sqrt(1 - ((y - 11.6) / 3.5) ** 2 - ((z + .4) / 6.2) ** 2) + .02), y, z)
    for z in (-9.4, 0, 9.4): y = 30 - math.sqrt(29.3 ** 2 - z * z); g += box(7.2, .5, 1.9, 'wood:8a5a33', .1).at(0, y + .2, z, pitch=-math.degrees(math.asin(z / 29.3)))
    g += lathe([(0, 0), (2.4, 0), (2.7, .5), (2.2, 1.0), (0, .7)], WINE, 12, 70).at(0, 14.4, -.2, k=(1, 1, 1.15)) + ell(1.8, .9, .6, WINE, 8, 5).at(0, 15.5, -2.6) + ring(3.22, .22, HIDE, 16, 4).at(0, 11.6, .2, pitch=90, k=(1, 1, 1.13)) + ring(1.62, .16, HIDE, 10, 4).at(0, 18.2, 10.3, pitch=38)
    for i in range(7): t = i / 6; g += lump(.75, 1.3, 1.0, mane, 6, 5, .2, 2, i).at(0, 21.6 - t * 7.2, 6.4 - t * 3.6 - math.sin(t * 3.1) * .9, pitch=-30 - t * 10)
    return g + lump(.8, .8, 1.3, mane, 7, 5, .2, 2, 9).at(0, 21.6, 8.0, pitch=30) + tube([(0, 13.8, -6.0), (0, 13.6, -8.0), (.3, 10.6, -9.4), (0, 7.0, -9.0)], [.6, 1.0, 1.15, .3], mane, 7, 8, 'rp')

def spinner():
    """Spinning wheel, 24 high; the wheel (m_wheel) turns around x."""
    w, w2 = 'wood:8a5a33', 'wood:a8773f'; g = box(3.2, 1.0, 17, w, .2).at(0, 6.6, -1.4, pitch=-9).vary(.1, 4)
    for x, z, h in ((-2.4, 4.6, 7.4), (2.4, 4.6, 7.4), (0, -8.6, 5.4)): g += lathe([(.35, 0), (.5, .6), (.34, 1.2), (.62, h * .45), (.34, h * .55), (.5, h * .8), (.5, h)], w, 7, 60).at(x * 1.5, 0, z, roll=x * 4)
    for x in (-1.45, 1.45): g += lathe([(.5, 0), (.3, .8), (.55, 3.4), (.3, 4.2), (.42, 7.4), (.55, 8.2), (0, 9)], w2, 7, 60).at(x, 7.2, 3.0)
    R = 7.4; g2 = ring(R, (.55, .62), w2, 20, 5).at(roll=90) + lathe([(.0, -1.3), (.5, -1.3), (.9, -.4), (.9, .4), (.5, 1.3), (0, 1.3)], w, 8, 50).at(roll=90)
    for i in range(10): a = i * TAU / 10; g2 += lathe([(.2, 0), (.34, 3.2), (.2, 6.6)], w, 4, 60).at(0, .5, 0).at(pitch=math.degrees(a))
    g += box(2.4, .3, 6.4, w2, .08).at(0, 1.6, 1.6, pitch=8) + rod((0, 2.0, -1), (0, 7, 1), .16, w, 4)
    for x in (-1.2, 1.2): g += lathe([(.4, 0), (.26, 1.4), (.45, 3.0), (0, 3.5)], w2, 6, 60).at(x, 5.6, -7.6)
    g += lathe([(0, -1.4), (.7, -1.4), (.7, -1.1, 'cotton:efe6d2'), (.95, -.4), (.95, .4), (.7, 1.1, w2), (.7, 1.4), (0, 1.4)], w2, 9, 50).at(0, 8.4, -7.6, roll=90)
    g += lathe([(.3, 0), (.24, 7.6), (0, 7.8)], w, 6).at(0, 5.8, -9.2) + lump(1.5, 2.3, 1.5, 'cotton:efe6d2', 9, 6, .16, 2, 3).at(0, 14.6, -9.2) + rod((0, 13.4, -8.6), (0, 8.8, -7.7), .07, 'cotton:efe6d2', 4)
    return g.move('m_wheel', (0, 15.4, 3.0), g2.at(0, 15.4, 3.0))

def globe():
    """Globe on a turned stand, 27 high; the ball (m_ball) turns around its own axis."""
    w = 'wood:7a4a2a'; R = 8.4; Y = 16.2; seg, rings = (14, 8) if LOW else (20, 12); rs = np.random.RandomState(12); W = rs.normal(size=(5, 3)) * 1.5; ph = rs.uniform(0, 6, 5)
    V, F, M = [], [], []; land = lambda p: sum(math.sin(W[i] @ p * 1.45 + ph[i]) for i in range(5)) > .62
    for i in range(rings + 1):
        b = math.pi * i / rings
        for j in range(seg): a = TAU * j / seg; V.append(A(math.sin(b) * math.sin(a), -math.cos(b), math.sin(b) * math.cos(a)))
    for i in range(rings):
        for j in range(seg):
            q = [i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j]; c = unit(sum(V[k] for k in q)); m = 'paper:d9b870' if land(c) and abs(c[1]) < .93 else 'paper:c9a25e' if land(c * 1.02 + .06) and abs(c[1]) < .9 else 'paint:efe6d2' if c[1] > .93 or c[1] < -.95 else 'paint:4b8288'
            q = q[1:] if i == 0 else q[:3] if i == rings - 1 else q; F.append(q); M.append(m)
    ball = G(Part(A(V) * R, F, M, 80)) + rod((0, -R - .7, 0), (0, R + .7, 0), .3, GOLD, 6) + ring(R * 1.004, .05, 'paint:a8412f', 24, 3)
    g = lathe([(0, 0), (1.6, 0), (1.9, .6), (1.1, 1.4), (.8, 2.8), (1.4, 3.6), (1.0, 4.6), (.7, 5.4), (0, 5.6)], w, 10, 50).at(y=1.6)
    for i in range(3): g += tube([(0, 3.2, 1), (0, 3.4, 3.6), (0, 1.2, 6.2), (0, .5, 7.8)], [(.8, .9), (.7, .8), (.55, .6), (.8, .5)], w, 6, 7, 'rr').at(yaw=i * 120 + 30)
    g += tube([A(math.sin(a) * (R + 1.05), Y - math.cos(a) * (R + 1.05), 0) for a in np.linspace(-.42, math.pi + .42, 20)], (.5, .22), GOLD, 4, up=(0, 0, 1), sharp=50) + lathe([(.6, 0), (.9, .3), (.5, 1.2), (.5, 1.9)], GOLD, 8).at(y=5.4)
    for s, a in ((1, -.4), (-1, math.pi - .4)): g += lathe([(0, 0), (.55, 0), (.55, .5), (0, .7)], GOLD, 8).at(math.sin(math.pi - .4) * (R + .9) * s, Y - math.cos(math.pi - .4) * (R + .9) * s, 0, roll=-23 if s > 0 else 157)
    return g.move('m_ball', (0, Y, 0), ball.at(0, Y, 0))

def hatboxes():
    """Three round boxes with lids and ribbons, 21 high."""
    g = G(); y = 0
    for i, (r, h, c, c2, rb) in enumerate(((8.2, 7.4, 'c98f86', 'e6d3bc', 'cloth:7c332c'), (6.8, 6.2, 'd8c79a', '8fa89a', 'cloth:3f6a66'), (5.2, 5.2, '7f93a8', 'e2d6b8', 'cloth:c9963c'))):
        n = 10 if LOW else 18; b = K.lathe([(r, 0), (r, h)], 'paper:' + c, n, 40).p[0]; b.M = ['paper:' + (c if k % 2 else c2) for k, f in enumerate(b.F)]
        q = G(b) + lathe([(r + .35, h - 1.5), (r + .35, h + .2), (r + .1, h + .5), (0, h + .5)], 'paper:' + c2, 18, 40) + (G() if LOW else ring(r + .4, (.12, .28), rb, n, 4).at(y=h - .9))
        for a in (0, 90): q += box(1.1, .16, 2 * r + .9, rb, 0).at(y=h + .46, yaw=a + i * 25) + (G() if LOW else box(1.1, h, .16, rb, 0).at(0, 0, r + .06).at(yaw=a + i * 25) + box(1.1, h, .16, rb, 0).at(0, 0, -r - .06).at(yaw=a + i * 25))
        g += q.at((0, .5, -.4)[i], y, (0, -.3, .4)[i], yaw=i * 31); y += h + .5
    for s in (-1, 1): g += tube([(0, y + .3, 0), (s * 1.6, y + 1.9, 0), (s * 3.0, y + 1.5, 0), (s * 2.2, y + .5, 0), (0, y + .3, 0)], (.65, .12), 'cloth:c9963c', 4, 9, up=(0, 0, 1)) + box(.9, .12, 3.0, 'cloth:c9963c', 0).at(s * 1.0, y + .05, 1.6, yaw=s * 28)
    return g
def hat_a(): return lathe([(0, .3), (5.6, .7), (6.0, 1.1), (5.6, 1.0), (3.7, .6), (3.75, 1.7, 'cloth:7c332c'), (3.8, 1.75), (3.7, 2.9, 'felt:2f2a30'), (3.66, 2.9), (3.5, 5.4), (3.9, 7.6), (3.6, 7.9), (0, 7.8)], 'felt:2f2a30', 16, 45).at(k=(1, 1, 1.12)) + tube([(3.6, 2.2, .6), (4.6, 4.8, .2), (4.5, 7.6, -1.0), (3.9, 9.0, -2.0)], [(.1, .5), (.12, .9), (.1, .8), (.04, .1)], 'felt:b8653a', 4, 7)
def hat_b():
    s = 'cork:d8b064'; g = lathe([(0, .2), (6.4, .1), (6.8, .5), (6.2, .6), (3.6, .75), (3.6, 2.4), (3.2, 3.6), (2.2, 4.3), (0, 4.5)], s, 18, 50, .03, 4)
    for i, (a, c) in enumerate(((0, 'c9553c'), (.42, 'd9a326'), (-.4, 'e9dcbc'))): g += lathe([(0, 0), (.9, .1), (.8, .5), (.3, .3), (0, .5)], 'felt:' + c, 7, 50).at(math.sin(a) * 3.7, 1.7, math.cos(a) * 3.7, yaw=math.degrees(a), pitch=80)
    return g + ring(3.66, (.1, .55), 'cloth:3f6a66', 16, 4).at(y=1.5)

def dollhouse():
    """Stands on the floor, the road goes through along z (17 wide, up to y = 13.8). Drivers come from -z and look into the lit rooms."""
    pink, cream, roof, base = 'paint:c08a74', 'paint:eadfc6', 'paint:456f68', 'stone:9a8b76'; g = G(); X, P, F0, Zb, Zf = 19.5, 8.7, -14.5, 14, -6.5
    paper = dict(a='paper:9fb39a', b='paper:c9a56a', c='paper:b98a94', d='paper:8fa0b5', e='paper:cf9a6e')
    for s in (-1, 1): g += box(X - P, 13.8, Zb - Zf, pink, .1).at(s * (X + P) / 2, 0, (Zb + Zf) / 2) + box(X - P + .4, 3.0, Zb - Zf + .3, base, .1).at(s * (X + P) / 2, 0, (Zb + Zf) / 2)
    g += box(2 * X, 15.6, Zb - Zf, pink, .1).at(0, 13.8, (Zb + Zf) / 2)
    # Open front: floors, walls and paper at the back of each room.
    D = Zf - F0; zc = (Zf + F0) / 2
    for s in (-1, 1): g += box(X - P, 3.2, D, base, .1).at(s * (X + P) / 2, 0, zc) + box(.6, 26.2, D, cream, .08).at(s * (X - .3), 3.2, zc) + box(.6, 10.6, D, cream, .08).at(s * (P + .3), 3.2, zc) + box(.45, 7.4, D, cream, .06).at(s * 6.4, 14.4, zc)
    for y in (13.8, 21.6, 29.0): g += box(2 * X + .6, .65, D + .4, cream, .08).at(0, y, zc)
    g += box(.45, 7.0, D, cream, .06).at(2.0, 22.2, zc)
    for x0, x1, y0, y1, c in ((8.9, 19, 3.2, 13.8, 'a'), (-19, -8.9, 3.2, 13.8, 'b'), (6.6, 19, 14.4, 21.6, 'c'), (-6.2, 6.2, 14.4, 21.6, 'e'), (-19, -6.6, 14.4, 21.6, 'd'), (2.2, 19, 22.2, 29, 'b'), (-19, 1.8, 22.2, 29, 'a')):
        g += front(box(x1 - x0, y1 - y0, .1, paper[c], 0) + box(x1 - x0, .5, .16, cream, 0)).at((x0 + x1) / 2, y0, Zf - .06, yaw=180)
        x = (x0 + x1) / 2; g += lathe([(0, 0), (1.3, 0), (.5, 1.1), (0, 1.1)], LIT, 8).at(x + 1.4, y1 - 2.4, zc) + rod((x + 1.4, y1 - 1.3, zc), (x + 1.4, y1, zc), .08, IRON, 4)
    chair = lambda m: box(1.6, .3, 1.6, m, 0).at(y=1.4) + box(1.6, 2.0, .25, m, 0).at(0, 1.6, .7) + box(1.3, 1.4, 1.3, m, 0)
    g += (box(3.0, .3, 2.4, OAK, 0).at(y=2.3) + box(.5, 2.3, .5, OAK, 0) + lathe([(0, 0), (.5, 0), (.6, .7), (0, .7)], 'gloss:3f6a8a', 7).at(0, 2.6, 0)).at(14.4, 3.2, zc) + chair('paint:a8412f').at(11.4, 3.2, zc, yaw=90) + box(2.6, 5.2, 1.4, 'wood:7a4a2a', .06).at(17.4, 3.2, Zf - .8)          # dining room
    g += box(5.0, 4.2, 1.5, 'stone:a89a86', .08).at(-14.6, 3.2, Zf - .8) + box(2.4, 2.2, .3, 'glow:ff8a35', 0).at(-14.6, 3.4, Zf - 1.6) + box(5.6, .4, 2.0, OAK, 0).at(-14.6, 7.4, Zf - .9) + chair('cloth:3f6a66').at(-10.6, 3.2, zc - .6, yaw=-60) + chair('cloth:3f6a66').at(-17.6, 3.2, zc - .6, yaw=60)    # fire
    bed = lambda c: box(5.0, 1.3, 3.2, 'wood:8a5a33', .06) + box(4.7, .8, 3.0, 'cotton:efe6d2', .15).at(y=1.2) + box(3.2, .95, 3.15, c, .15).at(-.8, 1.2, 0) + box(.3, 3.2, 3.2, 'wood:8a5a33', .06).at(2.5, 0, 0)
    g += bed('cloth:a8412f').at(-13.6, 14.4, zc + .6) + bed('cloth:3f6a8a').at(11.4, 22.2, zc + .6) + (lathe([(0, 0), (1.4, 0), (2.0, .5), (2.1, 1.9), (1.8, 2.0), (1.7, .8), (0, .7)], 'gloss:efe6d2', 10, 50).at(k=(1.35, 1, 1))).at(12.2, 14.4, zc) + box(5.4, 2.0, 1.2, 'wood:5a3a22', .06).at(-2.6, 14.4, zc) + box(5.4, 2.6, .5, 'wood:5a3a22', .06).at(-2.6, 16.2, zc + .7) + box(4.8, .2, .8, 'gloss:efe6d2', 0).at(-2.6, 16.3, zc - .7)
    g += box(4, 5.4, 1.2, 'wood:7a4a2a', .06).at(-14.6, 22.2, Zf - .7) + box(3, 1.6, 2, 'paint:d9a326', .08).at(-7, 22.2, zc) + lump(.9, 1.0, .9, 'knit:c98f6a', 7, 5).at(-3.4, 23.1, zc)
    # Roof with rows of shingles, gables with a round window, chimney.
    top = 29.6; rise, W = 13.4, X + 1.7; ang = math.degrees(math.atan2(rise, W)); sl = math.hypot(rise, W); Dp = Zb - F0 + 1.8; mid = (Zb + F0) / 2
    for s in (-1, 1):
        for k in range(5): t = (k + .5) / 5; g += box(sl / 5 + .7, .55, Dp, roof if k % 2 else 'paint:3b615b', .1).at(s * W * (1 - t), top + rise * t - .1 + .2 * (k == 4), mid, roll=-s * (ang - 2.5))
    for z, m in ((Zb - .3, pink), (Zf + .3, pink)): g += plate([(-X + .6, 0), (X - .6, 0), (0, rise - .5)], .5, m).at(0, top - .2, z)
    for z, q in ((Zb + .1, 1), (Zf - .1, -1)): g += lathe([(0, 0), (2.1, 0), (2.1, .25), (1.6, .3, LIT), (0, .3)], cream, 12).at(0, top + 5, z, pitch=90 * q) + box(.3, 3.4, .5, cream, 0).at(0, top + 3.3, z + .2 * q) + box(3.4, .3, .5, cream, 0).at(0, top + 4.85, z + .2 * q)
    g += box(3, 11, 3, 'stone:a0604a', .1).at(11.5, top + 1, 7) + box(3.6, .8, 3.6, cream, .1).at(11.5, top + 12, 7)
    # Windows of the back and the sides.
    win = lambda w, h: front(box(w + .9, h + .9, .3, cream, 0).at(y=-.45) + box(w, h, .36, LIT, 0) + box(.25, h, .5, cream, 0) + box(w, .25, .5, cream, 0).at(y=h / 2)) + box(w + 1.4, .35, .9, cream, 0).at(y=-.7)
    for x in (-14, -5, 5, 14): g += win(3.4, 4.8).at(x, 17.6, Zb + .1) + (win(3.4, 5.0).at(x, 5.6, Zb + .1) if abs(x) > 9 else G())
    for s in (-1, 1): g += box(.9, 29.6, .9, cream, .08).at(s * (X - .1), 0, Zb - .1) + win(3.4, 4.8).at(s * (X + .1), 17.6, 4, yaw=90 * s) + win(3.4, 5.0).at(s * (X + .1), 5.6, 4, yaw=90 * s) + box(.5, .7, Zb - Zf, cream, 0).at(s * (X + .05), 13.6, (Zb + Zf) / 2) + box(.3, 1.4, Zb - F0, 'wood:7a4a2a', 0).at(s * (P - .05), 3, mid) + box(.35, .5, Zb - F0, cream, 0).at(s * (P - .06), 12.6, mid)
    g += box(2 * X + .6, .8, .5, cream, .06).at(0, 13.6, Zb + .1)
    for z in (-10, -3, 4, 11): g += lathe([(0, 0), (.7, .5), (.8, 1.1), (0, 1.3)], LIT, 7, 60).at(0, 12.4, z)
    return g

# --- railway ------------------------------------------------------------------------------------------------------------------------------
def rails():
    """The round track of the toy train, r = 23. y = 0 is the road, which runs through along x; away from it the track stands on blocks 3 high."""
    g = G(); N = 40 if LOW else 60; a = np.linspace(0, TAU, N + 1)[:-1]
    for r in (22.0, 24.0): g += tube(np.stack([np.sin(a) * r, np.full(N, .05), np.cos(a) * r], 1), (.13, .09), STEEL, 3, up=(0, 1, 0), closed=True, sharp=70)
    n = 26 if LOW else 40
    for i in range(n):
        q = (i + .5) * TAU / n; x, z = math.sin(q) * 23, math.cos(q) * 23
        if abs(z) < 7.6: continue
        g += box(1.1, .32, 3.7, 'wood:6b4a30', 0).at(x, -.36, z, yaw=math.degrees(q))
        if i % 3 == 0 or LOW and i % 3 == 1: g += box(2.0, 2.7, 2.8, ('paint:a8412f', 'paint:d9a326', 'paint:3f6a8a', 'wood:b98a54')[(i // 3) % 4], .12).at(x, -3, z, yaw=math.degrees(q))
    for s in (-1, 1):       # dark grooves where it crosses the road
        for k in (-1, 1): t = np.linspace(-.29, .29, 7); g += tube(np.stack([np.cos(t) * 23 * s + k * s, np.full(7, .015), np.sin(t) * 23], 1), (.42, .012), 'wood:4a3322', 4, up=(0, 1, 0), sharp=30)
    return g
def portal():
    """Where the train leaves the road: a shoe box with a hole, 7 long along z, y = 0 is the rail."""
    o = np.array([(-3.4, -3), (3.4, -3), (3.4, 5.4), (-3.4, 5.4)]); hole = [(2.1, -.4)] + [(math.cos(t) * 2.1, 2.4 + math.sin(t) * 2.1) for t in np.linspace(0, math.pi, 9)] + [(-2.1, -.4)]
    f = np.vstack([[(-3.4, -.4), (-3.4, 5.4), (3.4, 5.4), (3.4, -.4)], hole]); g = G()
    for z in (-3.6, 3.6): g += board(f, .4).at(z=z)
    for s in (-1, 1): g += box(.4, 8.4, 6.8, CARD, 0).at(s * 3.2, -3, 0)
    g += box(7.6, 1.5, 8.2, 'card:a8543f', .1).at(0, 4.6, 0)
    for z in (-1, 1):
        for i in range(4 if LOW else 8): t0, t1 = math.pi * i / (4 if LOW else 8), math.pi * (i + .92) / (4 if LOW else 8); g += G(Part([A(math.cos(t) * r, 2.4 + math.sin(t) * r, z * 3.84) for r, t in ((2.15, t0), (2.75, t0), (2.75, t1), (2.15, t1))], [(0, 1, 2, 3) if z > 0 else (3, 2, 1, 0)], 'paint:' + ('b23a2c' if i % 2 else 'e6d6b0'), 20))
    return g
def signal():
    """Crossing signal, 8.6 high, looks along -z at the drivers. The lamps m_a and m_b blink."""
    g = lathe([(1.1, 0), (1.1, .5), (.4, .8), (.3, 7.8), (.5, 8.2), (0, 8.7)], 'paint:e6d6b0', 8, 40)
    for y in (1.6, 3.2): g += cyl(.36, .8, 'paint:b23a2c', 8).at(y=y)
    for r in (38, -38): g += box(5.4, .8, .25, 'paint:e6d6b0', .06).at(0, -.4, 0, roll=r).at(0, 7.0, -.35) + box(1.4, .82, .27, 'paint:b23a2c', 0).at(0, -.41, 0).at(0, 7.0, -.35, roll=r)
    g += box(3.6, 1.7, .4, IRON, .1).at(0, 4.2, -.3)
    for x in (-1, 1): g += lathe([(.75, 0), (.75, .5), (.62, .5), (.55, .1), (0, .1)], IRON, 9).at(x * .95, 5.05, -.5, pitch=-90)
    q = lathe([(.55, 0), (.4, .3), (0, .4)], 'glow:ff3a22', 8, 70).at(pitch=-90); g.move('m_a', (.95, 5.05, -.6), q.at(.95, 5.05, -.6)); return g.move('m_b', (-.95, 5.05, -.6), q.at(-.95, 5.05, -.6))

# --- old things that stand around ---------------------------------------------------------------------------------------------------------
def form():
    """Dress form on a turned stand, 21 high, with a tape around the neck."""
    c = 'cloth:cbb08a'; g = lathe([(0, 6.6), (2.1, 6.7), (2.9, 7.6), (3.0, 9.0), (2.2, 11.4), (2.5, 13.4), (2.9, 15.0), (2.5, 16.6), (1.2, 17.6), (.85, 18.6), (.75, 19.0, 'wood:7a4a2a'), (.95, 19.3), (.5, 19.9), (0, 20.6)], c, 14, 60).at(k=(1, 1, .74))
    for a in (0, 90, 180, 270): g += stitches([(math.sin(math.radians(a + 8)) * r * 1.01, y, math.cos(math.radians(a + 8)) * r * .755) for r, y in ((2.95, 7.6), (3.05, 9.0), (2.25, 11.4), (2.55, 13.4), (2.95, 15.0), (2.55, 16.5))], 'cotton:7c332c', .7, .5, .16, up=(math.sin(math.radians(a)), 0, math.cos(math.radians(a))))
    for s in (-1, 1): g += ell(.55, 1.15, .95, 'wood:7a4a2a', 7, 5).at(s * 2.55, 15.6, 0, roll=s * 18)
    g += lathe([(.35, 1.2), (.7, 2.0), (.36, 3.0), (.36, 5.4), (.8, 6.0), (.5, 6.8)], 'wood:7a4a2a', 8, 60) + tube([(-1.1, 11.6, 1.95), (-1.3, 15.6, 1.9), (-.9, 17.8, .4), (0, 18.0, -.6), (.9, 17.8, .4), (1.4, 15.4, 2.0), (1.5, 9.4, 2.3)], (.34, .07), 'paper:e2b83c', 4, 14, up=(0, 0, 1), sharp=40)
    for i in range(3): g += tube([(0, 2.0, 0), (0, 1.8, 2.2), (0, .3, 3.8)], [.4, .36, .3], 'wood:7a4a2a', 5, 4).at(yaw=i * 120)
    return g
def coat(c, w, h, c2, sleeves=True, scarf=None):
    """Hangs from the origin, seen from both sides."""
    o = [(-.5, -.6), (-w * .36, -1.2), (-w * .5, -1.7)] + ([(-w * .62, -h * .56), (-w * .46, -h * .60), (-w * .36, -h * .30)] if sleeves else [(-w * .36, -2.6)]) + [(-w * .44, -h), (w * .44, -h + .3)] + ([(w * .36, -h * .30), (w * .46, -h * .60), (w * .62, -h * .56)] if sleeves else [(w * .36, -2.6)]) + [(w * .5, -1.7), (w * .36, -1.2), (.5, -.6)]
    g = plate(o, 1.3, c, b=.35).soft(70) + tube([(-w * .4, -1.1, 0), (0, -.5, 0), (w * .4, -1.1, 0)], .2, 'wood:a8773f', 5) + tube([(0, -.5, 0), (0, .2, 0), (.4, .7, 0), (0, 1.1, 0), (-.35, .8, 0)], .1, STEEL, 4) + box(.5, h * .8, 1.4, c2, 0).at(0, -h * .94, 0)
    for i in few(0, 1, 2): g += box(.4, .4, .16, GOLD, 0).at(.55, -3.2 - i * 2.2, .72)
    return g + (tube([(-1.0, -5.5, .9), (-.9, -2, 1.0), (0, -.9, .9), (.9, -2, 1.0), (1.2, -7.2, .9)], (.6, .16), scarf, 4, 9, up=(0, 0, 1), sharp=50) if scarf else G())
def rack():
    """Clothes rail with five old coats, 25 wide, 19 high."""
    w = 'wood:7a4a2a'; g = rod((-12, 18, 0), (12, 18, 0), .3, GOLD, 6)
    for s in (-1, 1): g += lathe([(.55, 0), (.42, 6), (.6, 9), (.42, 12), (.5, 18.4), (.75, 18.8), (0, 19.8)], w, 7, 60).at(s * 12, .8, 0) + tube([(s * 12, .5, -4.4), (s * 12, 1.3, -2), (s * 12, 1.6, 0), (s * 12, 1.3, 2), (s * 12, .5, 4.4)], .5, w, 5, 6)
    for x, y, q in ((-8.4, 12, coat('cloth:4a5a44', 5.6, 13, 'cloth:3a4836', True, 'knit:c9963c')), (-4.0, -8, coat('knit:a8553f', 5.0, 9, 'knit:8a4030')), (.4, 6, coat('cloth:3c4660', 5.6, 14.4, 'cloth:2f3850')), (4.8, -14, coat('cloth:c4a878', 5, 12, 'cloth:a88c5e', False)), (8.8, 9, coat('leather:5e3a26', 5.4, 10.6, 'leather:4a2c1c'))): g += q.at(x, 17.2, 0, yaw=90 + y * 1.6)
    return g + box(24, .4, 5, w, .08).at(0, 1.9, 0)
def quilt():
    """A quilt thrown over a low box, 24 x 24, up to 8 high. Two patches are missing, the moths had them."""
    C = ['a8553f', 'd9b45a', '5d7f6a', 'e2d3ae', '3f6a8a', 'c98f86', '7a5a86']; r = np.random.RandomState(4); pick = r.randint(0, len(C), (12, 12))
    def h(x, z): d = max(abs(x) - 5.2, abs(z) - 4.0, 0); return 7.6 * math.exp(-(d / 2.6) ** 2) + (.35 * math.sin(x * 1.1 + z * .3) + .3 * math.sin(z * 1.4)) * min(1, d / 2 + .15) + .3
    g = sheet(24, 24, 12, 12, 'cloth:8c3f34', .3, fn=h, cell=lambda i, j: 'cloth:' + C[pick[i, j]] if (i, j) not in ((3, 6), (9, 10)) else 'cotton:4a3a2e').soft(70)
    for k in range(-5, 6, 2): L = [(k * 2, h(k * 2, z) + .32, z) for z in np.linspace(-11.8, 11.8, 21)]; g += stitches(L, 'cotton:efe6d2', .8, .6, .16)
    return g
def rug():
    """Rag rug, lies flat, 40 x 26, with fringes."""
    C = ['8c3f34', 'd2b374', '4f6f6a', 'd2b374', '8c3f34', '3c4a6a', 'c98f6a']; g = sheet(40, 26, 1, 13, 'cloth:8c3f34', .06, cell=lambda i, j: 'cloth:' + C[min(j, 12 - j)]); V, F = [], []
    for s in (-1, 1):
        for i in range(17): z = -12.4 + i * 1.55; k = len(V); V += [A(s * 20, .05, z - .3), A(s * 20, .05, z + .3), A(s * 22, .02, z + .15), A(s * 22, .02, z - .15)]; F.append((k, k + 1, k + 2, k + 3) if s > 0 else (k + 3, k + 2, k + 1, k))
    return g + G(Part(V, F, 'cotton:e2d3ae', 20))
def web():
    """Cobweb in a corner: from the origin to +x and up, 9 wide. Few flat threads, both sides."""
    m = 'cotton:d9d2c4'; V, F = [], []
    def line(a, b, w):
        a, b = A(*a, 0), A(*b, 0); d = unit(b - a); n = A(-d[1], d[0], 0) * w; k = len(V); V.extend([a - n, b - n, b + n, a + n]); F.extend([(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 1, k)])
    P = lambda i, r: (math.cos(math.radians(4 + i * 20.5)) * r, math.sin(math.radians(4 + i * 20.5)) * r); R = [9, 8.2, 9.4, 8.4, 9]
    for i in range(5): line((0, 0), P(i, R[i]), .05)
    for r in (2.2, 3.8, 5.4, 7.0):
        for i in range(4): m1 = P(i + .5, r * .90); line(P(i, r), m1, .035); line(m1, P(i + 1, r), .035)
    return G(Part(V, F, m, 10)) + ell(.32, .28, .42, INK, 6, 4).at(4.4, 2.0, .1)
def cuckoo():
    """Cuckoo clock without a wall, 17 high with its weights; looks along +z. m_swing: the pendulum."""
    w, w2 = 'wood:6b4226', 'wood:8a5a33'; leaf = 'felt:5d7f3a'; g = box(7, 7, 4, w, .12).at(0, 0, 0) + plate([(-3.5, 0), (3.5, 0), (0, 3.2)], 3.8, w).at(0, 7, 0)
    for s in (-1, 1): g += box(5.8, .5, 5.4, w2, .1).at(s * 2.4, 8.2, .3, roll=-s * 41); g += lathe([(.5, 0), (.75, .5), (.6, 1.5), (0, 1.9)], 'wood:5a3a22', 7, 60).at(s * 1.5, -6.6 - s * 1.1, .6) + rod((s * 1.5, -4.8 - s * 1.1, .6), (s * 1.5, 0, .6), .08, IRON, 3)
    g += lathe([(0, 0), (2.3, 0), (2.4, .3), (2.0, .4, 'paper:efe4cb'), (0, .4)], w2, 16, 40).at(0, 3.2, 2.0, pitch=90) + box(.24, 1.5, .1, INK, 0).at(0, 3.2, 2.5, roll=-52) + box(.2, 1.9, .1, INK, 0).at(0, 3.2, 2.55, roll=20)
    for i in range(12): a = i * TAU / 12; g += box(.16, .42, .06, INK, 0).at(math.sin(a) * 1.65, 3.0 + math.cos(a) * 1.65, 2.42, roll=-math.degrees(a) if i % 3 == 0 else 0)
    g += box(1.7, 1.8, .3, 'paint:a8412f', .05).at(0, 7.1, 2.0) + ell(.5, .5, .7, 'paint:3f6a8a', 7, 5).at(0, 8.2, 2.7) + lathe([(.2, 0), (0, .6)], 'paint:d9a326', 5).at(0, 8.2, 3.3, pitch=90)
    for i in range(7): a = -1.35 + i * .45; g += plate([(0, 0), (.7, .8), (.5, 1.9), (0, 2.6), (-.5, 1.9), (-.7, .8)], .16, leaf, fold=lambda x, y: -abs(x) * .4).at(math.sin(a) * 1.6, 9.0 + math.cos(a) * 1.0, 2.3, roll=-math.degrees(a) * 1.1, pitch=-14)
    return g.move('m_swing', (0, .2, .2), rod((0, .2, .2), (0, -5.0, .2), .09, GOLD, 4) + lathe([(0, 0), (1.1, 0), (1.1, .2), (0, .3)], GOLD, 10).at(0, -5.4, .1, pitch=90))
def plane():
    """Paper plane, 6 long, flies along +z."""
    c, d = 'paper:efe6d0', 'paper:d9cdb0'; T, K, W = A(0, 0, 3.2), A(0, -1.0, -2.6), 2.5; V, F, M = [], [], []
    for s in (-1, 1):
        q = [T, A(s * .22, .28, -2.8), A(s * W, .75, -2.8), K]; k = len(V); V += q; f = [(k, k + 1, k + 2), (k, k + 3, k + 1)]; f = f if s > 0 else [t[::-1] for t in f]; F += f + [t[::-1] for t in f]; M += [c, d, d, c]
    return G(Part(V, F, M, 10))
def chair():
    """Ladder-back chair with a woven seat, 25 high."""
    w = 'wood:8a5a33'; g = box(11.4, .9, 10.6, 'rope:cda866', .3).at(0, 10.6, 0).vary(.12, 2)
    for s in (-1, 1): g += lathe([(.45, 0), (.62, 1.4), (.66, 6), (.55, 11.6), (0, 11.9)], w, 6, 60).at(s * 5.2, 0, 4.8) + tube([(s * 5.0, 0, -4.8), (s * 5.0, 11, -4.8), (s * 5.0, 18, -5.8), (s * 5.0, 25, -7.4)], .6, w, 7, 6, 'fr') + rod((s * 5.1, 4.6, 4.8), (s * 5.0, 4.6, -4.8), .32, w, 5) + rod((s * 5.1, 7.4, 4.8), (s * 5.0, 7.4, -4.8), .32, w, 5)
    for y, z in ((15.5, -5.4), (19, -6.1), (22.5, -6.9)): g += tube([(-5, y, z), (-2.5, y + .4, z - .9), (0, y + .6, z - 1.2), (2.5, y + .4, z - .9), (5, y, z)], (.2, .95), w, 4, up=(0, 1, 0), sharp=50)
    return g + rod((-5.1, 5.4, 4.8), (5.1, 5.4, 4.8), .34, w, 5) + rod((-5, 6, -4.8), (5, 6, -4.8), .32, w, 5)
def armchair():
    """Under a patched blanket, 19 wide, 17 high."""
    c = 'cloth:5f7a6c'; g = box(18.6, 5.4, 15, c, .7).at(0, 2, 0) + box(12, 3, 12, 'cloth:6f8a7a', 1.0).at(0, 6.8, 1.6) + box(14, 13, 4.6, c, 1.5).at(0, 5, -6.4, pitch=-9)
    for s in (-1, 1): g += box(3.8, 8.4, 14, c, 1.4).at(s * 7.6, 2.6, .4) + lathe([(0, 0), (1.5, 0), (1.5, .4), (0, .7)], 'cloth:7f9a88', 10).at(s * 7.6, 9.2, 7.4, pitch=90)
    for x in (-7.6, 7.6):
        for z in (-5.6, 5.8): g += lathe([(.4, 0), (.8, 2.2), (0, 2.2)], 'wood:5a3a22', 6).at(x, 0, z)
    C = ['a8553f', 'd9b45a', 'e2d3ae', '3f6a8a']; Q = sheet(9, 20, 5, 11, 'knit:a8553f', .22, cell=lambda i, j: 'knit:' + C[(i * 2 + j) % 4], fn=lambda x, z: 0)
    path = curve([(2.7, 9.6), (3.0, 1.9 + 8), (-1.8, 10.2), (-4.0, 13.5), (-6.2, 18.8), (-8.8, 18.4), (-9.6, 12)], 40); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); nrm = unit(np.stack([np.gradient(path[:, 1]), -np.gradient(path[:, 0])], 1))
    def lay(V): t = (10 - V[:, 2]) / 20 * L[-1]; f = lambda a: np.interp(t, L, a); return np.stack([V[:, 0] + 1.6, f(path[:, 1]) - f(nrm[:, 1]) * (V[:, 1] * -1 - .1) * 1, f(path[:, 0]) + f(nrm[:, 0]) * (V[:, 1] + .1)], 1)
    return g + Q.tf(lay)
def floorlamp():
    """Old standard lamp, 34 high, lit."""
    w = 'wood:7a4a2a'; g = lathe([(0, 0), (4.2, 0), (4.2, .5), (2.4, 1.2), (.8, 1.8), (.6, 3.0), (1.1, 4.0), (.5, 5.2), (.5, 14), (1.0, 15), (.5, 16), (.5, 24)], w, 10, 60); n = 12; s = lathe([(6.8, 0), (4.0, 8.4), (3.7, 8.4), (6.5, 0)], 'amber:e8b060', n, 30).p[0]
    s.M = ['amber:e8b060' if i % 2 else 'amber:d99a4e' for i in range(len(s.F))]; g += G(s).at(y=24) + ring(6.75, .22, 'cloth:8c3f34', 12, 4).at(y=24) + ring(3.95, .18, 'cloth:8c3f34', 12, 4).at(y=32.4) + ell(1.3, 1.6, 1.3, LIT, 7, 5).at(0, 27, 0)
    for i in few(*range(20)): a = i * TAU / 20; g += box(.24, 1.1, .1, 'cloth:c98f4e', 0).at(math.sin(a) * 6.75, 22.9, math.cos(a) * 6.75, yaw=math.degrees(a))
    return g
def gramophone():
    """17 high, the horn looks along +z."""
    w = 'wood:8a5230'; g = box(9, 4.2, 9, w, .3) + box(10, .8, 10, 'wood:6b3a20', .25).at(y=0) + box(9.6, .5, 9.6, 'wood:6b3a20', .15).at(y=4.0) + cyl(3.8, .35, BLACK, 18).at(y=4.6) + cyl(1.3, .1, 'paper:a8412f', 10).at(y=4.95) + tube([(4.6, 2.2, 0), (6.2, 2.2, 0), (6.2, .9, 0), (7.4, .9, 0)], .22, GOLD, 5)
    p = curve([(0, 5.4, -4.4), (0, 8.6, -5.2), (0, 11.6, -3.4), (0, 12.6, 0.2), (0, 13.0, 3.2)], 10); r = [.35, .4, .5, .62, .78, .98, 1.3, 1.8, 2.6, 3.8, 5.2]; p, r = (p[[0, 3, 5, 7, 8, 9, 10]], [r[i] for i in (0, 3, 5, 7, 8, 9, 10)]) if LOW else (p, r)
    h = tube(p, r, GOLD, 12, ends='oo', sharp=70); i = tube(p, [q * .95 for q in r], 'metal:8c6426', 12, ends='oo', sharp=70); i = i.tf(lambda V: V, True); m = p[-1]; t = unit(p[-1] - p[-2]); a = math.degrees(math.atan2(-t[1], t[2]))
    return g + h + i + ring(5.2, .2, PALE, 18, 4).at(*m, pitch=90 + a) + tube([(0, 5.2, -4.0), (0, 6.2, -2.4), (1.2, 5.6, .6)], .2, PALE, 5, 6) + lathe([(.7, 0), (.7, .5), (0, .6)], PALE, 8).at(1.2, 5.0, .7)
def teddy():
    """Knitted bear, sits, 15 high."""
    m, p = 'knit:b9824e', 'knit:e2c79a'; g = ell(3.7, 4.4, 3.4, m, 11, 7).at(0, 4.6, 0) + ell(2.6, 3.0, 1.2, p, 9, 6).at(0, 4.5, 2.5) + ell(3.3, 3.0, 3.0, m, 11, 7).at(0, 10.8, .3) + ell(1.5, 1.15, 1.2, p, 8, 5).at(0, 10.1, 2.9) + ell(.5, .36, .3, BLACK, 6, 4).at(0, 10.7, 3.95)
    for s in (-1, 1):
        g += ell(1.25, 1.25, .7, m, 8, 5).at(s * 2.6, 13.1, .2) + ell(.75, .75, .3, p, 7, 4).at(s * 2.6, 13.1, .75) + tube([(s * 2.8, 7.4, .4), (s * 4.6, 5.6, 1.4), (s * 4.7, 3.4, 2.8)], [1.3, 1.25, 1.35], m, 8, 5, 'rr') + tube([(s * 2.0, 1.7, 1.2), (s * 3.2, 1.6, 4.0), (s * 3.8, 1.7, 6.4)], [1.7, 1.5, 1.6], m, 8, 5, 'rr') + ell(1.15, 1.2, .3, p, 8, 4).at(s * 3.95, 1.8, 7.5)
        g += (button(.52, 'gloss:33261c', 8) if s > 0 else button(.60, 'gloss:4a2c1c', 8)).at(s * 1.25, 11.6, 2.98, pitch=78, yaw=s * 20)
    return g + tube([(-1.9, 8.2, 2.2), (0, 7.7, 3.5), (1.9, 8.2, 2.2)], (.4, .16), 'cloth:3f6a8a', 4, 6) + sheet(2.2, 2.2, 2, 2, 'cloth:a8412f', .14).at(-2.3, 5.8, 2.75, pitch=70, yaw=-30) + join([plate([(0, -.25), (s * 2.1, -1.1), (s * 2.3, 1.1), (0, .25)], .7, 'cloth:3f6a8a', b=.2).at(0, 7.9, 3.7) for s in (-1, 1)]) + ell(.5, .5, .5, 'cloth:2f5474', 6, 4).at(0, 7.9, 3.9)
def blocks():
    """Alphabet blocks, up to 11 high."""
    g = G()
    for x, y, z, a, c, t in ((-3.4, 0, 0, 8, 'a8412f', 'A'), (2.6, 0, .6, -12, '3f6a8a', 'B'), (-.6, 5, .2, 22, 'd9a326', 'C'), (8.4, 0, 3.0, 40, '4f7f5a', 'D')):
        b = box(5, 5, 5, 'wood:d2a469', .3)
        for k in range(4): b += (front(box(4.0, 4.0, .06, 'paint:' + c, 0)) + front(box(3.3, 3.3, .1, 'paint:eadfc2', 0)).at(y=.35) + words(t, 2.4, 'paint:' + c, .1, .2).at(0, .8, .08)).at(0, .5, 2.51).at(yaw=k * 90)
        g += (b + box(3.4, .06, 3.4, 'paint:' + c, 0).at(y=5)).at(x, y, z, yaw=a)
    return g
def top():
    """Tin top, spins around y, 12 high; stands on its tip."""
    r, c, b = 'paint:a8412f', 'paint:eadfc2', 'paint:3f6a8a'; return lathe([(0, 0), (.4, .7, GOLD), (.9, 1.5, r), (3.6, 3.0, c), (4.8, 4.2, b), (5.2, 5.0, GOLD), (5.2, 5.5, c), (4.6, 6.3, r), (3.2, 7.2, c), (1.6, 7.9, GOLD), (.5, 8.4), (.36, 11.0), (.9, 11.4), (.8, 12.0), (0, 12.2)], GOLD, 18, 40) + join([lathe([(0, 0), (.5, .1), (0, .2)], GOLD, 5).at(0, 6.9, 3.9, pitch=36).at(yaw=i * 60) for i in range(6)])
def basket():
    """Basket of wool, needles in it, 9 high."""
    g = lathe([(0, 0), (4.2, 0), (5.2, 2.2), (5.7, 4.6), (5.9, 4.9), (5.3, 5.0), (4.9, 3.6), (0, 3.4)], 'rope:c39a5e', 14, 50).shade(lambda V: 1 + .1 * np.sin(np.arctan2(V[:, 0], V[:, 2]) * 7 + V[:, 1] * 4)) + ring(5.7, .4, 'rope:a87c44', 14, 5).at(y=4.9)
    for i, (x, y, z, r, c) in enumerate(((-2.2, 5.6, .6, 2.4, 'a8553f'), (2.2, 5.5, 1.2, 2.2, '3f7a78'), (.4, 5.8, -2.2, 2.5, 'd9b45a'), (.2, 7.8, .2, 1.8, 'c98f86'))):
        g += lump(r, r, r, 'knit:' + c, 9, 6, .04, 2, i).at(x, y, z)
        for k in few(0, 1): g += ring(r * 1.0, .13, 'knit:' + c, 12, 3).at(x, y, z, pitch=30 + k * 55, yaw=k * 70 + i * 40)
    for s in (-1, 1): g += rod((s * .4, 6, 1.4), (s * 4.2, 13.5, 2.2), .18, 'metal:9aa0a4', 5) + ell(.42, .42, .42, 'gloss:a8412f', 6, 4).at(s * 4.3, 13.7, 2.2)
    return g + tube([(5.2, 4.9, 1), (6.6, 2.4, 2.4), (7.2, .2, 4.0), (9.4, .15, 5.4), (8.4, .15, 8.0), (11.4, .15, 9.0)], .16, 'knit:3f7a78', 4, 16)
def frame():
    """Gilded picture that leans back, 16 wide, 14 high; looks along +z."""
    g = G(); w, h = 16, 13; m = [(0, h - 1.3, w, 1.3), (0, 0, w, 1.3)]
    for x, y, W, H in m: g += box(W, H, 1.2, GOLD, .3).at(x, y, 0) + box(W - 1.6, H * .35, .3, PALE, .06).at(x, y + H * .33, .66)
    for s in (-1, 1): g += box(1.3, h, 1.2, GOLD, .3).at(s * (w / 2 - .65), 0, 0) + ell(1.0, 1.0, .5, PALE, 7, 4).at(s * (w / 2 - .65), .65, .6) + ell(1.0, 1.0, .5, PALE, 7, 4).at(s * (w / 2 - .65), h - .65, .6)
    W, H = w - 2.4, h - 2.4; g += box(W, H, .2, 'paint:d9b27a', 0).at(0, 1.2, 0)
    for o, c, z in (([(-W / 2, 0), (W / 2, 0), (W / 2, 4.4), (3, 5.8), (-1.2, 4.2), (-W / 2, 6.4)], '7f9a86', .12), ([(-W / 2, 0), (W / 2, 0), (W / 2, 2.6), (2.5, 2.2), (-2.6, 3.4), (-W / 2, 2.4)], '5d7340', .15)): g += plate(o, .06, 'paint:' + c).at(0, 1.2, z)
    g += plate([(math.cos(a) * 1.1, math.sin(a) * 1.1) for a in np.arange(10) * TAU / 10], .06, 'paint:f0dca0').at(3.2, 9.0, .13) + box(1.6, 1.5, .1, 'paint:eadfc2', 0).at(-1.6, 4.2, .2) + plate([(-1.1, 0), (1.1, 0), (0, 1.1)], .1, 'paint:a8412f').at(-1.6, 5.7, .2)
    return g.at(pitch=-13) + box(9, .4, 5.4, 'wood:6b4226', 0).at(0, 0, -3.6)
def crate():
    """Slatted crate with straw and old jars, 13 x 9 x 9."""
    w = 'wood:b98a54'; g = box(12.4, .5, 8.4, w, 0)
    for s in (-1, 1):
        for y in (.2, 2.9, 5.6): g += box(13, 2.2, .45, w, .06).at(0, y, s * 4.4).vary(.16, 3, int(y * 10) + 2 * s) + box(.45, 2.2, 8.6, w, .06).at(s * 6.3, y, 0).vary(.16, 3, int(y * 10) + 5 * s + 9)
        for z in (-1, 1): g += box(1.0, 7.9, 1.0, 'wood:9a6f40', 0).at(s * 5.7, 0, z * 3.8)
    g += words('ATTIC', 1.5, INK, .08, .18).at(0, 3.25, 4.64) + lump(5.4, 1.4, 3.4, 'rope:d8b870', 9, 4, .3, 2, 2).at(0, 6.4, 0)
    for x, z, c, h in ((-3, .4, 'glass:7fa890', 5), (.4, -.8, 'glass:c98a4e', 4), (3.4, .8, 'glass:6f94a8', 5.6)): g += lathe([(0, 0), (1.3, 0), (1.35, h * .55), (.55, h * .75), (.55, h * .92), (.7, h * .94, 'cork:b98a54'), (.5, h), (.45, h * 1.1), (0, h * 1.1)], c, 9, 50).at(x, 6.4, z, roll=x * 2)
    return g + (G() if LOW else tuft('rope:d8b870', 6, 2.4, 2.4, 3, .06, .6).at(1.5, 7.0, 1.8))
def radio():
    """Old wooden radio, 12 wide, 9 high, its dial glows."""
    g = plate([(-6, 0), (6, 0), (6, 5.6), (5.4, 7.8), (3.8, 9), (-3.8, 9), (-5.4, 7.8), (-6, 5.6)], 5, 'wood:7a4526', b=.3) + box(5.4, 5.0, .16, 'cloth:c9a870', 0).at(-2.4, 2.6, 2.5) + box(3.4, 2.2, .2, 'amber:f0b050', 0).at(3.5, 4.8, 2.5) + box(.12, 2.0, .1, INK, 0).at(3.0, 4.9, 2.66)
    for i in range(4): g += box(.28, 5.0, .24, 'wood:8a5a33', 0).at(-4.2 + i * 1.2, 2.6, 2.56)
    for x in (2.4, 4.6): g += lathe([(.7, 0), (.62, .6), (0, .7)], 'gloss:33261c', 9).at(x, 3.2, 2.5, pitch=90)
    return g + box(12.6, .7, 5.6, 'wood:5a3420', .12)
def boat():
    """Toy sailing boat on a cradle, 17 high."""
    n = 9; z = np.linspace(-7, 7.6, n); w = np.array([1.6, 2.3, 2.7, 2.9, 2.8, 2.5, 1.9, 1.1, .1]); V, F, M = [], [], []
    for i in range(n): up = 4.6 + (abs(z[i]) / 7) ** 2 * .9; V += [A(-w[i], up, z[i]), A(-w[i] * .72, 2.9, z[i] * .97), A(0, 1.5, z[i] * .88), A(w[i] * .72, 2.9, z[i] * .97), A(w[i], up, z[i])]
    for i in range(n - 1):
        for k in range(4): F.append((i * 5 + k, i * 5 + k + 1, i * 5 + 6 + k, i * 5 + 5 + k)); M.append('paint:a8412f' if k in (1, 2) else 'paint:eadfc2')
        F.append((i * 5 + 4, i * 5, i * 5 + 5, i * 5 + 9)); M.append('wood:b98a54')
    F += [(4, 3, 2, 1, 0)]; M += ['paint:eadfc2']; g = G(Part(V, F, M, 50)) + lathe([(.3, 0), (.18, 12.6), (.3, 12.8), (0, 13.2)], 'wood:8a5a33', 6).at(0, 4.4, 1) + rod((0, 6.6, 1), (0, 6.2, -6.4), .16, 'wood:8a5a33', 5)
    g += plate([(-6.8, 0), (0, .4), (0, 9.8)], .14, 'cloth:e9dcc0').at(yaw=90).at(0, 6.9, .7) + plate([(0, 0), (5.4, -1.2), (0, 9.2)], .14, 'cloth:d98f4e').at(yaw=-90).at(0, 7.0, 1.4) + flags(A([[0, 17.4, 1], [0, 17.2, -1.2]]), .9, ['cloth:3f6a8a'])
    for q in (-3.6, 3.6): g += plate([(-3, 0), (3, 0), (2.6, 3.8), (1.4, 2.6), (0, 2.0), (-1.4, 2.6), (-2.6, 3.8)], .7, 'wood:7a4a2a').at(0, 0, q)
    return g
def fluff():
    """A dust bunny with two buttons for eyes, 3 high."""
    m = 'cotton:a4978a'; g = lump(1.8, 1.4, 1.6, m, 8, 5, .16, 2.6, 3).at(0, 1.2, 0) + lump(.6, 1.2, .5, m, 5, 3, .2, 2, 1).at(-.7, 2.6, -.3, roll=16) + lump(.6, 1.1, .5, m, 5, 3, .2, 2, 2).at(.7, 2.6, -.3, roll=-20)
    for s in (-1, 1): g += lathe([(.30, 0), (.26, .12), (0, .12)], BLACK, 7).at(s * .62, 1.55, 1.45, pitch=80)
    return g
def kite():
    """Hangs from the roof, 15 high, seen from both sides, with a tail of bows."""
    g = G()
    for q, c in (((0, 1), 'c9553c'), ((1, 2), 'd9b45a'), ((2, 3), '3f7a78'), ((3, 0), 'eadfc2')): P = [(0, 6), (-5, 1), (0, -8), (5, 1)]; g += plate([(0, 1), P[q[0]], P[q[1]]], .12, 'paper:' + c)
    g += rod((0, 6.2, .1), (0, -8.2, .1), .14, 'wood:b98a54', 4) + rod((-5.2, 1, .1), (5.2, 1, .1), .14, 'wood:b98a54', 4); L = curve([(0, -8, 0), (1.6, -11, .5), (-1.0, -14, 0), (1.2, -17.5, .4), (0, -21, 0)], 12); g += tube(L, .06, ROPE, 3)
    for i in (2, 5, 8, 11): p = L[i]; c = ('c9553c', 'd9b45a', '3f7a78', 'eadfc2')[i // 3]; g += plate([(0, 0), (1.2, .7), (1.2, -.7)], .1, 'cloth:' + c).at(*p) + plate([(0, 0), (-1.2, -.7), (-1.2, .7)], .1, 'cloth:' + c).at(*p)
    return g

# --- edges --------------------------------------------------------------------------------------------------------------------------------
def buckle():
    """On the leather belts beside the road: a brass buckle, 2.3 wide; looks along +z, y = 0 is the road."""
    if LOW: return front(K.plate([(-1.2, -.02), (1.2, -.02), (1.2, 1.48), (-1.2, 1.48)], .3, GOLD)) + front(K.plate([(-.94, .24), (.94, .24), (.94, 1.22), (-.94, 1.22)], .34, 'leather:8a4f2b')) + front(K.plate([(-.94, .62), (.94, .62), (.94, .8), (-.94, .8)], .4, PALE))
    g = G()
    for y in (-.02, 1.22): g += box(2.4, .26, .30, GOLD, .08).at(0, y, .12)
    for x in (-1.07, 1.07): g += box(.26, 1.5, .30, GOLD, .08).at(x, -.02, .12)
    return g + box(1.9, .16, .2, PALE, 0).at(.1, .62, .22) + box(.42, 1.56, .2, 'leather:5e3a22', 0).at(-1.9, -.05, .04) + lathe([(.22, 0), (.15, .1), (0, .12)], GOLD, 6).at(2.0, .7, .02, pitch=90)
def bobbin():
    """Post beside the dusty verges: a small thread spool on a nail."""
    if LOW: return K.lathe([(.6, -.5), (.44, -.2, 'cotton:c9854e'), (.44, 1.25, 'wood:b98a54'), (.6, 1.65), (0, 1.9)], 'wood:b98a54', 5, 50)
    return lathe([(0, -.5), (.62, -.5), (.62, -.25), (.40, -.1, 'cotton:c9854e'), (.46, .5), (.40, 1.2, 'wood:b98a54'), (.62, 1.4), (.62, 1.65), (.2, 1.72, IRON), (.2, 2.2), (.34, 2.25), (0, 2.4)], 'wood:b98a54', 8, 50)
def bedpost():
    """Brass knob of a bedstead, 1.9 high above the road, goes down 16."""
    return lathe([(.34, -16), (.34, .5), (.52, .6), (.52, .8), (.3, .95), (.62, 1.25), (.66, 1.5), (.4, 1.82), (0, 1.9)], GOLD, 8, 60)

# --- the house ----------------------------------------------------------------------------------------------------------------------------
def gable():
    """Wall with the round window: from x = -458 to 158, the window's middle is the origin, r = 30. Looks along +z. Shown as a moving thing, so that it keeps no sun away."""
    wood, trim, R = 'floor:86623f', 'paint:cdbb98', 30.; N = 32; a = np.arange(N) * TAU / N + TAU / 64; c = np.stack([np.cos(a), np.sin(a)], 1); s = c / np.abs(c).max(1)[:, None] * 42
    V = [A(x, y, 0) for x, y in c * (R + 1)] + [A(x, y, 0) for x, y in s]; g = G(Part(V, [(i, i + N, (i + 1) % N + N, (i + 1) % N) for i in range(N)], wood, 20))
    for x, y, w, h in ((-250, -60, 416, 260), (100, -60, 116, 260), (0, -60, 84, 18), (0, 42, 84, 158)): g += box(w, h, 2, wood, 0).at(x, y, -1)
    g += lathe([(R - 1.6, -2), (R - 1.6, 3), (R + 1, 4.6), (R + 5, 4.0), (R + 5.6, 0)], trim, 24, 40).at(pitch=90)
    # Sky in the panes: brighter towards the sun.
    P, F, M = [A(6, -4, -3)], [], []
    for k, r in enumerate((9, 18, R)):
        for i in range(24): q = i * TAU / 24; P.append(A(6 * (1 - r / R) + math.cos(q) * r, -4 * (1 - r / R) + math.sin(q) * r, -3))
    for i in range(24): F.append((0, 1 + i, 1 + (i + 1) % 24)); M.append('glow:ffe7a8')
    for k, m in ((0, 'glow:f7c873'), (1, 'glow:dc9a4c')): b = 1 + k * 24; F += [(b + i, b + 24 + i, b + 24 + (i + 1) % 24, b + (i + 1) % 24) for i in range(24)]; M += [m] * 24
    g += G(Part(P, F, M, 80)) + ring(12, (.9, 1.2), trim, 18, 4).at(pitch=90)
    for i in range(8): g += box(2.0, R - 12, 2.2, trim, .2).at(0, 12, -1).at(roll=i * 45)
    for q in (0, 90): g += box(2.0, 24, 2.2, trim, .2).at(0, -12, -1).at(roll=q)
    for y in (-44, 60, 110): g += box(616, 7, 6, 'wood:4d3322', .4).at(-150, y, 3)
    for x in (-400, -340, -280, -220, -160, -100, -46, 46, 100): g += box(7, 260, 6, 'wood:553926', .4).at(x, -60, 2)
    return g + box(76, 3.4, 12, trim, .4).at(0, -37, 5)
def roof():
    """Boards, rafters and tie beams over everything: 500 long (x), the ridge at y = 0 along x; one side falls 130 over 250 (+z), the other 140 over 350 (-z)."""
    g = G(); boards, beam = 'floor:8a6546', 'wood:6b4a30'
    for d, h in ((250, 130), (-350, 140)):
        L = math.hypot(d, h); ang = math.degrees(math.atan2(h, d)); q = [A(-250, 0, 0), A(250, 0, 0), A(250, -h, d), A(-250, -h, d)]; g += G(Part(q, [(3, 2, 1, 0) if d < 0 else (0, 1, 2, 3)], boards, 20))
        for i in range(13): x = -246 + i * 41; g += tube([(x, -2, 0), (x, -h - 2, d)], (2.6, 5.5), beam, 4, up=(0, 1, 0), sharp=20)
        for t in (.42, .8): g += tube([(-250, -h * t - 9, d * t), (250, -h * t - 9, d * t)], (4.5, 4.5), beam, 4, up=(0, 1, 0), sharp=20)
    g += tube([(-250, -5, 0), (250, -5, 0)], (3, 8), beam, 4, up=(0, 1, 0), sharp=20)
    for i in range(1, 13, 2): x = -246 + i * 41; g += tube([(x, -56, -140), (x, -56, 108)], (2.6, 5), 'wood:6b4a30', 4, up=(0, 1, 0), sharp=20)
    return g

MODELS = {f.__name__: f for f in (engine, wagon, lamp, trunk, chest, case_a, case_b, pile_a, pile_b, books, gantry, tunnel, horse, spinner, globe, hatboxes, hat_a, hat_b, dollhouse, rails, portal, signal, form, rack, quilt, rug, web, cuckoo, plane, chair, armchair,
    floorlamp, gramophone, teddy, blocks, top, basket, frame, crate, radio, boat, fluff, kite, buckle, bobbin, bedpost, gable, roof)}
def simple(f):
    def g():
        global LOW
        LOW = True
        try: return f()
        finally: LOW = False
    return g
MODELS |= {n + '~': simple(MODELS[n]) for n in ('wagon', 'case_a', 'case_b', 'teddy', 'gable', 'basket', 'gantry', 'bedpost', 'buckle', 'bobbin', 'hatboxes', 'gramophone', 'form')}
