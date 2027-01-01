"""Smaller things, used many times. They stand on y = 0."""
from gkit import *
from furniture import wrench, driver, hammer, pliers, carton

def tin(c, r=6., h=12.6, drip=True, lid=False, seed=1, words=None, wire=True):
    """A paint tin of radius r: the label in colour c, paint that ran down, a wire handle."""
    s = low(22, 13); S, L = 'chrome:b9bec4', 'gloss:' + c; o = [lathe([(r * .9, 0), (r * .98, .1), (r, .5), (r * .97, .8), (r * .97, h * .2, L), (r * .97, h * .8, S), (r * .97, h - .8), (r, h - .5), (r, h - .1), (r * .93, h), (r * .88, h - .25)], S, s, 32)]
    o += [lathe([(r * .88, h - .25), (r * .84, h - .5), (r * .6, h - .2), (0, h - .2)], S, s, 40)] if lid else [lathe([(r * .88, h - .25), (r * .86, h - 1.3), (0, h - 1.3)], L, s, 40)]
    if drip:
        g = np.random.default_rng(seed); k = less(8, .5, 4); a0 = g.uniform(0, 6)
        for i in range(k): a = a0 + i * .16; l = g.uniform(.12, .55) * h; q = [(math.sin(a + d) * r * (1.005 if y > -.8 else 1.0), h + y, math.cos(a + d) * r * (1.005 if y > -.8 else 1.)) for d, y in low(((-.09, 0), (-.05, -l * .5), (-.05, -l), (-.025, -l - .4), (.025, -l - .4), (.05, -l), (.05, -l * .5), (.09, 0)), ((-.085, 0), (-.05, -l), (.05, -l), (.085, 0)))]; o.append(facing(P(q, [tuple(range(len(q)))], L, 20), (math.sin(a), 0, math.cos(a))))
    if wire: o += fine(tube([(math.cos(t) * r * 1.06, h * .78 - math.sin(t) * r * .95, math.sin(t) * r * .55) for t in np.linspace(0, math.pi, 9)], .16, S, 4), *[ball(.6, .6, .6, S, 6, 4).at(x * r, h * .78, 0) for x in (-1, 1)])
    if words: o += [p.tf(lambda V: np.column_stack([np.sin(V[:, 0] / r) * r * .985, V[:, 1], np.cos(V[:, 0] / r) * r * .985])) for p in label(words, r * .46, 'gloss:f2efe6', 0, h * .5, 0)]   # bent round the tin
    return o
@model
def tin1(): return tin('c8321e', words='RED', seed=1)
@model
def tin2(): return tin('2c62b4', words='BLUE', seed=2)
@model
def tin3(): return tin('d9a51c', lid=True, drip=False, words='GLOSS', seed=3)
@model
def tin4(): return tin('e6e2d6', seed=4)
@model
def tin5(): return tin('3a8a4a', lid=True, drip=False, seed=5)
def crate(w, h, seed=1):
    """A wooden crate, w wide and deep."""
    g = np.random.default_rng(seed); W = 'wood:b88c58'; o = [box('dark:2a1d12', -w / 2 + .8, .3, -w / 2 + .8, w / 2 - .8, h - .8, w / 2 - .8, 0)]; n = max(2, round(h / 3.6)); s = h / n
    for i in range(n):
        for a in (-1, 1): k = g.uniform(.8, 1.05); o += tone([box(W, -w / 2, i * s + .2, a * (w / 2 - .4) - .4, w / 2, (i + 1) * s - .2, a * (w / 2 - .4) + .4, .12), box(W, a * (w / 2 - .4) - .4, i * s + .2, -w / 2 + .8, a * (w / 2 - .4) + .4, (i + 1) * s - .2, w / 2 - .8, .12)], lambda V, k=k: np.full(len(V), k))
    for i in range(3): x = -w / 2 + .1 + i * w / 3; o += tone([box(W, x, h - .8, -w / 2, x + w / 3 - .2, h, w / 2, .12)], lambda V, i=i: np.full(len(V), .9 + .06 * i))
    return o
@model
def crate1(): return crate(13, 9.6, 1)
@model
def jar():
    """A glass full of screws."""
    return [lathe([(0, 0), (2.5, 0), (2.7, .4), (2.7, 5.2), (2.3, 6)], 'gloss:8c8f8e', less(14, .6), 40), lathe([(2.4, 5.9), (2.5, 6), (2.5, 7.2), (2.3, 7.4), (0, 7.4)], 'gloss:c8321e', less(14, .6), 40), *fine([rod((math.sin(i * 2.4) * 2.6, .8 + i * .5, math.cos(i * 2.4) * 2.6), (math.sin(i * 2.4 + .5) * 2.6, 1.6 + i * .5, math.cos(i * 2.4 + .5) * 2.6), .22, 'chrome:cfd4da', 4) for i in range(8)])]
@model
def mug(): """Brushes and pencils in a tin."""; return [lathe([(2.6, 0), (2.8, .2), (2.8, 6), (2.6, 6.1), (2.5, 1)], 'gloss:3f6f8f', less(14, .6), 40), *[q for i, (c, l) in enumerate((('c8321e', 11), ('d9a51c', 12.5), ('2c62b4', 10), ('e6e2d6', 13))) for q in at([rod((0, 1, 0), (0, l - 2.4, 0), .34, 'wood:b0743c', 5), box('chrome:b9bec4', -.9, l - 3, -.3, .9, l - 1.6, .3, .1), box('cloth:3b2d22', -.85, l - 1.6, -.26, .85, l + .6, .26, .1), *fine(box('gloss:' + c, -.87, l - .5, -.28, .87, l + .7, .28, .1))], x=math.sin(i * 1.7) * 1.2, z=math.cos(i * 1.7) * 1.2, rz=-8 * math.sin(i * 1.7), rx=9 * math.cos(i * 1.7))]]
@model
def vise():
    """A bench vise, jaws to +x ... the screw looks to +z; 9 deep."""
    B, D = 'gloss:2f5f9e', 'metal:8f959b'; s = less(14, .6); return [lathe([(4.2, 0), (4.2, .8), (3, 1.2), (2.6, 2.4), (2.8, 3.2)], B, s, 40, cap=True), box(B, -3, 3, -4.2, 3, 7.4, 1.4, .5), box(B, -3.4, 7, -1.6, 3.4, 10.4, 1, .4), box(D, -3.3, 9.2, .8, 3.3, 11, 1.7, .15), box(B, -1.9, 3.6, 1, 1.9, 6.4, 7, .4), box(B, -3.4, 4, 3.2, 3.4, 10.4, 5.4, .5), box(D, -3.3, 9.2, 2.5, 3.3, 11, 3.3, .15), rod((0, 5, 6.8), (0, 5, 9.6), .8, D, s), rod((-4, 5, 9), (4, 5, 9), .36, CHROME, 6), *[ball(.65, .65, .65, CHROME, 7, 4).at(x, 5, 9) for x in (-4, 4)], box(D, -2, 7.2, -4.4, 2, 8.4, -1.4, .2)]
@model
def toolbox():
    """15 x 18, 7.5 high: carries the road."""
    B = 'gloss:2763ae'; o = [box(B, -7.5, 0, -9, 7.5, 5.2, 9, .4), box('gloss:1f4f8e', -7.3, 5.3, -8.8, 7.3, 7.3, 8.8, .6, 2)]; o += [box('chrome:c9ced4', s * 7.3 - .4, 3.8, z - 1, s * 7.3 + .4, 6.2, z + 1, .15) for s in (-1, 1) for z in (-5, 5)]; return o + [box('dark:1d1e22', -7.8, 2, -3, -7.4, 3.2, 3, .1), box('gloss:e0b020', 7.4, 1.4, -4, 7.6, 3.6, 4, .05), *label('BITS + BOLTS', 1.1, 'dark:1d1e22', 7.64, 2.5, 0, ry=90)]
@model
def kit():
    """A tool box with a handle, for the lower board of the bench."""
    return [box('plastic:c8301c', -12, 0, -6, 12, 9, 6, .6), box('plastic:26282c', -12.3, 9, -6.3, 12.3, 12, 6.3, .8), tube([(-5, 12, 0), (-4.6, 15, 0), (4.6, 15, 0), (5, 12, 0)], .8, 'plastic:26282c', 6), *[box('gloss:e0b020', x - 1.2, 7.6, 6.2, x + 1.2, 10.6, 6.9, .2) for x in (-7, 7)]]
@model
def tub(): """A plastic box with a lid, half transparent ones look like this."""; return [box('plastic:2f7f88', -11, 0, -8, 11, 11, 8, .8, 1), box('plastic:28696f', -11.8, 11, -8.8, 11.8, 12.6, 8.8, .5), *fine([box('plastic:28696f', -11.2, 1, z, 11.2, 10, z + .6, .1) for z in (-8.3, 7.7)]), *label('CABLES', 2.6, 'gloss:e6e2d6', 0, 5.6, 8.35)]
@model
def can(): """A red petrol can, 11 x 6, 17 high."""; R = 'gloss:b8231a'; return [box(R, -5.5, 0, -3, 5.5, 14, 3, .9, 2), *fine(slab(rounded([(-4, 2.4), (4, 2.4), (4, 11.4), (-4, 11.4)], .8), 6.5, 'gloss:a01c15', 'z', .3)), *[tube([(x - 1.6, 13.8, 0), (x - 1.5, 15.8, 0), (x + 1.5, 15.8, 0), (x + 1.6, 13.8, 0)], .5, R, 5) for x in (-2.6, 1)], lathe([(1, 0), (1.1, 1.6), (1.5, 1.7), (1.5, 2.8), (0, 2.9)], 'metal:8f959b', 8).at(4.1, 13.8, 0, rz=-24), *label('FUEL', 2.2, 'gloss:f2efe6', 0, 7, 3.28)]
@model
def bucket(): return [lathe([(0, .2), (4.6, 0), (4.9, .3), (6.2, 10.6), (6.6, 10.8), (6.6, 11.6), (6.1, 11.6), (5, 1.4), (0, 1.2)], 'plastic:2c6a3a', low(20, 16), 40), *fine(tube([(math.cos(t) * 6.6, 10.6 - math.sin(t) * 6, math.sin(t) * 3.4) for t in np.linspace(0, math.pi, 9)], .2, STEEL, 4))]
@model
def cone(): return [box('rubber:26272b', -5.4, 0, -5.4, 5.4, 1.1, 5.4, .3), lathe([(4, 1), (2.75, 6.2, 'gloss:eeece4'), (2.0, 9.4, 'plastic:e04a12'), (.9, 14), (.5, 14.2), (0, 14.1)], 'plastic:e04a12', low(20, 16), 40)]
@model
def oilcan(): return [lathe([(0, 0), (3.2, 0), (3.3, .4), (3.3, 4.4), (1.2, 7), (.7, 8)], 'gloss:3a7a5a', less(14, .6), 50), tube([(0, 7.6, 0), (.6, 10, 0), (3.4, 13.4, 0), (5, 14.4, 0)], [.6, .5, .32, .22], CHROME, 6, 6), *fine(tube([(-3, 1.6, 0), (-5, 3, 0), (-4.4, 5.4, 0), (-1.4, 6.4, 0)], .3, 'gloss:3a7a5a', 5, 6))]
@model
def radio():
    """An old radio for the bench."""
    return [box('wood:7a4a28', -7, 0, -2.6, 7, 8.4, 2.6, .7, 2), box('cloth:b79f6c', -6.2, .9, 2.5, 1.4, 7.5, 2.75, .1), box('gloss:e9dfc2', 1.9, 4.6, 2.5, 6.2, 7.5, 2.8, .1), *[lathe([(0, .9), (.8, .9), (.95, .2), (1, 0)][::-1], 'dark:1d1a18', 10, axis='z').at(x, 2.6, 2.6) for x in (2.9, 5.3)], box('glow:c07a20', 2.3, 5.9, 2.75, 5.8, 6.3, 2.9, 0), rod((5, 8.2, -1.4), (9.6, 17, -1.6), .16, CHROME, 4), *fine([box('wood:5f3a20', -6, 1.6 + i * 1.3, 2.7, 1.2, 1.9 + i * 1.3, 2.95, 0) for i in range(5)])]
@model
def loose():
    """Tools that were left on the floor, in a circle of 9."""
    return at(hammer(13), x=-5, y=1.1, z=-3, rx=90, ry=34) + at(driver(10, 'd9a51c', .9), 3, .9, -6, rx=90, ry=-40) + at(wrench(13), 2, 0, 4, ry=25) + [lathe([(.5, 0), (1, 0), (1, .8), (.5, .8)], STEEL, 6, 20).at(x, 0, z, ry=x * 30) for x, z in ((-3, 3), (-5.4, 4.6), (6.8, -1))] + [rod((5, .5, 1), (8.6, .5, 2.6), .42, STEEL, 6), lathe([(0, 0), (1, 0), (1, .7), (0, .7)], STEEL, 6, 20, 'x').at(4.5, .9, .8, ry=-24)]
@model
def sockets(): return at(wrench(10), 0, 0, 0, ry=70) + at(pliers('c42018'), 5, .5, 2, rx=90, ry=150) + [lathe([(1, 0), (1, 1.3), (.75, 1.4), (.75, 2.4), (.45, 2.4), (.4, 1)], 'chrome:d5dae0', 9, 40).at(x, 0, z) for x, z in ((-4, 2), (-5.6, -1))]
