"""The sunny garden behind the gate, and everything that grows."""
from gkit import *
TERRA, SOIL, LEAF = 'stone:b5623a', 'cloth:3a281c', 'leaf:4c8a34'

def leaf(L, w, bend=.5, mat=LEAF, n=4, fold=.25):
    """A leaf from the origin along +z, drooping, seen from both sides."""
    n = less(n, .5, 2); t = np.linspace(0, 1, n + 1); W = w * np.sin(np.pi * np.clip(t * .92 + .06, 0, 1)) ** .8; y = L * (t * bend * .9 - t ** 2 * bend * 1.5); V = []; F = []
    for i in range(n + 1): V += [(-W[i], y[i] + W[i] * fold, L * t[i]), (0, y[i], L * t[i]), (W[i], y[i] + W[i] * fold, L * t[i])]
    for i in range(n): a = 3 * i; F += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    p = P(V, F, mat, 60); up = facing(p, (0, 1, 0)); return [up, P(up.V, [q[::-1] for q in up.T], mat, 60)]
def pot(r, h, mat=TERRA): s = low(20, 16); return [lathe([(0, 0), (r * .68, 0), (r * .72, .3), (r * .92, h * .78), (r, h * .8), (r * 1.02, h), (r * .9, h), (r * .88, h * .9, SOIL), (0, h * .92)], mat, s, 35)]
def leaves(n, L, w, r0, y0, rise, g, mat=LEAF, spread=(.1, 1.), dark=.55):
    """A bunch of leaves that stand in all directions."""
    o = []; n = low(n, round(n * .6))
    for i in range(n): f = g.uniform(*spread); a = i * 2.39996 + g.uniform(-.3, .3); k = g.uniform(.75, 1.15); o += tone(at(leaf(L * k, w * k, .55 * f + .1, mat), rx=-math.degrees((1 - f) * 1.25), ry=math.degrees(a), x=math.sin(a) * r0 * f, z=math.cos(a) * r0 * f, y=y0 + rise * (1 - f)), lambda V, c=g.uniform(.8, 1.2): c * (dark + (1 - dark) * smooth(y0 - 2, y0 + L * .5, V[:, 1])))
    return o
@model
def plant1(): g = np.random.default_rng(2); return pot(8, 12) + leaves(26, 24, 4.2, 3, 11, 9, g) + [rod((0, 10, 0), (0, 22, 0), .7, 'leaf:5d7a34', 5)]
@model
def plant2():
    """Long narrow leaves."""
    g = np.random.default_rng(4); return pot(6.5, 10, 'stone:3f6f86') + leaves(24, 26, 1.7, 2.4, 9, 2, g, 'leaf:6a9a40', (.0, .8))
def crown(at_, r, n, size, seed, core, mat, squash=.92):
    """Leaves all over a dark ball: bushes, and the heads of trees."""
    g = np.random.default_rng(seed); c0 = A(at_); o = [ball(r * .84, r * .77, r * .84, core, low(9, 7), low(6, 4)).at(*at_)]; big = low(1, 1.55)
    for i in range(n):
        z = 1 - 1.75 * (i + .5) / n; a = i * 2.39996; h = math.sqrt(max(0, 1 - z * z)); d = A(h * math.sin(a), z, h * math.cos(a)); k = size * g.uniform(.8, 1.2) * big; u = unit(np.cross(d, (.3, 1, .2))); v = np.cross(d, u); q = c0 + d * r * g.uniform(.80, 1.04) * A(1, squash, 1); w = d * size * g.uniform(-.3, .47); c = g.uniform(.72, 1.25) * (.66 + .34 * (z + 1) / 2)
        o.append(facing(P([q - u * k - w, q - v * .62 * k, q + u * k + w, q + v * .62 * k], [(0, 1, 2, 3)], mat, 20, N=np.tile(unit(d + A(0, .4, 0)), (4, 1))), d).paint(lambda V, c=c: np.tile(A(c * .95, c, c * .8), (len(V), 1))))
    return o
@model
def bush():
    """A ball of leaves of radius 14, for the fence and the beds."""
    return crown((0, 10, 0), 12, low(74, 26), 3.4, 6, 'leaf:2c5a24', LEAF)
@model
def roses():
    g = np.random.default_rng(9); o = [*MAKE['bush']()]
    for i in range(low(16, 8)): z = 1 - 1.3 * (i + .5) / low(16, 8); a = i * 2.39996 + 1; r = math.sqrt(1 - z * z); o.append(lathe([(1.5, -.6), (2.2, .3), (1.5, 1.1), (.6, .7), (0, .9)], 'leaf:' + ['d8405a', 'e88aa0', 'f0d8d0'][i % 3], less(7, .8, 5), 60).at(r * math.sin(a) * 12.6, 10 + z * 11.8, r * math.cos(a) * 12.6, rx=40 * math.cos(a), rz=-40 * math.sin(a)))
    return o
@model
def tree():
    """A tree behind the fence, 120 high."""
    g = np.random.default_rng(8); o = [tube([(0, 0, 0), (1, 30, 1), (-1, 62, 0)], [5, 3.6, 2.6], 'wood:5a4432', 7, 4)]; o += fine(rod((0, 50, 0), (16, 76, 6), 1.8, 'wood:5a4432', 5), rod((0, 46, 0), (-18, 72, -8), 1.8, 'wood:5a4432', 5))
    for i, (x, y, z, r) in enumerate(((0, 92, 0, 26), (20, 78, 8, 20), (-22, 76, -6, 21), (6, 74, -20, 19), (-6, 72, 20, 19))): o += tone(crown((x, y, z), r, low(62, 20), r * .30, i, 'leaf:3d6a2c', 'leaf:6f9f48'), lambda V: .70 + .5 * smooth(62, 112, V[:, 1]))
    return o
@model
def fence():
    """Around the garden: x 186 to 340, z -160 to 90, in the axes of the room, 58 high."""
    g = np.random.default_rng(3); o = []; C = 'wood:a8875f'
    for a, b in (((186, -160), (340, -160)), ((340, -160), (340, 90)), ((340, 90), (186, 90))):
        a, b = A(a), A(b); L = np.linalg.norm(b - a); n = round(L / low(8.9, 17.8)); d = (b - a) / L; w = L / n; yaw = math.degrees(math.atan2(-d[1], d[0]))
        for i in range(n): h = 55 + g.uniform(-.7, .7); k = g.uniform(.78, 1.06); c = a + d * (i + .5) * w; q = [box(C, -w / 2 + .22, -3, -.6, w / 2 - .22, h, .6, 0)] if not LESS[0] else [sheet(C, (-w / 2, -3, .6), (w, 0, 0), (0, h + 3, 0)), sheet(C, (-w / 2, h, .6), (w, 0, 0), (0, 0, -1.2))]; o += tone(at(q, c[0], 0, c[1], ry=yaw + 180), lambda V, k=k: k * (.62 + .38 * smooth(-3, 22, V[:, 1])))
        for y in low((8, 42), ()): o += at([box('wood:93744f', -L / 2, y, .6, L / 2, y + 4, 2, 0)], *(A((a + b)[0] / 2, 0, (a + b)[1] / 2)), ry=yaw + 180)
    # the back sides are never seen
    return chunks(at(o, k=(1, 1, 1)), x=(262,), z=(-77, 7))
@model
def patio():
    """Stone plates before the gate, x 186 to 232, and the grass behind them."""
    g = np.random.default_rng(12); o = [box('concrete:7c766b', 183, -4, -160, 233, -3.06, 90, 0)]; n, m = 3, 16; w, d = 46 / n, 250 / m
    for i in range(n):
        for j in range(m): x, z = 186 + w * i, -160 + d * j; k = g.uniform(.82, 1.08); q = [box('stone:c2b49c', x + .3, -3.4, z + .3, x + w - .3, -2.96, z + d - .3, .12)] if not LESS[0] else [sheet('stone:c2b49c', (x + .3, -2.96, z + d - .3), (w - .6, 0, 0), (0, 0, .6 - d))]; o += tone(q, lambda V, k=k: np.tile(A(k, k * .99, k * .96), (len(V), 1)))
    def col(V): s = .78 + .22 * smooth(0, 18, np.minimum(np.minimum(340 - V[:, 0], V[:, 2] + 160), 90 - V[:, 2])) ; c = s * (1 + .16 * noise(V, .09, 3)) * (.88 + .12 * np.sign(np.sin(V[:, 2] * math.pi / 21))); return np.column_stack([c * (1 + .08 * noise(V, .05, 5)), c, c * .9])
    o.append(sheet('plush:6fa044', (233, -3, 90), (107, 0, 0), (0, 0, -250), low(10, 5), low(24, 12)).paint(col)); return chunks(o, z=(-77, 7))
@model
def tuft(): g = np.random.default_rng(3); o = []; n = low(9, 5); return [q for i in range(n) for q in [facing(P([(-.35, 0, 0), (.35, 0, 0), (g.uniform(-1, 1), g.uniform(2, 3.6), g.uniform(.4, 1.4))], [(0, 1, 2)], 'leaf:6aa03c', 20, N=np.tile((0, 1, .3), (3, 1)) * 1.).at(math.sin(i * 2.4) * .9, 0, math.cos(i * 2.4) * .9, ry=i * 137), (math.sin(rad(i * 137)), 0, math.cos(rad(i * 137))))]]
@model
def sunflowers():
    """A bed with a wooden edge, 26 x 44, flowers up to 26."""
    g = np.random.default_rng(21); W = 'wood:7f5a38'; o = [box(W, -13, -3, -22, 13, 1.2, -20.6, .25), box(W, -13, -3, 20.6, 13, 1.2, 22, .25), box(W, -13, -3, -20.6, -11.6, 1.2, 20.6, .25), box(W, 11.6, -3, -20.6, 13, 1.2, 20.6, .25), box(SOIL, -11.6, -2, -20.6, 11.6, .4, 20.6, 0)]
    for i in range(14):
        x, z = -7.6 + 15.2 * (i % 2) + g.uniform(-2.4, 2.4), -18 + 2.8 * i; h = g.uniform(17, 22.4); L = g.uniform(-1, 1); o.append(tube([(x, .3, z), (x + L * .6, h * .6, z), (x + L, h, z + .2)], .42, 'leaf:5f8a34', 5, 3)); f = 90 if i % 2 else -90; r = g.uniform(3.2, 4.1)
        for k in range(low(5, 3)): o += at(leaf(6.4, 2.6, .4, n=2), x + L * .4, 2.5 + k * h / 6, z, ry=k * 137 + i * 50)
        q = [lathe([(0, .9), (r * .36, .7), (r * .5, .1), (r * .5, -.5), (0, -.8)][::-1], 'plush:4a2c14', less(10, .6), 50)]; n = low(13, 8)
        for k in range(n): a = k * TAU / n; c = A(math.sin(a), 0, math.cos(a)); s = A(c[2], 0, -c[0]) * r * low(.2, .36); m = c * r * .78 + A(0, .2, 0); t = c * r * 1.18 + A(0, -.25, 0); e = P([c * r * .4, m - s, t, m + s], [(0, 1, 2, 3)], 'leaf:f2b41a', 20); o += at([facing(e, (0, 1, 0)), facing(e, (0, -1, 0))], x + L, h, z + .2, rx=low(68, 68), ry=f + g.uniform(-25, 25))
        o += at(q, x + L, h, z + .2, rx=68, ry=f)
    for i in range(low(24, 12)): o += at(leaf(8, 3, .35, 'leaf:3f7a2e', 2), g.uniform(-9, 9), g.uniform(.5, 6), g.uniform(-18, 18), ry=g.uniform(0, 360), rx=-20)
    return o
@model
def seat():
    """A garden table with an umbrella and four chairs, 70 around, the umbrella up to 92."""
    W, M = 'wood:b8895a', 'gloss:5a5e58'; s = less(22, .6); o = [lathe([(0, 26), (21, 26), (21.4, 26.5), (21.4, 27.6), (21, 28), (0, 28)], W, s, 30), rod((0, 0, 0), (0, 92, 0), 1, 'wood:d8c49a', 7), lathe([(7, 0), (7, 1.6), (2, 2.4), (2, 6)], 'concrete:8f8a80', s, 30), *[rod((math.sin(a) * 17, 0, math.cos(a) * 17), (math.sin(a) * 9, 26, math.cos(a) * 9), .8, M, 5) for a in np.arange(4) * TAU / 4 + .78]]
    n = 8; a = np.arange(n) * TAU / n; rim = np.column_stack([np.sin(a) * 42, np.full(n, 70.), np.cos(a) * 42]); top = A(0, 90, 0)
    for i in range(n): c = 'cloth:' + ('e6dcc2' if i % 2 else 'c8553a'); p, q = rim[i], rim[(i + 1) % n]; m = (p + q) / 2 * A(.96, 1, .96) + A(0, 1.5, 0); o += [P([p, m, q, top], [(0, 1, 3), (1, 2, 3)], c, 60), P([p * .99, m * .99, q * .99, top - A(0, .4, 0)], [(3, 1, 0), (3, 2, 1)], c, 60), sheet(c, p - A(0, 3, 0), q - p, (0, 3, 0), double=True)]
    chair = [*[rod((x, 0, z), (x * .9, 17, z * .9), .7, M, 5) for x in (-7, 7) for z in (-7, 7)], *[box(W, -7.6, 17, z - 1.7, 7.6, 18, z + 1.7, .1) for z in (-5.7, -1.9, 1.9, 5.7)], *[rod((x, 17, -6.6), (x, 37, -9.4), .7, M, 5) for x in (-7, 7)], *[box(W, -7.4, 24 + 4.4 * i, -8.3 - .5 * i, 7.4, 27.4 + 4.4 * i, -7.6 - .5 * i, .1) for i in range(3)], *fine(*[rod((x * 1.05, 24, -7), (x * 1.05, 24, 6.4), .6, W, 5) for x in (-7, 7)])]
    for i, t in enumerate((20, 112, 205, 290)): o += at(chair, math.sin(rad(t)) * 30, 0, math.cos(rad(t)) * 30, ry=t + 180)
    return o + at(pot(4, 6), 6, 28, 5) + at(leaves(10, 8, 2, 1, 5, 3, np.random.default_rng(1)), 6, 28, 5) + [lathe([(0, 0), (1.6, 0), (1.8, 5), (1.6, 5), (1.4, .6)], 'gloss:4aa0c0', 9, 40).at(x, 28, z) for x, z in ((-8, 6), (-5, -9))]
@model
def house():
    """The neighbours' house, far behind the fence: wall, roof, windows; looks to -x."""
    o = [box('wall:d9d2c0', 0, -3, -90, 90, 78, 90, 0), P([(-8, 74, -98), (-8, 74, 98), (45, 128, 98), (45, 128, -98), (98, 74, 98), (98, 74, -98)], [(0, 1, 2, 3), (4, 5, 3, 2)], 'card:7c5646', 20), P([(0, 78, 90), (90, 78, 90), (45, 124, 90), (0, 78, -90), (45, 124, -90), (90, 78, -90)], [(0, 1, 2), (3, 4, 5)], 'wall:d9d2c0', 20), box('gloss:eae7dc', -9, 71, -98, -7, 75, 98, 0), box('concrete:8f5340', 50, 100, 30, 64, 142, 46, 0)]
    for z in (-52, 40): o += [box('gloss:eae7dc', -1, 34, z - 13, 0, 66, z + 13, 0), box('glass:31424c', -1.4, 36, z - 11, -.9, 64, z - 1, 0), box('glass:31424c', -1.4, 36, z + 1, -.9, 64, z + 11, 0)]
    return o
@model
def hose():
    """A green garden hose in a coil, 24 wide, with its end lying out."""
    n = low(70, 30); t = np.linspace(0, 1, n); a = t * TAU * 3.6; r = 11.4 - 1.5 * t + .5 * np.sin(a * 1.7); q = np.column_stack([np.sin(a) * r, .8 + 3.6 * t + .25 * np.sin(a * 2.3), np.cos(a) * r]); e = [(14, .8, 18), (22, .8, 15), (29, .8, 20)]; q = np.vstack([e[::-1], [(6, .8, 15)], q[2:]]); return [tube(q, .82, 'rubber:2c7a3a', 7, None, sharp=80), rod((29, .8, 20), (32.4, 1., 22.4), .9, 'gloss:d8a019', 7), rod((32.4, 1, 22.4), (34, 1.2, 23.6), .5, CHROME, 6)]
@model
def watering():
    G = 'gloss:3f7f9a'; s = less(16, .6); return [lathe([(0, 0), (5.4, 0), (5.5, .4), (4.6, 10), (4.7, 10.6), (3.4, 10.7), (3.4, 9)], G, s, 40), rod((0, 2, 4.6), (0, 12, 12.4), 1, G, 7, .7), lathe([(.7, 0), (2.2, 2.4), (2.2, 2.9), (0, 3.1)], G, less(10, .7), 40).at(0, 12, 12.4, rx=52), tube([(0, 3, -5), (0, 7, -9.5), (0, 12, -7), (0, 13.6, -1), (0, 10.6, 3)], .55, G, 6, low(10, 6))]
