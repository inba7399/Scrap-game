"""What the models of the arcade hall share. Runs inside Blender, see build.py. Shapes come from the kit of the cars (../cars/carkit.py); added here: a font for neon and
printed words, soft bodies made of balls and bones, colours that depend on the place, and the export.
Axes are the game's: y up, the front looks to +z, things stand on y = 0. Units: 40 = 1 m. A material is 'kind:rrggbb'.
LOW[0] = True: the simple version, for phones and for far away. lo(a, b) picks a number, hi(...) leaves things out of it."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'cars')); sys.dont_write_bytecode = True
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from carkit import A, P, TAU, at, ball, bevel, box, circle, curve, each, facing, flat, grow, lathe, lin, normals, rad, ring, rod, rot, rounded, slab, soft, tris, tube, unit

LOW = [False]
def lo(a, b): return b if LOW[0] else a
def hi(*ps): return [] if LOW[0] else flat(*ps)


# ---------------------------------------------------------------- plain things
def bx(x, y, z, w, h, d, mat, b=.3, **k):
    """A box standing on y, its middle at x, z."""
    return box(w, h, d, mat, lo(b, 0), **k).at(x, y + h / 2, z)
def face(pts, mat, z=0.):
    """A flat shape in the x-y plane that looks to +z."""
    q = A([p[:2] for p in pts]); s = .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]); q = q if s > 0 else q[::-1]; return P(np.column_stack([q, np.full(len(q), z)]), [tuple(range(len(q)))], mat, 30)
def rect(x, y, w, h, mat, z=0.): return face([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], mat, z)
def quad(a, b, c, d, mat, look=None): p = P([a, b, c, d], [(0, 1, 2, 3)], mat, 30); return facing(p, look) if look is not None else p
def drop(p, *dirs):
    """Without the faces that look this way: nobody sees them."""
    p = p.at(); T = np.array(p.T); n = unit(np.cross(p.V[T[:, 1]] - p.V[T[:, 0]], p.V[T[:, 2]] - p.V[T[:, 0]])); k = np.all([n @ A(d) < .92 for d in dirs], axis=0); p.T = [t for t, q in zip(p.T, k) if q]; p.M = [m for m, q in zip(p.M, k) if q]; return p
def star(r, n=5, k=.45, turn=90): return [(math.cos(rad(turn) + i * math.pi / n) * r * (1 if i % 2 == 0 else k), math.sin(rad(turn) + i * math.pi / n) * r * (1 if i % 2 == 0 else k)) for i in range(2 * n)]
def bolt(h): return [(x * h, y * h) for x, y in ((.10, .5), (-.28, -.06), (-.03, -.06), (-.14, -.5), (.28, .10), (.02, .10), (.26, .5))]
def strip(pts, w, mat, closed=False):
    """A flat line of width w in the x-y plane, with mitred corners."""
    q = A(pts); n = len(q); d = unit(np.roll(q, -1, 0) - q) if closed else unit(np.diff(q, axis=0, append=q[-1:] * 2 - q[-2:-1])); e = np.roll(d, 1, 0) if closed else np.vstack([d[:1], d[:-1]]); d = d if closed else np.vstack([d[:-1], d[-2:-1]]) if n > 2 else np.vstack([d[:1], d[:1]])
    m = unit(d + e); s = np.stack([-m[:, 1], m[:, 0]], 1) * (w / 2 / np.maximum(.5, (m * d).sum(1)))[:, None]; V = np.vstack([q + s, q - s]); k = range(n if closed else n - 1); return P(np.column_stack([V, np.zeros(2 * n)]), [(i + n, (i + 1) % n + n, (i + 1) % n, i) for i in k], mat, 30)
def tone(p, fn): """Multiplies the colours: fn(V) -> numbers or linear colours."""; return p.paint(fn)
def mix(a, b, t): t = np.clip(np.asarray(t, float), 0, 1)[..., None]; return A(a) * (1 - t) + A(b) * t
def step(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- words
G = {'A': ((0, 0, 0, 1, .6, 1, .6, 0), (0, .42, .6, .42)), 'B': ((0, .54, 0, 1, .5, 1, .5, .54, 0, .54), (0, .54, 0, 0, .64, 0, .64, .54, .3, .54)), 'C': ((.6, .78, .6, 1, 0, 1, 0, 0, .6, 0, .6, .22),), 'D': ((0, 0, 0, 1, .6, 1, .6, 0, 0, 0),), 'E': ((.54, 1, 0, 1, 0, 0, .54, 0), (0, .52, .44, .52)), 'F': ((.54, 1, 0, 1, 0, 0), (0, .52, .44, .52)),
     'G': ((.6, .8, .6, 1, 0, 1, 0, 0, .6, 0, .6, .46, .34, .46),), 'H': ((0, 0, 0, 1), (.6, 0, .6, 1), (0, .5, .6, .5)), 'I': ((0, 0, 0, 1),), 'J': ((.5, 1, .5, 0, 0, 0, 0, .26),), 'K': ((0, 0, 0, 1), (.58, 1, .02, .48, .6, 0)), 'L': ((0, 1, 0, 0, .52, 0),), 'M': ((0, 0, 0, 1, .38, .4, .76, 1, .76, 0),), 'N': ((0, 0, 0, 1, .6, 0, .6, 1),), 'O': ((.3, 0, 0, 0, 0, 1, .6, 1, .6, 0, .3, 0),),
     'P': ((0, 0, 0, 1, .6, 1, .6, .44, 0, .44),), 'R': ((0, 0, 0, 1, .6, 1, .6, .44, 0, .44), (.26, .44, .62, 0)), 'S': ((.6, .8, .6, 1, 0, 1, 0, .52, .6, .52, .6, 0, 0, 0, 0, .2),), 'T': ((0, 1, .66, 1), (.33, 1, .33, 0)), 'U': ((0, 1, 0, 0, .6, 0, .6, 1),), 'V': ((0, 1, .32, 0, .64, 1),), 'W': ((0, 1, .18, 0, .43, .66, .68, 0, .86, 1),), 'X': ((0, 0, .62, 1), (0, 1, .62, 0)), 'Y': ((0, 1, .33, .5, .66, 1), (.33, .5, .33, 0)),
     'Z': ((0, 1, .6, 1, 0, 0, .6, 0),), '!': ((0, 1, 0, .34), (0, .08, 0, 0)), '-': ((.05, .5, .45, .5),), ' ': ()}
SHARP = set('AKMNVWXYZ')
def lines(word, h, gap=.26, slant=0., k=2):
    """The strokes of a word, its middle at 0, standing on y = 0. k: points in a round corner."""
    x, o = 0., []
    for c in word:
        g = [A(s).reshape(-1, 2) for s in G[c]]; w = max([s[:, 0].max() for s in g] or [.3]); o += [(c, s + A(x, 0)) for s in g]; x += w + gap
    m = (x - gap) / 2; out = []
    for c, s in o:
        q = (s - A(m, 0)) * h; r = .2 * h if c not in SHARP or c == 'A' else 0
        if len(q) > 2 and r and k: q = np.vstack([q[:1], *[rounded([q[i - 1], q[i], q[i + 1]], [0, 0 if c in 'BDPR' and abs(q[i][0] - q[:, 0].min()) < .01 * h else r, 0], k)[1:-1] for i in range(1, len(q) - 1)], q[-1:]])
        q[:, 0] += q[:, 1] * slant; out.append(q)
    return out
def printed(word, h, mat, w=.17, slant=.12, k=1, gap=.3): """A word of flat strips, to lie on a panel."""; return [strip(q, w * h, mat) for q in lines(word, h, gap, slant, lo(k, 0))]
def neon(word, h, mat, r=.055, slant=0., gap=.34): """A word of glass tube."""; return [tube(np.column_stack([q, np.zeros(len(q))]), r * h, mat, lo(6, 4), ends='ff') for q in lines(word, h, gap, slant, lo(2, 1))]
def glowline(pts, mat, r=.5, closed=False): q = A([(*p, 0)[:3] for p in pts]); return tube(q, r, mat, lo(6, 4), closed=closed, up=(0, 0, 1) if closed else None)
def width(word, h, gap=.3): return max(q[:, 0].max() for q in lines(word, h, gap)) * 2


# ---------------------------------------------------------------- soft bodies
def bone(pts, r, seg=14, n=None):
    """A closed limb along points with its own thickness at each."""
    pts = A(pts); r = A(r); q = curve(np.column_stack([pts, r]), n or len(pts) * 4); return [tube(q[:, :3], np.maximum(.05, q[:, 3]), 'plastic:ffffff', seg), ball(*[q[0, 3]] * 3, 'plastic:ffffff', 12, 8).at(*q[0, :3]), ball(*[q[-1, 3]] * 3, 'plastic:ffffff', 12, 8).at(*q[-1, :3])]
def blob(x, y, z, rx, ry=None, rz=None, **k): return ball(rx, ry or rx, rz or rx, 'plastic:ffffff', 18, 12).at(x, y, z, **k)
def _mesh(V, T, name='t'): me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(), [], [tuple(t) for t in T]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def _take(o):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', V); T = np.zeros(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', T); me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return V.reshape(-1, 3), T.reshape(-1, 3)
class Skin:
    """Melts closed shapes into one body. cell: size of the grid, smooth: how much the joints flow into each other."""
    def __init__(s, ps, cell=.5, smooth=8, after=None):
        ps = flat(ps); V, T, k = [], [], 0
        for p in ps: V.append(p.V); T.append(np.array(p.T) + k); k += len(p.V)
        o = _mesh(np.concatenate(V), np.concatenate(T)); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = cell; V, T = _take(o)
        E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0); n = np.bincount(E.reshape(-1), minlength=len(V))[:, None]
        for i in range(smooth * 2):      # out and in again, so that nothing gets thinner
            S = np.zeros_like(V); np.add.at(S, E[:, 0], V[E[:, 1]]); np.add.at(S, E[:, 1], V[E[:, 0]]); V = V + (S / np.maximum(1, n) - V) * (.55 if i % 2 == 0 else -.56)
        if after: V = after(V, Skin._n(V, T))
        s.V, s.T, s.N = V, T, Skin._n(V, T); s.tree = BVHTree.FromPolygons(V.tolist(), T.tolist())
    @staticmethod
    def _n(V, T):
        n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
        for i in range(3): np.add.at(N, T[:, i], n)
        return unit(N)
    def get(s, n, mat, colour=None, keep=None):
        """The skin with about n triangles, with the normals of the fine one. colour(V, N) -> linear colours. keep(V) -> only where this is true."""
        o = _mesh(s.V, s.T); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, n / len(s.T)); m.use_collapse_triangulate = True; V, T = _take(o)
        if keep: c = V[T].mean(1); T = T[keep(c)]; u, inv = np.unique(T, return_inverse=True); V, T = V[u], inv.reshape(-1, 3)
        N = np.array([s.N[s.T[q[2]]].mean(0) if (q := s.tree.find_nearest(Vector(v)))[2] is not None else (0, 1, 0) for v in V]); hit = [s.tree.find_nearest(Vector(v)) for v in V]; w = []
        for (p, _, t, _), v in zip(hit, V):      # exact normal from the three corners of the fine triangle
            a, b, c = s.V[s.T[t]]; e = [1 / (1e-6 + np.linalg.norm(A(p[:]) - q)) for q in (a, b, c)]; w.append((A(e)[:, None] * s.N[s.T[t]]).sum(0))
        N = unit(np.array(w)); return P(V, T.tolist(), mat, N=N, C=None if colour is None else np.asarray(colour(V, N), float))
    def drop(s, p, d, far=200.): h = s.tree.ray_cast(Vector(p), Vector(d), far); return None if h[0] is None else (A(h[0][:]), A(h[1][:]))
def noise(V, f, seed=0):
    """Soft random numbers 0..1 in space."""
    q = V * f + seed * 17.3; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t)
    def h(a): k = (a[:, 0] * 374761393 + a[:, 1] * 668265263 + a[:, 2] * 2147483647 + seed * 1274126177) & 0xffffffff; k = ((k ^ (k >> 13)) * 1274126177) & 0xffffffff; return ((k ^ (k >> 16)) & 0xffff) / 65535.
    o = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): o = o + h(i + A(x, y, z).astype(int)) * (t[:, 0] if x else 1 - t[:, 0]) * (t[:, 1] if y else 1 - t[:, 1]) * (t[:, 2] if z else 1 - t[:, 2])
    return o


# ---------------------------------------------------------------- out
def export(path, still, parts=None):
    """still: what never moves. parts: {name: (pivot, pieces)} become nodes m_<name> with their own middle."""
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials): [c.remove(o) for o in list(c)]
    toB = lambda V: np.column_stack([V[:, 0], -V[:, 2], V[:, 1]]); mats = {}; n = 0
    def mat(m):
        if m not in mats: k, h = m.split(':'); q = bpy.data.materials.new(f'{k}_{h}'); q.use_nodes = True; b = next(x for x in q.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*lin(h), 1); mats[m] = q
        return mats[m]
    for name, (piv, ps) in {**({'base': ((0, 0, 0), still)} if flat(still) else {}), **{f'm_{k}': v for k, v in (parts or {}).items()}}.items():
        piv = A(piv); V, T, N, M, C, k = [], [], [], [], [], 0; ps = [p for p in flat(ps) if p.T]; colours = any(p.C is not None for p in ps)
        for p in ps:
            t = np.array(p.T); a = np.linalg.norm(np.cross(p.V[t[:, 1]] - p.V[t[:, 0]], p.V[t[:, 2]] - p.V[t[:, 0]]), axis=1) > 1e-9; q = normals(p); V.append(p.V); T.append(t[a] + k); N.append(q[a]); M += [x for x, g in zip(p.M, a) if g]; C.append(np.ones((len(p.V), 3)) if p.C is None else p.C); k += len(p.V)
        V, T, N, C = np.concatenate(V) - piv, np.concatenate(T), np.concatenate(N), np.concatenate(C); use = list(dict.fromkeys(M)); me = bpy.data.meshes.new(name); me.from_pydata(toB(V).tolist(), [], T.tolist()); n += len(T)
        for m in use: me.materials.append(mat(m))
        me.polygons.foreach_set('material_index', [use.index(m) for m in M]); me.polygons.foreach_set('use_smooth', [True] * len(T)); me.normals_split_custom_set(toB(N.reshape(-1, 3)).tolist())
        if colours: a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([np.clip(C, 0, None), np.ones(len(C))]).reshape(-1)); me.color_attributes.active_color = a
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = toB(piv[None])[0]
    os.makedirs(os.path.dirname(path), exist_ok=True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=False, export_tangents=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False, use_selection=False); return n
