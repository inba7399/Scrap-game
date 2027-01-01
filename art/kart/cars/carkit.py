"""Modelling kit for the die-cast cars. Runs inside Blender, see build.py.
Axes are the game's everywhere: x = the driver's left, y up, z forward; the ground is y = 0. Only export() turns things into Blender's axes.
A material is 'kind:rrggbb' (kinds: docs/kart.md). lacquer is the player's colour: white here, grey = darker.
Bodies are Shells: a dense smooth skin is made first, holes are cut, then it is thinned out and keeps the normals of the dense skin. So few triangles look like a soft curve.
Everything printed on (flames, stripes, seams, windows) is drawn flat and thrown onto the dense skin.
LESS[0] = True builds the simple version from the same car script: no bevels, fewer sides, flat windows, tiny parts left out."""
import math, os, sys
import bmesh, bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt, tessellate_polygon

A = lambda *p: np.array(p[0] if len(p) == 1 else p, float)
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
TAU, rad = 2 * math.pi, math.radians
PAINT, SHADE, SEAM = 'lacquer:ffffff', 'lacquer:8c8c8c', 'lacquer:2a2a2a'
CHROME, STEEL, DARK, RUBBER, GLASS = 'chrome:dfe4ea', 'metal:8d9299', 'dark:141518', 'dark:1b1b1e', 'glass:0b0e13'
SILVER = 'gloss:d3d9e0'      # bright paint for edges and ribs of engines: real chrome mirrors the dark hall and would be lost there
RED, AMBER, LIGHT = 'glow:b00c06', 'glow:d87808', 'glow:d8cfae'      # glow is drawn about three times as bright as it is written


def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return A([x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c])
def rot(rx=0, ry=0, rz=0):
    """Degrees; first about z, then x, then y."""
    a, b, c = rad(ry), rad(rx), rad(rz); Y = A([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
    X = A([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Z = A([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z


class P:
    """A bag of triangles. V points, T triangles, M one material per triangle, sharp: edges flatter than that are round, N fixed normals, C colours (linear, multiplied)."""
    def __init__(s, V, F, M, sharp=38, N=None, C=None):
        s.V = np.asarray(V, float).reshape(-1, 3); m = [M] * len(F) if isinstance(M, str) else list(M); s.T, s.M = [], []; s.sharp = sharp; s.N = None if N is None else np.asarray(N, float); s.C = C; s.skin = None
        for f, q in zip(F, m):
            f = [v for i, v in enumerate(f) if v != f[i - 1]]
            if len(f) < 3: continue
            if len(f) == 3: t = [tuple(f)]
            elif len(f) == 4: a, b, c, d = f; t = [(a, b, c), (a, c, d)] if np.linalg.norm(s.V[a] - s.V[c]) <= np.linalg.norm(s.V[b] - s.V[d]) + 1e-9 else [(a, b, d), (b, c, d)]
            else:
                t = [tuple(f[i] for i in k) for k in tessellate_polygon([[Vector(s.V[i]) for i in f]])]; n = sum(np.cross(s.V[f[i]] - s.V[f[0]], s.V[f[(i + 1) % len(f)]] - s.V[f[0]]) for i in range(len(f)))
                t = [k if np.cross(s.V[k[1]] - s.V[k[0]], s.V[k[2]] - s.V[k[0]]) @ n >= 0 else k[::-1] for k in t]
            s.T += t; s.M += [q] * len(t)
    def at(s, x=0., y=0., z=0., rx=0, ry=0, rz=0, k=1.):
        k = A(k, k, k) if np.ndim(k) == 0 else A(k); R = rot(rx, ry, rz); o = P.__new__(P); o.V = (s.V * k) @ R.T + A(x, y, z); flip = k.prod() < 0; o.T = [t[::-1] for t in s.T] if flip else list(s.T); o.M = list(s.M); o.sharp = s.sharp; o.C = s.C; o.skin = s.skin
        o.N = None if s.N is None else unit((s.N / k) @ R.T); return o
    def tf(s, fn): o = s.at(); o.V = np.asarray(fn(o.V), float); return o
    def mirror(s): return s.at(k=(-1, 1, 1))
    def paint(s, fn): """fn(V) -> linear colours or brightness for each point."""; o = s.at(); c = np.asarray(fn(s.V), float); o.C = (np.ones((len(s.V), 3)) if s.C is None else s.C) * (c[:, None] if c.ndim == 1 else c); return o
LESS = [False]
def less(n, k=.5, lo=3): return max(lo, round(n * k)) if LESS[0] else n
def fine(*ps): """Only for the full version."""; return [] if LESS[0] else flat(*ps)
def thin(q, tol, closed=True):
    """Leaves out points that lie nearly on the line between their neighbours."""
    q = A(q)
    if closed: i = int(np.argmax(np.linalg.norm(q - q.mean(0), axis=1))); r = np.roll(q, -i, 0); j = int(np.argmax(np.linalg.norm(r - r[0], axis=1))); o = np.vstack([thin(r[:j + 1], tol, False)[:-1], thin(np.vstack([r[j:], r[:1]]), tol, False)[:-1]]); return o if len(o) > 2 and abs(area(o)) > .8 * abs(area(q)) else q if len(q) < 9 else thin(q, tol / 2)
    if len(q) < 3: return q
    d = q[-1] - q[0]; L = np.linalg.norm(d) + 1e-12; e = np.linalg.norm(q - q[0] - np.clip((q - q[0]) @ d / L ** 2, 0, 1)[:, None] * d, axis=1); k = int(np.argmax(e)); return np.vstack([thin(q[:k + 1], tol, False)[:-1], thin(q[k:], tol, False)]) if e[k] > tol else q[[0, -1]]
def flat(*ps):
    o = []
    for p in ps: o += flat(*p) if isinstance(p, (list, tuple)) else [] if p is None else [p]
    return o
def each(ps, fn): return [fn(p) for p in flat(ps)]
def at(ps, *a, **k): return each(ps, lambda p: p.at(*a, **k))
def mirror(ps): return each(ps, lambda p: p.mirror())
def both(*ps): q = flat(*ps); return q + mirror(q)
def tris(ps): return sum(len(p.T) for p in flat(ps))


# ---------------------------------------------------------------- simple shapes
def _bm(part):
    b = bmesh.new(); v = [b.verts.new(p) for p in part.V]
    for t in part.T: b.faces.new([v[i] for i in t])
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); return b
def _back(b, mat, sharp=60, tri=True): b.verts.index_update(); p = P([v.co[:] for v in b.verts], [[v.index for v in f.verts] for f in b.faces], mat, sharp); b.free(); return p
def bevel(part, r, seg=1, angle=30, mat=None, sharp=70):
    """Rounds the edges that are sharper than angle."""
    b = _bm(part); bmesh.ops.dissolve_limit(b, angle_limit=rad(1), verts=b.verts, edges=b.edges); e = [x for x in b.edges if len(x.link_faces) == 2 and x.calc_face_angle(0) > rad(angle)]
    bmesh.ops.bevel(b, geom=e, offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True); return _back(b, mat or part.M[0], sharp)
def box(w, h, d, mat, b=.01, seg=1, taper=(1., 1.), lean=0.):
    """Middle at 0. taper: size of the upper face in x and z. lean: how far the top goes forward."""
    V = [A(x * w / 2 * (taper[0] if y > 0 else 1), y * h / 2, z * d / 2 * (taper[1] if y > 0 else 1) + (lean if y > 0 else 0)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    p = P(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, 30); return bevel(p, min(b, .45 * min(w, h, d)), seg) if b and not LESS[0] else P([], [], mat) if LESS[0] and max(w * h, h * d, w * d) < .0045 else p
def lathe(prof, mat, seg=12, sharp=40, axis='y', turn=0., cap=False):
    """prof: (radius, height[, material from here on]). Upwards along y with the outside to the right. axis x or z: that becomes 'up'."""
    if LESS[0]:
        if max(p[0] for p in prof) < .030: return P([], [], mat)
        seg = less(seg, .55, 5); k, m = [], mat
        for i, p in enumerate(prof):
            m = p[2] if len(p) > 2 else m; end = i in (0, len(prof) - 1)
            if not end and math.dist(p[:2], k[-1][:2]) < .024: k[-1] = (*k[-1][:2], m) if math.dist(prof[i + 1][:2], p[:2]) > .024 else k[-1]; continue
            if end or m != k[-1][2] or abs((prof[i - 1][0] - p[0]) * (prof[i + 1][1] - p[1]) - (prof[i - 1][1] - p[1]) * (prof[i + 1][0] - p[0])) > .0006: k.append((*p[:2], m))
        prof = k
    V, F, M, L, m = [], [], [], [], mat; a = np.arange(seg) * TAU / seg + rad(turn)
    for p in prof:
        if p[0] < 1e-6: L.append([len(V)] * seg); V.append(A(0, p[1], 0))
        else: L.append(list(range(len(V), len(V) + seg))); V.extend(np.stack([np.sin(a) * p[0], np.full(seg, float(p[1])), np.cos(a) * p[0]], 1))
        if len(L) > 1:
            x, y = L[-2], L[-1]
            for j in range(seg):
                k = (j + 1) % seg; q = [x[j], x[k], y[k], y[j]]; q = [e for z, e in enumerate(q) if e not in q[:z]]
                if len(q) > 2: F.append(q); M.append(m)
        if len(p) > 2: m = p[2]
    if cap: F += [L[0][::-1], L[-1]]; M += [prof[0][2] if len(prof[0]) > 2 else mat, m]
    p = P(V, F, M, sharp); return p if axis == 'y' else p.at(rz=-90) if axis == 'x' else p.at(rx=90)
def curve(pts, n):
    """n + 1 samples of a soft curve through the points (any number of columns)."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for t in np.linspace(0, len(p) - 3, n + 1):
        i = min(int(t), len(p) - 4); u = t - i; a, b, c, d = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(o)
def tube(pts, r, mat, seg=6, n=None, ends='ff', up=None, closed=False, sharp=70, inside=DARK):
    """Along points. r: number, list, or (wide, high) pairs. n: that many pieces on a soft curve. ends: f flat, o open, r round, p pointed, h hollow (a pipe one looks into)."""
    if LESS[0]:
        if np.max(r) < .024: return P([], [], mat)
        seg = less(seg, .6, 4); n = n and less(n, .5, 2)
    pts = np.asarray(pts, float); r = np.asarray(r, float); r = np.full((len(pts), 2), float(r)) if r.ndim == 0 else np.stack([r, r], 1) if r.ndim == 1 and len(r) == len(pts) else np.tile(r, (len(pts), 1)) if r.ndim == 1 else r
    if n: q = curve(np.hstack([pts, r]), n); pts, r = q[:, :3], np.maximum(q[:, 3:], 1e-4)
    N = len(pts); t = unit(np.roll(pts, -1, 0) - np.roll(pts, 1, 0) if closed else np.gradient(pts, axis=0)); u = A(up) if up is not None else (A(0, 1, 0) if abs(t[0][1]) < .9 else A(0, 0, 1)); a = np.arange(seg) * TAU / seg + math.pi / seg; V, F, M = [], [], []
    for i in range(N):
        if up is None: u = unit(u - t[i] * (u @ t[i]))
        s = unit(np.cross(t[i], u)); w = np.cross(s, t[i]); V.append(pts[i] + np.outer(np.cos(a) * r[i][0], s) + np.outer(np.sin(a) * r[i][1], w))
    V = np.concatenate(V)
    for i in range(N if closed else N - 1):
        for j in range(seg): k = (j + 1) % seg; F.append((i * seg + j, (i + 1) % N * seg + j, (i + 1) % N * seg + k, i * seg + k)); M.append(mat)
    if not closed:
        for e, i, q in ((0, 0, ends[0]), (1, N - 1, ends[1])):
            o = -t[0] if e == 0 else t[-1]; R = [i * seg + j for j in range(seg)]; R = R if e == 0 else R[::-1]
            if q == 'f': F.append(tuple(R)); M.append(mat)
            if q in 'rp': V = np.vstack([V, pts[i] + o * r[i].min() * (.7 if q == 'r' else 2.2)]); F += [(R[j], R[(j + 1) % seg], len(V) - 1) for j in range(seg)]; M += [mat] * seg
            if q == 'h' and LESS[0]: F.append(tuple(R)); M.append(inside)
            elif q == 'h':
                k = len(V); c = pts[i]; V = np.vstack([V, c + (V[R] - c) * .74, c + (V[R] - c) * .7 - o * r[i].max() * .9]); F += [(R[j], R[(j + 1) % seg], k + (j + 1) % seg, k + j) for j in range(seg)] + [(k + j, k + (j + 1) % seg, k + seg + (j + 1) % seg, k + seg + j) for j in range(seg)] + [tuple(k + seg + j for j in range(seg))]; M += [mat] * seg + [inside] * (seg + 1)
    return P(V, F, M, sharp if 'h' not in ends else 50)
def facing(p, d):
    """Turns an open piece so that it is seen from direction d."""
    a, b, c = p.V[list(p.T[0])]; return p if np.cross(b - a, c - a) @ A(d) > 0 else P(p.V, [t[::-1] for t in p.T], p.M, p.sharp, p.N, p.C)
def rod(a, b, r, mat, seg=6, r2=None, ends='ff'): return tube([a, b], [r, r if r2 is None else r2], mat, seg, ends=ends)
def ring(R, r, mat, seg=16, sec=6, axis='y'): a = np.arange(seg) * TAU / seg; p = tube(np.stack([np.sin(a) * R, 0 * a, np.cos(a) * R], 1), r, mat, sec, up=(0, 1, 0), closed=True, sharp=80); return p if axis == 'y' else p.at(rz=-90) if axis == 'x' else p.at(rx=90)
def ball(rx, ry, rz, mat, seg=10, rings=6, part=1.): return lathe([(math.sin(math.pi * part * i / rings), math.cos(math.pi * part * i / rings)) for i in range(rings, -1, -1)], mat, seg, 80).at(k=(rx, ry, rz))
def sweep(path, sec, mat, n=None, up=(0, 1, 0), closed=False, sharp=40, ends=True, k=None):
    """A bar with the section sec [(out, up) ...] (from below, round the outside, to the top) along a path that runs from the left side round to the right. k: size along the way."""
    if LESS[0]: n = n and less(n, .5, 4); sec = [sec[0], *thin(sec, .016, False)[1:-1], sec[-1]]
    q = np.asarray(path, float); q = curve(q, n) if n else q; N = len(q); t = unit(np.roll(q, -1, 0) - np.roll(q, 1, 0) if closed else np.gradient(q, axis=0)); u = A(up); o = unit(np.cross(t, u)); s = A(sec); m = len(s); k = np.ones(N) if k is None else np.interp(np.linspace(0, 1, N), np.linspace(0, 1, len(k)), k)
    V = np.concatenate([q[i] + (np.outer(s[:, 0], o[i]) + np.outer(s[:, 1], u)) * k[i] for i in range(N)]); F = [(i * m + j, i * m + j + 1, (i + 1) % N * m + j + 1, (i + 1) % N * m + j) for i in range(N if closed else N - 1) for j in range(m - 1)]
    if ends and not closed: F += [tuple(range(m))[::-1], tuple((N - 1) * m + j for j in range(m))]
    f = F[len(F) // 2 if not ends else (N // 2) * (m - 1) + m // 2 - 1]; p = P(V, F, mat, sharp); g = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); return p if g @ (V[f[0]] - V.mean(0)) > 0 else P(V, [f[::-1] for f in F], mat, sharp)
def pill(out, view, h, mat, r=.3, side=None):
    """A raised lamp or plate with a sloped edge, flat (z = 0) at the back, front to +z: (x, y)."""
    q = A(out); q = q if area(q) > 0 else q[::-1]
    if LESS[0]:
        if area(q) < .0025: return P([], [], mat)
        q = thin(q, .012); n = len(q); p = P(np.column_stack([q, np.full(n, h)]), [tuple(range(n))], mat, 30); return p if view == 'front' else p.at(ry=180)
    n = len(q); e = grow(q, -h * r); V = np.concatenate([np.column_stack([q, np.zeros(n)]), np.column_stack([q, np.full(n, h * .6)]), np.column_stack([e, np.full(n, h)])]); F = [(i + j * n, (i + 1) % n + j * n, (i + 1) % n + (j + 1) * n, i + (j + 1) * n) for j in range(2) for i in range(n)] + [tuple(range(2 * n, 3 * n))]
    p = P(V, F, [side or mat] * n + [mat] * (n + 1), 50); return p if view == 'front' else p.at(ry=180)
def slab(out, th, mat, side='x', b=0., seg=1, taper=None):
    """An outline made thick, middle at 0. side x: outline is (z, y); y: (x, z); z: (x, y)."""
    if LESS[0]: out = thin(out, .015); b = 0
    q = A(out); n = len(q); ar = sum(q[i][0] * q[(i + 1) % n][1] - q[(i + 1) % n][0] * q[i][1] for i in range(n)); q = q if ar > 0 else q[::-1]; T = lambda P2, w: np.column_stack([P2, np.full(n, w)]); q2 = q if taper is None else (q - q.mean(0)) * taper + q.mean(0)
    V = np.concatenate([T(q, -th / 2), T(q2, th / 2)]); F = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    V = {'x': np.column_stack([V[:, 2], V[:, 1], V[:, 0]]), 'y': np.column_stack([V[:, 0], V[:, 2], V[:, 1]]), 'z': V}[side]; F = F if side == 'z' else [f[::-1] for f in F]
    p = P(V, F, mat, 30); return bevel(p, b, seg) if b else p


# ---------------------------------------------------------------- outlines (flat points)
def soft(pts, n=6, closed=True):
    """A soft line through points; a point with a third number 1 stays a sharp corner."""
    K = [(A(p[:2]), len(p) > 2 and p[2]) for p in pts]; N = len(K); o = []
    for i in range(N if closed else N - 1):
        b, c = K[i], K[(i + 1) % N]; a = K[i - 1][0] if (closed or i) and not b[1] else 2 * b[0] - c[0]; d = K[(i + 2) % N][0] if (closed or i + 2 < N) and not c[1] else 2 * c[0] - b[0]
        for k in range(n): u = k / n; o.append(.5 * (2 * b[0] + (c[0] - a) * u + (2 * a - 5 * b[0] + 4 * c[0] - d) * u * u + (3 * b[0] - a - 3 * c[0] + d) * u ** 3))
    return np.array(o if closed else o + [K[-1][0]])
def rounded(pts, r, k=3):
    """A polygon with round corners. r: one number or one per corner."""
    q = A([p[:2] for p in pts]); n = len(q); r = [r] * n if np.ndim(r) == 0 else r; o = []
    for i in range(n):
        a, b, c = q[i - 1], q[i], q[(i + 1) % n]; L = min(r[i], .48 * np.linalg.norm(a - b), .48 * np.linalg.norm(c - b)); s, e = b + unit(a - b) * L, b + unit(c - b) * L
        o += [b] if L < 1e-5 else [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, k + 1)]
    return np.array(o)
def circle(c, r, n=14, r2=None): a = np.arange(n) * TAU / n; return np.stack([c[0] + np.cos(a) * r, c[1] + np.sin(a) * (r2 or r)], 1)
def area(q): return .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])
def grow(q, d, clean=False):
    """Moves an outline outwards (d < 0: inwards). clean: leaves out what is too narrow for that."""
    if clean: o = grow(q, d); return o[abs(away(o, A(q))) > abs(d) * .85]
    q = A(q); s = 1 if area(q) > 0 else -1; e = unit(np.roll(q, -1, 0) - q); n = np.stack([e[:, 1], -e[:, 0]], 1) * s; m = unit(n + np.roll(n, 1, 0)); return q + m * (d / np.maximum(.5, (m * n).sum(1)))[:, None]
def dense(q, step, closed=True):
    """More points, so that the line can follow a curved skin."""
    q = A(q); o = []
    for i in range(len(q) if closed else len(q) - 1): a, b = q[i], q[(i + 1) % len(q)]; k = max(1, math.ceil(np.linalg.norm(b - a) / step - 1e-6)); o += [a + (b - a) * t / k for t in range(k)]
    return np.array(o if closed else o + [q[-1]])
def inside(q, out):
    """Even-odd test."""
    x, y = q[:, 0][:, None], q[:, 1][:, None]; a, b = out, np.roll(out, -1, 0); c = (a[:, 1] > y) != (b[:, 1] > y); with_ = (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / np.where(b[:, 1] == a[:, 1], 1e-9, b[:, 1] - a[:, 1]) + a[:, 0]; return ((c & (x < with_)).sum(1) % 2) == 1
def away(q, out):
    """Distance to an outline, negative inside."""
    a, b = out, np.roll(out, -1, 0); d = b - a; t = np.clip(((q[:, None] - a) * d).sum(2) / ((d * d).sum(1) + 1e-12), 0, 1); m = np.linalg.norm(q[:, None] - (a + d * t[..., None]), axis=2).min(1); return np.where(inside(q, out), -m, m)


# ---------------------------------------------------------------- the body
def spline(x, Y, q):
    """Soft curve through the rows of Y; slopes from the neighbours."""
    x, Y, q = np.asarray(x, float), np.asarray(Y, float), np.asarray(q, float); h = np.diff(x)[:, None]; d = np.diff(Y, axis=0) / h; m = np.zeros_like(Y); m[1:-1] = (d[:-1] * h[1:] + d[1:] * h[:-1]) / (h[1:] + h[:-1]); m[0], m[-1] = d[0], d[-1]
    m[1:-1] = np.where(d[:-1] * d[1:] <= 0, m[1:-1] * .35, m[1:-1])      # little overshoot at the highest and lowest places
    i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, len(x) - 2); H = (x[i + 1] - x[i])[:, None]; t = ((q - x[i])[:, None]) / H; return Y[i] * (2 * t ** 3 - 3 * t ** 2 + 1) + m[i] * H * (t ** 3 - 2 * t ** 2 + t) + Y[i + 1] * (3 * t ** 2 - 2 * t ** 3) + m[i + 1] * H * (t ** 3 - t ** 2)
VIEW = {'side': (lambda q: np.column_stack([np.full(len(q), 3.), q[:, 1], q[:, 0]]), A(-1, 0, 0), lambda V: V[:, [2, 1]]), 'right': (lambda q: np.column_stack([np.full(len(q), -3.), q[:, 1], q[:, 0]]), A(1, 0, 0), lambda V: V[:, [2, 1]]),
        'top': (lambda q: np.column_stack([q[:, 0], np.full(len(q), 3.), q[:, 1]]), A(0, -1, 0), lambda V: V[:, [0, 2]]), 'back': (lambda q: np.column_stack([q[:, 0], q[:, 1], np.full(len(q), -3.)]), A(0, 0, 1), lambda V: V[:, [0, 1]]), 'front': (lambda q: np.column_stack([q[:, 0], q[:, 1], np.full(len(q), 3.)]), A(0, 0, -1), lambda V: V[:, [0, 1]])}
class Shell:
    """st: [(z, [(x, y, r[, dz]) ...])], back to front: the left half of a cross-section from the middle of the bottom to the middle of the top, r = how round that corner is, dz moves it along the car.
    ends: how round the edge to the flat back and front end is. deform(V) -> V shapes the dense skin (flares, scoops). crown: how much straight pieces bulge."""
    def __init__(s, st, nz=120, k=5, e=3, crown=.02, ends=(.03, .03), deform=None, fair=(3, 1), full=False):
        z = A([q[0] for q in st]); C = A([[(*p, 0)[:4] if len(p) == 3 else p for p in q[1]] for q in st]); m = C.shape[1]; Z = np.linspace(z[0], z[-1], nz); Q = spline(z, C.reshape(len(z), -1), Z).reshape(nz, m, 4); rows = []
        for i in range(nz):
            c = np.column_stack([np.maximum(Q[i, :, 0], 0), Q[i, :, 1], Z[i] + Q[i, :, 3]]); d = np.diff(c, axis=0); L = np.linalg.norm(d, axis=1) + 1e-9; u = d / L[:, None]; o = [c[:1]]; last = c[0]
            for j in range(1, m):
                if j < m - 1: r = max(1e-4, min(Q[i, j, 2], .5 * L[j - 1], .5 * L[j])); a, b = c[j] - u[j - 1] * r, c[j] + u[j] * r
                else: a = b = c[j]
                t = np.linspace(0, 1, e + 2)[1:-1, None]; n = A(u[j - 1][1], -u[j - 1][0], 0); o.append(last + (a - last) * t + n * crown * np.linalg.norm(a - last) * 4 * t * (1 - t) * (1 < j < m - 1))
                if j < m - 1: t = np.linspace(0, 1, k + 1)[:, None]; o.append((1 - t) ** 2 * a + 2 * t * (1 - t) * c[j] + t * t * b)
                else: o.append(c[-1:])
                last = b
            rows.append(np.concatenate(o))
        R = np.array(rows)
        for _ in range(fair[0]): R[1:-1] = R[1:-1] * .5 + (R[:-2] + R[2:]) * .25
        for _ in range(fair[1]): R[:, 1:-1] = R[:, 1:-1] * .5 + (R[:, :-2] + R[:, 2:]) * .25
        def cap(row, r, way):
            # points may lie on top of each other where two round corners meet
            new = np.r_[True, np.linalg.norm(np.diff(row[:, :2], axis=0), axis=1) > 1e-4]; d = np.gradient(row[new, :2], axis=0)[np.cumsum(new) - 1]; n = unit(np.column_stack([d[:, 1], -d[:, 0]])); n[0], n[-1] = (0, -1), (0, 1); o = []
            for a in np.linspace(0, math.pi / 2, 5)[1:]: q = row.copy(); q[:, :2] -= n * r * (1 - math.cos(a)); q[:, 0] = np.maximum(q[:, 0], 0); q[:, 2] += way * r * math.sin(a); o.append(q)
            for f in (.96, .92, .88, .84, .78, .72, .64, .56, .48, .4, .32, .24, .16, .08, 0): c = A(0, (o[3][0, 1] + o[3][-1, 1]) / 2, (o[3][0, 2] + o[3][-1, 2]) / 2); o.append(c + (o[3] - c) * f)
            return o
        R = np.array(cap(R[0], ends[0], -1)[::-1] + list(R) + cap(R[-1], ends[1], 1)); nr, nu = R.shape[:2]; V = R.reshape(-1, 3); idx = lambda i, j: i * nu + j
        T = np.array([t for i in range(nr - 1) for j in range(nu - 1) for t in ((idx(i, j), idx(i, j + 1), idx(i + 1, j + 1)), (idx(i, j), idx(i + 1, j + 1), idx(i + 1, j)))]); V[:, 0][np.tile(np.arange(nu), nr) % (nu - 1) == 0] = 0
        if deform: mid = V[:, 0] < 1e-6; V = np.asarray(deform(V.copy()), float); V[mid, 0] = 0
        # the same point in the same place counts once (the ends run together in the middle)
        K, inv = np.unique(np.round(V, 6), axis=0, return_inverse=True); T = inv.reshape(-1)[T]; V = K; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = T[:, ::-1] if s._vol(V, T) < 0 else T
        s.V, s.T, s.N = V, T, s._normals(V, T); s._tree()
    @staticmethod
    def _vol(V, T): return np.einsum('ij,ij->i', V[T[:, 0]] - A(0, .3, 0), np.cross(V[T[:, 1]], V[T[:, 2]])).sum()
    @staticmethod
    def _normals(V, T):
        n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
        for i in range(3): np.add.at(N, T[:, i], n)
        N[V[:, 0] < 1e-6, 0] = 0; return unit(N)
    def _tree(s): V = np.vstack([s.V, s.V * A(-1, 1, 1)]); N = np.vstack([s.N, s.N * A(-1, 1, 1)]); T = np.vstack([s.T, s.T[:, ::-1] + len(s.V)]); s.full = (V, N, T); s.tree = BVHTree.FromPolygons(V.tolist(), T.tolist())
    def _n(s, p, t): V, N, T = s.full; a, b, c = V[T[t]]; v0, v1, v2 = b - a, c - a, p - a; d = v0 @ v0 * (v1 @ v1) - (v0 @ v1) ** 2 + 1e-18; v = (v1 @ v1 * (v2 @ v0) - v0 @ v1 * (v2 @ v1)) / d; w = (v0 @ v0 * (v2 @ v1) - v0 @ v1 * (v2 @ v0)) / d; w = np.clip(A(1 - v - w, v, w), 0, 1); return unit(w @ N[T[t]])
    def hit(s, q, view='side'):
        """Points and normals of the skin where flat points meet it."""
        q = np.asarray(q, float).reshape(-1, 2); O, d = VIEW[view][0](q), VIEW[view][1]; Ps, Ns = [], []; last = None
        for o in O:
            p, _, t, _ = s.tree.ray_cast(Vector(o), Vector(d))
            if p is None: g = o * (1 - abs(d)) + (last if last is not None else A(0, .4, 0)) * abs(d); p, _, t, _ = s.tree.find_nearest(Vector(g))
            p = A(p[:]); last = p; Ps.append(p); Ns.append(s._n(p, t))
        return np.array(Ps), np.array(Ns)
    def near(s, V): o = [s.tree.find_nearest(Vector(v)) for v in V]; return np.array([p[0][:] for p in o]), np.array([s._n(A(p[0][:]), p[2]) for p in o])
    # ---- holes
    def cut(s, f):
        """Takes away what lies where f(V) < 0."""
        g = np.asarray(f(s.V), float); g = np.where(abs(g) < 1e-7, 1e-7, g); V, N, T, new = list(s.V), list(s.N), [], {}
        def cross(a, b):
            k = (min(a, b), max(a, b))
            if k not in new: t = g[a] / (g[a] - g[b]); new[k] = len(V); V.append(s.V[a] + (s.V[b] - s.V[a]) * t); N.append(unit(s.N[a] + (s.N[b] - s.N[a]) * t))
            return new[k]
        on = g > 0
        for t in s.T:
            k = on[t]; c = k.sum()
            if c == 3: T.append(tuple(t))
            elif c: i = int(np.argmax(k)) if c == 1 else int(np.argmin(k)); a, b, d = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; p, q = cross(a, b), cross(a, d); T += [(a, p, q)] if c == 1 else [(p, b, d), (p, d, q)]
        s.V, s.N, s.T = np.array(V), np.array(N), np.array(T); u, inv = np.unique(s.T, return_inverse=True); s.V, s.N, s.T = s.V[u], s.N[u], inv.reshape(-1, 3)
    def hole(s, out, view='side', d=0.):
        """Cuts an outline through the skin on the side one looks at."""
        if LESS[0]: return
        out = A(out) if not d else grow(out, d); way = -VIEW[view][1]; z = s.hit(np.vstack([(dense(out, .15) - out.mean(0)) * k + out.mean(0) for k in (1, .7, .4, 0)]), view)[0] @ way; s.cut(lambda V: np.where((s.N @ way > .05) & (V @ way > z.min() - .09) & (V @ way < z.max() + .09), away(VIEW[view][2](V), out), 1.))      # only the skin one looks at, not what lies far behind it
    # ---- what the game gets
    def over(s, p, gap=.0022):
        """Lifts a print where the thinned skin (low) would stick out through it."""
        T = np.array(p.T); p.V = p.V.copy(); B = A([(1 / 3, 1 / 3, 1 / 3), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (.7, .15, .15), (.15, .7, .15), (.15, .15, .7), (1, 0, 0), (0, 1, 0), (0, 0, 1)])
        for _ in range(3):
            up = np.zeros(len(p.V))
            for t in T:
                for w in B:
                    n = unit(w @ p.N[t]); c = w @ p.V[t]; h, _, _, d = s.thin.ray_cast(Vector(c + n * .05), Vector(-n), .05 + gap)
                    if h is not None: up[t[w > 0]] = np.maximum(up[t[w > 0]], min(.012, gap + .05 - d))
            if not up.any(): break
            p.V += p.N * up[:, None]
    def low(s, n, mat=PAINT, mirrored=True, C=None):
        """The skin with about n triangles for both sides together."""
        if LESS[0]: n *= .20
        me = bpy.data.meshes.new('t'); me.from_pydata(s.V.tolist(), [], s.T.tolist()); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, n / 2 / len(s.T)); m.use_collapse_triangulate = True
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = A([v.co[:] for v in e.vertices]); T = [tuple(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        V[V[:, 0] < .0035, 0] = 0; _, N = s.near(V); s.thin = BVHTree.FromPolygons(np.vstack([V, V * A(-1, 1, 1)]).tolist(), T + [tuple(i + len(V) for i in t[::-1]) for t in T]); p = P(V, T, mat, N=N); p = p.paint(C) if C else p; return [p, p.mirror()] if mirrored else [p]
    def print(s, out, view, mat, lift=.006, step=.12, holes=(), C=None, heart=None, HC=None, HM=None):
        """A flat shape laid onto the skin. C(flat points) -> linear colours. heart: an outline inside with its own colours HC (and material HM), in the same layer."""
        if LESS[0]: lift = lift * 2 + .006; step = max(step, .2); out = thin(out, .022); heart = None if heart is None else thin(heart, .024); holes = [thin(q, .011) for q in holes]
        L = [dense(q, step) for q in [out, *holes, *([heart] if heart is not None else [])]]; q = np.concatenate(L); E, k = [], 0
        for l in L: E += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]; k += len(l)
        lo, hi = q.min(0), q.max(0); g = A([(x + (j % 2) * step / 2, y) for j, y in enumerate(np.arange(lo[1] + step / 2, hi[1], step * .87)) for x in np.arange(lo[0] + step / 4, hi[0], step)] or [(1e3, 1e3)]); g = g[inside(g, L[0]) & np.all([abs(away(g, l)) > step * .35 for l in L], axis=0)]
        v, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in np.vstack([q, g])], E, [], 0, 1e-6); v = A([p[:] for p in v]); c = A([v[list(t)].mean(0) for t in f]); ok = inside(c, L[0])
        for l in L[1:1 + len(holes)]: ok &= ~inside(c, l)
        core = inside(c, L[-1]) & ok if heart is not None else np.zeros(len(c), bool); Pp, N = s.hit(v, view); o = []
        for want, col, m in ((ok & ~core, C, mat), (core, HC, HM or mat)):
            F = []
            for t, k in zip(f, want):
                # a triangle that falls from a fender onto something far behind it is not wanted
                if k and max(np.linalg.norm(Pp[t[i]] - Pp[t[i - 1]]) - 2.2 * np.linalg.norm(v[t[i]] - v[t[i - 1]]) for i in range(3)) < .05: n = np.cross(Pp[t[1]] - Pp[t[0]], Pp[t[2]] - Pp[t[0]]); F.append(tuple(t) if n @ N[t[0]] > 0 else tuple(t[::-1]))
            if F: u, inv = np.unique(np.array(F), return_inverse=True); o.append(P(Pp[u] + N[u] * lift, inv.reshape(-1, 3), m, N=N[u], C=None if col is None else np.asarray(col(v[u]), float)))
        for p in o: p.skin = s
        return o
    def mount(s, ps, q, view, lift=0., turn=0., normal=1.):
        """Sets parts that look along +z onto the skin. normal: how far they follow its slope (0: they keep looking straight on)."""
        p, n = s.hit([q], view); n = unit(n[0] * normal - VIEW[view][1] * (1 - normal)); up = A(0, 1, 0) if abs(n[1]) < .8 else A(0, 0, 1); x = unit(np.cross(up, n)); R = np.stack([x, np.cross(n, x), n]); return each(ps, lambda g: g.at(rz=turn).tf(lambda V: V @ R + p[0] + n * lift))
    def sit(s, ps, q, view='back', deep=0.):
        """Moves parts along the line of sight only, until they stand on a pane that lies deep below the skin at q (the simple version has no deep panes)."""
        a = int(np.argmax(abs(VIEW[view][1]))); d = VIEW[view][1] * (-.005 if LESS[0] else deep) + s.hit([q], view)[0][0] * abs(VIEW[view][1]); return each(ps, lambda g: g.at(*d))
    def line(s, path, view, w, mat=SEAM, h=0., lift=.003, step=.1, closed=False):
        """A seam (h = 0) or a raised moulding along a flat line."""
        if LESS[0] and np.max(w) < .02: return P([], [], mat)
        q = dense(path, step, closed); p, N = s.hit(q, view); t = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0) if closed else np.gradient(p, axis=0)); b = unit(np.cross(N, t)); n = len(p); w = np.asarray(w, float) * np.ones(n); w = w[:, None] / 2
        R = [p - b * w + N * lift, p + b * w + N * lift] if not h else [p - b * w - N * .002, p + N * h, p + b * w - N * .002]; k = len(R); V = np.concatenate(R); F = [(i + j * n, (i + 1) % n + j * n, (i + 1) % n + (j + 1) * n, i + (j + 1) * n) for j in range(k - 1) for i in range(n if closed else n - 1)]
        p = P(V, F, mat, 80, N=np.concatenate([N] * 2) if not h else np.concatenate([unit(N * .4 - b), N, unit(N * .4 + b)])); p.skin = None if h else s; return p
    def window(s, out, view='side', depth=.016, fill=GLASS, wall=PAINT, trim=None, w=.012, h=.005, step=.16, far=.004):
        """A pane that sits deeper than the skin, with its rounded edge; cuts the hole itself. trim: the edge is a raised moulding of that material."""
        if LESS[0]: return s.print(out, view, fill, far, step * 1.6)
        q = dense(out, step); s.hole(q, view); p, N = s.hit(q, view); o, M = s.hit(grow(q, w), view); n = len(q); O = unit(o - p); R = [o + M * (.0005 if trim else .0015), p + N * (h if trim else .0015), p - N * depth - O * .003]; V = np.concatenate(R); F = [(i + j * n, (i + 1) % n + j * n, (i + 1) % n + (j + 1) * n, i + (j + 1) * n) for j in range(2) for i in range(n)]; c = np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])
        a = P(V, F if c @ N[0] > 0 else [f[::-1] for f in F], trim or wall, 80, N=np.concatenate([unit(M + O * .9) if trim else M, unit(N - O * .4), unit(-O + N * .15)])); b = s.print(out, view, fill, -depth, step)
        for q in b: q.skin = None                 # a pane lies behind the skin on purpose
        return [a, b]
    def arch(s, zc, yc, R, xin, lip=PAINT, deep=.035, seg=15, liner=DARK, low=None):
        """Wheel arch: cuts the hole, gives it a turned-in edge and a dark tub behind it. R may be (along z, up)."""
        seg = less(seg, .6, 6)
        Rz, Ry = R if np.ndim(R) else (R, R); s.cut(lambda V: np.maximum((np.hypot((V[:, 2] - zc) / Rz, (V[:, 1] - yc) / Ry) - 1) * Ry, np.maximum(xin - V[:, 0], (s.N[:, 1] - .8) * .1))); o = []; yb = (low if low is not None else s.full[0][:, 1].min()) + .012; a0 = math.asin(max(-1, min(1, (yb - yc) / Ry))); a = np.linspace(a0, math.pi - a0, seg + 1)
        q = np.stack([zc + np.cos(a) * Rz, yc + np.sin(a) * Ry], 1); c = A(zc, yc); p, N = s.hit(q, 'side'); g, M = s.hit(c + (q - c) * 1.03, 'side'); n = len(q); out = A(0, 1, 0) * np.sin(a)[:, None] + A(0, 0, 1) * np.cos(a)[:, None]
        r = [g + M * .001, p + A(.002, 0, 0), p - A(deep, 0, 0) - out * .002]; V = np.concatenate(r); F = [(i + j * n, i + (j + 1) * n, i + 1 + (j + 1) * n, i + 1 + j * n) for j in range(2) for i in range(n - 1)]; o.append(P(V, F, lip, 80, N=np.concatenate([M, unit(N - out), -out])))
        if LESS[0]: o = []; deep = 0
        t = p - A(deep, 0, 0) - out * .002; e = t.copy(); e[:, 0] = xin; V = np.concatenate([t, e, A([(xin, yc, zc)])]); o.append(P(V, [(i, i + n, i + 1 + n, i + 1) for i in range(n - 1)] + [(i + n, 2 * n, i + 1 + n) for i in range(n - 1)], liner, 50)); return o


# ---------------------------------------------------------------- wheels (middle at 0, outside to +x)
def wheel(r, w, rim='chrome:b9c0c8', face=DARK, spokes=5, style='bar', lip=CHROME, hub=None, seg=22, bore=.66, dish=.30, tyre=RUBBER, wall=None, cap=None, back=False):
    """style: bar (straight spokes), fork (split spokes), wire (many thin ones), disc (smooth cover), gear (holes). rim: the thin coloured ring, wall: a ring on the tyre's side, back: a hollow inner side (for free wheels)."""
    if LESS[0]:
        h, b, hub, n = w / 2, r * bore, hub or rim, 22; o = [lathe([(0, -h, DARK), (r, -h + .02, tyre), (r, h - .05), (r * .9, h, wall or tyre), (b + r * .06, h, lip), (b - r * .05, h - .008, CHROME if style == 'disc' else face), (0, h - (-.02 if style == 'disc' else .012))], tyre, n, 50, 'x')]; k = min(spokes, 6)
        for i in range(k if style != 'disc' else 0): a = rot(rx=i * 360 / k); o.append(P(A([(h - .004, r * .03, -r * .07), (h - .002, b * .93, -r * .07), (h - .002, b * .93, r * .07), (h - .004, r * .03, r * .07)]) @ a.T, [(0, 1, 2, 3)], rim, 30))
        return o
    h, b = w / 2, r * bore; d = h - w * dish; hub = hub or rim
    o = [lathe([*([(0, -h + .035, DARK), (r * .58, -h + .035, tyre), (r * .62, -h + .004)] if back else [(0, -h + .018, tyre)]), (r * .95, -h + .008), (r, -h + .050), (r, h - .055), (r * .972, h - .018), (r * .91, h - .002), *([(r * .90, h - .001, wall), (r * .80, h + .001, tyre)] if wall else []), (b + r * .03, h - .006, rim), (b - r * .01, h - .002, lip), (b - r * .07, h - .012, face), (b - r * .09, d), (0, d)], tyre, seg, 50, 'x')]; f = h - .016; Ri = b - r * .05; rh = r * .17
    def bar(a, w0, w1, x0, x1, th, r0=rh * .6, r1=Ri, m=rim, skew=0.):
        """A spoke: wide face to the outside and sloped flanks, open behind."""
        V = [A(x, u, v) for x, u, v in ((x0, r0, -w0), (x1, r1, -w1 + skew), (x1, r1, w1 + skew), (x0, r0, w0), (x0 - th, r0, -w0 * 1.5), (x1 - th, r1, -w1 * 1.5 + skew), (x1 - th, r1, w1 * 1.5 + skew), (x0 - th, r0, w0 * 1.5))]; return P(V, [(0, 1, 2, 3), (0, 4, 5, 1), (3, 2, 6, 7)], m, 30).at(rx=a)
    for i in range(spokes if style not in ('disc',) else 0):
        a = i * 360 / spokes
        if style == 'bar': o.append(bar(a, r * .075, r * .060, f - .018, f, .02))
        elif style == 'fork': o += [bar(a, r * .035, r * .030, f - .018, f, .018, skew=k * r * .135) for k in (-1, 1)]
        elif style == 'wire': o += [bar(a, r * .016, r * .016, f - .005, f - .02, .01, skew=k * r * .09) for k in (-1, 1)]
        elif style == 'blade': o.append(bar(a, r * .05, r * .12, f - .018, f, .02, skew=r * .12))
    if style == 'disc': o.append(lathe([(Ri + .004, d + .01), (Ri, f - .002), (Ri * .80, f + .014), (Ri * .45, f + .010), (Ri * .30, f + .024), (0, f + .034)], cap or CHROME, seg, 40, 'x'))
    else: o.append(lathe([(rh, d), (rh, f - .008), (rh * .76, f + .006, cap or CHROME), (rh * .46, f + .006, hub), (0, f + .018)], hub, 8, 40, 'x'))
    return o


# ---------------------------------------------------------------- engine parts
def fluted(w, h, l, mat, ribs=7, deep=.012, ends=0, taper=1., top=False):
    """A cast case with upright ribs on its long sides (ends: and that many on the short ones). Stands on y = 0, open below."""
    if LESS[0]: p = box(w, h, l, mat, 0, taper=(taper, taper)).at(0, h / 2, 0); return P(p.V, [f for f in p.T if abs(np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]])[1]) < 1e-6 or top and p.V[f[0]][1] > h / 2], mat, 30)
    q, M = [], []; X, Z = w / 2, l / 2
    def side(a, c, n, out):
        for i in range(n): q.extend(a + (c - a) * (i + t) / n - out * deep * k for t, k in ((.14, 0), (.56, 0), (.68, 1), (1.02, 1))); M.extend([SILVER, mat, DARK, mat])
    for a, c, n, out in ((A(X, Z), A(X, -Z), ribs, A(1, 0)), (A(X - deep, -Z), A(deep - X, -Z), ends, A(0, -1)), (A(-X, -Z), A(-X, Z), ribs, A(-1, 0)), (A(deep - X, Z), A(X - deep, Z), ends, A(0, 1))): side(a, c, n, out) if n else (q.extend([a, c]), M.extend([mat, mat]))
    q = np.array(q); n = len(q); V = np.concatenate([np.column_stack([q[:, 0] * k, np.full(n, y), q[:, 1] * k]) for k, y in ((1, 0), (taper, h))]); return P(V, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + ([tuple(range(n, 2 * n))] if top else []), M + [mat] * top, 32)
def rocker(l, mat=CHROME, w=.075, h=.05, fins=3, fin=SILVER):
    """Valve cover, lying along z, stands on y = 0, with fins and bolts."""
    if LESS[0]: return [box(w, h, l, mat, 0).at(0, h / 2, 0)]
    o = [box(w, h, l, mat, .012).at(0, h / 2, 0)]; o += [box(w * .11, .010, l * .86, fin, 0).at((i - (fins - 1) / 2) * w * .24, h + .003, 0) for i in range(fins)]; return o
def headers(at0, at1, n, r=.02, drop=.06, out=.08, mat=CHROME, seg=6, k=5, turn=None):
    """n pipes from a line of holes at0..at1 (on the engine), out, down and back into a line of ends."""
    o = []
    for i in range(n): t = i / max(1, n - 1); a = A(at0[0]) + (A(at0[1]) - A(at0[0])) * t; c = A(at1[0]) + (A(at1[1]) - A(at1[0])) * t; o.append(tube([a, a + A(out * .7, .012, 0), c + A(-out * .05, drop * .7, .02), c], r, mat, seg, k, ends='of'))
    return o
def pulley(r, w, mat=CHROME, seg=10): return lathe([(r, 0), (r * .96, w), (r * .6, w, DARK), (r * .55, w * .7), (r * .25, w * .7, mat), (0, w * 1.2)], mat, seg, 40, 'z')
def belt(a, ra, b, rb, w, mat=DARK, seg=7):
    """Around two pulleys in the xy plane, w along z from z = 0."""
    a, b = A(a), A(b); d = unit(b - a); n = A(-d[1], d[0]); q = [a + (n * math.cos(t) - d * math.sin(t)) * ra for t in np.linspace(0, math.pi, seg)] + [b + (-n * math.cos(t) + d * math.sin(t)) * rb for t in np.linspace(0, math.pi, seg)]; q = np.array(q); m = len(q); V = np.vstack([np.column_stack([q, np.zeros(m)]), np.column_stack([q, np.full(m, w)])]); F = [(i, (i + 1) % m, (i + 1) % m + m, i + m) for i in range(m)]; p = P([], [], mat) if LESS[0] else P(V, F, mat, 50); g = np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]]); return p if LESS[0] or g[:2] @ (q[0] - a) > 0 else P(V, [f[::-1] for f in F], mat, 50)
def stack(r, h, mat=CHROME, seg=10): """An open trumpet on a carburettor."""; return lathe([(r * .62, 0), (r * .60, h * .36, SILVER), (r * .78, h * .88), (r, h, SILVER), (r * .90, h * 1.04, DARK), (r * .5, h * .8), (0, h * .7)], mat, seg, 50)
def spring(a, b, R, r, turns, mat=CHROME, per=8): a, b = A(a), A(b); d = unit(b - a); u = unit(np.cross(d, A(0, 0, 1) if abs(d[2]) < .9 else A(1, 0, 0))); v = np.cross(d, u); t = np.linspace(0, 1, int(turns * per) + 1); return tube(a + np.outer(t, b - a) + np.outer(np.cos(t * turns * TAU) * R, u) + np.outer(np.sin(t * turns * TAU) * R, v), r, mat, 4, up=d, sharp=80)
def filter_(r, h, mat=CHROME, side='gloss:e8e2d0', seg=14): """Round air filter with a wing nut."""; return [lathe([(r * .9, 0), (r, h * .12, side), (r * .96, h * .20), (r * .96, h * .74, mat), (r, h * .82), (r * .94, h), (r * .2, h * 1.06), (0, h * 1.10)], mat, seg, 50), *fine(lathe([(r * .12, h), (r * .12, h * 1.5), (0, h * 1.6)], CHROME, 6))]
def mill(w, l, h, top='stacks', ribs=5, n=4, r=.026, tall=.10, case='metal:e6e9ed', hat='gloss:e8341c', covers=CHROME, belt_=True):
    """A V engine standing on y = 0, middle at x = z = 0. Gives (what stands still, what shakes), the second with its foot at the same 0. top: stacks (2 x n open trumpets), filter, carbs, scoop."""
    if LESS[0]: n = max(1, n // 2); r *= 1.3
    still = [box(w * .8, h * .5, l * .96, STEEL, 0).at(0, h * .25, 0), both(at(rocker(l, covers, w * .36, h * .26, 2), w * .50, h * .34, 0, rz=-30))]; y = h * .50; c = h * .42; o = [fluted(w * .88, c, l * .92, case, ribs, w * .05, ends=3).at(0, y, 0), box(w * .96, h * .08, l, SILVER, .005).at(0, y + c + h * .03, 0)]; y += c + h * .07
    if top == 'stacks': o += [stack(r, tall, seg=8).at(x, y - .004, (i - (n - 1) / 2) * l * .92 / n, rz=-k * 9) for k in (-1, 1) for x in (k * w * .24,) for i in range(n)]
    elif top == 'filter': o += at(filter_(r, tall), 0, y, 0)
    elif top == 'carbs': o += [lathe([(r * .9, 0), (r * .9, tall * .5), (r, tall * .55), (r, tall * .9), (r * .8, tall, DARK), (0, tall * .9)], CHROME, 8).at(0, y, (i - (n - 1) / 2) * l * .9 / n) for i in range(n)]
    elif top == 'scoop': k = slab(rounded([(-l * .46, 0), (l * .46, 0), (l * .56, tall * .85), (l * .44, tall), (-l * .10, tall * .9), (-l * .46, tall * .3)], [0, 0, 0, .02, .06, .03], 2), w * .86, CHROME, 'x', .008); m = pill(rounded([(-w * .33, tall * .16), (w * .33, tall * .16), (w * .31, tall * .80), (-w * .31, tall * .80)], .012, 1), 'front', .012, hat).at(0, 0, l * .485, rx=-8); o += at([k, m], 0, y, 0)
    if belt_: z = l * .5 + .004; o += fine(pulley(w * .17, .022, seg=8).at(0, h * .68, z), belt((0, h * .68), w * .16, (0, h * .18), w * .18, .018).at(0, 0, z + .002)); still += fine(pulley(w * .19, .022, seg=8).at(0, h * .18, z))
    return flat(still), flat(o)
def bolts(pts, n, r=.008, mat=CHROME): return [] if LESS[0] else [lathe([(r, 0), (r * .9, r * .8), (0, r)], mat, 5, 30).tf(lambda V, p=p: V @ _to(n) + A(p)) for p in pts]
def _to(n): n = unit(A(n)); u = unit(np.cross(n, A(0, 0, 1) if abs(n[2]) < .9 else A(1, 0, 0))); return np.array([np.cross(n, u), n, u]) if np.linalg.det(np.array([np.cross(n, u), n, u])) > 0 else np.array([u, n, np.cross(n, u)])


# ---------------------------------------------------------------- a whole car
def normals(p):
    """A normal for each corner: large faces count more, so flat faces stay flat beside round edges."""
    T = np.array(p.T); V = p.V
    if p.N is not None: return p.N[T]
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ar = np.linalg.norm(n, axis=1) + 1e-15; u = n / ar[:, None]; _, same = np.unique(np.round(V, 5), axis=0, return_inverse=True); vid = same.reshape(-1)[T].reshape(-1); tid = np.repeat(np.arange(len(T)), 3); order = np.argsort(vid, kind='stable'); st = np.searchsorted(vid[order], np.arange(vid.max() + 2)); out = np.zeros((len(vid), 3)); c = math.cos(rad(p.sharp))
    for v in range(vid.max() + 1):
        I = order[st[v]:st[v + 1]]
        if len(I): m = u[tid[I]]; out[I] = ((m @ m.T > c) * ar[tid[I]][None]) @ m
    return unit(out).reshape(-1, 3, 3)
class Car:
    """front, back: (x of the wheel's middle, z, radius, width)."""
    def __init__(s, id, front=(.60, .64, .235, .20), back=(.585, -.62, .29, .26)): s.id = id; s.front, s.back = front, back; s.nodes = {'m_body': (None, A(0, 0, 0), [])}; s.ends = {}
    def add(s, *ps):
        q = flat(*ps); s.nodes['m_body'][2].extend(q)
        if os.environ.get('TRIS'): f = sys._getframe(1); print(f'   {tris(q):5} {"~" * LESS[0]}{os.path.basename(f.f_code.co_filename)}:{f.f_lineno}')
    def blower(s, pivot, *ps): s.nodes['m_blower'] = ('m_body', A(pivot), flat(*ps))
    def exhaust(s, l, r=None): s.ends['e_exhaustL'] = A(l); s.ends['e_exhaustR'] = A(l) * A(-1, 1, 1) if r is None else A(r)
    def wheels(s, f, b=None, fr=None, br=None):
        """f, b: parts of the front and back wheel, outside to +x. fr, br: others on the right side."""
        b = b or f
        for n, (x, z, r, w), k, p in (('FL', s.front, 1, f), ('FR', s.front, -1, fr or f), ('BL', s.back, 1, b), ('BR', s.back, -1, br or b)): s.nodes['m_wheel' + n] = (None, A(x * k, r, z), each(p if k > 0 else mirror(p), lambda q: q.at(x * k, r, z)))
    def bend(s, fn):
        """Bends the finished body, for crooked cars. Parts of the skin must be in already."""
        q = s.nodes['m_body'][2]; [p.skin.over(p) for p in q if p.skin is not None and hasattr(p.skin, 'thin')]; q[:] = [p.tf(fn) for p in q]
        for p in q: p.skin = None
    def count(s): return sum(tris(n[2]) for n in s.nodes.values())
    def export(s, path):
        [p.skin.over(p) for p in s.nodes['m_body'][2] if p.skin is not None and hasattr(p.skin, 'thin')]
        for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials): [c.remove(o) for o in list(c)]
        toB = lambda V: np.column_stack([V[:, 0], -V[:, 2], V[:, 1]]); mats, obj = {}, {}
        def mat(m):
            if m not in mats:
                k, h = m.split(':'); q = bpy.data.materials.new(f'{k}_{h}'); q.use_nodes = True; b = next(n for n in q.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*lin(h), 1); b.inputs['Roughness'].default_value = .4; mats[m] = q
            return mats[m]
        for name, (up, piv, ps) in s.nodes.items():
            V, T, N, M, C, k = [], [], [], [], [], 0; colours = any(p.C is not None for p in ps)
            for p in ps:
                if not p.T: continue
                t = np.array(p.T); n = normals(p); a = np.linalg.norm(np.cross(p.V[t[:, 1]] - p.V[t[:, 0]], p.V[t[:, 2]] - p.V[t[:, 0]]), axis=1) > 1e-9; V.append(p.V); T.append(t[a] + k); N.append(n[a]); M += [q for q, g in zip(p.M, a) if g]; C.append(np.ones((len(p.V), 3)) if p.C is None else p.C); k += len(p.V)
            V, T, N, C = np.concatenate(V) - piv, np.concatenate(T), np.concatenate(N), np.concatenate(C); use = list(dict.fromkeys(M)); me = bpy.data.meshes.new(name); me.from_pydata(toB(V).tolist(), [], T.tolist())
            for m in use: me.materials.append(mat(m))
            me.polygons.foreach_set('material_index', [use.index(m) for m in M]); me.polygons.foreach_set('use_smooth', [True] * len(T)); assert len(me.loops) == len(T) * 3; me.normals_split_custom_set(toB(N.reshape(-1, 3)).tolist())
            if colours: a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).reshape(-1)); me.color_attributes.active_color = a
            o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); base = s.nodes[up][1] if up else A(0, 0, 0); o.location = toB((piv - base)[None])[0]; obj[name] = o
            if up: o.parent = obj[up]
        for name, p in s.ends.items(): o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.parent = obj['m_body']; o.location = toB(p[None])[0]
        os.makedirs(os.path.dirname(path), exist_ok=True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=False, export_tangents=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False, use_selection=False)
