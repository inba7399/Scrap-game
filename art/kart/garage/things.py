"""What belongs to one of the tracks (PROPS), what moves, and the things along the front wall."""
from gkit import *
from small import tin, pliers, wrench

def folds(V, amp, n, top, seed=1, w=1.):
    """Cloth that hangs: waves along x that open downwards."""
    t = np.clip((top - V[:, 1]) / 30, 0, 1) ** .7; o = V.copy(); o[:, 2] += amp * t * (np.sin(V[:, 0] * n + .8 * np.sin(V[:, 1] * .09 + seed)) + .4 * np.sin(V[:, 0] * n * 2.3 + 1.3 + V[:, 1] * .03)); return o
@model
def dust():
    """The dust sheet before the ladder way: 26 wide along x, from 0 down to -60, hung over a bar."""
    n, m = low(26, 13), low(14, 7); w = 'cloth:cfc8b8'; f = lambda V: folds(V, .62, .95, 0); hem = lambda V: f(np.column_stack([V[:, 0], V[:, 1] - 1.2 * np.clip(-V[:, 1] - 50, 0, 10) / 10 * np.sin(V[:, 0] * .5), V[:, 2]]))
    o = tone(sheet(w, (-13, -60, .35), (26, 0, 0), (0, 60, 0), n, m, hem, True, 70), lambda V: (.74 + .26 * smooth(-62, -20, V[:, 1])) * (1 + .22 * np.clip(V[:, 2] / .9, -1, 1)) * (1 - .25 * smooth(.5, .9, noise(V, .2, 4))))
    return o + [rod((-14.5, .2, 0), (14.5, .2, 0), .55, 'wood:a5794c', 6), *[rod((x, .2, 0), (x, 25, 0), .14, 'cloth:b79f6c', 4) for x in (-12.6, 12.6)], *fine(*[box('wood:c9a064', x - .35, -1.6, -.6, x + .35, 1.1, .7, .1) for x in (-9, -3, 3.4, 9.2)])]
@model
def blanket():
    """An old chequered blanket over a line: 15 wide along x, 34 long, hung at y = 0; the line is 17 long."""
    n, m = low(22, 11), 22; R, C, B = 'cloth:8f2a26', 'cloth:d8c9a4', 'cloth:2c3f5c'; f = lambda V: folds(V, .5, 1.05, 0, 3); o = []
    for p in sheet(R, (-7.5, -33.4, .5), (15, 0, 0), (0, 33.4, 0), n, m, None, True, 70):
        c = p.V[np.array(p.T)].mean(1); i, j = np.floor((c[:, 0] + 7.5) / 15 * 11).astype(int), np.floor((c[:, 1] + 33.4) / 33.4 * 22).astype(int); p.M = [B if (a % 4 == 1 and b % 4 == 1) else C if a % 4 == 1 or b % 4 == 1 else R for a, b in zip(i, j)]; o.append(p.tf(f).paint(lambda V: (.7 + .3 * smooth(-34, -12, V[:, 1])) * (1 + .25 * np.clip((V[:, 2] - .5) / .8, -1, 1))))
    return o + [box(R, -7.5, -.5, -.4, 7.5, .3, .9, .2), rod((-9, 0, 0), (9, 0, 0), .2, 'cloth:d8d2c2', 5), *[box('wood:d2aa70', x - .3, -1.5, -.6, x + .3, 1., 1.1, .1) for x in (-6, 0, 6)]]
@model
def line(): """The two posts of the washing line, 17.6 apart; the line hangs 34 above y = 0."""; return [q for s in (-1, 1) for q in (box('wood:8a6844', s * 9.4 - .8, -3, -.8, s * 9.4 + .8, 36, .8, .2), box('wood:8a6844', s * 9.4 - 2.6, 32.8, -.6, s * 9.4 + 2.6, 34.4, .6, .15), box('concrete:8f8a80', s * 9.4 - 2, -3, -2, s * 9.4 + 2, -1.4, 2, .2))]
@model
def bags():
    """Two folded garden chairs and a bag of soil: 6 x 34, top 26; they look to both sides."""
    o = []; W, M = 'wood:b8895a', 'gloss:4f534e'
    for z, c, k in ((-9.6, 'c8553a', 0), (5.8, '3f7f9a', 1)):
        f = [*[box(W, -.7, -3, s * 6.4 - .7, .7, 26, s * 6.4 + .7, .2) for s in (-1, 1)], box(W, -.7, 24, -6.4, .7, 26, 6.4, .2), box(W, -.7, 2, -6.4, .7, 3.6, 6.4, .2), *[box('wood:9c7247', -2.3, -3, s * 5 - .7, -.9, 21, s * 5 + .7, .2) for s in (-1, 1)], box('wood:9c7247', -2.3, 19.6, -5, -.9, 21, 5, .2)]
        f += [box('cloth:' + (c if i % 2 else 'e6dcc2'), -.35, 3.6, -5.6 + 2.24 * i, .35, 24.2, -5.6 + 2.24 * (i + 1), 0) for i in range(5)]; o += at(f, x=.9, z=z, rz=2.5 if k else -2)
    b = lambda V: V * (1 - .16 * (np.abs(V[:, 1:2] - 7) / 10) ** 2 * A(0, 0, 1)); s = ball(2.9, 11.4, 5, 'plastic:3a6a34', less(14, .7), less(10, .6)).tf(lambda V: np.column_stack([np.sign(V[:, 0]) * np.abs(V[:, 0] / 2.9) ** .7 * 2.9, np.sign(V[:, 1]) * np.abs(V[:, 1] / 11.4) ** .6 * 9.4, np.sign(V[:, 2]) * np.abs(V[:, 2] / 5) ** .6 * 5]))
    return o + [s.at(.1, 6.4, 13.2), *[box('gloss:e6dcc2', x - .1, 3, 9.6, x + .1, 11, 16.8, 0) for x in (-2.86, 3.02)], *label('SOIL', 2.4, 'gloss:2f5a2a', 3.16, 7, 13.2, ry=90), *label('SOIL', 2.4, 'gloss:2f5a2a', -3., 7, 13.2, ry=-90)]
@model
def steps():
    """A stepladder, 19 wide along x, 24 along z, top 52. One drives below it along z: nothing under y 10 but the four feet."""
    Y, S, D = 'gloss:e0a81c', 'metal:a7adb3', 'rubber:26272b'; o = []
    for s in (-1, 1):
        for d in (-1, 1): a, b = A(s * 8.5, -2, d * 11), A(s * 7.2, 50, d * 2.6); o += [tube([a, b], (1.1, .55), Y if d > 0 else S, 4, up=(1, 0, 0), sharp=30), box(D, a[0] - 1, -3, a[2] - 1, a[0] + 1, -.6, a[2] + 1, .25)]
    for i in range(5): y = 11.6 + 8 * i; t = (y + 2) / 52; z = 11 - 8.4 * t; w = 8.5 - 1.3 * t; o += [box(S, -w, y - .9, z - 2.6, w, y, z + 2, .2), *fine(box('rubber:3a3b3f', -w + 1, y - .02, z - 2.2, w - 1, y + .08, z + 1.6, 0))]
    o += [box('plastic:c8301c', -8, 49.6, -4.4, 8, 52, 5, .6), box(S, -7.9, 24, -7.4, 7.9, 25.4, -6.8, .1), box(S, -8.2, 11.4, -9.3, 8.2, 12.8, -8.7, .1)]; o += [rod((s * 8.1, 21, 7.4), (s * 8.1, 21, -7.6), .25, S, 4) for s in (-1, 1)]
    return o + fine([blot('gloss:e6e2d6', 1, 1, 1.2, 0, 10, 4).at(0, 52.05, 0), blot('gloss:2c62b4', -4, 2, .8, 0, 10, 5).at(0, 52.05, 0)])
@model
def block(): return [q for i, k in enumerate((1., .9)) for q in tone([box('wood:b98d5c', -6 + .3 * i, 3.55 * i, -7 + .2 * i, 6 - .2 * i, 3.55 * i + 3.5, 7, .25)], lambda V, k=k: np.full(len(V), k))]
@model
def worklamp():
    """Hangs on its cable: y = 0 is the lower end, the lamp 8 high, the cable 90."""
    c = [(math.sin(a) * 1.5, math.cos(a) * 1.5) for a in np.arange(6) * TAU / 6]; return [lathe([(0, .9), (.75, 1.3), (.95, 2.6), (.8, 4), (.5, 5)], 'glow:ffd84a', less(10, .7), 70), lathe([(.9, 4.9), (1.05, 5.1), (1.05, 7.2), (.6, 8.2), (.3, 9)], 'plastic:d8481a', less(12, .6), 40), *[tube([(x * .25, .1, z * .25), (x, 1, z), (x, 4.4, z), (x * .68, 5.4, z * .68)], .12, CHROME, 4) for x, z in c], *fine(ring(1.5, .12, CHROME, 12, 4).at(0, 2.6, 0)), lathe([(1.1, 5), (2.6, 3.6), (2.7, 3.7), (1.2, 5.2)], 'chrome:dfe4ea', less(14, .6), 40, turn=0), rod((0, 8.6, 0), (0, 92, 0), .17, 'dark:17181b', 5)]
@model
def lantern():
    """Stands on the floor, 8.4 high, its light at 5 to 7.4."""
    D = 'dark:22252a'; return [lathe([(1.3, 0), (1.3, .5), (.4, .9), (.35, 4.4), (1.1, 4.7), (1.1, 5)], D, less(10, .6), 40), box('glow:ffd84a', -.66, 5, -.66, .66, 7.1, .66, .1), *[box(D, x - .1, 5, z - .1, x + .1, 7.2, z + .1, 0) for x in (-.8, .8) for z in (-.8, .8)], lathe([(1.5, 7.1), (1.5, 7.3), (.4, 8.2), (.2, 8.5), (0, 8.5)], D, 4, 30, turn=45)]
@model
def hoist():
    """A workshop crane: the boom's end is at x = 0, y = 0 (36 above its feet plus what h says); it stands at +x and looks to -x. Feet at y = -38.3."""
    R, S = 'gloss:b3181a', 'metal:8f959b'; F = -38.3; o = [box(R, 20, F + 1.6, -1.8, 24, 2, 1.8, .3), box(R, 22, F + .9, -8, 26, F + 3.9, 8, .3)]
    for s in (-1, 1): o += [box(R, 9, F + 1, s * 7 - 1.1, 25, F + 3, s * 7 + 1.1, .25), *[lathe([(0, -.6), (1.1, -.6), (1.1, .6), (0, .6)], RUBBER, 8, axis='z').at(x, F + 1.1, s * 7) for x in (10, 24)], rod((22.6, F + 3, s * 7), (22, F + 15, s * 1.6), .7, R, 5)]
    o += [tube([(24, 3.4, 0), (8, 3.2, 0)], (1.5, 1.7), R, 4, up=(0, 1, 0), sharp=30), tube([(9, 3.2, 0), (-1.2, 2.2, 0)], (1.0, 1.2), S, 4, up=(0, 1, 0), sharp=30), box(R, 21, 1, -2.4, 25, 5.4, 2.4, .3), rod((21, F + 20, 0), (16, -8, 0), 1.5, 'dark:222429', less(10, .6)), rod((16, -8, 0), (12.6, 2.2, 0), .7, CHROME, 6), rod((21, F + 21, 0), (30, F + 26, 0), .5, CHROME, 5), rod((29, F + 25.5, 0), (34, F + 28.3, 0), .8, RUBBER, 6), lathe([(0, -1), (1, -1), (1, 1), (0, 1)], S, 8, axis='z').at(0, .8, 0), box(S, -1.2, -.2, -1.4, 1.2, 2.6, -1, .1), box(S, -1.2, -.2, 1, 1.2, 2.6, 1.4, .1)]
    return o + fine(box('gloss:e0b020', 19.9, -14, -1.5, 20.1, -4, 1.5, 0), text('1 T', 2, 'dark:1d1e22').at(rz=90).at(ry=-90).at(19.85, -9, 0))
@model
def hook():
    """Hangs 24 above its middle on a chain; the block and the hook fill a ball of 1.7."""
    o = []; n = low(20, 13); s = 22.3 / n
    for i in range(n): y = 1.9 + s * i; l = s * .78; q = [(x * .42, y + l * .5 + h * l * .62, 0) for x, h in ((1, -.55), (1, .55), (.5, 1), (-.5, 1), (-1, .55), (-1, -.55), (-.5, -1), (.5, -1))]; o += at([tube(q, .17, 'chrome:b9bec4', low(5, 3), closed=True, up=(0, 0, 1))], ry=90 * (i % 2))
    o += [box('gloss:e0b020', -1.15, .1, -.8, 1.15, 1.9, .8, .3), *[box('dark:17181b', x - .18, .08, -.84, x + .18, 1.92, .84, 0).at(rz=0) for x in (-.5, .5)], lathe([(0, -1), (.45, -1), (.5, -.8), (.5, .8), (.45, 1), (0, 1)], STEEL, 8, axis='z').at(0, 1, 0)]
    a = np.linspace(rad(90), rad(-165), less(14, .6)); q = [(0, .2, 0), (0, -.3, 0)] + [(math.cos(t) * .95, -1. + math.sin(t) * .72, 0) for t in a[2:]]; r = np.interp(np.linspace(0, 1, len(q)), [0, .5, .8, 1], [.3, .42, .34, .08]); return o + [tube(q, r, 'chrome:dfe4ea', low(8, 7), None, 'fp', up=(0, 0, 1), sharp=80)]
@model
def tyre():
    """The small tyre that rolls down the spiral: radius 1.7, axis x, its middle at 0."""
    n = low(30, 22); R = 1.7; o = [lathe([(1.0, -.55), (1.1, -.68), (1.4, -.72), (1.6, -.6), (R, -.42), (R, -.08), (1.62, -.05), (1.62, .05), (R, .08), (R, .42), (1.6, .6), (1.4, .72), (1.1, .68), (1.0, .55)], 'rubber:2a2a2d', n, 40, 'x')]
    o += [lathe([(1.02, -.56), (1.02, .56)][::-1], 'chrome:d2d7dd', n, 40, 'x'), lathe([(0, -.42), (.34, -.42), (.4, -.3), (.4, .3), (.34, .42), (0, .42)], 'gloss:f2b41a', less(12, .7), 40, 'x'), *[box('gloss:f2b41a', -.34, .3, -.13, .34, 1.02, .13, 0).at(rx=i * 72) for i in range(5)], *[lathe([(1.2, s * .69), (1.3, s * .735), (1.36, s * .715)][::s], 'gloss:f0ede2', n, 60, 'x') for s in (-1, 1)]]
    return o + fine([box('rubber:1f1f22', -.5, 1.66, -.06, .5, 1.74, .06, 0).at(rx=i * 20) for i in range(18)])
@model
def tin_():
    """The tin that rolls over the bench: radius 1.8, 4.2 long, axis x, its middle at 0."""
    n = low(24, 20); S, L = 'chrome:c3c8ce', 'gloss:3aa655'; o = [lathe([(0, -1.9), (1.6, -1.9), (1.66, -2.1), (1.8, -2.1), (1.8, -1.9), (1.74, -1.8, L), (1.74, 1.7, S), (1.8, 1.8), (1.8, 2.1), (1.6, 2.1), (1.5, 1.95), (0, 1.95)], S, n, 40, 'x')]
    return o + [lathe([(1.765, -.5), (1.765, .5)], 'gloss:f4efdf', n, 40, 'x'), *[lathe([(1.77, x - .1), (1.77, x + .1)], 'gloss:f2b41a', n, 40, 'x') for x in (-1., 1.)], *fine(*[text('PAINT', .8, 'dark:1d2a22').at(0, 0, 1.79, 0, 0).at(rx=r) for r in (0, 180)])]


# ---------------------------------------------------------------- along the walls and on the floor
@model
def bicycle():
    """68 long along x, front at +x, leaning a little to -z when placed so; wheels of radius 13.5."""
    C, K = 'gloss:1f8f96', 'dark:1b1c20'; o = []; n = low(32, 22); W = ((-21, 13.5), (21.5, 13.5)); bb, seat, head, fork = A(-3.5, 11.5, 0), A(-10.5, 33, 0), A(14.5, 33, 0), A(16, 27, 0)
    for x, y in W:
        o += [lathe([(12.1, -.7), (12.9, -.75), (13.5, -.3), (13.5, .3), (12.9, .75), (12.1, .7)], RUBBER, n, 50, 'z').at(x, y), lathe([(12.1, .55), (11.6, .5), (11.6, -.5), (12.1, -.55)], CHROME, n, 50, 'z').at(x, y), lathe([(0, -2), (1, -1.6), (.9, 0), (1, 1.6), (0, 2)], CHROME, 7, 40, 'z').at(x, y)]
        k = low(18, 9); o += [rod((x + math.cos(a) * .9, y + math.sin(a) * .9, (-1) ** i * 1.3), (x + math.cos(a + .1) * 11.7, y + math.sin(a + .1) * 11.7, 0), .11, 'chrome:cfd4da', 3) for i, a in enumerate(np.arange(k) * TAU / k)]
    o += [rod(bb, seat + A(-.6, 2, 0), .95, C, 8), rod(seat, head, .9, C, 8), rod(bb, fork, 1.05, C, 8), rod(head + A(-.7, 2.4, 0), fork + A(.5, -1, 0), 1.2, C, 8)]
    for s in (-1, 1): o += [rod(bb + A(0, 0, s * .8), A(-21, 13.5, s * 1.9), .6, C, 6), rod(seat + A(.2, -1, s * .8), A(-21, 13.5, s * 1.9), .5, C, 6), tube([fork + A(.5, -1, s * 1.2), A(18, 20, s * 1.7), A(21.5, 13.5, s * 1.7)], .6, C, 6, 4)]
    o += [rod(seat, seat + A(-1.4, 5, 0), .6, CHROME, 7), box(K, -19, 37.6, -2.6, -7, 39.6, 2.6, .9, 2).tf(lambda V: np.column_stack([V[:, 0], V[:, 1], V[:, 2] * np.interp(V[:, 0], [-19, -14, -7], [1.35, 1.1, .35])])), rod(head + A(-.6, 2, 0), head + A(-1.6, 6, 0), .7, CHROME, 7), tube([(9, 41, -12), (13, 41.4, -8), (13.6, 39.4, 0), (13, 41.4, 8), (9, 41, 12)], .55, CHROME, 6, low(12, 6)), *[rod((11.4, 41.2, s * 9), (7.6, 40.8, s * 13), .85, K, 7) for s in (-1, 1)]]
    o += [lathe([(3.1, -.2), (4.4, -.2), (4.4, .2), (3.1, .2), (3.1, -.2)], CHROME, low(24, 20), 30, 'z').at(bb[0], bb[1], 2.2), rod(bb + A(0, 0, 2.6), bb + A(4.6, -5, 2.8), .5, CHROME, 5), rod(bb - A(0, 0, 2.6), bb - A(4.6, -5, 2.8), .5, CHROME, 5), box(K, 0.4 - 1.5, 5.4, 3, 0.4 + 2.5, 6.8, 7, .2), box(K, -9, 15.8, -7, -5, 17.2, -3, .2), tube([(-3.5, 15.7, 2.2), (-21, 15.3, 2.2)], .22, K, 4), tube([(-3.5, 7.3, 2.2), (-21, 11.7, 2.2)], .22, K, 4)]
    return o + fine([ball(1.6, 1.6, 1.2, CHROME, 9, 6).at(17, 35, 0), box('glow:c8b070', 18, 34, -1, 18.5, 36, 1, .1), tube([(12, 41, 7), (16, 37, 5), (15, 30, 2), (4, 21, 1.4)], .16, K, 4, 8)])
@model
def mower():
    """A lawn mower, 50 along x with its bar, 22 wide; the deck looks to +x."""
    R, K = 'gloss:c8401a', 'dark:1f2024'; o = [box(R, -13, 3, -10, 13, 7.6, 10, 1.6, 2), box('gloss:a83312', -11, 7.2, -8, 11, 9, 8, .8), lathe([(0, 0), (6.6, 0), (6.8, .8), (6.4, 5), (4.6, 7), (4.6, 8), (0, 8.4)], K, less(18, .6), 40).at(1, 8.6, 0), box('gloss:e0b020', -6, 14, -2.6, 7.6, 15.2, 2.6, .5), box('metal:7c8288', 6, 9, -4, 11, 13, 4, .6), lathe([(0, 0), (1.5, 0), (1.5, 1), (0, 1.2)], 'gloss:c8401a', 9, 30).at(-5, 12.6, 6)]
    for x in (-10.5, 10.5):
        for s in (-1, 1): o += [lathe([(0, -1), (2.6, -1), (4.2, -1.2), (4.4, -.8), (4.4, .8), (4.2, 1.2), (2.6, 1), (0, 1)], RUBBER, less(16, .6), 40, 'z').at(x, 4.4, s * 11.4), lathe([(0, 1.05), (2.4, 1.05), (2.6, .9)][::-1], 'gloss:e6e2d6', 10, 40, 'z').at(x, 4.4, s * 11.4) if s > 0 else lathe([(2.6, -.9), (2.4, -1.05), (0, -1.05)][::-1] and [(0, -1.05), (2.4, -1.05), (2.6, -.9)], 'gloss:e6e2d6', 10, 40, 'z').at(x, 4.4, s * 11.4)]
    o += [tube([(-12, 7, s * 8), (-24, 24, s * 8), (-34, 38, s * 8)], .6, CHROME, 6) for s in (-1, 1)] + [rod((-34, 38, -8), (-34, 38, 8), .9, RUBBER, 7), rod((-24, 24, -8), (-24, 24, 8), .4, CHROME, 5)]; return o + [box('cloth:2b2c30', -30, 6, -8.4, -13, 17, 8.4, 2.4, 2), box(K, -31, 16, -8.8, -12.6, 18, 8.8, .5)]
@model
def broom():
    """Leans on nothing: stands straight, 62 high, the bristles to the floor."""
    return [rod((0, 10, 0), (0, 62, 0), .75, 'wood:c19a5e', 7), box('wood:a5713c', -7, 7.4, -1.6, 7, 10.4, 1.6, .5), *[box('plush:b8402a', -6.8 + 3.4 * i + .1, 0, -1.9, -6.8 + 3.4 * i + 3.3, 7.6, 1.9, .3) for i in range(4)], ball(.9, .9, .9, 'gloss:b3181a', 7, 5).at(0, 62, 0)]
@model
def rake(): return [rod((0, 4, 0), (0, 64, 0), .7, 'wood:b58a52', 7), box('metal:6b7075', -8, 3, -.5, 8, 4.4, .5, .15), *[tube([(x, 3.4, 0), (x, 2.4, 1), (x * 1.05, 0, 1.6)], .25, 'metal:6b7075', 4) for x in np.linspace(-7.4, 7.4, low(11, 7))]]
@model
def shovel(): return [rod((0, 16, 0), (0, 54, 0), .8, 'wood:a5713c', 7), slab(rounded([(-4.6, 17), (-4.8, 7), (0, 0), (4.8, 7), (4.6, 17)], 1.6), .5, 'metal:80868c', 'z', .1), tube([(0, 54, 0), (-2.6, 56, 0), (-2.8, 59, 0), (2.8, 59, 0), (2.6, 56, 0), (0, 54, 0)], .6, 'dark:1d1e22', 6)]
@model
def bin_():
    """A green bin on wheels, 24 x 26, 42 high, front to +z."""
    G = 'plastic:2f5f46'; b = ck.box(23, 38, 25, G, 1.4, 1, (1.04, 1.06)); return [b.at(0, 20, 0), box('plastic:274f3b', -12.6, 39, -14, 12.6, 41.6, 14, .9), rod((-9, 38.5, -15), (9, 38.5, -15), .9, G, 6), *[lathe([(0, -1), (3.2, -1), (3.4, -.6), (3.4, .6), (3.2, 1), (0, 1)], RUBBER, less(12, .7), 40, 'x').at(x, 3.4, -11.6) for x in (-11, 11)], *fine(box('plastic:35694e', -8, 12, 12.6, 8, 24, 13.2, .4), text('LEAVES', 3, 'gloss:dfe6da').at(0, 30, 13.2))]
@model
def fridge():
    """An old round fridge, 26 x 26, 68 high, front to +x."""
    W = 'gloss:d9e2da'; o = [box(W, -13, 1, -13, 12, 68, 13, 2.6, 2), box(W, 11.4, 3, -12.6, 14, 47, 12.6, 1.2, 2), box(W, 11.4, 48.4, -12.6, 14, 66.6, 12.6, 1.2, 2), box('chrome:dfe4ea', 14, 30, 8.4, 15.6, 43, 9.8, .4), box('chrome:dfe4ea', 14, 51, 8.4, 15.6, 60, 9.8, .4), *[box('dark:222326', x, -3, z, x + 3, 1.4, z + 3, 0) for x in (-12, 8) for z in (-12, 9)]]
    return o + [box('gloss:' + c, 14, y, z, 14.25, y + h, z + w, 0) for c, y, z, w, h in (('f2e08a', 34, -8, 6, 6), ('e88a6a', 26, -3, 5, 6.5), ('8ac0d8', 54, -7, 6, 5))] + fine([box('gloss:b3181a', 14.2, 39, -5.6, 14.6, 40, -4.6, .1), box('gloss:2c62b4', 14.2, 31.4, -1, 14.6, 32.4, 0, .1)])
@model
def lumber():
    """Boards that lean on a wall at z = 0: 30 wide, up to 88 high, their feet 10 before it."""
    g = np.random.default_rng(4); o = []; x = -15
    for i in range(7): w = g.uniform(3, 6.4); h = g.uniform(58, 88); t = g.uniform(1.2, 2.2); a = math.degrees(math.atan2(9 - i % 3, h)); k = g.uniform(.72, 1.08); o += tone(at([box(['wood:b98d5c', 'wood:a5794c', 'wood:c9a574'][i % 3], -w / 2, 0, -t, w / 2, h, 0, .2)], x=x + w / 2, z=10 - i % 3, rx=-a, rz=g.uniform(-2, 2)), lambda V, k=k: k * (.75 + .25 * smooth(0, 24, V[:, 1]))); x += w * .9
    return o
@model
def jack():
    """A trolley jack, 30 long along x, its bar 34 up; the pad at +x."""
    R, S = 'gloss:b3181a', 'metal:8f959b'; o = [box(R, -14, 1.6, s * 4.2 - .6, 14, 5.2, s * 4.2 + .6, .3) for s in (-1, 1)] + [box(R, -13, 2, -4, -5, 6.4, 4, .5), box('gloss:8e1215', -6, 2.6, -3, 9, 4.4, 3, .2), tube([(-6, 5, 0), (11, 9.6, 0)], (2.1, 1.1), R, 4, up=(0, 1, 0), sharp=30), lathe([(0, 0), (1.5, 0), (1.5, 1), (3, 1.4), (3, 2.3), (2.2, 2.3), (2.1, 1.9), (0, 1.9)], S, less(14, .6), 40).at(11.4, 9.6, 0), rod((-9, 5, 0), (3, 5.6, 0), 1.4, CHROME, less(10, .6))]
    o += [lathe([(0, -1), (2.3, -1), (2.3, 1), (0, 1)], S, less(12, .6), 40, 'z').at(12.6, 2.3, s * 6) for s in (-1, 1)] + [lathe([(0, -.7), (1.7, -.7), (1.7, .7), (0, .7)], RUBBER, less(10, .6), 40, 'z').at(-12.6, 1.7, s * 5.8) for s in (-1, 1)]; return o + [rod((-11, 6, 0), (-27, 31, 0), .8, 'chrome:cfd4da', 7), rod((-25, 28, 0), (-30, 35.6, 0), 1.3, RUBBER, 8), box('gloss:e0b020', -3, 3, 4.75, 7, 4.4, 4.9, 0)]
@model
def ball_(): """A rubber ball for the garden."""; return [P(p.V, p.T, [['gloss:c8321e', 'gloss:f0ede2', 'gloss:2c62b4'][int((math.degrees(math.atan2(*(p.V[list(t)].mean(0)[[0, 2]]))) % 360) // 60) % 3] for t in p.T], 80).at(0, 5, 0) for p in [ball(5, 5, 5, 'gloss:ffffff', less(18, .67, 12), less(10, .6))]]
@model
def sign():
    """A round tin sign for a wall, 34 wide, its back at z = 0."""
    s = low(40, 26); return [lathe([(17, 0), (17.2, .5), (16.6, .9, 'gloss:efe6cf'), (14.8, .8, 'gloss:b3181a'), (14.2, .8, 'gloss:22406e'), (0, .8)], 'gloss:b3181a', s, 40, 'z'), box('gloss:efe6cf', -19, -4.6, .8, 19, 4.6, 1.6, .2), box('gloss:b3181a', -18.2, -3.9, 1.5, 18.2, 3.9, 1.75, 0), text('PIT STOP', 6.2, 'gloss:f6efdc', 1, .06).at(0, 0, 1.85), *fine(text('GARAGE', 3.4, 'gloss:f6efdc').at(0, -9, .95), slab([(math.sin(a) * r, 9.4 + math.cos(a) * r) for a, r in [(k * TAU / 10, 3.6 if k % 2 == 0 else 1.5) for k in range(10)]], .2, 'gloss:f2b41a', 'z').at(0, 0, .9))]
@model
def clock():
    """A round clock for the wall, 16 wide."""
    s = low(32, 22); return [lathe([(8, 0), (8.2, .6), (8, 1.6), (7.2, 1.8), (7.1, 1.2, 'gloss:efece0'), (0, 1.1)], 'gloss:2b2d33', s, 40, 'z'), box('dark:1b1c20', -.3, -.8, 1.2, .3, 5.6, 1.45, 0).at(rz=-62), box('dark:1b1c20', -.4, -.8, 1.2, .4, 4, 1.5, 0).at(rz=48), *fine(*[box('dark:1b1c20', -.25, 5.7, 1.1, .25, 6.8, 1.3, 0).at(rz=30 * i) for i in range(12)])]
