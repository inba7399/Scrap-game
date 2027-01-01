"""Modelling kit for the garage. Shapes come from the cars' kit (art/kart/cars/carkit.py); here: units of a whole room (40 = 1 m), models with still and moving parts,
soft bodies made from distances (the shark, leaves, cloth), letters, colours painted onto the points.
Axes are the game's: x right, y up, z to the front. A material is 'kind:rrggbb'. LESS[0]: the simple version is being built."""
import math, os, sys
import bpy
import numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cars'))
import carkit as ck
from carkit import A, P, LESS, TAU, rad, rot, unit, less, fine, flat, at, each, both, mirror, tris, bevel, lathe, curve, tube, rod, ring, ball, sweep, slab, soft, rounded, circle, grow, dense, facing, lin, normals

WOOD, PINE, OLD = 'wood:8d6540', 'wood:b98d5c', 'wood:6b4b30'
RED, DEEP_RED, STEEL, CHROME, DARK, RUBBER, BLACK = 'gloss:b3181a', 'gloss:7e1013', 'metal:9aa0a6', 'chrome:dfe4ea', 'dark:1b1c20', 'rubber:232326', 'dark:0d0e10'
rng = np.random.default_rng(5)


class Sides(int): """A number of sides that stays as it is, where the cars' kit would take fewer for the simple version."""
def low(a, b): """One thing for the full version, another for the simple one."""; return (Sides(b) if type(b) is int else b) if LESS[0] else a
def lathe(prof, mat, seg=12, *a, **k): return ck.lathe(prof, mat, math.ceil(seg / .55 - .5) if LESS[0] and isinstance(seg, Sides) else seg, *a, **k)
def ball(rx, ry, rz, mat, seg=10, rings=6, part=1.): return lathe([(math.sin(math.pi * part * i / rings), math.cos(math.pi * part * i / rings)) for i in range(rings, -1, -1)], mat, seg, 80).at(k=(rx, ry, rz))
def box(mat, x0, y0, z0, x1, y1, z1, b=None, seg=1):
    """From corner to corner. b: width of the broken edge."""
    w, h, d = x1 - x0, y1 - y0, z1 - z0; b = min(.35, .12 * min(w, h, d)) if b is None else b; p = ck.box(w, h, d, mat, b, seg); return p.at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
def sheet(mat, p, q, r, n=1, m=1, fn=None, double=False, sharp=40):
    """A grid of faces from corner p along q and r (vectors), n x m pieces, seen from q x r. fn(V) moves the points."""
    p, q, r = A(p), A(q), A(r); u, v = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 1, m + 1), indexing='ij'); V = p + u.reshape(-1, 1) * q + v.reshape(-1, 1) * r; i = lambda a, b: a * (m + 1) + b
    F = [(i(a, b), i(a + 1, b), i(a + 1, b + 1), i(a, b + 1)) for a in range(n) for b in range(m)]; V = V if fn is None else np.asarray(fn(V), float); o = P(V, F, mat, sharp); return [o, P(V, [f[::-1] for f in F], mat, sharp)] if double else o
def poly(mat, pts): """One flat face, seen from where its corners run against the clock."""; return P(pts, [tuple(range(len(pts)))], mat, 20)
def blot(mat, x, z, r, y=.06, n=18, seed=1, wob=.35, sq=1., turn=0.):
    """A flat puddle on the floor."""
    g = np.random.default_rng(seed); n = less(n, .6, 8); a = np.arange(n) * TAU / n; k = 1 + sum(g.uniform(-wob, wob) / j * np.sin(j * a + g.uniform(0, 6)) for j in (2, 3, 4, 5)); X, Z = np.cos(a) * r * k, -np.sin(a) * r * k * sq; c, s = math.cos(turn), math.sin(turn); return P(np.column_stack([x + X * c + Z * s, np.full(n, y), z - X * s + Z * c]), [tuple(range(n))], mat, 20)
def noise(V, f, seed=0):
    """Soft noise -1..1 from a few waves."""
    g = np.random.default_rng(seed); s = 0
    for k in range(5): d = unit(g.normal(size=V.shape[1])); w = f * g.uniform(.6, 1.7); s = s + np.sin(V @ d * w + g.uniform(0, 6.28) + 1.3 * np.sin(V @ unit(g.normal(size=V.shape[1])) * w * .6))
    return s / 3.2
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def tone(ps, fn): return each(ps, lambda p: p.paint(fn))
def grey(ps, y0, y1, k0=.6, k1=1.): """Darker below, as if light came from above."""; return tone(ps, lambda V: k0 + (k1 - k0) * smooth(y0, y1, V[:, 1]))
def worn(ps, seed=3, much=.16, f=.25): """Uneven, used."""; return tone(ps, lambda V: 1 + much * noise(V, f, seed))
def text(s, size, mat, res=1, bold=.0, font=None):
    """Flat letters in the plane z = 0, middle at 0, seen from +z."""
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.resolution_u = res; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.offset = bold; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    V = np.array([v.co[:] for v in me.vertices]); F = [tuple(t.vertices) for t in me.loop_triangles]; p = P(V, F, mat, 30) if len(F) else P([], [], mat); o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(c)
    if len(p.T):
        a, b, d = p.V[list(p.T[0])]
        if np.cross(b - a, d - a)[2] < 0: p.T = [t[::-1] for t in p.T]
    return p
def label(s, size, mat, x, y, z, ry=0., rx=0., rz=0., **k): return [] if LESS[0] and not k.pop('keep', False) else [text(s, size, mat, **{q: v for q, v in k.items() if q != 'keep'}).at(rz=rz).at(x, y, z, rx, ry)]


# ---------------------------------------------------------------- soft bodies from distances
class Body:
    """f(V) -> distance (negative inside). mesh(): even points on the skin, normals from the distances themselves, thinned out to n triangles."""
    def __init__(s, f, lo, hi, step): s.f, s.lo, s.hi, s.step = f, A(lo), A(hi), step
    def grad(s, V, e=None): e = e or s.step * .3; return unit(np.column_stack([s.f(V + d) - s.f(V - d) for d in np.eye(3) * e]))
    def mesh(s, n=None, mat='plastic:888888', colour=None, keep=None, project=3, sym=False):
        h = s.step; N = np.ceil((s.hi - s.lo) / h).astype(int) + 1; ax = [s.lo[i] + np.arange(N[i]) * h for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); D = np.concatenate([s.f(G[i:i + 400000]) for i in range(0, len(G), 400000)]).reshape(N); D = np.where(D == 0, 1e-9, D); I = D < 0
        # One point for every cell that the skin runs through: the middle of where it cuts the edges.
        C = tuple(N - 1); cnt = np.zeros(C); S = np.zeros((*C, 3)); base = np.stack(np.meshgrid(*[np.arange(c) for c in C], indexing='ij'), -1).astype(float)
        for a in range(3):
            b, c = [(1, 2), (0, 2), (0, 1)][a]
            for u in (0, 1):
                for v in (0, 1):
                    q = [slice(0, C[i]) for i in range(3)]; q[b] = slice(u, C[b] + u); q[c] = slice(v, C[c] + v); r = list(q); r[a] = slice(1, C[a] + 1); d0, d1 = D[tuple(q)], D[tuple(r)]; x = (d0 < 0) != (d1 < 0); t = np.where(x, d0 / np.where(x, d0 - d1, 1), 0); o = base.copy(); o[..., a] += t; o[..., b] += u; o[..., c] += v; S += np.where(x[..., None], o, 0); cnt += x
        on = cnt > 0; ids = np.full(C, -1); ids[on] = np.arange(on.sum()); V = s.lo + S[on] / cnt[on][:, None] * h; F = []
        for a in range(3):
            b, c = [(1, 2), (2, 0), (0, 1)][a]; q = [slice(0, N[i]) for i in range(3)]; r = list(q); q[a] = slice(0, N[a] - 1); r[a] = slice(1, N[a]); x = I[tuple(q)] != I[tuple(r)]; w = np.argwhere(x); w = w[(w[:, b] > 0) & (w[:, c] > 0) & (w[:, b] < N[b] - 1) & (w[:, c] < N[c] - 1)]; ins = I[tuple(w.T)]; e = lambda db, dc: ids[tuple((w - np.eye(3, dtype=int)[b] * db - np.eye(3, dtype=int)[c] * dc).T)]
            k = np.column_stack([e(1, 1), e(0, 1), e(0, 0), e(1, 0)]); k[~ins] = k[~ins][:, ::-1]; F.append(k)
        F = np.concatenate(F); F = F[(F >= 0).all(1)]
        for _ in range(project): V = V - s.grad(V) * s.f(V)[:, None] * .9
        me = bpy.data.meshes.new('b'); me.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o)
        if n and len(F) * 2 > n: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = n / (len(F) * 2); d.use_collapse_triangulate = True; d.use_symmetry = sym; d.symmetry_axis = 'X'
        bpy.context.view_layer.update(); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = ev.to_mesh(); m2.calc_loop_triangles(); V = np.array([v.co[:] for v in m2.vertices]); T = np.array([t.vertices[:] for t in m2.loop_triangles]); ev.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        V = V - s.grad(V) * np.clip(s.f(V), -h, h)[:, None] * .8; g = s.grad(V)
        if keep is not None: T = T[keep(V[T].mean(1))]; use, T = np.unique(T, return_inverse=True); V, g, T = V[use], g[use], T.reshape(-1, 3)
        M = mat if isinstance(mat, str) else mat(V[T].mean(1)); p = P(V, [tuple(t) for t in T.tolist()], M, 60, N=g); return p if colour is None else p.paint(colour)
def mix(a, b, k): """Joins two distances softly."""; h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cut(a, b, k): """a without b, soft edge."""; return -mix(-a, b, k)
def egg(V, c, r, R=None): """Roughly the distance to an ellipsoid."""; q = (V - A(c)) if R is None else (V - A(c)) @ R; r = A(r); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / r ** 2, axis=1) + 1e-9; return k0 * (k0 - 1) / k1
def brick(V, c, r, e=.2, R=None): """A box with round edges; r: half sizes."""; q = np.abs((V - A(c)) if R is None else (V - A(c)) @ R) - A(r) + e; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - e
def stick(V, a, b, r0, r1=None): a, b = A(a), A(b); r1 = r0 if r1 is None else r1; d = b - a; t = np.clip((V - a) @ d / (d @ d), 0, 1); return np.linalg.norm(V - a - t[:, None] * d, axis=1) - (r0 + (r1 - r0) * t)
def rotm(rx=0, ry=0, rz=0): return rot(rx, ry, rz)


# ---------------------------------------------------------------- big things in pieces
def halve(p, ax, v):
    """Cuts a shape at a plane: (below, above)."""
    V, C = list(p.V), None if p.C is None else list(p.C); S = [[], []]; M = [[], []]; new = {}
    def cross(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: t = (v - p.V[a][ax]) / (p.V[b][ax] - p.V[a][ax]); new[k] = len(V); V.append(p.V[a] + (p.V[b] - p.V[a]) * t); C is not None and C.append(p.C[a] + (p.C[b] - p.C[a]) * t)
        return new[k]
    for t, m in zip(p.T, p.M):
        h = [p.V[i][ax] - v for i in t]
        if min(h) >= -1e-6: S[1].append(t); M[1].append(m); continue
        if max(h) <= 1e-6: S[0].append(t); M[0].append(m); continue
        for s in (0, 1):
            o = []
            for i in range(3):
                a, b, ha, hb = t[i], t[(i + 1) % 3], h[i], h[(i + 1) % 3]
                if (ha >= 0) == (s == 1) or abs(ha) < 1e-6: o.append(a)
                if abs(ha) > 1e-6 and abs(hb) > 1e-6 and (ha > 0) != (hb > 0): o.append(cross(a, b))
            for i in range(1, len(o) - 1): S[s].append((o[0], o[i], o[i + 1])); M[s].append(m)
    return [P(V, q, m, p.sharp, None, None if C is None else np.array(C)) if q else None for q, m in zip(S, M)]
def chunks(parts, x=(), z=()):
    """Sorts a large thing into pieces that the game can leave out one by one; the near ones in full, the far ones simple. Cut exactly, so that nothing gapes between them."""
    o = {}
    for p in flat(parts):
        if not p.T: continue
        L = [p] if p.N is None else None
        if L is None: o.setdefault('m_c' + ''.join(str(sum(c > v for v in q)) for c, q in zip(((p.V.min(0) + p.V.max(0)) / 2)[[0, 2]], (x, z))), []).append(p); continue
        for ax, q in ((0, x), (2, z)):
            for v in q: L = [b for a in L for b in (halve(a, ax, v) if a.V[np.array(a.T)].reshape(-1, 3)[:, ax].min() < v - 1e-6 and a.V[np.array(a.T)].reshape(-1, 3)[:, ax].max() > v + 1e-6 else [a]) if b is not None]
        for a in L: W = a.V[np.array(a.T)].reshape(-1, 3); c = (W.min(0) + W.max(0)) / 2; o.setdefault('m_c' + ''.join(str(sum(c[i] > v for v in q)) for i, q in ((0, x), (2, z))), []).append(a)
    return {k: ((0, 0, 0), v) for k, v in sorted(o.items())}


# ---------------------------------------------------------------- a model
MAKE = {}
def model(fn): MAKE[fn.__name__.rstrip('_')] = fn; return fn
def export(path, parts):
    """parts: list of shapes, or {'base': [...], 'm_name': (pivot, [...])}."""
    parts = parts if isinstance(parts, dict) else {'base': parts}
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials): [c.remove(o) for o in list(c)]
    toB = lambda V: np.column_stack([V[:, 0], -V[:, 2], V[:, 1]]); mats = {}; total = 0
    def mat(m):
        if m not in mats: k, h = m.split(':'); q = bpy.data.materials.new(f'{k}_{h}'); q.use_nodes = True; b = next(n for n in q.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*lin(h), 1); mats[m] = q
        return mats[m]
    for name, q in parts.items():
        piv, ps = (A(q[0]), flat(q[1])) if isinstance(q, tuple) else (A(0, 0, 0), flat(q)); V, T, N, M, C, k = [], [], [], [], [], 0
        for p in ps:
            if not p.T: continue
            t = np.array(p.T); n = normals(p); a = np.linalg.norm(np.cross(p.V[t[:, 1]] - p.V[t[:, 0]], p.V[t[:, 2]] - p.V[t[:, 0]]), axis=1) > 1e-7; V.append(p.V); T.append(t[a] + k); N.append(n[a]); M += [q for q, g in zip(p.M, a) if g]; C.append(np.ones((len(p.V), 3)) if p.C is None else np.clip(p.C, 0, 4)); k += len(p.V)
        V, T, N, C = np.concatenate(V) - piv, np.concatenate(T), np.concatenate(N), np.concatenate(C); use = list(dict.fromkeys(M)); me = bpy.data.meshes.new(name); me.from_pydata(toB(V).tolist(), [], T.tolist()); total += len(T)
        for m in use: me.materials.append(mat(m))
        me.polygons.foreach_set('material_index', [use.index(m) for m in M]); me.polygons.foreach_set('use_smooth', [True] * len(T)); me.normals_split_custom_set(toB(N.reshape(-1, 3)).tolist())
        if (C != 1).any(): a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).reshape(-1)); me.color_attributes.active_color = a
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = toB(piv[None])[0]
    os.makedirs(os.path.dirname(path), exist_ok=True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=False, export_tangents=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False, use_selection=False); return total
