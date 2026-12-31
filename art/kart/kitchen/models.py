"""Kitchen Counter: china, steel, wood and fresh food in morning light. Hazards: the tomato's middle is the origin, the ladle hangs 14 below its hook."""
import math
import numpy as np
from common.kit import *

CHINA, CREAMC, BLUEC, SAGE = 'gloss:f3efe6', 'gloss:ead9b8', 'gloss:4f7fa6', 'gloss:8aa889'
SILVER, DARKS, IRONP, ENAM = 'gloss:b4bcc0', 'metal:7f878b', 'aged:35322f', 'gloss:c8402f'
BOARD, SPOONW, TOM, STEM, LEAF = 'wood:c99a62', 'wood:d9ae74', 'gloss:c9301f', 'felt:4d7a35', 'felt:4f8a3c'

def calyx(r, y, mat=STEM, n=6):
    """Green star on top of a fruit."""
    P = [(math.sin(i * math.pi / n) * r * (1 if i % 2 == 0 else .32), math.cos(i * math.pi / n) * r * (1 if i % 2 == 0 else .32)) for i in range(n * 2)]
    return plate(P, r * .07, mat).tf(lambda V: np.column_stack([V[:, 0], V[:, 1], V[:, 2] - .22 * (V[:, 0] ** 2 + V[:, 1] ** 2) / r])).at(pitch=-90).at(y=y)

# --- hazards -----------------------------------------------------------------
def tomato(r=1.9):
    a = [(0, .80), (.30, .90), (.62, .82), (.90, .48), (1.0, .02), (.92, -.42), (.66, -.78), (.30, -.92), (0, -.94)]; g = lathe([(x * r, y * r * .94) for x, y in a[::-1]], TOM, 16, 80); q = lambda V: V * (1 + .045 * np.cos(np.arctan2(V[:, 0], V[:, 2]) * 5))[:, None] * A(1, 1, 1)
    return g.tf(q) + calyx(r * .62, r * .82) + tube([(0, r * .78, 0), (.1, r * 1.06, .05), (.32, r * 1.2, .1)], .13, STEM, 5)
def ladle(L=14.):
    """A steel ladle: the bowl's middle is the origin, it swings along z from a hook 14 up."""
    g = lathe([(0, -1.62), (.9, -1.42), (1.55, -.7), (1.75, .35), (1.68, .42), (1.45, -.6), (.8, -1.22), (0, -1.36)], SILVER, 18, 60)
    return g + tube([(0, .3, -1.66), (0, 1.6, -1.95), (0, 3.4, -1.3), (0, 6, -.45), (0, L - 1.4, 0)], [(.42, .16), (.40, .17), (.34, .2), (.42, .2), (.62, .2)], SILVER, 6, 12, up=(0, 0, 1)) + ring(.62, .17, SILVER, 12, 5).at(pitch=90).at(y=L - .75) + box(1.35, 3.6, .5, 'gloss:2f3338', .1).at(y=L - 5.2, z=-.05)

# --- over and beside the road --------------------------------------------------
def rail(w=26., h=16.):
    """Wall rail with hooks across the road; y = 0 is the road, the ladle hangs at (0, 15.6, 0)."""
    g = rod((-w / 2, h, 0), (w / 2, h, 0), .42, SILVER, 9)
    for s in (1, -1): g += lathe([(1.5, -3), (1.5, -2.2), (.55, -1.6), (.5, h - 1), (.95, h - .6), (.95, h + .7), (.4, h + 1.3), (0, h + 1.5)], SILVER, 10, 40).at(s * w / 2)
    hook = lambda x: tube([(x, h + .5, 0), (x, h + .1, .55), (x, h - .6, .5), (x, h - 1.0, 0), (x, h - .7, -.4)], .13, DARKS, 5)
    g += hook(0)
    for x, k in ((-8.8, 0), (9, 1)): g += hook(x) + (spoonhang() if k else sievehang()).at(x, h - 1, 0)
    return g
def spoonhang(): return rod((0, -.3, 0), (0, -5.4, 0), .2, SPOONW, 6) + ell(.95, 1.5, .4, SPOONW, 10, 6).at(y=-6.6)
def sievehang(): return rod((0, -.3, 0), (0, -3.2, 0), .16, SILVER, 5) + ring(1.7, .2, SILVER, 14, 5).at(pitch=90).at(y=-4.9) + lathe([(1.6, 0), (1.3, .8), (0, 1.3)], 'cloth:a9afb1', 12, 60).at(pitch=90).at(y=-4.9)
def peg():
    """A clothes peg of light wood on the barrier, 2.6 high."""
    g = G()
    for s in (1, -1): g += plate([(-.26, -.5), (.26, -.5), (.3, 1.4), (.2, 2.5), (-.2, 2.5), (-.3, 1.4)], .24, 'wood:e0bb84', b=0).at(pitch=s * 4).at(z=s * .24)
    return g + rod((-.42, 1.3, 0), (.42, 1.3, 0), .14, SILVER, 5)

# --- china ---------------------------------------------------------------------
def plate_(R=24., band='4f7fa6', kind=0):
    c = f'gloss:{band}'; return lathe([(R * .52, 0), (R * .55, .1 * R * .3), (R * .98, R * .115), (R, R * .13), (R * .985, R * .145, c), (R * .88, R * .125, CHINA), (R * .80, R * .108, c if kind else CHINA), (R * .77, R * .10, CHINA), (R * .60, R * .05), (0, R * .045)], CHINA, 28, 60)
def platestack():
    """Eight plates and bowls on top of each other, r 24, 44 high: the hero of the long bend."""
    g = G(); y = 0
    for i, (R, b, k) in enumerate(((24, '4f7fa6', 1), (23.6, 'c8553c', 0), (23.8, '4f7fa6', 1), (22.6, 'd9a83a', 0), (22.4, '6f9a72', 1), (21.8, '4f7fa6', 0))): g += plate_(R, b, k).at((i % 3 - 1) * .5, y, (i % 2) * .7 - .3, yaw=i * 13); y += 3.0
    b = lathe([(6, 0), (6.6, 1.0), (12, 6), (14.6, 12), (14.8, 12.4, BLUEC), (14.2, 12.4), (13.4, 10.6, CHINA), (9, 5), (0, 4)], CHINA, 24, 55); g += b.at(.6, y - .4, 0) + b.at(-.5, y + 3.0, .4, k=.98)
    return g + mug('c8553c').at(1, y + 7.6, 0, yaw=70, k=1.05)
def mug(c='4f7fa6'):
    m = f'gloss:{c}'; return lathe([(5.2, 0), (5.8, .5), (6.0, 2, CHINA), (6.0, 10, m), (6.0, 12.4), (5.6, 12.7), (5.3, 12.2, CHINA), (5.1, 1.4), (0, 1.2)], m, 18, 50) + tube([(5.8, 10.4, 0), (8.8, 10.6, 0), (9.8, 7.4, 0), (8.6, 4.0, 0), (5.8, 3.4, 0)], [(.6, .8), (.55, .75), (.55, .7), (.55, .75), (.6, .8)], m, 6, 10, 'oo', up=(0, 0, 1), sharp=80)
def sugarbowl():
    """Round sugar bowl with its lid off, 26 across, a heap of cubes in it."""
    g = lathe([(6, 0), (7, .8), (11.6, 5.4), (12.8, 11), (11.8, 15.4), (12.2, 16.4, BLUEC), (11.4, 16.6), (10.8, 15, CHINA), (10, 13), (0, 13)], CHINA, 24, 55) + lathe([(12.9, 9.4), (12.95, 11.6)], BLUEC, 24, 60)
    for s in (1, -1): g += tube([(s * 12, 13.4, 0), (s * 16, 13.6, 0), (s * 16.4, 9.4, 0), (s * 12.4, 8, 0)], .8, CHINA, 6, 9, up=(0, 0, 1))
    rs = np.random.RandomState(4)
    for i in range(11): a = i * 2.4; r = 2 + (i % 4) * 2.1; g += box(3.6, 3.6, 3.6, 'cotton:faf6ec', .25).at(math.sin(a) * r, 12.6 + max(0, 3.4 - r * .38), math.cos(a) * r, yaw=i * 37, pitch=rs.uniform(-22, 22), roll=rs.uniform(-22, 22))
    return g
def cubes(): return box(4, 4, 4, 'cotton:faf6ec', .28) + box(4, 4, 4, 'cotton:faf6ec', .28).at(4.6, 0, 1.4, yaw=24) + box(4, 4, 4, 'cotton:faf6ec', .28).at(2.0, 4, .6, yaw=50)
def jug():
    """Enamel milk jug, 34 high."""
    g = lathe([(9, 0), (10, .8), (11.2, 6), (10.4, 15), (7.6, 22), (7.8, 28), (8.8, 31, 'gloss:3f6f9a'), (8.6, 31.6), (8.0, 31, 'gloss:f2ede0'), (7.0, 26), (0, 25)], 'gloss:f2ede0', 22, 55); g = g.tf(lambda V: V + np.column_stack([0 * V[:, 0], 0 * V[:, 0], np.where((V[:, 1] > 28) & (V[:, 2] > 6), (V[:, 1] - 28) * .9, 0)]))
    return g + tube([(0, 28, -7.8), (0, 31, -13), (0, 22, -16), (0, 11, -13), (0, 8, -10.6)], [(.9, .7)] * 5, 'gloss:3f6f9a', 6, 11, up=(1, 0, 0)) + lathe([(11.25, 8), (11.1, 9.6)], 'gloss:3f6f9a', 22, 60)
def teapot():
    g = lathe([(6, 0), (6.6, .8), (11, 4), (12.6, 9), (11, 14), (6.4, 17.4, SAGE), (6.6, 18), (6.0, 18.6), (2, 20), (1, 20.4), (1.8, 21.6), (0, 22.8)], 'gloss:dfe6d6', 22, 55) + lathe([(12.55, 8), (12.62, 9), (12.4, 10.2)], SAGE, 22, 60).at(k=1.004)
    return g + tube([(0, 6, 11), (0, 9, 16), (0, 14.4, 19), (0, 16.4, 20.6)], [(2.4, 2.4), (1.8, 1.8), (1.3, 1.3), (1.2, 1.2)], 'gloss:dfe6d6', 8, 9) + tube([(0, 14.6, -10), (0, 17, -16), (0, 11, -18.4), (0, 5.6, -11.6)], .95, 'gloss:dfe6d6', 6, 10, up=(1, 0, 0))

# --- cutlery, 50 long, lying along z ---------------------------------------------
def fork(L=52.):
    g = tube([(0, 1.2, -L * .5), (0, 1.0, -L * .3), (0, .9, 0), (0, 1.9, L * .20)], [(1.9, .42), (1.6, .42), (.85, .45), (1.3, .42)], SILVER, 6, 9, up=(0, 1, 0)) + plate([(-1.2, 0), (1.2, 0), (3.1, 4), (3.1, 6.4), (-3.1, 6.4), (-3.1, 4)], .7, SILVER, b=.15).at(pitch=90).tf(lambda V: V * A(1, 1, 1)).at(0, 2.1, L * .19)
    for x in (-2.6, -.87, .87, 2.6): g += tube([(x, 2.1, L * .30), (x, 2.0, L * .38), (x * .96, 3.1, L * .5)], [(.5, .34), (.46, .3), (.2, .14)], SILVER, 5, 5, up=(0, 1, 0))
    return g
def knife(L=54.): return tube([(0, 1, -L * .5), (0, 1, -L * .28), (0, 1, -L * .04)], [(1.5, .8), (1.9, .95), (1.3, .8)], 'gloss:2f3a40', 7, 7, up=(0, 1, 0)) + plate([(-1.5, 0), (1.5, 0), (2.1, 14), (1.8, 26), (.2, 30), (-1.3, 28), (-1.6, 14)], .5, SILVER, b=.18).at(pitch=90).at(0, 1, -L * .05) + lathe([(1.7, 0), (1.7, .8)], SILVER, 9).at(pitch=90).at(0, 1, -L * .06)
def tspoon(L=46.):
    g = tube([(0, .9, -L * .5), (0, .8, -L * .3), (0, .9, L * .02), (0, 1.9, L * .22)], [(1.6, .4), (1.4, .4), (.7, .42), (.9, .4)], SILVER, 6, 9, up=(0, 1, 0)); b = lathe([(0, 0), (.6, .06), (1.0, .42), (.96, .44), (.55, .16), (0, .1)], SILVER, 14, 60).at(k=(4.6, 5.0, 7.0)); return g + b.at(0, 0, L * .36)
def woodspoon(L=60.): return tube([(0, 1.3, -L * .5), (0, 1.3, L * .22)], [(1.2, 1.2), (1.0, .9)], SPOONW, 8, 5) + lathe([(0, 0), (.6, .06), (1.0, .42), (.93, .46), (.55, .2), (0, .14)], SPOONW, 14, 60).at(k=(6.0, 5.6, 9.5)).at(0, 0, L * .36)
def rollingpin(): return lathe([(0, 0), (1.0, .2), (1.5, 1.4), (1.2, 5), (1.5, 7.5), (4.6, 8.0, 'wood:c98f56'), (5.0, 9), (5.0, 41), (4.6, 42), (1.5, 42.5, SPOONW), (1.2, 45), (1.5, 48.6), (1.0, 49.8), (0, 50)], SPOONW, 14, 45).at(pitch=90).at(0, 5, -25)
def whisk():
    g = lathe([(0, 0), (1.3, .3), (1.5, 6), (1.2, 14), (1.5, 15)], 'gloss:c8553c', 9, 45).at(pitch=90)
    for i in range(4): a = i * math.pi / 4; q = np.linspace(-1, 1, 11); g += tube(np.stack([np.sin(q * math.pi / 2 * 1.0) * 5.2 * math.cos(a) * np.cos(q * .55), np.sin(q * math.pi / 2) * 5.2 * math.sin(a) * np.cos(q * .55), 15 + 17 * np.cos(q * math.pi / 2)], 1), .2, SILVER, 4)
    return g.at(0, 5.2, -14, pitch=9)

# --- food ----------------------------------------------------------------------
def apple(c='c8382a'):
    g = lathe([(0, .3), (1.6, 0), (4.6, 1.6), (6.2, 5.6), (5.8, 9.2), (3.4, 11.4), (1.2, 10.8), (0, 9.8)], f'gloss:{c}', 14, 80).vary(.16, 5, 4); return g + tube([(0, 9.6, 0), (.3, 12, .1), (1.0, 13.6, .2)], .28, 'wood:5a3b20', 5) + plate([(0, 0), (1.4, 1.2), (3.6, 1.0), (4.6, 0), (3.6, -1.0), (1.4, -1.2)], .12, LEAF).at(yaw=20, roll=20).at(.6, 12.4, 0)
def lemon(): return lathe([(0, -7.4), (1.0, -7.0), (2.0, -5.6), (4.4, -3), (5.0, 0), (4.4, 3), (2.0, 5.6), (1.0, 7.0), (0, 7.4)], 'rubber:f0c530', 13, 80).at(pitch=90).at(y=4.9)
def lemoncut(): return lathe([(0, 0), (3.2, .5), (4.9, 3.4), (5.0, 4.6), (4.5, 4.62, 'paper:f6efc8'), (4.2, 4.64, 'gloss:f4dc62'), (0, 4.66)], 'rubber:f0c530', 16, 60) + sum((box(.22, .05, 4.0, 'paper:f6efc8', 0).at(z=2.1).at(yaw=i * 45).at(y=4.66) for i in range(8)), G())
def banana():
    a = np.linspace(-.95, .95, 9); return tube(np.stack([0 * a, 9.0 - np.cos(a) * 9.0 + 2.2, np.sin(a) * 12], 1), [(.7, .7), (1.7, 1.6), (2.2, 2.1), (2.4, 2.3), (2.4, 2.3), (2.4, 2.3), (2.2, 2.1), (1.6, 1.5), (.6, .6)], 'gloss:edc23c', 7, up=(1, 0, 0), sharp=40) + lathe([(.7, 0), (.6, 1.6), (0, 1.7)], 'wood:6b4f22', 6).at(0, 5.8, 10, pitch=48)
def fruitbowl():
    """Wide bowl on a foot full of fruit, r 21, 32 high: the hero of the bowl bend."""
    g = lathe([(9, 0), (9.6, .8), (7, 2.4), (6.4, 4), (15, 9), (20.4, 16), (21, 17.6, 'gloss:d9a83a'), (20.2, 17.6), (18.6, 14.6, CREAMC), (12, 9), (0, 7.6)], CREAMC, 26, 55)
    for x, z, y, c, k in ((-8, 6, 10, 'c8382a', 1.0), (6.5, 8, 10, '8fb03c', 1.02), (-1, -9.5, 10, 'c8382a', 1.05), (.5, 1, 15, 'd98a2e', 1.0)): g += apple(c).at(x, y, z, yaw=x * 30, k=k)
    return g + banana().at(9.6, 14.4, -2, yaw=10, roll=-30) + banana().at(12, 13.6, -2.5, yaw=2, roll=-44) + lemon().at(-10, 12.4, -4, yaw=60, k=1.0)
def cherry(): return ell(2.1, 2.0, 2.1, 'gloss:9e1f2a', 10, 7).at(y=2) + ell(2.0, 1.95, 2.0, 'gloss:b32833', 10, 7).at(4.4, 1.95, 1.2) + tube([(0, 3.8, 0), (1.0, 7, .6), (3.2, 9.4, 1.0)], .12, STEM, 4, 5) + tube([(4.4, 3.8, 1.2), (4.2, 7, 1.2), (3.2, 9.4, 1.0)], .12, STEM, 4, 5) + plate([(0, 0), (1.4, 1.0), (3.4, .8), (4.4, 0), (3.4, -.8), (1.4, -1.0)], .12, LEAF).at(3.2, 9.4, 1.0, roll=18)
def cheese():
    w = 11.; P = [(-w, -9), (w, -9), (0, 13)]; g = plate(P, 9, 'rubber:efc552', 'rubber:e2ad38', b=.35).at(pitch=-90).at(y=4.5)
    for x, z, r in ((-4, 4, 1.7), (3.6, 5.4, 1.3), (.4, -2.6, 1.5)): g += lathe([(r, .02), (r * .7, -.0), (0, .03)], 'rubber:c58f28', 9).at(x, 9.02, z)
    for x, y, r in ((-6, 5.4, 1.5), (-1, 3.2, 1.8), (5.4, 5.8, 1.3)): g += lathe([(r, .03), (0, .04)], 'rubber:b9821f', 9).at(pitch=90).at(x, y, 9.02)
    return g
def bread():
    """A round-topped loaf, 34 long, cut open at +z, with two slices."""
    P = [(-8, 0), (8, 0), (9, 1.4), (8.6, 8), (9.8, 11), (8.4, 14.4), (4.4, 16.2), (0, 16.6), (-4.4, 16.2), (-8.4, 14.4), (-9.8, 11), (-8.6, 8), (-9, 1.4)]; inn = [(x * .93, .5 + y * .94) for x, y in P]
    g = plate(P, 26, 'felt:b9702f', b=.8).at(z=-4) + plate(inn, .3, 'felt:f1dcae').at(z=9.2)
    for i, (z, p) in enumerate(((13.4, 14), (20, 62))): g += (plate(P, 1.9, 'felt:b9702f') + plate(inn, 2.0, 'felt:f1dcae')).at(pitch=p).at(y=.6 * i, z=z)
    return g.vary(.14, 7, 5)
def crumbs(seed=1):
    rs = np.random.RandomState(seed); g = G()
    for i in range(6): r = rs.uniform(.5, 1.3); g += lump(r, r * .8, r, ('felt:e2bd80', 'felt:b9702f')[i % 3 == 0], 6, 4, .25, 3, i + seed).at(rs.uniform(-4, 4), r * .6, rs.uniform(-4, 4))
    return g
def egg(): return lathe([(0, 0), (2.4, .5), (4.1, 3), (4.3, 5.4), (3.4, 8.6), (1.8, 10.6), (0, 11.2)], 'gloss:ecd2b4', 14, 80)
def eggcup(): return lathe([(3.6, 0), (3.8, .6), (1.4, 1.6), (1.2, 3), (3.4, 5), (4.6, 8.4, BLUEC), (4.6, 9.4), (4.1, 9.4), (0, 8.8)], CHINA, 16, 50) + egg().at(y=5.2)
def cookie(): return lathe([(0, 0), (6.6, 0), (7.2, .8), (6.8, 1.8), (4, 2.3), (0, 2.4)], 'felt:c98f4a', 16, 60, .04, 3) + sum((lump(.8, .6, .8, 'gloss:4a2a1a', 6, 4, .2, 3, i).at(math.sin(i * 2.4) * (1.5 + i * .55), 2.3 - i * .06, math.cos(i * 2.4) * (1.5 + i * .55)) for i in range(7)), G())
def herb():
    """Basil in a clay pot, stands in for a tree: 24 high."""
    g = lathe([(4.6, 0), (6.4, 9), (7.2, 9), (7.4, 11.4), (6.6, 11.4), (6.2, 10, 'cork:3b2a1c'), (0, 10.2)], 'stone:c46f42', 16, 45); rs = np.random.RandomState(6)
    for i in range(9):
        a = i * 2.4; r = 1.5 + (i % 3) * 2.2; h = 15 + (8 - r) * .9 + rs.uniform(-1, 1.6); P = A(math.sin(a) * r, h, math.cos(a) * r); g += tube([(math.sin(a) * .8, 10, math.cos(a) * .8), P], .2, STEM, 4)
        if LESS[0]: g += G(Part([q for k in range(4) for q in (A(0, 0, 0), A(math.sin(k * 1.57 + i) * 3 + math.cos(k * 1.57 + i) * 1.7, .6, math.cos(k * 1.57 + i) * 3 - math.sin(k * 1.57 + i) * 1.7), A(math.sin(k * 1.57 + i) * 5.4, -1.2, math.cos(k * 1.57 + i) * 5.4), A(math.sin(k * 1.57 + i) * 3 - math.cos(k * 1.57 + i) * 1.7, .6, math.cos(k * 1.57 + i) * 3 + math.sin(k * 1.57 + i) * 1.7))], [(k * 4, k * 4 + 3, k * 4 + 2, k * 4 + 1) for k in range(4)] + [(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 3) for k in range(4)], LEAF)).at(*P); continue
        for k in range(4): g += plate([(0, 0), (1.5, 1.5), (3.9, 1.6), (5.6, 0), (3.9, -1.6), (1.5, -1.5)], .16, (LEAF, 'felt:3f7534')[k % 2]).at(pitch=90).at(roll=26 - k * 6).at(yaw=k * 90 + i * 31).at(*P)
    return g
def broccoli():
    """Green tree of the kitchen, 14 high."""
    g = tube([(0, -.4, 0), (0, 4, 0), (0, 7, 0)], [(2.0, 2.0), (1.6, 1.6), (2.2, 2.2)], 'felt:a8c070', 7)
    for x, y, z, r in ((0, 11, 0, 4.0), (4, 9, 1.4, 3.1), (-3.6, 9, 2, 3.2), (.6, 9, -4, 3.1), (1.2, 8.8, 4.2, 2.8)): g += lump(r, r * .82, r, 'knit:4f7f3a', 8, 6, .2, 3.2, int(x * 3 + 20)).at(x, y, z)
    return g

# --- jars, tins, stove ----------------------------------------------------------
def jar(fill='cotton:f0e6cc', label='FLOUR', lid='wood:b98a54'):
    g = lathe([(7.6, 0), (8.2, .6), (8.2, 15, 'glass:dfe9e4'), (8.2, 19), (6.8, 21.4), (6.8, 22.4, lid), (7.6, 22.4), (7.6, 25.6), (7.0, 26.2), (0, 26.2)], fill, 18, 50)
    a = np.linspace(-.62, .62, 6); V = [(math.sin(q) * 8.32, y, math.cos(q) * 8.32) for q in a for y in (6, 12.4)]; F = [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(5)]; g += G(Part(V, F, 'paper:f3ead2', 60))
    return g + words(label, 2.2, 'paint:3a2e26', .1, .14).tf(lambda V: np.column_stack([np.sin(V[:, 0] / 8.4) * (8.4 + V[:, 2]), V[:, 1], np.cos(V[:, 0] / 8.4) * (8.4 + V[:, 2])])).at(y=8.1)
def tin(c='c8553c', label='TEA', h=20., r=7.):
    g = lathe([(r, 0), (r, h, SILVER), (r * 1.04, h + .1), (r * 1.04, h + 2.6), (r * .9, h + 3), (0, h + 3)], f'gloss:{c}', 18, 45) + lathe([(r * 1.005, h * .30), (r * 1.005, h * .72)], 'paper:f3e6c4', 18, 60); R = r * 1.02
    return g + words(label, h * .17, 'paint:3a2e26', .1, .15).tf(lambda V: np.column_stack([np.sin(V[:, 0] / R) * (R + V[:, 2]), V[:, 1], np.cos(V[:, 0] / R) * (R + V[:, 2])])).at(y=h * .42)
def shaker(c='glass:e6ecea', top_=SILVER): return lathe([(4.2, 0), (4.6, .5), (3.6, 9), (3.4, 11, top_), (3.9, 11.2), (3.9, 13.4), (2.6, 15), (0, 15.4)], c, 10, 30) + sum((lathe([(.28, .02), (0, .05)], IRONP, 5).at(math.sin(i * 1.05) * 1.5, 15.05, math.cos(i * 1.05) * 1.5) for i in range(6)), G())
def pan():
    """A black pan with fried egg, 40 across, handle along +x."""
    g = lathe([(15, 0), (18.6, 6), (19.6, 6.2), (19.2, 6.8), (17.8, 6.2, 'gloss:2a2725'), (15, 1.4), (0, 1.4)], IRONP, 26, 45) + tube([(18.6, 5.6, 0), (24, 8, 0), (44, 10.5, 0)], [(1.2, 2.0), (1.0, 1.8), (1.2, 2.3)], 'gloss:2a2725', 7, 6, up=(0, 1, 0))
    return g + plate(blob2(18, 9.6, .16, 3, 5), .6, 'gloss:faf6ea', b=.2).at(pitch=-90).at(-2, 1.8, 1) + lathe([(3.4, 0), (3.0, 1.2), (1.6, 2.0), (0, 2.2)], 'gloss:f2b02a', 12, 80).at(-3, 2, 1)
def kettle():
    g = lathe([(11, 0), (13, 1), (14, 5), (12.6, 11), (8, 15.4), (5, 16.6), (5.2, 17.4), (2, 18.4), (1.2, 18.8, 'gloss:2a2725'), (1.8, 20.4), (0, 21)], ENAM, 22, 55) + tube([(0, 8, 12), (0, 12, 17), (0, 16.6, 19.4)], [(2.6, 2.2), (1.7, 1.5), (1.3, 1.2)], ENAM, 8, 7); return g + tube([(0, 14.4, -9), (0, 24, -8), (0, 27.4, 0), (0, 24, 8), (0, 14.8, 8.4)], .85, 'gloss:2a2725', 6, 12, up=(1, 0, 0))
def ringplate(on=True): return lathe([(16, 0), (16.6, .4), (16, 1.1), (14.6, 1.2), (14, .9, 'glow:ff7a33' if on else IRONP), (11, 1.0, IRONP), (10, .9, 'glow:ff7a33' if on else IRONP), (6.6, 1.0, IRONP), (5.6, .9, 'glow:ff6a28' if on else IRONP), (0, 1.0)], IRONP, 26, 50)
def knob(): return lathe([(3.2, 0), (3.4, .5), (3.2, 1.0), (2.4, 1.2, 'gloss:2a2725'), (2.2, 3.4), (0, 3.6)], SILVER, 14, 45).at(pitch=90) + box(.5, 2.2, .3, 'paint:efe6d3', 0).at(0, 0, 3.6)
def tap():
    """High tap that reaches over the sink, 44 high; the spout looks along +z."""
    g = lathe([(5, 0), (5.2, .8), (3, 2), (2.4, 4), (2.2, 9), (3, 9.6), (3, 11), (1.7, 12)], SILVER, 16, 45) + tube([(0, 10, 0), (0, 34, 0), (0, 42.6, 5), (0, 44, 13), (0, 40.6, 20.6), (0, 34, 23)], 1.75, SILVER, 10, 16, up=(1, 0, 0)) + lathe([(2.1, 0), (2.1, 3.4)], DARKS, 10).at(0, 31.8, 23)
    for s in (1, -1): g += rod((0, 7, 0), (s * 8.4, 8, 0), .9, SILVER, 7) + lathe([(1.8, 0), (2.4, .8), (2.4, 3), (1.6, 3.8), (0, 4), ], ('gloss:c8553c', 'gloss:4f7fa6')[s > 0], 10, 50).at(s * 9, 6.6, 0)
    return g
def drops(seed=2):
    """Water drops and a ring of foam on the tiles."""
    rs = np.random.RandomState(seed); return sum((lathe([(r, .02), (r * .8, r * .28), (0, r * .42)], 'glass:bfe0ec', 8, 80).at(rs.uniform(-5, 5), 0, rs.uniform(-5, 5), k=(1, 1, rs.uniform(.8, 1.5))) for r in (.9, 1.4, .6, 1.1, .7)), G())
def foam(seed=1): return sum((ell(r, r * .8, r, 'cotton:f7fbfb', 8, 5).at(x, r * .2, z) for x, z, r in ((0, 0, 2.6), (3, 1, 2.0), (-2.6, 1.4, 1.8), (.6, -2.8, 1.7), (4.6, -1.4, 1.2), (-4, -1, 1.2))), G())
def sponge(): return box(16, 5, 10, 'cork:f0c94a', .5) + box(16, 1.8, 10, 'felt:4f8a5a', .3).at(y=5)
def soap(): return lathe([(5.4, 0), (6, .8), (6, 13), (4.4, 16), (2, 17), (2, 19, 'gloss:f2ede0'), (2.6, 19), (2.6, 21), (.8, 21.4), (.8, 25), (0, 25)], 'glass:7fc0a8', 14, 45) + rod((0, 24.2, -1.6), (0, 24.2, 6), .8, 'gloss:f2ede0', 6) + lathe([(6.05, 4), (6.05, 11)], 'paper:f3ead2', 14, 60)
def flourhill(R=20., h=6., seed=3):
    """A soft heap of flour; y = 0 is the table."""
    rs = np.random.RandomState(seed); N = 18; a = np.arange(N) * TAU / N; k = 1 + .12 * np.sin(a * 3 + seed) + rs.uniform(-.06, .06, N); V, F = [], []
    for r, y in ((1.0, 0), (.82, .10), (.55, .52), (.28, .90)): V += [(math.sin(q) * R * r * j, h * y, math.cos(q) * R * r * j) for q, j in zip(a, k)]
    V.append((0, h, 0)); F = [(z * N + i, z * N + (i + 1) % N, (z + 1) * N + (i + 1) % N, (z + 1) * N + i) for z in range(3) for i in range(N)] + [(3 * N + i, 3 * N + (i + 1) % N, 4 * N) for i in range(N)]; return G(Part(V, F, 'cotton:f8f4ea', 80)).vary(.05, 6, 2)
def sieve(): return lathe([(17, 0), (17.6, 0), (18.4, 9), (18.6, 9.6), (17.6, 9.6), (17, 1.0, 'cloth:b9c0c2'), (0, .7)], SILVER, 24, 45) + tube([(18, 8.6, 0), (30, 8.6, 0), (42, 8.0, 0)], [(.6, 1.0), (.6, 1.0), (.8, 1.5)], SILVER, 6, 4, up=(0, 1, 0))
def sack():
    """A paper bag of flour, 30 high, open at the top."""
    g = lathe([(9, 0), (10, 1), (10.4, 10), (9.6, 20), (8.8, 26), (9.4, 29), (8.8, 29), (8, 25, 'cotton:f8f4ea'), (0, 25.6)], 'paper:e6d3ab', 8, 30, .05, 4, .39).at(k=(1.15, 1, .85)); return g + plate(blob2(14, 5, .1, 2, 7), .3, 'paint:c8553c').at(0, 13, 8.9) + words('MILL', 2.6, 'paint:f4efe4', .12, .16).at(0, 11.6, 9.15)
def cloth(c='c8553c', w=60., d=60., seed=1):
    """Checked cloth lying on the table with soft waves, 60 x 60; stretch it."""
    rs = np.random.RandomState(seed); n = 12; k = f'cloth:{c}'; X = np.linspace(-w / 2, w / 2, n + 1); Z = np.linspace(-d / 2, d / 2, n + 1); y = lambda x, z: .16 + .10 * math.sin(x * .21 + seed) * math.cos(z * .17); V = []; F = []; M = []; m3 = [f'cloth:f0e9da', k, 'cloth:' + ''.join('%02x' % int((int(c[i:i + 2], 16) + int('f0e9da'[i:i + 2], 16)) / 2) for i in (0, 2, 4))]
    for j in range(n):
        for i in range(n): q = len(V); V += [(X[i], y(X[i], Z[j]), Z[j]), (X[i], y(X[i], Z[j + 1]), Z[j + 1]), (X[i + 1], y(X[i + 1], Z[j + 1]), Z[j + 1]), (X[i + 1], y(X[i + 1], Z[j]), Z[j])]; F.append((q, q + 1, q + 2, q + 3)); M.append(m3[1] if i % 2 and j % 2 else m3[2] if i % 2 or j % 2 else m3[0])
    return G(Part(V, F, M, 80))
def napkin(c='4f7fa6'): return (plate([(-9, -9), (9, -9), (9, 9), (-9, 9)], .9, f'cloth:{c}', b=.3).at(pitch=-90).at(y=.45) + plate([(-9, -9), (9, -9), (-9, 9)], .8, 'cloth:f0e9da', b=.25).at(pitch=-90).at(y=1.3))
def cookbook(c='a8412f', t='CAKES', w=44., d=34., h=6.5):
    """A closed book lying flat, spine at -x; its cover is y = h."""
    g = box(w - 2, h - 1.6, d - 2, 'paper:efe3c6', .1).at(1, .8, 0) + box(w, .9, d, f'cloth:{c}', .2) + box(w, .9, d, f'cloth:{c}', .2).at(y=h - .9) + box(1.4, h, d, f'cloth:{c}', .3).at(x=-w / 2 + .3)
    return g + words(t, h * .5, 'paint:efd9a0', .12, .15).at(yaw=-90).at(-w / 2 - .5, h * .24, 0)
def cutboard():
    """A cutting board, 22 x 62, top at y = 0, hole at -z."""
    return box(22, 2.4, 62, BOARD, .5).at(y=-2.4) + lathe([(1.9, .02), (0, .03)], 'wood:5a3820', 12).at(z=-27) + ring(2.1, .25, 'wood:8a5c34', 12, 4).at(0, .02, -27)

MODELS = dict(tomato=tomato, ladle=ladle, rail=rail, peg=peg, plate=plate_, plate_b=lambda: plate_(18, 'c8553c', 1), platestack=platestack, mug=mug, mug_b=lambda: mug('d9a83a'), sugarbowl=sugarbowl, cubes=cubes, jug=jug, teapot=teapot, fork=fork, knife=knife, tspoon=tspoon, woodspoon=woodspoon, rollingpin=rollingpin, whisk=whisk,
    apple=apple, apple_b=lambda: apple('8fb03c'), lemon=lemon, lemoncut=lemoncut, fruitbowl=fruitbowl, cherry=cherry, cheese=cheese, bread=bread, crumbs=crumbs, eggcup=eggcup, egg=egg, cookie=cookie, herb=herb, broccoli=broccoli, jar=jar, jar_b=lambda: jar('gloss:7a4a2a', 'BEANS', 'gloss:c8553c'), jar_c=lambda: jar('gloss:a8342c', 'JAM', 'cloth:c8553c'),
    tin=tin, tin_b=lambda: tin('4f7fa6', 'COCOA', 24, 8), tin_c=lambda: tin('6f9a5a', 'MINT', 13, 5.4), shaker=shaker, shaker_b=lambda: shaker('wood:7a4a2a', SILVER), pan=pan, kettle=kettle, ringplate=ringplate, knob=knob, cutboard=cutboard, tap=tap, drops=drops, foam=foam, sponge=sponge, soap=soap, flourhill=flourhill, sieve=sieve, sack=sack, cloth=cloth, cloth_b=lambda: cloth('4f7fa6', seed=2), napkin=napkin, napkin_b=lambda: napkin('d9a83a'),
    cookbook=cookbook, cookbook_b=lambda: cookbook('3f6f7a', 'SOUPS', 48, 36, 5.5), cookbook_c=lambda: cookbook('d0a03a', 'BREAD', 42, 32, 7.5))
# Simple versions for phones and for far away, where they are clearly smaller than what the packer makes by itself.
MODELS |= {n + '~': simple(MODELS[n]) for n in 'tomato rail plate plate_b platestack mug mug_b sugarbowl cubes teapot rollingpin lemon cherry crumbs egg cookie herb broccoli tin tin_b tin_c kettle knob foam sponge sieve sack napkin napkin_b cookbook cookbook_b cookbook_c'.split()}
