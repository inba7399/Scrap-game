"""Piano Parlor: a grand piano with its lid up and a music box beside it, in the evening. A white key is 3.75 wide and 40 long.
Things that stand inside the piano stand on y = 0 (the soundboard, 3 below the road over the keys); keys, posts and rows beside the road have y = 0 on the road."""
import math
import numpy as np
from common.kit import *
from common.models import critter, WOOL

MAHOG, DARKM, BLACK, IVORY = 'gloss:5e2a1a', 'gloss:3a1a11', 'gloss:1c1817', 'gloss:e4d8be'
GILT, PALE, SILVER = 'metal:c4983d', 'metal:dcb868', 'metal:b9bdc4'
RFELT, VELVET, GFELT = 'felt:b02c3c', 'felt:7e1b2a', 'felt:3f6a4a'
SPRUCE, MAPLE, WALN = 'wood:d9ab66', 'wood:c58f50', 'wood:6b4226'
PLATE, PLATE2 = 'gloss:c08d35', 'gloss:d6a548'
PAPER, AGED, INK = 'paper:f3e9d2', 'paper:e4d4b0', 'paint:2b2422'
KEY = 3.75


# ---------------------------------------------------------------- helpers
def poly(surf, shapes, mat, lift=.03, sharp=80):
    """Flat shapes (s, t) printed on a surface: surf(s, t) -> point. Seen from the side where s goes right and t goes up."""
    V, F, e = [], [], 1e-3
    for q in shapes:
        a = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q))); k = len(V)
        for s, t in (q if a > 0 else q[::-1]): p = A(surf(s, t)); n = unit(np.cross(A(surf(s + e, t)) - p, A(surf(s, t + e)) - p)); V.append(p + n * lift)
        F.append(tuple(range(k, len(V))))
    return G(Part(V, F, mat, sharp)) if V else G()
def page(surf, w, h, ns, nt, mat=PAPER, back=AGED, th=.1):
    """The paper itself, both sides."""
    S, T = np.linspace(-w / 2, w / 2, ns + 1), np.linspace(0, h, nt + 1); cells = [[(S[i], T[j]), (S[i + 1], T[j]), (S[i + 1], T[j + 1]), (S[i], T[j + 1])] for i in range(ns) for j in range(nt)]; g = poly(surf, cells, mat, 0)
    b = poly(surf, cells, back, -th); b.p[0].F = [f[::-1] for f in b.p[0].F]; return weld(g) + weld(b)
def weld(g):
    """Joins equal points, so that the shading runs smoothly over the pieces."""
    p = g.p[0]; U, inv = np.unique(np.round(p.V, 4), axis=0, return_inverse=True); inv = inv.reshape(-1); return G(Part(U, [tuple(int(inv[i]) for i in f) for f in p.F], p.M, p.sharp))
def score(surf, w, h, rows, seed, ns=1, gap=.62, lw=.1, m=1.6, top=2.4, notes=1., ink=INK, red=0.):
    """Lines and notes of a made-up tune."""
    rs = np.random.RandomState(seed); L, N, R = [], [], []; x0, x1 = -w / 2 + m, w / 2 - m; pitch = (h - top - m) / rows
    for r in range(rows):
        y = h - top - r * pitch - 2 * gap; X = np.linspace(x0, x1, ns + 1)
        for k in range(5):
            for i in range(ns): L.append([(X[i], y + (k - 2) * gap - lw / 2), (X[i + 1], y + (k - 2) * gap - lw / 2), (X[i + 1], y + (k - 2) * gap + lw / 2), (X[i], y + (k - 2) * gap + lw / 2)])
        for x in (x0, (x0 + x1) / 2, x1 - lw): L.append([(x, y - 2 * gap), (x + lw, y - 2 * gap), (x + lw, y + 2 * gap), (x, y + 2 * gap)])
        x = x0 + gap * 2.4; last = None
        while x < x1 - gap * 1.5 and notes > 0:
            k = rs.randint(-3, 4); c = y + k * gap / 2; up = k < 1; d = N if rs.rand() >= red else R; a, b = gap * .78, gap * .5
            d.append([(x + a * math.cos(q) * .9 - b * math.sin(q) * .35, c + b * math.sin(q) + a * math.cos(q) * .3) for q in np.arange(6) * TAU / 6]); sx = x + (a * .8 if up else -a * .8); ty = c + (gap * 3.3 if up else -gap * 3.3); d.append([(sx - lw * .7, min(c, ty)), (sx + lw * .7, min(c, ty)), (sx + lw * .7, max(c, ty)), (sx - lw * .7, max(c, ty))])
            if last and last[2] == up and rs.rand() < .6: d.append([(last[0], last[1]), (sx, ty), (sx, ty - gap * .45), (last[0], last[1] - gap * .45)] if up else [(last[0], last[1]), (last[0], last[1] + gap * .45), (sx, ty + gap * .45), (sx, ty)]); last = None
            else: last = (sx, ty, up)
            x += gap * rs.choice([2.2, 2.8, 3.6]) / notes
    return poly(surf, L, ink, .025) + poly(surf, N, ink, .04) + poly(surf, R, 'paint:b3352b', .04)
def slab(x0, x1, z0, z1, y=0., h=2.4, b=.13, mat=IVORY, cuts=()):
    """A white key: top, broken edges and front only."""
    Z = [z0, *cuts, z1]; V, F = [], []
    for z in Z: q = z == z1; V += [A(x0, y - b, z), A(x0 + b, y, z - b * q), A(x1 - b, y, z - b * q), A(x1, y - b, z)]
    for i in range(len(Z) - 1): a, c = i * 4, i * 4 + 4; F += [(c + 1, c + 2, a + 2, a + 1), (c, c + 1, a + 1, a), (c + 2, c + 3, a + 3, a + 2)]
    k = len(V) - 4; V += [A(x0, y - h, z1), A(x1, y - h, z1)]; F += [(k, k + 3, k + 2, k + 1), (k + 4, k + 5, k + 3, k)]; return G(Part(V, F, mat, 35))
def black(x, z0=-29., z1=-11., w=2.15, h=1.95):
    R = [(0, w / 2, z1), (h - .22, w * .40, z1 - 1.25), (h, w * .31, z1 - 1.75)]; V = [A(x + s * q, y, z) for y, q, f in R for s, z in ((-1, z0), (-1, f), (1, f), (1, z0))]; F = [(8, 9, 10, 11)]
    for r in (0, 4): F += [(r + i, r + i + 1, r + i + 5, r + i + 4) for i in range(3)]
    return G(Part(V, F, BLACK, 42))
def wires(X, L, y, mat, r=.15, z=0.):
    """Strings along z, from z to z - L; only what is seen from above."""
    V, F = [], []
    for x in X: k = len(V); V += [A(x + a, y + b, z - c) for c in (0, L) for a, b in ((-r, 0), (0, r * 1.5), (r, 0))]; F += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
    return G(Part(V, F, mat, 85))
def flatbox(w, h, d, mat, top=None):
    """A box without underside, five faces."""
    g = box(w, h, d, mat, 0, top); p = g.p[0]; p.F.pop(2); p.M.pop(2); return g
def pinrow(X, Z, r=.36, h=2.3, mat=SILVER, coil_=PALE):
    g = G(); t = lathe([(r * 1.5, 0, coil_), (r * 1.5, h * .28, mat), (r, h * .30), (r, h * .74), (r * .72, h * .78), (r * .62, h), (0, h)], coil_, 5, 40)
    for z in Z:
        for x in X: g += t.at(x, 0, z)
    return g
def flame(h=1.5): return lathe([(0, 0), (.30 * h, .28 * h), (.20 * h, .62 * h), (0, 1.05 * h)], 'glow:ffd27a', 6, 80)
def wax(r, h, c='cotton:efe4cc'): return lathe([(r, 0), (r, h - .3), (r * .8, h), (r * .5, h - .15), (0, h - .2)], 'gloss:efe2c4', 8, 50) + tube([(r * .9, h - .1, .1), (r * 1.08, h - 1.1, .1), (r * 1.05, h - 2.1, .1)], [.14, .2, .1], 'gloss:efe2c4', 4) + rod((0, h - .3, 0), (.05, h + .35, 0), .06, 'paint:2b2422', 3) + flame().at(.05, h + .2, 0)


# ---------------------------------------------------------------- the keyboard and what lies along the road
def octave(blacks=(0, 1, 3, 4, 5)):
    """Seven white keys; the road runs over them between z = -7 and 7. Low notes at -x, the player sits at +z."""
    g = G(); W = KEY * 7
    for i in range(7): x = -W / 2 + i * KEY; g += slab(x + .07, x + KEY - .07, -29, 11, .014, cuts=(-26, -12.2, -10.2)).shade(lambda V, i=i: np.full(len(V), 1 - .035 * ((i * 5) % 3)))
    for i in blacks: g += black(-W / 2 + (i + 1) * KEY)
    return g
def key(): return black(0).at(z=29)
def post():
    """Turned brass baluster on the curb; the rail runs through at 1.62."""
    return lathe([(.30, -.1), (.30, .74), (.15, .92), (.19, 1.18), (.15, 1.44), (.30, 1.62), (.17, 1.86), (0, 2.02)], GILT, 6, 60)
def post_low():
    """The post for phones; there are hundreds of them. Same outline, four sides."""
    return lathe([(.30, -.1), (.28, .74), (.16, 1.18), (.30, 1.62), (0, 2.02)], GILT, 5, 60)
def stanchion():
    """Theatre post for the velvet rope at 1.75."""
    return lathe([(.72, -.1), (.72, .10), (.30, .30), (.17, .5), (.17, 1.62), (.32, 1.70), (.32, 1.86), (.18, 2.0), (.34, 2.28), (.18, 2.58), (0, 2.64)], GILT, 7, 50)
def arrow(d):
    """Red arrows on ivory in a lacquer frame, on the outside of bends; the board starts 0.75 above the road."""
    W, H = 5.4, 1.75; g = box(W + .4, H + .4, .22, BLACK, .07).at(y=-.2) + G(Part([A(-W / 2, 0, .13), A(W / 2, 0, .13), A(W / 2, H, .13), A(-W / 2, H, .13)], [(0, 1, 2, 3)], 'paint:efe6d2')); f = []
    for i in range(3):
        c = (i - 1) * W / 3.15 - .42 * d
        for y0, y1 in ((.1, H / 2), (H - .1, H / 2)): q = [(c - .38 * d, y0), (c + .34 * d, y0), (c + 1.08 * d, y1), (c + .36 * d, y1)]; f.append(q)
    g += poly(lambda s, t: (s, t, .13), f, f'paint:{RED}', .02)
    for x in (-1.9, 1.9): g += rod((x, -.9, -.2), (x, .2, -.2), .13, GILT, 5)
    return g.at(y=.95)
def hammers():
    """Four hammers of the action, red felt on maple, their shanks go away from the road (+x)."""
    g = G(); q = [(-.52, .1), (.52, .1), (1.02, 1.0), (1.18, 1.9), (.98, 2.7), (.5, 3.25), (0, 3.42), (-.5, 3.25), (-.98, 2.7), (-1.18, 1.9), (-1.02, 1.0)]
    for i in range(4):
        z = (i - 1.5) * 2.4; h = plate(q, 1.5, RFELT, b=.3) + plate([(-.42, -1.5), (.42, -1.5), (.36, 1.7), (0, 2.1), (-.36, 1.7)], 1.56, MAPLE) + rod((0, -1.0, 0), (6.8, -.9, 0), .2, 'wood:d9ad72', 5, ends='oo'); g += h.at(0, (.25, -.1, .1, -.25)[i], z)
    return g + flatbox(1.6, 1.0, 9.7, GFELT).at(0, -2.4) + flatbox(2.4, 7., 9.7, WALN).at(0, -9.4) + box(1.8, 1.7, 9.7, 'wood:8a5a34', .12).at(6.9, -1.7) + flatbox(1.2, 8., 9.7, WALN).at(6.9, -9.6)
def pins():
    """Tuning pins on the gold iron plate, 9.6 along the road."""
    return box(4.2, .9, 9.7, PLATE, .15).at(y=-1.2) + pinrow((-1.1, 1.1), (-3.8, -1.3, 1.3, 3.8)).at(y=-.35) + flatbox(3.6, 8., 9.7, DARKM).at(y=-9.2) + flatbox(.5, .5, 9.7, RFELT).at(-1.95, -.32)
def pins_low():
    p = lathe([(.52, 0, PALE), (.46, .66, SILVER), (.33, 1.7), (0, 2.3)], PALE, 4, 40); g = flatbox(4.2, .9, 9.7, PLATE).at(y=-1.2) + flatbox(.5, .5, 9.7, RFELT).at(-1.95, -.32) + flatbox(3.6, 8., 9.7, DARKM).at(y=-9.2)
    for z in (-3.8, -1.3, 1.3, 3.8):
        for x in (-1.1, 1.1): g += p.at(x, -.35, z)
    return g
def mark(n):
    """Notes printed on the paper road, flat; z goes on along the road. n heads with a bar."""
    f = []; X = [(-1.7, 0.), (1.7, .55)][:n] if n > 1 else [(0, 0)]
    for x, y in X: f.append([(x + .95 * math.cos(q) - .2 * math.sin(q), y + .62 * math.sin(q) + .3 * math.cos(q)) for q in np.arange(9) * TAU / 9]); f.append([(x + .72, y + .1), (x + .92, y + .1), (x + .92, 4.2 + y), (x + .72, 4.2 + y)])
    f.append([(-.98, 3.55), (2.62, 4.1), (2.62, 4.75), (-.98, 4.2)] if n > 1 else [(.9, 4.2), (2.0, 2.9), (1.7, 1.9), (1.75, 2.7), (.9, 3.5)]); return poly(lambda s, t: (-s, 0, t), [[(x, y - 2.) for x, y in q] for q in f], INK, 0)
def banner():
    """Notes hanging on a line between two conductor's batons that stand 11 beside the middle of the road."""
    g = G(); L = sag((10.6, 11.4, 0), (-10.6, 11.4, 0), 2.1, 14); g += tube(L, .07, 'rope:b98a4a', 3)
    for s in (1, -1): g += lathe([(0, -4), (.62, -4), (.75, -2.4), (.5, -.4), (.32, .4)], 'cork:b98a54', 7, 60).at(s * 10.8) + rod((s * 10.8, .2, 0), (s * 10.6, 12.4, 0), .3, 'gloss:efe5cf', 6, .13, 'fr')
    for i in range(1, 14):
        x, y, _ = L[i]; m = (BLACK, 'gloss:b02c3c', GILT)[i % 3]
        if i % 2: g += (plate([(.42 * math.cos(a), .28 * math.sin(a) + .13 * math.cos(a)) for a in np.arange(7) * TAU / 7], .12, m) + flatbox(.09, 1.3, .1, m).at(.36, .05) + flatbox(.55, .16, .1, m).at(.6, 1.2)).at(x, y - 1.5, 0, k=1.15)
        else: g += plate([(-.62, 0), (.62, 0), (.62, -1.1), (0, -1.6), (-.62, -1.1)], .06, (PAPER, 'felt:b02c3c', 'felt:3f6a4a')[i // 2 % 3]).at(x, y, 0)
    return g


# ---------------------------------------------------------------- inside the piano
def harp_a():
    """48 wide, from z = 0 back to -66: pins, damper heads and steel strings under a gold strut."""
    X = [(-22.6 + i * 2.05 + d) for i in range(23) for d in (-.32, .32)]; g = box(48, 2.2, 11, PLATE, .25).at(z=-5.6) + pinrow([-21 + i * 3.8 for i in range(12)], (-3.4, -7.2), .42, 2.4).at(y=2.1) + flatbox(48, .7, 1.6, RFELT).at(0, 2.1, -10.6) + wires(X, 62, 3.1, SILVER, .13, -4)
    for i in range(15): x = -21 + i * 3.; g += (slab(-1.1, 1.1, -3, 3, 2.1, 1.4, .2, BLACK) + flatbox(1.7, .75, 4.6, 'felt:e9dcc4').at(y=-.02)).at(x, 3.35, -24 + .2 * (i % 2))
    return g + strut(66).at(-24, 0, 0)
def harp_b():
    X = [(-22.6 + i * 2.05 + d) for i in range(23) for d in (-.32, .32)]; g = wires(X, 66, 3.1, SILVER, .13); g += flatbox(48, .35, 2.4, RFELT).at(0, 3.25, -52); return g + strut(66).at(-24, 0, 0)
def strut(L):
    """A gold bar of the iron plate, along z."""
    g = tube([(0, 2.6, 0), (0, 4.2, -5), (0, 4.6, -L * .5), (0, 4.2, -L + 5), (0, 2.6, -L)], [(1.0, 1.1)] * 5, PLATE2, 4, 8, up=(0, 1, 0), sharp=30)
    for z in (-2.5, -L + 2.5): g += rivet(.7, 'metal:8f6c2c').at(0, 4.35, z)
    return g
def bridge():
    """Maple bridge under the strings, 96 long, a slow curve; stands on the soundboard."""
    P = [(-48, 1.3, 0), (-24, 1.4, 4.2), (0, 1.5, 6.), (24, 1.4, 4.2), (48, 1.3, 0)]; g = tube(P, [(1.7, 1.6)] * 5, MAPLE, 4, 10, up=(0, 1, 0), sharp=30)
    for x in np.linspace(-44, 44, 15): g += rod((x, 2.5, 6 - 6 * (x / 48) ** 2), (x, 3.6, 5.6 - 6 * (x / 48) ** 2), .24, 'metal:8d6a34', 4, ends='or')
    return g
def cast():
    """Gold iron plate behind the strings: round holes, ribs, hitch pins. 58 x 40."""
    q = [(-29, -14), (-20, -20), (18, -20), (29, -11), (27, 12), (14, 20), (-16, 19), (-29, 9)]; g = plate(q, 1.8, PLATE, b=.5).flat().at(y=1.6)
    for x, z, r in ((-17, 2, 6.2), (0, 2.5, 6.8), (16.5, 1.5, 5.6)): g += lathe([(r + 1.3, 2.4), (r + 1.1, 3.2), (r + .2, 3.2), (r, 2.62, 'felt:5a151f'), (0, 2.62)], PLATE2, 18, 40).at(x, 0, z)
    for x0, z0, x1, z1 in ((-27, -13, 26, -12), (-9, -18, -9, 17), (8.5, -18, 8.5, 18)): d = math.dist((x0, z0), (x1, z1)); g += box(d, .9, 1.1, PLATE2, .2).at((x0 + x1) / 2, 2.4, (z0 + z1) / 2, yaw=-math.degrees(math.atan2(z1 - z0, x1 - x0)))
    for i in range(11): g += rod((-21 + i * 4, 2.4, -16.6), (-21 + i * 4, 4.2, -17.1), .3, SILVER, 5, ends='or')
    return g
def bass(L=78., n=10):
    """Copper-wound bass strings along z, L long, on two bridges. The strings lie 6 above the ground."""
    g = G(); s = 2.3
    for i in range(n): x = (i - (n - 1) / 2) * s; g += tube([(x, 6, -L / 2 + 4), (x, 6, L / 2 - 4)], .46, COPPER, 6, ends='oo', sharp=80) + rod((x, 6, -L / 2), (x, 6, -L / 2 + 5), .16, SILVER, 4, ends='oo') + rod((x, 6, L / 2 - 5), (x, 6, L / 2), .16, SILVER, 4, ends='oo')
    for z in (-L / 2 + 2, L / 2 - 2): g += box(n * s + 2, 5.5, 2.2, MAPLE, .25).at(0, 0, z) + flatbox(n * s + 2, .5, 1.1, RFELT).at(0, 5.3, z)
    return g + pinrow([(i - (n - 1) / 2) * s for i in range(n)], (0,), .4, 2.6).at(0, 5.3, L / 2 - .8)
def fork(h=30., w=3.6):
    """Brass tuning fork on its sounding box."""
    r = .95; P = [(-w, h, 0), (-w, h * .62, 0), (-w, 14.6, 0), (-w * .82, 12.6, 0), (-w * .42, 11.5, 0), (0, 11.2, 0), (w * .42, 11.5, 0), (w * .82, 12.6, 0), (w, 14.6, 0), (w, h * .62, 0), (w, h, 0)]; g = tube(P, [(r, r * 1.05)] * 11, GILT, 8, 20, up=(0, 0, 1), sharp=40)
    g += lathe([(.95, 6.2), (.75, 7), (.7, 9.2), (1.25, 9.9), (1.35, 10.5), (.8, 11.3), (0, 11.4)], GILT, 9, 50)
    for y, d, m in ((0, 0, WALN), (5.4, 0, MAPLE)): g += box(11, .8, 15, m, .15).at(0, y, 0)
    for x in (-5., 5.): g += flatbox(1, 4.7, 15, MAPLE).at(x, .75, 0)
    return g + flatbox(9.2, 4.7, .6, 'wood:3a2415').at(0, .75, -5) + lathe([(2.0, 6.15), (1.6, 6.6), (.9, 6.7)], GILT, 9)
def stand():
    """Brass music stand that carries the paper road; 11 high (stretch it), the arms go across (x)."""
    g = lathe([(1.0, 0), (.9, 1.4), (.5, 1.9), (.45, 5.0), (.9, 5.3), (.9, 5.9), (.4, 6.3), (.38, 9.4), (.8, 9.8), (.5, 10.4)], GILT, 8, 50)
    for a in (0, 120, 240): g += tube([(0, 1.6, 0), (0, 1.9, 1.8), (0, .9, 3.8), (0, .25, 5.4), (0, .9, 6.2), (0, 1.4, 5.7)], [.36, .4, .34, .32, .26, .2], GILT, 5, 9).at(yaw=a)
    for s in (1, -1): g += tube([(0, 8.0, 0), (s * 2.4, 7.4, 0), (s * 4.6, 8.6, 0), (s * 5.2, 10.4, 0), (s * 4.2, 11.0, 0)], [.3, .34, .34, .32, .3], GILT, 5, 10) + tube([(s * 1.0, 9.8, 0), (s * 2.2, 9.0, 0), (s * 3.2, 9.6, 0), (s * 2.6, 10.5, 0)], .22, GILT, 4, 7)
    return g + box(11, .5, 1.6, GILT, .15).at(y=10.7)


# ---------------------------------------------------------------- set pieces
def musicbox():
    """Open music box, 36 x 24, front to +z, 34 high with its lid; m_cyl turns around x."""
    W, D, H = 36., 24., 8.4; g = box(W + 2.4, 1.2, D + 2.4, DARKM, .4) + box(W, 1.2, D, VELVET, .1).at(y=1.1)
    for z in (-D / 2 + .7, D / 2 - .7): g += box(W, H - 1, 1.4, MAHOG, .25).at(0, 1.1, z)
    for x in (-W / 2 + .7, W / 2 - .7): g += box(1.4, H - 1, D - 2.6, MAHOG, .25).at(x, 1.1, 0)
    for s in (-1, 1): g += box(W - 2.6, .5, .5, VELVET, .1).at(0, H - .4, s * (D / 2 - 1.5))
    f = lambda s, t: (s, t, D / 2 + .01)                                                                     # brass inlay on the front, a line and three lozenges
    g += poly(f, [[(-15.5, 2.2), (15.5, 2.2), (15.5, 2.45), (-15.5, 2.45)], [(-15.5, 7.6), (15.5, 7.6), (15.5, 7.85), (-15.5, 7.85)], *[[(x - w, 5), (x, 5 - w * .62), (x + w, 5), (x, 5 + w * .62)] for x, w in ((-10, 1.8), (0, 2.8), (10, 1.8))]], GILT, .03) + poly(f, [[(x - w, 5), (x, 5 - w * .62), (x + w, 5), (x, 5 + w * .62)] for x, w in ((-10, .9), (0, 1.6), (10, .9))], 'gloss:efe5cf', .05)
    g += box(29, .8, 16, 'metal:b98d3a', .2).at(-2.6, 5.4, .6)
    for x in (-15.6, 10.2): g += box(1.6, 5.4, 4.4, GILT, .3).at(x, 6, -2.6) + lathe([(1.1, 0), (1.1, .6), (0, .8)], PALE, 8).at(x + (-.8 if x < 0 else .8), 9.4, -2.6, roll=90 if x < 0 else -90)
    t = [(-12.4, 0)]; n = 22                                                                                 # the comb: one steel plate, cut into teeth
    for i in range(n): x = -12.4 + i * 1.04; L = 6.6 - i * .16; t += [(x + .06, L), (x + .8, L), (x + .84, 1.6), (x + 1.02, 1.6)]
    t += [(-12.4 + n * 1.04, 0)]; g += plate(t, .3, SILVER).flat().at(-1.2, 9.1, 9.2) + box(24.6, 3., 2.6, GILT, .3).at(-1.2, 6.1, 9.4)
    for x in np.linspace(-11.6, 9.2, 5): g += screw(.62, PALE, 7).at(x, 9.2, 9.0)
    g += lathe([(3.5, 1.2), (3.3, 7.0), (3.9, 7.4), (3.9, 8.0), (0, 8.0)], GILT, 14, 40).at(14.0, 0, 1.2)     # the dancer's table
    R, L = 5., 24.; c = lathe([(0, 0), (R + .5, 0), (R + .5, .6), (R, .6), (R, L - .6), (R + .5, L - .6), (R + .5, L), (0, L)], 'metal:d0a445', 24, 35).at(-L / 2, roll=-90); rs = np.random.RandomState(4); V, F = [], []
    for i in range(150):
        x, a = -L / 2 + 1.4 + rs.randint(0, 21) * 1.04, rs.uniform(0, TAU); u = A(0, math.sin(a), math.cos(a)); s = np.cross(u, A(1, 0, 0)); k = len(V); m = A(x, 0, 0) + u * R
        V += [m + A(.17, 0, 0), m + s * .17, m - A(.17, 0, 0), m - s * .17, m + u * .62]; F += [(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4), (k + 3, k, k + 4)]
    p = Part(V, F, 'metal:7d5c22', 20); q = p.V[[f[0] for f in p.F]]; out = np.cross(p.V[p.F[0][1]] - p.V[p.F[0][0]], p.V[p.F[0][2]] - p.V[p.F[0][0]]) @ (p.V[p.F[0][2]] - A(q[0][0], 0, 0))
    if out < 0: p.F = [f[::-1] for f in p.F]
    c += G(p) + gear(5.6, 22, .8, 'metal:dcb868', spokes=0, hub=.4).at(roll=-90).at(L / 2 + .3); g.move('m_cyl', (-2.7, 9.6, -2.6), c.at(-2.7, 9.6, -2.6))
    lid = box(W + .6, 4.6, D + .4, MAHOG, .4).at(y=.0) + box(W - 2, .4, D - 2, VELVET, .15).at(y=-.25)       # opened upwards behind the box; it was built closed, face down
    for x in (-W / 6, W / 6): lid += flatbox(.3, .3, D - 3, 'felt:9d2838').at(x, -.55)
    lid += stitches([(-W / 2 + 2, -.27, -D / 2 + 2), (W / 2 - 2, -.27, -D / 2 + 2), (W / 2 - 2, -.27, D / 2 - 2), (-W / 2 + 2, -.27, D / 2 - 2), (-W / 2 + 2, -.27, -D / 2 + 2)], 'rope:d8b05c', 1.1, .8, .3, (0, -1, 0))
    g += lid.at(z=D / 2).at(0, H + .2, -D / 2, pitch=-104) + rod((W / 2 - 1, H, -D / 2 + 9), (W / 2 - 1, H + 13, -D / 2 - 3.2), .28, GILT, 5)
    g += rod((-W / 2, 5, 4), (-W / 2 - 2.8, 5, 4), .5, GILT, 7) + rod((-W / 2 - 2.6, 5, 4), (-W / 2 - 2.6, 1.6, 6.6), .42, GILT, 6) + lathe([(0, 0), (.8, .3), (.95, 1.6), (.6, 2.8), (0, 3)], WALN, 8, 60).at(-W / 2 - 2.6, 1.6, 6.6, roll=90)
    return g
def dancer(fine=True):
    """Porcelain dancer, spins around y. Hits with r 1.4: her feet stand 1.4 below the origin."""
    s, sk, pink, gold = 'stone:f4ece2', 'stone:f3dccb', 'stone:e58fa4', GILT; g = lathe([(1.0, 0), (1.05, .16), (.55, .26), (0, .3)], gold, 12, 40)
    g += tube([(0, .28, 0), (0, .75, 0), (.03, 1.35, .02), (.05, 2.05, 0)], [.07, .13, .15, .17], sk, 6, 6) + lathe([(.0, .2), (.11, .28), (.10, .62), (.13, .66)], pink, 6)            # on the tip of one foot
    g += tube([(.05, 2.0, 0), (.30, 1.72, -.28), (.42, 1.45, -.55), (.12, 1.32, -.36), (0, 1.30, -.16)], [.17, .16, .12, .10, .06], sk, 5, 9)
    n = 24; w = lambda V: V * (1 + .07 * np.cos(np.arctan2(V[:, 0], V[:, 2]) * 8) * (np.hypot(V[:, 0], V[:, 2]) > .8))[:, None] * A(1, 1, 1) + A(0, .10, 0) * (np.cos(np.arctan2(V[:, 0], V[:, 2]) * 8) * (np.hypot(V[:, 0], V[:, 2]) > .8))[:, None]
    g += lathe([(0, 1.98), (.6, 1.96), (1.38, 1.90), (1.42, 1.98), (.9, 2.12), (.24, 2.24)], pink, n, 60).tf(w) + lathe([(.4, 1.86), (1.12, 1.78), (1.14, 1.84), (.4, 1.98)], s, 16, 60)
    g += lathe([(.24, 2.18), (.19, 2.36), (.25, 2.66), (.23, 2.84), (.09, 2.94), (.08, 3.08)], pink, 9, 70) + lathe([(.235, 2.82), (.09, 2.95), (.08, 3.1)], sk, 9, 70) + ell(.20, .235, .21, sk, 9, 6).at(0, 3.26, .01) + ell(.215, .20, .20, 'gloss:4a2a1a', 8, 5).at(0, 3.33, -.05) + ell(.10, .10, .10, 'gloss:4a2a1a', 6, 4).at(0, 3.55, -.10) + ring(.115, .03, gold, 8, 3).at(0, 3.49, -.09)
    for x in (-1, 1): g += tube([(x * .22, 2.78, 0), (x * .58, 2.95, .05), (x * .62, 3.45, .08), (x * .30, 3.92, .06), (x * .10, 4.02, .06)], [.075, .07, .06, .05, .03], sk, 5, 8)
    return g.at(y=-1.4)
def pearl():
    """Round table let into the road, mother-of-pearl in brass; r 6.7."""
    N = 24; V, F, M = [], [], []; tints = ['stone:e9dfe0', 'stone:cfdcdc', 'stone:efe2cc', 'stone:dccbd6']
    for r0, r1, off in ((.9, 3.0, 0), (3.2, 6.1, 1)):
        for i in range(N // 2 if off == 0 else N): n = N // 2 if off == 0 else N; a, b = (i + .06) * TAU / n, (i + .94) * TAU / n; k = len(V); V += [A(math.sin(q) * r, .035, math.cos(q) * r) for q, r in ((a, r0), (b, r0), (b, r1), (a, r1))]; F.append((k + 3, k + 2, k + 1, k)); M.append(tints[(i * 3 + off) % 4])
    return lathe([(6.7, -.12), (6.7, .05), (6.15, .055), (6.1, .02), (0, .02)], GILT, 30, 30) + lathe([(.85, .02), (.6, .10), (0, .13)], GILT, 10) + G(Part(V, F, M, 20))
def bellarch():
    """Brass gate like a lyre for the swinging bell: opening 17 wide; the bell turns at (0, 15.7, 0). The feet go 8 down."""
    g = G(); h = 15.7
    for s in (1, -1):
        g += lathe([(2.2, -8), (2.2, -7.2), (1.4, -6.6), (.8, -5.6), (.7, -1.0), (1.2, -.6), (1.2, .2), (.75, .6)], GILT, 9, 40).at(s * 11)
        g += tube([(s * 11, .3, 0), (s * 11.8, 4.5, 0), (s * 11.3, 9.5, 0), (s * 9.3, 14.4, 0), (s * 8.6, 17.6, 0), (s * 10.2, 20.6, 0), (s * 12.6, 20.4, 0), (s * 12.7, 18.4, 0), (s * 11.4, 18.1, 0)], [.85, .8, .75, .7, .66, .6, .52, .44, .34], GILT, 7, 22)
        g += tube([(s * 9.2, 14.6, 0), (s * 5, 16.8, 0), (0, 17.6, 0)], [.42, .38, .42], PALE, 6, 7, 'oo') + ell(.8, .8, .8, PALE, 8, 5).at(s * 11.2, 18.5, 0)
    g += rod((-9, 17.7, 0), (9, 17.7, 0), .5, GILT, 7) + rod((0, h, -1.2), (0, h, 1.2), .3, SILVER, 7) + box(1.0, 2.2, 1.6, GILT, .2).at(0, h - .3, 0)
    return g + lathe([(.5, 18), (1.3, 18.6), (.6, 19.4), (.9, 20.0), (0, 21.4)], PALE, 8)
def bellshape(r, h, m, seg=12, inside='metal:7d5c22'):
    """Mouth down, y from 0 (lip) to h."""
    return lathe([(0, h * .8), (r * .5, h * .62), (r * .80, h * .16), (r * .9, .02, m), (r, 0), (r * 1.02, h * .05), (r * .86, h * .20), (r * .68, h * .45), (r * .60, h * .70), (r * .46, h * .87), (r * .18, h * .97), (0, h)], inside, seg, 50)
def bell():
    """The swinging bell, hits with r 1.8; origin in its middle, the arm goes up 14."""
    return bellshape(2.05, 3.7, GILT, 16).at(y=-1.95) + ell(.55, .6, .55, SILVER, 8, 5).at(y=-1.9) + ring(1.62, .09, PALE, 16, 4).at(y=-1.2) + rod((0, 1.7, 0), (0, 14, 0), .17, GILT, 6) + ell(.42, .5, .42, PALE, 7, 5).at(y=2.0) + ell(.34, .5, .34, PALE, 6, 4).at(y=7.5) + box(.5, 1.2, .9, SILVER, .1).at(y=13.4)
def handbell():
    """School bell, standing, 13 high, walnut grip."""
    return bellshape(3.9, 6.6, GILT, 16) + ring(3.72, .16, PALE, 16, 4).at(y=.9) + lathe([(.75, 6.4), (1.0, 6.9), (.6, 7.4, 'wood:7a4526'), (.95, 8.6), (1.2, 10.2), (1.0, 11.8), (.5, 12.8), (0, 13)], GILT, 10, 60)
def glassbell(c='f2f2ee'):
    """Pale, so that a tint can colour it."""
    return bellshape(3.3, 6.4, f'glass:{c}', 12, 'glass:d8d8d2') + lathe([(.7, 6.1), (.5, 6.6), (.32, 7.0), (.5, 7.5), (.3, 7.9)], GILT, 7, 50) + ring(.95, .24, GILT, 10, 4).at(0, 8.9, 0, pitch=90) + ell(.6, .7, .6, GILT, 6, 4).at(y=.7)
def deskbell():
    return lathe([(4.2, 0), (4.4, .4), (4.2, 1.0), (3.2, 1.3), (0, 1.3)], MAHOG, 16, 40) + lathe([(3.5, 1.6), (3.5, 1.9), (3.1, 3.3), (2.0, 4.4), (.6, 4.8), (.5, 5.4), (.8, 5.7), (0, 6.0)], SILVER, 16, 50)
def carillon():
    """Five hanging bells on a frame, 25 wide, 15 high; m_a and m_b swing around x at y = 12.6."""
    g = box(26, 1.2, 6, MAHOG, .3)
    for s in (1, -1): g += lathe([(1.1, 1.1), (.7, 1.9), (.55, 6), (.9, 6.6), (.55, 7.2), (.5, 12), (.9, 12.4), (.9, 13.1), (.4, 13.7), (.7, 14.4), (0, 15.2)], MAHOG, 8, 45).at(s * 11.8)
    g += rod((-11.8, 12.6, 0), (11.8, 12.6, 0), .32, GILT, 7) + tube([(-11.8, 9.5, 0), (-9, 11.8, 0), (-6.5, 12.6, 0)], .2, GILT, 4, 5) + tube([(11.8, 9.5, 0), (9, 11.8, 0), (6.5, 12.6, 0)], .2, GILT, 4, 5); P = {'m_a': G(), 'm_b': G()}
    for i, r in enumerate((2.3, 2.05, 1.8, 1.55, 1.3)): h = r * 1.8; P[('m_a', 'm_b')[i % 2]] += (bellshape(r, h, (GILT, PALE)[i % 2], 10) + rod((0, h, 0), (0, h + 1.6, 0), .2, 'leather:6b3a22', 4) + ell(.26 * r, .3 * r, .26 * r, IRON, 6, 4)).at(-9 + i * 4.5, 12.6 - h - 1.5, 0)
    for k, q in P.items(): g.move(k, (0, 12.6, 0), q)
    return g
def metronome():
    """27 high; m_arm swings around z."""
    s2 = math.sqrt(2); r = lambda w: w * s2 / 2; g = lathe([(r(15), 0), (r(15), 1.6), (r(13.6), 2.4), (r(12.6), 2.6), (r(6.2), 24.4), (r(6.8), 24.7), (r(6.4), 25.4), (r(2), 26.8), (0, 27)], MAHOG, 4, 30, turn=45)
    a = math.degrees(math.atan((12.6 - 6.2) / 2 / 21.8)); f = lambda x, y: (x, 2.6 + y * math.cos(math.radians(a)), 6.32 - y * math.sin(math.radians(a))); n = 11
    g += poly(f, [[(-4.6, 2.2), (4.6, 2.2), (2.45, 20.4), (-2.45, 20.4)]], 'wood:2c1810', .02) + poly(f, [[(-1.5, 3.4), (1.5, 3.4), (1.5, 19.6), (-1.5, 19.6)]], 'metal:d8b45c', .06) + poly(f, [[(-1.2 if i % 2 else -.7, 4.6 + i * 1.35), (1.2 if i % 2 else .7, 4.6 + i * 1.35), (1.2 if i % 2 else .7, 4.78 + i * 1.35), (-1.2 if i % 2 else -.7, 4.78 + i * 1.35)] for i in range(n)], INK, .09)
    for s in (-1, 1): g += poly(f, [[(s * 5.0, 1.8), (s * 4.6, 1.8), (s * 2.4, 20.8), (s * 2.7, 20.8)]], GILT, .08)
    for x in (-6, 6):
        for z in (-6, 6): g += ell(1, .8, 1, GILT, 7, 4).at(x, .1, z)
    g += rod((6.0, 7, 0), (8.6, 7, 0), .4, GILT, 6) + plate([(-1.8, -1), (0, -.4), (1.8, -1), (2.1, .3), (1.2, 1), (0, .4), (-1.2, 1), (-2.1, .3)], .4, GILT, b=.1).at(8.8, 7, 0, yaw=90)
    arm = rod((0, 0, 0), (0, 20, 0), .22, SILVER, 5) + plate([(-1.4, -.9), (1.4, -.9), (1.0, 1.3), (-1.0, 1.3)], .9, GILT, b=.2).at(0, 13.2, .1) + ell(.7, .7, .4, GILT, 8, 4); return g.move('m_arm', (0, 4.6, 7.4), arm.at(0, 4.6, 7.4))
def gramophone():
    """46 high, horn to +z; m_disc turns around y."""
    g = box(30, 1.6, 30, DARKM, .5) + box(27, 9, 27, MAHOG, .4).at(y=1.5) + box(29.5, 1.4, 29.5, DARKM, .5).at(y=10.2)
    for s in (-1, 1): g += poly(lambda x, y, s=s: (s * -x, y, s * 13.5), [[(-11, 3), (11, 3), (11, 3.5), (-11, 3.5)], [(-11, 8.6), (11, 8.6), (11, 9.1), (-11, 9.1)], [(-2.6, 6), (0, 4.4), (2.6, 6), (0, 7.6)]], GILT, .05)
    d = lathe([(0, 0), (11.4, 0), (11.4, .4), (4.2, .45, 'paper:b02c3c'), (0, .47)], 'gloss:1a1716', 24, 40) + lathe([(.5, .4), (.4, 1.2), (0, 1.3)], SILVER, 6)
    for r in (6, 8, 10): d += ring(r, .07, 'gloss:3a3532', 24, 3).at(y=.42)
    g.move('m_disc', (0, 12.1, 1.5), d.at(0, 12.1, 1.5)); n = 32; P = [(1.0, 0), (1.3, 4), (2.0, 9), (3.4, 14), (6.2, 18.5), (10.6, 21.6), (15.8, 23.2), (17.2, 23.0)]; inn = [(16.8, 23.5), (10.4, 22.3), (5.8, 19.2), (2.9, 14.6), (0, 9)]
    def petal(V): a = np.arctan2(V[:, 0], V[:, 2]); q = np.hypot(V[:, 0], V[:, 2]); k = np.clip((q - 2.5) / 14, 0, 1); return V * np.column_stack([1 + .10 * k * np.abs(np.cos(a * 4)), np.ones(len(V)), 1 + .10 * k * np.abs(np.cos(a * 4))]) - np.column_stack([np.zeros(len(V)), k * k * 1.6 * (1 - np.abs(np.cos(a * 4))), np.zeros(len(V))])
    h = lathe([*P[:-1], (17.2, 23.0, 'metal:e0b65a'), *inn], 'metal:c4983d', n, 60).tf(petal); g += h.at(0, 25.5, -7.5, pitch=62)
    g += tube([(0, 11.4, -11), (0, 16, -12.5), (0, 21.5, -12.2), (0, 25.6, -7.4)], [1.5, 1.3, 1.1, 1.05], GILT, 8, 10) + lathe([(2.4, 11.5), (2.2, 12.6), (1.5, 13)], GILT, 10).at(z=-11.2)
    g += tube([(0, 14.8, -11.5), (4, 15.2, -8.5), (7.4, 14.8, -3), (7.6, 13.9, 1.2)], [.7, .6, .5, .5], SILVER, 6, 9) + lathe([(1.3, 0), (1.3, .8), (0, .9)], SILVER, 9).at(7.6, 13.3, 2, roll=80)
    return g + rod((13.5, 6, 2), (17.6, 6, 2), .5, GILT, 6) + rod((17.4, 6, 2), (17.4, 2.2, 4.6), .42, GILT, 6) + lathe([(0, 0), (.9, .4), (.9, 2.6), (0, 3)], WALN, 7, 60).at(17.4, 2.2, 4.6, roll=-90)
def desk():
    """Music desk with an open book, 62 wide, 40 high, leans back; stands behind the keys, front to +z."""
    g = box(64, 1.6, 6, DARKM, .4) + box(64, 1.2, 1.4, MAHOG, .3).at(0, 1.4, 2.6); B = G()
    B += box(58, 2.2, 1.4, MAHOG, .3).at(y=1) + box(58, 2.0, 1.4, MAHOG, .3).at(y=24)
    for x in (-28, 28): B += box(2.2, 23, 1.4, MAHOG, .3).at(x, 2, 0)
    for s in (1, -1):
        surf = lambda u, v, s=s: (s * 14.4 + u, 3.2 + v, 1.0 + 1.9 * math.sin(math.pi * min(1, max(0, (14.4 + s * u - .4) / 28.8)) ** .72)); B += page(surf, 27.6, 34, 6, 1) + score(surf, 27.6, 34, 5, 11 + s, 6, .92, .13, 2.2, 5.2, 1., red=.06)
    B += tube([(0, 3, 1.2), (0, 20, 1.3), (0, 37.4, 1.2)], [(.5, .4)] * 3, 'cloth:7e1b2a', 5) + rod((-13, 3.2, 3.4), (13, 3.2, 3.4), .3, GILT, 5)
    for x in (-13, 13): B += rod((x, 2.6, .5), (x, 5.6, 3.5), .3, GILT, 5)
    return g + B.at(0, 1.6, -.6, pitch=-13)


# ---------------------------------------------------------------- paper, notes, small things
def hill(v=0):
    """A sheet of music that has slid into a hill; the lines run across. 26 wide."""
    if v == 0: C = curve([(17, .1), (10, .5), (5, 5.2), (0, 8.4), (-5, 6.6), (-9, 1.6), (-16, .15)], 24)
    else: C = curve([(16, 4.4), (12, .8), (6, .2), (1, 3.2), (-3, 9.6), (-7.5, 10.4), (-10, 7.4), (-9.2, 4.6)], 24)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); H = float(s[-1]); surf = lambda u, t: (u, float(np.interp(t, s, C[:, 1])) + (t - np.clip(t, 0, H)) * 1e-6, float(np.interp(t, s, C[:, 0])) - (t - np.clip(t, 0, H))); 
    g = page(surf, 26, H, 1, 15) + score(surf, 26, H, 5 if v == 0 else 4, 21 + v, 1, .8, .13, 2, 3, .9, red=.08); return g + (page(lambda u, t: (u * 1.02 + 1.2, .05 + .15 * math.sin(t), 13 - t), 26, 27, 1, 3, AGED).at(yaw=14) if v == 0 else G())
def roll():
    """Rolled-up music with a ribbon, 30 long along x."""
    a = np.linspace(0, 2.2 * TAU, 30); q = 1.6 + a * .13; P = np.stack([np.sin(a) * q, -np.cos(a) * q + 3.4], 1); V = [A(x, y, z) for x in (-15, 15) for z, y in P]; n = len(P); F = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; g = G(Part(V, F, PAPER, 60), Part(V, [f[::-1] for f in F], AGED, 60))
    return g + ring(3.62, .26, 'cloth:b02c3c', 14, 4).at(3, 3.4, 0, roll=90).at() + tube([(3, 6.9, 0), (4.6, 8.6, 1.2), (6, 7.6, 1.4), (3, 6.9, 0), (1.4, 8.7, -1), (0, 7.8, -1.4), (3, 6.9, 0)], (.5, .1), 'cloth:b02c3c', 4, 16)
def note(two=False):
    """Lacquered note on a brass foot, about 10 high, front to +z."""
    m = BLACK; hd = lambda x, y: ell(1.75, 1.2, .8, m, 10, 6).at(x, y, 0, roll=22); g = lathe([(2.6, 0), (2.6, .4), (.5, .9), (.3, 1.2), (.3, 2.2)], GILT, 10, 40)
    if not two: return g + hd(0, 3.2) + rod((1.45, 3.5, 0), (1.45, 10.8, 0), .28, m, 6) + plate([(1.5, 10.8), (1.5, 8.7), (3.1, 7.2), (3.7, 5.6), (3.3, 4.4), (4.4, 5.6), (4.3, 7.4), (2.9, 9.3)], .5, m, b=.12)
    return g + rod((-2.1, 2.2, 0), (2.5, 2.8, 0), .24, GILT, 5) + hd(-2.4, 3.1) + hd(2.6, 3.9) + rod((-.95, 3.4, 0), (-.95, 9.8, 0), .28, m, 6) + rod((4.05, 4.2, 0), (4.05, 10.7, 0), .28, m, 6) + plate([(-1.2, 8.6), (4.3, 9.5), (4.3, 11.0), (-1.2, 10.1)], .55, m, b=.12)
CLEF = [(.1, 4.8), (-.9, 5.8), (-.3, 7.2), (1.7, 7.7), (3.2, 5.9), (2.6, 3.7), (0, 2.8), (-2.3, 3.6), (-3.0, 5.6), (-3.1, 7.7), (-1.6, 10.0), (.9, 12.2), (2.2, 14.6), (1.7, 16.6), (.5, 16.9), (-.4, 15.0), (-.1, 11.5), (.7, 6), (1.2, 1.6), (.3, .1), (-1.4, .3), (-1.7, 1.3)]
CLEFR = [.3, .5, .6, .62, .66, .66, .62, .6, .6, .62, .6, .56, .54, .5, .46, .44, .46, .48, .46, .42, .42, .46]
def clef():
    """Treble clef bent from brass rod, 17 high."""
    return tube([(x, y + 1.6, .14 * math.sin(i * 1.3)) for i, (x, y) in enumerate(CLEF)], CLEFR, GILT, 5, 44, 'rr') + ell(.95, .95, .7, GILT, 7, 4).at(-1.4, 2.9, 0) + lathe([(3.4, 0), (3.4, .5), (1.2, 1.1), (.8, 1.9)], MAHOG, 11, 40)
def mark_c():
    """The clef printed on the paper road, its foot towards the right edge; reads along the road."""
    C = curve([(x, y, r) for (x, y), r in zip(CLEF, CLEFR)], 46); return poly(lambda s, t: (-s, 0, t), [[(a[0] - n[0] * r, a[1] - n[1] * r - 8), (b[0] - m[0] * r, b[1] - m[1] * r - 8), (b[0] + m[0] * r, b[1] + m[1] * r - 8), (a[0] + n[0] * r, a[1] + n[1] * r - 8)] for (a, b, n, m), r in zip(ribbon(C), C[:, 2] * .8)], INK, 0)
def candle(): return lathe([(0, 0), (2.8, 0), (3.1, .4), (2.6, .7), (1.0, .8), (.7, 1.8), (1.2, 2.4), (1.2, 3.4), (.9, 3.5), (0, 3.4)], GILT, 12, 45) + tube([(2.8, .5, 0), (4.4, 1.2, 0), (4.6, 2.4, 0), (3.2, 2.6, 0)], .2, GILT, 4, 7) + wax(.85, 6).at(y=3.2)
def candelabra():
    """Three candles, 27 high."""
    g = lathe([(0, 0), (5.4, 0), (5.6, .6), (4.4, 1.4), (1.6, 2.4), (.9, 4), (.8, 7), (1.6, 8), (1.6, 8.8), (.7, 9.8), (.6, 15), (1.2, 16), (.7, 17), (1.7, 18.2), (1.7, 18.7), (0, 18.6)], GILT, 12, 45) + wax(.85, 6).at(y=18.5)
    for s in (1, -1): g += tube([(0, 11, 0), (s * 3, 9.8, 0), (s * 6.2, 10.6, 0), (s * 7.4, 13.4, 0), (s * 7.4, 15.2, 0)], [.5, .5, .46, .4, .4], GILT, 6, 11) + tube([(s * 2, 10.3, 0), (s * 3.4, 12.2, 0), (s * 2.4, 13.4, 0), (s * 1.5, 12.6, 0)], .24, GILT, 4, 8) + lathe([(.4, 15), (1.7, 16), (1.7, 16.5), (0, 16.4)], GILT, 10, 45).at(s * 7.4) + wax(.85, 5.4).at(s * 7.4, 16.2, 0)
    return g
def weights():
    """Brass weights, one of them lies."""
    w = lambda r, h: lathe([(r, 0), (r * 1.02, .3), (r, h), (r * .7, h + .2), (r * .28, h + .35), (r * .24, h + .8), (r * .5, h + 1.2), (r * .45, h + 1.7), (0, h + 1.9)], GILT, 12, 40); return w(2.6, 4.4) + w(1.9, 3.1).at(5.2, 0, 1.4) + w(1.3, 2.1).at(8.4, 0, .2) + w(1.5, 2.4).at(1.6, 1.4, 5.2, pitch=88, yaw=70)
def lever():
    """Tuning lever: steel star tip, walnut handle; lies along x, 24 long."""
    return rod((-11, 1.3, 0), (2, 1.3, 0), .55, SILVER, 7) + lathe([(1.1, 0), (1.1, 2.8), (.6, 3.2)], SILVER, 8).at(-11, 0, 0) + lathe([(.7, 0), (1.2, .5), (1.3, 4), (1.0, 8), (1.4, 11), (.9, 12.2), (0, 12.5)], MAHOG, 9, 60).at(1.6, 1.4, 0, roll=-90)
def binoculars():
    """Opera glasses, mother-of-pearl and brass, 13 wide."""
    g = G()
    for s in (-1, 1): g += lathe([(0, .6, 'glass:8fb0c4'), (2.4, .6, GILT), (2.9, 0), (3.1, .5), (3.0, 1.4, 'stone:e9dfe0'), (2.2, 7.2, GILT), (1.8, 7.4), (1.8, 8.6), (2.2, 9.2), (2.2, 10.2), (1.6, 10.3), (0, 10)], GILT, 12, 45).at(s * 3.3)
    return (g + box(3.2, .7, 1.4, GILT, .2).at(0, 2.2) + box(3.2, .7, 1.4, GILT, .2).at(0, 7.6) + rod((0, 1.4, 0), (0, 9.4, 0), .5, GILT, 6) + lathe([(1.1, 4.6), (1.1, 6.2)], GILT, 8).at()).at(pitch=74).at(y=3)
def rosin():
    """A cake of rosin on its cloth."""
    return sheet(9, 8, 4, 4, 'cloth:3d5a74', .1, lambda x, z: .35 * abs(math.sin(x * .9 + z * .5))).at(yaw=12) + lathe([(2.9, .3), (3.1, .6), (3.1, 2.0), (2.7, 2.3), (0, 2.3)], 'amber:d8822a', 12, 40) + lathe([(1.5, 2.3), (1.4, 2.5), (0, 2.5)], GILT, 9)
def loge(seed=3):
    """Theatre box with animals, 12 wide, 11 high; front to +z."""
    W, D = 12., 5.; r = np.random.RandomState(seed); g = box(W, 3.2, D, MAHOG, .2) + box(W + .8, .6, .9, GILT, .15).at(0, 3.1, D / 2) + box(W + .5, .5, .6, GILT, .12).at(0, .1, D / 2) + box(W, .4, D, 'felt:5a151f', 0).at(y=3.1)
    for i in range(5): x = (i - 2) * 2.3; g += tube([(x - 1.15, 3.0, D / 2 + .2), (x, 1.9, D / 2 + .45), (x + 1.15, 3.0, D / 2 + .2)], [(.18, .5)] * 3, VELVET, 4, 4) + ell(.26, .26, .26, GILT, 5, 3).at(x - 1.15, 2.9, D / 2 + .3)
    for s in (-1, 1): g += lathe([(.45, 3.2), (.3, 3.8), (.28, 8.6), (.55, 9.1), (.5, 9.6)], GILT, 6, 50).at(s * (W / 2 - .3), 0, D / 2 - .4) + tube([(s * (W / 2 - .3), 9.2, D / 2 - .6), (s * (W / 2 - 1.2), 7, D / 2 - .7), (s * (W / 2 - .5), 5.2, D / 2 - .7), (s * (W / 2 - .6), 3.5, D / 2 - .7)], [(.9, .35), (.75, .35), (.3, .3), (.6, .3)], VELVET, 6, 6)
    g += box(W, 6.6, .4, 'cloth:641522', 0).at(0, 3.1, -D / 2 + .2) + box(W + 1, .8, D + .8, MAHOG, .25).at(0, 9.6) + plate([(-3.4, 0), (3.4, 0), (2, 1.0), (.7, 1.3), (0, 2.1), (-.7, 1.3), (-2, 1.0)], .5, GILT, b=.1).at(0, 10.4, D / 2)
    for i in range(6): x = (i - 2.5) * W / 6.7; g += tube([(x - .85, 9.7, D / 2 + .1), (x, 8.6, D / 2 + .3), (x + .85, 9.7, D / 2 + .1)], [(.12, .5)] * 3, VELVET, 4, 3)
    cs = list(WOOL.values()); r.shuffle(cs); k = 0
    for row, n in ((0, 5), (1, 4)):
        for i in range(n): g += critter(cs[k % len(cs)], ('round', 'long', 'point', 'round', 'frog')[r.randint(5)], seed * 40 + k, r.choice([0, .2, 1, .8])).at((i - (n - 1) / 2) * 2.15 + r.uniform(-.15, .15), 3.4 + row * 1.5, D / 2 - 1.5 - row * 1.5, k=1.36); k += 1
    return g + box(W - .8, 1.5, 1.5, 'felt:5a151f', 0).at(0, 3.4, -D / 2 + 1.1)
def violin():
    """100 long, stands on its lower end, belly to +z; lean it against something."""
    H = [(0, 0), (7, .6), (13, 3.4), (16.6, 9), (17, 15), (14.6, 20.4), (12.2, 23), (13.2, 23.8), (10.4, 27), (9.6, 31), (10.6, 35.4), (12.8, 37.6), (11.8, 38.6), (13.6, 42), (14.0, 47), (12, 53), (7.4, 57.4), (2.6, 58.8)]; q = [(x, y) for x, y in H] + [(-x, y) for x, y in H[:0:-1]]
    v = 'gloss:8a3c18'; g = plate(q, 6.4, v, 'gloss:5f2810', b=1.3) + plate([(x * .84, 29.4 + (y - 29.4) * .86) for x, y in q], 1.2, 'gloss:a04c1e', b=.55).at(z=3.4)
    for s in (-1, 1): g += tube([(s * 5.4, 36.2, 4.1), (s * 6.4, 35.4, 4.1), (s * 6.0, 33, 4.1), (s * 7.4, 28, 4.1), (s * 7.4, 25.6, 4.1), (s * 6.2, 25.4, 4.1)], (.55, .1), INK, 4, 12, up=(0, 0, 1))
    g += box(4.4, 52, 1.6, BLACK, .3).at(0, 41, 5.8, pitch=1.5) + tube([(0, 57, 1.5), (0, 66, 3.4), (0, 90, 4.0), (0, 96, 3)], [(2.4, 2.4), (1.9, 1.5), (1.6, 1.4), (1.5, 1.4)], v, 7, 9) + ell(2.6, 3.0, 2.8, v, 10, 6).at(0, 99, 1.6) + lathe([(1.6, -2.4), (1.6, 2.4)], v, 8).at(0, 99, 1.6, roll=90).at()
    g += plate([(-3.6, 0), (3.6, 0), (3.2, 2), (2.2, 4), (2.4, 5.6), (0, 6.6), (-2.4, 5.6), (-2.2, 4), (-3.2, 2)], .7, MAPLE).at(0, 29.6, 4.0, pitch=90).at() + plate([(-1.3, 3), (1.3, 3), (2.6, 19), (-2.6, 19)], .9, BLACK, b=.2).at(z=6.6) + ell(5, 3.4, 1.6, BLACK, 9, 5).at(-8, 6, 4.6)
    for i in range(4):
        x = (i - 1.5); g += rod((x * 1.0, 18.6, 7.4), (x * 1.0, 29.7, 10.4), .14, SILVER, 3, ends='oo') + rod((x * 1.0, 29.7, 10.4), (x * .7, 92, 5.6), .14, SILVER, 3, ends='oo'); s = 1 if i % 2 else -1; g += rod((-s * 1.2, 92.4 + i * 1.7, 2.6), (s * 4.0, 92.4 + i * 1.7, 2.6), .42, BLACK, 5) + ell(.5, 1.1, 1.1, BLACK, 6, 4).at(s * 4.4, 92.4 + i * 1.7, 2.6)
    return g
def bow():
    """Violin bow, 104 long, stands on its frog."""
    return tube([(0, 0, 0), (0, 30, -.6), (0, 60, -1.0), (0, 90, -.4), (0, 103, .8)], [.62, .55, .5, .45, .4], 'gloss:7a3414', 6, 8) + plate([(0, 0), (3.2, 0), (3.2, 5), (0, 6.4)], 1.3, BLACK, b=.2).at(0, 3, 0, yaw=-90) + plate([(-.6, 1), (.6, 1), (.6, 101), (-.6, 101)], .12, 'paper:efe5cf').at(z=2.9) + rod((0, 101, 3.0), (0, 103.4, .4), .5, IVORY, 5)


# ---------------------------------------------------------------- the piano's big parts and the room
RIM = [(211, 36), (211, -60), (210, -130), (203, -172), (186, -203), (160, -226), (134, -250), (116, -282), (104, -318), (84, -346), (48, -360), (0, -364), (-60, -364), (-128, -364)]; ZERO = (100, -160)
def rimline(n=40): return curve([(x - ZERO[0], z - ZERO[1]) for x, z in RIM], n)
def rim(i, parts=5):
    """A piece of the curved case. All pieces belong at the same place (100, -160): the top is 5 above the ground."""
    C = rimline(); k = len(C) // parts; q = C[i * k:(i + 1) * k + 1]; c = math.sqrt(.5); P = lambda y: [(x, y, z) for x, z in q]
    return tube(P(-6.4), (3 / c, 11 / c), MAHOG, 4, ends='ff', up=(0, 1, 0), sharp=30) + tube(P(4.8), (3.5 / c, .5 / c), DARKM, 4, ends='ff', up=(0, 1, 0), sharp=30) + tube(P(3.4), (3.12 / c, .22 / c), GILT, 4, ends='oo', up=(0, 1, 0), sharp=30)
def cloth():
    """Velvet on the table beside the piano, cut along the case; same place as the rim."""
    C = [(x + 1.5, z - .5) for x, z in rimline(28) if x > -40 and z < 0]; q = [*C, (C[-1][0], -270), (215, -270), (215, C[0][1])]; g = plate([(x, -z) for x, z in q], .3, 'felt:28443f').flat().at(y=.0); E = [(215, C[0][1]), (215, -270), (C[-1][0], -270)]
    for a, b in zip(E, E[1:]):
        L = math.dist(a, b); yaw = -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); g += box(L, 1.4, 1.4, 'rope:d8b05c', .3).at((a[0] + b[0]) / 2, -.8, (a[1] + b[1]) / 2, yaw=yaw) + flatbox(L, 26, .6, 'felt:213a36').at((a[0] + b[0]) / 2, -26, (a[1] + b[1]) / 2, yaw=yaw)
    return g
def ribbon(P):
    """Corners and side directions of a flat band along a line of 2D points."""
    P = np.asarray(P)[:, :2]; d = unit(np.gradient(P, axis=0)); N = np.stack([-d[:, 1], d[:, 0]], 1); return [(P[i], P[i + 1], N[i], N[i + 1]) for i in range(len(P) - 1)]
def lid():
    """Inside of the raised lid: 316 long (z, hinge at x = 0), 178 high; stands upright in the yz plane, looking to +x."""
    q = [(-158, 0), (158, 0), (158, 118), (146, 134), (112, 143), (74, 150), (30, 168), (-20, 178), (-70, 172), (-116, 148), (-150, 112), (-158, 84)]; g = plate(q, 3.4, 'gloss:3a1a12', 'gloss:2c140d', b=.8); p = [(x * .94, 6 + y * .92) for x, y in q]; n = len(p); f = lambda s, t: (s, t, 1.75); T = ears(p[::-1]); r = p[::-1]
    for t in T: g += poly(f, [[r[i] for i in t]], 'wood:5e2f1c', 0)
    F = lambda P, w: [[(a[0] - n[0] * w, a[1] - n[1] * w), (b[0] - m[0] * w, b[1] - m[1] * w), (b[0] + m[0] * w, b[1] + m[1] * w), (a[0] + n[0] * w, a[1] + n[1] * w)] for a, b, n, m in ribbon(P)]
    for s in (1, -1): g += poly(f, F(curve([(s * 3, 62), (s * 15, 66), (s * 19, 82), (s * 12, 98), (s * 15, 112), (s * 25, 116), (s * 24, 108)], 16), 1.5), 'metal:d0a445', .1) + poly(f, F(curve([(s * 34, 70), (s * 44, 88), (s * 42, 108), (s * 30, 124)], 8), .7), 'metal:d0a445', .1) + poly(f, [[(s * (37 + i * 1.6 - (i > 3) * (i - 3) * 3.4), 74 + i * 6.4), (s * (45 + i * 1.6 - (i > 3) * (i - 3) * 3.4), 75 + i * 6.4), (s * (43 + i * 1.6 - (i > 3) * (i - 3) * 3.4), 81 + i * 6.4)] for i in range(7)], 'metal:d0a445', .1)
    g += poly(f, [[(-14, 101), (14, 101), (14, 103.5), (-14, 103.5)], [(-9, 56), (9, 56), (5, 63), (-5, 63)], *[[(x - .3, 62), (x + .3, 62), (x + .3, 101), (x - .3, 101)] for x in (-6, -2, 2, 6)]], 'metal:d0a445', .1)
    for i in range(n): a, b = A(*p[i], 2.0), A(*p[(i + 1) % n], 2.0); g += rod(a, b, .55, GILT, 3, ends='oo')
    for x in (-110, 0, 110): g += box(16, 4, 1.4, GILT, .3).at(x, .4, 1.6)
    return g.at(yaw=90)
def curtain(d=1):
    """Velvet curtain, 70 wide, 230 high, tied back to the side d; front to +z."""
    nx, Y = 26, [0, 34, 66, 88, 100, 122, 160, 200, 230]; K = [.86, .84, .72, .50, .42, .56, .84, .98, 1.0]; V, F = [], []
    for j, y in enumerate(Y):
        for i in range(nx + 1): u = i / nx; x = d * (35 - 70 * u * K[j]); V.append(A(x, y, (3.6 if abs(y - 100) > 14 else 2.) * math.cos(u * 8 * TAU / 2 * 2) * (.6 + .4 * K[j]) + 4))
    W = nx + 1
    for j in range(len(Y) - 1): F += [(j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i)[::-d] for i in range(nx)]
    g = G(Part(V, F, 'felt:7e1b2a', 80)); return g + tube([(d * 37, 104, 2), (d * 24, 97, 11), (d * 5, 101, 5)], 1.5, 'rope:d8b05c', 5, 6) + lathe([(2.2, 78), (2.6, 90), (1.4, 93), (2.2, 97), (0, 100)], 'rope:d8b05c', 8).at(d * 24, 0, 11)
def floorlamp():
    """Standing lamp with a fringed shade, 118 high."""
    g = lathe([(0, 0), (15, 0), (15.5, 2), (12, 4), (4, 6), (1.8, 10), (1.5, 40), (3.2, 43), (1.5, 46), (1.4, 84), (2.6, 87), (0, 90)], GILT, 12, 45); n = 20; w = lambda V: V * np.column_stack([1 + .03 * np.cos(np.arctan2(V[:, 0], V[:, 2]) * 10), np.ones(len(V)), 1 + .03 * np.cos(np.arctan2(V[:, 0], V[:, 2]) * 10)])
    return g + lathe([(0, 88, 'glow:ffd894'), (24, 82.2, 'amber:e8a24c'), (25, 82), (24, 90), (19, 101), (12, 110), (9, 114, GILT), (9.5, 116), (3, 117), (0, 118)], 'glow:ffd894', n, 60).tf(w) + G(*[p for i in range(n) for p in flatbox(3.2, 6.5, .5, ('rope:d8b05c', 'rope:b98a3a')[i % 2]).at(0, 76, 25).at(yaw=i * 360 / n).p])
def armchair():
    """Buttoned velvet chair, 100 wide, 110 high; front to +z."""
    c, w = 'felt:2f5a58', MAHOG; g = box(84, 24, 74, c, 7).at(0, 18, 4) + box(66, 14, 66, 'felt:37696a', 6).at(0, 38, 8) + box(82, 78, 18, c, 8).at(0, 38, -32, pitch=-8) + tube([(-42, 112, -46), (-20, 120, -48), (0, 123, -48), (20, 120, -48), (42, 112, -46)], [4, 4.4, 5, 4.4, 4], w, 7, 10, 'rr')
    for s in (-1, 1): g += box(18, 34, 70, c, 7).at(s * 42, 32, 2) + lathe([(6, 0), (6, 3), (4, 3.4)], w, 9).at(s * 42, 52, 37, pitch=90) + lathe([(2.4, 0), (3.4, 6), (5.6, 18)], w, 8).at(s * 36, 0, 32) + lathe([(2.4, 0), (3.4, 6), (5.6, 18)], w, 8).at(s * 36, 0, -28)
    for j in range(3):
        for i in range(5 - j % 2): g += lathe([(2.2, 0), (0, 1.4)], 'gloss:1f3d3c', 6, 60).at((i - (4 - j % 2) / 2) * 14, 66 + j * 15, -21.2 - (28 + j * 15) * .14, pitch=82)
    return g
def rug():
    """Persian rug, 260 x 180."""
    f = lambda s, t: (s, 0, -t); r = lambda w, h: [(-w, -h), (w, -h), (w, h), (-w, h)]; g = flatbox(260, 1, 180, 'knit:7a2028') + poly(f, [r(120, 80)], 'knit:26344e', 1.05) + poly(f, [r(108, 68)], 'knit:8c2a30', 1.1) + poly(f, [[(62 * math.cos(q) * (1 + .2 * math.cos(4 * q)), 46 * math.sin(q) * (1 + .2 * math.cos(4 * q))) for q in np.arange(24) * TAU / 24]], 'knit:26344e', 1.15) + poly(f, [[(38 * math.cos(q) * (1 + .15 * math.cos(6 * q)), 28 * math.sin(q) * (1 + .15 * math.cos(6 * q))) for q in np.arange(24) * TAU / 24]], 'knit:c79a4a', 1.2) + poly(f, [[(20 * math.cos(q), 15 * math.sin(q)) for q in np.arange(12) * TAU / 12]], 'knit:7a2028', 1.25)
    L = [[(x + 5 * a, z + 5 * b) for a, b in ((0, -1), (1, 0), (0, 1), (-1, 0))] for x in range(-104, 105, 16) for z in (-74, 74)] + [[(x + 5 * a, z + 5 * b) for a, b in ((0, -1), (1, 0), (0, 1), (-1, 0))] for z in range(-58, 59, 16) for x in (-114, 114)]; return g + poly(f, L, 'knit:d2a860', 1.15)
def frame(c='3d5a4a'):
    """Picture in a gilt frame, 60 x 46: hills under a moon."""
    g = G(); W, H = 60, 46
    for y in (0, H - 5): g += box(W, 5, 3, 'metal:b98d3a', 1).at(0, y)
    for x in (-W / 2 + 2.5, W / 2 - 2.5): g += box(5, H, 3, 'metal:b98d3a', 1).at(x)
    f = lambda s, t: (s, t, 0); return g + poly(f, [[(-26, 4), (26, 4), (26, 42), (-26, 42)]], 'paint:5a6684', 0) + poly(f, [[(-26, 4), (26, 4), (26, 18), (12, 24), (-4, 17), (-16, 21), (-26, 16)]], f'paint:{c}', .2) + poly(f, [[(-26, 4), (26, 4), (26, 10), (6, 14), (-26, 9)]], 'paint:2c4034', .4) + poly(f, [[(13 + 3.4 * math.cos(q), 33 + 3.4 * math.sin(q)) for q in np.arange(10) * TAU / 10]], 'paint:f0dfae', .3)
def table():
    """Small round table, top at 64, r 30."""
    g = lathe([(0, 60), (28, 60), (30, 61), (30, 63), (29, 64), (0, 64)], MAHOG, 24, 40) + lathe([(5, 14), (3, 18), (3.4, 34), (6, 40), (3.4, 46), (3, 56), (9, 60)], MAHOG, 10, 50)
    for a in (0, 120, 240): g += tube([(0, 18, 2), (0, 14, 10), (0, 5, 17), (0, 1.6, 24)], [2.6, 2.4, 2, 2.4], MAHOG, 6, 7).at(yaw=a)
    return g + lathe([(20, 64.1), (19.4, 64.5), (0, 64.5)], 'cloth:efe5cf', 16)

MODELS = dict(octave=octave, octave_b=lambda: octave((0, 1)), key=key, post=post, stanchion=stanchion, arrow=lambda: arrow(-1), hammers=hammers, pins=pins, mark_a=lambda: mark(1), mark_b=lambda: mark(2), mark_c=mark_c, banner=banner,
    harp_a=harp_a, harp_b=harp_b, bridge=bridge, cast=cast, bass=bass, fork=fork, stand=stand, musicbox=musicbox, dancer=dancer, pearl=pearl, bellarch=bellarch, bell=bell, handbell=handbell, glassbell=glassbell, deskbell=deskbell, carillon=carillon,
    metronome=metronome, gramophone=gramophone, desk=desk, hill=hill, hill_b=lambda: hill(1), roll=roll, note=note, notes=lambda: note(True), clef=clef, candle=candle, candelabra=candelabra, weights=weights, lever=lever, binoculars=binoculars, rosin=rosin, loge=loge, violin=violin, bow=bow,
    **{f'rim_{i}': (lambda i=i: rim(i)) for i in range(5)}, cloth=cloth, lid=lid, curtain=curtain, floorlamp=floorlamp, armchair=armchair, rug=rug, frame=frame, table=table)
MODELS |= {'post~': post_low, 'pins~': pins_low, 'desk~': desk}  # simple versions made by hand, for phones and for far away; the packer's own desk loses its notes
