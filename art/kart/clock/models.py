"""Clockmaker's Workbench: an open tool chest of brass, oak and blue steel. Gears lie flat around y; the hazards hang below their pivot."""
import math
import numpy as np
from common.kit import *

GOLD, PALE, BLUE, FACE, INK, RUBY, AMBER = 'metal:c9993f', 'metal:d9b464', 'metal:4c5f86', 'paper:efe4cb', 'paint:2d2622', 'glass:c22f3a', 'amber:f0a030'
DARKW, MIDW = 'wood:5a3820', 'wood:7d5130'

def cog(R, teeth, th, mat, spokes=4, rim=.72, hub=.24, hole=.10, cheap=False):
    """A cheap gear for heaps: pointed teeth, no underside."""
    teeth = less(teeth, .55, 6); spokes = less(spokes, .5, min(spokes, 1))
    n = teeth * 2; a = np.arange(n) * TAU / n; o = np.where(np.arange(n) % 2 == 0, R, R * (1 - 1.9 / teeth)); P = lambda r, y: np.stack([np.sin(a) * r, np.full(n, float(y)), np.cos(a) * r], 1); I = np.full(n, R * rim)
    V = np.concatenate([P(o, 0), P(o, th), P(I, th), P(I, 0)]); F = [(i + z * n, (i + 1) % n + z * n, (i + 1) % n + (z + 1) * n, i + (z + 1) * n) for z in range(2 if cheap else 3) for i in range(n)]; g = G(Part(V, F, mat, 35))
    if cheap:
        for i in range(spokes): g += box(R * .16, th * .7, R * rim * 2, mat, 0).at(0, th * .1, 0, yaw=i * 180 / spokes)
        return g + lathe([(R * hub, 0), (R * hub, th * 1.2), (0, th * 1.3)], mat, 6)
    g += lathe([(R * hub, 0), (R * hub, th * 1.15), (R * hole, th * 1.3), (R * hole, th * .8, IRON), (0, th * .8)], mat, 8)
    for i in range(spokes): L = R * rim - R * hub * .8; g += box(R * .14, th * .7, L, mat, 0).at(0, th * .1, R * hub * .8 + L / 2).at(yaw=i * 360 / spokes)
    return g
def axle(r, h, mat=STEEL): return lathe([(r * 1.5, 0), (r * 1.5, .5), (r, .7), (r, h - .4), (r * .5, h)], mat, 8, 40)
def geared(R, teeth, th, mat, spokes, h):
    """A big wheel on its axle; turn the whole node. y = 0 is the ground, the wheel lies h above it."""
    return gear(R, teeth, th, mat, spokes=spokes, rim=.78, tooth=1.7 / teeth + .03).at(y=h) + axle(R * .09, h + th + 1.2)

def dial(R, hands=(1.8, 10.2), romans=True, rim=GOLD, face=FACE, moving=False, thick=.12):
    """A clock face that looks along +z, middle at the origin."""
    t = R * thick; g = lathe([(R * 1.02, -t), (R * 1.10, -t * .4), (R * 1.10, t * .5), (R * 1.04, t * 1.1), (R * .97, t * .9), (R * .95, t * .2, face), (0, t * .2)], rim, 28, 40).at(pitch=90); z = t * .2 + R * .006; N = 'XII I II III IIII V VI VII VIII IX X XI'.split()
    for i in range(12):
        a = i * TAU / 12; c, s = math.cos(a), math.sin(a)
        if romans: g += words(N[i], R * .20, INK, R * .008, .15).at(y=-R * .10).at(0, R * .73, z).at(roll=-math.degrees(a))
        else: g += box(R * .05, R * (.20 if i % 3 == 0 else .12), R * .012, INK, 0).at(0, R * .68, z).at(roll=-math.degrees(a))
        g += box(R * .02, R * .05, R * .01, INK, 0).at(0, R * .87, z).at(roll=-math.degrees(a))
    g += ring(R * .92, R * .006, INK, 28, 3).at(pitch=90).at(z=z); H = [spade(R * .52, R * .16), spade(R * .80, R * .11)]
    for k, h in enumerate(H):
        q = h.at(z=z + R * (.03 + .025 * k))
        if moving: g.move(('m_hour', 'm_min')[k], (0, 0, 0), q)
        else: g += q.at(roll=-hands[k] * 30)
    return g + lathe([(R * .05, 0), (R * .05, R * .06), (0, R * .08)], rim, 10).at(z=z, pitch=90)
def spade(L, w, mat=BLUE, th=None):
    """A clock hand along +y from the origin, in the xy plane."""
    th = th or L * .02; q = [(-w * .13, -L * .16), (w * .13, -L * .16), (w * .16, L * .52), (w * .5, L * .64), (w * .34, L * .76), (w * .10, L * .82), (0, L), (-w * .10, L * .82), (-w * .34, L * .76), (-w * .5, L * .64), (-w * .16, L * .52)]; return plate(q, th, mat)

# --- hazards ---------------------------------------------------------------
def pendulum():
    """Hits with r 2.1. The disc shows its face to the drivers (x), it swings along z; 18 up to the pivot."""
    d = lathe([(0, -.62), (1.5, -.5), (2.2, -.12), (2.3, 0), (2.2, .12), (1.5, .5), (.95, .56), (.9, .66, 'gloss:b8352c'), (.35, .74), (0, .76)], GOLD, 22, 30); e = lathe([(.9, .56), (.9, .72, 'gloss:b8352c'), (.3, .78), (0, .8)], GOLD, 14, 30)
    g = d.at(roll=90) + e.at(roll=-90) + ring(1.85, .09, PALE, 20, 4).at(roll=90).at(x=.42) + ring(1.85, .09, PALE, 20, 4).at(roll=90).at(x=-.42)
    return g + rod((0, 2.1, 0), (0, 18, 0), .16, GOLD, 6) + lathe([(.0, 2.0), (.42, 2.2), (.42, 3.0), (.2, 3.4)], PALE, 10) + lathe([(.2, 9.8), (.5, 10.1), (.2, 10.4)], PALE, 8) + box(.5, 1.1, .9, STEEL, .06).at(y=17.2)
def plumb():
    """Hits with r 1.4; a brass plumb bob on a cord, 12 up."""
    return lathe([(0, -1.75), (.25, -1.3), (1.05, .1), (1.2, .7), (1.05, 1.0), (.5, 1.15), (.42, 1.6), (.2, 1.75)], GOLD, 14, 35) + lathe([(1.24, .45), (1.24, .75)], PALE, 14).at() + lathe([(0, -1.9), (.24, -1.3)], STEEL, 8) + rod((0, 1.7, 0), (0, 12, 0), .09, 'rope:d8c39a', 5)

# --- the road and what stands over it --------------------------------------
def post(): return lathe([(.30, -.3), (.30, .1), (.16, .3), (.15, 1.35), (.30, 1.5), (.33, 1.72), (.2, 1.95), (0, 2.02)], GOLD, 6, 60)
def gallows(w=11., h=20., down=0., r=.62):
    """Brass gate: legs at x = +-w, the hanging thing turns at (0, h, 0)."""
    g = G()
    for s in (1, -1):
        g += lathe([(r * 2.6, -down), (r * 2.6, .5 - down), (r * 1.7, 1.0 - down), (r * 1.1, 1.8 - down), (r, h * .45), (r * 1.5, h * .47), (r * 1.5, h * .51), (r, h * .53), (r * .9, h + .2), (r * 1.6, h + .6), (r * 1.6, h + 1.1), (r * .7, h + 1.7), (r * 1.0, h + 2.4), (0, h + 3.2)], GOLD, 10, 35).at(s * w)
        g += tube([(s * w, h * .72, 0), (s * w * .86, h * .90, 0), (s * w * .58, h + .3, 0)], .34, PALE, 5, 6)
    g += tube([(-w, h + .8, 0), (-w * .5, h + 1.2, 0), (0, h + 1.9, 0), (w * .5, h + 1.2, 0), (w, h + .8, 0)], .55, GOLD, 7, 10) + box(1.3, 1.6, 1.7, STEEL, .1).at(y=h + .1) + rod((0, h + .2, -1.3), (0, h + .2, 1.3), .34, BRASS, 8)
    return g + cog(2.6, 14, .5, PALE, 5).at(pitch=90).at(0, h + 3.4, -.2)
def arbor():
    """The middle of the watch spring: a brass barrel with a ratchet wheel, 15 high, r 12."""
    g = lathe([(12, 0), (12, 1.6), (10.6, 2.4), (10.4, 9.2), (11.6, 9.8), (11.6, 11.2), (8, 11.6), (4.6, 11.8), (4.6, 14.2), (3.6, 14.9), (0, 15)], GOLD, 24, 35) + gear(10.6, 30, 1.3, PALE, hub=.34, spokes=0, tooth=.1).at(y=11.6) + box(2.2, 2.2, 2.2, STEEL, .15).at(y=14.8, yaw=20)
    for i in range(6): g += screw(.9, STEEL, 8).at(math.sin(i * 1.047) * 7.6, 12.95, math.cos(i * 1.047) * 7.6)
    for i in range(8): g += rivet(.55, PALE).at(pitch=90).at(z=10.5, y=6).at(yaw=i * 45)
    return g
def ratchet():
    """The click that holds the spring, blue steel."""
    return plate([(-1.2, 0), (1.6, -.6), (2.4, 3), (1.4, 8.5), (-.4, 10.5), (-.6, 8), (-1.7, 4)], 1.0, BLUE, b=.12).at(pitch=-90) + screw(1.1, GOLD).at(.2, .5, -1.6)

# --- things in the chest -----------------------------------------------------
def movement():
    """The works of a watch lying on its back, 20 across."""
    g = lathe([(10, 0), (10.3, .4), (10.3, 1.4), (9.8, 1.8), (0, 1.8)], GOLD, 26, 35)
    for x, z, R, n, h in ((-3.6, 3.2, 4.8, 22, 2.2), (3.6, 4.0, 3.2, 16, 2.6), (4.6, -2.4, 3.8, 18, 2.2), (-2.6, -4.6, 3.3, 16, 2.6)): g += cog(R, n, .5, PALE if h > 2.4 else GOLD, 5).at(x, h, z) + lathe([(.5, 0), (.5, .3, RUBY), (0, .6)], GOLD, 7).at(x, h + .6, z)
    g += plate([(-8.8, -1.2), (-3, -2.6), (0, -.8), (3, 1.4), (8.8, .2), (8.6, 2.6), (2.4, 3.6), (-1.6, 1.2), (-4, .2), (-8.6, 1.4)], .5, STEEL, b=.08).at(pitch=-90).at(y=3.7)
    for x, z in ((-7.6, .2), (7.6, -1.4), (0, 0)): g += screw(.6, BLUE, 8).at(x, 3.95, z)
    return g + ring(3.4, .28, 'metal:e2c37c', 18, 4).at(-.4, 4.4, -3.2) + box(6.6, .3, .5, 'metal:e2c37c', 0).at(-.4, 4.25, -3.2, yaw=30)
def pocketwatch():
    """Stands half open on its rim, 30 across; the lid opens to the left."""
    R = 14.; g = dial(R * .90, (10.15, 2.3), thick=.10).at(z=1.7) + lathe([(0, -2.6), (R * .7, -2.4), (R * .98, -1.2), (R * 1.04, 0), (R * .98, 1.4), (R * .93, 1.9)], GOLD, 28, 40).at(pitch=90)
    g += lathe([(1.7, 0), (1.9, .8), (1.5, 1.6), (2.3, 2.0), (2.3, 4.2), (1.3, 4.9), (0, 5)], GOLD, 12, 35).at(y=R * 1.0) + tube([(math.sin(a) * 4.2, R + 6.4 - math.cos(a) * 4.0, 0) for a in np.linspace(.5, TAU - .5, 14)], .55, PALE, 6)
    lid = lathe([(0, -1.5), (R * .7, -1.2), (R * 1.0, -.1), (R * 1.03, .4), (R * .97, .4), (R * .7, -.6), (0, -.9)], GOLD, 28, 40).at(pitch=90).at(x=-R * 1.03) + plate(blob2(10, R * .42, .14, 3, 10), .3, PALE).at(-R * 1.03, 0, -.6)
    return (g + lid.at(yaw=-118).at(-R * 1.02, 0, 1.6)).at(y=R * 1.03).at(pitch=-9)
def tray(w=30., d=20., h=4.2, nx=2, nz=2):
    """Compartments of thin wood; things are laid into it."""
    t = .8; g = box(w, h, t, MIDW, .1).at(z=d / 2) + box(w, h, t, MIDW, .1).at(z=-d / 2) + box(t, h, d, MIDW, .1).at(x=w / 2) + box(t, h, d, MIDW, .1).at(x=-w / 2) + box(w, .3, d, 'felt:4d5a35', 0)
    for i in range(1, nx): g += box(t * .8, h - .5, d, MIDW, 0).at(x=-w / 2 + w * i / nx)
    for i in range(1, nz): g += box(w, h - .5, t * .8, MIDW, 0).at(z=-d / 2 + d * i / nz)
    return g.vary(.1, 6, 2)
def key(L=16.):
    """A winding key lying flat, two round ears."""
    q = np.linspace(0, TAU, 15)[:-1]; g = rod((0, .7, -L * .5), (0, .7, L * .16), .62, GOLD, 8) + lathe([(.9, 0), (1.15, .3), (.9, .6)], PALE, 8).at(pitch=90).at(0, .7, L * .12)
    for s in (1, -1): g += tube(np.stack([s * (2.5 + np.cos(q) * 2.2), .7 + 0 * q, L * .30 + np.sin(q) * 2.6], 1), (.7, .45), GOLD, 5, closed=True, up=(0, 1, 0))
    return g + lathe([(.85, 0), (.95, .3), (.95, 1.6), (.5, 1.7, IRON), (0, 1.5)], GOLD, 8).at(pitch=-90).at(0, .7, -L * .48)
def standkey():
    """The same key stuck upright, as big as a tree."""
    return key(17).at(pitch=-90).at(0, 7.5, -.7) + lathe([(2.4, 0), (2.2, .8), (1.3, 1.1)], STEEL, 10)
def tweezers(L=38.):
    g = G()
    for s in (1, -1): g += tube([(0, .8, L * .5), (s * 1.0, .8, L * .38), (s * 2.5, .8, L * .10), (s * 2.2, .8, -L * .18), (s * .9, .8, -L * .5)], [(.35, 1.0), (.4, 1.5), (.42, 1.6), (.38, 1.1), (.15, .25)], 'metal:aeb4b6', 5, 10, up=(0, 1, 0))
    return g
def driver(L=30., col='b8352c'):
    """Screwdriver lying along z, blade at -z."""
    g = lathe([(0, 0), (1.5, .3), (1.9, 1.4), (1.6, 4), (1.9, 8), (1.75, 11), (1.0, 12.2), (1.0, 13.2, GOLD), (.75, 13.6, 'metal:aeb4b6'), (.45, 14.2), (.45, L - 2)], f'gloss:{col}', 9, 40) + box(1.4, 2.6, .28, 'metal:aeb4b6', 0).at(y=L - 2.4); return g.at(pitch=-90).at(0, 1.9, L / 2)
def loupe(): return lathe([(5.2, 0), (5.6, .5), (5.6, 1.6), (4.4, 2.4), (4.1, 5.6), (4.6, 6.2), (4.6, 7.4), (4.0, 7.6), (3.8, 7.0, 'glass:9fb8bd'), (2.0, 7.5), (0, 7.7)], 'gloss:2b2725', 18, 38) + lathe([(5.68, .8), (5.68, 1.3)], GOLD, 18)
def jewel(col, r=2.2, cut=8): return lathe([(0, 0), (r * .55, .15), (r, r * .62), (r * .92, r * .82), (r * .55, r * 1.08), (0, r * 1.10)], col, cut, 1)
def setting(col): return jewel(col, 2.6, 9).at(y=.7) + lathe([(3.3, 0), (3.5, .4), (3.1, 1.3), (2.6, 1.0), (2.4, .4)], GOLD, 14, 40)
def hair(R=6., n=3.4):
    """A flat hair spring of blue steel."""
    a = np.linspace(0, n * TAU, int(n * 12)); r = 1.0 + (R - 1.0) * a / a[-1]; return tube(np.stack([np.sin(a) * r, 0 * a + .5, np.cos(a) * r], 1), (.10, .5), BLUE, 4, up=(0, 1, 0), sharp=30) + lathe([(1.1, 0), (1.1, 1.0), (.4, 1.3)], GOLD, 8)
def balance(R=6.):
    g = ring(R, .42, GOLD, 22, 5).at(y=1.6) + box(R * 2, .5, .9, GOLD, 0).at(y=1.35) + axle(.45, 3.2) + hair(3.2, 2.2).at(y=2.0)
    for i in range(10): g += lathe([(.34, 0), (.34, .7), (0, .8)], PALE, 5).at(pitch=90).at(0, 1.6, R + .3).at(yaw=i * 36 + 18)
    return g
def helix(r=1.6, h=7.): return coil(r, .22, h, 6, STEEL, 9, 4)
def bigscrew(L=7., r=1.7): return lathe([(0, 0), (.5, .3), (.8, 1), (.8, L - 1.6), (r, L - 1.4), (r, L - .3), (r * .8, L)], BLUE, 10, 38) + box(r * 1.7, .1, .4, IRON, 0).at(y=L)
def layscrew(): return bigscrew().at(pitch=-90).at(0, 1.5, 3.4)
def bell(R=4.4): return lathe([(R, 0), (R * 1.04, .3), (R * .86, 1.5), (R * .72, 3.2), (R * .5, 4.7), (R * .2, 5.4), (.5, 5.6), (.5, 6.4), (.9, 6.9), (0, 7.4)], GOLD, 18, 40)
def hourglass():
    g = lathe([(1.0, 9), (2.2, 10.8), (4.0, 13.6), (4.2, 16), (3.6, 17.6)], 'glass:c9d8d6', 14, 60) + lathe([(3.6, 1.6), (4.2, 3.0), (4.0, 5.4), (2.2, 7.8), (1.0, 9.0)], 'glass:c9d8d6', 14, 60) + lathe([(3.9, 1.6), (4.3, 3.2), (4.1, 4.6), (1.6, 6.0), (0, 6.6)], 'paint:e3bf7d', 14, 60).at(k=1.005)
    for y in (0, 17.6): g += lathe([(5.8, y), (6.1, y + .5), (6.1, y + 1.1), (5.7, y + 1.6)], MIDW, 14, 40)
    for i in range(3): g += rod((math.sin(i * 2.094) * 5.2, 1.5, math.cos(i * 2.094) * 5.2), (math.sin(i * 2.094) * 5.2, 17.7, math.cos(i * 2.094) * 5.2), .42, GOLD, 6)
    return g
def chimes():
    """Brass tubes on a bar, for the lid; top at y = 0, up to 40 long, 20 wide."""
    g = box(22, 2.0, 2.4, MIDW, .15).at(y=-1)
    for i, L in enumerate((40, 36, 31, 27, 24)): x = -8 + i * 4; g += rod((x, -2.6, 0), (x, -L, 0), 1.35, GOLD, 9) + lathe([(1.5, -4), (1.5, -3.2)], PALE, 9).at(x) + rod((x, -.6, 0), (x, -3, 0), .15, ROPE, 4)
    return g
def magnifier():
    """The clockmaker's lens on its arm, 62 high; the lens looks down towards +z."""
    g = lathe([(0, 0), (11, 0), (11.2, 1.4), (9.4, 2.4), (3.4, 3.4), (2.0, 5.0), (2.0, 9)], GOLD, 20, 38); J, K, H = A(0, 8, 0), A(0, 38, -16), A(0, 58, 10)
    for a, b in ((J, K), (K, H)):
        for x in (-1.3, 1.3): g += rod(a + A(x, 0, 0), b + A(x, 0, 0), .55, GOLD, 6)
    for p in (J, K, H): g += cyl(1.9, 4.2, PALE, 10).at(p[0] + 2.1, p[1], p[2], roll=90)
    return g + (lathe([(15.0, -1.2), (16.2, -1.0), (16.6, 0), (16.2, 1.0), (15.0, 1.2), (14.6, .4, 'glass:d3e0dc'), (8, 1.2), (0, 1.5)], GOLD, 28, 40) + lathe([(0, -1.5), (8, -1.2), (14.8, -.4)], 'glass:d3e0dc', 28, 60) + rod((0, 0, -15.5), (0, 0, -20), .8, GOLD, 7)).at(pitch=32).at(0, 55, 27)
def drawer(w=44., d=34., h=9.):
    """An open drawer below the shelf; its front with the knob looks along +z."""
    t = 1.; g = box(w, h, t, MIDW, .12).at(z=-d / 2) + box(t, h, d, MIDW, .12).at(x=w / 2) + box(t, h, d, MIDW, .12).at(x=-w / 2) + box(w, .5, d, 'felt:6c2f2c', 0) + box(w + 3, h + 2, 1.6, DARKW, .25).at(z=d / 2) + box(w - 5, h - 3, .5, MIDW, .15).at(0, 2.4, d / 2 + .9)
    return (g + lathe([(1.0, 0), (.9, 1.0), (2.0, 1.8), (2.1, 2.8), (0, 3.6)], GOLD, 12, 45).at(pitch=90).at(0, h * .55, d / 2 + 1.1)).vary(.1, 8, 4)
def cabinet(w=60., h=10.):
    """A block of closed drawers as a step under the road, 34 deep, front along +z."""
    g = box(w, h, 34, DARKW, .3); n = max(1, round(w / 20))
    for i in range(n): x = (i + .5 - n / 2) * w / n; g += box(w / n - 2, h - 2.4, .8, MIDW, .15).at(x, 1.2, 17.1) + lathe([(.7, 0), (.6, .8), (1.3, 1.5), (0, 2.3)], GOLD, 8, 45).at(pitch=90).at(x, h * .5, 17.5)
    return g.vary(.12, 9, 5)
def oilcan(): return lathe([(0, 0), (6, 0), (6.4, .6), (6.2, 2), (5.2, 5.2), (2.2, 8.2), (1.2, 9), (1.1, 11), (.5, 20), (.3, 24)], COPPER, 16, 35) + tube([(-5.4, 2.6, 0), (-9, 5, 0), (-8, 9.4, 0), (-2.0, 8.6, 0)], (.5, .9), GOLD, 5, 9, up=(0, 0, 1))
def corner():
    """Brass corner of the chest: outer edge at the origin, legs along -x and -z, 13 high."""
    return box(13, 13, .5, GOLD, .08).at(-6.3, 0, .15) + box(.5, 13, 13, GOLD, .08).at(.15, 0, -6.3) + rivet(.7, PALE).at(pitch=90).at(-10, 10, .4) + rivet(.7, PALE).at(pitch=90).at(-10, 3, .4) + rivet(.7, PALE).at(roll=-90).at(.4, 10, -10) + rivet(.7, PALE).at(roll=-90).at(.4, 3, -10)
def lock(): return plate([(-6, 0), (6, 0), (6.6, 4), (6, 11), (3, 12.4), (0, 13), (-3, 12.4), (-6, 11), (-6.6, 4)], .6, GOLD, b=.12) + lathe([(1.6, 0), (1.6, .3), (1.2, .35, IRON), (0, .3)], PALE, 10).at(pitch=90).at(0, 6.4, .3) + box(.9, 3, .2, IRON, 0).at(0, 3.2, .3)
def heap(seed=1):
    """Loose small parts on the felt, 9 across."""
    rs = np.random.RandomState(seed); g = G()
    for i in range(4): a = i * 1.7 + rs.uniform(0, .8); R = rs.uniform(1.0, 2.1); r = 1.0 + i * .8; g += cog(R, int(R * 3 + 5), .36, (GOLD, PALE, COPPER, STEEL)[(i + seed) % 4], 2, cheap=True).at(math.sin(a) * r * 1.2, .1 + i * .12, math.cos(a) * r, pitch=rs.uniform(-9, 9), roll=rs.uniform(-9, 9))
    return g + (screw(.6, BLUE, 7).at(-2.6, 0, 2.2)) + jewel(RUBY, .6, 6).at(2.4, 0, -2.4)
def stack(seed=0):
    """Wheels threaded on an axle, stands like a little fir tree."""
    g = axle(.5, 11.5)
    for i, (R, y) in enumerate(((4.2, .8), (3.3, 3.2), (2.5, 5.6), (1.7, 8.0))): g += cog(R, int(R * 2.6 + 5), .8, (GOLD, STEEL, PALE, COPPER)[(i + seed) % 4], 2 if i < 2 else 0, hub=.3 if i < 2 else .8, cheap=True).at(y=y, yaw=i * 25)
    return g + lathe([(.8, 11), (.9, 11.6), (0, 12.6)], RUBY, 7)
def clocktower():
    """A mantel clock, 34 high, for the bench."""
    g = box(26, 4, 14, DARKW, .4) + box(21, 22, 11, MIDW, .3).at(y=4) + box(25, 2.4, 13.4, DARKW, .4).at(y=26) + dial(8.6, (4.5, 7.8)).at(0, 16, 5.9); q = [(-11, 0), (11, 0), (8, 4), (3, 6.5), (0, 7.4), (-3, 6.5), (-8, 4)]
    for s in (1, -1): g += lathe([(1.3, 4), (1.3, 5), (.9, 5.4), (.9, 24.4), (1.3, 25), (1.3, 26)], GOLD, 8, 40).at(s * 10.8, 0, 5.6)
    return (g + plate(q, 10, MIDW, b=.3).at(y=28.4) + bell(1.6).at(y=35)).vary(.08, 8, 6)

MODELS = dict(pendulum=pendulum, plumb=plumb, post=post, gallows=gallows, gallows_b=lambda: gallows(8.6, 13.4, 14., .5), arbor=arbor, ratchet=ratchet,
    gear_a=lambda: geared(18, 40, 1.6, GOLD, 6, 1.4), gear_b=lambda: geared(12, 28, 1.4, PALE, 5, 1.0), gear_c=lambda: geared(8, 20, 1.3, COPPER, 4, 1.4), gear_d=lambda: cog(5, 16, .8, GOLD, 4).at(y=.2) + axle(.5, 2.2), gear_e=lambda: cog(3.2, 13, .6, STEEL, 4).at(y=.2) + axle(.35, 1.6),
    dial=lambda: dial(26, moving=True, thick=.08), dial_a=lambda: dial(5.6, (7, 2)).at(pitch=-90).at(y=.7), dial_b=lambda: dial(4.0, (3, 8.5), False, STEEL, 'gloss:2c3a55').at(pitch=-90).at(y=.5), dial_c=lambda: dial(6.5, (9, 1.2), False).at(pitch=-22).at(y=6.6),
    movement=movement, pocketwatch=pocketwatch, tray=tray, tray_b=lambda: tray(22, 12, 4, 3, 1), key=key, standkey=standkey, tweezers=tweezers, driver=driver, driver_b=lambda: driver(24, '2f6f7a'), loupe=loupe, ruby=lambda: setting(RUBY), amber=lambda: setting(AMBER), blue=lambda: setting('glass:3f6fae'), gem=lambda: jewel(RUBY, 1.5, 7), gem_b=lambda: jewel(AMBER, 1.8, 7),
    hair=hair, balance=balance, helix=helix, screw=bigscrew, screw_b=layscrew, hand=lambda: spade(15, 3.6).at(pitch=-90).at(y=.3), bell=bell, hourglass=hourglass, chimes=chimes, magnifier=magnifier, drawer=drawer, cabinet=cabinet, oilcan=oilcan, corner=corner, lock=lock, heap=heap, heap_b=lambda: heap(5), stack=stack, stack_b=lambda: stack(2), clocktower=clocktower)
# Simple versions for phones and for far away, where they are clearly smaller than what the packer makes by itself.
MODELS |= {n + '~': simple(MODELS[n]) for n in 'post gallows gallows_b ratchet dial dial_a tray tray_b driver driver_b ruby amber blue gem gem_b helix screw screw_b bell hourglass drawer cabinet oilcan corner clocktower heap heap_b stack stack_b gear_d gear_e'.split()}
