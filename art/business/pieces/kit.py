"""Modelling helpers for the pieces and company figures of Indian Business (from the kart game's kit, plus soft shapes). Runs inside Blender.
Axes are the game's: x, y up, z forward (+x = the figure's left). Things stand on y = 0, middle at x = z = 0.
1 unit here = a tenth of a board unit (a space is 10 wide); export() makes it smaller. A material is written 'kind:rrggbb'.
Every shape function returns a G (a bag of parts) that can be moved, turned and added."""
import math, json, struct, os
import numpy as np

A = lambda *p: np.array(p[0] if len(p) == 1 else p, float)
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
TAU, SCALE = 2 * math.pi, .1
# shared by both sets, so that the figures belong together
GOLD, BRASS, CHROME, STEEL = 'metal:f0b429', 'metal:e2a63a', 'metal:dfe6ea', 'metal:93a1ab'
WINDOW, LAMP = 'glass:8fd0e6', 'glow:fff0b0'


def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
def rot(yaw=0, pitch=0, roll=0):
    """Same order as three.js 'YXZ': first roll (about z), then pitch (about x), then yaw (about y). Degrees."""
    a, b, c = (math.radians(q) for q in (yaw, pitch, roll)); Y = A([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
    X = A([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Z = A([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z


class Part:
    """V points, F faces (any number of corners, counter-clockwise from outside), M a material for each face, C a brightness for each point, N normals if the shape knows them."""
    def __init__(s, V, F, M, sharp=38, C=None, N=None): s.N = N; s.V = np.asarray(V, float).reshape(-1, 3); s.F = [tuple(f) for f in F]; s.M = [M] * len(s.F) if isinstance(M, str) else list(M); s.sharp = sharp; s.C = np.ones((len(s.V), 3)) if C is None else C


class G:
    def __init__(s, *parts): s.p = list(parts); s.moving = {}
    def __add__(s, o): o = o or G(); g = G(*s.p, *o.p); g.moving = {**s.moving, **o.moving}; return g
    def __radd__(s, o): return s
    def tf(s, fn, flip=False, nf=None): return G(*[Part(fn(p.V), [f[::-1] for f in p.F] if flip else p.F, p.M, p.sharp, p.C, None if p.N is None or nf is None else unit(nf(p.N))) for p in s.p])
    def at(s, x=0., y=0., z=0., yaw=0, pitch=0, roll=0, k=1.):
        k = A(k) if np.ndim(k) else A(k, k, k); R = rot(yaw, pitch, roll); d = A(x, y, z); return s.tf(lambda V: (V * k) @ R.T + d, k.prod() < 0, lambda N: (N / k) @ R.T)
    def flat(s): return s.at(pitch=-90)                                    # a standing plate laid on its back, front upwards
    def mat(s, m): return G(*[Part(p.V, p.F, m, p.sharp, p.C, p.N) for p in s.p])
    def both(s): return s + s.at(k=(-1, 1, 1))                             # the same on the other side
    def shade(s, fn): return G(*[Part(p.V, p.F, p.M, p.sharp, p.C * np.asarray(fn(p.V)).reshape(len(p.V), -1), p.N) for p in s.p])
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


def box(w, h, d, mat, b=.08, top=None, keep=False):
    """Stands on y = 0. b = bevel (0: twelve triangles). top = other material for the upper face."""
    H = A(w, h, d) / 2; c = A(0, h / 2, 0); b = 0 if LESS[0] and not keep else b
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
def ell(rx, ry, rz, mat, seg=10, rings=6, sharp=80): rings = less(rings, .6, min(rings, 3)); return lathe([(math.sin(math.pi * i / rings), -math.cos(math.pi * i / rings)) for i in range(rings + 1)], mat, seg, sharp).at(k=(rx, ry, rz))


def curve(pts, n):
    """n + 1 even samples of a smooth curve through the points (any number of columns)."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for t in np.linspace(0, len(p) - 3, n + 1):
        i = min(int(t), len(p) - 4); u = t - i; a, b, c, d = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(o)
def tube(pts, r, mat, seg=6, n=None, ends='ff', up=None, closed=False, sharp=60, tiny=.07):
    """Along points. r: a number, a list, or (wide, high) pairs. ends: f flat, o open, r round, p pointed."""
    if LESS[0]:
        if np.max(r) < tiny: return G()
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
    return G(Part(V, F, M, 50 if b else 32))
# ---------------------------------------------------------------- small parts everything is decorated with
# ---------------------------------------------------------------- normals and export
def corners(p):
    """Triangles with a normal at each corner: smooth over edges flatter than p.sharp."""
    tri = [(f[0], f[i], f[i + 1], k) for k, f in enumerate(p.F) for i in range(1, len(f) - 1)]
    if not tri: return None
    T = np.array(tri); V = p.V
    if p.N is not None: return T, p.N[T[:, :3]]
    N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ar = np.linalg.norm(N, axis=1); ok = ar > 1e-10; T, N, ar = T[ok], N[ok], ar[ok]; n = N / ar[:, None]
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
            ps.append(dict(attributes=dict(POSITION=put(((P - off) * SCALE).astype('<f4'), 'VEC3', 5126, 34962), NORMAL=put(N.astype('<f4'), 'VEC3', 5126, 34962), COLOR_0=put(C.astype('<f4'), 'VEC3', 5126, 34962)), indices=put(I.astype('<u4'), 'SCALAR', 5125, 34963), material=mid[m]))
        meshes.append(dict(name=name, primitives=ps)); n = dict(name=name, mesh=len(meshes) - 1)
        if np.any(off): n['translation'] = [float(x) * SCALE for x in off]
        nodes.append(n)
    if g.p: mesh(g, 'body', A(0, 0, 0))
    for name, (piv, q) in g.moving.items(): mesh(q, name, piv)
    while len(bin_) % 4: bin_.append(0)
    js = dict(asset=dict(version='2.0', generator='business kit'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))]); j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(bin_)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(bin_), b'BIN\0') + bytes(bin_))


# ---------------------------------------------------------------- lofts: rings of points, one after the other
def loft(R, mat, caps=(True, True), sharp=40, closed=True):
    """R: rings with equal counts, counter-clockwise seen from the end. mat: a material or mat(ring, point)."""
    R = [np.asarray(r, float) for r in R]; n = len(R[0]); V = np.concatenate(R); F, M = [], []; m = mat if callable(mat) else lambda i, j: mat
    for i in range(len(R) - 1):
        for j in range(n if closed else n - 1): k = (j + 1) % n; F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j)); M.append(m(i, j))
    if caps[0]: F.append(tuple(range(n))[::-1]); M.append(m(0, 0))
    if caps[1]: F.append(tuple((len(R) - 1) * n + j for j in range(n))); M.append(m(len(R) - 2, 0))
    p = Part(V, F, M, sharp); c = V.mean(0); vol = sum(np.dot(V[f[0]] - c, np.cross(V[f[k]] - c, V[f[k + 1]] - c)) for f in F for k in range(1, len(f) - 1))
    if vol < 0: p.F = [f[::-1] for f in p.F]
    return G(p)
def rrect(w, d, r, y=0., n=3, x=0., z=0.):
    """A rectangle with round corners lying at height y: 4 * (n + 1) points."""
    r = min(r, w / 2 - 1e-3, d / 2 - 1e-3); o = []
    for i, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
        for k in range(n + 1): a = math.pi / 2 * (i + k / n); o.append((x + sx * (w / 2 - r) + math.sin(a) * r, y, z + sz * (d / 2 - r) + math.cos(a) * r))
    return A(o)


# ---------------------------------------------------------------- soft shapes: fields, negative inside
class Field:
    def __init__(s, fn, lo, hi): s.fn, s.lo, s.hi = fn, A(lo), A(hi)
    def __call__(s, P): return s.fn(np.asarray(P, float))
    def grow(s, d): return Field(lambda P: s.fn(P) - d, s.lo - d, s.hi + d)
    def pair(s): m = A(-1, 1, 1); return Field(lambda P: np.minimum(s.fn(P), s.fn(P * m)), np.minimum(s.lo, A(-s.hi[0], *s.lo[1:])), np.maximum(s.hi, A(-s.lo[0], *s.hi[1:])))
    def grad(s, P, e=4e-3):
        P = np.asarray(P, float); g = np.empty_like(P)
        for i in range(3): d = np.zeros(3); d[i] = e; g[:, i] = (s.fn(P + d) - s.fn(P - d)) / (2 * e)
        return g
    def onto(s, P, n=4):
        P = np.array(P, float); size = float(np.max(s.hi - s.lo))
        for _ in range(n):
            g = s.grad(P); step = -(s.fn(P) / np.maximum((g * g).sum(1), .05))[:, None] * g; l = np.linalg.norm(step, axis=1, keepdims=True); P += step * np.minimum(1, .03 * size / np.maximum(l, 1e-9))
        return P
ANY = ((-99,) * 3, (99,) * 3)
def paint(fn): return Field(fn, *ANY)
def fell(c, r, yaw=0, pitch=0, roll=0):
    c, r = A(c), A(r) if np.ndim(r) else A(r, r, r); R = rot(yaw, pitch, roll)
    def fn(P): q = (P - c) @ R; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return np.where(k1 < 1e-9, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-9))
    e = np.abs(R) @ r; return Field(fn, c - e, c + e)
def fcap(a, b, ra, rb=None):
    a, b = A(a), A(b); rb = ra if rb is None else rb; d = b - a; L = max(d @ d, 1e-9)
    def fn(P): t = np.clip((P - a) @ d / L, 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
    return Field(fn, np.minimum(a - ra, b - rb), np.maximum(a + ra, b + rb))
def frope(pts, rs, n=12):
    """A soft hose through points: trunk, tail."""
    q = curve(np.hstack([A(pts), A(rs)[:, None]]), n); return fjoin(0, *[fcap(q[i, :3], q[i + 1, :3], q[i, 3], q[i + 1, 3]) for i in range(n)])
def fbox(c, w, h, d, r=.2, yaw=0, pitch=0, roll=0):
    c, H = A(c), A(w, h, d) / 2; R = rot(yaw, pitch, roll)
    def fn(P): q = np.abs((P - c) @ R) - H + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    e = np.abs(R) @ H; return Field(fn, c - e, c + e)
def fcyl(c, r, h, r2=0., axis='y'):
    """A drum with its middle at c, edges rounded by r2."""
    c = A(c); k = 'xyz'.index(axis); o = [i for i in range(3) if i != k]
    def fn(P): Q = P - c; a = np.hypot(Q[..., o[0]], Q[..., o[1]]) - r + r2; b = np.abs(Q[..., k]) - h / 2 + r2; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r2
    e = np.full(3, float(r)); e[k] = h / 2; return Field(fn, c - e, c + e)
def fjoin(k, *fs):
    def fn(P):
        d = fs[0](P)
        for f in fs[1:]:
            e = f(P)
            if k: h = np.maximum(k - np.abs(d - e), 0) / k; d = np.minimum(d, e) - h * h * k * .25
            else: d = np.minimum(d, e)
        return d
    return Field(fn, np.min([f.lo for f in fs], 0) - k * .25, np.max([f.hi for f in fs], 0) + k * .25)
def fminus(a, *bs, k=.05):
    def fn(P):
        d = a(P)
        for b in bs: e = -b(P); h = np.maximum(k - np.abs(d - e), 0) / k; d = np.maximum(d, e) + h * h * k * .25
        return d
    return Field(fn, a.lo, a.hi)


def nets(f, h):
    """A fine mesh of the surface (surface nets)."""
    lo = f.lo - h * 1.7; n = np.ceil((f.hi + h * 1.7 - lo) / h).astype(int) + 1
    Q = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1); V = f(Q.reshape(-1, 3)).reshape(n); S = V < 0
    acc, cnt, ed = np.zeros((*(n - 1), 3)), np.zeros(n - 1), []
    for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
        s0 = [slice(None)] * 3; s1 = list(s0); s0[a] = slice(0, -1); s1[a] = slice(1, None); s0, s1 = tuple(s0), tuple(s1)
        I = np.argwhere(S[s0] != S[s1]); v0, v1 = V[s0][tuple(I.T)], V[s1][tuple(I.T)]; P = lo + I * h; P[:, a] += v0 / (v0 - v1) * h
        cells = []
        for db, dc in ((0, 0), (1, 0), (1, 1), (0, 1)): q = I.copy(); q[:, b] -= db; q[:, c] -= dc; cells.append(q); np.add.at(acc, tuple(q.T), P); np.add.at(cnt, tuple(q.T), 1)
        ed.append((cells, v0 < 0))
    m = cnt > 0; ids = -np.ones(n - 1, int); ids[m] = np.arange(m.sum()); o = []
    for cells, up in ed: q = np.stack([ids[tuple(c.T)] for c in cells], 1); o.append(np.where(up[:, None], q, q[:, ::-1]))
    o = np.concatenate(o); return acc[m] / cnt[m][:, None], np.concatenate([o[:, [0, 1, 2]], o[:, [0, 2, 3]]])
def decimate(V, T, tris, sym):
    import bpy
    me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], T.tolist()); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob)
    d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / len(T)); d.use_collapse_triangulate = True
    if sym: d.use_symmetry, d.symmetry_axis = True, 'X'
    bpy.context.view_layer.update(); r = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); r.calc_loop_triangles()
    V2 = np.array([v.co for v in r.vertices]); T2 = np.array([t.vertices for t in r.loop_triangles]); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); bpy.data.meshes.remove(r); return V2, T2
def cut(P, T, M, g, mat, only=None, snap=.24):
    """Colour everything inside g, with a clean border: triangles on the border are split. mat None: only split, so that a later narrow colour finds points to hold on to."""
    P, T, M = list(P), [tuple(t) for t in T], list(M); s = g(np.array(P)); ok = lambda m: only is None or m in only
    edges = lambda: {tuple(sorted((t[i], t[(i + 1) % 3]))) for t, m in zip(T, M) if ok(m) for i in range(3)}
    moved = set()
    for a, b in sorted(edges()):
        if s[a] * s[b] >= 0: continue
        t = s[a] / (s[a] - s[b]); v = a if t < snap else b if t > 1 - snap else None
        if v is not None and v not in moved and a not in moved and b not in moved: P[v] = P[a] + (P[b] - P[a]) * t; moved.add(v)
    s = g(np.array(P)); s[list(moved)] = 0; s[np.abs(s) < 1e-5] = 0; new = {}
    for a, b in sorted(edges()):
        if s[a] * s[b] >= 0: continue
        lo, hi = (a, b) if s[a] < 0 else (b, a); p, q = P[lo], P[hi]; t0, t1 = 0., 1.
        for _ in range(9): t = (t0 + t1) / 2; t0, t1 = (t, t1) if g((p + (q - p) * t)[None])[0] < 0 else (t0, t)
        new[(a, b)] = len(P); P.append(p + (q - p) * (t0 + t1) / 2)
    T2, M2 = [], []; put = lambda t, m: (T2.append(t), M2.append(m)); mid = lambda a, b: new[tuple(sorted((a, b)))]
    for t, m in zip(T, M):
        q = [s[i] for i in t]
        if not ok(m): put(t, m); continue
        if max(q) <= 0 and min(q) == 0 == max(q): put(t, (mat or m) if g(np.mean([P[i] for i in t], 0)[None])[0] < 0 else m); continue
        if max(q) <= 0: put(t, mat or m); continue
        if min(q) >= 0: put(t, m); continue
        if 0 in q:
            i = q.index(0); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; x = mid(b, c); put((a, b, x), (mat or m) if s[b] < 0 else m); put((a, x, c), (mat or m) if s[c] < 0 else m); continue
        i = next(i for i in range(3) if q[i] * q[(i + 1) % 3] < 0 and q[i] * q[(i + 2) % 3] < 0); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; x, y = mid(a, b), mid(a, c); ma, mo = (mat or m, m) if s[a] < 0 else (m, mat or m)
        put((a, x, y), ma)
        if np.linalg.norm(P[x] - P[c]) < np.linalg.norm(P[b] - P[y]): put((x, b, c), mo); put((x, c, y), mo)
        else: put((x, b, y), mo); put((b, c, y), mo)
    return np.array(P), T2, M2


def blob(f, mat, tris=500, paint=(), sym=False, res=52, less_=.3, crease=None):
    """A soft shape as a clean low mesh with the exact normals of the field. paint = [(material, field[, only these materials])]. crease: no exact normals, edges sharper than this stay sharp."""
    size = float(np.max(f.hi - f.lo)); V, T = nets(f, size / res); V = f.onto(V, 2); V, T = decimate(V, T, tris * (less_ if LESS[0] else 1), sym); V = f.onto(V, 3); T, M = [tuple(t) for t in T], [mat] * len(T)
    for p in paint: V, T, M = cut(V, T, M, p[1], p[0], p[2] if len(p) > 2 else None)
    V = np.asarray(V); return G(Part(V, T, M, crease or 70, N=None if crease else unit(f.grad(V, size * .004))))


def drape(f, P, F, M, at, up=(0, 1, 0), th=.06, sink=.06):
    """A flat pattern (points x, y; faces; materials) laid on a soft shape: at = (a point near its middle, the direction it looks)."""
    o, n = A(at[0]), unit(A(at[1])); u = unit(np.cross(A(up), n)); v = np.cross(n, u); Q = np.array([o + n * .6 + u * x + v * y for x, y in P]); b = f.grow(th)
    for _ in range(60): Q = Q - np.clip(b(Q), -.3, .3)[:, None] * n * .8
    cnt = {}
    for t in F:
        for i in range(len(t)): cnt[(t[i], t[(i + 1) % len(t)])] = 1
    rim = [e for e in cnt if (e[1], e[0]) not in cnt]; K = len(Q); idx = {e[0]: K + i for i, e in enumerate(rim)}; V = np.vstack([Q, [Q[e[0]] - n * (th + sink) for e in rim]]); own = {i: m for t, m in zip(F, M) for i in t}
    p = Part(V, list(F) + [(b_, a, idx[a], idx[b_]) for a, b_ in rim], list(M) + [own[a] for a, _ in rim], 50); q = p.F[0]
    if np.cross(V[q[1]] - V[q[0]], V[q[2]] - V[q[0]]) @ n < 0: p.F = [t[::-1] for t in p.F]
    return G(p)


def pane(f, at, w, h, r, glass, frame=None, rim=.05, th=.04, skew=0., n=2):
    """A window laid on a soft shape: rounded corners, a frame round it. skew: the top edge is that much shorter (more on the right, seen from outside, if a pair is given)."""
    q = [(x, y) for x, _, y in rrect(w, h, r, 0, n if not LESS[0] else 0)] if not LESS[0] else [(w / 2, h / 2), (w / 2, -h / 2), (-w / 2, -h / 2), (-w / 2, h / 2)]; a, b = skew if np.ndim(skew) else (skew, skew)
    q = [(x - (b if x > 0 else -a) * (y / h + .5) * abs(x) / (w / 2), y) for x, y in q]; N = len(q)
    if not frame or LESS[0]: return drape(f, [(0, 0)] + q, [(0, 1 + i, 1 + (i + 1) % N) for i in range(N)], [glass] * N, at, th=th)
    k = [((abs(x) - rim) * np.sign(x), (abs(y) - rim) * np.sign(y)) for x, y in q]; return drape(f, [(0, 0)] + k + q, [(0, 1 + i, 1 + (i + 1) % N) for i in range(N)] + [(1 + i, 1 + N + i, 1 + N + (i + 1) % N, 1 + (i + 1) % N) for i in range(N)], [glass] * N + [frame] * N, at, th=th)
def stick(f, p, d, g, sink=0.):
    """Puts something that looks along +z on a soft shape, seen from p in direction -d; it turns to where the surface looks."""
    q, d = A(p)[None], unit(A(d))
    for _ in range(40): q = q - np.clip(f(q), -.2, .2)[:, None] * d * .7
    n = unit(f.grad(q))[0]; return g.at(*(q[0] - n * sink), yaw=math.degrees(math.atan2(n[0], n[2])), pitch=-math.degrees(math.asin(n[1])))


def cull(g, floor=True):
    """Drops triangles that nobody can see because they are buried in other parts, and those that lie on the board."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    dirs = [Vector(unit(A(x, y, z))) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if (x, y, z) != (0, 0, 0)] + [Vector(unit(A(x, y, z))) for x in (-1, 1) for y in (-.4, .4) for z in (-1, -.4, .4, 1)]
    for q in g.p: q.F, q.M = zip(*[(t, m) for f, m in zip(q.F, q.M) for t in [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]]) if q.F else ((), ())
    V, F, k = [], [], 0
    for q in g.p: V += q.V.tolist(); F += [tuple(i + k for i in f) for f in q.F]; k += len(q.V)
    tree = BVHTree.FromPolygons(V, F); low = min(v[1] for v in V)
    for q in g.p:
        keep = []
        for i, f in enumerate(q.F):
            a, b, c = (Vector(q.V[j]) for j in f); n = (b - a).cross(c - a)
            if n.length < 1e-9: continue
            n.normalize()
            if floor and n.y < -.98 and max(a.y, b.y, c.y) < low + .02: continue
            out = [d for d in dirs if d.dot(n) > .06]
            if any(any(tree.ray_cast(a * i1 + b * i2 + c * i3 + n * 2e-3, d, 40)[0] is None for d in out) for i1, i2, i3 in ((1/3, 1/3, 1/3), (.88, .06, .06), (.06, .88, .06), (.06, .06, .88), (.47, .47, .06), (.06, .47, .47), (.47, .06, .47))): keep.append(i)
        q.F, q.M = [q.F[i] for i in keep], [q.M[i] for i in keep]
    return g
def check(g, name):
    """Closed parts must enclose a positive volume; otherwise their faces look inwards."""
    for i, p in enumerate(g.p):
        if not p.F: continue
        c = p.V.mean(0); vol = sum(np.dot(p.V[f[0]] - c, np.cross(p.V[f[k]] - c, p.V[f[k + 1]] - c)) for f in p.F for k in range(1, len(f) - 1)) / 6; area = sum(np.linalg.norm(np.cross(p.V[f[k]] - p.V[f[0]], p.V[f[k + 1]] - p.V[f[0]])) for f in p.F for k in range(1, len(f) - 1)) / 2
        if vol < -1e-3 * area: print('INSIDE OUT', name, i, p.M[0], f'{vol:.2e} {area:.3f}')
