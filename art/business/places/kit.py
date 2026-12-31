"""Shapes for the board's little buildings, copied from art/kart/common/kit.py and cut down. Axes are the game's: x, y up, z forward (the front looks to +z).
Sizes here are hundredths of a board space (a city piece is at most 84 wide, 56 deep, 62 high); export() makes them board units.
A material is written 'kind:rrggbb'. Every shape gives a G, a bag of parts that can be moved, turned, coloured and added."""
import json, math, struct
import numpy as np

A = lambda *p: np.array(p[0] if len(p) == 1 else p, float)
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
TAU = 2 * math.pi
EASY = [False]                                              # on: rougher rounding, for the simple versions that phones draw; all colours and windows stay
few = lambda n: max(min(n, 4), round(n * .6) + (n < 8)) if EASY[0] else n


def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
def rot(yaw=0, pitch=0, roll=0):
    """Same order as three.js 'YXZ': first roll (about z), then pitch (about x), then yaw (about y). Degrees."""
    a, b, c = (math.radians(q) for q in (yaw, pitch, roll)); Y = A([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
    X = A([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Z = A([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z


class Part:
    """V points, F faces (any number of corners, counter-clockwise from outside), M a material for each face, C a brightness for each point."""
    def __init__(s, V, F, M, sharp=38, C=None): s.V = np.asarray(V, float).reshape(-1, 3); s.F = [tuple(f) for f in F]; s.M = [M] * len(s.F) if isinstance(M, str) else list(M); s.sharp = sharp; s.C = np.ones((len(s.V), 3)) if C is None else C


class G:
    def __init__(s, *parts): s.p = list(parts)
    def __add__(s, o): return G(*s.p, *o.p)
    def __radd__(s, o): return s if o == 0 else o + s
    def tf(s, fn, flip=False): return G(*[Part(fn(p.V), [f[::-1] for f in p.F] if flip else p.F, p.M, p.sharp, p.C) for p in s.p])
    def at(s, x=0., y=0., z=0., yaw=0, pitch=0, roll=0, k=1.):
        k = A(k) if np.ndim(k) else A(k, k, k); R = rot(yaw, pitch, roll); d = A(x, y, z); return s.tf(lambda V: (V * k) @ R.T + d, k.prod() < 0)
    def swap(s, **to): return G(*[Part(p.V, p.F, [to.get(m.split(':')[1], m) for m in p.M], p.sharp, p.C) for p in s.p])
    def shade(s, fn): return G(*[Part(p.V, p.F, p.M, p.sharp, p.C * np.asarray(fn(p.V)).reshape(len(p.V), -1)) for p in s.p])
    def soft(s, deg): return G(*[Part(p.V, p.F, p.M, deg, p.C) for p in s.p])
    def tris(s): return sum(len(f) - 2 for p in s.p for f in p.F)
    def box(s): V = np.concatenate([p.V for p in s.p]); return V.min(0), V.max(0)
    def four(s, x, z): return sum((s.at(i * x, 0, j * z) for i in (-1, 1) for j in (-1, 1)), G())       # one in each corner
    def pair(s, x, y=0., z=0.): return s.at(-x, y, z) + s.at(x, y, z)
    def round(s, n=4, r=0., start=0): return sum((s.at(0, 0, r).at(yaw=start + i * 360 / n) for i in range(n)), G())


# ---------------------------------------------------------------- basic shapes
def box(w, h, d, mat, b=.8, top=None):
    """Stands on y = 0. b = bevel (0: twelve triangles). top = other material for the upper face."""
    H = A(w, h, d) / 2; c = A(0, h / 2, 0)
    if b <= 0:
        V = [A(x, y, z) * H + c for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        return G(Part(V, F, [mat, mat, mat, top or mat, mat, mat], 30))
    b = min(b, H.min() * .8); V, F, M = [], [], []; idx = lambda e, k: ((e[0] > 0) * 4 + (e[1] > 0) * 2 + (e[2] > 0)) * 3 + k
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for k in range(3): q = H - b; q[k] = H[k]; V.append(A(sx, sy, sz) * q + c)
    for k in range(3):
        a, e2 = [(1, 2), (2, 0), (0, 1)][k]
        for s in (-1, 1):
            q = []
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): e = [0, 0, 0]; e[k], e[a], e[e2] = s, x, y; q.append(idx(e, k))
            F.append(q if s > 0 else q[::-1]); M.append(top if top and k == 1 and s > 0 else mat)
        for x in (-1, 1):
            for y in (-1, 1):
                e0 = [0, 0, 0]; e0[k], e0[a], e0[e2] = -1, x, y; e1 = list(e0); e1[k] = 1; q = [idx(e0, a), idx(e0, e2), idx(e1, e2), idx(e1, a)]; F.append(q if x * y < 0 else q[::-1]); M.append(mat)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): q = [idx((sx, sy, sz), k) for k in range(3)]; F.append(q if sx * sy * sz > 0 else q[::-1]); M.append(mat)
    p = Part(V, F, M, 60); mid = p.V.mean(0)
    for i, f in enumerate(p.F):
        v = p.V[list(f)]
        if np.cross(v[1] - v[0], v[2] - v[0]) @ (v.mean(0) - mid) < 0: p.F[i] = f[::-1]
    return G(p)


def lean(prof):
    """The same profile without the rings that hardly change it; where a new colour starts, the ring stays."""
    tol = .075 * max(p[0] for p in prof); keep = {0, len(prof) - 1} | {i for i, p in enumerate(prof) if len(p) > 2}; todo = list(zip(sorted(keep), sorted(keep)[1:]))
    while todo:
        a, b = todo.pop(); u = A(*prof[b][:2]) - prof[a][:2]; l = math.hypot(*u) + 1e-9; D = [(abs(u[0] * (prof[i][1] - prof[a][1]) - u[1] * (prof[i][0] - prof[a][0])) / l, i) for i in range(a + 1, b)]
        if D and max(D)[0] > tol: i = max(D)[1]; keep.add(i); todo += [(a, i), (i, b)]
    return [prof[i] for i in sorted(keep)]
def lathe(prof, mat, seg=8, sharp=38, turn=0.):
    """prof: (radius, height[, material of the band that starts here]) from bottom to top, around the y axis. Start and end with radius 0 to close it."""
    prof = lean(prof) if EASY[0] else prof; seg = few(seg); V, F, M, L, m = [], [], [], [], mat; a = np.arange(seg) * TAU / seg + math.radians(turn)
    for p in prof:
        if p[0] < 1e-6: L.append([len(V)] * seg); V.append(A(0, p[1], 0))
        else: L.append(list(range(len(V), len(V) + seg))); V.extend(np.stack([np.sin(a) * p[0], np.full(seg, float(p[1])), np.cos(a) * p[0]], 1))
        if len(L) > 1:
            x, y = L[-2], L[-1]
            for j in range(seg):
                k = (j + 1) % seg; q = [x[j], x[k], y[k], y[j]]; q = [e for z, e in enumerate(q) if e not in q[:z]]
                if len(q) > 2: F.append(q); M.append(m)
        if len(p) > 2: m = p[2]
    return G(Part(V, F, M, sharp))
def cyl(r, h, mat, seg=8, r2=None, top=None, sharp=40): return lathe([(0, 0), (r, 0), (r if r2 is None else r2, h, top or mat), (0, h)], mat, seg, sharp)
def tier(w, d, prof, mat):
    """Like lathe, but with a rectangle w x d as the ground plan; prof: (distance outside of that rectangle, height[, material]). Cornices, steps, roofs, trays."""
    V, F, M, m = [], [], [], mat
    for i, p in enumerate(prof):
        x, z = w / 2 + p[0], d / 2 + p[0]; V += [A(-x, p[1], z), A(x, p[1], z), A(x, p[1], -z), A(-x, p[1], -z)]
        if i:
            for j in range(4): k = (j + 1) % 4; F.append((i * 4 - 4 + j, i * 4 - 4 + k, i * 4 + k, i * 4 + j)); M.append(m)
        if len(p) > 2: m = p[2]
    n = len(prof) * 4 - 4; F += [(3, 2, 1, 0), (n, n + 1, n + 2, n + 3)]; M += [M[0], m]; return G(Part(V, F, M, 28))
def ell(rx, ry, rz, mat, seg=8, rings=5, sharp=80): rings = max(4, rings - 2) if EASY[0] else rings; return lathe([(math.sin(math.pi * i / rings), -math.cos(math.pi * i / rings)) for i in range(rings + 1)], mat, seg, sharp).at(k=(rx, ry, rz))
def lump(rx, ry, rz, mat, seg=8, rings=5, amp=.12, freq=2.2, seed=0):
    """A ball that is a little uneven."""
    w = np.random.RandomState(seed).normal(size=(3, 3)) * freq; g = ell(1, 1, 1, mat, seg, rings); return g.tf(lambda V: V * (1 + amp * sum(np.sin(V @ w[i] + i * 2.1) for i in range(3)) / 2)[:, None] * A(rx, ry, rz))


def curve(pts, n):
    """n + 1 even samples of a smooth curve through the points (any number of columns)."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for t in np.linspace(0, len(p) - 3, n + 1):
        i = min(int(t), len(p) - 4); u = t - i; a, b, c, d = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(o)
def tube(pts, r, mat, seg=6, n=None, ends='ff', up=None, closed=False, sharp=60):
    """Along points. r: a number, a list, or (wide, high) pairs. ends: f flat, o open, r round, p pointed."""
    pts = np.asarray(pts, float); r = np.asarray(r, float); r = np.full((len(pts), 2), float(r)) if r.ndim == 0 else np.stack([r, r], 1) if r.ndim == 1 and len(r) == len(pts) else np.tile(r, (len(pts), 1)) if r.ndim == 1 else r
    seg = few(seg); n = max(2, round(n * .7)) if n and EASY[0] else n
    if n: q = curve(np.hstack([pts, r]), n); pts, r = q[:, :3], np.maximum(q[:, 3:], 0)
    N = len(pts); t = unit(np.roll(pts, -1, 0) - np.roll(pts, 1, 0) if closed else np.gradient(pts, axis=0)); u = A(up) if up is not None else (A(0, 1, 0) if abs(t[0][1]) < .9 else A(0, 0, 1)); a = np.arange(seg) * TAU / seg + math.pi / seg
    V, F = [], []
    for i in range(N):
        if up is None: u = unit(u - t[i] * (u @ t[i]))
        s = unit(np.cross(t[i], u)); w = np.cross(s, t[i]); V.append(pts[i] + np.outer(np.cos(a) * r[i][0], s) + np.outer(np.sin(a) * r[i][1], w))
    V = np.concatenate(V)
    for i in range(N if closed else N - 1):
        for j in range(seg): k = (j + 1) % seg; F.append((i * seg + j, (i + 1) % N * seg + j, (i + 1) % N * seg + k, i * seg + k))
    if not closed:
        for e, i, q in (('a', 0, ends[0]), ('b', N - 1, ends[1])):
            o = -t[0] if e == 'a' else t[-1]; R = [i * seg + j for j in range(seg)]; R = R if e == 'a' else R[::-1]
            if q == 'f': F.append(tuple(R))
            if q in 'rp': V = np.vstack([V, pts[i] + o * r[i].min() * (.75 if q == 'r' else 2.2)]); F += [(R[j], R[(j + 1) % seg], len(V) - 1) for j in range(seg)]
    return G(Part(V, F, mat, sharp))
def rod(a, b, r, mat, seg=5, r2=None, ends='ff'): return tube([a, b], [r, r if r2 is None else r2], mat, seg, ends=ends)


def ears(P):
    """Triangles of a flat outline (counter-clockwise)."""
    P = [tuple(p) for p in P]; I = list(range(len(P))); T = []; cr = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0])
    while len(I) > 3:
        best = None
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]; q = cr(a, b, c)
            if q <= 1e-12 or any(cr(a, b, d) > -1e-12 and cr(b, c, d) > -1e-12 and cr(c, a, d) > -1e-12 for d in I if d not in (a, b, c) and P[d] not in (P[a], P[b], P[c])): continue
            s = q / (math.dist(P[a], P[b]) * math.dist(P[b], P[c]) * math.dist(P[c], P[a]) + 1e-9) ** .66
            if best is None or s > best[0]: best = (s, k)
        if best is None: best = (0, 0)
        k = best[1]; T.append((I[k - 1], I[k], I[(k + 1) % len(I)])); I.pop(k)
    return T + [tuple(I)]
def plate(out, th, mat, side=None, b=0., back=None):
    """An outline (x, y) made thick; stands, front towards +z, z from -th/2 to th/2. side = material of the cut edge, or a list with one for each line of the outline; b = bevel."""
    q = A(out); N = len(q); ar = sum(q[i][0] * q[(i + 1) % N][1] - q[(i + 1) % N][0] * q[i][1] for i in range(N)); q = q if ar > 0 else q[::-1]; L = lambda P, z: np.column_stack([P, np.full(N, float(z))]); f = q
    if b: e = unit(np.roll(q, -1, 0) - q); n = np.stack([-e[:, 1], e[:, 0]], 1); m = unit(n + np.roll(n, 1, 0)); f = q + m * (b / np.maximum(.45, (m * n).sum(1)))[:, None]
    T = ears(f); V = np.concatenate([L(f, th / 2), L(q, th / 2 - b), L(q, -th / 2)] if b else [L(q, th / 2), L(q, -th / 2)]); k = 3 if b else 2; F = list(T); M = [mat] * len(T); T2 = ears(q) if b else T
    for z in range(k - 1): F += [(i + z * N, i + (z + 1) * N, (i + 1) % N + (z + 1) * N, (i + 1) % N + z * N) for i in range(N)]; M += side if isinstance(side, list) else [side or mat] * N
    F += [tuple(x + (k - 1) * N for x in t[::-1]) for t in T2]; M += [back or mat] * len(T2); return G(Part(V, F, M, 32))
def prism(out, h, mat, side=None, b=0.):
    """The same lying down: an outline (x, z) standing on y = 0, h high; mat is the upper face, b the bevel around it."""
    return plate([(x, -z) for x, z in out], h, mat, side, b).at(pitch=-90).at(y=h / 2)


# ---------------------------------------------------------------- for buildings
def bow(w, h, x=0., y=0., n=3, point=True, foot=True):
    """Outline of an arch, from the lower right over the top to the lower left. point: Mughal arch, otherwise a half circle; n: steps for each half."""
    r = w / 2; rise = min(h * .8, w * (.62 if point else .5)); t = np.linspace(0, 1, n + 1); P = A([(r, 0), (r, rise * .62), (r * .5, rise * .84), (0, rise)])
    H = [tuple((1 - q) ** 3 * P[0] + 3 * q * (1 - q) ** 2 * P[1] + 3 * q * q * (1 - q) * P[2] + q ** 3 * P[3]) for q in t] if point else [(r * math.cos(q * math.pi / 2), rise * math.sin(q * math.pi / 2)) for q in t]
    H = [(a, b + h - rise) for a, b in H]; H = H + [(-a, b) for a, b in H[-2::-1]]; return [(a + x, b + y) for a, b in ([(r, 0)] if foot else []) + H + ([(-r, 0)] if foot else [])]
def wall(w, h, th, gates, mat, n=3, point=True, top=None, inner=None, b=0.):
    """A wall with ways through it that stand on the ground. gates: (x, width, height). top: other outline for the upper edge, from right to left."""
    q = [(-w / 2, 0)]; n = min(n, 2) if EASY[0] else n
    for x, gw, gh in sorted(gates): q += bow(gw, gh, x, n=n, point=point)[::-1]
    return plate(q + [(w / 2, 0)] + (top or [(w / 2, h), (-w / 2, h)]), th, mat, inner, b)
def hole(w, h, mat, x=0., y=0., n=2, point=True, out=.35):
    """A dark window or gate, painted on a wall that ends at z = 0; n = 0: a rectangle, also for bands and beams. Only a front face, so the game's ink, which is as wide as a small window on the whole board, does not draw around it."""
    n = min(n, 1) if EASY[0] else n; q = bow(w, h, x, y, n, point) if n else [(x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h), (x - w / 2, y)]; T = ears(q); return G(Part([(a, b, out) for a, b in q], T, mat))
def stack(out, bands, mat, top=None):
    """A column over an outline (x, z), counter-clockwise seen from below; bands: (height, colour of what begins there)."""
    q = out if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(out, out[1:] + out[:1])) < 0 else out[::-1]; n = len(q); H = [0] + [b[0] for b in bands]; C = [mat] + [b[1] for b in bands]; V = [(x, h, z) for h in H for x, z in q]; F, M = [], []
    for l in range(len(H) - 1): F += [(l * n + (i + 1) % n, l * n + i, l * n + n + i, l * n + n + (i + 1) % n) for i in range(n)]; M += [C[l]] * n
    T = ears([(x, -z) for x, z in q]); m = (len(H) - 1) * n; return G(Part(V, [f[::-1] for f in F] + [tuple(e + m for e in t) for t in T] + [t[::-1] for t in T], M + [top or C[-1]] * len(T) + [mat] * len(T), 30))
def ribbon(S, mats):
    """Joins outlines that follow each other (all with the same number of points); mats: a colour for each stretch, or a list with one for each side of it."""
    n = len(S[0]); V = np.concatenate([A(s) for s in S]); F, M = [], []
    for i in range(len(S) - 1):
        for j in range(n): k = (j + 1) % n; F.append((i * n + j, i * n + k, i * n + n + k, i * n + n + j)); M.append(mats[i] if isinstance(mats[i], str) else mats[i][j])
    e = len(V) - n; F += [tuple(range(n))[::-1], tuple(range(e, e + n))]; vol = sum(V[f[0]] @ np.cross(V[f[i]], V[f[i + 1]]) for f in F for i in range(1, len(f) - 1)); return G(Part(V, F if vol > 0 else [f[::-1] for f in F], M + [M[0], M[-1]], 38))
def dome(r, h, mat, seg=12, tip='metal:ffcf52', spike=.34, neck=.86, top=None):
    """An onion dome on y = 0; h without its golden tip. top: another colour for the upper part."""
    P = [(neck, 0), (1.02, .24), (.86, .53), (.42, .81), (.08, 1)] if seg < 9 or EASY[0] else [(neck, 0), (1, .14), (1.03, .28), (.96, .45), (.78, .62), (.50, .78), (.23, .90), (.08, 1)]; g = lathe([(0, 0)] + [(x * r, y * h, *([top] if top and y > .7 and y < .83 else [])) for x, y in P] + [(0, h)], mat, seg, 75)
    if not spike: return g
    s = spike * h; k = r * .13 + .9; return g + lathe([(0, 0), (k, s * .25), (0, s)] if seg < 9 or EASY[0] else [(0, 0), (k, s * .2), (k * .5, s * .42), (k * .55, s * .55), (0, s)], tip, 5, 60).at(y=h * .95)
def merlons(w, h, n, dh=2.6, k=.55):
    """Battlements as the upper edge of a wall, from right to left; k: how much of the length stands up."""
    q = []; u = w / (n - 1 + k)
    for i in range(n): x = w / 2 - i * u; q += [(x, h + dh), (x - u * k, h + dh)] + ([(x - u * k, h), (x - u, h)] if i < n - 1 else [])
    return q
def ground(w, d, mat, side=None, h=1.7, n=18, p=2.6, wob=.035, seed=0, x=0., z=0.):
    """The softly rounded piece of land a city stands on. p: 2 = oval, more = squarer."""
    n = 13 if EASY[0] else n; a = np.arange(n) * TAU / n + .1; c, s = np.cos(a), np.sin(a); k = 1 + wob * (np.sin(a * 3 + seed) + np.sin(a * 5 + seed * 2.3)) / 1.6; q = np.stack([np.sign(c) * np.abs(c) ** (2 / p) * k, np.sign(s) * np.abs(s) ** (2 / p) * k], 1)
    lo, hi = q.min(0), q.max(0); q = ((q - lo) / (hi - lo) - .5) * A(w, d); i = 1 - 1.6 / np.linalg.norm(q, axis=1)[:, None]; L = lambda P, y: np.stack([P[:, 0], np.full(n, y), P[:, 1]], 1)
    R = 1 if EASY[0] else 2; V = np.concatenate([L(q, 0.), L(q, h * .5), L(q * i, h)][2 - R:]) - A(0, (2 - R) * h * .5, 0) * (np.arange((R + 1) * n)[:, None] < n); F = [(j + l * n, j + l * n + n, (j + 1) % n + l * n + n, (j + 1) % n + l * n) for l in range(R) for j in range(n)]; T = [(0, j + 1, j) for j in range(1, n - 1)]
    F += [tuple(e + R * n for e in t) for t in T] + [t[::-1] for t in T]; M = [side or mat] * n + [mat] * n * (R - 1) + [mat] * (n - 2) + [side or mat] * (n - 2); return G(Part(V, F, M, 60)).at(x, 0, z)
def pad(out, mat, y=2.2, h=1.6, side=None): return prism(out, h, mat, side).at(y=y - h)                                # a path or a pool, let into the ground
def oval(w, d, n=12, x=0., z=0., p=2.): a = np.arange(n) * TAU / n + math.pi / n; return [(math.copysign(abs(math.cos(q)) ** (2 / p), math.cos(q)) * w / 2 + x, math.copysign(abs(math.sin(q)) ** (2 / p), math.sin(q)) * d / 2 + z) for q in a]
def rect(w, d, x=0., z=0., c=0.):
    """Rectangle, c: corners cut off."""
    a, b = w / 2, d / 2; q = [(a, b - c), (a - c, b), (c - a, b), (-a, b - c), (-a, c - b), (c - a, -b), (a - c, -b), (a, c - b)] if c else [(a, b), (-a, b), (-a, -b), (a, -b)]; return [(u + x, v + z) for u, v in q]


# ---------------------------------------------------------------- hidden triangles, normals, export
def cull(g):
    """Leaves out faces that nobody can ever see because they are inside of other parts or stand on the table: from none of their points a straight line gets out."""
    T = []; own = []
    for i, p in enumerate(g.p):
        for j, f in enumerate(p.F):
            for k in range(1, len(f) - 1): T.append(p.V[[f[0], f[k], f[k + 1]]]); own.append((i, j))
    T = np.array(T); a, e1, e2 = T[:, 0], T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]; N = np.cross(e1, e2); ar = np.linalg.norm(N, axis=1) / 2; ok = ar > 1e-9; N = unit(N)
    D = A([[math.cos(i * 2.39996) * math.sqrt(1 - z * z), z, math.sin(i * 2.39996) * math.sqrt(1 - z * z)] for i, z in enumerate(1 - (np.arange(44) + .5) / 22)]); alive = set()
    W = A([[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8], [6, 6, 1], [1, 6, 6], [6, 1, 6]]); W /= W.sum(1)[:, None]; W2 = np.vstack([W, [A(i + .34, j + .33, 9 - i - j + .33) / 10 for i in range(10) for j in range(10 - i)]])          # more points for large ones: a small corner may look out
    D = D[D[:, 1] > 0]; U = np.cross(D[:, None], e2[None]); Q = np.cross(e1[None], D[:, None]); det = (U * e1).sum(-1); det = 1 / np.where(np.abs(det) < 1e-12, np.inf, det); K = np.cross(e1, e2)          # what goes down ends at the table
    U, Q, K = U * det[..., None], Q * det[..., None], K[None] * det[..., None]; u0, v0, k0 = ((x * a).sum(-1).astype('f4') for x in (U, Q, K)); m = len(D); U, Q, K = (x.reshape(-1, 3).astype('f4') for x in (U, Q, K))
    for t in range(len(T)):
        if own[t] in alive or not ok[t]: continue
        out = D @ N[t] > .08
        if not out.any(): continue
        if ar[t] > 90 and N[t][1] > .9 and T[t][0][1] > 1: alive.add(own[t]); continue
        for w in (W if ar[t] < 20 else W2):
            o = (w @ T[t] + N[t] * .02).astype('f4'); u = (U @ o).reshape(m, -1) - u0; v = (Q @ o).reshape(m, -1) - v0; k = (K @ o).reshape(m, -1) - k0
            if (~((u >= 0) & (v >= 0) & (u + v <= 1) & (k > 1e-5)).any(1) & out).any(): alive.add(own[t]); break
    # Undersides of roofs and ledges stay: without them light would shine through.
    for t in range(len(T)):
        if own[t] not in alive and ok[t] and N[t][1] < -.3 and T[t][:, 1].min() > 3: alive.add(own[t])
    return G(*[q for q in (Part(p.V, [f for j, f in enumerate(p.F) if (i, j) in alive], [m for j, m in enumerate(p.M) if (i, j) in alive], p.sharp, p.C) for i, p in enumerate(g.p)) if q.F])
def corners(p):
    """Triangles with a normal at each corner: smooth over edges flatter than p.sharp."""
    tri = [(f[0], f[i], f[i + 1], k) for k, f in enumerate(p.F) for i in range(1, len(f) - 1)]
    if not tri: return None
    T = np.array(tri); V = p.V; N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ar = np.linalg.norm(N, axis=1); ok = ar > 1e-9; T, N, ar = T[ok], N[ok], ar[ok]; n = N / ar[:, None]
    ang = np.stack([np.arccos(np.clip((unit(V[T[:, (i + 1) % 3]] - V[T[:, i]]) * unit(V[T[:, (i + 2) % 3]] - V[T[:, i]])).sum(1), -1, 1)) for i in range(3)], 1) * np.sqrt(ar)[:, None]
    vid = T[:, :3].reshape(-1); tid = np.repeat(np.arange(len(T)), 3); w = ang.reshape(-1); order = np.argsort(vid, kind='stable'); st = np.searchsorted(vid[order], np.arange(len(V) + 1)); out = np.zeros((len(vid), 3)); c = math.cos(math.radians(p.sharp))
    for v in np.unique(vid): I = order[st[v]:st[v + 1]]; nn = n[tid[I]]; m = (nn @ nn.T > c) * w[I][None]; out[I] = m @ nn
    return T, unit(out).reshape(-1, 3, 3)
def prims(g, k=.01):
    """Per material: positions, normals, colours, indices (corners that are equal are shared)."""
    B = {}
    for p in g.p:
        r = corners(p)
        if r is None: continue
        T, N = r; M = np.array([p.M[j] for j in T[:, 3]])
        for m in np.unique(M): s = M == m; i = T[s, :3].reshape(-1); B.setdefault(str(m), []).append(np.hstack([p.V[i], N[s].reshape(-1, 3), p.C[i]]))
    o = {}
    for m, L in B.items(): Q = np.round(np.concatenate(L), 3); U, inv = np.unique(Q, axis=0, return_inverse=True); o[m] = (U[:, :3] * k, unit(U[:, 3:6]), U[:, 6:9], inv.reshape(-1))
    return o
def export(g, path):
    """Walls get a little more light: the packer darkens corners, and on these small houses nearly everything is near a corner."""
    bin_, views, acc, mats, ps = bytearray(), [], [], [], []
    def put(a, typ, ct, tgt):
        while len(bin_) % 4: bin_.append(0)
        views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=a.nbytes, target=tgt)); bin_.extend(a.tobytes()); d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=typ)
        if typ == 'VEC3': d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(d); return len(acc) - 1
    for m, (P, N, C, I) in prims(g).items():
        k, h = m.split(':'); mats.append(dict(name=f'{k}_{h}', pbrMetallicRoughness=dict(baseColorFactor=[*lin(h), 1], metallicFactor=0, roughnessFactor=1)))
        ps.append(dict(attributes=dict(POSITION=put(P.astype('<f4'), 'VEC3', 5126, 34962), NORMAL=put(N.astype('<f4'), 'VEC3', 5126, 34962), COLOR_0=put((C * (1.22 if k == 'stone' else 1.08)).astype('<f4'), 'VEC3', 5126, 34962)), indices=put(I.astype('<u4'), 'SCALAR', 5125, 34963), material=len(mats) - 1))
    while len(bin_) % 4: bin_.append(0)
    js = dict(asset=dict(version='2.0', generator='places kit'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name='body', mesh=0)], meshes=[dict(name='body', primitives=ps)], materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))]); j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(bin_)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(bin_), b'BIN\0') + bytes(bin_))
