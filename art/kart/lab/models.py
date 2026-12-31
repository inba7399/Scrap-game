"""Tinkerer's Lab: a workbench full of half-finished ideas. Copper pipes, big light bulbs, coils, tin cans, tools and one rocket.
Things stand on y = 0 (the bench). What stands over the road has y = 0 on the road, hazards have their middle at the origin."""
import math
import numpy as np
from common import kit as K
from common.kit import *

# --- simple versions -------------------------------------------------------
# Phones and far things use the same functions with LOW set: fewer sides, no bevels, no lettering, small parts left out.
LOW = False
def line(P, tol, keep=()):
    """Numbers of the points that matter for the shape of a line."""
    P = np.asarray(P, float); on = {0, len(P) - 1, *keep}
    def cut(a, b):
        if b - a < 2: return
        d = P[b] - P[a]; q = P[a + 1:b] - P[a]; l = float(d @ d); t = np.clip(q @ d / l, 0, 1) if l > 1e-12 else np.zeros(len(q)); e = np.linalg.norm(q - np.outer(t, d), axis=1); i = int(e.argmax())
        if e[i] > tol: on.add(a + 1 + i); cut(a, a + 1 + i); cut(a + 1 + i, b)
    k = sorted(on)
    for a, b in zip(k, k[1:]): cut(a, b)
    return sorted(on)
size = lambda P: float(np.linalg.norm(np.ptp(np.asarray(P, float), axis=0)))
def lathe(prof, mat, seg=12, sharp=38, **o):
    if LOW:   # The full version throws the shadow: the simple one has to lie around it, not inside, or it gets dark patches. Only steep walls are pushed out.
        q = [p[:2] for p in prof]; k = line(q, size(q) * .055, [i for i, p in enumerate(prof) if len(p) > 2]); out = dict.fromkeys(k, 0.); seg = max(5, min(9, round(seg * .55))); c = 1.015 / math.cos(math.pi / seg)
        for a, b in zip(k, k[1:]):
            if q[b][1] - q[a][1] > abs(q[b][0] - q[a][0]): d = min(.12 * max(q[a][0], q[b][0]), max([0., *(q[i][0] - (q[a][0] + (q[b][0] - q[a][0]) * (q[i][1] - q[a][1]) / (q[b][1] - q[a][1])) for i in range(a + 1, b))])); out[a] = max(out[a], d); out[b] = max(out[b], d)
        prof = [((prof[i][0] + out[i]) * c if prof[i][0] > 1e-6 else 0, *prof[i][1:]) for i in k]
    return K.lathe(prof, mat, seg, sharp, **o)
def tube(pts, r, mat, seg=6, n=None, ends='ff', up=None, closed=False, sharp=60):
    if LOW:
        seg = 3 if seg < 6 and up is None else 4
        if n: n = max(3, round(n * .45))
        elif len(pts) > 2: k = line(pts, size(pts) * .035); pts = [pts[i] for i in k]; r = [r[i] for i in k] if isinstance(r, list) else r
    return K.tube(pts, r, mat, seg, n, ends, up, closed, sharp)
def box(w, h, d, mat, b=.06, top=None): return K.box(w, h, d, mat, 0 if LOW else b, top)
def cyl(r, h, mat, seg=12, r2=None, **o):
    if LOW: seg = max(5, seg // 2); k = 1 / math.cos(math.pi / seg); r, r2 = r * k, r2 and r2 * k
    return K.cyl(r, h, mat, seg, r2, **o)
def ell(rx, ry, rz, mat, seg=10, rings=6, sharp=80): return K.ell(rx, ry, rz, mat, max(5, seg // 2) if LOW else seg, max(3, rings // 2) if LOW else rings, sharp)
def lump(rx, ry, rz, mat, seg=10, rings=6, *o): return K.lump(rx, ry, rz, mat, 5 if LOW else seg, 3 if LOW else rings, *o)
def ring(R, r, mat, seg=16, sec=6, part=1.): return K.ring(R, r, mat, max(8, seg // 2) if LOW else seg, 3 if LOW else sec, part)
def rod(a, b, r, mat, seg=6, r2=None, ends='ff'): return K.rod(a, b, r, mat, max(3, seg // 2) if LOW else seg, r2, ends)
def plate(out, th, mat, side=None, b=0., **o): return K.plate([out[i] for i in line(out, size(out) * .03)] if LOW and len(out) > 6 else out, th, mat, side, 0 if LOW else b, **o)
def gear(R, teeth, th, mat, spokes=5, **o): return K.gear(R, max(7, teeth // 2) if LOW else teeth, th, mat, spokes=min(spokes, 3) if LOW else spokes, **o)
def words(*a, **o): return G() if LOW else K.words(*a, **o)
def sheet(w, d, nx, nz, *a, **o): return K.sheet(w, d, *((max(2, nx // 2), max(2, nz // 2)) if LOW else (nx, nz)), *a, **o)
def simple(fn, small):
    def make():
        global LOW
        LOW = True; g = fn(); LOW = False; lo, hi = g.box(); D = float(np.linalg.norm(hi - lo))
        few = lambda q: [p for p in q.p if len(p.V) and (size(p.V) > D * small or any(m.startswith('glow') and size(p.V) > D * .03 for m in p.M))]
        o = G(*few(g)); o.moving = {n: (c, G(*(few(q) or q.p))) for n, (c, q) in g.moving.items()}; return o
    return make

CU, CUD, BR, ST, DARKST = 'metal:b9683a', 'metal:8f4d2b', 'metal:c89b3c', 'metal:a3a9ad', 'metal:5d6468'
BLUEP, REDP, YELP, CREAMP, BLACK = 'paint:41627c', 'paint:b8352c', 'paint:d9a326', 'paint:e8dcc2', 'paint:2b2a2c'
LIGHT, WARM, SPARK, GLASS = 'glow:ffd48c', 'glow:ff9a3c', 'glow:a9d8ff', 'glass:7d9a99'
MIDW, PALEW, DARKW = 'wood:9a6c3e', 'wood:cda06a', 'wood:5f3f26'


# --- small parts -----------------------------------------------------------
def arc(cx, cy, r, a0, a1, n): return [(cx + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, cy + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]
def flange(r, w=.5, mat=CUD, seg=10): return lathe([(r, 0), (r * 1.45, 0), (r * 1.45, w), (r, w)], mat, seg, 40)
def bolts(R, n, r, mat=BR, y=0.): return G() if LOW else join([lathe([(r, 0), (r * .9, r * .8), (0, r * .9)], mat, 6, 40).at(math.sin(a) * R, y, math.cos(a) * R) for a in np.arange(n) * TAU / n])
def pipe(pts, r, mat=CU, seg=8, n=None, joints=()):
    """A copper pipe through points; joints: numbers of points that get a collar."""
    pts = [A(*p) for p in pts]; g = tube(pts, r, mat, seg, n, 'oo', sharp=70)
    for j in joints: d = unit(pts[min(j + 1, len(pts) - 1)] - pts[max(j - 1, 0)]); g += rod(pts[j] - d * r * .55, pts[j] + d * r * .55, r * 1.4, CUD, seg)
    return g
def gauge(R, needle=40., face='paper:efe6cf'):
    """Looks along +z, middle at the origin."""
    g = lathe([(R * .9, -R * .5), (R * 1.08, -R * .3), (R * 1.08, R * .1), (R * .96, R * .18), (R * .9, R * .04, face), (0, R * .04)], BR, 14, 40).at(pitch=90); z = R * .05
    for i in range(9): g += box(R * .07, R * (.24 if i % 2 == 0 else .14), .02, BLACK if i < 7 else REDP, 0).at(0, R * .60, z).at(roll=120 - i * 30)
    return g + plate([(-R * .06, -R * .18), (R * .06, -R * .18), (0, R * .66)], .05, REDP).at(z=z + .05, roll=needle) + lathe([(R * .11, 0), (0, R * .1)], BR, 8).at(pitch=90, z=z + .05)
def handwheel(R, r, mat=REDP):
    """Valve wheel, lies flat."""
    return ring(R, r, mat, 14, 5) + cyl(r * 2, r * 3, BR, 8).at(y=-r * 1.5) + rod((-R, 0, 0), (R, 0, 0), r * .75, mat, 4).at(yaw=20) + rod((-R, 0, 0), (R, 0, 0), r * .75, mat, 4).at(yaw=110)
def nut(R, h, mat=ST):
    a = np.arange(6) * TAU / 6; o = [A(math.sin(q) * R, 0, math.cos(q) * R) for q in a]; i = [A(math.sin(q) * R * .55, 0, math.cos(q) * R * .55) for q in a]; up = A(0, h, 0)
    return G(Part(o + [p + up for p in o] + [p + up for p in i] + i, [(k + z * 6, (k + 1) % 6 + z * 6, (k + 1) % 6 + (z + 1) * 6, k + (z + 1) * 6) for z in range(3) for k in range(6)], mat, 25))
def bolt(r, L, mat=ST): return lathe([(0, 0), (r * 1.9, 0), (r * 1.9, r * 1.2), (r, r * 1.25), (r, L * .55), (r * 1.12, L * .6), (r * .95, L * .7), (r * 1.12, L * .8), (r * .95, L * .9), (r * .8, L), (0, L)], mat, 6, 30)
def washer(R, mat=BR): return lathe([(R * .5, 0), (R, 0), (R, R * .16), (R * .5, R * .16)], mat, 10, 40)
def bent(g, R, turn=0.):
    """Wraps something flat in the xy plane around an upright cylinder of radius R, its middle in front (+z)."""
    return g.tf(lambda V: np.column_stack([np.sin(V[:, 0] / R + turn) * (R + V[:, 2]), V[:, 1], np.cos(V[:, 0] / R + turn) * (R + V[:, 2])]))
def ink(text, h, mat, w=.16, lift=.05):
    """Letters that are only painted on: two triangles for a stroke, front +z."""
    if LOW: return G()
    g = words(text, h, mat, lift * 2, w)
    for p in g.p:
        k = [i for i, q in enumerate(p.F) if np.cross(p.V[q[1]] - p.V[q[0]], p.V[q[2]] - p.V[q[0]])[2] > 0 and np.ptp(p.V[list(q)][:, 2]) < 1e-6]; p.F, p.M = [p.F[i] for i in k], [p.M[i] for i in k]
    return g
def tag(w, h, mat, n=5, lift=.05):
    """A paper label that can be bent, middle at the origin, front +z."""
    X = np.linspace(-w / 2, w / 2, n + 1); return G(Part([A(x, y, lift) for y in (-h / 2, h / 2) for x in X], [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], mat))
def bulb_glass(R, mat=LIGHT, seg=12):
    """Hangs down: the screw base ends at y = 0."""
    return lathe([(0, -R * 3.0), (R * .55, -R * 2.86), (R * .92, -R * 2.35), (R, -R * 1.9), (R * .86, -R * 1.35), (R * .52, -R * .85), (R * .40, -R * .6, 'metal:b7a27a'), (R * .44, -R * .5), (R * .38, -R * .42), (R * .44, -R * .32), (R * .38, -R * .24), (R * .42, -R * .14), (R * .3, 0), (0, 0)], mat, seg, 60)
def coilwire(r, h, mat=CU, n=9, seg=14, y=0.):
    """Copper wire wound close, as ridges."""
    if LOW: return lathe([(r * .94, y), (r * .94, y + h)], mat, seg, 80)
    p = [(r * .86, y)]
    for i in range(n): p += [(r, y + (i + .5) * h / n), (r * .9, y + (i + 1) * h / n)]
    return lathe(p + [(r * .86, y + h)], mat, seg, 80)


# --- hazards ---------------------------------------------------------------
def horseshoe(R, w, d, leg, tip, mat=REDP):
    """Magnet in the xy plane, poles down, middle of the bow at the origin."""
    f = lambda P, m: tube([A(x, y, 0) for x, y in P], (w / 2 * 1.4, d / 2 * 1.4), m, 4, up=(0, 0, 1), sharp=35); return f([(-R, -leg), *arc(0, 0, R, 180, 0, 10), (R, -leg)], mat) + f([(-R, -leg), (-R, -leg - tip)], ST) + f([(R, -leg), (R, -leg - tip)], ST)
def magnet():
    """Hits with r 1.8, hangs 15 below its pivot, swings along z."""
    g = horseshoe(1.25, .95, 1.1, .5, .75).at(y=.35) + box(.7, .5, 1.3, BR, .06).at(0, 2.0, 0) + ring(.42, .13, BR, 8, 4).at(y=2.8, pitch=90); return g.at(yaw=90) + rod((0, 3.1, 0), (0, 15.2, 0), .12, 'rope:d8c39a', 5)
def marble():
    """Hits with r 1.5."""
    n = 8; M = [f'glass:{c}' for c in ('2f7fb0', '2f7fb0', 'e9f1ee', '3fa38e', 'f0c24a', '2f7fb0', 'e9f1ee', '2f7fb0', '2f7fb0')]; g = lathe([(math.sin(math.pi * i / n) * 1.5, -math.cos(math.pi * i / n) * 1.5, M[i]) for i in range(n + 1)], M[0], 10, 90)
    def twist(V): a = V[:, 1] * .7; return np.column_stack([V[:, 0] * np.cos(a) + V[:, 2] * np.sin(a), V[:, 1], V[:, 2] * np.cos(a) - V[:, 0] * np.sin(a)])
    return g.tf(twist).at(roll=35, pitch=20)
def hutch():
    """Marbles roll out of it over the road (+z) and into the one on the other side. y = 0 is the road, it goes 4 down."""
    W, H, D = 6.4, 5.2, 8.; q = [(-W / 2, -4), (-1.95, -4), *arc(0, 1.5, 1.95, 180, 0, 8), (1.95, -4), (W / 2, -4), (W / 2, H - 1.4), (0, H + .6), (-W / 2, H - 1.4)]
    g = plate(q, .5, PALEW, MIDW).at(z=-.25) + plate([(-W / 2 + .3, -4), (W / 2 - .3, -4), (W / 2 - .3, 3.6), (0, 5.4), (-W / 2 + .3, 3.6)], .3, 'paint:17120f').at(z=-.5) + box(W - .1, 7.6, D - .6, MIDW, 0).at(0, -4, -D / 2 - .3)
    for s in (-1, 1): g += box(4.1, .35, D + .8, 'wood:7a4a2a', .06).at(s * 1.72, 4.55, -D / 2 + .3, roll=-s * 31.5)
    for i in range(7): a = math.radians(180 - i * 30); g += plate([(-.52, 0), (.52, 0), (.62, .7), (-.62, .7)], .12, REDP if i % 2 == 0 else CREAMP).at(math.cos(a) * 2.0, 1.5 + math.sin(a) * 2.0, .1, roll=math.degrees(a) - 90)
    return g + words('!', .9, REDP, .12, .24).at(0, 4.3, .06)


# --- the road and what stands over it --------------------------------------
def post(): return lathe([(.34, -.6), (.34, 1.35), (.46, 1.38), (.46, 1.66), (.3, 1.7), (.3, 1.95), (0, 2.12)], CU, 6, 45)
def tunnel():
    """A piece of a huge copper pipe, 30 long, free inside: 17.4 wide, 10 high. The bench is 4.4 below the road."""
    a = np.radians(np.linspace(0, 180, 17)); sec = lambda rx, ry: np.stack([np.cos(a) * rx, np.sin(a) * ry], 1); P0, P1 = sec(8.9, 10.1), sec(9.4, 10.7); lo, hi = 3, 13; g = G()
    for z0, z1 in ((-14.4, -.6), (.6, 14.4)):                                                 # the closed roof between two of the ribs
        n = hi - lo + 1
        for P, s in ((P0, 1), (P1, -1)): g += G(Part([A(x, y, z) for z in (z0, z1) for x, y in P[lo:hi + 1]], [(i, i + 1, i + 1 + n, i + n)[::s] for i in range(n - 1)], CU if s < 0 else 'aged:8c5a3c', 60))
        for k in (lo, hi): g += G(Part([A(*P0[k], z0), A(*P1[k], z0), A(*P1[k], z1), A(*P0[k], z1)], [(0, 1, 2, 3) if k == lo else (3, 2, 1, 0)], CUD))
    Q = np.vstack([[[9.3, -4.4]], sec(9.3, 10.6), [[-9.3, -4.4]]])
    for z in (-14.6, 0, 14.6):
        g += tube([A(x, y, z) for x, y in Q], (.85, .75) if z else (.6, .5), CUD if z else BR, 4, up=(0, 0, 1), sharp=40)
        if z: g += join([lathe([(.3, 0), (.24, .22), (0, .26)], BR, 5, 50).at(P1[i][0], P1[i][1], z + math.copysign(.5, z), pitch=math.copysign(90, z)) for i in range(1, 16, 3)])
    for s in (-1, 1): g += pipe([(s * 9.3, 3.4, -14.6), (s * 9.3, 3.4, 14.6)], .42, BR, 6) + pipe([(s * 9.3, .2, -14.6), (s * 9.3, .2, 14.6)], .42, CU, 6)
    for z in (-9.6, -4.8, 4.8, 9.6): g += bulb_glass(.55, LIGHT, 7).at(0, 10.0, z)
    return g.vary(.10, 7, 3) + handwheel(2.0, .24).at(11.0, 6.8, -7, roll=-60) + rod((8.9, 5.6, -7), (11.0, 6.8, -7), .3, BR, 6) + gauge(1.8, 30).at(6.9, 10.2, 15.6)
def bulbgate():
    """Copper gate over the road with one big bulb; free inside 16 wide, 5.4 high. The feet go 3.4 below the road."""
    g = pipe([(8.7, -3.4, 0), (8.7, 7.2, 0), (8.2, 9.6, 0), (6.4, 11.0, 0), (0, 11.5, 0), (-6.4, 11.0, 0), (-8.2, 9.6, 0), (-8.7, 7.2, 0), (-8.7, -3.4, 0)], .42, CU, 7, joints=(1, 3, 5, 7))
    for s in (-1, 1): g += rod((s * 8.7, -.9, 0), (s * 6.2, -.9, 0), .3, CUD, 5) + ring(.75, .16, REDP, 8, 4).at(s * 9.6, 4.6, 0, roll=90) + rod((s * 8.7, 4.6, 0), (s * 9.6, 4.6, 0), .14, BR, 4)
    g += lathe([(0, .2), (1.2, .2), (1.35, -.2), (1.2, -1.1), (.95, -1.1), (0, -.9)], DARKST, 10, 40).at(y=11.0) + bulb_glass(1.55, LIGHT, 12).at(y=10.4)
    for y, r in ((6.9, 1.66), (8.0, 1.52)): g += lathe([(r, 0), (r + .1, .12), (r, .24)], BR, 12, 60).at(y=y)
    for i in range(4): a = i * TAU / 4 + .4; g += tube([A(math.sin(a) * r, y, math.cos(a) * r) for r, y in ((1.0, 10.1), (1.45, 8.6), (1.72, 7.1), (1.0, 5.7), (0, 5.45))], .08, BR, 3, 7)
    return g
def ruler():
    """Scale on the wooden ruler, 5 along the road and 6 wide."""
    V, F = [], []
    for i in range(10):
        for s in (-1, 1): l = 1.3 if i == 0 else .95 if i == 5 else .55; x0, x1 = sorted((s * 2.85, s * (2.85 - l))); z = -2.5 + i * .5; k = len(V); V += [A(x0, .05, z - .05), A(x0, .05, z + .05), A(x1, .05, z + .05), A(x1, .05, z - .05)]; F.append((k, k + 1, k + 2, k + 3))
    return G(Part(V, F, 'paint:3a2a1c'))
def number(n): return words(str(n), 1.15, 'paint:3a2a1c', .05, .15).at(y=-.57).flat().at(y=.03, yaw=180)


# --- big things ------------------------------------------------------------
def boiler():
    """Pressure boiler, 33 high with its chimney."""
    g = lathe([(6.5, 3), (8.6, 4.2), (9, 5.4), (9, 18.5), (8.4, 20.6), (6.6, 22.4), (3.8, 23.5), (2.4, 23.7), (2.4, 25), (0, 25)], CU, 18, 40) + bolts(8.9, 9, .36, CUD, 18.9)
    for y in (5.6, 11.4, 17.2): g += lathe([(9.05, y), (9.35, y + .15), (9.35, y + 1.05), (9.05, y + 1.2)], BR, 18, 40)
    for i in range(4): a = i * TAU / 4 + .78; g += rod((math.sin(a) * 6.4, 5, math.cos(a) * 6.4), (math.sin(a) * 9, 0, math.cos(a) * 9), .95, IRON, 6, .7) + cyl(1.5, .5, IRON, 8).at(math.sin(a) * 9, 0, math.cos(a) * 9)
    g += (plate(arc(0, 0, 2.7, 0, 360, 14)[:-1], .7, IRON).at(z=9.0) + plate(arc(0, 0, 2.1, 0, 360, 12)[:-1], .1, WARM).at(z=9.38) + join([box(4.1, .36, .3, IRON, 0).at(0, y, 9.5) for y in (-1.5, -.6, .3, 1.2)])).at(y=8.7, z=.75 if LOW else 0)
    for R, n, a, y in ((2.5, 60, -22, 15.4), (1.7, -30, 20, 15.0), (2.2, 10, -107, 15.0), (2.2, 80, 107, 15.0), (2.2, 40, 180, 15.0)): g += gauge(R, n).at(z=9.7).at(y=y, yaw=a)
    g += pipe([(0, 24.5, 0), (0, 29, 0), (.4, 31.4, 0), (2.2, 32.6, 0), (6.5, 32.8, 0), (10, 32.4, 0), (11.6, 30.6, 0), (11.8, 27, 0), (11.8, 0, 0)], 1.15, CU, 8, joints=(1, 4, 7)) + lathe([(1.1, 23.2), (1.9, 23.6), (1.9, 24.8), (1.1, 25)], BR, 10, 40)
    g += pipe([(-7, 20, 3), (-10.5, 21, 4), (-12, 18.6, 4.4), (-12, 0, 4.4)], .8, CU, 7, joints=(2,)) + handwheel(2.1, .26).at(-13.8, 11.2, 4.4, roll=90) + rod((-12, 11.2, 4.4), (-13.9, 11.2, 4.4), .35, BR, 6) + handwheel(1.7, .22, YELP).at(6, 28, 0) + rod((6, 28, 0), (6, 33, 0), .28, BR, 5)
    return g.vary(.08, 6, 1)
def crane():
    """Stands on the bench, turned so that +z points at the hook: its end hangs at (0, 31.6, 60.5)."""
    g = box(17, 2.4, 17, DARKW, .3) + box(12, 2.2, 12, MIDW, .25).at(y=2.4)
    for x in (-1, 1): g += plate([(-5.4, 0), (5.4, 0), (3.4, 25), (0, 27.4), (-3.4, 25)], 1.1, PALEW, MIDW, b=.12).at(yaw=90).at(x * 3.6, 4.6, 0).vary(.12, 5, x + 2)
    for y in (11.6, 17.6, 23.6): g += rod((-4.6, y, 0), (4.6, y, 0), .6, BR, 6)
    g += gear(5.2, 14, .9, BR, spokes=4).at(4.5, 12.2, 0, roll=-90) + gear(2.6, 9, .9, CU, spokes=4, tooth=.18).at(4.5, 19.2, 1.8, roll=-90) + gear(4.2, 12, .8, ST, spokes=3).at(-4.4, 14.4, 0, roll=90)
    a, b = A(0, 26.8, -14), A(0, 32.6, 60.5); L = float(np.linalg.norm(b - a)); t = dict(x=0, y=26.8, z=-14, pitch=-math.degrees(math.asin((b - a)[1] / L)))                     # the arm is built along z and then tipped up
    for x in (-1, 1): g += box(.95, 2.3, L, PALEW, .1).at(x * 2.1, -1.15, L / 2).at(**t).vary(.12, 9, 4 + x)
    g += join([box(4.0, .7, 1.0, MIDW, 0).at(0, -.2, 17 + i * 9.4).at(**t) for i in range(7)]) + join([box(5.3, .1, 2.0, REDP if i % 2 == 0 else CREAMP, 0).at(0, 1.18, L - 17 + i * 2.05).at(**t) for i in range(8)])
    g += box(6.4, 6, 6, IRON, .4).at(0, -4.6, 2.6).at(**t); w = lathe([(1.0, -.7), (2.0, -.7), (1.6, -.2), (1.6, .2), (2.0, .7), (1.0, .7), (0, .7)], ST, 10, 40).at(roll=90); g += w.at(0, 32.0, 60.5) + w.at(0, 30.2, 34) + rod((-2.4, 32, 60.5), (2.4, 32, 60.5), .4, BR, 6)
    g += tube([A(0, 33.6, 60.5), A(0, 32.0, 34), A(0, 24.6, 0)], .14, 'rope:d8c39a', 4) + lathe([(1.7, -2.2), (1.7, 2.2), (0, 2.2)], 'rope:c9a877', 10, 40).at(0, 23.6, 0, roll=90)
    k = ring(1.7, .42, YELP, 10, 5).at(pitch=90); g += rod((-4, 23.6, 0), (-8.6, 23.6, 0), .6, BR, 7) + (k.at(y=1.9) + k.at(y=-1.9) + box(1, 1.4, .9, YELP, .1).at(y=-.7)).at(-9, 23.6, 0, yaw=90)
    return g + words('7', 3, REDP, .14).at(yaw=90).at(4.22, 6.4, -3.0) + words('7', 3, REDP, .14).at(yaw=-90).at(-4.22, 6.4, -3.0)
def vice():
    """Bench vice, 21 high, jaws open along x."""
    m, d = BLUEP, 'paint:33505f'; g = box(17, 1.6, 15, d, .4) + lathe([(6.2, 1.4), (6.2, 3), (5, 3.8), (4.6, 7.4), (5.4, 8.6), (0, 8.6)], m, 14, 40) + join([lathe([(1.1, 0), (.9, .6), (0, .7)], ST, 6, 40).at(x * 7, 1.6, z * 6) for x in (-1, 1) for z in (-1, 1)])
    g += plate([(-3.4, 8.4), (-8.8, 8.4), (-9.2, 12), (-7.2, 15.6), (-6.8, 20.4), (-3.4, 20.8)], 13.5, m, m, b=.5) + plate([(3.4, 8.4), (9.9, 8.4), (10.2, 12), (8.0, 15.6), (7.6, 20.4), (3.4, 20.8)], 13.5, m, m, b=.5) + box(.9, 4.6, 14.2, ST, .1).at(-3.0, 16.4, 0) + box(.9, 4.6, 14.2, ST, .1).at(3.0, 16.4, 0) + box(11, 3.2, 5.4, d, .2).at(0, 8.6, 0)
    g += rod((8, 11.6, 0), (19, 11.6, 0), 1.5, ST, 10) + lathe([(1.5, 0), (2.5, .4), (2.5, 2.6), (1.5, 3), (0, 3)], ST, 10, 40).at(19, 11.6, 0, roll=-90) + rod((20.6, 5.4, -1.5), (20.6, 17.8, 1.5), .62, ST, 7) + ell(1.1, 1.1, 1.1, ST, 7, 5).at(20.6, 5.2, -1.55) + ell(1.1, 1.1, 1.1, ST, 7, 5).at(20.6, 18, 1.55)
    # What it holds: a piece of oak with a half finished cut.
    return (g + box(5.0, 10, 9, PALEW, .15).at(0, 15.4, 0).vary(.14, 3, 4) + box(5.05, 3.4, .35, 'wood:3a2616', 0).at(0, 22.05, 1.2)).vary(.06, 8, 2)
def motor():
    """Electric motor from the school days: two coils, an iron bow, a rotor that turns around z (m_rotor)."""
    g = box(30, 2, 18, MIDW, .35).vary(.14, 6, 1) + plate([(-10.5, 0), *arc(0, 9.0, 10.5, 180, 0, 12), (10.5, 0), (7.4, 0), *arc(0, 9.0, 7.4, 0, 180, 12), (-7.4, 0)], 5.2, 'paint:7c2f2b', DARKST, b=.25).at(y=2)
    for s in (-1, 1): g += coilwire(4.0, 7.0, CU, 6, 12).at(s * 8.9, 3.0, 0) + join([lathe([(3, 0), (4.6, 0), (4.6, .6), (3, .6)], BLACK, 14, 40).at(s * 8.9, y, 0) for y in (2.5, 9.9)]) + box(1.3, 11.6, 1.8, BR, .12).at(0, 2, s * 7.4) + lathe([(0, -.9), (1.4, -.9), (1.4, .9), (0, .9)], BR, 10, 40).at(0, 12.6, s * 7.4, pitch=90)
    r = rod((0, 0, -10.5), (0, 0, 10.5), .5, ST, 7) + cyl(1.5, 2.2, CU, 10).at(0, 0, 4.4, pitch=90) + lathe([(0, 0), (3.2, 0), (2.7, .5), (2.7, 1.1), (3.2, 1.6), (0, 1.6)], YELP, 14, 40).at(0, 0, 9.0, pitch=90)
    for q in (0, 120, 240): r += plate([(-1.1, 1), (1.1, 1), (1.5, 5.2), (1.0, 5.9), (-1.0, 5.9), (-1.5, 5.2)], 4.6, DARKST).at(roll=q) + lathe([(1.7, 1.4), (2.5, 1.8), (2.5, 4.2), (1.7, 4.6)], CU, 8, 60).at(k=(1, 1, 1.3), roll=q)
    g.move('m_rotor', (0, 12.6, 0), r.at(y=12.6))
    for s, c in ((-1, 'b8352c'), (1, '2f5d8a')): g += cyl(1.0, 2.2, f'paint:{c}', 8).at(s * 12.4, 2, 7) + tube([A(s * 12.4, 4, 7), A(s * 13.6, 7, 5), A(s * 11, 5.2, 3), A(s * 9, 3.2, 2.6)], .22, f'rubber:{c}', 4, 8)
    return g
def tesla():
    """The big coil, 42 high. m_spark: the lightning, turn and hide it."""
    g = lathe([(0, 0), (13, 0), (13, 1.6), (12.2, 2), (0, 2)], DARKW, 18, 40).vary(.1, 5, 1) + join([cyl(.7, 3.2, 'stone:e6dfd0', 7).at(math.sin(a) * 9.6, 2, math.cos(a) * 9.6) for a in np.arange(6) * TAU / 6]) + join([ring(r, .42, CU, 20, 5).at(y=5.0 + (11 - r) * .25) for r in (7.4, 8.8, 10.2)])
    g += lathe([(4.6, 2), (4.6, 4.2), (3.5, 4.6), (0, 4.6)], BLACK, 14, 40) + coilwire(3.35, 23, 'metal:c27443', 12, 12, 4.6) + lathe([(3.3, 27.6), (4.2, 27.8), (4.2, 28.8), (1.2, 29.2), (1.2, 32), (0, 32)], BLACK, 14, 40)
    g += ring(5.6, 2.3, ST, 20, 8).at(y=33.8) + lathe([(0, 33), (5, 33), (5, 34.6), (0, 34.8)], ST, 14, 60) + rod((0, 34, 0), (0, 39.4, 0), .5, BR, 7) + ell(1.7, 1.7, 1.7, BR, 10, 7).at(y=40.6)
    rs = np.random.RandomState(4); s = G()
    for k in range(4):
        a = k * TAU / 4 + rs.uniform(-.4, .4); p = [A(math.sin(a) * 7.4, 0, math.cos(a) * 7.4)] + [A(math.sin(a) * (8.6 + i * 1.9), -1.2 * i + rs.uniform(-1.5, 1.8), math.cos(a) * (8.6 + i * 1.9)) + rs.uniform(-1, 1, 3) for i in range(5)]; s += tube(p, [.26, .22, .2, .16, .12, .04], SPARK, 3, ends='oo', sharp=80)
    g.move('m_spark', (0, 33.8, 0), s.at(y=33.8)); return g + box(5, 6, 3.4, BLACK, .2).at(0, 2, 13.6) + gauge(1.5, 20).at(0, 5.6, 15.5) + rod((-1.4, 2.9, 15.3), (-1.4, 2.9, 16.4), .5, REDP, 7) + rod((1.4, 2.9, 15.3), (1.4, 2.9, 16.4), .5, YELP, 7)
def rocket():
    """Half thermos flask, half funnel: the greatest plan on this bench. 46 high."""
    g = lathe([(2.6, 7.5), (5.0, 8.5), (6.4, 11, CREAMP), (6.9, 16), (6.9, 25, REDP), (6.8, 27.4, CREAMP), (6.3, 31, CU), (6.6, 31.3), (6.4, 32), (3.2, 39.2), (1.0, 43), (.8, 45.4), (0, 45.8)], ST, 18, 50) + lathe([(1.4, 8.6), (3.4, 6.2), (3.0, 6.2), (1.2, 8.4)], IRON, 12, 40) + bolts(6.5, 12, .24, BR, 31.6)
    p = lathe([(2.5, 0), (2.7, .5), (2.1, .8), (1.9, .4, LIGHT), (0, .5)], BR, 14, 40).at(pitch=90); o = .85 if LOW else 0; g += p.at(0, 22, 6.6 + o) + p.at(k=.62).at(0, 14.6, 6.5 + o) + bent(ink('A1', 2.8, BLUEP), 6.95, 1.35).at(y=17) + bent(ink('A1', 2.8, BLUEP), 6.95, -1.35).at(y=17)
    fin = plate([(5.2, 11), (6.6, 19), (11.6, 9), (12.2, 0), (10.6, 0), (9.6, 5.6)], .7, REDP, CREAMP, b=.12); g += join([fin.at(yaw=q) for q in (45, 135, 225, 315)])
    for q in (98, 278):                                                                       # ladders of matchsticks
        l = join([rod((x, 0, 12), (x * .8, 24, 7.3), .28, 'wood:e2c08c', 4) + ell(.5, .6, .5, REDP, 6, 4).at(x * .8, 24.3, 7.3) for x in (-1.3, 1.3)])
        for i in range(8): f = (i + .6) / 8.6; l += rod((-1.4, 24 * f, 12 - 4.7 * f), (1.4, 24 * f, 12 - 4.7 * f), .18, 'wood:e2c08c', 4)
        g += l.at(yaw=q)
    for i, (x, z, r) in enumerate(((5, 5, 2.6), (-5.6, 3.4, 3.0), (1.2, -6.4, 2.7), (-3, 7.4, 1.9), (7.8, -2.2, 2.0))): g += lump(r, r * .8, r, 'cotton:efe9dc', 7, 5, .14, 2.2, i).at(x, r * .55, z)
    return g.vary(.05, 7, 5)
def bigmagnet():
    """Stands on its back, everything of iron sticks to its poles. 22 high."""
    g = horseshoe(7.2, 5, 5, 6, 3.4).at(0, 11.4, 0, roll=180) + join([box(6, 3, 8, DARKW, .2).at(x) for x in (-5.6, 5.6)]); rs = np.random.RandomState(3)
    for i in range(12):
        s = rs.choice([-1, 1]); a = rs.uniform(0, TAU); q = [lambda: nut(1.2, .8), lambda: bolt(.4, 3.4), lambda: washer(1.3, ST), lambda: nut(.9, .6, BR)][i % 4]()
        g += q.at(s * 7.2 + math.sin(a) * 3.1, 19.6 + rs.uniform(-2.6, 1.0), math.cos(a) * 3.1, yaw=rs.uniform(0, 360), pitch=rs.uniform(-70, 70), roll=rs.uniform(-70, 70))
    return g + join([nut(1.6, 1.2).at(x + .4, 20.7, .6, yaw=20) + bolt(.6, 4.6).at(x - 1.2, 20.7, -.8, roll=20) for x in (-7.2, 7.2)])


# --- cans, jars, glass -----------------------------------------------------
def can(R, H, label, art, seg=16):
    """A tin with a paper label; its picture looks along +z."""
    return lathe([(0, .3), (R * .9, .3), (R * .96, 0), (R * 1.02, .15), (R * 1.02, .5), (R * .98, .7), (R * .98, H * .1), (R * .965, H * .13, 'paper:' + label), (R * .965, H * .87, ST), (R * .98, H * .9), (R * .98, H - .7), (R * 1.03, H - .5), (R * 1.03, H - .1), (R * .96, H), (R * .92, H - .35), (0, H - .35)], ST, seg, 35) + bent(art, R * .97)
def can_a(): return can(6.4, 10, 'b23c30', ell(2.7, 2.7, .10, 'paper:f0e4c6', 12, 6).at(y=5) + ell(1.9, 1.75, .20, 'paper:c8402f', 10, 6).at(y=4.7) + plate([(-1.3, 6.3), (0, 5.9), (1.3, 6.3), (.5, 6.5), (.1, 7.2), (-.5, 6.5)], .5, 'paper:4f7a3a') + join([ink('SOUP', 1.7, 'paper:f0e4c6').at(x, 4.2, 0) for x in (8.8, -8.8)]))
def can_b(): return can(6.4, 10, '3e6d62', join([tag(9, 3.6, 'paper:efe2bd', 6).at(x, 5, 0) + ink('NAILS', 1.8, 'paper:33453f', lift=.12).at(x, 4.1, 0) for x in (0, 19.5)]))
def can_c(): return can(6.4, 10, 'd3a13a', join([join([ell(.95, 1.5, .16, 'paper:7c4a26', 7, 4).at(k + x, y, 0, roll=q) for x, y, q in ((-1.6, 4.2, 30), (.4, 5.4, -20), (1.9, 3.9, 60))]) + ink('BEANS', 1.7, 'paper:7c2f22').at(k + 9.6, 4.1, 0) for k in (0, -19.5)]))
def jar(kind, cap, fill, seed):
    """Glass jar of small iron things, 11 high."""
    g = lathe([(0, 0), (3.6, 0), (4.1, .5, fill), (4.1, 5.4, 'glass:86a3a1'), (4.1, 7.8), (3.5, 8.8), (3.4, 9.2, cap), (3.8, 9.3), (3.8, 10.8), (3.5, 11.1), (0, 11.1)], GLASS, 14, 40); rs = np.random.RandomState(seed)
    for i in range(9):
        if LOW and i % 3: continue
        a = .75 + (i + rs.uniform(-.2, .2)) * (TAU - 1.5) / 8; q = lathe([(0, 0), (.6, 0), (.6, .4), (.3, .42), (.3, 2.3), (0, 2.3)], ST, 5, 30).at(y=-1.1) if kind == 0 else nut(.85, .4, BR).at(pitch=90) if i % 2 else washer(.9, CU).at(pitch=90); g += q.at(roll=rs.uniform(0, 180)).at(z=4.0).at(y=(1.6, 3.9, 2.7)[i % 3] + rs.uniform(-.4, .4), yaw=math.degrees(a))
    return g + bent(tag(3.8, 2.6, 'paper:efe2bd', 3), 5.0 if LOW else 4.12).at(y=3.3) + bent(ink('M4' if kind == 0 else 'M6', 1.4, BLACK, lift=.12), 4.12).at(y=2.6)
def flask(c):
    """Round flask with a glowing brew on a ring stand; 17 high."""
    g = box(8, .8, 6, IRON, .15) + rod((-3.2, .6, -1.6), (-3.2, 15, -1.6), .32, ST, 6) + rod((-3.2, 6.0, -1.6), (-1.6, 6.0, -.8), .24, ST, 5) + ring(1.9, .22, ST, 12, 4).at(y=6.0) + lathe([(0, 0), (1.7, .25), (3.0, 1.6), (3.4, 3.2, 'glass:86a5a4'), (3.0, 4.9), (1.7, 6.1), (1.1, 7.2), (1.0, 10.4), (1.35, 10.8), (1.1, 10.9), (0, 10.6)], f'amber:{c}', 14, 60).at(y=5.2) + cyl(1.0, 1.2, 'cork:b98a54', 8, .85).at(y=15.9)
    return g + lathe([(0, .7), (1.5, .8), (1.7, 1.4), (1.2, 2.6), (.6, 3.0), (0, 3.0)], BR, 10, 50) + lathe([(.4, 3.0), (.55, 3.6), (.2, 4.6), (0, 5.0)], 'glow:7fc4ff', 6, 80)
def valve():
    """A radio valve: glass, glowing wire, black foot; 8 high."""
    return lathe([(0, 0), (2.0, 0), (2.1, .4), (2.1, 2.0, 'metal:8d8f93'), (1.8, 2.1, 'amber:f2a24a'), (1.8, 3.0), (2.1, 4.4, 'glass:8e9fa0'), (2.0, 5.6), (1.2, 6.8), (.45, 7.2), (.3, 7.9), (0, 8)], BLACK, 12, 50) + join([tube([A(0, 2.4, 1.86), A(0, 3.6, 2.02), A(0, 5.0, 2.1)], .16, WARM, 3).at(yaw=q) for q in range(0, 360, 60)])
def valves(): return box(11, .7, 10, PALEW, .1) + valve().at(-2, .7, -2) + valve().at(2.8, .7, -.6, k=.8) + valve().at(-.6, .7, 2.6, k=.62)
def tubes():
    """Glass tubes with coloured light in a wooden rack, 9 high."""
    g = box(13, .8, 4, MIDW, .1) + box(13, .5, 3.4, MIDW, .08).at(y=5.2) + join([box(.7, 5.4, 3.4, MIDW, .08).at(x, .4, 0) for x in (-6.1, 6.1)])
    return g + join([lathe([(0, 1.0), (.8, 1.4), (.9, 2.2), (.9, 4.4 + (i * 7) % 3, 'glass:8daaa8'), (.9, 8.6), (1.1, 9.0), (0, 8.8)], f'amber:{c}', 8, 60).at(-4.4 + i * 2.2) for i, c in enumerate(('4fd0b0', 'f08a3c', 'c65a9a', '6fb6f0', 'e8c64a'))])


# --- tools and small things ------------------------------------------------
def hammer():
    """Lies along z, 36 long."""
    g = tube([(0, 1.2, -9), (0, 1.2, 4), (0, 1.2, 15)], [(1.3, 1.0), (.9, .8), (1.1, .9)], 'wood:b9763c', 8, 6, up=(0, 1, 0)) + tube([(0, 1.2, -18.1), (0, 1.2, -9)], [(1.62, 1.2), (1.42, 1.1)], 'rubber:2f3a44', 8, up=(0, 1, 0))
    return (g + tube([(-6.8, 1.3, 15), (-5.4, 1.3, 15), (-4.4, 1.3, 15), (0, 1.3, 15), (3, 1.3, 15.2), (6.6, 1.0, 16.6), (8.4, .6, 18.4)], [(1.7, 1.5), (1.75, 1.5), (1.2, 1.1), (1.5, 1.3), (1.4, 1.1), (1.1, .7), (.9, .15)], DARKST, 8, up=(0, 1, 0), sharp=40)).at(y=.3)
def wrench(L=32, mat=ST):
    w = L * .055; c = L * .40; head = [(w * 1.9, -L * .05), (w * 2.5, L * .03), (w * 2.1, L * .11), (w, L * .12), (w, L * .02), (-w * .8, L * .02), (-w * .8, L * .12), (-w * 1.9, L * .11), (-w * 2.4, L * .03), (-w * 1.8, -L * .05)]
    return plate([(-w, -L * .34), (w, -L * .34), (w * .9, L * .30), *[(x, y + c) for x, y in head], (-w * .9, L * .30)], 1.3, mat, mat, b=.22).flat().at(y=.7, yaw=180) + lathe([(w * 1.3, 0), (w * 2.3, 0), (w * 2.3, 1.7), (w * 1.3, 1.7)], mat, 12, 40).at(0, 0, -c)
def pliers():
    g = cyl(1.3, 2.2, DARKST, 10).at(0, 0, 1.6)
    for s in (-1, 1): g += tube([A(s * 4.0, 1, -13), A(s * 4.2, 1, -7), A(s * 2.4, 1, -1), A(s * .4, 1, 1.6)], [(1.1, .8), (1.15, .85), (1.0, .75), (1.0, .7)], 'rubber:b8352c', 7, 7, 'rf', up=(0, 1, 0)) + plate([(s * .1, 0), (s * 2.4, .8), (s * 2.3, 4.4), (s * .9, 9.4), (s * .1, 9.6)], 1.5, ST, ST, b=.2).at(pitch=90).at(0, 1, .8)
    return g
def saw():
    n = 22; g = plate([(-12, 0), *[(-12 + 38 * i / n, (0 if i % 2 == 0 else .9) + 2.4 * i / n) for i in range(1, n + 1)], (26, 5.4), (-12, 9.4)], .3, ST).flat().at(y=.9)
    return g + plate([(-24, 2.0), (-21, -.6), (-12, -.4), (-10.4, 5), (-12, 9.8), (-21.6, 11.4), (-24, 9), (-21.4, 7.6), (-15.6, 7.0), (-15.4, 3.2), (-21.0, 2.6)], 1.7, 'wood:9c5a30', 'wood:c98a50', b=.2).flat().at(y=.9) + join([rivet(.6).at(x, 1.7, -z) for x, z in ((-13.4, 2.4), (-13.2, 7.8))])
def driver(c): return lathe([(0, 0), (1.5, .3), (1.7, 1.2), (1.5, 2.4), (1.8, 4.6), (1.7, 8.4), (1.0, 9.8), (1.0, 10.6, ST), (.5, 10.8), (.5, 25), (.9, 26.6), (.12, 28.4), (0, 28.4)], f'gloss:{c}', 9, 40).at(pitch=90).at(0, 1.6, -14)
def gclamp():
    """A screw clamp, 30 high, stands."""
    return plate([(-1.2, 0), (12, 0), (12.6, 1), (12.6, 3), (3.4, 3.6), (2.6, 5), (2.6, 21), (3.4, 22.6), (11, 23), (11.4, 26), (-1.2, 26), (-2.2, 24), (-2.2, 2)], 2.2, 'paint:3f5f74', b=.3).at(-5) + rod((5, 5, 0), (5, 29.5, 0), .8, ST, 8) + lathe([(0, 0), (1.9, 0), (1.9, 1.1), (.8, 1.4)], ST, 10, 40).at(5, 3.8, 0) + rod((1.2, 29, 0), (8.8, 29, 0), .4, ST, 6) + cyl(1.6, 3.2, 'paint:3f5f74', 10).at(5, 22.6, 0)
def pot():
    """Brushes and pencils in a tin, 20 high."""
    g = can(4.6, 9, '6a7f86', ink('OLD', 1.7, 'paper:efe2bd').at(0, 3.7, 0), 12); rs = np.random.RandomState(5)
    for i, (c, k) in enumerate((('b8352c', 0), ('d9a326', 1), ('2f7f8a', 0), ('6a8f4a', 1), ('c86a3a', 0))):
        a = i * TAU / 5 + .3; r = A(math.sin(a), 0, math.cos(a)); p0, p1 = r * 1.6 + A(0, 7.5, 0), r * 4.6 + A(0, 17 + rs.uniform(-2, 1.5), 0); d = unit(p1 - p0); g += rod(p0, p1, .42, f'paint:{c}', 5)
        g += (rod(p1, p1 + d * 1.4, .55, ST, 6) + tube([p1 + d * 1.4, p1 + d * 2.6, p1 + d * 4.2], [.55, .75, .12], 'fur:7a5836', 6)) if k == 0 else tube([p1, p1 + d * 1.5], [.42, .06], 'wood:e0bd8a', 5)
    return g
def wirespool(c, k='rubber'):
    e = 'wood:cda06a'; return lathe([(0, 0), (4.2, 0), (4.2, .8, e), (2.4, .8, f'{k}:{c}'), (3.3, 1.2), (3.1, 1.9), (3.35, 2.5), (3.1, 3.2), (3.35, 3.8), (3.1, 4.5), (3.3, 5.0), (2.4, 5.4, e), (4.2, 5.4), (4.2, 6.2), (1.2, 6.2, 'wood:4a2f1a'), (0, 6.0)], e, 14, 45) + tube([(3.2, 1, 0), (4.8, .4, 1.6), (6.4, .3, .6), (8.4, .3, 2.0)], .24, f'{k}:{c}', 4, 6)
def wire(c, seed):
    """A loose cable on the bench, about 26 long, with a plug."""
    p = [A(math.sin(i * 1.25 + seed) * (3 + i * .3), .32 + (.55 if i in (3, 6) else 0), -11 + i * 2.8) for i in range(9)]; q = p[-1]; return tube(p, .34, f'rubber:{c}', 5, 22, 'ro', sharp=80) + box(2.0, 1.4, 3.0, BLACK, .25).at(q[0], 0, q[2] + 1.6) + join([rod(q + A(x, .4, 3), q + A(x, .4, 4.6), .2, BR, 5) for x in (-.5, .5)])
def switch():
    """Knife switch on a porcelain base, 11 high, the lever half open."""
    g = box(9, 1.4, 14, 'stone:e2dccd', .3) + join([lathe([(.8, 0), (.7, .5), (0, .6)], BR, 6).at(x, 1.4, z) for x in (-3.4, 3.4) for z in (-5.8, 5.8)]) + rod((-2.6, 8.2, 2.2), (2.6, 8.2, 2.2), .5, BLACK, 6) + lathe([(.6, 0), (1.0, .6), (.9, 3), (0, 3.4)], 'gloss:b8352c', 8, 60).at(0, 8.2, 2.2, pitch=35)
    return g + join([box(.9, 2.6, 1.6, CU, .08).at(x, 1.4, -3.6) + box(.9, 2.6, 1.6, CU, .08).at(x, 1.4, 3.6) + rod((x, 3.2, -3.6), (x, 8.2, 2.2), .42, CU, 4) for x in (-2, 2)])
def gaugepost():
    """A gauge on a pipe with a tap, 13 high; looks along +z."""
    return pipe([(0, 0, 0), (0, 8.6, 0)], .7, CU, 8) + flange(.7) + flange(.7).at(y=4.0) + gauge(2.7, -20).at(0, 10.6, .4) + rod((0, 3, 0), (0, 3, 2.2), .4, CU, 6) + handwheel(1.3, .2).at(0, 3, 2.6, pitch=90)
def elbow():
    """A stray piece of pipework: up, over and down again, 16 high and 16 wide."""
    return pipe([(-7, 0, 0), (-7, 9.4, 0), (-6.4, 11.8, 0), (-4.2, 12.6, 0), (3.6, 12.6, 0), (6.4, 11.8, 0), (7, 9.4, 0), (7, 0, 0)], 1.25, CU, 8, joints=(1, 3, 4, 6)) + flange(1.25, .6).at(-7) + flange(1.25, .6).at(7) + handwheel(2.2, .28).at(0, 16.0, 0) + rod((0, 12.6, 0), (0, 16.2, 0), .4, BR, 6) + lathe([(1.3, 0), (1.8, .3), (1.8, 1.5), (1.3, 1.8)], BR, 8, 40).at(0, 12.9, 0) + gauge(1.7, 50).at(-7, 6, 1.9)
def key():
    """A wind-up key that stands in the bench, 13 high."""
    r = ring(2.6, .75, YELP, 12, 6).at(pitch=90); return rod((0, -.5, 0), (0, 7, 0), .85, BR, 8) + lathe([(1.0, 0), (1.5, .3), (1.5, 1.4), (1.0, 1.7)], BR, 10, 40) + r.at(2.7, 9.6, 0) + r.at(-2.7, 9.6, 0) + box(2.6, 3.4, 1.5, YELP, .2).at(0, 6.8, 0)
def battery():
    """Lies on its side along x, 21 long."""
    return lathe([(0, 0), (5, 0), (5.2, .4), (5.2, 13, 'paint:c4703a'), (5.2, 19.2, ST), (4.6, 19.8), (1.8, 20), (1.8, 21.2), (0, 21.3)], 'paint:2f3236', 16, 40).at(roll=-90).at(-10.5, 5.2, 0) + bent(ink('9000', 2.4, CREAMP, lift=.26).at(y=-1.2).at(roll=90), 5.2).at(yaw=0).at(0, 0, 0, roll=-90).at(-3.5, 5.2, 0) + bent(box(2.6, .8, .12, CREAMP, 0).at(y=-.4) + box(.8, 2.6, .12, CREAMP, 0).at(y=-1.3), 5.2).at(roll=-90).at(6, 5.2, 0)
def scope():
    """An old measuring set with a green wave on its round screen, 18 high; looks along +z."""
    g = box(22, 15, 15, 'paint:5f7378', .5).at(y=1) + box(20.4, 13.4, .5, 'paint:39464a', .1).at(0, 1.8, 7.5) + join([cyl(.8, 1.2, 'rubber:2a2a2c', 7).at(x, 0, z) for x in (-9, 9) for z in (-6, 6)]) + lathe([(5.0, 0), (5.4, .5), (4.6, 1.0), (4.3, .5, 'glass:17382f'), (0, .6)], ST, 18, 40).at(pitch=90).at(-4.4, 8.9, 7.7)
    g += tube([A(q - 4.4, 8.9 + math.sin(q * 2.2) * 1.9 * math.exp(-abs(q) * .12), 8.5) for q in np.linspace(-3.6, 3.6, 13)], .17, 'glow:7dffb0', 3, sharp=80) + join([box(.06, 7.4, .06, 'paint:3f7a68', 0).at(-4.4 + i * 1.7, 5.2, 8.34) for i in (-1, 0, 1)])
    for px, py, r, c in ((4.2, 12.2, 1.2, REDP), (8.0, 12.2, 1.2, BLACK), (4.2, 8.4, .9, BLACK), (8.0, 8.4, .9, REDP)): g += lathe([(r, 0), (r * .85, .9), (0, 1)], c, 9, 40).at(pitch=90).at(px, py, 8)
    return g + join([lathe([(.45, 0), (0, .5)], c, 6, 70).at(pitch=90).at(3 + i * 2, 4.4, 8) for i, c in enumerate(('glow:ff5a3c', 'glow:ffd48c', 'glow:7dffb0', 'glow:ffd48c'))]) + tube([A(-7, 16, 0), A(-6.6, 18.4, 0), A(6.6, 18.4, 0), A(7, 16, 0)], .5, 'leather:4a3022', 5)
def blueprint(rocket_):
    """A plan on blue paper, 44 x 30, with curled corners: a kart from the side, or the rocket."""
    h = lambda x, z: .15 + 7.8 * max(0, abs(x) / 22 + abs(z) / 15 - 1.45) ** 1.6; g = sheet(44, 30, 10, 6, 'paper:2f5c94', .06, h); V, F = [], []
    def line(a, b, w=.13):
        a, b = A(*a), A(*b); d = unit(b - a); n = A(-d[1], d[0]) * w; k = len(V); V.extend([A(x, h(x, y) + .1, -y) for x, y in (a - n, a + n, b + n, b - n)]); F.append((k, k + 3, k + 2, k + 1))
    def P(*q, close=False):
        for i in range(len(q) if close else len(q) - 1): line(q[i], q[(i + 1) % len(q)])
    def C(x, y, r, n=14): P(*arc(x, y, r, 0, 360, n)[:-1], close=True)
    P((-20, -13), (20, -13), (20, 13), (-20, 13), close=True); P((8, -13), (8, -8), (20, -8))
    for i, y in enumerate((-9.4, -10.6, -11.8)): line((9.4, y), (18 - i * 2, y), .1)
    if not rocket_:
        for x, y, r, n in ((-9, -2, 4, 14), (-9, -2, 1.4, 8), (9, -2.6, 3.4, 14), (9, -2.6, 1.2, 8), (-6.6, 8.6, 2, 10)): C(x, y, r, n)
        P((-13.4, -1), (-14, 4), (-7, 5.4), (-4.6, 3), (3, 3.2), (13, 1.4), (13.4, -2.4)); P((-5, -3.4), (5.4, -3.6)); P((-3.4, 3.2), (-1.6, 7), (.6, 7)); P((-15, -8.4), (6, -8.4)); P((-15, -7.6), (-15, -9.2)); P((6, -7.6), (6, -9.2))
    else:
        P((-4, -9), (-4.4, 0), (-3.6, 5), (0, 11), (3.6, 5), (4.4, 0), (4, -9), close=True); C(0, 2, 1.7, 10); P((-4.2, -3), (-8, -9), (-4, -7)); P((4.2, -3), (7.6, -9), (4, -7)); C(-13, 5, 3.2, 12); P((-15.4, 2), (-10.6, 8)); P((0, 13), (0, -12))
        for y in (9, 6.6, 4.2): line((10, y), (17, y))
    return g + G(Part(V, F, 'paper:e4edf4'))
def barrier():
    """Red and white boards on two legs, 9 wide, 4.6 high."""
    g = join([rod((x, 0, .1), (x, 4.6, 0), .34, MIDW, 5) + rod((x, 0, -1.8), (x, 3.4, -.1), .28, MIDW, 5) for x in (-3.4, 3.4)])
    for y in (1.5, 3.2): g += box(9, 1.25, .34, CREAMP, .05).at(0, y, .5, roll=.8) + join([plate([(x - .9, 0), (x + .2, 0), (x + .8, 1.2), (x - .3, 1.2)], .06, REDP).at(0, y + .02, .70) for x in (-3.4, -1.1, 1.2, 3.5)])
    return g
def bits(seed):
    """A handful of nuts, bolts and washers."""
    rs = np.random.RandomState(seed); g = G()
    for i in range(7):
        if LOW and i in (1, 3, 6): rs.uniform(size=9); continue
        a, r = i * 2.4 + rs.uniform(-.4, .4), 1.0 + i * .38; k = (i + seed) % 4; q = nut(rs.uniform(.9, 1.4), .8, ST if i % 2 else BR) if k == 0 else lathe([(0, 0), (.85, 0), (.85, .5), (.42, .52), (.42, 3.2), (0, 3.2)], ST, 6, 30).at(pitch=90).at(0, .8, 0) if k == 1 else washer(rs.uniform(.9, 1.5), CU if i % 2 else ST) if k == 2 else gear(1.7, 8, .4, BR, spokes=0, hub=.35, tooth=.22, hole=False); g += q.at(math.sin(a) * r, .02 + .05 * i, math.cos(a) * r, yaw=rs.uniform(0, 360))
    return g
def toolbox():
    """Red tin box, open, with two trays; 26 high."""
    m, d = 'paint:a5382e', 'paint:6f2420'; g = box(44, 13, 20, m, .5) + box(41, .4, 17, d, 0).at(y=13) + join([box(5, 3, .5, ST, .1).at(x, 9, 10.2) for x in (-13, 13)])
    for s in (-1, 1): g += box(42, 4, 9, m, .2).at(0, 18, s * 13.4) + box(39, .3, 7, 'aged:55504a', 0).at(0, 22, s * 13.4) + join([rod((x, 11, s * 6), (x, 19, s * 12), .5, ST, 4) for x in (-19, 19)]) + join([box(w, 2.0, 2.2, c, .1).at(x, 22, s * 13.4, yaw=q) for x, w, c, q in ((-13, 9, YELP, 12), (0, 7, ST, -14), (12, 10, BLUEP, 6))])
    return g + tube([A(-19, 13, 0), A(-18, 26, 0), A(18, 26, 0), A(19, 13, 0)], .9, ST, 6)
def pendant():
    """A lamp that hangs from far above; y = 0 is the lower edge of its shade."""
    return lathe([(1.0, 4.6), (1.5, 4.4), (2.2, 3.4), (5.2, 1.0), (5.6, 0), (5.35, 0, 'paint:f3e6c8'), (4.9, 1.0), (2.0, 3.1), (1.0, 3.9)], 'paint:33584e', 16, 40) + ell(1.7, 1.9, 1.7, LIGHT, 9, 6).at(y=1.3) + lathe([(1.0, 4.4), (.9, 5.8), (.4, 6.4), (0, 6.5)], BR, 8, 40) + rod((0, 6, 0), (0, 90, 0), .16, 'rubber:2a2624', 3, ends='oo')
def blocks():
    """Bricks of wood that carry something, 5 x 14 x 5."""
    return join([box(4.6, 2.7, 4.6, ('wood:a65f3c', 'wood:b98a54', 'wood:94502f')[i % 3], .15).at((i % 2) * .2, i * 2.75, 0, yaw=(i * 37) % 9 - 4).vary(.1, 2, i) for i in range(5)])


MODELS = dict(magnet=magnet, marble=marble, hutch=hutch, post=post, tunnel=tunnel, bulbgate=bulbgate, ruler=ruler, **{f'no_{i}': (lambda i=i: number(i)) for i in range(1, 6)}, boiler=boiler, crane=crane, vice=vice, motor=motor, tesla=tesla, rocket=rocket, bigmagnet=bigmagnet,
    can_a=can_a, can_b=can_b, can_c=can_c, jar_a=lambda: jar(0, 'metal:b7a27a', 'metal:7d8488', 1), jar_b=lambda: jar(1, REDP, 'metal:a5803a', 2), flask_a=lambda: flask('3fd0b8'), flask_b=lambda: flask('f0703c'), valves=valves, tubes=tubes,
    hammer=hammer, wrench=wrench, pliers=pliers, saw=saw, driver=lambda: driver('c2572e'), driver_b=lambda: driver('2f7f8a'), gclamp=gclamp, pot=pot, spool_a=lambda: wirespool('b8352c'), spool_b=lambda: wirespool('c0703c', 'metal'), wire_a=lambda: wire('b8352c', 1), wire_b=lambda: wire('2f5d8a', 2), switch=switch, gauge=gaugepost, elbow=elbow, key=key,
    battery=battery, scope=scope, plan_a=lambda: blueprint(False), plan_b=lambda: blueprint(True), barrier=barrier, bits_a=lambda: bits(1), nut=lambda: nut(3.4, 2.8), bolt=lambda: bolt(1.5, 12).at(pitch=90).at(0, 2.5, -5), wheel=lambda: gear(9., 18, 1.4, IRON, spokes=5, tooth=.09), wheel_b=lambda: gear(6., 18, 1.4, BR, spokes=5, tooth=.09), toolbox=toolbox, blocks=blocks, pendant=pendant)
EXACT = {'post', 'nut', 'ruler', 'magnet', 'marble', 'hutch', 'bolt', 'blocks', *(f'no_{i}' for i in range(1, 6))}
MODELS |= {f'{k}~': simple(f, .10 if k in ('tunnel', 'crane') else .13) for k, f in list(MODELS.items()) if k not in EXACT}
