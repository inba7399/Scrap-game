"""Modelling kit for the bedroom. Plain Python with numpy, so it needs neither Blender nor its memory: a whole room is written in a few seconds.
   python art/kart/bedroom/build.py [model ...]    writes art/out/kart/bedroom/<id>.glb and the simple version <id>~.glb
Axes are the game's: x, y up, z forward (+x = the driver's left). Things stand on y = 0, middle at x = z = 0.
A material is written 'kind:rrggbb'. Every shape function returns a G (a bag of parts) that can be moved, turned and added.
LESS[0] = True builds the simple version from the same script: no bevels, fewer sides, tiny parts left out."""
import math, json, struct, os
import numpy as np

A = lambda *p: np.array(p[0] if len(p) == 1 else p, float)
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
TAU = 2 * math.pi

def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
def rot(yaw=0, pitch=0, roll=0):
    """Same order as three.js 'YXZ': first roll (about z), then pitch (about x), then yaw (about y). Degrees."""
    a, b, c = (math.radians(q) for q in (yaw, pitch, roll)); Y = A([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
    X = A([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Z = A([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z

class Part:
    """V points, F faces (any number of corners, counter-clockwise from outside), M a material for each face, C a brightness for each point."""
    def __init__(s, V, F, M, sharp=38, C=None): s.V = np.asarray(V, float).reshape(-1, 3); s.F = [tuple(f) for f in F]; s.M = [M] * len(s.F) if isinstance(M, str) else list(M); s.sharp = sharp; s.C = np.ones((len(s.V), 3)) if C is None else C

class G:
    def __init__(s, *parts): s.p = list(parts); s.moving = {}
    def __add__(s, o): g = G(*s.p, *o.p); g.moving = {**s.moving, **o.moving}; return g
    def __radd__(s, o): return s if o == 0 else o + s
    def tf(s, fn, flip=False): return G(*[Part(fn(p.V), [f[::-1] for f in p.F] if flip else p.F, p.M, p.sharp, p.C) for p in s.p])
    def at(s, x=0., y=0., z=0., yaw=0, pitch=0, roll=0, k=1.):
        k = A(k) if np.ndim(k) else A(k, k, k); R = rot(yaw, pitch, roll); d = A(x, y, z); return s.tf(lambda V: (V * k) @ R.T + d, k.prod() < 0)
    def flat(s): return s.at(pitch=-90)                                    # a standing plate laid on its back, front upwards
    def mat(s, m): return G(*[Part(p.V, p.F, m, p.sharp, p.C) for p in s.p])
    def shade(s, fn): return G(*[Part(p.V, p.F, p.M, p.sharp, p.C * np.asarray(fn(p.V)).reshape(len(p.V), -1)) for p in s.p])
    def soft(s, deg): return G(*[Part(p.V, p.F, p.M, deg, p.C) for p in s.p])
    def tris(s): return sum(len(f) - 2 for p in s.p for f in p.F) + sum(g.tris() for _, g in s.moving.values())
    def move(s, name, pivot, g): s.moving[name] = (A(pivot), g); return s
    def box(s): V = np.concatenate([p.V for p in s.p] + [q.V for _, g in s.moving.values() for q in g.p]); return V.min(0), V.max(0)
def join(gs):
    o = G()
    for g in gs: o.p += g.p; o.moving.update(g.moving)
    return o


# ---------------------------------------------------------------- basic shapes
LESS = [False]
def less(n, k=.6, lo=3): return max(lo, round(n * k)) if LESS[0] else n
def thin(P, tol):
    """Leaves out points of an outline that lie nearly on the line between their neighbours; a point with a new material stays."""
    keep = [0] + [i for i in range(1, len(P) - 1) if len(P[i]) > 2] + [len(P) - 1]; o = set(keep)
    def go(a, b):
        if b - a < 2: return
        p, q = A(P[a][:2]), A(P[b][:2]); d = q - p; L = np.linalg.norm(d); e = [abs(d[0] * (P[i][1] - p[1]) - d[1] * (P[i][0] - p[0])) / L if L > 1e-6 else math.dist(P[i][:2], p) for i in range(a + 1, b)]; k = int(np.argmax(e))
        if e[k] > tol: o.add(a + 1 + k); go(a, a + 1 + k); go(a + 1 + k, b)
    for a, b in zip(keep, keep[1:]): go(a, b)
    return [P[i] for i in sorted(o)]

SIDES = 'lrdubf'                                                           # left -x, right +x, down, up, back -z, front +z
def bx(x0, x1, y0, y1, z0, z1, mat, b=.12, skip=''):
    """A box from here to there. skip: sides that nobody sees."""
    g = box(x1 - x0, y1 - y0, z1 - z0, mat, b); p = g.p[0]; n = 1 if len(p.F) == 6 else 6; gone = {SIDES.index(c) if n == 1 else SIDES.index(c) // 2 * 6 + SIDES.index(c) % 2 for c in skip}
    p.M = [m for i, m in enumerate(p.M) if i not in gone]; p.F = [f for i, f in enumerate(p.F) if i not in gone]; return g.at((x0 + x1) / 2, y0, (z0 + z1) / 2)
def box(w, h, d, mat, b=.06, top=None):
    """Stands on y = 0. b = bevel (0: twelve triangles). top = other material for the upper face."""
    H = A(w, h, d) / 2; c = A(0, h / 2, 0); b = 0 if LESS[0] else b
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

def lathe(prof, mat, seg=12, sharp=38, wob=0, seed=0, turn=0.):
    """prof: (radius, height[, material of the band that starts here]) from bottom to top, around the y axis. Start and end with radius 0 to close it."""
    if LESS[0]: seg = less(seg, .6, 5 if seg > 5 else seg); prof = thin(list(prof), .055 * max(max(p[0] for p in prof), .4 * abs(prof[-1][1] - prof[0][1]))) if len(prof) > 3 else prof
    Q = [p[:2] for p in prof] + ([] if prof[0][:2] == prof[-1][:2] else [(0, prof[-1][1]), (0, prof[0][1])])
    if sum(Q[i][0] * Q[(i + 1) % len(Q)][1] - Q[(i + 1) % len(Q)][0] * Q[i][1] for i in range(len(Q))) < -1e-9:       # drawn from top to bottom: turn it round
        q, m = [], mat
        for p in prof: m = p[2] if len(p) > 2 else m; q.append(m)
        prof = [(prof[i][0], prof[i][1], q[max(0, i - 1)]) for i in range(len(prof) - 1, -1, -1)]
    V, F, M, L, m = [], [], [], [], mat; a = np.arange(seg) * TAU / seg + math.radians(turn); rs = np.random.RandomState(seed); w = 1 + (rs.uniform(-wob, wob, seg) if wob else np.zeros(seg))
    for p in prof:
        if p[0] < 1e-6: L.append([len(V)] * seg); V.append(A(0, p[1], 0))
        else: L.append(list(range(len(V), len(V) + seg))); V.extend(np.stack([np.sin(a) * p[0] * w, np.full(seg, float(p[1])), np.cos(a) * p[0] * w], 1))
        if len(L) > 1:
            x, y = L[-2], L[-1]
            for j in range(seg):
                k = (j + 1) % seg; q = [x[j], x[k], y[k], y[j]]; q = [e for z, e in enumerate(q) if e not in q[:z]]
                if len(q) > 2: F.append(q); M.append(m)
        if len(p) > 2: m = p[2]
    return G(Part(V, F, M, sharp))
def cyl(r, h, mat, seg=12, r2=None, b=0., top=None, wob=0, seed=0):
    r2 = r if r2 is None else r2; p = [(0, 0), (r, 0), (r2, h, top or mat), (0, h)] if not b else [(0, 0), (r - b, 0), (r, b), (r2, h - b), (r2 - b, h, top or mat), (0, h)]; return lathe(p, mat, seg, 40, wob, seed)
def ell(rx, ry, rz, mat, seg=10, rings=6, sharp=80): rings = less(rings, .6, min(rings, 3)); return lathe([(math.sin(math.pi * i / rings), -math.cos(math.pi * i / rings)) for i in range(rings + 1)], mat, seg, sharp).at(k=(rx, ry, rz))

def curve(pts, n):
    """n + 1 even samples of a smooth curve through the points (any number of columns)."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for t in np.linspace(0, len(p) - 3, n + 1):
        i = min(int(t), len(p) - 4); u = t - i; a, b, c, d = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(o)
def tube(pts, r, mat, seg=6, n=None, ends='ff', up=None, closed=False, sharp=60):
    """Along points. r: a number, a list, or (wide, high) pairs. ends: f flat, o open, r round, p pointed."""
    if LESS[0]:
        if np.max(r) < .09: return G()
        seg = less(seg, .6, 3); n = n and less(n, .55, 2)
    pts = np.asarray(pts, float); r = np.asarray(r, float); r = np.full((len(pts), 2), float(r)) if r.ndim == 0 else np.stack([r, r], 1) if r.ndim == 1 and len(r) == len(pts) else np.tile(r, (len(pts), 1)) if r.ndim == 1 else r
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
def ring(R, r, mat, seg=16, sec=6, part=1.):
    """Lies flat around the y axis."""
    seg = less(seg, .6, 6); a = np.linspace(0, TAU * part, seg + 1)[:seg if part >= 1 else seg + 1]; return tube(np.stack([np.sin(a) * R, np.zeros(len(a)), np.cos(a) * R], 1), r, mat, sec, up=(0, 1, 0), closed=part >= 1, sharp=80)
def rod(a, b, r, mat, seg=6, r2=None, ends='ff'): return tube([a, b], [r, r if r2 is None else r2], mat, seg, ends=ends)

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
def plate(out, th, mat, side=None, b=0., back=None, fold=None):
    """An outline (x, y) made thick; stands, front towards +z, z from -th/2 to th/2. side = material of the cut edge. fold: bends it, (x, y) -> dz."""
    if LESS[0]: b = 0; out = out if fold or len(out) < 9 else thin([tuple(p) for p in out], .025 * np.ptp(A(out), axis=0).max())
    q = A(out); N = len(q); ar = sum(q[i][0] * q[(i + 1) % N][1] - q[(i + 1) % N][0] * q[i][1] for i in range(N)); q = q if ar > 0 else q[::-1]; L = lambda P, z: np.column_stack([P, np.full(N, float(z))]); f = q
    if b:
        e = unit(np.roll(q, -1, 0) - q); n = np.stack([-e[:, 1], e[:, 0]], 1); m = unit(n + np.roll(n, 1, 0)); f = q + m * (b / np.maximum(.45, (m * n).sum(1)))[:, None]
    T = ears(f); V = np.concatenate([L(f, th / 2), L(q, th / 2 - b), L(q, -th / 2 + b), L(f, -th / 2)] if b else [L(q, th / 2), L(q, -th / 2)]); k = 4 if b else 2; F = list(T); M = [mat] * len(T)
    for z in range(k - 1): F += [(i + z * N, i + (z + 1) * N, (i + 1) % N + (z + 1) * N, (i + 1) % N + z * N) for i in range(N)]; M += [side or mat] * N
    F += [tuple(x + (k - 1) * N for x in t[::-1]) for t in T]; M += [back or mat] * len(T)
    if fold: V[:, 2] += [fold(x, y) for x, y in V[:, :2]]
    return G(Part(V, F, M, 32))
def sheet(w, d, nx, nz, mat, th=.08, fn=None, skirt=True, cell=None):
    """Cloth, paper or felt lying flat: fn(x, z) -> height, cell(i, j) -> material of that square."""
    X, Z = np.linspace(-w / 2, w / 2, nx + 1), np.linspace(-d / 2, d / 2, nz + 1); V = [A(x, (fn(x, z) if fn else 0) + th, z) for z in Z for x in X]; W = nx + 1; id = lambda i, j: j * W + i; F, M = [], []
    for j in range(nz):
        for i in range(nx): F.append((id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j))); M.append(cell(i, j) if cell else mat)
    if skirt:
        per = [id(i, 0) for i in range(nx)] + [id(nx, j) for j in range(nz)] + [id(i, nz) for i in range(nx, 0, -1)] + [id(0, j) for j in range(nz, 0, -1)]; K = len(V); V += [V[i] - A(0, th, 0) for i in per]; n = len(per)
        F += [(per[i], per[(i + 1) % n], K + (i + 1) % n, K + i) for i in range(n)]; M += [mat] * n
    return G(Part(V, F, M, 38))
def quad(pts, mat): return G(Part([A(*p) for p in pts], [tuple(range(len(pts)))], mat, 20))
def loft(rings, mat, sharp=50, closed=True, ends='ff', mats=None):
    """Joins rows of points (all equally many), each ring against the clock seen from the last one. mats(i, j): material of a face."""
    n = len(rings[0]); V = np.concatenate([np.asarray(r, float) for r in rings]); F, M = [], []
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1): k = (j + 1) % n; F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j)); M.append(mats(i, j) if mats else mat)
    if closed and ends[0] == 'f': F.append(tuple(range(n))[::-1]); M.append(mats(0, 0) if mats else mat)
    if closed and ends[1] == 'f': F.append(tuple(range((len(rings) - 1) * n, len(rings) * n))); M.append(mats(len(rings) - 2, 0) if mats else mat)
    return G(Part(V, F, M, sharp))
def cloth(fn, us, vs, mat, prints=(), back=None, sharp=70):
    """Cloth as a surface fn(u, v) -> (x, y, z), seen from the side where u x v points to. prints: (outline in u, v, material), lying on it. back: material of the other side."""
    V = [fn(u, v) for v in vs for u in us]; n = len(us); F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(vs) - 1) for i in range(n - 1)]; g = G(Part(V, F, mat, sharp))
    if back: g += G(Part(V, [f[::-1] for f in F], back, sharp))
    W, Us, Vs = np.array(V).reshape(len(vs), n, 3), np.array(us, float), np.array(vs, float)
    def on(u, v):                                                          # a place on the cloth as it was cut into squares, not as the formula says
        i, j = int(np.clip(np.searchsorted(Us, u) - 1, 0, n - 2)), int(np.clip(np.searchsorted(Vs, v) - 1, 0, len(Vs) - 2)); a, b = (u - Us[i]) / (Us[i + 1] - Us[i]), (v - Vs[j]) / (Vs[j + 1] - Vs[j]); q = W[j:j + 2, i:i + 2]
        return q[0, 0] * (1 - a) * (1 - b) + q[0, 1] * a * (1 - b) + q[1, 0] * (1 - a) * b + q[1, 1] * a * b + unit(np.cross(q[0, 1] - q[0, 0] + q[1, 1] - q[1, 0], q[1, 0] - q[0, 0] + q[1, 1] - q[0, 1])) * .16
    for out, m in prints:
        C = np.mean(out, 0); inner = [tuple(C + (np.array(q) - C) * .5) for q in out] if not LESS[0] else []; k = len(out); P = [on(*q) for q in out] + [on(*q) for q in inner] + ([on(*C)] if inner else [])
        g += G(Part(P, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [(k + i, k + (i + 1) % k, 2 * k) for i in range(k)] if inner else ears(out), m, 70))
    return g


# ---------------------------------------------------------------- flat pictures: posters, covers, pages
def star(x, y, r, n=5, inner=.42, turn=0.): return [(x + math.sin(a) * q, y + math.cos(a) * q) for i in range(2 * n) for a, q in [(i * math.pi / n + math.radians(turn), r if i % 2 == 0 else r * inner)]][::-1]
def disc(x, y, r, n=24, ry=None): n = less(n, .5, 6); return [(x + math.cos(i * TAU / n) * r, y + math.sin(i * TAU / n) * (ry or r)) for i in range(n)]
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def turned(P, deg, x=0., y=0., k=1.): c, s = math.cos(math.radians(deg)) * k, math.sin(math.radians(deg)) * k; return [(x + a * c - b * s, y + a * s + b * c) for a, b in P]
def clip(P, w, h):
    """The part of an outline inside the sheet."""
    for ax, lim, sg in ((0, w / 2, 1), (0, -w / 2, -1), (1, h / 2, 1), (1, -h / 2, -1)):
        o = []
        for i in range(len(P)):
            a, b = P[i - 1], P[i]; ia, ib = (sg * (lim - a[ax]) >= 0, sg * (lim - b[ax]) >= 0)
            if ia != ib: t = (lim - a[ax]) / (b[ax] - a[ax]); o.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            if ib: o.append(b)
        P = o
        if len(P) < 3: return []
    return P
def picture(w, h, layers, lift=.07):
    """Printed sheet, standing, front towards +z, middle at 0, 0. layers: (material, outline), each a hair in front of the last one (neighbours of one colour share a layer)."""
    g, i, last = G(), -1, None
    for m, P in layers:
        i, last = i + (m != last), m
        Q = clip(list(P), w, h); ar = sum(Q[k - 1][0] * Q[k][1] - Q[k][0] * Q[k - 1][1] for k in range(len(Q)))
        if len(Q) < 3 or abs(ar) < 1e-4: continue
        Q = Q if ar > 0 else Q[::-1]; g += G(Part([(x, y, i * lift) for x, y in Q], ears(Q), m, 20))
    return g


# ---------------------------------------------------------------- normals and export
def corners(p):
    """Triangles with a normal at each corner: smooth over edges flatter than p.sharp."""
    tri = [(f[0], f[i], f[i + 1], k) for k, f in enumerate(p.F) for i in range(1, len(f) - 1)]
    if not tri: return None
    T = np.array(tri); V = p.V; N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ar = np.linalg.norm(N, axis=1); ok = ar > 1e-10; T, N, ar = T[ok], N[ok], ar[ok]; n = N / ar[:, None]
    ang = np.stack([np.arccos(np.clip((unit(V[T[:, (i + 1) % 3]] - V[T[:, i]]) * unit(V[T[:, (i + 2) % 3]] - V[T[:, i]])).sum(1), -1, 1)) for i in range(3)], 1) * np.sqrt(ar)[:, None]
    vid = T[:, :3].reshape(-1); tid = np.repeat(np.arange(len(T)), 3); w = ang.reshape(-1); order = np.argsort(vid, kind='stable'); st = np.searchsorted(vid[order], np.arange(len(V) + 1)); out = np.zeros((len(vid), 3)); c = math.cos(math.radians(p.sharp))
    for v in np.unique(vid): I = order[st[v]:st[v + 1]]; nn = n[tid[I]]; m = (nn @ nn.T > c) * w[I][None]; out[I] = m @ nn
    return T, unit(out).reshape(-1, 3, 3)
def prims(g):
    """Per material: positions, normals, colours, indices (corners that are equal are shared)."""
    B = {}
    for p in g.p:
        r = corners(p)
        if r is None: continue
        T, N = r; M = np.array([p.M[k] for k in T[:, 3]])
        for m in np.unique(M): s = M == m; i = T[s, :3].reshape(-1); B.setdefault(str(m), []).append(np.hstack([p.V[i], N[s].reshape(-1, 3), p.C[i]]))
    o = {}
    for m, L in B.items(): Q = np.round(np.concatenate(L), 4); U, inv = np.unique(Q, axis=0, return_inverse=True); o[m] = (U[:, :3], unit(U[:, 3:6]), U[:, 6:9], inv.reshape(-1))
    return o
def export(g, path):
    os.makedirs(os.path.dirname(path), exist_ok=True); bin_, views, acc, mats, meshes, nodes = bytearray(), [], [], [], [], []; mid = {}
    def put(a, typ, ct, tgt):
        while len(bin_) % 4: bin_.append(0)
        views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=a.nbytes, target=tgt)); bin_.extend(a.tobytes()); d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=typ)
        if typ == 'VEC3': d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(d); return len(acc) - 1
    def mesh(g2, name, off):
        ps = []
        for m, (P, N, C, I) in prims(g2).items():
            if m not in mid: k, h = m.split(':'); mid[m] = len(mats); mats.append(dict(name=f'{k}_{h}', pbrMetallicRoughness=dict(baseColorFactor=[*lin(h), 1], metallicFactor=0, roughnessFactor=1)))
            ps.append(dict(attributes=dict(POSITION=put((P - off).astype('<f4'), 'VEC3', 5126, 34962), NORMAL=put(N.astype('<f4'), 'VEC3', 5126, 34962), COLOR_0=put(C.astype('<f4'), 'VEC3', 5126, 34962)), indices=put(I.astype('<u4'), 'SCALAR', 5125, 34963), material=mid[m]))
        meshes.append(dict(name=name, primitives=ps)); n = dict(name=name, mesh=len(meshes) - 1)
        if np.any(off): n['translation'] = [float(x) for x in off]
        nodes.append(n)
    if g.p: mesh(g, 'body', A(0, 0, 0))
    for name, (piv, q) in g.moving.items(): mesh(q, name, piv)
    while len(bin_) % 4: bin_.append(0)
    js = dict(asset=dict(version='2.0', generator='bedroom kit'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))]); j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(bin_)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(bin_), b'BIN\0') + bytes(bin_))
