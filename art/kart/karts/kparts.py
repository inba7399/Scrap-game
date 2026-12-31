"""What karts are made of: wheels, planks, lamps, pipes, gears, seats, pennants. Axes as in klib: +X forward, +Y left, +Z up, standing on z = 0."""
from klib import *

OAK, WALNUT, DARKWOOD, PINE = 'wood_b98a54', 'wood_6b4226', 'wood_452c1c', 'wood_d2a86e'


class Kart(Model):
    """sx, sz: where the hips go. The steering wheel is always at the same place in front of the seat, so every racer fits every kart.
    Meshes: body, four wheels, wheel, flag = 7. wheel_node=False puts the steering wheel into the body mesh (when a kart has another moving piece)."""
    def __init__(s, id, sx=-.24, sz=.52, front=(.66, .60, .26, .21), back=(-.68, .585, .32, .26), wheel_node=True):
        super().__init__(id); s.S = A(sx, 0, sz); s.front, s.back = front, back; s.joint('body', None, 0, 0, 0); s.joint('seat', 'body', *s.S)
        for n, (x, y, r, w), k in (('wheelFL', front, 1), ('wheelFR', front, -1), ('wheelBL', back, 1), ('wheelBR', back, -1)): s.joint(n, None, x, y * k, r)
        s.W = s.S + A(.42, 0, .33); s.joint('column', 'body', *s.W, rest=(0, TILT, 0)); s.joint('wheel', 'column', *s.W, rest=(0, TILT, 0)); s.steer = 'wheel' if wheel_node else 'body'
    def wheels(s, fn):
        """fn(radius, width, front) makes a wheel round the origin with its outside to +Y."""
        for n, (x, y, r, w), k in (('wheelFL', s.front, 1), ('wheelFR', s.front, -1), ('wheelBL', s.back, 1), ('wheelBR', s.back, -1)): p = fn(r, w, n[5] == 'F'); s.add(n, (p if k > 0 else p.mirror()).move(x, y * k, r))
        for x, y, r, w in (s.front, s.back): s.add('body', cyl((x, -y, r), (x, y, r), .026, 'aged_5d5a58', seg=6))
    def pipes(s, l, r): s.joint('pipeL', 'body', *l); s.joint('pipeR', 'body', *r)
    def steering(s, rim='leather_51301f', spokes=BRASS, hub=BRASS, n=3):
        R = rotm((0, TILT, 0)); f = -R[:, 0]; u = R[:, 2]; v = A(0, 1, 0); out = [ring(s.W, f, RIM, .018, rim, 14, 5, up=u), lathe([(.034, -.03), (.036, .0), (.022, .012), (0, .014)], s.W, f, hub, 8, 50)]
        for i in range(n): a = 2 * math.pi * i / n - math.pi / 2 * (n == 3); d = v * math.cos(a) + u * math.sin(a); out.append(tube([s.W + d * .02, s.W + d * RIM], [(.013, .006), (.009, .006)], spokes, 4, up=f, ends='oo', sharp=40))
        s.add(s.steer, *out); s.add('body', cyl(s.W - f * .02, s.W - f * .34, .016, STEEL, seg=6))
    def flag(s, at, h, mast=BRASS, w=.26, hh=.15, r=.010, knob=BRASS):
        """A small pennant in pure white: the game gives it the player's colour. Pivot at the mast."""
        at = A(at); t = at + A(0, 0, h); s.add('body', cyl(at, t, r, mast, seg=5), ball(t + A(0, 0, .012), .020, knob, 6, 4)); s.joint('flag', 'body', *(t - A(0, 0, .02 + hh / 2)))
        o = t - A(0, 0, .02); n = 5; V, F = [], []
        for k in (1, -1):
            for i in range(n + 1): q = i / n; x = -w * q; y = .016 * math.sin(q * 5.5) + k * .004; g = hh / 2 * (1 - q * .82); V += [o + A(x, y, -hh / 2 + g), o + A(x, y, -hh / 2 - g)]
        m = 2 * (n + 1)
        for i in range(n): a, b, c, d = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2; F += [(a, b, c, d), (m + a, m + d, m + c, m + b)]
        per = [2 * i for i in range(n + 1)] + [2 * i + 1 for i in range(n, -1, -1)]; F += [(per[i], per[(i + 1) % len(per)], m + per[(i + 1) % len(per)], m + per[i]) for i in range(len(per))]
        s.add('flag', Part(V, F, 'cloth_ffffff', 40)); return t


# ---- lofts and planks
def loft(R, mat, closed=True, caps=(True, True), sharp=40):
    """Rings of points (equal counts) one after the other."""
    R = [np.asarray(r, float) for r in R]; n = len(R[0]); V = np.concatenate(R); F, M = [], []; m = lambda i, j: mat if isinstance(mat, str) else mat(i, j)
    for i in range(len(R) - 1):
        for j in range(n if closed else n - 1): k = (j + 1) % n; F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j)); M.append(m(i, j))
    if caps[0]: F.append(tuple(range(n))[::-1]); M.append(m(0, 0))
    if caps[1]: F.append(tuple((len(R) - 1) * n + j for j in range(n))); M.append(m(len(R) - 2, 0))
    p = Part(V, F, M, sharp); c = R[0].mean(0); k = n // 2; a, b, d = R[0][k - 1], R[0][k], R[1][k - 1]
    if np.cross(b - a, d - a) @ ((a + b) / 2 - c) < 0: p.F = [f[::-1] for f in p.F]
    return p
def arch(hw, zb, zt, k=.72):
    """An arched bonnet section: s 0 (right foot) .. 1 (left foot). hw, zb, zt are functions of x or numbers."""
    f = lambda q, x: q(x) if callable(q) else q
    def at(x, s): a = math.pi * s; c, d = -math.cos(a), math.sin(a); return A(x, f(hw, x) * np.sign(c) * abs(c) ** k, f(zb, x) + (f(zt, x) - f(zb, x)) * max(d, 0) ** k)
    return at
def oval(hw, hh, zc, k=1.):
    """A closed section, s 0..1 starting at the bottom, going up the right side and down the left."""
    f = lambda q, x: q(x) if callable(q) else q
    def at(x, s): a = 2 * math.pi * s; c, d = -math.sin(a), -math.cos(a); return A(x, f(hw, x) * np.sign(c) * abs(c) ** k, f(zc, x) + f(hh, x) * np.sign(d) * abs(d) ** k)
    return at
def planks(at, xs, ss, mat, gap=.004, bev=.009, seed=0, amt=.16, inner=None, th=.03, ends=True):
    """Boards laid along x on a section function. ss: list of (from, to) or the seams. Each board has rounded long edges and its own shade."""
    out = []; ss = [q for q in ss] if np.ndim(ss[0]) else [(ss[i], ss[i + 1]) for i in range(len(ss) - 1)]
    for i, (s0, s1) in enumerate(ss):
        rings_ = []; cen = []
        for x in xs:
            p = np.array([at(x, s) for s in np.linspace(s0, s1, 21)]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); g = lambda q: A(*[np.interp(q, L, p[:, k]) for k in range(3)])
            t = unit(g(L[-1]) - g(0)); n = unit(np.cross(A(1, 0, 0), t)); b = min(bev, L[-1] * .2)     # outwards, because the section runs right -> top -> left
            rings_.append([g(gap) - n * th, g(gap) - n * b, g(gap + b), g(L[-1] / 2) + n * .002, g(L[-1] - gap - b), g(L[-1] - gap) - n * b, g(L[-1] - gap) - n * th]); cen.append(n)
        m = mat if isinstance(mat, str) else mat[i % len(mat)]
        R = np.array(rings_); V = R.reshape(-1, 3); k = 7; F = [(a * k + j, a * k + j + 1, (a + 1) * k + j + 1, (a + 1) * k + j) for a in range(len(xs) - 1) for j in range(k - 1)]
        if ends: F += [tuple(range(k))[::-1], tuple((len(xs) - 1) * k + j for j in range(k))]
        p = Part(V, F, m, 38)
        if np.cross(V[3] - V[2], V[k + 2] - V[2]) @ cen[0] < 0: p.F = [f[::-1] for f in p.F]
        out.append(vary(p, seed + i, amt))
    return group(*out)
def lining(at, xs, s0, s1, mat, n=12, d=.014):
    """Dark skin just under the boards, seen in the seams."""
    p = loft([[at(x, s) for s in np.linspace(s0, s1, n + 1)] for x in xs], mat, False, (False, False)); c = np.mean(p.V, 0); return p.tf(lambda V: V + (c * A(0, 1, 1) + V * A(1, 0, 0) - V) / np.maximum(.05, np.linalg.norm((V - c) * A(0, 1, 1), axis=1))[:, None] * d)
def band(at, x, w, mat, s0=0., s1=1., n=14, lift=.012, sharp=35):
    """A metal strip over the body at x."""
    R = []
    for s in np.linspace(s0, s1, n + 1):
        p = at(x, s); t = unit(at(x, min(s + .01, 1)) - at(x, max(s - .01, 0))); d = unit(np.cross(A(1, 0, 0), t)); R.append([p - A(w / 2, 0, 0) - d * .01, p - A(w / 2, 0, 0) + d * lift, p + A(w / 2, 0, 0) + d * lift, p + A(w / 2, 0, 0) - d * .01])
    p = loft(R, mat, False, (False, False), sharp); f = p.F[1]; up = p.V[1] - p.V[0]
    if np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]) @ up < 0: p.F = [g[::-1] for g in p.F]
    return p


# ---- wheels, outside to +Y
def tyre(r, w, seg=17, mat=TYRE, inner=.66):
    p = [(inner, -.40), (.82, -.50), (.95, -.40), (1, -.16), (1, .16), (.95, .40), (.82, .50), (inner, .40)]
    t = lathe([(a * r, b * w) for a, b in p], (0, 0, 0), (0, 1, 0), mat, seg, 50); return t.tint('6d6258', lambda V: .30 * ramp(np.hypot(V[:, 0], V[:, 2]), r * .93, r * 1.0))
def spoked(r, w, rim=BRASS, spoke=BRASS, hub=BRASS, n=8, seg=17, sw=.030, inner=.66, cap_=BRASS):
    out = [tyre(r, w, seg, inner=inner)]; i = inner * r
    out.append(lathe([(i * .84, -.30 * w), (i * 1.01, -.38 * w), (i * 1.03, .41 * w), (i * .84, .36 * w), (i * .84, -.30 * w)], (0, 0, 0), (0, 1, 0), rim, seg, 35))
    for k in range(n): a = 2 * math.pi * (k + .5) / n; d = A(math.cos(a), 0, math.sin(a)); out.append(tube([d * i * .16 + A(0, w * .18, 0), d * i * .90 + A(0, w * .10, 0)], [(sw, w * .11), (sw * .72, w * .09)], spoke, 4, up=(0, 1, 0), ends='oo', sharp=30))
    out.append(lathe([(0, -.36 * w), (i * .26, -.34 * w), (i * .30, w * .32), (i * .20, w * .46, cap_), (i * .12, w * .56), (0, w * .58)], (0, 0, 0), (0, 1, 0), hub, 9, 35)); return group(*out)


# ---- fittings
def lamp(c, d, r, lens='glow_ffcf7a', shell_=BRASS, seg=12, deep=1.):
    """A round headlamp: bowl, rim, glowing glass."""
    return lathe([(0, -r * .95 * deep), (r * .45, -r * .85 * deep), (r * .88, -r * .35 * deep), (r * .96, 0), (r * 1.10, .0), (r * 1.10, r * .20), (r * .94, r * .26), (r * .88, r * .16, lens), (r * .55, r * .30), (0, r * .36)], c, d, shell_, seg, 40)
def bulb(c, d, r, lens, rim):
    """A small round tail light."""
    return lathe([(r * 1.2, -r * .5), (r * 1.2, r * .15), (r * .92, r * .25, lens), (0, r * .75)], c, d, rim, 9, 60)
def gear(c, n, R, teeth, th, mat, hole=.55, hub=None, spokes=0, tooth=.16, up=(0, 0, 1), back=True):
    """A cogwheel with a real hole."""
    u, v, n = frame(n, up); c = A(c); O, I = [], []; K = teeth * 4
    for i in range(K): a = 2 * math.pi * (i + (.18 if i % 4 == 1 else -.18 if i % 4 == 2 else 0)) / K; d = u * math.cos(a) + v * math.sin(a); O.append(d * R * (1 if i % 4 in (1, 2) else 1 - tooth)); I.append(d * R * hole)
    O, I = np.array(O), np.array(I); h = n * th / 2; V = np.concatenate([c + O + h, c + I + h, c + O - h, c + I - h]); F = []
    for i in range(K):
        j = (i + 1) % K; F += [(i, j, K + j, K + i), (j, i, 2 * K + i, 2 * K + j), (K + i, K + j, 3 * K + j, 3 * K + i)]
        if back: F.append((2 * K + j, 2 * K + i, 3 * K + i, 3 * K + j))
    p = Part(V, F, mat, 30)
    for k in range(spokes): a = 2 * math.pi * (k + .5) / spokes; d = u * math.cos(a) + v * math.sin(a); p = p + tube([c + d * R * .1, c + d * R * (hole + .06)], [(R * .09, th * .36)] * 2, mat, 4, up=n, ends='oo', sharp=30)
    if hub: p = p + lathe([(0, -th * .7), (R * .24, -th * .7), (R * .24, th * .5), (R * .17, th * .8), (R * .08, th * .8), (0, th * .72)], c, n, hub, 10, 35)
    return p
def pipe(pts, r, mat=COPPER, seg=7, collars=(), end=True, n=None, inside='aged_1a1513'):
    """A pipe with collars at the given places 0..1 and an open, dark mouth."""
    q = curve(pts, n or max(4, 3 * (len(pts) - 1))); out = [tube(q, r, mat, seg, ends='fo' if end else 'ff', sharp=50)]
    for t in collars: i = t * (len(q) - 1); a = int(min(i, len(q) - 2)); c = q[a] + (q[a + 1] - q[a]) * (i - a); d = unit(q[a + 1] - q[a]); out.append(lathe([(r * .9, -r * .30), (r * 1.28, -r * .30), (r * 1.28, r * .30), (r * .9, r * .30)], c, d, mat, seg, 35))
    if end: d = unit(q[-1] - q[-2]); out.append(lathe([(r * .98, -r * .7), (r * 1.36, -r * .6), (r * 1.40, r * .1), (r * 1.08, r * .12, inside), (0, -r * 1.2)], q[-1], d, mat, seg, 35))
    return group(*out)
def fix_front(p, n):
    """Flat marks look the way of n."""
    for q in p.all():
        if len(q.F) == 1:
            f = q.F[0]; w = np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]])
            if w @ A(n) < 0: q.F = [f[::-1]]
def gauge(c, n, r, needle=40, rim=BRASS, face='paper_f2e8d2', seg=12, up=(0, 0, 1), red=True):
    """A dial with ticks and a needle."""
    u, v, d = frame(n, up); c = A(c); p = lathe([(r * 1.02, -r * .5), (r * 1.16, -r * .3), (r * 1.16, r * .10), (r * 1.02, r * .16), (r * .94, r * .02, face), (0, r * .02)], c, n, rim, seg, 35); o = c + d * r * .035; q = lambda a: u * math.sin(math.radians(a)) + v * math.cos(math.radians(a))
    for a in (-120, -60, 0, 60, 120): p = p + Part([o + q(a) * r * .84 + q(a + 90) * r * .06, o + q(a) * r * .84 - q(a + 90) * r * .06, o + q(a) * r * .58 - q(a + 90) * r * .045, o + q(a) * r * .58 + q(a + 90) * r * .045], [(0, 1, 2, 3)], 'paper_b8352c' if red and a > 100 else 'paper_2c241f', 30)
    a = needle; p = p + Part([o + d * .004 + q(a) * r * .74, o + d * .004 + q(a - 90) * r * .09, o + d * .004 - q(a) * r * .2, o + d * .004 + q(a + 90) * r * .09], [(0, 3, 2, 1)], 'paint_b8352c', 30) + rivet(o + d * .004, n, r * .11, rim, 6); fix_front(p, n); return p
def bench(S, mat='leather_7a2e25', w=.56, top=.24, back=-.30, n=4, lean=8, seg=6):
    """A padded seat: cushion and a backrest of upright rolls."""
    out = [box(S + A(-.02, 0, -.135), (.22, w / 2, .055), mat, bev=.04)]; r = w / n / 2; t = math.tan(math.radians(lean))
    for i in range(n): y = (i - (n - 1) / 2) * r * 2; h = top - .05 * abs(i - (n - 1) / 2) ** 1.5 / 2; b = S + A(back + .04, y, -.12); out.append(tube([b, b + A(-t * .2, 0, .2), S + A(back + .04 - t * (h + .12), y, h)], [(r * 1.06, .045)] * 3, mat, seg, up=(1, 0, 0), ends='or', sharp=60))
    return group(*out)
def panel(out, y, th, mat, bev=.008):
    """An outline in the side view (x forward, z up) made thick, its outside to the side of y."""
    k = 1 if y > 0 else -1; return slab([(-x * k, z) for x, z in out], th, (0, y, 0), (0, k, 0), mat, bev=bev)
def front_plate(at, x, d, mat, th=.03, n=13, s0=0., s1=1., grow=1., bev=.008):
    """The section of a body as a plate at x, facing d = 1 (forward) or -1 (back)."""
    P = [at(x, s) for s in np.linspace(s0, s1, n)]; return slab([(p[1] * d * grow, p[2]) for p in P], th, (x, 0, 0), (d, 0, 0), mat, bev=bev)
def tile(c, h, mat):
    """A plain box of twelve triangles."""
    c, h = A(c), A(h); V = [c + h * A(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; p = Part(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, 30); fix(p); return p
def rail(pts, r, mat, n=12, seg=5): return tube(pts, r, mat, seg, n, sharp=60)


# ---- bodies
def tubefield(hw, hh, zc, k=1., x0=-1., x1=1.):
    """The field of a body with sections as in oval(); for patches and stitches."""
    f = lambda q, x: q(x) if callable(q) else q
    def fn(P): a, b = f(hw, P[..., 0]), f(hh, P[..., 0]); q = (np.abs(P[..., 1] / a) ** (2 / k) + np.abs((P[..., 2] - f(zc, P[..., 0])) / b) ** (2 / k)) ** (k / 2) - 1; return np.maximum(q * np.minimum(a, b), np.maximum(P[..., 0] - x1, x0 - P[..., 0]))
    return Field(fn, (x0, -.5, .1), (x1, .5, 1.1))
def opening(cx, rx, ry, z0, k=2.6):
    """The hole where the driver sits: negative inside. Seen from above a rounded box."""
    return Field(lambda P: np.maximum(((np.abs((P[..., 0] - cx) / rx) ** k + np.abs(P[..., 1] / ry) ** k) ** (1 / k) - 1) * min(rx, ry), z0 - P[..., 2]), (-9,) * 3, (9,) * 3)
def rim_points(f, cx, rx, ry, n, k=2.6, z1=1.2, z0=.45, grow=1.):
    """The edge of that hole on the surface of f."""
    out = []
    for i in range(n): a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); out.append((cx + rx * grow * np.sign(c) * abs(c) ** (2 / k), ry * grow * np.sign(s) * abs(s) ** (2 / k), 0))
    P = np.array(out); lo, hi = np.full(n, z0), np.full(n, z1)
    for _ in range(18): m = (lo + hi) / 2; q = f(P + m[:, None] * A(0, 0, 1)) < 0; lo, hi = np.where(q, m, lo), np.where(q, hi, m)
    return P + lo[:, None] * A(0, 0, 1)
def tub(P, floor, mat, shrink=.9, fl=None):
    """Inside of the cockpit, seen from above: walls down from the edge points and a floor."""
    P = np.asarray(P); n = len(P); c = P.mean(0); Q = (P - c) * A(shrink, shrink, 0) + c; Q[:, 2] = floor; V = np.concatenate([P, Q, [A(c[0], c[1], floor)]]); up = np.sum(np.cross(P - c, np.roll(P, -1, 0) - c)[:, 2]) > 0
    F = [(i, n + i, n + (i + 1) % n, (i + 1) % n) if up else ((i + 1) % n, n + (i + 1) % n, n + i, i) for i in range(n)] + [(n + i, 2 * n, n + (i + 1) % n)[::1 if not up else -1] for i in range(n)]
    p = Part(V, F, [mat] * n + [fl or mat] * n, 50); m = p.F[-1]; w = np.cross(V[m[1]] - V[m[0]], V[m[2]] - V[m[0]])
    if w[2] < 0: p.F = p.F[:n] + [q[::-1] for q in p.F[n:]]
    q = p.F[0]; w = np.cross(V[q[1]] - V[q[0]], V[q[2]] - V[q[0]])
    if w @ (c - V[q[0]]) < 0: p.F = [g[::-1] for g in p.F[:n]] + p.F[n:]
    return p
def closed(P, r, mat, seg=6): return tube(np.vstack([P, P[:1]]), r, mat, seg, up=(0, 0, 1), ends='oo', sharp=60)
def disc_wheel(r, w, bands, seg=17, inner=.70, tyre_mat=TYRE, hub=None):
    """A wheel with a turned disc: bands = (share of the inner radius, height as share of w, material) from the rim to the middle."""
    i = inner * r; p = [(i * 1.01, -.36 * w), (i * 1.02, .38 * w, bands[0][2])] + [(i * a, h * w, m) for a, h, m in bands]; out = [tyre(r, w, seg, tyre_mat, inner), lathe(p + [(0, bands[-1][1] * w)], (0, 0, 0), (0, 1, 0), bands[0][2], seg, 35), lathe([(0, -.22 * w), (i * .98, -.30 * w)], (0, 0, 0), (0, 1, 0), bands[0][2], 10, 35).tf(lambda V: V, True)]
    if hub: out.append(hub(i, w))
    return group(*out)
def spoonshape(a, b, bowl, r, mat, seg=6):
    """A spoon from the end of the handle a to the tip of the bowl b."""
    a, b = A(a), A(b); d = b - a; return tube([a, a + d * .3, a + d * .60, a + d * .70, a + d * .84, a + d * .96, b], [(r * 1.2, r), (r, r), (r, r), (bowl * .75, r * 1.2), (bowl, r * 1.5), (bowl * .6, r * 1.2), (.004, .004)], mat, seg, 12, sharp=60)


# ---------------------------------------------------------------- the simple version for phones (see SIMPLE in klib): the same karts from cheaper fittings
if SIMPLE:
    from klib import _tubeF, _latheF
    _planksF, _frontF, _gaugeF, _discF, _slabF, _Kart = planks, front_plate, gauge, disc_wheel, slab, Kart.steering
    def box(c, h, mat, rot=(0, 0, 0), bev=0): return tile((0, 0, 0), h, mat).rot(rot).move(*c)
    def cyl(a, b, r, mat, r2=None, seg=10, bev=.0): return tube([a, b], [r, r if r2 is None else r2], mat, 6 if r < .05 else 9, ends='ff', sharp=50)
    def slab(out, th, o, n, mat, up=(0, 0, 1), side=None, bev=.0, dome=0.): return _slabF(out, th, o, n, mat, up, side, 0., dome)
    def panel(out, y, th, mat, bev=0): k = 1 if y > 0 else -1; return slab([(-x * k, z) for x, z in out], th, (0, y, 0), (0, k, 0), mat)
    def front_plate(at, x, d, mat, th=.03, n=13, s0=0., s1=1., grow=1., bev=0):
        P = [at(x, s) for s in np.linspace(s0, s1, max(8, n * 2 // 3))]; return slab([(p[1] * d * grow, p[2]) for p in P], th, (x, 0, 0), (d, 0, 0), mat)
    def planks(at, xs, ss, mat, gap=.004, bev=.009, seed=0, amt=.16, inner=None, th=.03, ends=True):
        """Boards of three faces: the top and the two edges in the seams."""
        out = []; ss = [q for q in ss] if np.ndim(ss[0]) else [(ss[i], ss[i + 1]) for i in range(len(ss) - 1)]; k = 5
        for i, (s0, s1) in enumerate(ss):
            V = []
            for x in xs:
                p = np.array([at(x, s) for s in np.linspace(s0, s1, 5)]); t = unit(p[-1] - p[0]); n = unit(np.cross(A(1, 0, 0), t)); a, b = p[0] + t * gap, p[-1] - t * gap; V += [a - n * .018, a, p[2] + n * .002, b, b - n * .018]
            V = np.array(V); F = [(a * k + j, a * k + j + 1, (a + 1) * k + j + 1, (a + 1) * k + j) for a in range(len(xs) - 1) for j in range(k - 1)]; m = mat if isinstance(mat, str) else mat[i % len(mat)]
            if ends: F += [tuple(range(k))[::-1], tuple((len(xs) - 1) * k + j for j in range(k))]
            p = Part(V, F, m, 38)
            if np.cross(V[2] - V[1], V[k + 1] - V[1]) @ n < 0: p.F = [f[::-1] for f in p.F]
            out.append(vary(p, seed + i, amt))
        return group(*out)
    _bandF, _liningF = band, lining
    def band(at, x, w, mat, s0=0., s1=1., n=14, lift=.012, sharp=35): return _bandF(at, x, w, mat, s0, s1, max(2, n // 2 if s1 - s0 > .5 else 2), lift, sharp)
    def lining(at, xs, s0, s1, mat, n=12, d=.014): return _liningF(at, xs, s0, s1, mat, 7, d)
    def tyre(r, w, seg=17, mat=TYRE, inner=.66): return _latheF([(inner * r, -.42 * w), (r, -.45 * w), (r, .45 * w), (inner * r, .42 * w)], (0, 0, 0), (0, 1, 0), mat, 12, 50).tint('6d6258', lambda V: .30 * ramp(np.hypot(V[:, 0], V[:, 2]), r * .93, r * 1.0))
    def spoked(r, w, rim=BRASS, spoke=BRASS, hub=BRASS, n=8, seg=17, sw=.030, inner=.66, cap_=BRASS):
        i = inner * r; out = [tyre(r, w, inner=inner), _latheF([(i * 1.03, .40 * w), (i * .82, .34 * w), (i * .84, -.34 * w)], (0, 0, 0), (0, 1, 0), rim, 12, 35)]; n = min(n, 6)
        for k in range(n): a = 2 * math.pi * (k + .5) / n; d = A(math.cos(a), 0, math.sin(a)); out.append(_tubeF([d * i * .16 + A(0, w * .16, 0), d * i * .90 + A(0, w * .10, 0)], [(sw * 1.2, w * .11), (sw * .9, w * .09)], spoke, 3, up=(0, 1, 0), ends='oo', sharp=30))
        out.append(_latheF([(0, -.34 * w), (i * .28, w * .32), (i * .16, w * .50, cap_), (0, w * .56)], (0, 0, 0), (0, 1, 0), hub, 6, 35)); return group(*out)
    def disc_wheel(r, w, bands, seg=17, inner=.70, tyre_mat=TYRE, hub=None):
        i = inner * r; keep = [bands[0]] + [b for a, b in zip(bands, bands[1:]) if b[2] != a[2]]; keep = keep[:3] + keep[-1:] if len(keep) > 4 else keep if len(keep) > 1 else [bands[0], bands[-1]]; p = [(i * 1.02, .38 * w, keep[0][2])] + [(i * a, h * w, m) for a, h, m in keep]
        return group(tyre(r, w, seg, tyre_mat, inner), _latheF(p + [(0, bands[-1][1] * w)], (0, 0, 0), (0, 1, 0), keep[0][2], 12, 35), _latheF([(0, -.22 * w), (i * .98, -.30 * w)], (0, 0, 0), (0, 1, 0), keep[0][2], 12, 35), *([hub(i, w)] if hub else []))
    def lamp(c, d, r, lens='glow_ffcf7a', shell_=BRASS, seg=12, deep=1.): return _latheF([(r * .5, -r * .9 * deep), (r * 1.10, r * .12), (r * .92, r * .20, lens), (0, r * .40)], c, d, shell_, 7, 40)
    def bulb(c, d, r, lens, rim): return _latheF([(r * 1.2, -r * .5), (r * 1.2, r * .2, lens), (0, r * .75)], c, d, rim, 6, 60)
    def gear(c, n, R, teeth, th, mat, hole=.55, hub=None, spokes=0, tooth=.16, up=(0, 0, 1), back=True):
        """Teeth as points: a front, an edge and the hole."""
        u, v, n = frame(n, up); c = A(c); K = teeth * 2; O = np.array([(u * math.cos(2 * math.pi * i / K) + v * math.sin(2 * math.pi * i / K)) * R * (1.04 if i % 2 else 1 - tooth * 1.1) for i in range(K)]); I = np.array([o / np.linalg.norm(o) * R * hole for o in O]); h = n * th / 2; V = np.concatenate([c + O + h, c + I + h, c + O - h, c + I - h]); F = []
        for i in range(K):
            j = (i + 1) % K; F += [(i, j, K + j, K + i)] * (hole > .35) + [(j, i, 2 * K + i, 2 * K + j)]
            if back: F.append((2 * K + j, 2 * K + i, 3 * K + i, 3 * K + j))
        if hole <= .35: V = np.vstack([V, [c + h]]); F += [(i, (i + 1) % K, len(V) - 1) for i in range(K)]
        p = Part(V, F, mat, 30)
        for k in range(spokes): a = 2 * math.pi * (k + .5) / spokes; d = u * math.cos(a) + v * math.sin(a); p = p + _tubeF([c, c + d * R * (hole + .06)], [(R * .09, th * .36)] * 2, mat, 3, up=n, ends='oo', sharp=30)
        if hub: p = p + _latheF([(R * .24, -th * .5), (R * .22, th * .6), (0, th * .8)], c, n, hub, 6, 35)
        return p
    def pipe(pts, r, mat=COPPER, seg=7, collars=(), end=True, n=None, inside='aged_1a1513'):
        q = curve(pts, max(2, min(5, (n or 6) * 2 // 3))); out = [_tubeF(q, r, mat, 5, ends='oo' if end else 'ff', sharp=60)]
        if end:
            d = unit(q[-1] - q[-2]); out.append(_latheF([(r * .95, -r * .9), (r * 1.42, 0), (r * 1.12, r * .06, inside), (0, -r * .9)], q[-1], d, mat, 5, 35))
        return group(*out)
    def gauge(c, n, r, needle=40, rim=BRASS, face='paper_f2e8d2', seg=12, up=(0, 0, 1), red=True):
        u, v, d = frame(n, up); c = A(c); o = c + d * r * .06; q = lambda a: u * math.sin(math.radians(a)) + v * math.cos(math.radians(a)); a = needle; m = Part([o + q(a) * r * .78, o + q(a - 90) * r * .11, o - q(a) * r * .25, o + q(a + 90) * r * .11], [(0, 3, 2, 1)], 'paint_b8352c', 30); fix_front(m, n)
        return _latheF([(r * 1.02, -r * .5), (r * 1.16, r * .06), (r * .94, r * .03, face), (0, r * .03)], c, n, rim, max(8, seg * 2 // 3), 35) + m
    _benchF = bench
    def bench(S, mat='leather_7a2e25', w=.56, top=.24, back=-.30, n=4, lean=8, seg=6): return _benchF(S, mat, w, top, back, 3, lean, 5)
    def steering_(s, rim='leather_51301f', spokes=BRASS, hub=BRASS, n=3): return _Kart(s, rim, spokes, hub, 3)
    Kart.steering = steering_
