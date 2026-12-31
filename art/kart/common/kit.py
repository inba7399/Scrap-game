"""Modelling kit for the household scenery of Patchwork Prix. Plain Python + numpy, no Blender needed.
   python art/kart/common/build.py <set> [model ...]    writes art/out/kart/<set>/<id>.glb
Axes are the game's: x, y up, z forward (+x = the driver's left). Things stand on y = 0, middle at x = z = 0.
A material is written 'kind:rrggbb'. Every shape function returns a G (a bag of parts) that can be moved, turned, tinted and added."""
import math, json, struct, os
import numpy as np

A = lambda *p: np.array(p[0] if len(p) == 1 else p, float)
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
TAU = 2 * math.pi
# colours that come back everywhere
CARD, CUT, DARK = 'card:c49a6c', 'card:a87c4f', 'card:5e4128'
OAK, WALNUT, PINE = 'wood:b98a54', 'wood:6b4226', 'wood:d2a469'
BRASS, COPPER, STEEL, IRON = 'metal:c89b3c', 'metal:b86b3a', 'metal:9aa0a4', 'aged:4d4a48'
RED, CREAM, TEAL, MUSTARD, NIGHT = 'b8352c', 'ede0c8', '2fa39a', 'd9a326', '2d3050'
ROPE, BULB = 'rope:c9a877', 'glow:ffcf7a'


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
    def swap(s, **to): return G(*[Part(p.V, p.F, [to.get(m.replace(':', '_'), m) for m in p.M], p.sharp, p.C) for p in s.p])
    def shade(s, fn): return G(*[Part(p.V, p.F, p.M, p.sharp, p.C * np.asarray(fn(p.V)).reshape(len(p.V), -1)) for p in s.p])
    def vary(s, amp=.12, size=3., seed=0):
        """Soft uneven colour, like wood tone, faded cloth or handling."""
        w = np.random.RandomState(seed).normal(size=(4, 3)) / size * 2.2; return s.shade(lambda V: 1 + amp * sum(np.sin(V @ w[i] + i * 1.7 + seed) for i in range(4)) / 2.2)
    def low(s, dark=.72, h=1.):
        """Dirt and shadow near the floor."""
        return s.shade(lambda V: dark + (1 - dark) * np.clip(V[:, 1] / h, 0, 1) ** .7)
    def soft(s, deg): return G(*[Part(p.V, p.F, p.M, deg, p.C) for p in s.p])
    def tris(s): return sum(len(f) - 2 for p in s.p for f in p.F) + sum(g.tris() for _, g in s.moving.values())
    def move(s, name, pivot, g): s.moving[name] = (A(pivot), g); return s
    def box(s): V = np.concatenate([p.V for p in s.p] + [q.V for _, g in s.moving.values() for q in g.p]); return V.min(0), V.max(0)
def join(gs):
    o = G()
    for g in gs: o.p += g.p; o.moving.update(g.moving)
    return o


# ---------------------------------------------------------------- basic shapes
# Simple versions for phones and for far away: inside simple(fn) every shape has no bevels and fewer sides; tiny parts are left out.
LESS = [False]
def less(n, k=.6, lo=3): return max(lo, round(n * k)) if LESS[0] else n
def simple(fn):
    def go():
        LESS[0] = True
        try: return fn()
        finally: LESS[0] = False
    return go
def thin(P, tol):
    """Leaves out points of an outline that lie nearly on the line between their neighbours; a point with a new material stays."""
    keep = [0] + [i for i in range(1, len(P) - 1) if len(P[i]) > 2] + [len(P) - 1]; o = set(keep)
    def go(a, b):
        if b - a < 2: return
        p, q = A(P[a][:2]), A(P[b][:2]); d = q - p; L = np.linalg.norm(d); e = [abs(d[0] * (P[i][1] - p[1]) - d[1] * (P[i][0] - p[0])) / L if L > 1e-6 else math.dist(P[i][:2], p) for i in range(a + 1, b)]; k = int(np.argmax(e))
        if e[k] > tol: o.add(a + 1 + k); go(a, a + 1 + k); go(a + 1 + k, b)
    for a, b in zip(keep, keep[1:]): go(a, b)
    return [P[i] for i in sorted(o)]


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
def lump(rx, ry, rz, mat, seg=10, rings=6, amp=.12, freq=2.2, seed=0):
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
def coil(R, r, h, turns, mat, per=10, sec=5, R2=None):
    per = less(per, .6, 5); t = np.linspace(0, 1, int(turns * per) + 1); q = R + ((R if R2 is None else R2) - R) * t; a = t * turns * TAU; return tube(np.stack([np.sin(a) * q, h * t, np.cos(a) * q], 1), r, mat, sec, up=(0, 1, 0), sharp=80)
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
def board(out, th, mat=CARD, cut=CUT, core=DARK, wave=0.):
    """Corrugated cardboard: two liners with a darker, set-back middle layer; wave > 0 draws the flutes as a zigzag of that length along the edge (hero pieces only)."""
    if LESS[0]: return plate(out, th, mat, cut)
    t = th * .2; q = A(out); N = len(q); ar = sum(q[i][0] * q[(i + 1) % N][1] - q[(i + 1) % N][0] * q[i][1] for i in range(N)); q = q if ar > 0 else q[::-1]; T = ears(q); Z = [th / 2, th / 2 - t, -th / 2 + t, -th / 2]
    e = unit(np.roll(q, -1, 0) - q); n = np.stack([-e[:, 1], e[:, 0]], 1); m = unit(n + np.roll(n, 1, 0)); g = q + m * (th * .22 / np.maximum(.5, (m * n).sum(1)))[:, None]
    L = lambda P, z: np.column_stack([P, np.full(N, float(z))]); V = np.concatenate([L(q, Z[0]), L(q, Z[1]), L(g, Z[1]), L(g, Z[2]), L(q, Z[2]), L(q, Z[3])]); F, M = list(T), [mat] * len(T)
    for z, mm in ((0, cut), (1, cut), (2, core), (3, cut), (4, cut)): F += [(i + z * N, i + (z + 1) * N, (i + 1) % N + (z + 1) * N, (i + 1) % N + z * N) for i in range(N)]; M += [mm] * N
    F += [tuple(x + 5 * N for x in t2[::-1]) for t2 in T]; M += [mat] * len(T); o = G(Part(V, F, M, 32))
    if wave:
        W, H, i_of = [], [], []
        for i in range(N):
            a, b = q[i], q[(i + 1) % N]; l = math.dist(a, b); c = max(1, round(l / wave))
            if l < wave * .8: continue
            o2 = -n[i] * -th * .06
            for j in range(c):
                p0, p1 = a + (b - a) * (j / c) + o2, a + (b - a) * ((j + 1) / c) + o2; pm = (p0 + p1) / 2; w = .3 * l / c; d = e[i] * w * .5; k = len(W); i_of.append(i)
                W += [A(*(p0 - d * 0), Z[1]), A(*(p0 + d), Z[1]), A(*(pm + d), Z[2]), A(*(pm - d), Z[2]), A(*(p1 - d), Z[1]), A(*(p1), Z[1])]; H += [(k, k + 3, k + 2, k + 1), (k + 3, k + 5, k + 4, k + 2)]
        # faces look outwards whatever the direction of the outline
        P = np.array(W); H2 = []
        for f in H:
            v = P[list(f)]; k = i_of[f[0] // 6]; H2.append(f if np.cross(v[1] - v[0], v[2] - v[0]) @ A(*-n[k], 0) > 0 else f[::-1])
        o += G(Part(P, H2, cut, 20))
    return o


def sheet(w, d, nx, nz, mat, th=.08, fn=None, skirt=True, cell=None):
    """Cloth, paper or felt lying flat: fn(x, z) -> height, cell(i, j) -> material of that square."""
    X, Z = np.linspace(-w / 2, w / 2, nx + 1), np.linspace(-d / 2, d / 2, nz + 1); V = [A(x, (fn(x, z) if fn else 0) + th, z) for z in Z for x in X]; W = nx + 1; id = lambda i, j: j * W + i; F, M = [], []
    for j in range(nz):
        for i in range(nx): F.append((id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j))); M.append(cell(i, j) if cell else mat)
    if skirt:
        per = [id(i, 0) for i in range(nx)] + [id(nx, j) for j in range(nz)] + [id(i, nz) for i in range(nx, 0, -1)] + [id(0, j) for j in range(nz, 0, -1)]; K = len(V); V += [V[i] - A(0, th, 0) for i in per]; n = len(per)
        F += [(per[i], per[(i + 1) % n], K + (i + 1) % n, K + i) for i in range(n)]; M += [mat] * n
    return G(Part(V, F, M, 38))


# ---------------------------------------------------------------- small parts everything is decorated with
def stitches(pts, mat, L=.5, gap=.35, w=.1, up=(0, 1, 0), lift=.02, across=0., fat=False):
    """Thread along a line, two triangles each; fat: little raised tents, for things that are looked at closely. across > 0: turned by that many degrees (cross stitch, blanket stitch)."""
    if LESS[0]: return G()
    p = np.asarray(pts, float); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); at = lambda x: A([np.interp(x, s, p[:, i]) for i in range(3)]); x = gap / 2; V, F = [], []; up = np.asarray(up, float); ups = None if up.ndim == 1 else up
    while x + L * .6 < s[-1]:
        a, b = at(x), at(min(s[-1], x + L)); n = up if ups is None else unit(A([np.interp(x, s, ups[:, i]) for i in range(3)])); t = unit(b - a)
        if across: c, h = (a + b) / 2, L / 2; q = math.radians(across); t = unit(t * math.cos(q) + np.cross(n, t) * math.sin(q)); a, b = c - t * h, c + t * h
        r = unit(np.cross(t, n)) * w / 2; k = len(V)
        if not fat: m = (a + b) / 2 + n * (lift * .4 + w * .3); V += [a + n * lift, m + r * 1.1, b + n * lift, m - r * 1.1]; F.append((k, k + 1, k + 2, k + 3)); x += L + gap; continue
        m = (a + b) / 2 + n * (lift + w * .55); V += [a + n * lift - r * .2, (a + b) / 2 + n * lift * .4 + r, b + n * lift + r * .2, (a + b) / 2 + n * lift * .4 - r, m]; F += [(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4), (k + 3, k, k + 4)]; x += L + gap
    return G(Part(V, F, mat, 50)) if V else G()
def button(r, mat, seg=12, holes='gloss:2a1d16', h=.22):
    """Lies flat, four holes."""
    if LESS[0]: return button_low(r, mat, holes)
    o = lathe([(0, 0), (r * .9, 0), (r, r * h * .5), (r * .92, r * h), (r * .72, r * h * .9), (r * .66, r * h * .55), (0, r * h * .6)], mat, seg, 50)
    for x, z in ((1, 1), (1, -1), (-1, 1), (-1, -1)): o += G(Part([A(x * .23 * r + math.sin(q) * r * .11, r * h * .62, z * .23 * r + math.cos(q) * r * .11) for q in np.arange(5) * TAU / 5], [(0, 1, 2, 3, 4)], holes))
    return o
def button_low(r, mat, holes='gloss:2a1d16', seg=7):
    """The same for far away and for posts."""
    o = lathe([(0, 0), (r, 0), (r * .95, r * .2), (r * .66, r * .12), (0, r * .13)], mat, seg, 50); V, F = [], []
    for x, z in ((1, 1), (1, -1), (-1, 1), (-1, -1)): k = len(V); V += [A((x * .25 + a) * r, r * .16, (z * .25 + b) * r) for a, b in ((-.1, 0), (0, .1), (.1, 0), (0, -.1))]; F.append((k, k + 1, k + 2, k + 3))
    return o + G(Part(V, F, holes))
def rivet(r, mat=BRASS, seg=6): return G() if LESS[0] else lathe([(r, 0), (r * .75, r * .5), (0, r * .7)], mat, seg, 80)
def screw(r, mat=BRASS, seg=10): return G() if LESS[0] else lathe([(r, 0), (r * .92, r * .3), (0, r * .42)], mat, seg, 50) + box(r * 1.5, r * .08, r * .26, IRON, 0).at(0, r * .4, 0, yaw=37)
def gear(R, teeth, th, mat, hub=.2, spokes=5, rim=.7, tooth=.1, hole=True, web=.6, twist=0):
    """Lies flat around the y axis: toothed rim, spokes and hub. rim: inner edge of the rim as a part of R."""
    n = teeth * 4; r1, r0 = R, R * (1 - tooth); a = (np.arange(n) + .5) * TAU / n; o = np.where(np.arange(n) % 4 < 2, r1, r0); wd = np.where(np.arange(n) % 4 == 0, .12, np.where(np.arange(n) % 4 == 1, -.12, 0)) * TAU / n; a = a + wd
    P = lambda r, y: np.stack([np.sin(a) * r, np.full(n, float(y)), np.cos(a) * r], 1); I = np.full(n, R * rim); V = np.concatenate([P(o, 0), P(o, th), P(I, th), P(I, 0)]); F = []
    if spokes == 0: V = np.concatenate([P(o, 0), P(o, th), P(np.full(n, R * hub), th), P(np.full(n, R * hub), 0)])
    for z in range(4): F += [(i + z * n, (i + 1) % n + z * n, (i + 1) % n + (z + 1) % 4 * n, i + (z + 1) % 4 * n) for i in range(n)]
    g = G(Part(V, F, mat, 35)); h = R * hub; g += lathe([(0, -th * .1), (h, -th * .1), (h, th * 1.1), (h * .8, th * 1.25), (h * .45 if hole else 0, th * 1.25)] + ([(h * .45, th * .9, IRON), (0, th * .9)] if hole else []), mat, 12)
    for i in range(spokes): q = i * 360 / spokes + twist; L = R * rim - h * .8; g += box(R * .13, th * web, L, mat, 0).at(0, th * (1 - web) / 2, 0).tf(lambda V, L=L: V * A(1, 1, 1) + A(0, 0, h * .8 + L / 2)).at(yaw=q)
    return g
def bulbs(pts, r=.22, mat=BULB, every=1, cap=IRON, drop=.32):
    """Glowing drops that hang from points."""
    o = G()
    for p in pts[::every]: o += (lathe([(0, -1.5), (.95, -.8), (.45, .05, cap), (.4, .5)], mat, 5, 80).at(k=r)).at(p[0], p[1] - drop * .3, p[2])
    return o
def sag(a, b, drop, n): t = np.linspace(0, 1, n + 1)[:, None]; return A(a) + (A(b) - A(a)) * t - A(0, 1, 0) * (4 * drop * t * (1 - t))
def flags(line, size, mats, th=.03, flutter=.12, seed=0):
    """Pennants on a sagging line, seen from both sides."""
    o = G(); rs = np.random.RandomState(seed); d = np.diff(line, axis=0); ln = np.concatenate([[0], np.cumsum(np.linalg.norm(d, axis=1))]); n = int(ln[-1] / (size * 1.12)); at = lambda x: A([np.interp(x, ln, line[:, i]) for i in range(3)]); V, F, M = [], [], []
    for i in range(n):
        x = (i + .5) * ln[-1] / n; a, b = at(x - size * .46), at(x + size * .46); m = (a + b) / 2; s = unit(np.cross(b - a, A(0, 1, 0))); f = rs.uniform(-1, 1) * flutter * size; tip = m - A(0, size * 1.25, 0) + s * f; mid = m - A(0, size * .5, 0) + s * (f * .3 + .05 * size); k = len(V); e = s * th
        V += [a + e, b + e, tip + e, mid + e, a - e, b - e, tip - e, mid - e]; q = mats[i % len(mats)]; F += [(k, k + 3, k + 1), (k + 1, k + 3, k + 2), (k + 2, k + 3, k), (k + 5, k + 7, k + 4), (k + 6, k + 7, k + 5), (k + 4, k + 7, k + 6)]; M += [q] * 6
    return G(Part(V, F, M, 20)) + tube(line, size * .035, ROPE, 3)
def tuft(mat, n=5, h=1., r=.35, seed=0, w=.12, bend=.4):
    """Blades of grass, two triangles each side."""
    rs = np.random.RandomState(seed); V, F = [], []
    if LESS[0]:
        for i in range(n): a = i * TAU / n + rs.uniform(-.4, .4); d = A(math.sin(a), 0, math.cos(a)); s = A(d[2], 0, -d[0]) * w * h * 1.2; H = h * rs.uniform(.65, 1.1); b = d * r * rs.uniform(.1, .5); k = len(V); V += [b - s, b + s, b + d * (r + bend * H * .5) + A(0, H, 0)]; F += [(k, k + 1, k + 2), (k + 2, k + 1, k)]
        return G(Part(V, F, mat, 20))
    for i in range(n):
        a = i * TAU / n + rs.uniform(-.4, .4); d = A(math.sin(a), 0, math.cos(a)); s = A(d[2], 0, -d[0]); H = h * rs.uniform(.65, 1.1); k = len(V); b = d * r * rs.uniform(.1, .5); W = w * h
        V += [b - s * W, b + s * W, b + d * r * .5 + A(0, H * .62, 0) + s * W * .7, b + d * r * .5 + A(0, H * .62, 0) - s * W * .7, b + d * (r + bend * H * .6) + A(0, H, 0)]; F += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4), (k + 3, k + 2, k + 1, k), (k + 4, k + 2, k + 3)]
    return G(Part(V, F, mat, 20))
def blob2(n, r, amp, seed, lobes=5):
    """A round, cloud-like outline."""
    rs = np.random.RandomState(seed); a = np.arange(n) * TAU / n; ph = rs.uniform(0, TAU, 3); q = r * (1 + amp * np.abs(np.sin(a * lobes / 2 + ph[0])) - amp * .5 + amp * .35 * np.sin(2 * a + ph[1])); return np.stack([np.cos(a) * q, np.sin(a) * q], 1)
def words(text, h, mat, th=.05, w=.16):
    """Simple strokes for labels: letters stand in the xy plane, middle at x = 0, bottom at y = 0."""
    S = {'0': '0010,1012,1202,0200', '1': '0212,1210', '2': '0212,1211,1101,0100,0010', '3': '0212,1210,1000,0111', '4': '0201,0111,1210', '5': '1202,0201,0111,1110,1000', '6': '1202,0200,0010,1011,1101', '7': '0212,1200', '8': '0010,1012,1202,0200,0111', '9': '1101,0102,0212,1210', 'I': '5052', 'V': '0250,5012', 'X': '0012,0210', 'A': '0052,5210,3171', 'B': '0002,0212,1210,1000,0111', 'C': '1202,0200,0010', 'D': '0002,0252,5211,1150,5000', 'E': '1202,0200,0010,0111', 'F': '1202,0200,0111', 'G': '1202,0200,0010,1011,1151', 'H': '0002,1012,0111', 'J': '1210,1000,0001', 'K': '0002,0112,0110', 'L': '0200,0010', 'M': '0002,0251,5112,1210', 'N': '0002,0210,1012', 'O': '0010,1012,1202,0200', 'P': '0002,0212,1211,1101', 'R': '0002,0212,1211,1101,0110', 'S': '1202,0201,0111,1110,1000', 'T': '0212,5250', 'U': '0200,0010,1012', 'W': '0200,0051,5110,1012', 'Y': '0251,5112,5150', 'Z': '0212,1200,0010', '-': '0111', '!': '5250', '&': '1002,0212,1100,0010'}
    g = {'0': 0., '1': 1., '3': .28, '5': .5, '7': .72}; o = G(); cw = h * .52; x0 = -(len(text) * cw * 1.38 - cw * .38) / 2
    for ch in text:
        for s in filter(None, S.get(ch, '').split(',')): a = A(x0 + g[s[0]] * cw, int(s[1]) * h / 2, 0); b = A(x0 + g[s[2]] * cw, int(s[3]) * h / 2, 0); d = b - a; L = np.linalg.norm(d) + h * w * .7; o += box(L, h * w, th, mat, 0).at(0, -h * w / 2, 0).at(*((a + b) / 2), roll=math.degrees(math.atan2(d[1], d[0])))
        x0 += cw * 1.38
    if LESS[0]: o = G(*[Part(p.V, [f for f in p.F if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[2] > 1e-9], p.M[0], p.sharp) for p in o.p])     # only what looks along +z
    return o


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
    js = dict(asset=dict(version='2.0', generator='patchwork kit'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))]); j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(bin_)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(bin_), b'BIN\0') + bytes(bin_))
