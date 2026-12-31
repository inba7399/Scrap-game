"""Helpers for the racers, karts and things of Patchwork Prix, on top of the first game's art/characters/lib.py.
Modelling axes as there: +X forward, +Y the driver's left, +Z up. build() turns everything into the game's axes (Blender -Y forward).
A material is '<kind>_<hex>' or a name from C. Colour goes into the vertices, so a part can be tinted softly."""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.append(os.path.join(HERE, '..', '..', 'characters'))
import lib
from lib import *

TURN = np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]])      # modelling axes -> Blender axes of the contract
RED, YEL, BRASS, COPPER, STEEL, DARKBRASS = 'knit_a8232a', 'knit_e2a52c', 'metal_dcae4e', 'metal_cc7f4a', 'metal_b4babd', 'metal_ab7f38'
LEATHER, LEATHER2, LEATHER3 = 'leather_6e4028', 'leather_51301f', 'leather_8a5534'
THREAD, WHITE, BLACK, TYRE = 'cloth_cfa566', 'gloss_ffffff', 'gloss_0d0b0c', 'rubber_2b2a2d'


def color(m):
    if m in C: return C[m]
    h = m.split('_')[1][:6]; return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
def hexc(h): h = h.lstrip('#'); return np.array(lin(tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))))


# ---- soft colour changes: a part carries a list of (target colour, weight per vertex)
Part.T = (); Part.N, Part.NF = None, 0      # N: exact normals from the field for the first NF faces, so that few triangles look smooth
def _tf(s, fn, flip=False):
    p = Part(fn(s.V), [f[::-1] for f in s.F] if flip else s.F, s.M, s.sharp); p.T = s.T; p.NF = s.NF
    if s.N is not None: p.N = unit(fn(s.V + s.N * 1e-3) - p.V)
    p.extra = [e.tf(fn, flip) for e in s.extra]; return p
def _add(s, o): p = Part(s.V, s.F, s.M, s.sharp); p.T, p.N, p.NF = s.T, s.N, s.NF; p.extra = s.extra + [o]; return p
def _mat(s, m): p = Part(s.V, s.F, m, s.sharp); p.T, p.N, p.NF = s.T, s.N, s.NF; p.extra = [e.mat(m) for e in s.extra]; return p
def _tint(s, col, w):
    """Blend towards a colour. w: number, or function of the points -> 0..1."""
    for p in s.all(): k = w(p.V) if callable(w) else np.full(len(p.V), float(w)); p.T = (*p.T, (hexc(col), np.clip(k, 0, 1)))
    return s
Part.tf, Part.__add__, Part.mat, Part.tint = _tf, _add, _mat, _tint


def blob(f, mat, tris=500, paint=(), sym=False, res=46, sharp=70):
    p = lib.blob(f, mat, tris, paint, sym, res, sharp); p.N, p.NF = f.normal(p.V), len(p.F); return p
def ramp(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def vary(p, seed, amt=.12, dark='2a1a10'):
    """Every piece of wood or cloth a little different."""
    r = np.random.RandomState(seed)
    for q in p.all(): q.tint(dark if r.rand() < .6 else 'fff0d0', r.rand() * amt)
    return p
def both_sides(fn): return group(fn(1), fn(-1))


# ---- clothes: a piece of a grown body with a thickness and an optional seam
def edges(T):
    D = {}
    for t in T:
        for i in range(len(t)): D[(t[i], t[(i + 1) % len(t)])] = 1
    return [(a, b) for a, b in D if (b, a) not in D]
def loops(T):
    nx = {}
    for a, b in edges(T): nx.setdefault(a, []).append(b)
    out = []
    while nx:
        a = next(iter(nx)); l = [a]; b = nx[a].pop()
        if not nx[a]: del nx[a]
        while b != l[0]:
            l.append(b)
            if b not in nx: break
            c = nx[b].pop(); 
            if not nx[b]: del nx[b]
            b = c
        if len(l) > 5: out.append(l)
    return out
def even(P, n, closed=True):
    P = np.asarray(P, float); Q = np.vstack([P, P[:1]]) if closed else P; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); x = np.linspace(0, s[-1], n + 1)
    Q = np.stack([np.interp(x, s, Q[:, i]) for i in range(3)], 1)
    if closed: Q = Q[:-1]; Q = (np.roll(Q, 1, 0) + 2 * Q + np.roll(Q, -1, 0)) / 4; return np.vstack([Q, Q[:1]])
    return Q
def shell(f, reg, mat, tris=400, th=.02, res=44, paint=(), trim=None, sym=False, sharp=60, lined=None):
    """The part of the surface of f that lies in reg. paint = [(material, field)]. trim = (material, radius, pieces): a seam along the edge."""
    h = float(np.max(f.hi - f.lo)) / res; V, T = nets(f, h); V = f.onto(V, 2); g = reg(V); T = T[g[T].min(1) < h * 1.6]
    u, T = np.unique(T, return_inverse=True); V = V[u]; T = T.reshape(-1, 3); V, T = decimate(V, T, tris, sym); V = f.onto(V, 3)
    V, T, M = cut(V, [tuple(int(i) for i in t) for t in T], ['_'] * len(T), reg, mat); k = [i for i, m in enumerate(M) if m == mat]; T, M = [T[i] for i in k], [mat] * len(k)
    for p in paint: V, T, M = cut(V, T, M, p[1], p[0], p[2] if len(p) > 2 else None)
    T = [tuple(int(i) for i in t) for t in T]; u = sorted({i for t in T for i in t}); m = {a: i for i, a in enumerate(u)}; V = np.array(V)[u]; T = [tuple(m[i] for i in t) for t in T]
    N = f.normal(V); E = edges(T); at = {}; F, FM = list(T), list(M); K = len(V); X = []
    def low(i):
        if i not in at: at[i] = K + len(X); X.append(V[i] - N[i] * th)
        return at[i]
    face = {}
    for t, q in zip(T, M):
        for i in range(3): face[(t[i], t[(i + 1) % 3])] = q
    for a, b in E: F.append((b, a, low(a), low(b))); FM.append(face[(a, b)])
    if lined:
        for t in T: F.append((low(t[2]), low(t[1]), low(t[0]))); FM.append(lined)
    p = Part(np.concatenate([V, np.array(X).reshape(-1, 3)]), F, FM, sharp); p.N, p.NF = np.concatenate([N, np.zeros((len(X), 3)) + A(0, 0, 1)]), len(T)
    if trim:
        for l in loops(T):
            P = V[l] - N[l] * th * .4; L = np.linalg.norm(np.diff(np.vstack([P, P[:1]]), axis=0), axis=1).sum()
            if L > .15: p = p + tube(even(P, trim[2]), trim[1], trim[0], trim[3] if len(trim) > 3 else 5, ends='oo')
    return p


def stitch(a, b, n, w, mat=THREAD, h=.008):
    """One stitch: a little roof of six triangles, cheap enough to have many."""
    a, b, n = A(a), A(b), unit(n); s = unit(np.cross(b - a, n)) * w; d = n * h * .3; t = (b - a) * .22; return Part([a - s - d, b - s - d, b + s - d, a + s - d, a + t + n * h, b - t + n * h], [(1, 0, 4, 5), (3, 2, 5, 4), (2, 1, 5), (0, 3, 4)], mat, 80)
def stitches(f, pts, n, L=.03, w=.007, mat=THREAD, lift=.002, h=.008, closed=False, cross=0.):
    """A row of stitches on a surface along points; cross turns them across the seam (degrees)."""
    p = even(f.onto(np.asarray(pts, float), 6), 200, False) if not closed else even(f.onto(np.asarray(pts, float), 6), 200); q = p[np.linspace(0, 200, n + 1)[:-1].astype(int) + int(100 / n)]; q2 = p[np.minimum(200, np.linspace(0, 200, n + 1)[:-1].astype(int) + int(100 / n) + 2)]; q = f.onto(q, 4); N = f.normal(q); out = []
    for c, d, nn in zip(q, q2, N):
        t = unit(d - c); t = unit(t - nn * (t @ nn)); a = math.radians(cross); t = t * math.cos(a) + np.cross(nn, t) * math.sin(a); out.append(stitch(c + nn * lift - t * L / 2, c + nn * lift + t * L / 2, nn, w, mat, h))
    return group(*out)
def sewn(f, c, w, h, mat, rot=0, seed=0, n=(3, 3), th=.010, up=(0, 0, 1), thread=THREAD, sw=.006, sl=.026, nx=3, ny=3, jit=.09):
    """A patch with stitches over its edge."""
    p = patch(f, c, w, h, mat, rot, th, nx, ny, up, jit, seed); W = nx + 1; q = f.grow(th); cs = [p.V[i] for i in (0, nx, W * ny + nx, W * ny)]; out = [p]
    for i in range(4):
        a, b = cs[i], cs[(i + 1) % 4]; m = n[i % 2]
        for k in range(m):
            c0 = a + (b - a) * ((k + .5) / m); o = f.onto(A(c)[None])[0]; d = unit(o - c0); c1 = q.onto(c0[None])[0]; nn = q.normal(c1[None])[0]; d = unit(d - nn * (d @ nn)); out.append(stitch(c1 + nn * .001 - d * sl * .45, c1 + nn * .001 + d * sl * .55, nn, sw, thread, .007))
    return group(*out)
def dot(f, p, r, mat, n=11, lift=.004, wob=.0):
    """A round spot lying on a surface: a fan of triangles with exact normals."""
    o = f.onto(A(p)[None], 6)[0]; u, v, _ = frame(f.normal(o[None])[0]); a = np.arange(n) * 2 * math.pi / n; k = r * (1 + wob * np.sin(a * 3 + r * 100)); V = np.vstack([[o], f.onto(o + np.outer(np.cos(a) * k, u) + np.outer(np.sin(a) * k, v), 5)]); N = f.normal(V); q = Part(V + N * lift, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], mat, 80); q.N, q.NF = N, n; return q
def button(c, n, r, mat, thread=THREAD, seg=10, th=.014):
    u, v, d = frame(n); b = lathe([(r, -.004), (r, th * .7), (r * .86, th), (r * .7, th * .7), (0, th * .7)], c, n, mat, seg, 40)
    return b + stitch(A(c) + (u - v) * r * .35 + d * th * .7, A(c) + (v - u) * r * .35 + d * th * .7, d, r * .14, thread, r * .2) + stitch(A(c) + (u + v) * r * .35 + d * th * .7, A(c) - (v + u) * r * .35 + d * th * .7, d, r * .14, thread, r * .2)


# ---- faces
def look_eye(c, r, look, ball_='gloss_171012', iris='gloss_5a3217', pupil=BLACK, a=(52, 34), hi=(.75, .55), seg=10, big=.36):
    """A shiny eye: ball, iris, pupil and two white highlights."""
    q = [(98, ball_), (72, ball_), (a[0], iris or ball_), ((a[0] + a[1]) / 2, iris or ball_), (a[1], pupil), (a[1] * .5, pupil)]
    e = lathe([(r * math.sin(math.radians(g)), r * math.cos(math.radians(g)), m) for g, m in q] + [(0, r)], c, look, ball_, seg, 80)
    u, v, n = frame(look); s = math.sin(math.radians(a[1] * .8)); return e + capcap(c, r, n + (v * hi[0] + u * hi[1]) * s, a[1] * big, WHITE, 6, 1.05, rings=1) + capcap(c, r, n - (v * hi[0] + u * hi[1]) * s * .7, a[1] * big * .45, 'gloss_c9c4c0', 5, 1.05, rings=1)
def goggles(f, at, look, r, strap_pts=None, strap_mat=LEATHER2, lens='gloss_3b4746', gap=.0, w=.046, depth=.05, seg=12, side=None):
    """Two brass lenses at (x, +-y, z) on the head field, a nose bridge and a strap round the head."""
    at, look = A(at), unit(look); out = []
    for y in (1, -1):
        m = A(1, y, 1); c, d = at * m, look * m; out += [goggle(c, d, r, lens, BRASS, LEATHER2, depth, seg, 'gloss_aab8b4'), ring(c - d * .010, d, r * 1.06, r * .20, DARKBRASS, seg, 5)]
        out.append(rivet(c + d * .012 + frame(d)[1] * r * 1.10, d, .010, BRASS, 5))
    a, b = at * A(1, 1, 1), at * A(1, -1, 1); out.append(tube([a + A(.0, -r * .95, .0), (a + b) / 2 + A(.014, 0, .008), b + A(.0, r * .95, .0)], [(.012, .016)] * 3, DARKBRASS, 5, 2))
    if strap_pts: out.append(strap(f, strap_pts, w, strap_mat, .014, 16))
    return group(*out)


# ---- the sitting body: everything a racer needs to fit into every kart
GRIP = A(.42, .137, .33); TILT = 35; RIM = .137      # left hand on the steering wheel, tilt of its plane, radius of its rim
UP_RIM = A(math.sin(math.radians(TILT)), 0, math.cos(math.radians(TILT)))
SHO, ELB, WRI = A(-.01, .205, .335), A(.155, .315, .225), A(.345, .205, .300)
def side(p, y): return A(p) * A(1, y, 1)
def paw(y, mat, r=.052, fingers=3, fat=.027, claws=None, long=1., spread=.036, tris=190):
    """A hand closed round the rim of the steering wheel."""
    g = side(GRIP, y); u = UP_RIM; n = A(-u[2], 0, u[0]); o = A(0, y, 0); parts = [ell(g + n * .034 + o * .022, (r, r * .72, r * 1.05), (0, TILT, 0)), cap(side(WRI, y) + (g - side(WRI, y)) * .35, g + n * .03 + o * .02, r * .82, r * .8)]; tip = []
    for i in range(fingers):
        s = (i - (fingers - 1) / 2) * spread; a = g + u * s + n * .030 + o * .038; b = g + u * s * 1.1 - n * .026 * long + o * .030; c = g + u * s * 1.1 - n * .036 * long - o * .010 * long; parts += [cap(a, b, fat, fat), cap(b, c, fat, fat * .92)]; tip.append((c, u * s * 1.1))
    parts.append(cap(g + n * .035 - o * .012 + u * .020, g + n * .024 - o * .040 + u * .048, fat, fat * .9))
    p = blob(join(.014, *parts), mat, tris, res=36)
    for c, s in tip if claws else (): p = p + tube([c - o * .012 - n * .010, c - o * .040 + n * .004], [(.012, .012), (.0, .0)], claws, 4, ends='oo')
    return p
def arm(y, mat, r=(.088, .078, .058), bulge=.0, seg=9, n=6, end=.55):
    s, e, w = side(SHO, y), side(ELB, y), side(WRI, y); g = side(GRIP, y); w2 = w + (g - w) * end
    return tube([s + A(-.02, -y * .05, .02), s, (s + e) / 2 + A(-.012, y * .012, .0), e, (e + w) / 2 + A(.0, y * .012, -.008), w2], [r[0] * .8, r[0], r[0] * .97 + bulge, r[1] + bulge, (r[1] + r[2]) / 2, r[2]], mat, seg, n + 4)
def cuff(y, r, mat, w=.02, at=.70, seg=11, sec=6):
    e, g = side(WRI, y), side(ELB, y); c = g + (e - g) * at; return ring(c, e - g, r, w, mat, seg, sec)
def legs(mat, boot, sole='rubber_3a2c24', r=(.115, .10, .085), foot=(.115, .062, .068), cuffs=None, y0=.125, bare=False, seg=9, tris=150):
    """Thighs forward, feet on the floor of the kart. In the karts mostly hidden, so cheap."""
    out = []
    for y in (1, -1):
        h, k, a = A(-.02, y * .10, .0), A(.30, y * (y0 + .03), .065), A(.47, y * (y0 + .02), -.075); out.append(tube([h, (h + k) / 2 + A(0, 0, .015), k, (k + a) / 2, a], [r[0], r[0], r[1], r[2], r[2] * .9], mat, seg, 6))
        if cuffs: out.append(ring(a - (a - k) * .10, a - k, r[2] * .96, .022, cuffs, 11, 5))
        f = A(.555, y * (y0 + .02), -.095); out.append(blob(join(.03, ell(f, foot, (0, -14, 0)), ell(a + A(.02, 0, -.02), (.072, .062, .07))), boot, tris, res=28))
        if sole: out.append(ell_sole(f, foot, sole))
    return group(*out)
def ell_sole(f, r, mat):
    a = np.arange(10) * math.pi / 5; R = rotm((0, -14, 0)); t = [A(math.cos(q) * r[0] * 1.03, math.sin(q) * r[1] * 1.03, -r[2] * .52) for q in a]; V = [f + R @ p for p in t] + [f + R @ (p - A(0, 0, .026)) for p in t]
    p = Part(V, [tuple(range(10)), tuple(range(19, 9, -1))] + [(i, i + 10, (i + 1) % 10 + 10, (i + 1) % 10) for i in range(10)], mat, 40); return p


def scarf_ring(z, rx, ry, x, r, mats, n=22, seg=7, tilt=8, fold=.10, open_=False):
    """A thick knitted roll round the neck; mats change along the way."""
    P, R, M = [], [], []
    for i in range(n + 1): a = 2 * math.pi * i / n + 2.4; P.append(A(x + rx * math.cos(a), ry * math.sin(a), z - math.sin(math.radians(tilt)) * rx * math.cos(a))); k = 1 + fold * math.sin(a * 5 + 1) * (0 < i < n); R.append((r[0] * k, r[1] * k)); M.append(mats[i // 2 % len(mats)])
    return tube(P, R, M[:-1], seg, up=(0, 0, 1), ends='oo')
def scarf_end(pts, w, th, mats, n=8, seg=6, up=(0, 0, 1), fringe=5, fl=.06, fm=None):
    """A hanging or flying end with stripes and tassels."""
    q = curve(pts, n); W = np.interp(np.linspace(0, 1, n + 1), [0, .15, 1], [w * .72, w, w * 1.12]); p = tube(q, [(a, th) for a in W], [mats[i // max(1, n // 8) % len(mats)] for i in range(n)], seg, up=up, ends='ff', sharp=50)
    t = unit(q[-1] - q[-2]); s = unit(np.cross(t, A(up)))
    for i in range(fringe): o = s * W[-1] * ((i + .5) / fringe * 2 - 1) * .92; e = q[-1] + o; p = p + tube([e - t * .01, e + t * fl * .5 + s * .004 * (-1) ** i, e + t * fl], [(.012, .010), (.014, .011), (.006, .006)], fm or mats[i % len(mats)], 4, ends='of', sharp=80)
    return p


# ---------------------------------------------------------------- a model: named nodes with pivots, vertex colours
KIND_LOOK = {'metal': (.75, .32), 'aged': (.5, .55), 'gloss': (0, .12), 'glass': (0, .05), 'amber': (0, .15), 'paint': (0, .45), 'leather': (0, .5), 'stone': (0, .18), 'rubber': (0, .75)}


class Model(Char):
    def __init__(s, id): super().__init__(id); s.R = {}
    def joint(s, name, parent, *pos, rest=None):
        s.J[name] = (parent, A(*pos)); s.P[name] = []; s.order.append(name); s.R[name] = np.eye(3) if rest is None else rotm(rest)
    def grow(s, k, joint): super().grow(k, joint)
    def swap(s, joint, fn):
        for j in [joint] if isinstance(joint, str) else joint: s.P[j] = [fn(p) for p in s.P[j]]
    def build(s, hide=True):
        s.check(); col = bpy.context.scene.collection
        for n in s.order:
            par, pos = s.J[n]; R = TURN @ s.R[n] @ TURN.T; o = bpy.data.objects.new(n, None); o.empty_display_size = .05; col.objects.link(o); s.ob[n] = o; loc = TURN @ pos; Q = R
            if par: o.parent = s.ob[par]; Rp = TURN @ s.R[par] @ TURN.T; loc = Rp.T @ (TURN @ (pos - s.J[par][1])); Q = Rp.T @ R
            o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Matrix(Q.tolist()).to_quaternion(); o.location = loc
            if not s.P[n]: continue
            bm = bmesh.new(); L = bm.loops.layers.float_color.new('Col'); LN = bm.loops.layers.float_vector.new('nrm'); names = []
            for p in s.P[n]:
                W = (p.V - pos) @ TURN.T @ R; vs = [bm.verts.new(v) for v in W]; fs = []; base = {}
                for m in set(p.M):
                    c = np.tile(np.array(lin(color(m))), (len(p.V), 1))
                    for t, w in p.T: c = c * (1 - w[:, None]) + t * w[:, None]
                    base[m] = c
                NN = None if p.N is None else p.N @ TURN.T @ R
                for fi, (f, m) in enumerate(zip(p.F, p.M)):
                    k = m.split('_')[0]
                    if k not in names: names.append(k)
                    try: q = bm.faces.new([vs[i] for i in f])
                    except ValueError: continue
                    q.material_index = names.index(k); q.smooth = True; fs.append(q); c = base[m]
                    for l, i in zip(q.loops, f):
                        l[L] = (*c[i], 1)
                        if NN is not None and fi < p.NF: l[LN] = NN[i]
                lim = math.radians(p.sharp)
                for q in fs: q.normal_update()
                for e in {e for q in fs for e in q.edges}:
                    if len(e.link_faces) == 2: a, b = e.link_faces; e.smooth = a.normal.angle(b.normal, 0) < lim
            bad = [f for f in bm.faces if f.calc_area() < 1e-9]; bmesh.ops.delete(bm, geom=bad, context='FACES_ONLY'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.triangulate(bm, faces=bm.faces[:])
            if hide: cull(bm)
            if '--parts' in sys.argv: print(n, sorted(((q.tris(), i, q.M[0]) for i, q in enumerate(s.P[n])), reverse=True)[:16], len(s.P[n]))
            s.count[n] = len(bm.faces); me = bpy.data.meshes.new(n + '_mesh'); bm.to_mesh(me); bm.free(); smooth_normals(me); me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = 0; o2 = bpy.data.objects.new(n + '_mesh', me); col.objects.link(o2); o2.parent = o
            for k in names: me.materials.append(kind_material(k))
        bpy.context.view_layer.update()
    def export(s, path):
        """The mesh goes onto the node itself, so that every piece is one node in the game."""
        for n, o in list(s.ob.items()):
            kid = next((k for k in o.children if k.name == n + '_mesh'), None)
            if not kid: continue
            m = bpy.data.objects.new(n + '.', kid.data); bpy.context.scene.collection.objects.link(m); m.parent = o.parent; m.rotation_mode = 'QUATERNION'; m.location = o.location; m.rotation_quaternion = o.rotation_quaternion
            for k in list(o.children):
                if k is not kid: k.parent = m
            bpy.data.objects.remove(kid); bpy.data.objects.remove(o); m.name = n; s.ob[n] = m
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_cameras=False, export_lights=False, export_texcoords=False, export_materials='EXPORT', export_skins=False, export_morph=False, export_vertex_color='ACTIVE')


def smooth_normals(me):
    """Corners that know their exact normal use it, the others keep what Blender makes of the sharp edges."""
    n = len(me.loops); a = np.empty(n * 3, np.float32); me.attributes['nrm'].data.foreach_get('vector', a); a = a.reshape(-1, 3); b = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', b); b = b.reshape(-1, 3)
    w = np.linalg.norm(a, axis=1) > .5; b[w] = a[w]; me.normals_split_custom_set(b.tolist()); me.attributes.remove(me.attributes['nrm'])
from mathutils import Matrix
def kind_material(k):
    """White, because the colour is in the vertices; the rest is only for the preview pictures."""
    name = k + '_v'; m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    met, ro = KIND_LOOK.get(k, (0, .95)); b.inputs['Metallic'].default_value = met; b.inputs['Roughness'].default_value = ro
    if k in ('glow', 'amber'): m.node_tree.links.new(a.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.6 if k == 'glow' else .5
    if k == 'glass': b.inputs['Alpha'].default_value = .35; m.surface_render_method = 'BLENDED'
    return m


# ---------------------------------------------------------------- pictures: several views in one row
SHOTS = {'front': (0, 6), 'side': (-90, 6), 'back': (180, 6), 'threeq': (-38, 16), 'rear': (150, 26), 'left': (90, 6), 'low': (-30, 2), 'top': (0, 80)}     # turn of the camera round the model, height angle
def light(warm=True):
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.93, .88, .80, 1); bg.inputs[1].default_value = .75
    return w
def picture(roots, out, views=('front', 'side', 'back', 'threeq'), px=420, span=1.3, mid=(0, 0, .42), tall=1.0):
    """One small Eevee picture for each view, set side by side with numpy."""
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 16; sc.eevee.use_raytracing = False; sc.eevee.use_fast_gi = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = px, int(px * tall); sc.render.image_settings.file_format = 'PNG'
    if not sc.world: light()
    cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = span * max(1, tall)
    if not cam.users_collection: sc.collection.objects.link(cam)
    sun = bpy.data.objects.get('sun') or bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.data.color = (1, .93, .82); sun.data.angle = .15
    if not sun.users_collection: sc.collection.objects.link(sun)
    sc.camera = cam; row = []; tmp = out + '.tmp.png'; mid = TURN @ A(mid)
    for v in views:
        a, h = SHOTS[v] if isinstance(v, str) else v; a, h = math.radians(a), math.radians(h); d = A(math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h)); cam.location = mid + d * 6; q = Vector(-d).to_track_quat('-Z', 'Y'); cam.rotation_euler = q.to_euler()
        l = Vector(-(d + 1.0 * A(0, 0, 1) + .8 * A(math.cos(a), math.sin(a), 0) * -1)); sun.rotation_euler = l.to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(tmp); im.colorspace_settings.name = 'Non-Color'; w, hh = im.size; b = np.empty(w * hh * 4, np.float32); im.pixels.foreach_get(b); row.append(b.reshape(hh, w, 4)); bpy.data.images.remove(im)
    os.remove(tmp); R = np.concatenate(row, 1); im = bpy.data.images.new('row', R.shape[1], R.shape[0]); im.pixels.foreach_set(R.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
def rivet(c, n, r=.014, mat=BRASS, seg=5):
    """A round nail head: five or six triangles with soft normals, because there are so many of them."""
    return lathe([(r * 1.05, -.003), (0, r * .75)], c, n, mat, seg, 89)
def around(f, ang, z0, z1, nz, pick, th=.02, c=(0, 0), sharp=60, lift=0., ts=None):
    """Cloth in a clean grid round an upright body: ang = angles (degrees, 0 = front, 90 = left), z0 and z1 the lower and upper edge (numbers or functions of the angle).
    pick(i, j) gives the material of each field, so checks and tartan are possible."""
    g = lambda q, a: q(a) if callable(q) else q; nx = len(ang); P = []
    for j in range(nz + 1):
        for a in ang: t = j / nz if ts is None else ts[j]; r = math.radians(a); P.append((math.cos(r), math.sin(r), g(z0, a) * (1 - t) + g(z1, a) * t))
    P = np.array(P); D = P * A(1, 1, 0); O = P * A(0, 0, 1) + A(*c, 0); lo, hi = np.zeros(len(P)), np.full(len(P), .6)
    for _ in range(18): m = (lo + hi) / 2; q = f(O + D * m[:, None]) < 0; lo, hi = np.where(q, m, lo), np.where(q, hi, m)
    V = O + D * lo[:, None]; N = f.normal(V); V = V + N * lift; id = lambda i, j: j * nx + i; F, M = [], []
    for j in range(nz):
        for i in range(nx - 1): F.append((id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1))); M.append(pick(i, j))
    per = [id(i, 0) for i in range(nx)] + [id(nx - 1, j) for j in range(1, nz + 1)] + [id(i, nz) for i in range(nx - 2, -1, -1)] + [id(0, j) for j in range(nz - 1, 0, -1)]; K, L = len(V), len(per)
    if abs(ang[-1] - ang[0]) % 360 < 1: per = None; V2 = V - N * th; k = len(V); V = np.concatenate([V, V2[:nx], V2[-nx:]]); F += [(id(i + 1, 0), id(i, 0), k + i, k + i + 1) for i in range(nx - 1)] + [(id(i, nz), id(i + 1, nz), k + nx + i + 1, k + nx + i) for i in range(nx - 1)]
    else: V = np.concatenate([V, (V - N * th)[per]]); F += [(per[(i + 1) % L], per[i], K + i, K + (i + 1) % L) for i in range(L)]
    M += [M[0]] * (len(F) - len(M)); p = Part(V, F, M, sharp); p.N, p.NF = np.concatenate([N, np.zeros((len(V) - len(N), 3)) + A(0, 0, 1)]), nz * (nx - 1); return p
def ear(b, t, w, d, mat, inner, face=(1, 0, 0), seg=8, tip=None, tuft=None):
    """A pointed ear, hollow in front. w wide, d deep."""
    b, t, face = A(b), A(t), unit(face); m = (b * .45 + t * .55); ax = unit(t - b); f = unit(face - ax * (face @ ax)); o = [tube([b - ax * .03, b + (t - b) * .25, m, t], [(w * .92, d), (w, d), (w * .72, d * .75), (.004, .004)], mat, seg, 5, up=f, ends='or', sharp=70)]
    q = f * d * .62; o.append(tube([b + q * .9, b + (t - b) * .25 + q, m + q * .74, b + (t - b) * .86 + q * .28], [(w * .66, d * .5), (w * .70, d * .5), (w * .44, d * .4), (.003, .003)], inner, 6, 4, up=f, ends='oo', sharp=70)); p = group(*o)
    if tip: L = np.linalg.norm(t - b); o[0].tint(tip, lambda V: ramp((V - b) @ ax, L * .55, L * .80)); p = group(*o)
    if tuft:
        s = np.cross(ax, f)
        for k in (-1, 0, 1): p = p + spike(b + q * 1.2 + s * w * .3 * k, b + (t - b) * (.52 - .10 * abs(k)) + q * 1.7 + s * w * .22 * k, w * .22, tuft, 4, .6, n=1)
    return p
def quill_coat(f, P, back, L, r, seed=0, lay=.55, mats=('quill_6f5238',), root='2b1d14', tip='c9ac80'):
    """Real quills: three-sided, thick, dark at the root and light at the tip. back: direction in which they lie down."""
    R = np.random.RandomState(seed); P = f.onto(np.asarray(P, float), 4); N = f.normal(P); V, F, wr, wt = [], [], [], []
    for p, n in zip(P, N):
        b = back(p) if callable(back) else A(back); d = unit(n * (1 - lay) + unit(b - n * (b @ n) * .6) * lay + R.normal(size=3) * .09); l = L * R.uniform(.85, 1.15); u, v, _ = frame(d); k = len(V); q = R.uniform(0, 2)
        for h, w in ((-.012, .75), (l * .45, 1.)): V += [p + d * h + (u * math.cos(q + a) + v * math.sin(q + a)) * r * w for a in (0, 2.094, 4.189)]
        V.append(p + d * l + n * l * .10); F += [(k + i, k + (i + 1) % 3, k + 3 + (i + 1) % 3, k + 3 + i) for i in range(3)] + [(k + 3 + i, k + 3 + (i + 1) % 3, k + 6) for i in range(3)]; wr += [1, 1, 1, 0, 0, 0, 0]; wt += [0, 0, 0] + [.05 + R.rand() * .25] * 3 + [.9]
    p = Part(V, F, mats[0], 80); p.T = ((hexc(root), np.array(wr) * .85), (hexc(tip), np.array(wt))); return p
def spread(c, r, n, keep, jitter=0., seed=0):
    """Even points on an ellipsoid where keep(p) is true."""
    i = np.arange(n) + .5; z = 1 - 2 * i / n; a = i * 2.399963; s = np.sqrt(1 - z * z); P = A(c) + np.stack([s * np.cos(a), s * np.sin(a), z], 1) * A(r); return P[[bool(keep(p)) for p in P]]
def recolor(p, seg, pick):
    """Colours for the fields of a tube: pick(section, side)."""
    p.M = [pick(i // seg, i % seg) for i in range(len(p.F))]; return p


# ---------------------------------------------------------------- the simple version for phones: build.py -- <set>/<id> --simple
# The same model from the same code with fewer sides. Eyes, nose, goggles, patches and patterns stay; stitches, nails, claws and seams go.
SIMPLE = '--simple' in sys.argv
if SIMPLE:
    NONE = lambda *a, **k: Part(np.zeros((0, 3)), [], BLACK)
    _blob, _shell, _tubeF, _latheF, _ballF, _ringF, _strapF, _patchF, _capF, _quillF, _pawF, _addF, _endF, _legsF = blob, shell, tube, lathe, ball, ring, strap, patch, capcap, quill_coat, paw, Model.add, scarf_end, legs
    less = lambda n, k=.62, lo=3: max(lo, int(round(n * k)))
    def blob(f, mat, tris=500, paint=(), sym=False, res=46, sharp=70): return _blob(f, mat, max(30, int(tris * .36)), paint, sym, res, sharp)
    def shell(f, reg, mat, tris=400, th=.02, res=44, paint=(), trim=None, sym=False, sharp=60, lined=None): return _shell(f, reg, mat, max(50, int(tris * .36)), th, res, paint, None, sym, sharp, lined)
    def tube(pts, rad, mat, seg=8, n=None, up=None, ends='rr', sharp=60, twist=0):
        one = isinstance(mat, str); r = np.max(np.asarray(rad, float)); s = less(seg)
        if n and one: n = less(n, .6, 2)
        elif not n and len(pts) > 14:
            k = list(range(0, len(pts) - 1, 2)) + [len(pts) - 1]; pts = np.asarray(pts, float)[k]; mat = mat if one else list(mat)[::2]
            if np.ndim(rad): rad = np.asarray(rad, float)[k]
        p = _tubeF(pts, rad, mat, s, n, up, ends.replace('r', 'f') if r < .045 else ends, sharp, twist); p.side = s; return p
    def lathe(prof, c, axis, mat=None, seg=12, sharp=35, up=(0, 0, 1)): return _latheF(prof, c, axis, mat, less(seg, .65, 5), sharp, up)
    def ball(c, r, mat, seg=10, rings=6, rot=(0, 0, 0), sharp=80): return _ballF(c, r, mat, less(seg, .7, 5), less(rings, .67, 3), rot, sharp)
    def ring(c, axis, R, r, mat, seg=16, sec=6, sx=1, part=1., start=0., up=(0, 0, 1)): p = _ringF(c, axis, R, r, mat, less(seg, .6, 6), 3, sx, part, start, up); p.side = 3; return p
    def strap(f, pts, w, mat, th=.016, n=16, closed=False, stripes=None, skew=.0, sink=.012, sharp=35, normal=None): return _strapF(f, pts, w, mat, th, less(n, .55, 3), closed, stripes, skew, sink, sharp, normal)
    def patch(f, c, w, h, mat, rot=0, th=.012, nx=3, ny=3, up=(0, 0, 1), jit=.12, seed=0, sink=.012): return _patchF(f, c, w, h, mat, rot, th, min(nx, 2), min(ny, 2), up, jit, seed, sink)
    def sewn(f, c, w, h, mat, rot=0, seed=0, n=(3, 3), th=.010, up=(0, 0, 1), thread=THREAD, sw=.006, sl=.026, nx=3, ny=3, jit=.09): return patch(f, c, w, h, mat, rot, th, nx, ny, up, jit, seed)
    def goggles(f, at, look, r, strap_pts=None, strap_mat=LEATHER2, lens='gloss_3b4746', gap=.0, w=.046, depth=.05, seg=12, side=None):
        at, look = A(at), unit(look); prof = [(r * .92, -depth), (r * .92, -.012), (r * 1.12, -.012, BRASS), (r * 1.12, .016), (r * .82, .020), (r * .80, .004, lens), (0, .022)]; out = [_latheF(prof, at * A(1, y, 1), look * A(1, y, 1), LEATHER2, 8, 40) for y in (1, -1)]
        out.append(_tubeF([at + A(.0, -r * .95, .0), at * A(1, -1, 1) + A(.0, r * .95, .0)], [(.012, .016)] * 2, DARKBRASS, 3, ends='oo'))
        if strap_pts: out.append(strap(f, strap_pts, w, strap_mat, .014, 16))
        return group(*out)
    def look_eye(c, r, look, ball_='gloss_171012', iris='gloss_5a3217', pupil=BLACK, a=(52, 34), hi=(.75, .55), seg=10, big=.36):
        g = lambda d: (r * math.sin(math.radians(d)), r * math.cos(math.radians(d))); u, v, n = frame(look); s = math.sin(math.radians(a[1] * .8))
        return _latheF([(*g(98), ball_), (*g(a[0]), iris or ball_), (*g(a[1]), pupil), (0, r)], c, look, ball_, 8, 80) + _capF(c, r, n + (v * hi[0] + u * hi[1]) * s, a[1] * big, WHITE, 5, 1.05, rings=1)
    def button(c, n, r, mat, thread=THREAD, seg=10, th=.014): return _latheF([(r, -.004), (r * .9, th), (0, th * .7)], c, n, mat, 6, 40)
    def spike(a, b, r, mat, seg=6, flat=1., up=None, bend=(0, 0, 0), n=3): a, b = A(a), A(b); return _tubeF([a, (a + b) / 2 + A(bend), b], [(r, r * flat), (r * .85, r * .85 * flat), (0, 0)], mat, 4 if r > .03 else 3, up=up, ends='oo', sharp=80)
    def legs(mat, boot, sole=None, r=(.115, .10, .085), foot=(.115, .062, .068), cuffs=None, y0=.125, bare=False, seg=9, tris=150): return _legsF(mat, boot, None, r, foot, None, y0, bare, seg, 80)      # hidden in the kart
    def paw(y, mat, r=.052, fingers=3, fat=.027, claws=None, long=1., spread=.036, tris=190): return _pawF(y, mat, r, fingers, fat, None, long, spread, tris)
    def scarf_end(pts, w, th, mats, n=8, seg=6, up=(0, 0, 1), fringe=5, fl=.06, fm=None): return _endF(pts, w, th, mats, n, seg, up, min(fringe, 3), fl, fm)
    def quill_coat(f, P, back, L, r, seed=0, lay=.55, mats=('quill_6f5238',), root='2b1d14', tip='c9ac80'): 
        """Each quill a pyramid of three triangles, two of three quills, a little thicker."""
        P = np.asarray(P, float); p = _quillF(f, P[np.arange(len(P)) % 3 != 1], back, L * 1.05, r, seed, lay, mats, root, tip); V, F, wr, wt = [], [], [], []
        for k in range(0, len(p.V), 7):
            q = p.V[k:k + 7]; c, m = q[:3].mean(0), q[3:6].mean(0); j = len(V); V += [c + (e - m) * 1.45 for e in q[3:6]] + [q[6]]; F += [(j + i, j + (i + 1) % 3, j + 3) for i in range(3)]; wr += [.45, .45, .45, 0]; wt += [0, 0, 0, .9]
        o = Part(V, F, mats[0], 80); o.T = ((hexc(root), np.array(wr)), (hexc(tip), np.array(wt))); return o
    def recolor(p, seg, pick): seg = getattr(p, 'side', seg); p.M = [pick(i // seg, i % seg) for i in range(len(p.F))]; return p
    def feather(o, a0, a1, L, w, mat, y=0., th=.018, n=6, seg=6, dx=-1): P = arc(o, a0, a1, L, 3, y, dx); return _tubeF(P, [(th * .6, w * .45), (th, w * .95), (th, w * .9), (0, 0)], mat, 4, up=(0, 0, 1), ends='oo', sharp=50)
    _aroundF = around
    def around(f, ang, z0, z1, nz, pick, th=.02, c=(0, 0), sharp=60, lift=0.):
        """Rows and columns of the same colours become one."""
        ang = list(ang); nx = len(ang) - 1; col = [tuple(pick(i, j) for j in range(nz)) for i in range(nx)]; row = [tuple(pick(i, j) for i in range(nx)) for j in range(nz)]
        def runs(k, most):
            o = [0]
            for i in range(1, len(k)):
                if k[i] != k[i - 1] or i - o[-1] >= most: o.append(i)
            return o
        I, J = runs(col, 3), runs(row, 4); return _aroundF(f, [ang[i] for i in I] + [ang[-1]], z0, z1, len(J), lambda i, j: pick(I[i], J[j]), th, c, sharp, lift, [j / nz for j in J] + [1.])
    stitch = stitches = rivet = NONE
    def _only(p):
        o = []
        for e in p.all():
            if e.F: c = Part(e.V, e.F, e.M, e.sharp); c.T, c.N, c.NF = e.T, e.N, e.NF; o.append(c)
        return o
    Model.add = lambda s, joint, *parts: _addF(s, joint, *[q for p in parts for q in _only(p)])
