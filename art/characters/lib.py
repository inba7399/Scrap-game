"""Shared modelling helpers for the characters: fields (soft shapes), hard parts, straps, joints, export, previews.
Axes: +X forward, +Y the character's left, +Z up. All parts are made in world space; a joint moves them to its pivot."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

# ---------------------------------------------------------------- colours (sRGB), name = <kind>_<name>
C = {
 'metal_light': (.66, .69, .72), 'metal_mid': (.46, .49, .53), 'metal_dark': (.25, .27, .31), 'metal_brass': (.84, .64, .24), 'metal_brassdark': (.58, .41, .17), 'metal_copper': (.74, .42, .22),
 'rust_orange': (.66, .33, .16), 'rust_dark': (.40, .21, .13), 'rubber_black': (.15, .15, .17), 'rubber_red': (.80, .22, .17), 'rubber_blue': (.27, .42, .60), 'rubber_grey': (.36, .42, .48),
 'paint_yellow': (.96, .72, .16), 'paint_black': (.13, .12, .13), 'paint_red': (.80, .22, .17), 'paint_teal': (.36, .52, .50),
 'glow_warm': (1, .72, .28), 'glow_teal': (.35, .95, .95), 'glow_red': (1, .22, .16), 'glow_green': (.35, 1, .42),
 'cloth_leather': (.46, .28, .17), 'cloth_leatherdark': (.32, .20, .14), 'cloth_leatherlight': (.66, .44, .26), 'cloth_bandage': (.86, .76, .58),
 'skin_white': (.97, .96, .92), 'skin_pupil': (.06, .06, .08), 'skin_mouth': (.30, .09, .10),
}


def lin(c): return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
A = lambda *p: np.array(p[0] if len(p) == 1 else p, float)
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def rotm(r): return np.array(Euler([math.radians(q) for q in r]).to_matrix())
def frame(n, up=(0, 0, 1)):
    n = unit(n); up = A(up); up = up if abs(np.dot(unit(up), n)) < .98 else A(1, 0, 0)
    u = unit(np.cross(up, n)); return u, np.cross(n, u), n      # right, up, out


# ---------------------------------------------------------------- fields: negative inside
class Field:
    def __init__(s, fn, lo, hi): s.fn, s.lo, s.hi = fn, A(lo), A(hi)
    def __call__(s, P): return s.fn(np.asarray(P, float))
    def grow(s, d): return Field(lambda P: s.fn(P) - d, s.lo - d, s.hi + d)
    def mirror(s): m = A(1, -1, 1); return Field(lambda P: s.fn(P * m), A(s.lo[0], -s.hi[1], s.lo[2]), A(s.hi[0], -s.lo[1], s.hi[2]))
    def grad(s, P, e=1e-3):
        P = np.asarray(P, float); g = np.empty_like(P)
        for i in range(3): d = np.zeros(3); d[i] = e; g[:, i] = (s.fn(P + d) - s.fn(P - d)) / (2 * e)
        return g
    def normal(s, P): return unit(s.grad(P))
    def onto(s, P, n=4):
        P = np.array(P, float)
        for _ in range(n):
            g = s.grad(P); step = -(s.fn(P) / np.maximum((g * g).sum(1), .05))[:, None] * g; l = np.linalg.norm(step, axis=1, keepdims=True); P += step * np.minimum(1, .06 / np.maximum(l, 1e-9))
        return P


def ell(c, r, rot=(0, 0, 0)):
    c, r = A(c), A(r) if np.ndim(r) else A(r, r, r); R = rotm(rot)
    def fn(P): q = (P - c) @ R; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return np.where(k1 < 1e-9, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-9))
    e = np.abs(R) @ r; return Field(fn, c - e, c + e)
def cap(a, b, ra, rb=None):
    a, b = A(a), A(b); rb = ra if rb is None else rb; d = b - a; L = max(d @ d, 1e-9)
    def fn(P): t = np.clip((P - a) @ d / L, 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
    return Field(fn, np.minimum(a - ra, b - rb), np.maximum(a + ra, b + rb))
def rbox(c, h, rd=.02, rot=(0, 0, 0)):
    c, h = A(c), A(h); R = rotm(rot)
    def fn(P): q = np.abs((P - c) @ R) - h + rd; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - rd
    e = np.abs(R) @ h; return Field(fn, c - e, c + e)
def half(p, n): n = unit(n); p = A(p); return Field(lambda P: (P - p) @ n, (-9,) * 3, (9,) * 3)     # inside = behind the plane
def join(k, *fs):
    def fn(P):
        d = fs[0](P)
        for f in fs[1:]: e = f(P); h = np.maximum(k - np.abs(d - e), 0) / max(k, 1e-6); d = np.minimum(d, e) - h * h * k * .25
        return d
    return Field(fn, np.min([f.lo for f in fs], 0) - k * .25, np.max([f.hi for f in fs], 0) + k * .25)
def minus(a, *bs, k=.01):
    def fn(P):
        d = a(P)
        for b in bs: e = -b(P); h = np.maximum(k - np.abs(d - e), 0) / k; d = np.maximum(d, e) + h * h * k * .25
        return d
    return Field(fn, a.lo, a.hi)
def both(*fs, k=.01):
    return minus(fs[0], *[Field(lambda P, f=f: -f(P), f.lo, f.hi) for f in fs[1:]], k=k)
def squash(f, c, s):
    c, s = A(c), A(s); return Field(lambda P: f((P - c) / s + c) * s.min(), (f.lo - c) * s + c, (f.hi - c) * s + c)
def pair(f): return Field(lambda P: np.minimum(f(P), f(P * A(1, -1, 1))), np.minimum(f.lo, f.mirror().lo), np.maximum(f.hi, f.mirror().hi))
def rough(f, amp, freq, seed=0):
    w = np.random.RandomState(seed).normal(size=(3, 3)) * freq
    return Field(lambda P: f(P) + amp * (np.sin(P @ w[0]) + np.sin(P @ w[1] + 1.3) + np.sin(P @ w[2] + 2.1)) / 1.7, f.lo - amp, f.hi + amp)


# ---------------------------------------------------------------- parts: points, faces, a material per face
class Part:
    def __init__(s, V, F, M, sharp=40): s.V = np.asarray(V, float).reshape(-1, 3); s.F = [tuple(int(i) for i in f) for f in F]; s.M = [M] * len(s.F) if isinstance(M, str) else list(M); s.sharp = sharp; s.extra = []
    def all(s): return [s] + [q for e in s.extra for q in e.all()]
    def __add__(s, o): p = Part(s.V, s.F, s.M, s.sharp); p.extra = s.extra + [o]; return p
    def tf(s, fn, flip=False):
        p = Part(fn(s.V), [f[::-1] for f in s.F] if flip else s.F, s.M, s.sharp); p.extra = [e.tf(fn, flip) for e in s.extra]; return p
    def move(s, *d): d = A(*d); return s.tf(lambda V: V + d)
    def rot(s, r, about=(0, 0, 0)): R, o = rotm(r), A(about); return s.tf(lambda V: (V - o) @ R.T + o)
    def scale(s, k, about=(0, 0, 0)): k, o = np.asarray(k, float), A(about); return s.tf(lambda V: (V - o) * k + o)
    def mirror(s): return s.tf(lambda V: V * A(1, -1, 1), True)
    def mat(s, m): p = Part(s.V, s.F, m, s.sharp); p.extra = [e.mat(m) for e in s.extra]; return p
    def tris(s): return sum(len(f) - 2 for p in s.all() for f in p.F)


def group(*ps):
    ps = list(ps); a = ps[0]
    for b in ps[1:]: a = a + b
    return a


def nets(f, h):
    lo = f.lo - h * 1.7; n = np.ceil((f.hi + h * 1.7 - lo) / h).astype(int) + 1
    G = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1); V = f(G.reshape(-1, 3)).reshape(n); S = V < 0
    acc, cnt, ed = np.zeros((*(n - 1), 3)), np.zeros(n - 1), []
    for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
        s0 = [slice(None)] * 3; s1 = list(s0); s0[a] = slice(0, -1); s1[a] = slice(1, None); s0, s1 = tuple(s0), tuple(s1)
        I = np.argwhere(S[s0] != S[s1]); v0, v1 = V[s0][tuple(I.T)], V[s1][tuple(I.T)]; P = lo + I * h; P[:, a] += v0 / (v0 - v1) * h
        cells = []
        for db, dc in ((0, 0), (1, 0), (1, 1), (0, 1)): Q = I.copy(); Q[:, b] -= db; Q[:, c] -= dc; cells.append(Q); np.add.at(acc, tuple(Q.T), P); np.add.at(cnt, tuple(Q.T), 1)
        ed.append((cells, v0 < 0))
    m = cnt > 0; ids = -np.ones(n - 1, int); ids[m] = np.arange(m.sum()); q = []
    for cells, up in ed: Q = np.stack([ids[tuple(c.T)] for c in cells], 1); q.append(np.where(up[:, None], Q, Q[:, ::-1]))
    q = np.concatenate(q); return acc[m] / cnt[m][:, None], np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def decimate(V, T, tris, sym):
    me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], T.tolist()); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob)
    d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / len(T)); d.use_collapse_triangulate = True
    if sym: d.use_symmetry, d.symmetry_axis = True, 'Y'
    bpy.context.view_layer.update(); r = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); r.calc_loop_triangles()
    V2 = np.array([v.co for v in r.vertices]); T2 = np.array([t.vertices for t in r.loop_triangles]); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); bpy.data.meshes.remove(r); return V2, T2


def cut(P, T, M, g, mat, only=None, snap=.24):
    """Colour everything inside g, with a clean border: triangles on the border are split."""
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
        if max(q) <= 0 and min(q) == 0 == max(q): put(t, mat if g(np.mean([P[i] for i in t], 0)[None])[0] < 0 else m); continue
        if max(q) <= 0: put(t, mat); continue
        if min(q) >= 0: put(t, m); continue
        if 0 in q:
            i = q.index(0); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; x = mid(b, c); put((a, b, x), mat if s[b] < 0 else m); put((a, x, c), mat if s[c] < 0 else m); continue
        i = next(i for i in range(3) if q[i] * q[(i + 1) % 3] < 0 and q[i] * q[(i + 2) % 3] < 0); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; x, y = mid(a, b), mid(a, c); ma, mo = (mat, m) if s[a] < 0 else (m, mat)
        put((a, x, y), ma)
        if np.linalg.norm(P[x] - P[c]) < np.linalg.norm(P[b] - P[y]): put((x, b, c), mo); put((x, c, y), mo)
        else: put((x, b, y), mo); put((b, c, y), mo)
    return np.array(P), T2, M2


def blob(f, mat, tris=500, paint=(), sym=False, res=46, sharp=70):
    """A soft shape as a clean low mesh. paint = [(material, field[, only these materials])]"""
    h = float(np.max(f.hi - f.lo)) / res; V, T = nets(f, h); V = f.onto(V, 2); V, T = decimate(V, T, tris, sym); V = f.onto(V, 3); T, M = [tuple(t) for t in T], [mat] * len(T)
    for p in paint: V, T, M = cut(V, T, M, p[1], p[0], p[2] if len(p) > 2 else None)
    return Part(V, T, M, sharp)


# ---------------------------------------------------------------- hard parts
def curve(pts, n):
    """n+1 even samples of a smooth curve through the points (any number of columns)."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for t in np.linspace(0, len(p) - 3, n + 1):
        i = min(int(t), len(p) - 4); u = t - i; a, b, c, d = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(o)


def tube(pts, rad, mat, seg=8, n=None, up=None, ends='rr', sharp=60, twist=0):
    """Loft along points. rad: number, list, or list of (wide, high); 'high' is along up. ends: r round, f flat, o open. mat may be a list per section."""
    pts = np.asarray(pts, float); r = np.asarray(rad, float); r = np.full((len(pts), 2), float(r)) if r.ndim == 0 else np.stack([r, r], 1) if r.ndim == 1 else r
    if n: q = curve(np.hstack([pts, r]), n); pts, r = q[:, :3], np.maximum(q[:, 3:], 0)
    t = unit(np.gradient(pts, axis=0)); u = A(up) if up is not None else (A(0, 0, 1) if abs(t[0][2]) < .9 else A(1, 0, 0)); rings = []
    V, F, M = [], [], []; k = 0
    def ring(c, tt, uu, rr): s = unit(np.cross(tt, uu)); w = np.cross(s, tt); a = np.arange(seg) * 2 * math.pi / seg + math.pi / seg + k * twist; return c + np.outer(np.cos(a) * rr[0], s) + np.outer(np.sin(a) * rr[1], w)
    U = []
    for i in range(len(pts)):
        if up is None and i: u = u - t[i] * (u @ t[i]); u = unit(u)
        U.append(u)
    mats = [mat] * (len(pts) - 1) if isinstance(mat, str) else list(mat); L = []
    def push(ri, m):
        if len(ri) == 1: L.append([len(V)] * seg); V.append(ri[0])
        else: L.append(list(range(len(V), len(V) + seg))); V.extend(ri)
        if len(L) > 1:
            a, b = L[-2], L[-1]
            for j in range(seg):
                q = [b[j], b[(j + 1) % seg], a[(j + 1) % seg], a[j]]; q = [x for z, x in enumerate(q) if x not in q[:z]]
                if len(q) > 2: F.append(q); M.append(m)
    def end(i, sgn, first):
        c, e, m = pts[i], ends[0 if first else 1], mats[0] if first else mats[-1]; rr = r[i]; o = t[i] * sgn; x = min(rr)
        if rr.max() < 1e-4: return [('p', c)]
        if e == 'r': return [('p', c + o * x), ('r', c + o * x * .62, rr * .75)]
        if e == 'f': return [('p', c)]
        return []
    for z in end(0, -1, True): push([z[1]] if z[0] == 'p' else ring(z[1], t[0], U[0], z[2]), mats[0])
    for i in range(len(pts)):
        if r[i].max() >= 1e-4: k = i; push(ring(pts[i], t[i], U[i], r[i]), mats[max(0, i - 1)])
    for z in end(len(pts) - 1, 1, False)[::-1]: push([z[1]] if z[0] == 'p' else ring(z[1], t[-1], U[-1], z[2]), mats[-1])
    return Part(V, F, M, sharp)


def lathe(prof, c, axis, mat=None, seg=12, sharp=35, up=(0, 0, 1)):
    """prof: (radius, height[, material of the band that starts here])."""
    u, v, n = frame(axis, up); c = A(c); V, F, M, L, m = [], [], [], [], mat
    for p in prof:
        a = np.arange(seg) * 2 * math.pi / seg + math.pi / seg
        if p[0] < 1e-5: L.append([len(V)] * seg); V.append(c + n * p[1])
        else: L.append(list(range(len(V), len(V) + seg))); V.extend(c + n * p[1] + np.outer(np.cos(a), u) * p[0] + np.outer(np.sin(a), v) * p[0])
        if len(L) > 1:
            for j in range(seg):
                x, y = L[-2], L[-1]; q = [x[j], x[(j + 1) % seg], y[(j + 1) % seg], y[j]]; q = [e for z, e in enumerate(q) if e not in q[:z]]
                if len(q) > 2: F.append(q); M.append(m)
        if len(p) > 2: m = p[2]
    return Part(V, F, M, sharp)


def cyl(a, b, r, mat, r2=None, seg=10, bev=.0):
    a, b = A(a), A(b); L = np.linalg.norm(b - a); r2 = r if r2 is None else r2
    p = [(0, 0), (r, 0), (r2, L), (0, L)] if not bev else [(0, 0), (r - bev, 0), (r, bev), (r2, L - bev), (r2 - bev, L), (0, L)]
    return lathe(p, a, b - a, mat, seg)
def ball(c, r, mat, seg=10, rings=6, rot=(0, 0, 0), sharp=80):
    r = A(r) if np.ndim(r) else A(r, r, r); p = lathe([(math.sin(math.pi * i / rings), -math.cos(math.pi * i / rings)) for i in range(rings + 1)], (0, 0, 0), (0, 0, 1), mat, seg, sharp); return p.scale(r).rot(rot).move(c)
def box(c, h, mat, rot=(0, 0, 0), bev=.012):
    h = A(h); b = min(bev, h.min() * .8); V, F = [], []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for k in range(3): d = h - b; d[k] = h[k]; V.append(A(sx, sy, sz) * d)
    idx = lambda x, y, z, k: ((x > 0) * 4 + (y > 0) * 2 + (z > 0)) * 3 + k
    for k in range(3):
        a, b2 = [(1, 2), (2, 0), (0, 1)][k]
        for s in (-1, 1):
            q = []
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): e = [0, 0, 0]; e[k] = s; e[a] = x; e[b2] = y; q.append(idx(*e, k))
            F.append(q if s > 0 else q[::-1])
    for k in range(3):       # edges along k
        a, b2 = [(1, 2), (2, 0), (0, 1)][k]
        for x in (-1, 1):
            for y in (-1, 1):
                e0 = [0, 0, 0]; e0[k] = -1; e0[a] = x; e0[b2] = y; e1 = list(e0); e1[k] = 1; q = [idx(*e0, a), idx(*e0, b2), idx(*e1, b2), idx(*e1, a)]; F.append(q if x * y < 0 else q[::-1])
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): q = [idx(sx, sy, sz, k) for k in range(3)]; F.append(q if sx * sy * sz > 0 else q[::-1])
    p = Part(V, F, mat, 30); fix(p); return p.rot(rot).move(c)
def fix(p):
    """Faces of a convex part look outwards."""
    c = p.V.mean(0)
    for i, f in enumerate(p.F):
        v = p.V[list(f)]; n = np.cross(v[1] - v[0], v[2] - v[0])
        if n @ (v.mean(0) - c) < 0: p.F[i] = f[::-1]
def ring(c, axis, R, r, mat, seg=16, sec=6, sx=1, part=1., start=0., up=(0, 0, 1)):
    u, v, n = frame(axis, up); c = A(c); V, F = [], []; m = seg if part >= 1 else seg + 1
    for i in range(m):
        a = start + i * 2 * math.pi * part / seg; d = u * math.cos(a) * sx + v * math.sin(a)
        for j in range(sec): b = j * 2 * math.pi / sec; V.append(c + d * (R + r * math.cos(b)) + n * r * math.sin(b))
    for i in range(seg):
        for j in range(sec): a, b = i * sec, (i + 1) % m * sec; F.append((a + j, b + j, b + (j + 1) % sec, a + (j + 1) % sec))
    return Part(V, F, mat, 80)
def coil(a, b, R, r, turns, mat, seg=8, sec=5, R2=None):
    a, b = A(a), A(b); u, v, n = frame(b - a); L = np.linalg.norm(b - a); N = int(turns * seg); R2 = R if R2 is None else R2; p = []
    for i in range(N + 1): t = i / N; q = t * turns * 2 * math.pi; R0 = R + (R2 - R) * t; p.append(a + n * L * t + (u * math.cos(q) + v * math.sin(q)) * R0)
    return tube(p, r, mat, sec, up=n, ends='ff', sharp=80)
def slab(out, th, o, n, mat, up=(0, 0, 1), side=None, bev=.0, dome=0.):
    """A flat outline (seen from the front, right and up) made thick; the front is at o."""
    u, v, n = frame(n, up); o = A(o); q = A(out); c = q.mean(0); N = len(q); area = sum(q[i][0] * q[(i + 1) % N][1] - q[(i + 1) % N][0] * q[i][1] for i in range(N)); q = q if area > 0 else q[::-1]
    f = c + (q - c) * (1 - bev / np.maximum(np.linalg.norm(q - c, axis=1), .01))[:, None] if bev else q; P = lambda s, z: [o + u * x + v * y + n * z for x, y in s]
    V = P(f, 0) + (P(q, -bev) if bev else []) + P(q, -th); k = 3 if bev else 2; F, M = [], []
    if dome: V.append(o + u * c[0] + v * c[1] + n * dome); F += [(i, (i + 1) % N, len(V) - 1) for i in range(N)]
    else:
        for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in f]]):
            a, b, d = (f[i] for i in t); F.append(t if (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 else t[::-1])
    M += [mat] * len(F)
    for z in range(k - 1): F += [((i + 1) % N + z * N, i + z * N, i + (z + 1) * N, (i + 1) % N + (z + 1) * N) for i in range(N)]
    M += [side or mat] * (len(F) - len(M)); K = len(F)
    F += [tuple(x + (k - 1) * N for x in t[::-1]) for t in ([(0, i, i + 1) for i in range(1, N - 1)] if dome else F[:len(F) - (k - 1) * N])]; M += [side or mat] * (len(F) - K)
    return Part(V, F, M, 28)
def rivet(c, n, r=.014, mat='metal_dark', seg=6): return lathe([(r, -.004), (r * .8, r * .55), (0, r * .8)], c, n, mat, seg, 80)
def capcap(c, r, d, ang, mat, seg=12, lift=1.03, up=(0, 0, 1), rings=2):
    """A round cap lying on a ball: pupils, eyelids, highlights."""
    a = math.radians(ang); p = [(r * .97 * math.sin(a), r * .97 * math.cos(a))] + [(r * lift * math.sin(a * (1 - i / rings)), r * lift * math.cos(a * (1 - i / rings))) for i in range(rings + 1)]; return lathe(p, c, d, mat, seg, 50, up)
def eye(c, r, look, pupil=30, white='skin_white', black='skin_pupil', shine=True, seg=14):
    e = ball(c, r, white, seg, 8) + capcap(c, r, look, pupil, black)
    if shine: u, v, n = frame(look); s = math.sin(math.radians(pupil * .55)); e = e + capcap(c, r, n + (v * .8 - u * .5) * s, pupil * .32, white, 6, 1.06, rings=1)
    return e
def goggle(c, d, r, lens, rim='metal_brass', body='metal_brassdark', depth=.06, seg=16, shine=None, up=(0, 0, 1)):
    """Lens with rim and housing; c is the centre of the lens."""
    g = lathe([(0, -depth), (r * .92, -depth), (r * .92, -.012), (r * 1.12, -.012, rim), (r * 1.12, .016), (r * .98, .026), (r * .84, .018), (r * .80, .004, lens), (r * .5, .016), (0, .022)], c, d, body, seg, 40, up)
    if shine: u, v, n = frame(d, up); g = g + slab([(-.42 * r, .0), (-.08 * r, .5 * r), (.12 * r, .46 * r), (-.25 * r, -.12 * r)], .01, A(c) + n * .0235, n, shine, up)
    return g
def spike(a, b, r, mat, seg=6, flat=1., up=None, bend=(0, 0, 0), n=3):
    """A lock of fur or a feather: thick near the root, pointed at the tip."""
    a, b = A(a), A(b); m = (a + b) / 2 + A(bend); return tube([a, m, b], [(r, r * flat), (r * .85, r * .85 * flat), (0, 0)], mat, seg, n, up, 'or', 80)
def arc(o, a0, a1, L, n=6, y=0., dx=-1):
    """Points of a bow in the side plane that starts in direction a0 and ends in direction a1 (degrees above the horizon, going to dx)."""
    p = [A(o)]
    for i in range(n): a = math.radians(a0 + (a1 - a0) * (i + .5) / n); p.append(p[-1] + A(dx * math.cos(a), y / n, math.sin(a)) * A(L / n, 1, L / n))
    return np.array(p)
def feather(o, a0, a1, L, w, mat, y=0., th=.018, n=6, seg=6, dx=-1):
    """A long bent blade, wide when seen from the side."""
    P = arc(o, a0, a1, L, n, y, dx); k = np.interp(np.linspace(0, 1, n + 1), [0, .3, .6, .85, 1], [.45, .85, 1, .70, 0]); return tube(P, [(th * (.6 + .4 * (x > 0)) if x else 0, w * x) for x in k], mat, seg, up=(0, 0, 1), ends='rr', sharp=50)
def zigzag(top, bottom, short, mat, inner=.02):
    """A jagged collar between two closed rings of points (counter-clockwise seen from above)."""
    N = len(top); lo = [bottom[i] if i % 2 else short[i] for i in range(N)]; V = list(top) + lo; F = [(i + N, (i + 1) % N + N, (i + 1) % N, i) for i in range(N)]; c = np.mean(top, 0) * A(1, 1, 0)
    ins = [p + unit((c - p) * A(1, 1, 0)) * inner for p in lo]; V += ins; F += [(i + 2 * N, (i + 1) % N + 2 * N, (i + 1) % N + N, i + N) for i in range(N)]; return Part(V, F, mat, 60)


def bumps(a, b, r, mat, n=4, depth=.012, seg=10):
    """Rings of bandage, hose or bellows between two points."""
    a, b = A(a), A(b); L = np.linalg.norm(b - a); r0, r1 = (r, r) if np.ndim(r) == 0 else r; p = [(0, 0)]
    for i in range(n): k = r0 + (r1 - r0) * i / max(1, n - 1); p += [(k - depth, L * (i + .02) / n), (k, L * (i + .22) / n), (k, L * (i + .78) / n)]
    return lathe(p + [(r1 - depth, L), (0, L)], a, b - a, mat, seg, 40)
def wrench(c, L, mat='metal_light', n=(0, -1, 0), up=(0, 0, 1), th=.022, w=.016):
    """Open spanner, jaws up; c is the middle of the shaft."""
    h = L / 2; return slab([(-w, -h), (w, -h), (w, h * .45), (w * 2.7, h * .72), (w * 2.7, h * 1.05), (w * 1.2, h * 1.28), (w * 1.1, h * .86), (-w * 1.1, h * .86), (-w * 1.2, h * 1.28), (-w * 2.7, h * 1.05), (-w * 2.7, h * .72), (-w, h * .45)], th, c, n, mat, up)

# ---------------------------------------------------------------- things that lie on a field
def strap(f, pts, w, mat, th=.016, n=16, closed=False, stripes=None, skew=.0, sink=.012, sharp=35, normal=None):
    """A band on the surface along rough points. stripes=(other material) gives slanted hazard bars."""
    p = np.asarray(pts, float); p = np.vstack([p, p[:1]]) if closed else p
    q = curve(np.vstack([p[-2:-1], p, p[1:2]]) if closed else p, 240); q = q[len(q) // (len(p) + 1):-(len(q) // (len(p) + 1))] if closed else q
    q = f.onto(q, 6); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); S = s[-1]
    at = lambda x: np.stack([np.interp(np.mod(x, S) if closed else np.clip(x, 0, S), s, q[:, i]) for i in range(3)], 1)
    x = np.linspace(0, S, n + 1)[:n if closed else n + 1]; e = S / 200; rows = []
    for sg in (-1, 1):
        y = x + sg * skew; c = at(y); t = unit(at(y + e) - at(y - e)); nn = f.normal(c); sd = unit(np.cross(nn, t)); z = f.onto(c + sd * sg * w / 2, 5); nz = f.normal(z); rows += [z - nz * sink, z + nz * th]
    c = f.onto(at(x)); mid = c + f.normal(c) * th * 1.15; R = [rows[2], rows[3], mid, rows[1], rows[0]]; m = len(x); V = np.concatenate(R); F, M = [], []
    for i in range(m if closed else m - 1):
        j = (i + 1) % m
        for k in range(4): F.append((k * m + i, (k + 1) * m + i, (k + 1) * m + j, k * m + j)); M.append(stripes if stripes and i % 2 else mat)
    if not closed: F += [tuple(k * m for k in range(4, -1, -1)), tuple(k * m + m - 1 for k in range(5))]; M += [M[0], M[-1]]
    V, F = np.asarray(V), F; a, b, c2, d = F[4 * (m // 2 - 1) + 1]; nn = np.cross(V[b] - V[a], V[c2] - V[a])
    if nn @ f.normal(V[a][None])[0] < 0: F = [g[::-1] for g in F]
    return Part(V, F, M, sharp)
def patch(f, c, w, h, mat, rot=0, th=.012, nx=3, ny=3, up=(0, 0, 1), jit=.12, seed=0, sink=.012):
    """A piece of cloth or tin on the surface near c."""
    o = f.onto(A(c)[None])[0]; u, v, n = frame(f.normal(o[None])[0], up); a = math.radians(rot); u, v = u * math.cos(a) + v * math.sin(a), v * math.cos(a) - u * math.sin(a); j = np.random.RandomState(seed).uniform(-jit, jit, (4, 2)); P = []
    for y in range(ny + 1):
        for x in range(nx + 1):
            s, t = x / nx, y / ny; k = j[0] * (1 - s) * (1 - t) + j[1] * s * (1 - t) + j[2] * (1 - s) * t + j[3] * s * t; P.append(o + u * (s - .5 + k[0]) * w + v * (t - .5 + k[1]) * h)
    P = f.onto(P, 5); N = f.normal(P); W = nx + 1; id = lambda x, y: y * W + x; per = [id(x, 0) for x in range(nx)] + [id(nx, y) for y in range(ny)] + [id(x, ny) for x in range(nx, 0, -1)] + [id(0, y) for y in range(ny, 0, -1)]
    V = np.concatenate([P + N * th, (P - N * sink)[per]]); F = [(id(x, y), id(x + 1, y), id(x + 1, y + 1), id(x, y + 1)) for y in range(ny) for x in range(nx)]; K = len(P); L = len(per); F += [(per[(i + 1) % L], per[i], K + i, K + (i + 1) % L) for i in range(L)]
    return Part(V, F, mat, 35)
def on(f, p, lift=0.):
    """Point on the surface near p, and the direction out."""
    q = f.onto(A(p)[None], 6); n = f.normal(q); return (q + n * lift)[0], n[0]


# ---------------------------------------------------------------- the character
DIRS = [Vector(unit(A(x, y, z))) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if (x, y, z) != (0, 0, 0)] + [Vector(unit(A(x, y, z))) for x in (-1, 1) for y in (-.4, .4) for z in (-.4, .4)] + [Vector(unit(A(x, y, z))) for x in (-.4, .4) for y in (-1, 1) for z in (-.4, .4)]


def cull(bm):
    """Drop triangles that nobody can see because they are buried in other parts of the same piece."""
    bm.normal_update(); bm.faces.ensure_lookup_table(); tree = BVHTree.FromBMesh(bm); dead = []
    for f in bm.faces:
        a, b, c = (v.co for v in f.verts); n = f.normal; out = [d for d in DIRS if d.dot(n) > .06]; seen = False
        for i, j, k in ((1/3, 1/3, 1/3), (.86, .07, .07), (.07, .86, .07), (.07, .07, .86), (.46, .46, .08), (.08, .46, .46), (.46, .08, .46)):
            p = a * i + b * j + c * k + n * 2e-4
            if any(tree.ray_cast(p, d, 3)[0] is None for d in out): seen = True; break
        if not seen: dead.append(f)
    bmesh.ops.delete(bm, geom=dead, context='FACES'); return len(dead)


def trail(f, pts, rads, n=16, both_sides=True):
    """Paint field: a brush stroke that follows the surface."""
    q = curve(np.hstack([np.asarray(pts, float), np.asarray(rads, float)[:, None]]), n); p = f.onto(q[:, :3], 5); r = q[:, 3]
    if both_sides: p = np.concatenate([p, p * A(1, -1, 1)]); r = np.concatenate([r, r])
    return Field(lambda P: np.min([np.linalg.norm(P - a, axis=-1) - b for a, b in zip(p, r)], 0), (-1,) * 3, (1,) * 3)
def paint(fn): return Field(fn, (-1,) * 3, (1,) * 3)


class Char:
    def __init__(s, id): s.id, s.J, s.P, s.order = id, {}, {}, []; s.ob, s.count = {}, {}
    def joint(s, name, parent, *pos): s.J[name] = (parent, A(*pos)); s.P[name] = []; s.order.append(name)
    def add(s, joint, *parts): s.P[joint] += [q for p in parts for q in p.all()]
    def check(s):
        """Closed parts must enclose a positive volume; otherwise their faces look inwards."""
        for j, ps in s.P.items():
            for i, p in enumerate(ps):
                c = p.V.mean(0); vol = sum(np.dot(p.V[f[0]] - c, np.cross(p.V[f[k]] - c, p.V[f[k + 1]] - c)) for f in p.F for k in range(1, len(f) - 1)) / 6; area = sum(np.linalg.norm(np.cross(p.V[f[k]] - p.V[f[0]], p.V[f[k + 1]] - p.V[f[0]])) for f in p.F for k in range(1, len(f) - 1)) / 2
                if vol < -1e-4 * area: print('INSIDE OUT', s.id, j, i, p.M[0], f'{vol:.2e} {area:.3f}')
    def grow(s, k, joint):
        """Make a piece and everything that hangs on it bigger around its joint (for the cartoon heads)."""
        o = s.J[joint][1]; todo = [joint]
        for j in todo: todo += [i for i in s.order if s.J[i][0] == j]
        for j in todo: s.J[j] = (s.J[j][0], o + (s.J[j][1] - o) * k); s.P[j] = [p.scale(k, o) for p in s.P[j]]
    def build(s):
        s.check(); col = bpy.context.scene.collection; mats = {}
        for n in s.order:
            par, pos = s.J[n]; o = bpy.data.objects.new(n, None); o.empty_display_size = .05; col.objects.link(o); s.ob[n] = o
            if par: o.parent = s.ob[par]; o.location = pos - s.J[par][1]
            else: o.location = pos
            if not s.P[n]: continue
            bm = bmesh.new(); names = []; 
            for p in s.P[n]:
                vs = [bm.verts.new(v - pos) for v in p.V]; fs = []
                for f, m in zip(p.F, p.M):
                    if m not in names: names.append(m)
                    try: q = bm.faces.new([vs[i] for i in f])
                    except ValueError: continue
                    q.material_index = names.index(m); q.smooth = True; fs.append(q)
                lim = math.radians(p.sharp)
                for e in {e for q in fs for e in q.edges}:
                    if len(e.link_faces) == 2: q = e.link_faces; q[0].normal_update(); q[1].normal_update(); e.smooth = q[0].normal.angle(q[1].normal, 0) < lim
            bad = [f for f in bm.faces if f.calc_area() < 1e-9]; bmesh.ops.delete(bm, geom=bad, context='FACES_ONLY'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
            bmesh.ops.triangulate(bm, faces=bm.faces[:]); cull(bm); s.count[n] = len(bm.faces)
            me = bpy.data.meshes.new(n + '_mesh'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(n + '_mesh', me); col.objects.link(ob); ob.parent = o
            for m in names:
                if m not in mats:
                    k = bpy.data.materials.new(m); c = (*lin(C[m]), 1); k.diffuse_color = c; k.use_nodes = True; b = next(x for x in k.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = 1; mats[m] = k
                me.materials.append(mats[m])
        bpy.context.view_layer.update()
    def export(s, path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_cameras=False, export_lights=False, export_texcoords=False, export_materials='EXPORT', export_skins=False, export_morph=False)
    def pose(s, **r):
        for o in s.ob.values(): o.rotation_euler = (0, 0, 0)
        for k, v in r.items():
            if k in s.ob: s.ob[k].rotation_euler = [math.radians(q) for q in v]
        bpy.context.view_layer.update()


RUN = dict(torso=(0, 12, 0), head=(0, -14, 12), armR=(0, -55, 0), foreR=(0, -60, 0), armL=(0, 55, 0), foreL=(0, -60, 0), legR=(0, -55, 0), shinR=(0, 50, 0), footR=(0, -20, 0), legL=(0, 45, 0), shinL=(0, 60, 0), footL=(0, 25, 0), tail1=(0, 25, 0), tail2=(0, 25, 0), jaw=(0, 18, 0), wattle=(0, 20, 0), ears=(0, -20, 0))
VIEWS = {'front': (1, 0, .10), 'side': (0, -1, .10), 'left': (0, 1, .10), 'back': (-1, 0, .10), 'threeq': (.75, -.8, .28)}


def preview(ch, out, tag='', views=None, px=400, span=1.62, mid=(0, 0, .70)):
    """Two quick Workbench passes for each view: flat colour, and surface direction. compose.py makes ink pictures from them."""
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = px; sc.render.resolution_percentage = 100; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sh = sc.display.shading; sc.display.render_aa = '8'; sh.show_cavity = False; sh.show_object_outline = False; sh.show_backface_culling = True
    cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = span
    if not cam.users_collection: sc.collection.objects.link(cam)
    sc.camera = cam
    for v in views or VIEWS:
        d = unit(A(VIEWS[v])); cam.location = A(mid) + d * 5; cam.rotation_euler = Vector(-d).to_track_quat('-Z', 'Y').to_euler()
        for kind in ('col', 'nor'):
            if kind == 'col': sh.light, sh.color_type, sc.view_settings.view_transform = 'FLAT', 'MATERIAL', 'Standard'
            else: sh.light, sh.color_type, sh.single_color, sc.view_settings.view_transform = 'MATCAP', 'SINGLE', (1, 1, 1), 'Raw'; sh.studio_light = 'check_normal+y.exr'
            sc.render.filepath = os.path.join(out, f'{ch.id}{tag}_{v}_{kind}.png'); bpy.ops.render.render(write_still=True)
