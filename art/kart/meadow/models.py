"""Cardboard Meadow: a felt and cardboard landscape on a craft table."""
from common.kit import *
from common.models import critter, WOOL, FELT3, lamp

G1, G2, G3, G4, G5 = 'felt:56703a', 'felt:3d5a33', 'felt:708644', 'felt:2f5540', 'felt:83964f'
THREAD = 'knit:d8dc9a'


def puff(r, mat, seed=0, fat=.36, n=13, marks=2, thread=THREAD):
    """A stuffed felt cushion with a wavy edge, front and back domed; stands around its middle."""
    rs = np.random.RandomState(seed); a = np.arange(n) * TAU / n + rs.uniform(0, 1); k = r * (1 + np.where(np.arange(n) % 2, .10, -.07) + rs.uniform(-.05, .05, n)); E = np.stack([np.cos(a) * k, np.sin(a) * k, np.zeros(n)], 1); V = [*E]
    for s in (1, -1): V += [*(E * A(.74, .74, 0) + A(0, 0, s * r * fat * .8)), A(0, 0, s * r * fat)]
    if LESS[0]:                                                              # two flat domes over every second point
        E = E[::2]; n = len(E); V = [*E, A(0, 0, r * fat * .92), A(0, 0, -r * fat * .92)]; return G(Part(V, [(i, (i + 1) % n, n) for i in range(n)] + [((i + 1) % n, i, n + 1) for i in range(n)], mat, 120))
    F = []; m = n + 1
    for i in range(n): j = (i + 1) % n; F += [(i, j, n + j, n + i), (n + i, n + j, n + n), (j, i, n + m + i, n + m + j), (n + m + j, n + m + i, n + m + n)]
    g = G(Part(V, F, mat, 75))
    for i in range(marks):                                                  # little stitched leaves, on both sides
        q = rs.uniform(0, TAU); d = r * rs.uniform(.2, .62); x, y = math.cos(q) * d, math.sin(q) * d; z = r * fat * (1.0 - .32 * d / r)
        for s in (1, -1): g += stitches([(x, y, s * z), (x + .11 * r, y + .26 * r, s * z * .95)], thread, .30 * r, 0, .075 * r, (0, 0, s), .04) + stitches([(x, y, s * z), (x - .16 * r, y + .20 * r, s * z * .95)], thread, .26 * r, 0, .07 * r, (0, 0, s), .04)
    return g
def tree(seed, h=10., col=(G1, G3, G2), puffs=5, spread=3.):
    rs = np.random.RandomState(seed); lean = rs.uniform(-.5, .5, 2); top = A(lean[0], h * .62, lean[1]); W = 'wood:6f4a2c'
    g = tube([(0, 0, 0), (lean[0] * .1, h * .12, 0), (lean[0] * .5, h * .38, lean[1] * .4), top], [.95, .58, .46, .34], W, 6, sharp=70).vary(.2, 1.5, seed)
    for i in range(puffs):
        a = i * TAU / (puffs - 1) + seed; inner = i == puffs - 1; p = top + (A(0, h * .27, 0) if inner else A(math.cos(a) * spread, h * rs.uniform(-.02, .16), math.sin(a) * spread * .8)); r = h * rs.uniform(.19, .235)
        g += tube([top * A(.8, .72, .8), p], [.26, .14], W, 3, ends='oo') + puff(r, col[i % len(col)], seed * 10 + i).at(*p, yaw=math.degrees(-a) + 90 + rs.uniform(-35, 35), roll=rs.uniform(-15, 15), pitch=rs.uniform(-12, 12))
    return g.shade(lambda V: .80 + .2 * np.clip(V[:, 1] / h, 0, 1))
def fir(seed, h=9., c=G4, n=4):
    rs = np.random.RandomState(seed); g = tube([(0, 0, 0), (0, h * .4, 0)], [.42, .30], 'wood:5f3f26', 4, ends='oo'); N = 10; m = 2 if LESS[0] else 1
    for i in range(n):
        N = 10; f = i / n; y0 = h * (.14 + .74 * f); r = h * .29 * (1 - f * .80); H = h * (1.32 / n + .02) * (1 - f * .30); a = np.arange(N) * TAU / N + rs.uniform(0, 1); z = np.where(np.arange(N) % 2, 1., .80) * (1 + rs.uniform(-.06, .06, N)); lo = np.where(np.arange(N) % 2, -.09 * h * (1 - f * .5), 0.)
        if m == 2: a, z, lo = a[1::2], z[1::2], lo[1::2] * .6
        N = len(a); V = [A(0, y0 + H, 0)] + [A(math.sin(q) * r * .5, y0 + H * .42, math.cos(q) * r * .5) for q in a] + [A(math.sin(q) * r * k, y0 + d, math.cos(q) * r * k) for q, k, d in zip(a, z, lo)] + [A(0, y0 + H * .25, 0)]
        F = []
        if m == 2: V = V[:1] + V[1 + N:]; F = [(0, 1 + j, 1 + (j + 1) % N) for j in range(N)] + [(1 + (j + 1) % N, 1 + j, 1 + N) for j in range(N)]
        else:
          for j in range(N): k = (j + 1) % N; F += [(0, 1 + j, 1 + k), (1 + j, 1 + N + j, 1 + N + k, 1 + k), (1 + N + k, 1 + N + j, 1 + 2 * N)]
        g += G(Part(V, F, c, 44)).shade(lambda V, y0=y0, H=H: .72 + .36 * np.clip((V[:, 1] - y0) / H, 0, 1)[:, None] * A(.9, 1, .8))
    return g
def hump(w, h, n=9, seed=0, waves=4):
    """Outline of a bush: flat bottom, round lobes on top."""
    t = np.linspace(0, 1, n * 2 + 1); rs = np.random.RandomState(seed); return [(-w / 2, 0)] + [(-w / 2 * math.cos(math.pi * q) * (1 + .05 * abs(math.sin(waves * math.pi * q))), h * (math.sin(math.pi * q) ** .62) * (.80 + .20 * abs(math.sin(waves * math.pi * q + seed))) + .02) for q in t[1:-1]] + [(w / 2, 0)]
def bush(w, h, mat, seed=0, th=1.1, thread=THREAD, stripes=None):
    """Thick felt cut-out, stitched around the edge."""
    o = A(hump(w, h, 7, seed)); g = plate(o, th, mat, b=.28); c = o.mean(0)
    for s in (1, -1):
        q = c + (o[1:-1] - c) * .84; g += stitches([(x, y, s * th / 2) for x, y in q[:: s]], thread, .42, .34, .10, (0, 0, s))
        if stripes:
            for i, x in enumerate((-.30, 0, .30)): g += box(.24, h * (.62 if i != 1 else .74), .03, stripes[0], 0).at(x * w, .12, s * th / 2)
            for y in (.24, .52): g += box(w * (.78 if y < .3 else .66), .22, .035, stripes[1], 0).at(0, y * h, s * th / 2)
        else:
            for i in range(3): x = (i - 1) * w * .24; g += sum((stitches([(x, h * .22, s * th / 2), (x + d * w * .06, h * .22 + h * .24, s * th / 2)], thread, h * .24, 0, .10, (0, 0, s)) for d in (-1, 0, 1)), G())
    return g.shade(lambda V: .78 + .22 * np.clip(V[:, 1] / h * 1.4, 0, 1))
def bushy(seed, r=2., c=(G1, G2, G3)):
    rs = np.random.RandomState(seed); return sum((lump(r * k, r * k * .82, r * k, c[i % 3], 8, 5, .10, 2.4, seed + i).tf(lambda V: np.column_stack([V[:, 0], np.maximum(V[:, 1], -.12), V[:, 2]])).at(x, .1 + y, z) for i, (x, y, z, k) in enumerate(((0, .75 * r, 0, 1), (r * .95, .35 * r, .3, .72), (-r * .9, .4 * r, -.2, .78)))), G()).low(.72, r)


def gate(w=8.6, h=6.4, end=.76):
    """A hedge bough that grows on the left (+x) and hangs over a path 8.6 wide; the other side stays open, there is no ground for a leg."""
    t = np.linspace(0, math.pi * end, 11); up = lambda q: max(0, math.sin(q)) ** .7; inn = [(math.cos(q) * w / 2, up(q) * h) for q in t]; o = np.linspace(0, math.pi * end, 16); thick = lambda q: 1.6 - 1.0 * (q / (math.pi * end)) ** 3
    outr = [(math.cos(q) * (w / 2 + (1.3 + 1.5 * math.sin(q)) * thick(q)) * (1.0 + .05 * abs(math.sin(q * 6))), up(q) * (h + 2.7 * thick(q)) * (.93 + .10 * abs(math.sin(q * 6)))) for q in o]
    g = plate(outr + inn[::-1], 3.2, G2, b=.45)
    for s in (1, -1): g += stitches([(x * .955, y * .945, s * 1.62) for x, y in outr[1:-1]], THREAD, .6, .5, .15, (0, 0, s)) + stitches([(x * 1.09, y * 1.07, s * 1.62) for x, y in inn[:-1]], THREAD, .6, .5, .15, (0, 0, s))
    x, y = inn[-1]; g += puff(1.25, G3, 5, .5).at(x - .3, y + 1.1, 0)
    for x, y, r, i in ((6.2, 4.4, 1.5, 1), (4.4, 7.6, 1.5, 2), (-.4, 9.6, 1.3, 3)): g += puff(r, (G1, G3)[i % 2], i, .5).at(x, y, .3)
    return g.shade(lambda V: .76 + .24 * np.clip(V[:, 1] / 5, 0, 1))
def layer(out, y, th, top, felt=.28):
    """One terrace of the hills: a felt top glued on corrugated cardboard."""
    q = A(out); N = len(q); c = q.mean(0); f = lambda k, h: np.column_stack([(c + (q - c) * k)[:, 0], np.full(N, float(h)), -(c + (q - c) * k)[:, 1]]); R = 1 / np.linalg.norm(q - c, axis=1).mean()
    V = np.concatenate([f(1 + .25 * R, y), f(1 + .30 * R, y - felt), f(1, y - felt), f(1, y - felt - th * .16), f(1 - .30 * R, y - felt - th * .16), f(1 - .30 * R, y - th * .84), f(1, y - th * .84), f(1, y - th), f(1 - 4 * R, y + .02)]); F, M = [], []
    for z, m in ((0, top), (1, top), (2, CUT), (3, CUT), (4, DARK), (5, CUT), (6, CUT)): F += [(i + (z + 1) * N, (i + 1) % N + (z + 1) * N, (i + 1) % N + z * N, i + z * N) for i in range(N)]; M += [m] * N
    F += [(i, (i + 1) % N, (i + 1) % N + 8 * N, i + 8 * N) for i in range(N)]; M += [top] * N; F += [tuple(8 * N + x for x in t) for t in ears(c + (q - c) * (1 - 4 * R))]; M += [top] * (len(F) - len(M)); return G(Part(V, F, M, 34))
def terraces(rs, w, d, steps, cols, seed, n=22, th=2.1):
    g = G(); o = None
    for i in range(steps):
        k = (1 - i / steps * .82); q = blob2(n, 1, .13, seed + i, 5) * A(w / 2 * k, d / 2 * k) + A(rs[0], rs[1]) * i; g += layer(q, th * (i + 1), th, cols[i % len(cols)])
        g += stitches([(x * .965 + 0, th * (i + 1), -y * .965) for x, y in q[: n // 2 + 1]], THREAD, .8, .7, .16)
    return g.vary(.10, 14, seed)


def mound(w, d, h, mat, seed):
    """A round felt hill for the horizon, few triangles, one seam over its back."""
    N = 11; rs = np.random.RandomState(seed); a = np.arange(N) * TAU / N; k = 1 + rs.uniform(-.09, .09, N); V, F = [], []
    for r, y in ((1.0, 0), (.88, .42), (.52, .84)): V += [A(math.sin(q) * w / 2 * r * j, y * h * (1 + .08 * math.sin(q * 2 + seed)), math.cos(q) * d / 2 * r * j) for q, j in zip(a, k)]
    V.append(A(0, h, 0)); F = [(z * N + i, z * N + (i + 1) % N, (z + 1) * N + (i + 1) % N, (z + 1) * N + i) for z in range(2) for i in range(N)] + [(2 * N + i, 2 * N + (i + 1) % N, 3 * N) for i in range(N)]
    P = np.array(V); path = [P[z * N] for z in range(3)] + [P[3 * N]] + [P[z * N + N // 2] for z in (2, 1, 0)]; g = G(Part(V, F, mat, 80)).vary(.12, w * .4, seed); return g.shade(lambda V: .70 + .30 * np.clip(V[:, 1] / h * 1.6, 0, 1)) + stitches(np.array(path) * A(1, 1.0, 1) + A(0, .15, 0), THREAD, w * .045, w * .035, w * .009, unit(np.array(path) + A(0, h * .4, 0)))
def flower(c, h=2.2, seed=0):
    """A felt daisy on a wire: 40 triangles."""
    n = 6; a = np.arange(n * 2) * TAU / (n * 2); k = np.where(np.arange(n * 2) % 2, .78, .36); V = [A(math.sin(q) * r, .05 if r > .5 else 0, math.cos(q) * r) for q, r in zip(a, k)] + [A(0, .02, 0)]; m = len(V); F = [(i, (i + 1) % (2 * n), m - 1) for i in range(2 * n)]
    head = G(Part(V, F, f'felt:{c}', 60)) + G(Part([v - A(0, .06, 0) for v in V], [f[::-1] for f in F], f'felt:{c}', 60)) + lathe([(.27, 0), (.2, .16), (0, .2)], 'gloss:d9a326', 5, 70).at(y=.03)
    if LESS[0]: q = [(math.sin(i * TAU / 6) * .72, .04 if i % 2 else .1, math.cos(i * TAU / 6) * .72) for i in range(6)]; return G(Part([(-.1, 0, 0), (.1, 0, 0), (0, h, .1)], [(0, 1, 2), (2, 1, 0)], 'felt:4f6f3a')) + G(Part(q, [(0, 1, 2, 3, 4, 5), (5, 4, 3, 2, 1, 0)], f'felt:{c}', 60)).at(0, h, .1, pitch=34) + G(Part([(-.24, .16, -.2), (.24, .16, -.2), (0, .16, .3)], [(2, 1, 0)], 'gloss:d9a326')).at(0, h, .1, pitch=34)
    return tube([(0, 0, 0), (0, h, .1)], .07, 'felt:4f6f3a', 3, ends='oo') + head.at(0, h, .1, pitch=34) + G(Part([A(0, h * .1, 0), A(.55, h * .38, .1), A(.15, h * .5, 0)], [(0, 1, 2), (2, 1, 0)], 'felt:5d7a40'))
def flowers(seed, cs): rs = np.random.RandomState(seed); return sum((flower(cs[i % len(cs)], rs.uniform(1.4, 2.6), i).at(rs.uniform(-1.6, 1.6), 0, rs.uniform(-1.3, 1.3), yaw=rs.uniform(0, 360)) for i in range(3)), G()) + tuft('felt:5f7f3c', 4, 1.3, .6, seed)
def toadstool(c='b8352c', h=2.6):
    g = lathe([(.55, 0), (.42, h * .3), (.40, h * .66)], 'felt:ede0c8', 8, 70) + lathe([(.40, h * .62), (1.35, h * .58, f'felt:{c}'), (1.30, h * .74), (.85, h * .95), (0, h * 1.03)], 'felt:d9cbb0', 10, 60)
    for a, b in ((0, 35), (70, 58), (140, 34), (215, 55), (290, 40)): p = A(math.sin(math.radians(a)) * math.cos(math.radians(b)) * 1.28, h * .64 + math.sin(math.radians(b)) * h * .37, math.cos(math.radians(a)) * math.cos(math.radians(b)) * 1.28); g += lathe([(.20, 0), (0, .08)], 'felt:f0e6d2', 6, 70).at(*p, yaw=a, pitch=90 - b)
    return g
def tufts(seed=0): return tuft('felt:6a8440', 6, 1.5, .5, seed, .10) + tuft('felt:4f7434', 5, 1.1, .7, seed + 1, .12)


def tape():
    """Roll of paper tape standing across the road: the way through is a circle of radius 11 whose middle lies 4 above the road."""
    N, W, R, r = 32, 7., 18., 11.; a = lambda R0, z: [(R0, z)]
    prof = [(r, -W), (r + .9, -W - .3, 'paper:cf9c3a'), (r + 2.4, -W + .25, 'paper:dbab4b'), (r + 2.5, -W - .05, 'paper:cf9c3a'), (r + 5.2, -W + .1, 'paper:dbab4b'), (R, -W, 'paper:e0b04a'), (R, -W * .55, f'paper:{RED}'), (R, -W * .2, 'paper:e0b04a'), (R, W * .2, f'paper:{RED}'), (R, W * .55, 'paper:e0b04a'), (R, W, 'paper:dbab4b'), (r + 5.2, W - .1, 'paper:cf9c3a'), (r + 2.5, W + .05, 'paper:dbab4b'), (r + 2.4, W - .25, 'card:b98d5c'), (r + .9, W + .3, 'card:a87c4f'), (r, W, 'card:b08654'), (r, -W)]
    g = lathe(prof, 'card:a87c4f', N, 32).at(pitch=90); end = [A(math.sin(q) * (R + .15), math.cos(q) * (R + .15), 0) for q in np.linspace(.25, .62, 5)]; t = end[-1] + A(4.2, -.6, 0); L = end + [t, t + A(2.4, .9, 0)]
    V = [p + A(0, 0, z) for p in L for z in (-W * .97, W * .97)]; F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(L) - 1)]; g += G(Part(V + [v - A(.05, .12, 0) for v in V], F + [tuple(x + len(V) for x in f[::-1]) for f in F], 'paper:e8bf62', 60)); return g.at(y=4).vary(.08, 5, 1)
def pincushion():
    """Tomato pincushion, 22 wide."""
    n = 24; g = G(); L = []; R, H = 11., 14.; P = [(.30, 0), (.86, .10), (1.0, .38), (.93, .68), (.62, .90), (.22, .96), (0, .92)]; V, F = [], []
    for r, y in P[:-1]: V += [A(math.sin(q) * R * r * (1 + .06 * abs(math.cos(q * 4)) - (.05 if i % 3 == 0 else 0)), y * H, math.cos(q) * R * r * (1 + .06 * abs(math.cos(q * 4)) - (.05 if i % 3 == 0 else 0))) for i, q in enumerate(np.arange(n) * TAU / n)]
    V.append(A(0, H * .92, 0)); m = len(P) - 1
    for k in range(m - 1): F += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    F += [((m - 1) * n + i, (m - 1) * n + (i + 1) % n, len(V) - 1) for i in range(n)]; g = G(Part(V, F, 'felt:b8352c', 70))
    for i in range(8): a = i * 45; g += tube([(math.sin(math.radians(a)) * R * r * .99, y * H, math.cos(math.radians(a)) * R * r * .99) for r, y in ((.4, .02), (.90, .10), (1.0, .38), (.93, .68), (.62, .905), (.2, .97))], .16, 'knit:3f6b3a', 3, ends='oo')
    star = np.array([(math.sin(i * TAU / 12) * (5.6 if i % 2 == 0 else 2.2), math.cos(i * TAU / 12) * (5.6 if i % 2 == 0 else 2.2)) for i in range(12)]); g += plate(star, .3, 'felt:4f7a3a', fold=lambda x, y: -.05 * (x * x + y * y)).flat().at(y=H * 1.02) + ell(1.1, .7, 1.1, 'gloss:e8d9b8', 9, 5).at(y=H * 1.06)
    for i, (a, b, c) in enumerate(((20, 50, 'ede0c8'), (75, 38, '2fa39a'), (130, 60, 'd9a326'), (190, 42, 'e8e2d4'), (245, 55, '3d5a8a'), (300, 36, 'd9a326'), (340, 68, '2fa39a'))): d = A(math.sin(math.radians(a)) * math.cos(math.radians(b)), math.sin(math.radians(b)), math.cos(math.radians(a)) * math.cos(math.radians(b))); p = A(0, H * .45, 0) + d * A(R, H * .52, R) * .9; g += rod(p, p + d * 6.5, .14, STEEL, 4) + ell(.75, .75, .75, f'gloss:{c}', 7, 5).at(*(p + d * 6.8))
    return g
def yarn(col='c0563a', R=11., strands=11, needles=True, seed=0, tail=True):
    d = '%02x%02x%02x' % tuple(int(int(col[i:i + 2], 16) * .80) for i in (0, 2, 4)); g = ell(R * .97, R * .97, R * .97, f'knit:{d}', 14, 9); rs = np.random.RandomState(seed); q = np.linspace(0, TAU, 19)[:-1]
    for i in range(strands): k = rs.uniform(-.5, .5); g += tube(np.stack([np.cos(q) * R * math.cos(k), np.full(18, R * math.sin(k)), np.sin(q) * R * math.cos(k)], 1), R * .056, f'knit:{col}', 3, closed=True, sharp=90).at(yaw=rs.uniform(0, 360), pitch=rs.uniform(20, 160), k=1.0)
    g = g.at(y=R * .97)
    if needles:
        for s, c in ((1, 'd9a326'), (-1, '2fa39a')): a = A(-s * R * .5, R * .4, -R * .3); b = A(s * R * .95, R * 2.9, R * .3); g += rod(a, b, .52, 'wood:d8b27a', 6) + lathe([(.5, 0), (1.25, .3), (1.25, 1.1), (0, 1.5)], f'gloss:{c}', 9, 50).at(*b, roll=-s * 32)
    if not tail: return g
    t = np.linspace(0, 1, 12); g += tube(np.stack([R * .7 + 20 * t, .42 + 0 * t, 5 * np.sin(t * 7) + R * .3], 1), .42, f'knit:{col}', 4, sharp=80); return g
def windmill():
    """Card windmill, 22 high; m_sails turns around z."""
    n = 8; g = lathe([(4.2, 0), (4.0, .5), (3.7, .5), (2.5, 12.5), (2.9, 12.8), (2.9, 13.4), (0, 13.4)], CARD, n, 25, turn=22.5) + lathe([(2.9, 13.2), (3.1, 13.4, 'felt:b8352c'), (1.7, 16.4), (0, 17.6)], 'felt:a02c26', n, 30, turn=22.5)
    for y, a in ((4, 0), (8.5, 0), (7, 45), (5, -45)): R = (3.7 - (y - .5) * .1) * .925; g += (box(1.1, 1.7, .12, 'paint:4a3323', 0) + box(1.4, .25, .3, OAK, 0).at(y=-.25)).at(math.sin(math.radians(a)) * R, y, math.cos(math.radians(a)) * R, yaw=a, pitch=-5.5)
    g += (plate(A(hump(2., 3.2, 4, 0, 1)), .2, 'paint:2fa39a') + ell(.14, .14, .14, BRASS, 5, 3).at(.55, 1.5, .15)).at(0, .45, 3.62, pitch=-5.5) + rod((0, 14.6, 1.2), (0, 14.6, 3.7), .32, 'wood:6b4226', 6); s = lathe([(.55, 0), (.55, .4), (.3, .7), (0, .75)], BRASS, 8).at(pitch=90).at(z=-.1)
    for i in range(4):
        b = rod((0, .3, 0), (0, 8.6, 0), .17, 'wood:8a5f36', 4) + plate([(.15, 1.8), (2.2, 1.9), (2.35, 8.4), (.15, 8.3)], .12, 'cloth:ede0c8', 'cloth:b8352c').at(z=.05)
        for y in (3.4, 5.1, 6.8): b += box(2.1, .12, .2, 'wood:a47a48', 0).at(1.2, y, .06)
        s += b.at(roll=i * 90 + 12)
    return g.vary(.08, 5, 3).move('m_sails', (0, 14.6, 4.0), s.at(0, 14.6, 4.0))
def tent(c, c2, w=6., d=7., h=5.):
    g = G()
    for s in (1, -1): g += G(Part([A(s * w / 2, 0, -d / 2), A(s * w / 2, 0, d / 2), A(s * w * .22, h * .48, d / 2), A(0, h, d / 2 + .3), A(0, h, -d / 2), A(s * w * .22, h * .48, -d / 2)], [f[::s] for f in ((0, 5, 2, 1), (5, 4, 3, 2))] + [f[::-s] for f in ((0, 5, 2, 1), (5, 4, 3, 2))], f'cloth:{c}', 60)); g += stitches([(s * w * .46, .4, d / 2 - .4), (s * w * .24, h * .5, d / 2 - .4), (s * .2, h * .93, d / 2 - .3)], f'knit:{c2}', .5, .4, .13, unit(A(s, .55, 0)), .05); g += plate([(s * .1, h * .95), (s * w * .21, h * .48), (s * w * .46, 0), (s * w * .24, 0)][:: s], .06, f'cloth:{c2}').at(z=d / 2 + .02) + rod((s * w * .5, .1, d / 2), (s * w * .9, 0, d / 2 + 1.6), .05, ROPE, 3)
    return g + plate([(-w / 2, 0), (w / 2, 0), (0, h)], .06, f'cloth:{c}').at(z=-d / 2 + .3) + rod((0, 0, d / 2 + .2), (0, h + .9, d / 2 + .2), .16, 'wood:8a5f36', 5) + flags(A([(0, h + .8, d / 2 + .2), (0, h + .8, d / 2 + 1.8)]), 1.2, [f'felt:{c2}'])
def campfire():
    g = G()
    for i in range(5): g += rod((math.sin(i * TAU / 5) * 1.5, .15, math.cos(i * TAU / 5) * 1.5), (-math.sin(i * TAU / 5) * .2, 1.3, -math.cos(i * TAU / 5) * .2), .22, 'wood:6b4226', 5)
    for i in range(9): a = i * TAU / 9; g += lump(.42, .34, .40, 'stone:8c8a84', 6, 4, .15, 2, i).at(math.sin(a) * 2.1, .22, math.cos(a) * 2.1)
    for i, (h, c, r) in enumerate(((2.9, 'e8641e', .95), (2.3, 'ffae2e', .75), (1.6, 'ffe08a', .5))): g += lathe([(r * .5, .2), (r, .7), (r * .6, h * .55), (0, h)], f'glow:{c}', 6, 60, .1, i, 20 * i).at(z=i * .28)
    return g
def lantern(): return lathe([(0, 0), (.62, 0), (.62, .22), (.5, .3, 'glow:ffc864'), (.62, .7), (.5, 1.2, BRASS), (.55, 1.3), (.2, 1.6), (0, 1.62)], BRASS, 8, 40) + tube([(-.45, 1.3, 0), (-.3, 2.0, 0), (.3, 2.0, 0), (.45, 1.3, 0)], .045, IRON, 3, 6)


def blanket(w=26., d=18.):
    """Tartan rug with a fringe, a little crumpled."""
    green, dark, red, cream = 'cloth:3f6b46', 'cloth:26402f', 'cloth:a8322c', 'cloth:d8c79a'; nx, nz = 21, 15; f = lambda x, z: .18 * math.sin(x * .5 + z * .23) + .12 * math.sin(z * .8 - x * .2) + .2; line = [0, 0, 1, 0, 0, 2, 0]
    def cell(i, j): a, b = line[i % 7], line[j % 7]; return red if 1 in (a, b) else cream if a == 2 or b == 2 else (dark if (i // 7 + j // 7) % 2 == 0 and (i % 7 in (3, 4) or j % 7 in (3, 4)) else green)
    g = sheet(w, d, nx, nz, green, .14, f, cell=cell); V, F = [], []
    for s in (1, -1):
        for i in range(26): z = (i + .5) / 26 * d - d / 2; k = len(V); V += [A(s * w / 2, .3 + f(s * w / 2, z), z - .22), A(s * w / 2, .3 + f(s * w / 2, z), z + .22), A(s * (w / 2 + 1.1), .06, z + .1)]; F.append((k, k + 1, k + 2)[::-s])
    return g + G(Part(V, F, 'cloth:d8c79a'))
def crane(c='e8ddc6', c2='b8352c'):
    """Folded paper bird, 9 wide."""
    P, Q = f'paper:{c}', f'paper:{c2}'; t = lambda *v: Part([A(*p) for p in v], [tuple(range(len(v))), tuple(range(len(v)))[::-1]], [P, Q], 5); g = G()
    for s in (1, -1): g += G(t((0, 1.0, 1.4), (s * .75, 1.7, .5), (0, 0, 0)), t((s * .75, 1.7, .5), (s * .75, 1.7, -.5), (0, 0, 0)), t((s * .75, 1.7, -.5), (0, 1.0, -1.4), (0, 0, 0)), t((s * .2, 1.6, .9), (s * 4.6, 3.1, .1), (s * .2, 1.6, -.9)), t((0, .9, 1.2), (s * .28, .9, 1.0), (0, 3.6, 2.9)), t((0, .9, -1.2), (s * .28, .9, -1.0), (0, 3.9, -3.3)))
    return g + G(t((0, 3.65, 2.9), (.22, 3.3, 2.7), (0, 2.9, 4.0)), t((0, 3.65, 2.9), (0, 2.9, 4.0), (-.22, 3.3, 2.7)))
def boat(c='f1ece0', c2='3d6b8a'):
    P = f'paper:{c}'; t = lambda *v: Part([A(*p) for p in v], [tuple(range(len(v))), tuple(range(len(v)))[::-1]], P, 5); g = G()
    for s in (1, -1): g += G(t((0, 0, -2.2), (0, 0, 2.2), (s * 1.3, 1.7, 0)), t((0, 0, 2.2), (0, 2.1, 4.4), (s * 1.3, 1.7, 0)), t((s * 1.3, 1.7, 0), (0, 2.1, -4.4), (0, 0, -2.2)), t((s * .9, 1.2, 0), (0, 1.3, 2.2), (0, 4.2, 0)), t((s * .9, 1.2, 0), (0, 4.2, 0), (0, 1.3, -2.2)))
    return g + box(.05, .22, 5.4, f'paint:{c2}', 0).at(0, 1.1, 0)
def pinwheel():
    """Paper windmill on a stick, 12 high; m_wheel turns around z."""
    s = G(); cols = ('b8352c', 'ede0c8', '2fa39a', 'd9a326')
    for i in range(4): q = [(0, 0, 0), (2.9, .2, 0), (2.9, 2.9, 0), (1.9, 1.7, .9), (.4, .5, .9)]; s += G(Part([A(*p) for p in q], [(0, 1, 2, 3), (0, 3, 4), (3, 2, 1, 0), (4, 3, 0)], [f'paper:{cols[i]}'] * 2 + [f'paper:{cols[(i + 1) % 4]}'] * 2, 10)).at(roll=i * 90)
    s += lathe([(.4, 0), (.4, .2), (0, .45)], BRASS, 7).at(0, 0, .8, pitch=90); return (rod((0, 0, 0), (0, 9.6, 0), .2, 'wood:d2a469', 5)).move('m_wheel', (0, 9.2, .4), s.at(0, 9.2, .4))


def scissors(c='d9702a'):
    """Lying open a little, 44 long."""
    g = G()
    for s in (1, -1):
        b = plate([(-.9 * s, -1), (1.0 * s, -1.5), (1.5 * s, 6), (.1 * s, 26), (-.2 * s, 26)], .5, 'metal:b3b8bb', 'metal:d5d9da') + box(1.7, 5, .55, 'metal:9aa0a4', .1).at(s * .4, -5.4, -.27)
        q = np.linspace(0, TAU, 15)[:-1]; b += tube(np.stack([s * 2.4 + np.cos(q) * 3.0, -11.6 + np.sin(q) * (6.2 if s > 0 else 5.2), 0 * q], 1), (.95, .75), f'gloss:{c}', 6, closed=True, up=(0, 0, 1), sharp=80); g += b.at(roll=-s * 9, z=s * .27)
    return (g + screw(.95, BRASS).at(0, 0, .5, pitch=90)).flat().at(y=.8)
def blades(H=14.):
    """Open scissors stuck in the ground, tips down: the way through between the blades is 30 wide at the ground and 11 high in the middle, z = 0."""
    g = G()
    for s in (1, -1):
        a, b = A(s * 18.6, -3.0), A(-s * 1.4, H + 1.2); d = unit(b - a); n = A(-d[1], d[0]) * s; e = lambda t, w: tuple(a + (b - a) * t + n * w)
        # inner side = cutting edge (towards the road), outer side = back of the blade
        pts = [e(0, .2), e(.30, 1.5), e(.86, 1.9), e(1.0, 1.4), e(1.0, -1.2), e(.86, -1.1), e(.30, -.9), e(0, -.2)]; g += plate(pts, .7, 'metal:aab0b3', 'metal:d5d9da', b=.12).at(z=s * .42); L = b + d * 11.0; q = np.linspace(0, TAU, 17)[:-1]; m = b + d * 3.5; g += tube([(*b, s * .42), (*m, s * .42)], [(1.7, .8), (1.5, .9)], 'gloss:d9702a', 6, up=(0, 0, 1), sharp=80)
        an = math.atan2(d[1], d[0]); u, v = np.cos(q) * (7.2 if s > 0 else 6.2), np.sin(q) * 4.2; g += tube(np.stack([L[0] + u * math.cos(an) - v * math.sin(an), L[1] + u * math.sin(an) + v * math.cos(an), 0 * q + s * .42], 1), (1.5, 1.1), 'gloss:d9702a', 7, closed=True, up=(0, 0, 1), sharp=80)
    c = H - .05; return g + (screw(1.3, BRASS, 12).at(0, 0, .85, pitch=90) + screw(1.3, BRASS, 12).at(0, 0, -.85, pitch=-90)).at(y=c)
def glue():
    """Glue bottle, 30 high."""
    n = 16; g = lathe([(0, 0), (5.2, 0), (5.6, .5), (5.6, 17), (5.0, 19.4), (2.6, 21.6), (2.4, 22.4, 'gloss:d9702a'), (3.0, 22.4), (2.9, 24.6), (1.5, 27), (1.0, 30), (0, 30.2)], 'gloss:efe9dc', n, 40) + lathe([(5.68, 4), (5.68, 15)], f'paper:{RED}', n, 60) + lathe([(5.74, 6), (5.74, 13)], 'paper:ede0c8', n, 60)
    return (g + words('GLUE', 4.2, 'paint:3a2a22', .16, .20).tf(lambda V: np.column_stack([np.sin(V[:, 0] / 5.8) * (5.78 + V[:, 2]), V[:, 1], np.cos(V[:, 0] / 5.8) * (5.78 + V[:, 2])])).at(y=7.4) + lathe([(.7, 0), (.95, .8), (.5, 2.4), (0, 3.0)], 'gloss:f4efe2', 7, 80).at(5.4, 9.5, 1.6, pitch=180))
def jar():
    """Tin with pencils and brushes, 40 high."""
    n = 18; rs = np.random.RandomState(5); g = lathe([(0, .3), (8, .3), (8.3, 0), (8.3, .8), (8, 1.1, 'paint:2f7f8a'), (8, 17), (8.3, 17.3, STEEL), (8.3, 18.1), (7.7, 18.1), (7.5, 2), (0, 2)], STEEL, n, 40)
    for y in (3.6, 14.2): g += lathe([(8.06, y), (8.06, y + .8)], 'paint:ede0c8', n)
    for i, c in enumerate(('b8352c', 'd9a326', '3f7a4a', '3d5a8a', 'c86a3a', '7a5a96')):
        a = i * TAU / 6; p = A(math.sin(a) * 3.0, 2.5, math.cos(a) * 3.0); q = A(math.sin(a) * 6.6, 30 + rs.uniform(-2, 5), math.cos(a) * 6.6); d = unit(q - p); g += rod(p, q, .82, f'paint:{c}', 6) + rod(q, q + d * 2.4, .80, 'wood:e0bd8a', 6, .22) + rod(q + d * 2.3, q + d * 3.2, .24, f'paint:{c}', 5, .02)
    for a, h, w in ((.6, 36, 1.5), (3.6, 39, 1.1)): q = A(math.sin(a) * 5.0, h - 6, math.cos(a) * 5.0); d = unit(q - A(0, 0, 0)); g += rod((0, 2.5, 0), q, .5, 'wood:c9803c', 6) + rod(q, q + d * 2.4, .62, STEEL, 7, w * .72) + tube([q + d * 2.3, q + d * 4.2, q + d * 7], [w * .72, w, .1], 'fur:7a4a2a', 7, sharp=80)
    return g
def ruler(L=62.):
    g = box(5.2, .55, L, 'wood:d8ab62', .1).vary(.10, 6, 2); V, F = [], []
    for i in range(1, int(L / 1.7)): z = i * 1.7 - L / 2; w = 2.0 if i % 5 == 0 else 1.0; k = len(V); V += [A(2.5, .56, z - .08), A(2.5, .56, z + .08), A(2.5 - w, .56, z + .08), A(2.5 - w, .56, z - .08)]; F.append((k + 3, k + 2, k + 1, k))
    return g + G(Part(V, F, 'paint:4a3020')) + box(.5, .62, L, BRASS, 0).at(x=-2.45)
def machine():
    """Old sewing machine, 84 wide and 62 high, faces +z."""
    K, Q = 'gloss:20201f', 'metal:c9a24a'; g = box(88, 5, 34, 'wood:7a4a2a', 1.2) + box(80, 4, 26, K, 1.0).at(y=5); base = 9.
    arm = [(-36, 0), (-22, 0), (-20, 6), (-21, 26), (-17, 31), (20, 31), (24, 27), (24, 16), (34, 16), (35, 30), (32, 40), (22, 45), (-22, 46), (-34, 42), (-38, 32), (-38, 8)]; g += plate([(-x, y) for x, y in arm], 11, K, b=2.0).at(y=base) + lathe([(0, 0), (9.5, 0), (10, 1), (10, 2.4), (8.4, 3.2), (4, 3.4), (2.5, 6), (0, 6)], K, 20, 40).at(39, base + 32, 0, roll=-90) + ring(9.4, .55, Q, 20, 4).at(41.6, base + 32, 0, roll=-90)
    for x0, x1, y in ((-30, 16, 34.6), (-30, 16, 42.4)): g += box(x1 - x0, .5, .2, Q, 0).at(-(x0 + x1) / 2, base + y, 5.55)
    g += words('PATCH', 4.6, Q, .25, .18).at(7, base + 36, 5.6) + rod((-29, base - 2.5, 0), (-29, base + 18, 0), .9, STEEL, 8) + rod((-29, base - 3.5, 0), (-29, base - 1, 0), .3, STEEL, 5) + box(4.5, .7, 6, STEEL, .2).at(-29, base - 3.4, 1) + box(16, .5, 14, STEEL, .1).at(-29, base - 4.2 + .3, 0)
    g += rod((8, base + 45, 0), (8, base + 56, 0), .5, STEEL, 6) + lathe([(0, 0), (3.6, 0), (3.6, 1), (2.6, 1.6, f'knit:{RED}'), (3.0, 2.2), (3.0, 7.6), (2.6, 8.4, 'wood:c99a62'), (3.6, 9), (3.6, 10), (0, 10)], 'wood:c99a62', 12, 35).at(8, base + 45, 0) + tube([(5, base + 52, 0), (-18, base + 50, 2), (-31, base + 40, 6), (-30, base + 18, 6.4), (-29, base + 2, 1)], .14, f'knit:{RED}', 3)
    return g
def pond():
    """Water of blue satin with a stitched felt rim and button lilies; about 44 x 34."""
    q = blob2(26, 1, .12, 8, 5) * A(22, 17); g = plate(q, .5, 'cloth:3f7a92', 'cloth:2f6078').flat().at(y=.28); V, F = [], []; n = len(q); c = q.mean(0)
    for k, y in ((1.10, .0), (1.06, .75), (.96, .85), (.93, .5)): V += [A(x, y, -z) for x, z in c + (q - c) * k]
    for z in range(3): F += [(i + z * n, (i + 1) % n + z * n, (i + 1) % n + (z + 1) * n, i + (z + 1) * n) for i in range(n)]
    g += G(Part(V, F, G2, 50)) + stitches([(x, .88, -z) for x, z in np.vstack([c + (q - c) * 1.01, c + (q[:1] - c) * 1.01])], THREAD, 1.1, .9, .2, across=70)
    for i, (x, z, r, m) in enumerate(((-9, 4, 2.6, 'gloss:4f8a4a'), (-4, 9, 1.8, 'gloss:7fae4a'), (8, -5, 3.0, 'gloss:4f8a4a'), (12, 1, 1.9, 'gloss:d58aa0'), (-13, -4, 2.0, 'gloss:ede0c8'), (2, -10, 2.2, 'gloss:7fae4a'), (5, 7, 1.6, 'gloss:d9a326'))): g += button(r, m, 12).at(x, .55, z, yaw=i * 40, roll=2)
    for i in range(3):                                                         # ripples: lighter thread
        a = np.linspace(.3, 2.4, 8) + i * 2; g += tube(np.stack([np.cos(a) * (3.2 + i * 1.2) + (-2, 3, -6)[i], np.full(8, .58), np.sin(a) * (2.2 + i) + (1, 2, -8)[i]], 1), (.10, .03), 'knit:9cc8d4', 4)
    return g
def reeds(seed=0):
    rs = np.random.RandomState(seed); g = tuft('felt:5f8a3c', 6, 4.2, .9, seed, .045, .25)
    for i in range(3): x, z, h = rs.uniform(-.8, .8), rs.uniform(-.8, .8), rs.uniform(3.6, 5.2); g += rod((x, 0, z), (x * 1.3, h, z), .08, 'felt:4f7434', 3) + lathe([(0, 0), (.27, .1), (.27, 1.2), (0, 1.35)], 'felt:6b4226', 6, 60).at(x * 1.3, h - .3, z)
    return g
def woolball():
    """The ball of wool that rolls over the road: radius 1.9, origin in its middle."""
    return yarn('d9a326', 1.9, 8, False, 5, False).at(y=-1.84)
def rug(seed, w, d, mat, thread=THREAD):
    """A big piece of felt on the ground, sewn on. The meadow is a quilt of these."""
    rs = np.random.RandomState(seed); q = []
    for (x0, y0), (x1, y1) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): q += [((x0 + (x1 - x0) * t) * w / 2 * rs.uniform(.90, 1.02), (y0 + (y1 - y0) * t) * d / 2 * rs.uniform(.90, 1.02)) for t in (0, .25, .5, .75)]
    q = A(q); g = plate(q, .22, mat, b=.08).flat().at(y=.0); p = [(x * .955, .11, -y * .955) for x, y in q]; return (g + stitches(p + p[:1], thread, 1.15, 1.0, .20)).vary(.12, 15, seed)
def base():
    """The board under everything: 100 x 100, scale it in x and z. Its top is at 0."""
    n = 40; a = np.arange(n) * TAU / n; rs = np.random.RandomState(3); r = 50 / (np.abs(np.cos(a)) ** 5 + np.abs(np.sin(a)) ** 5) ** .2 * (1 + rs.uniform(-.012, .012, n)); q = np.stack([np.cos(a) * r, np.sin(a) * r], 1); g = G()
    P = lambda k, y: np.column_stack([q[:, 0] * k, np.full(n, float(y)), -q[:, 1] * k]); V = np.concatenate([P(1, 0), P(1.002, -.5), P(1, -.5), P(1, -.9), P(.993, -.9), P(.993, -2.2), P(1, -2.2), P(1, -2.6), P(1.006, -2.6), P(1.006, -3.0), P(1.0, -3.0), P(1.0, -4.6), P(1.006, -4.6), P(1.006, -5.0)]); F, M = [], []
    for z, m in enumerate((G1, G1, CARD, CUT, DARK, CUT, CARD, CUT, CARD, CUT, DARK, CUT, CARD)): F += [(i + (z + 1) * n, (i + 1) % n + (z + 1) * n, (i + 1) % n + z * n, i + z * n) for i in range(n)]; M += [m] * n
    k = 7; X = np.linspace(-1, 1, k + 1); T = ears(q); F += T; M += [G1] * len(T); return G(Part(V, F, M, 30))
def tag():
    """Paper tag on a string: a signpost."""
    return rod((0, 0, 0), (.1, 5.4, 0), .24, 'wood:8a5f36', 6) + (plate([(-2.6, 0), (1.7, 0), (2.7, 1.1), (1.7, 2.2), (-2.6, 2.2)], .16, 'card:d8b482') + stitches([(-2.3, .25, .08), (1.5, .25, .08)], 'knit:b8352c', .4, .3, .09, (0, 0, 1)) + stitches([(-2.3, 1.95, .08), (1.5, 1.95, .08)], 'knit:b8352c', .4, .3, .09, (0, 0, 1)) + plate([(-1.6, .85), (.2, .85), (.2, .45), (1.5, 1.1), (.2, 1.75), (.2, 1.35), (-1.6, 1.35)], .05, f'paint:{RED}').at(z=.1)).at(0, 2.9, .28, roll=3)


MODELS = dict(woolball=woolball, base=base, rug_a=lambda: rug(1, 46, 38, G3), rug_b=lambda: rug(2, 34, 44, G2), rug_c=lambda: rug(3, 28, 26, 'felt:647d40'), rug_d=lambda: rug(4, 22, 20, 'cloth:4d6b46', 'knit:ede0c8'), tape=tape, pincushion=pincushion, yarn=yarn, yarn_b=lambda: yarn('3f7f86', 7., 8, False, 3), windmill=windmill, machine=machine, pond=pond,
    tree_a=lambda: tree(1), tree_b=lambda: tree(5, 12.5, (G3, G1, G5), 6, 3.6), tree_c=lambda: tree(9, 8., (G2, G1, G2), 4, 2.4), fir_a=lambda: fir(1), fir_b=lambda: fir(2, 12.5, 'felt:35694a', 5), fir_c=lambda: fir(3, 6.5, 'felt:3f7348', 4),
    gate=gate, mound_a=lambda: mound(64, 40, 17, G2, 1), mound_b=lambda: mound(48, 36, 12, G1, 2), mound_c=lambda: mound(80, 44, 24, G4, 5), bush_a=lambda: bush(6., 3., G2, 0), bush_b=lambda: bush(4.6, 2.5, G1, 1), bush_c=lambda: bush(5.4, 2.7, 'cloth:3f6b46', 2, stripes=('cloth:26402f', 'cloth:a8322c')), bush_d=lambda: bushy(1), bush_e=lambda: bushy(6, 1.5, (G3, G5, G1)),
    hill_a=lambda: terraces((1, .6), 62, 46, 3, (G1, G3, G5), 1), hill_b=lambda: terraces((-1, .4), 40, 32, 3, (G2, G1, G3), 4, 20), hill_c=lambda: terraces((.5, 0), 26, 22, 2, (G1, G5), 7, 18, 1.7), hill_d=lambda: terraces((2, 1), 84, 60, 5, (G2, G1, G3, G1, G5), 11, 24, 3.2),
    flowers_a=lambda: flowers(1, ('d9a326', 'ede0c8', 'c86a8a')), flowers_b=lambda: flowers(2, ('b8352c', 'ede0c8', '7a6aa8')), toadstool=toadstool, toadstool_b=lambda: toadstool('c8803a', 1.9), tufts=tufts, reeds=reeds,
    tent_a=lambda: tent('c0563a', 'ede0c8'), tent_b=lambda: tent('3d6b6e', 'd9a326', 5.2, 6.2, 4.4), campfire=campfire, lantern=lantern, blanket=blanket, crane=crane, crane_b=lambda: crane('d9a326', 'ede0c8'), boat=boat, pinwheel=pinwheel, scissors=scissors, blades=blades, glue=glue, jar=jar, ruler=ruler, tag=tag)
# Simple versions for phones and for far away, where they are clearly smaller than what the packer makes by itself.
MODELS |= {n + '~': simple(MODELS[n]) for n in 'rug_a rug_b rug_c rug_d tree_a tree_b tree_c fir_a fir_b fir_c gate mound_a mound_b mound_c bush_a bush_b bush_d bush_e flowers_a flowers_b tufts reeds tent_a tent_b campfire lantern scissors blades glue tag'.split()}
