"""The shell of the garage: floor with stains, walls, ceiling with beams, the big gate rolled up under it, the window, the outside of the wall."""
from gkit import *

CONCRETE, WALL, WHITE = 'concrete:736c62', 'wall:cdc0a6', 'gloss:e6e3da'
# Where things stand: x, z, half sizes. It is darker around and under them.
STANDS = [(-85, -140, 65, 18), (-164, 37, 13, 27), (-138, 37, 12, 27), (48, -62, 12, 12), (-165, -140, 9, 12), (155, -139, 20, 17), (-168, 118, 10, 30), (150, 142, 20, 12)]
def light_on_floor(X, Z):
    """Brightness of the floor: dark along the walls and below things, bright where the day comes in through the gate."""
    e = np.minimum(np.minimum(X + 180, np.where((Z > -118) & (Z < 48), 60, 180 - X)), np.minimum(Z + 160, 160 - Z)); k = .66 + .34 * smooth(-2, 26, e)
    for x, z, w, d in STANDS: q = np.hypot(np.maximum(np.abs(X - x) - w, 0), np.maximum(np.abs(Z - z) - d, 0)); k = k * (.52 + .48 * smooth(-2, 15, q))
    gate = smooth(190, 60, X) * 0 + smooth(20, 180, X) * smooth(75, 15, np.abs(Z + 35) - 45); V = np.column_stack([X, Z]); k = k * (1 + .22 * gate) * (1 + .09 * noise(V, .045, 4)) * (1 - .16 * smooth(.45, .95, noise(V, .07, 9)))
    return k
def tile(ix, iz):
    x0, z0, w, d = -180 + 120 * ix, -160 + 120 * iz, 120, 120 if iz < 2 else 80; s = low(6.667, 12 if iz < 2 else 11.4); n, m = round(w / s), round(d / s)
    def col(V): k = light_on_floor(V[:, 0] + x0, V[:, 2] + z0); return np.column_stack([k, k * (1 - .02 * (k < .9)), k * (1 - .035 * (k < .9))])
    return tone([sheet(CONCRETE, (0, 0, 0), (0, 0, d), (w, 0, 0), m, n)], col)
for _x in range(3):
    for _z in range(3): MAKE[f'floor{_x}{_z}'] = lambda x=_x, z=_z: tile(x, z)
@model
def stains():
    """Lies on the floor, in the axes of the room: oil, tyre marks, joints, a little paint."""
    y = -2.95; o = []; OIL, MARK, LINE = 'gloss:3b3733', 'concrete:5f5a53', 'dark:4b4741'
    for x, z, r, s in [(-20, 8, 9, 1), (-6, 15, 4, 2), (-9, -2, 2.2, 3), (118, 78, 7, 4), (-62, -60, 8, 5), (-54, -68, 2.5, 6), (20, 80, 6.5, 7), (140, 20, 5, 8), (-120, 92, 5, 9), (2, -118, 5, 10)]: o.append(blot(OIL, x, z, r, y, 22, s, .5, .8, s))
    for x, z, r, s, c in [(-150, 84, 2.6, 11, 'd9d4c6'), (-146, 88.5, .9, 12, 'd9d4c6'), (-151.5, 90, .6, 13, 'd9d4c6'), (-60, -112, 3, 14, '3f74a8'), (-57, -108, .9, 15, '3f74a8'), (-64, -109.4, .6, 16, '3f74a8')]: o.append(blot('gloss:' + c, x, z, r, y, 16, s, .5))
    for x in (-60, 60): o.append(sheet(LINE, (x - .35, y - .02, -160), (0, 0, 320), (.7, 0, 0)))
    for z in (-40, 80): o.append(sheet(LINE, (-180, y - .02, z - .35), (0, 0, .7), (360, 0, 0)))
    # Two curved tracks of a car that drove out through the gate.
    for d in (-17, 17):
        t = np.linspace(0, 1, less(16, .5)); cx, cz = 180 - 250 * t, -40 + d + 60 * t ** 2.4; w = 3.1; n = unit(np.column_stack([np.gradient(cz), -np.gradient(cx)])); a, b = np.column_stack([cx, cz]) + n * w, np.column_stack([cx, cz]) - n * w; V = np.concatenate([np.column_stack([q[:, 0], np.full(len(t), y - .01), q[:, 1]]) for q in (a, b)]); k = len(t); p = P(V, [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)], MARK, 20); o.append(facing(p, (0, 1, 0)))
    return chunks(o, x=(-60, 60), z=(-53, 53))
def wall(c0, along, L, y0, y1, holes=(), mat=WALL, step=20, seed=1, top=117.):
    """A wall from corner c0 along a level direction, seen from its left side; holes: (a0, a1, y0, y1)."""
    along = A(along); step = low(step, step * 1.7); xs = sorted({0., L, *[h[0] for h in holes], *[h[1] for h in holes]}); ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]}); o = []
    for a, b in zip(xs, xs[1:]):
        for u, v in zip(ys, ys[1:]):
            if any(h[0] <= a and b <= h[1] and h[2] <= u and v <= h[3] for h in holes): continue
            o += [sheet(mat, A(c0) + along * a + A(0, u, 0), along * (b - a), (0, v - u, 0), max(1, round((b - a) / step)), max(1, round((v - u) / step)))]
    def col(V):
        s = (V - A(c0)) @ along; e = np.minimum(s, L - s); k = (.68 + .32 * smooth(0, 34, e)) * (.70 + .30 * smooth(top + 2, top - 34, V[:, 1])) * (.78 + .22 * smooth(-4, 24, V[:, 1])) * (1 + .035 * noise(V, .05, seed)); return np.column_stack([k, k * .995, k * .985])
    return tone(o, col)
def skirt(c0, along, L, n): """A strip of darker paint and a plinth at the foot of a wall."""; a, n = A(along) * L, A(n); c = A(c0); return [sheet('concrete:87827a', c + n * .8, a, (0, 5, 0)), sheet('concrete:a09a90', c + n * .8 + A(0, 5, 0), a, -n * .8)]
@model
def backwall():
    X0, X1, Y0, Y1 = -130, -40, 50, 95; o = [wall((-180, 0, -160), (1, 0, 0), 360, -3, 117, [(50, 140, 50, 95)], seed=2), skirt((-180, -3, -160), (1, 0, 0), 360, (0, 0, 1))]
    # Window: reveal, frame, two bars, a board below it.
    z0, z1 = -165, -160; R = 'wall:e2dccb'; o += [sheet(R, (X0, Y0, z1), (0, 0, z0 - z1), (0, Y1 - Y0, 0)), sheet(R, (X1, Y0, z0), (0, 0, z1 - z0), (0, Y1 - Y0, 0)), sheet(R, (X0, Y1, z1), (0, 0, z0 - z1), (X1 - X0, 0, 0)), sheet(R, (X0, Y0, z0), (0, 0, z1 - z0), (X1 - X0, 0, 0))]
    W = 'gloss:e9e6dd'; bar = lambda a, b, c, d, t=0.: box(W, a, b, -164.4 - t, c, d, -161.6 + t, .3)
    o += [bar(X0, Y0, X0 + 3, Y1, .3), bar(X1 - 3, Y0, X1, Y1, .3), bar(X0, Y1 - 3, X1, Y1, .3), bar(X0, Y0, X1, Y0 + 3, .3)]
    for x in (-100, -70): o.append(bar(x - 2, Y0, x + 2, Y1))
    o += [bar(X0, 79, X1, 80.6, -.3), box(W, X0 - 4, 47.8, -161, X1 + 4, 50, -155.6, .5), box(W, X0 - 3, 95, -160.4, X1 + 3, 98.5, -159, .3), box(W, X0 - 3.4, 50, -160.4, X0, 95, -159, .3), box(W, X1, 50, -160.4, X1 + 3.4, 95, -159, .3)]
    # A cable duct with a socket over the bench.
    o += [box('plastic:d6d2c6', -19, 20, -160, -16.5, 117, -158.6, .2), box('plastic:e4e1d8', -23, 40, -160, -12.5, 47, -158.2, .3)]; o += fine([box('dark:3a3a3c', x - 1.2, 41.8, -158.3, x + 1.2, 45.2, -158.05, 0) for x in (-20.6, -15)]); return chunks(o, x=(-60, 60))
@model
def leftwall():
    o = [wall((-180, 0, 160), (0, 0, -1), 320, -3, 117, seed=3), skirt((-180, -3, 160), (0, 0, -1), 320, (1, 0, 0)), box('metal:8f949a', -180, 88, -130, -178.6, 90, 150, .2), box('plastic:dcd9cf', -180, 60, -96, -177.5, 74, -86, .4)]; return chunks(o + fine(box('gloss:b3181a', -177.6, 64, -93, -177, 67, -89, .2)), z=(-53, 53))
@model
def frontwall():
    o = [wall((180, 0, 160), (-1, 0, 0), 360, -3, 117, seed=5), skirt((180, -3, 160), (-1, 0, 0), 360, (0, 0, -1))]
    # A door into the house.
    D, x0, x1 = 'gloss:b9c3c4', 66, 102; o += [box(WHITE, x0 - 4, -3, 158.4, x0, 84, 160, .3), box(WHITE, x1, -3, 158.4, x1 + 4, 84, 160, .3), box(WHITE, x0 - 4, 80, 158.4, x1 + 4, 84, 160, .3), box(D, x0, -3, 159, x1, 80, 160.4, 0)]
    for a, b in ((3, 36), (42, 75)):
        for c in (x0 + 4, x0 + 20): o.append(box(D, c, a, 158.5, c + 12, b, 159.2, .5))
    o += [lathe([(0, 0), (1.5, .3), (1.7, 1.4), (.7, 2), (.6, 3)], CHROME, 10, axis='z').at(x1 - 3, 37, 156)]
    # A board with hooks for brooms and tools.
    return chunks(o + [box(OLD, -42, 62, 158.2, 44, 67, 160, .3)] + fine([rod((x, 64, 158.4), (x, 64.6, 155.6), .3, STEEL, 5) for x in range(-36, 44, 11)]), x=(-60, 60))
def bricks(x0, x1, z0, z1, y0, y1, seed=1):
    """A post of bricks: a core of mortar and the faces of the bricks on it."""
    g = np.random.default_rng(seed); o = [box('concrete:a49a8c', x0 + .35, y0, z0 + .35, x1 - .35, y1, z1 - .35, 0)]; H, n = 3.5, 0; rows = int((y1 - y0) / H); H = (y1 - y0) / rows; C = ['9a5740', '8a4a36', 'a7654a', '7c4534', 'a05c46']
    for r in range(rows):
        y = y0 + r * H + .25
        for face in range(4):
            L = (x1 - x0) if face % 2 else (z1 - z0); k = 1 if L < 7 else 2; cuts = [i * L / k for i in range(k + 1)] if (r + face) % 2 == 0 else [0] + [(i + .5) * L / k for i in range(k)] + [L]
            for a, b in zip(cuts, cuts[1:]):
                a, b = a + .25 * (a > 0), b - .25 * (b < L); c = 'concrete:' + C[int(g.integers(5))]; p, q = {0: ((x0, y, z0 + a), (0, 0, b - a)), 2: ((x1, y, z1 - a), (0, 0, a - b)), 1: ((x0 + b, y, z0), (a - b, 0, 0)), 3: ((x0 + a, y, z1), (b - a, 0, 0))}[face]; o.append(sheet(c, p, q, (0, H - .5, 0)))
    return o
def posts(): return [bricks(171, 185, 48, 62, -3, 92, 1), bricks(171, 185, -132, -118, -3, 92, 2)] if not LESS[0] else [q for a in (48, -132) for q in (box('concrete:96593f', 171, -3, a, 185, 92, a + 14, 0), *[sheet('concrete:a8a092', p, d, (0, .5, 0)) for y in range(1, 90, 7) for p, d in (((170.95, y, a), (0, 0, 14)), ((171, y, a + 14.05), (14, 0, 0)), ((185.05, y, a + 14), (0, 0, -14)))])]
@model
def rightwall():
    o = [wall((180, 0, -160), (0, 0, 1), 320, -3, 117, [(42, 208, -3, 88)], seed=6), skirt((180, -3, -160), (0, 0, 1), 28, (-1, 0, 0)), skirt((180, -3, 62), (0, 0, 1), 98, (-1, 0, 0)), posts(), box(WHITE, 176.5, 86, -118, 186, 92, 48, .4)]
    return chunks(o + [box('concrete:8f887c', 168, -3.1, -118, 196, -2.6, 48, .1)], z=(-53, 53))
@model
def outwall():
    """The house as one sees it from the garden: boards that overlap, a roof edge, lamps."""
    X, B = 185, 'gloss:d9d4c2'; o = []
    for z0, z1, y0 in ((-170, -118, -3), (48, 130, -3), (-118, 48, 92)):
        n = round((134 - y0) / 7.4); h = (134 - y0) / n
        if LESS[0]: o.append(sheet('wall:cfcab8', (X + 3, y0, z1), (0, 0, z0 - z1), (0, 134 - y0, 0), 1, 2)); continue
        for i in range(n): y = y0 + i * h; o += tone([sheet(B, (X + 3.6, y, z1), (0, 0, z0 - z1), (-1.2, h, 0)), sheet(B, (X + 2.4, y, z1), (0, 0, z0 - z1), (1.2, 0, 0))], lambda V, y=y: np.where(np.abs(V[:, 1] - y) < .1, .86, 1.0) * (.72 + .28 * smooth(-4, 26, V[:, 1])))
    o += [box(WHITE, X + 1, -3, -121, X + 4.6, 95, -117, .3), box(WHITE, X + 1, -3, 47, X + 4.6, 95, 51, .3), box(WHITE, X + 1, 91, -121, X + 4.6, 96, 51, .3), box('gloss:8c8f92', X, 128, -176, X + 20, 134, 136, .6), box('gloss:5c4a42', X - 2, 134, -178, X + 24, 138, 138, .4)]
    for z in (-126, 57): o += [box('dark:26282c', X + 3, 74, z - 1.5, X + 4.4, 82, z + 1.5, .2), lathe([(1.2, 0), (2.4, 1), (2.8, 6), (1, 8), (0, 8.4)], 'dark:26282c', 10).at(X + 7, 72, z), box('glow:b89a60', X + 5.4, 73.5, z - 1.5, X + 8.9, 77, z + 1.5, 0)]
    return chunks(o, z=(-60, 40))
@model
def ceiling():
    o = [tone([sheet('wall:d8d4ca', (-180, 117, -160), (360, 0, 0), (0, 0, 320), low(18, 9), low(16, 8))], lambda V: (.62 + .38 * smooth(0, 46, np.minimum(np.minimum(V[:, 0] + 180, 180 - V[:, 0]), np.minimum(V[:, 2] + 160, 160 - V[:, 2])))))]
    for x in (-145, -95, -45, 5, 55): o += tone([box('wood:b9a078', x - 4, 106, -160, x + 4, 117, 160, .4)], lambda V: .8 + .2 * smooth(117, 106, V[:, 1]))
    for x, z in ((-120, 40), (-20, -50), (-20, 90)): o += [box('gloss:e4e4de', x - 4, 103.6, z - 26, x + 4, 106.5, z + 26, .4), rod((x - 1.9, 103, z - 24), (x - 1.9, 103, z + 24), .9, 'glow:e6e2cf', 7), rod((x + 1.9, 103, z - 24), (x + 1.9, 103, z + 24), .9, 'glow:e6e2cf', 7), *fine(box('gloss:c9c9c4', x - 3.4, 101.8, z - 25, x + 3.4, 104, z - 23.6, .2), box('gloss:c9c9c4', x - 3.4, 101.8, z + 23.6, x + 3.4, 104, z + 25, .2))]
    return chunks(o, x=(-60, 60), z=(-53, 53))
@model
def door():
    """The gate, rolled up under the ceiling: four parts with ribs, two rails, the shaft with its springs, the motor."""
    o = []; W = 'gloss:dcd9cf'; n = low(9, 2)
    for i in range(4):
        x0, x1 = 78 + 23.6 * i, 78 + 23.6 * i + 22.8; o.append(tone([box(W, x0, 93.4, -117, x1, 95.6, 47, .3)], lambda V: .92))
        o += fine([box(W, x0 + 2.5, 92.7, -116 + 20.4 * k, x1 - 2.5, 93.6, -116 + 20.4 * k + 18, .5) for k in range(8)]); o += [box('metal:868b91', x0 - .6, 92.4, z, x0 + .8, 96, z + 2, 0) for z in low((-117, -36, 45), ())]
    a = np.linspace(0, math.pi / 2, n); S = 'metal:8b9096'
    for z in (-117.6, 47.6):
        path = [(66, 91.6, z)] + [(160 + 12 * math.sin(t), 79.6 + 12 * math.cos(t), z) for t in a] + [(172, -3, z)]; o.append(tube(path, (1.5, .8), S, 4, up=(0, 0, 1), sharp=30)); o += [box(S, 70, 92, z - .6, 71.4, 117, z + .6, 0), box(S, 118, 92, z - .6, 119.4, 117, z + .6, 0)]
    o += [rod((170, 101, -117), (170, 101, 47), .9, STEEL, 6), rod((170, 101, -60), (170, 101, -14), 2.3, 'metal:5d6268', low(10, 6))]; o += fine([ring(2.35, .5, 'metal:777c82', 10, 4, 'z').at(170, 101, -60 + 2.3 * i) for i in range(0, 21, 2)])
    o += [box('metal:9a9fa5', 64, 97.4, -36.4, 168, 99, -33.6, .2), box('plastic:3c4046', 48, 94, -42, 66, 103, -28, 1.2), box(S, 50, 103, -41, 51.4, 117, -39.6, 0), box(S, 62, 103, -31, 63.4, 117, -29.6, 0), box('glow:c9b98a', 52, 93.6, -39, 60, 94.2, -31, .1), *fine(tube([(100, 97, -35), (100, 84, -35.4)], .16, 'gloss:c02018', 4), ball(1, 1.3, 1, 'gloss:c02018', 8, 5).at(100, 83, -35.4))]; return chunks(o, x=(60, 118), z=(-35,))
