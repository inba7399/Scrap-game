"""The large things the tracks run over, through and around. Sizes: shared/kart/tracks/rooms.ts. Each stands in the middle of its box, y as in the room (the floor is -3)."""
from gkit import *


def plank(mat, x0, y0, z0, x1, y1, z1, k=1., b=None): return tone(box(mat, x0, y0, z0, x1, y1, z1, b), lambda V: np.full(len(V), k))
@model
def bench():
    """130 x 36, the board at 30 to 34."""
    o = []; g = np.random.default_rng(3); T = 'wood:a5794c'
    for i in range(4): z = -18 + 9 * i; o += plank(T, -65, 30, z + .06, 65, 34, z + 8.94, g.uniform(.86, 1.06), .35)
    for a in (-62.5, 62.5):
        for b in (-15.5, 15.5): o += grey(box(WOOD, a - 2.5, -3, b - 2.5, a + 2.5, 30, b + 2.5, .3), -3, 18, .62)
    for b in (-15.5, 15.5): o += grey(box(WOOD, -60, 24, b - 1.2, 60, 30, b + 1.2, .25), 22, 30, .8, .95)
    for a in (-62.5, 62.5): o += [box(WOOD, a - 1.2, 24, -13, a + 1.2, 30, 13, .2), box(WOOD, a - 1.2, 8, -13, a + 1.2, 12, 13, .2)]
    for i in range(3): z = -15 + 10 * i; o += plank('wood:93693f', -62, 8, z + .1, 62, 10, z + 9.9, g.uniform(.8, 1.), .2)
    for a in (-30, 24): o += [box('wood:9b7046', a - 15, 24.4, 16.6, a + 15, 29.6, 17.8, .3), *fine(lathe([(0, 0), (.7, .2), (.9, 1.2), (1.5, 2), (1.3, 2.8), (0, 3)], 'wood:5f4128', 10, axis='z').at(a, 27, 17.6))]
    o += fine([box(OLD, -65.2, 30.6, -18.2, -64.6, 33.4, 18.2, .1), blot('dark:5b4028', -20, 6, 4, 34.02, 14, 3), blot('gloss:3b2a1c', 34, -9, 3, 34.02, 14, 4), blot('gloss:2f62a8', 8, 12, 1.6, 34.03, 10, 5), blot('gloss:d8d2c2', 41, 3, 1.2, 34.03, 10, 6)]); return o

def handle(w): """A long steel strip one grips from above, on a front that looks to +x; w along z."""; return [sweep([(0, 0, -w / 2), (0, 0, w / 2)], [(0, .9), (1.1, .7), (1.3, 0), (1.1, -.75), (.75, -.75), (.6, -.2), (0, .1)], 'chrome:c9ced4', up=(0, 1, 0), ends=True)]
def front(y0, y1, out, W=51., mat=RED):
    """A drawer's front with its grip; x = 13 is the front of the chest."""
    x = 13 + out - .9; o = [box(mat, x - 1, y0, -W / 2, x + .6, y1, W / 2, .35)]
    o += [box('chrome:c9ced4', x + .5, y1 - 2.1, -W / 2 + 2, x + 1.5, y1 - 1.0, W / 2 - 2, .3), box('dark:2a0507', x + .5, y1 - 2.6, -W / 2 + 2, x + .9, y1 - 2.1, W / 2 - 2, 0)]
    if out > 1.5: o += [box(DEEP_RED, 12, y0 + .4, -W / 2 + .8, x - .6, y0 + .8, W / 2 - .8, 0), *[box(mat, 12, y0 + .4, s * (W / 2 - .9) - .25, x - .6, y1 - 1, s * (W / 2 - .9) + .25, 0) for s in (-1, 1)], sheet('rubber:26262a', (12, y0 + .85, W / 2 - 1.2), (x - 12.8, 0, 0), (0, 0, 2.4 - W))]
    return o
@model
def chest():
    """26 x 54, top at 46, the front looks to +x. Its biggest drawer is a thing of its own (drawer)."""
    R = RED; o = [box(R, -13, 0, -27, -11.5, 46, 27, .4)]
    for z in (-27, 25.6): o += grey(box(R, -12, 0, z, 12, 46, z + 1.4, .4), -3, 20, .7)
    o += [box(R, -12, 0, -27, 12.2, 2.3, 27, .4), box(R, -12, 20, -26, 11.8, 20.5, 26, 0), box(R, -12, 40.4, -26, 12.3, 41, 26, .1), box('dark:1c0406', -11, 2.3, -26, 10.6, 41, 26, 0)]
    o += front(12.6, 19.9, 0) + front(20.7, 27.7, 3.2) + front(28.1, 34.1, 6) + front(34.5, 40.2, 0)
    # The tray under the open lid, with things in it.
    o += [box(R, 11, 40.6, -27, 12.6, 46, 27, .4), *[box(R, -12, 40.6, z, 12, 46, z + 1.2, .3) for z in (-27, 25.8)], box('dark:2b2024', -12, 41, -26, 11.4, 41.6, 26, 0)]
    # Lid, leaning back against the wall: lined with a light inside.
    lid = [box(R, 0, 0, -27, 1.2, 25, 27, .4), box(R, 0, 23.6, -27, 7.5, 25, 27, .4), *[box(R, 0, 0, z, 7.5, 25, z + 1.2, .3) for z in (-27, 25.8)], box('gloss:8e1215', 1.2, 1, -25.6, 1.7, 23.4, 25.6, .2)]; o += at(lid, x=-13, y=45.6, rz=6)
    # Edges of steel, locks, side handle, casters, a plate without a name.
    for s in (-1, 1):
        o += [box('chrome:c9ced4', 12.2, 36.8, s * 20 - 1.3, 13.8, 42.8, s * 20 + 1.3, .25), *fine(box('chrome:aeb4bb', 13.6, 38, s * 20 - .8, 14.4, 40.4, s * 20 + .8, .2))]
        o += [tube([(-4, 30, s * 27.2), (-4, 30.4, s * 29.4), (4, 30.4, s * 29.4), (4, 30, s * 27.2)], .7, 'dark:1d1e22', 6), *fine(box('metal:888d94', -6, 28.4, s * 27 - .2, 6, 32.4, s * 27 + .2, .1))]
    for a in (-9, 9):
        for b in (-22, 22): o += [lathe([(0, -.9), (1.5, -.9), (1.6, -.5), (1.6, .5), (1.5, .9), (0, .9)], RUBBER, 10, axis='z').at(a, -1.4, b), box('metal:777c82', a - 1, -1, b - 1.5, a + 1, .2, b + 1.5, 0)]
    o += [box('chrome:dfe4ea', 12.6, 42.4, -7, 13.1, 45, 7, .2), *fine(text('TOUGH BOX', 1.9, 'dark:22242a').at(ry=90).at(13.15, 43.7, 0))]
    o += fine([box(['metal:a7adb3', 'gloss:d8a019', 'gloss:2a5fae', 'metal:7b8187'][i % 4], -9 + (i * 5.3) % 16, 41.6, -24 + i * 4, -5 + (i * 5.3) % 16, 43.4 + i % 3, -21.6 + i * 4, .3) for i in range(12)]); return o
@model
def drawer():
    """26 x 54, bottom at 2.5 to 4, both ends open; its front panel stays at +x. One drives through it along z: what lies in it keeps to the sides."""
    o = [box(RED, -13, 2.5, -27, 12, 3.6, 27, .2), sheet('rubber:2c2d31', (-12.6, 3.66, 27), (24.4, 0, 0), (0, 0, -54)), box(RED, 11.5, 2.5, -27, 13, 12, 27, .4), box('chrome:c9ced4', 12.9, 9.2, -25, 14.4, 10.5, 25, .35), box('dark:2a0507', 12.9, 8.5, -25, 13.3, 9.2, 25, 0), box('metal:8f949a', -13, 2.6, -26.9, -12.4, 5.2, 26.9, .1)]
    nut = lambda r, h, m=STEEL: lathe([(r * .55, 0), (r, 0), (r, h), (r * .55, h)], m, 6, 20); sock = lambda r, h: lathe([(r, 0), (r, h * .55), (r * .8, h * .6), (r * .8, h), (r * .5, h), (r * .45, h * .5), (0, h * .5)], 'chrome:d5dae0', 10, 40)
    # Sockets in a row on the left, spanners and nuts on the right.
    o += [sock(1.0 + .13 * i, 2.3).at(-10.2, 3.6, -22 + 3.4 * i) for i in range(6)]; o += [box('gloss:2a5fae', -11.9, 3.6, 3, -8.7, 4.6, 24, .2)] + [rod((-10.3, 5, 4.8 + 3 * i), (-10.3, 5, 7 + 3 * i), .8, 'chrome:d5dae0', 6) for i in range(6)]
    o += at(wrench(14), x=9.2, y=3.9, z=-12, ry=92) + at(wrench(11), x=9.6, y=3.9, z=8, ry=86); o += [nut(1., .8).at(8.6 + i % 2 * 1.5, 3.6, 17 + 2.3 * i, ry=i * 20) for i in range(4)]; return o

def wrench(L, mat='chrome:d8dde2', th=None):
    """A spanner lying flat, along x, its open end at +x. L: whole length."""
    th = th or L * .045; R = L * .115; w = L * .042; n = less(12, .6)
    a = np.linspace(rad(38), rad(322), n); o1 = [(L / 2 - R + math.cos(t) * R * 1.02, math.sin(t) * R * .98) for t in a]; r = R * .5; jaw = [(L / 2 + R * .05, -r * 1.05), (L / 2 - R * .95, -r * .95), (L / 2 - R * 1.25, 0), (L / 2 - R * .95, r * .95), (L / 2 + R * .05, r * 1.05)]
    head = np.array(o1 + jaw) ; c = A(L / 2 - R, 0); T = A([[math.cos(rad(15)), -math.sin(rad(15))], [math.sin(rad(15)), math.cos(rad(15))]]); head = (head - c) @ T.T + c
    eye = lathe([(R * .58, 0), (R * .96, 0), (R, th * .2), (R, th * .8), (R * .96, th), (R * .58, th), (R * .58, 0)], mat, less(18, .6), 40); bar = [box(mat, -L / 2 + R * 1.8, 0, -w, L / 2 - R * 1.85, th * .8, w, th * .2), *fine(box('metal:9da3aa', -L * .22, th * .78, -w * .55, L * .2, th * .84, w * .55, 0))]
    return [slab(head, th, mat, 'y', th * .14).at(0, th / 2, 0), eye.at(-L / 2 + R, 0, 0), *bar]
@model
def spanner(): """42 long, lying on y = 0."""; return wrench(42, 'chrome:dde1e6', 2.4)

# ---------------------------------------------------------------- tools that hang
def driver(L, c, r=.9): """Screwdriver, point down, the top at y = 0."""; h = L * .42; return [lathe([(0, 0), (r * .75, -.1), (r, -r * .5), (r, -h * .7), (r * .7, -h * .85), (r * .8, -h), (0, -h)][::-1], 'plastic:' + c, 8, 40), rod((0, -h, 0), (0, -L + 1, 0), r * .32, 'chrome:cfd4da', 6), box('chrome:cfd4da', -r * .5, -L, -.12, r * .5, -L + 1.2, .12, 0)]
def hammer(L): return [tube([(0, 0, 0), (0, -L * .4, 0), (0, -L * .9, 0)], [(.75, 1.), (.6, .8), (.9, 1.15)], 'wood:c19054', 8, 6), box(STEEL, -1.1, -.9, -1.1, 1.1, 1.3, 1.1, .2), lathe([(1.1, 0), (1.1, 1.2), (.8, 1.5), (1.35, 2), (1.35, 3.4), (1.15, 3.6), (0, 3.6)], 'metal:b0b5ba', 10, axis='x').at(.9, .2, 0), slab([(-1, -.7), (-1, 1.1), (-4.6, .1), (-5, -.6)], 1.4, 'metal:b0b5ba', 'z', .15)]
def pliers(c): return [*[tube([(s * .2, 0, 0), (s * 1.0, -2.4, 0), (s * 2.1, -6, 0), (s * 1.3, -10, 0)], [(.5, .5), (.6, .55), (.7, .6), (.55, .5)], 'plastic:' + c, 6, 5) for s in (-1, 1)], slab([(-1, -1.2), (1, -1.2), (1.2, .6), (.5, 4), (-.5, 4), (-1.2, .6)], 1., 'metal:8f959b', 'z', .2)]
def saw(): return [slab([(0, 0), (23, 2.4), (23, 4.2), (0, 7)], .25, 'metal:b6bbc0', 'z'), slab(rounded([(-7, -1), (.8, -1.2), (.8, 8), (-6, 8.6)], 1.6), 1.3, 'wood:b0743c', 'z', .2), slab(rounded([(-4.6, 1.4), (-1.2, 1.4), (-1.2, 5.4), (-4.2, 5.8)], .8), 1.4, 'dark:241a12', 'z')]
@model
def pegs():
    """The board with tools on the left wall, 108 long, y 57 to 106, seen from +x; its back is x = 0."""
    L, y0, y1 = 54, 57, 106; B = 'card:b08a5c'; o = tone([box(B, 0, y0, -L, 1.1, y1, L, .15)], lambda V: .78 + .22 * smooth(y1 + 4, y0, V[:, 1])); o += [box(WOOD, 0, y0 - 1.4, -L - 1, 1.8, y0, L + 1, .2), box(WOOD, 0, y1, -L - 1, 1.8, y1 + 1.4, L + 1, .2), box(WOOD, 0, y0, -L - 1.2, 1.8, y1, -L, .2), box(WOOD, 0, y0, L, 1.8, y1, L + 1.2, .2)]
    if not LESS[0]:
        Z, Y = np.meshgrid(np.arange(-L + 3, L, 4.5), np.arange(y0 + 3, y1, 4.5)); q = np.array([(0, -.45, .45), (0, -.45, -.45), (0, .45, -.45), (0, .45, .45)]); C = np.column_stack([np.full(Z.size, 1.16), Y.ravel(), Z.ravel()]); o.append(P((C[:, None] + q[None]).reshape(-1, 3), [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(Z.size)], 'dark:3a2a1a', 20))
    def hang(ps, z, y, lie=0.): o.extend(each(at(ps, rz=lie), lambda p: p.at(ry=90).at(2.2, y, -z))); o.extend(fine(rod((1, y + .4, -z), (3.2, y + .6, -z), .28, STEEL, 5)))
    def up(ps): return at(ps, rx=-90)       # from lying to standing, seen from the front
    for i, (l, c) in enumerate(((17, 'd23a20'), (15, 'e2a71a'), (13, '2a62b0'), (11, '2c8a4a'), (19, '23252a'))): hang(driver(l, c, 1.1), -46 + 5 * i, 101)
    for i, l in enumerate((24, 21, 18, 15.5, 13)): hang(at(up(wrench(l)), rz=90), -15 + 5.2 * i, 102 - l / 2)
    hang(hammer(24), 17, 99); hang(hammer(19), 26, 98); hang(pliers('c42018'), 35, 97); hang(pliers('2a62b0'), 43, 97); hang(at(saw(), k=1.25), -42, 64); hang(at(saw(), k=.95), 20, 62, 0)
    o += at([ring(4.6, 1.5, 'dark:202126', less(16), 6, 'x'), ring(4.6, .7, 'gloss:d8a019', less(16), 5, 'x').at(1.3)], 2.2, 71, -6) + at([tube([(0, 0, 0), (0, 0, 13)], 1.1, 'gloss:d8a019', 4, up=(0, 1, 0))], 2.2, 66, -14)
    return o
@model
def drill():
    """20 x 28, up to 70, front to +z."""
    G, D = 'gloss:4e6461', 'gloss:33413f'; s = less(18, .6); o = [box(G, -10, -3, -14, 10, .5, 12, .8), box(D, -7, .5, -4, 7, 1.4, 10, .3), lathe([(4, .4), (4, 2), (3, 4), (3, 4.2)], G, s).at(0, 0, -8), rod((0, 3, -8), (0, 58, -8), 2.2, 'chrome:c6cbd1', s)]
    o += [box(G, -7.5, 26, -5, 7.5, 28.4, 10, .6), lathe([(3.4, 22), (3.4, 30)], G, s, cap=True).at(0, 0, -8), box(G, -2, 23.6, -8, 2, 26, 4, .3), *fine(box('dark:22282a', -5, 28.3, 1, -3.8, 28.5, 8, 0), box('dark:22282a', 3.8, 28.3, 1, 5, 28.5, 8, 0)), box(PINE, -5, 28.4, -1, 6, 31, 8, .2)]
    o += [box(G, -5.6, 48, -12, 5.6, 62, 8, 1.6, 2), box(D, -6.4, 62, -13.4, 6.4, 69.6, 9.4, 2.2, 2), lathe([(0, 0), (4.6, 0), (4.8, 1), (4.8, 9), (4, 10), (0, 10)], 'metal:60676b', s, axis='z').at(0, 53, -21 + 7)]
    o += [lathe([(0, 41), (1.2, 41.2), (1.9, 43), (1.9, 46), (1.4, 46), (1.4, 48.5)], 'metal:aab0b6', s).at(0, 0, 4), rod((0, 41, 4), (0, 33, 4), .5, 'chrome:cfd4da', 6), lathe([(0, 0), (2.2, .2), (2.2, 1.6), (0, 1.8)], 'chrome:c6cbd1', 12, axis='x').at(5.5, 52, 2)]
    for a in (90, 210, 330): d = A(0, math.sin(rad(a)), math.cos(rad(a))); c = A(7, 52, 2); o += [rod(c, c + d * 9 + A(1.5, 0, 0), .42, 'chrome:cfd4da', 6), ball(1.1, 1.1, 1.1, 'dark:17181b', 8, 5).at(*(c + d * 9.6 + A(1.6, 0, 0)))]
    o += [box('gloss:d9b21c', -4.6, 50, 7.9, -1.4, 53.2, 8.5, .2), box('gloss:b3181a', 1.4, 50.6, 7.9, 3.6, 52.8, 8.8, .3), *fine(text('DRILL 12', 1.9, 'gloss:e8e6dc').at(0, 58, 8.1), tube([(4, 60, -14), (8, 50, -15), (7, 30, -14), (8, 8, -14), (12, -2.6, -13)], .35, 'dark:16171a', 5, 10))]; return o
@model
def big_tyre(plain=False):
    """A car's tyre lying down: radius 14, 10 high, the middle at the floor."""
    n = low(30 if plain else 40, 24); a = np.arange(n) * TAU / n; R = 13.9
    pr = [(8.6, 1.5, 0), (8.9, .9, 0), (9.6, .5, 0), (11, .15, 0), (12.3, .3, 0), (13.1, .9, 1), (13.5, 1.9, 2), (13.7, 3.0, 2), (13.35, 3.15, 0), (13.35, 3.5, 0), (13.9, 3.6, 2), (13.9, 4.75, 2), (13.5, 4.85, 0), (13.5, 5.15, 0), (13.9, 5.25, 2), (13.9, 6.4, 2), (13.35, 6.5, 0), (13.35, 6.85, 0), (13.7, 7.0, 2), (13.5, 8.1, 2), (13.1, 9.1, 1), (12.3, 9.7, 0), (11, 9.85, 0), (9.6, 9.5, 0), (8.9, 9.1, 0), (8.6, 8.5, 0), (9.4, 7.4, 0), (11.6, 5.8, 0), (11.6, 4.2, 0), (9.4, 2.6, 0)]
    if LESS[0] or plain: pr = [(8.6, 1.4, 0), (11, .15, 0), (12.9, .6, 0), (13.9, 3.2, 0), (13.5, 5, 0), (13.9, 6.8, 0), (12.9, 9.4, 0), (11, 9.85, 0), (8.6, 8.6, 0), (10.6, 5, 0)]
    V = np.concatenate([np.column_stack([np.sin(a) * (r - .5 * d * (np.arange(n) % 2) * .55), np.full(n, y), np.cos(a) * (r - .5 * d * (np.arange(n) % 2) * .55)]) for r, y, d in pr]); m = len(pr); F = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % m) * n + (j + 1) % n, ((i + 1) % m) * n + j) for i in range(m) for j in range(n)]
    o = [P(V, F, 'rubber:2b2b2e', 32)]; o += [] if plain else fine([box('rubber:38383c', -.35, 9.68, 10.4, .35, 9.96, 11.9, 0).at(ry=k) for k in [*range(0, 60, 9), *range(120, 180, 9), *range(240, 300, 9)]], ring(12.1, .16, 'rubber:38383c', 28, 3).at(0, 9.75, 0)); return o
@model
def old_tyre(): """The same with less on it, for the piles that no road goes round."""; return big_tyre(True)
@model
def shelf():
    """Stand for paint tins, 60 along z, 20 deep, up to 64, front to +x. Boards at 1, 17, 33, 49 and 62."""
    o = []; M = 'gloss:7d8489'
    for a in (-9, 9):
        for b in (-29, 29): o.append(box(M, a - 1, -3, b - 1, a + 1, 64, b + 1, .15))
    for y in (1, 17, 33, 49, 62.4): o += tone([box('wood:a98258', -10, y - 1.5, -30, 10, y, 30, .2)], lambda V: .95); o += fine(box(M, 9.4, y - 2, -30, 10, y - .2, 30, .1))
    o += fine(rod((-9.6, 1, -28), (-9.6, 32, 28), .4, M, 4), rod((-9.6, 32, -28), (-9.6, 62, 28), .4, M, 4)); return o
@model
def cabinet():
    """Steel cabinet on the back wall, 66 x 13 x 34, front to +z, back at z = 0."""
    G = 'gloss:7f8a8e'; o = [box(G, -33, 0, 0, 33, 34, 12, .5)]
    for s in (-1, 1): o += [box(G, min(s * .3, s * 32), 1, 11.8, max(s * .3, s * 32), 33, 13, .5), box('chrome:c9ced4', s * 3 - .5, 13, 13, s * 3 + .5, 19, 14.2, .2), *fine(box('gloss:6d787c', min(s * 6, s * 27), 5, 12.9, max(s * 6, s * 27), 29, 13.25, .4), *[box('dark:2c3236', s * 16.5 - 5, 25 + i * 1.2, 13.1, s * 16.5 + 5, 25.5 + i * 1.2, 13.4, 0) for i in range(3)])]
    return o
def carton(w, h, d, c='b98d5e', open_=False, words=None, seed=1):
    """A cardboard box standing on y = 0, a strip of tape along x."""
    K, D = 'card:' + c, 'card:8a6540'; g = np.random.default_rng(seed); o = tone(box(K, -w / 2, 0, -d / 2, w / 2, h, d / 2, .25), lambda V: .84 + .16 * smooth(0, h * .5, V[:, 1]) + .05 * noise(V, .2, seed))
    if open_:
        o = tone([box(K, -w / 2, 0, -d / 2, w / 2, .5, d / 2, 0)] + [box(K, -w / 2, 0, z - .2, w / 2, h, z + .2, 0) for z in (-d / 2 + .2, d / 2 - .2)] + [box(K, x - .2, 0, -d / 2, x + .2, h, d / 2, 0) for x in (-w / 2 + .2, w / 2 - .2)], lambda V: .84 + .16 * smooth(0, h * .5, V[:, 1])); f = d * .48
        for s in (-1, 1): o += at([box(K, -w / 2, 0, -.2, w / 2, f, .2, 0)], rx=s * 118, z=s * d / 2, y=h); o += at([box(K, -.2, 0, -d / 2, .2, f, d / 2, 0)], rz=-s * 105, x=s * w / 2, y=h)
    else: o += [box('gloss:cda86a', -w / 2 - .06, h - .02, -1.6, w / 2 + .06, h + .07, 1.6, 0), *[box('gloss:cda86a', s * w / 2 - .07, h - 5, -1.6, s * w / 2 + .07, h + .07, 1.6, 0) for s in (-1, 1)], *fine(box(D, -w / 2 + .3, h - .01, -.12, w / 2 - .3, h + .02, .12, 0))]
    if words: o += label(words, h * .16, 'dark:4a3320', 0, h * .5, d / 2 + .05, bold=.02)
    o += fine([box('paper:e6e2d6', w * .16, h * .14, d / 2, w * .4, h * .34, d / 2 + .06, 0), box('dark:2a2a2c', w * .18, h * .17, d / 2 + .05, w * .38, h * .2, d / 2 + .09, 0), box('dark:2a2a2c', w * .18, h * .24, d / 2 + .05, w * .3, h * .26, d / 2 + .09, 0)])
    # This side up: two arrows.
    if h > 14: o += fine([slab([(x - 1.1, 0), (x + 1.1, 0), (x + 1.1, 2), (x + 2.2, 2), (x, 4.4), (x - 2.2, 2), (x - 1.1, 2)], .08, 'dark:4a3320', 'z').at(-w * .3, h * .62, d / 2 + .04) for x in (0, 6)])
    return o
@model
def box1(): return carton(20, 27, 32, 'b98d5e', words='SPARES', seed=2)
@model
def box2(): return carton(24, 23, 26, 'c49a6a', words='HANDLE\nSOFTLY', seed=3)
@model
def box3(): return carton(30, 24, 26, 'ad8050', True, seed=4)
