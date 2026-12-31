"""Pieces: tokens, houses, dice and what else moves on the board. 1 unit = a tenth of a board unit; forward = +z."""
from kit import *

INKY = 'paint:33292b'


# ---------------------------------------------------------------- buildings and die
def gable(w, h, d, rise, wall, roof, over=.16, t=.24, y=0., b=.09):
    """Body with gable ends under a thick roof that stands over; the ridge runs along x. Small chamfers keep the ink line closed at the corners."""
    D = d / 2; s = rise / D; e = D + over; y0 = h - over * s; r = .09; b = b if not LESS[0] else 0
    g = plate([(-D, y), (D, y), (D, h), (0, h + rise), (-D, h)], w, wall, b=b).at(yaw=90)
    return g + plate([(e, y0), (e, y0 + t), (r, h + rise + t * 1.3 - r * s), (-r, h + rise + t * 1.3 - r * s), (-e, y0 + t), (-e, y0), (0, h + rise)], w + 2 * over, roof, b=b * .7).at(yaw=90)
def front(x, y, w, h, mat, z, t=.1): return plate([(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)], t, mat).at(0, 0, z)
def house(wall, roof, light, w=1.72, d=1.36, h=.98, rise=.68):
    """Ridge along x, door to +z."""
    g = gable(w, h, d, rise, wall, roof) + box(.36, .5, .36, roof, 0).at(w * .26, h + rise * .62, -.3)
    return g + front(0, 0, .42, .78, light, d / 2) + front(-.54, .36, .34, .36, light, d / 2) + front(.54, .36, .34, .36, light, d / 2)
def house_green(): return house('paint:2aa85c', 'gloss:1f9a50', 'paint:d9f5c9')
def house_red(): return house('paint:e0433a', 'gloss:cf2f2a', 'paint:ffd27a')
def hotel():
    """Two floors, a white band between them, a golden canopy over the door."""
    wall, roof, light, trim = 'paint:3f8fe0', 'gloss:2a72c8', 'paint:fff2b8', 'paint:f4f6f2'; w, d, h, rise = 2.9, 1.9, 2.1, .85; g = gable(w, h, d, rise, wall, roof, .17, .26); z = d / 2
    g += box(w + .16, .15, d + .16, trim, 0).at(0, 1.02, 0) + box(.4, .6, .4, roof, 0).at(w * .28, h + rise * .6, -.42)
    for x in (-.95, 0, .95): g += front(x, 1.34, .42, .5, light, z)
    for x in (-.95, .95): g += front(x, .34, .42, .46, light, z)
    for k in (-1, 1):                                                     # windows on the gable ends
        for y in (.34, 1.34): g += front(0, y, .5, .46, light, w / 2).at(yaw=90 * k)
    return g + front(0, 0, .52, .82, light, z) + plate([(0, 0), (.42, 0), (.42, .1), (0, .26)], .86, 'metal:f3bd3c').at(0, .84, z, yaw=-90)


PIPS = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (-1, 0), (-1, -1), (1, 1), (1, 0), (1, -1)]}
# Which number looks along which axis when the die is not turned: 1 = +y (up), 6 = -y, 2 = +z, 5 = -z, 3 = +x, 4 = -x. The die stands on y = 0, its middle is at (0, 0.21, 0) in board units.
FACES = {1: ((0, 1, 0), (1, 0, 0)), 6: ((0, -1, 0), (1, 0, 0)), 2: ((0, 0, 1), (1, 0, 0)), 5: ((0, 0, -1), (-1, 0, 0)), 3: ((1, 0, 0), (0, 0, -1)), 4: ((-1, 0, 0), (0, 0, 1))}
def die(H=2.1, r=.7, off=.95, pr=.44, deep=.11, red='gloss:d92b2b', white='paint:fffdf6', seg=10, angles=(-45, -22.5, 0, 0, 22.5, 45)):
    from mathutils import Vector
    from mathutils.geometry import delaunay_2d_cdt
    o = G(); f = H - r; k = len(angles); mid = k // 2 - 1; low = LESS[0]
    for n, (nn, uu) in FACES.items():
        nn, uu = A(nn), A(uu); vv = np.cross(nn, uu); V, N, F, M = [], [], [], []; at = lambda x, y, z=H: nn * z + uu * x + vv * y
        for i, a in enumerate(angles):
            for j, b in enumerate(angles): e = unit(A(math.tan(math.radians(a)), math.tan(math.radians(b)), 1)); s, t = (-1 if i <= mid else 1), (-1 if j <= mid else 1); V.append(at(s * f + e[0] * r, t * f + e[1] * r, f + e[2] * r)); N.append(uu * e[0] + vv * e[1] + nn * e[2])
        for i in range(k - 1):
            for j in range(k - 1):
                if (i, j) != (mid, mid) or low: F.append((i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1)); M.append(red)
        a8 = (np.arange(seg) + .5) * TAU / seg; C = [A(x * off, y * off) for x, y in PIPS[n]]
        if low:
            for c in C: q = len(V); V += [at(*(c + pr * A(math.cos(a), math.sin(a))), H + .02) for a in a8]; N += [nn] * seg; F.append(tuple(range(q, q + seg))); M.append(white)
        else:
            pts = [(-f, -f), (f, -f), (f, f), (-f, f)]; ed = [(0, 1), (1, 2), (2, 3), (3, 0)]
            for c in C: q = len(pts); pts += [tuple(c + pr * A(math.cos(a), math.sin(a))) for a in a8]; ed += [(q + i, q + (i + 1) % seg) for i in range(seg)]
            P, _, T, *_ = delaunay_2d_cdt([Vector(p) for p in pts], ed, [], 0, 1e-6); q = len(V); V += [at(p[0], p[1]) for p in P]; N += [nn] * len(P)
            for t in T:
                m = np.mean([P[i] for i in t], 0)
                if min(math.dist(m, c) for c in C) > pr * .93: F.append(tuple(q + i for i in t)); M.append(red)
            for c in C:                                                    # a shallow dish
                q = len(V)
                for rr, z, tilt in ((1, 0, .75), (.62, deep, .35)):
                    for a in a8: d = A(math.cos(a), math.sin(a)); V.append(at(*(c + d * pr * rr), H - z)); N.append(unit(nn - (uu * d[0] + vv * d[1]) * tilt))
                F += [(q + i, q + (i + 1) % seg, q + seg + (i + 1) % seg, q + seg + i) for i in range(seg)] + [tuple(q + seg + i for i in range(seg))]; M += [white] * (seg + 1)
        o.p.append(Part(V, F, M, 30, N=np.array(N)))
    return o.at(0, H, 0)
die_low = simple(lambda: die(seg=8, angles=(-45, 0, 0, 45)))


# ---------------------------------------------------------------- tokens: no base (the table puts a disc of radius 0.17 under them), feet on y = 0
TYRE = 'rubber:3a3438'
def wheel(r, w, hub=CHROME, seg=14, cap=.56):
    """Outside to +x, middle at the origin."""
    p = [(0, -w * .5), (r * .82, -w * .5), (r, -w * .28), (r, w * .28), (r * .84, w * .5), (r * cap, w * .46, hub), (r * cap * .82, w * .62), (0, w * .74)] if not LESS[0] else [(r, -w * .5), (r, w * .4), (r * cap, w * .52, hub), (0, w * .6)]
    return lathe(p, TYRE, seg, 50).at(roll=-90)
def lampz(r, lens, rim=CHROME, seg=10, d=.3): return lathe([(r * .8, -r), (r, 0), (r * .98, r * d), (r * .76, r * d, lens), (0, r * (d + .42))] if not LESS[0] else [(r, -r * .6), (r, r * d, lens), (0, r * (d + .2))], rim, seg, 45).at(pitch=90)
def rr2(u, v, cu, cv, w, h, r):
    """Rounded rectangle in two of the axes, negative inside."""
    a, b = np.abs(u - cu) - w / 2 + r, np.abs(v - cv) - h / 2 + r; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r


def car():
    """The old round city taxi: yellow over black."""
    yellow, black = 'gloss:fbc02d', 'gloss:2f2a2e'; zc = -.30
    cab = fbox((0, 1.38, 0), 1.50, 1.16, 1.94, .36); top = Field(lambda P: cab(np.stack([P[..., 0] / (1 - .17 * np.clip((P[..., 1] - .95) / .95, 0, 1.2)), P[..., 1], (P[..., 2] - zc - .05) / (1 - .20 * np.clip((P[..., 1] - .95) / .95, 0, 1.2))], -1)) * .85, cab.lo, cab.hi)
    f = fjoin(.16, fbox((0, .74, 0), 1.52, .60, 3.1, .28), fell((0, .90, .84), (.56, .32, .66)), fell((0, .92, -1.24), (.62, .28, .46)))
    f = fjoin(.12, f, *[fcap((x, .76, .7), (x, .77, 1.34), .29, .27) for x in (-.68, .68)], *[fcap((x, .70, -1.28), (x, .72, -.85), .27, .32) for x in (-.68, .68)]); f = fjoin(.07, f, top)
    f = fminus(f, *[fcyl((x, .38, z), .50, .56, .04, 'x') for x in (-.86, .86) for z in (-1.02, 1.02)], k=.04)
    g = blob(f, yellow, 960, [(black, paint(lambda P: P[..., 1] - .90 + .10 * (np.abs(P[..., 2]) > 1.3)))], True, 62, .22)
    g += pane(f, ((0, 1.46, zc + .92), (0, .22, 1)), 1.12, .54, .14, WINDOW, black, skew=.10) + pane(f, ((0, 1.46, zc - .84), (0, .25, -1)), 1.04, .50, .16, WINDOW, black, skew=.10)
    g += (pane(f, ((.70, 1.45, zc + .43), (1, .16, 0)), .70, .50, .10, WINDOW, black, skew=(.14, 0)) + pane(f, ((.70, 1.45, zc - .37), (1, .16, 0)), .74, .50, .10, WINDOW, black, skew=(0, .22))).both()
    for z in (-1.02, 1.02): g += wheel(.40, .30).at(.70, .40, z).both()
    g += lampz(.20, LAMP).at(.66, .86, 1.56).both() + lampz(.11, 'gloss:e03a2f', seg=8).at(-.68, .84, -1.50, yaw=180).both()
    for k in (1, -1): g += tube([(-.90, .46, 1.40), (-.66, .46, 1.60), (.66, .46, 1.60), (.90, .46, 1.40)], (.07, .085), CHROME, 6, up=(0, 1, 0), ends='rr').at(yaw=0 if k > 0 else 180)
    g += plate(rrect(.74, .36, .14, 0, 2)[:, [0, 2]], .14, CHROME, b=.04).at(0, .84, 1.54) + plate(rrect(.54, .19, .07, 0, 1)[:, [0, 2]], .08, INKY).at(0, .84, 1.60)
    return g + box(.62, .10, .30, black, .03).at(0, 1.92, zc + .05) + box(.50, .24, .20, 'glow:fff3c4', .05).at(0, 2.0, zc + .05)


def auto():
    """Three wheels, a green tub, a yellow hood, open at the sides."""
    green, yellow, dark = 'gloss:1f9a50', 'gloss:fbc52f', 'paint:4a3a36'
    lean = lambda P: np.stack([P[..., 0] / (1 - .07 * np.clip((P[..., 1] - 1.2) / 1.5, 0, 1)), P[..., 1], P[..., 2] + .30 * np.clip(P[..., 1] - 1.2, 0, 2) * (P[..., 2] > -.4) * np.clip((P[..., 2] + .4) / 1., 0, 1)], -1)
    hood = fbox((0, 1.95, -.42), 1.72, 1.70, 2.36, .30); hood_ = Field(lambda P: hood(lean(P)) * .9, hood.lo, hood.hi)
    f = fjoin(.05, fbox((0, .82, -.52), 1.76, .84, 2.16, .22), hood_); f = fjoin(.12, f, fbox((0, .90, .58), 1.44, .96, 1.24, .44))
    f = fjoin(.06, f, *[fell((x, .56, -1.08), (.20, .44, .56)) for x in (-.80, .80)])
    f = fminus(f, fcyl((0, .36, 1.18), .47, .60, .04, 'x'), *[fcyl((x, .36, -1.08), .43, .50, .04, 'x') for x in (-.98, .98)], *[fbox((x, 1.42, -.32), .60, 1.32, 1.30, .10) for x in (-.92, .92)], k=.04)
    door = lambda P: rr2(P[..., 2], P[..., 1], -.32, 1.42, 1.33, 1.35, .11); belt = paint(lambda P: 1.24 - P[..., 1])
    g = blob(f, green, 1100, [(yellow, belt), (dark, paint(lambda P: np.maximum(door(P), np.abs(P[..., 0]) - .79)))], True, 74, .24) + pane(f, ((0, 1.88, .62), (0, .30, 1)), 1.34, 1.02, .16, WINDOW, INKY, .07, skew=.06)
    a = np.radians(np.linspace(200, -8, 9 if not LESS[0] else 5)); g += tube([(0, .36 + math.sin(q) * .46, 1.18 + math.cos(q) * .46) for q in a], [(.20, .07)] + [(.27, .085)] * (len(a) - 2) + [(.16, .06)], green, 8 if not LESS[0] else 4, up=None, sharp=60)
    g += (tube([(.80, .78, -.18), (.75, 2.06, -.18)], .075, yellow, 6)).both() + wheel(.36, .26).at(.74, .36, -1.08).both() + wheel(.35, .26).at(.0, .35, 1.18) + (wheel(.35, .26).at(0, .35, 1.18, yaw=180) if not LESS[0] else 0)
    g += stick(f, (0, 1.12, 3), (0, 0, 1), lampz(.21, LAMP), -.04) + stick(f, (.45, 1.06, 3), (0, 0, 1), lampz(.12, 'glow:ff9a2e', CHROME, 8), -.03).both()
    g += pane(f, ((0, 1.95, -1.55), (0, 0, -1)), .92, .44, .14, WINDOW, INKY, .07) + stick(f, (-.62, .98, -3), (0, 0, -1), lampz(.11, 'gloss:e03a2f', CHROME, 8), -.02).both()
    return g


def elephant():
    """In festival dress: a red cloth with a golden hem, a jewel on the forehead."""
    grey, red, gold, ivory = 'paint:aba1a4', 'cloth:d5282f', GOLD, 'paint:fff6dc'
    body = fjoin(.30, fell((0, 1.78, -.42), (.90, .92, 1.16)), *[fcap((x, 1.25, z), (x * 1.04, .22, z + .02), .40, .36) for x in (-.46, .46) for z in (.34, -1.10)])
    head = fjoin(.18, fell((0, 2.42, .86), (.62, .66, .60)), fell((-.22, 2.74, .92), (.36, .30, .36)), fell((.22, 2.74, .92), (.36, .30, .36)))
    trunk = frope([(0, 2.30, 1.10), (0, 1.86, 1.46), (0, 1.28, 1.52), (0, .78, 1.46), (0, .54, 1.62), (0, .72, 1.82)], [.40, .33, .26, .21, .18, .15], 14)
    f = fminus(fjoin(.26, body, head, trunk), Field(lambda P: P[..., 1], *ANY), k=.05)
    g = blob(f, grey, 1150, (), True, 64, .25); q = [(0, .62), (.20, .34), (.40, .04), (.21, -.34), (0, -.72), (-.21, -.34), (-.40, .04), (-.20, .34)]
    g += drape(f, [(0, 0)] + [(x * .58, y * .58) for x, y in q] + q, [(0, 1 + i, 1 + (i + 1) % 8) for i in range(8)] + [(1 + i, 9 + i, 9 + (i + 1) % 8, 1 + (i + 1) % 8) for i in range(8)], [red] * 8 + [gold] * 8, ((0, 2.38, 1.38), (0, .28, 1)))
    # the cloth: a grid laid over the back
    n, m = (12, 6) if not LESS[0] else (9, 3); big = body.grow(.09 if not LESS[0] else .16); R = []; z = np.array([-1.12, -.97, -.76, -.44, -.12, .09, .24]) if m == 6 else np.array([-1.12, -.94, .06, .24])
    for zz in z:
        a = np.radians(np.concatenate([[-108, -96], np.linspace(-78, 78, n - 3), [98, 110]])); d = np.stack([np.sin(a) * .9, 1.74 + np.cos(a) * .92, np.full(len(a), zz)], 1); d = d + (d - A(0, 1.74, zz)) * .1
        for _ in range(5): v = big(d); d = d - (v[:, None] * unit((d - A(0, 1.74, zz)))) * 1.0
        R.append(d)
    R = np.array(R); k = R.shape[1]; inn = lambda Q: Q + unit(A(0, 1.74, 0) - Q * A(1, 1, 0)) * .14; P = R.reshape(-1, 3); F, M = [], []
    for i in range(m):
        for j in range(k - 1): F.append((i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1)); M.append(gold if i in (0, m - 1) or j in (0, k - 2) else 'cloth:9c1c3f' if m == 6 and i in (2, 3) and 2 <= j <= k - 4 else red)
    per = [j for j in range(k)] + [i * k + k - 1 for i in range(1, m + 1)] + [m * k + j for j in range(k - 2, -1, -1)] + [i * k for i in range(m - 1, 0, -1)]; K = len(P); V = np.vstack([P, inn(P[per])]); L = len(per)
    F += [(per[i], per[(i + 1) % L], K + (i + 1) % L, K + i) for i in range(L)]; M += [gold] * L; F.append(tuple(K + i for i in range(L))); M.append(red); c = Part(V, F, M, 60); a, b, d = (c.V[c.F[m // 2 * (k - 1) + k // 2][q]] for q in range(3))
    if np.cross(b - a, d - a)[1] < 0: c.F = [t[::-1] for t in c.F]
    g += G(c)
    if not LESS[0]:
        g += lathe([(0, 0), (.30, .02), (.22, .10), (0, .14)], gold, 8, 60).at(0, 2.77, -.44)
        for z in (.35, -1.09): g += lathe([(.34, 0), (.42, .03), (.42, .13), (.34, .16)], gold, 10, 50).at(.475, .36, z).both()
        g += (lathe([(0, .10), (.10, .0), (.13, -.16), (0, -.20)], gold, 6, 60).at(1.0, 1.40, .15) + lathe([(0, .10), (.10, .0), (.13, -.16), (0, -.20)], gold, 6, 60).at(1.0, 1.40, -1.03)).both()
    ear = [(0, .40), (.34, .48), (.68, .30), (.80, -.08), (.64, -.52), (.40, -.76), (.18, -.44), (0, -.28)]
    g += (plate(ear, .15, grey, b=.045, fold=lambda x, y: -.42 * x * x) + plate([(x * .72 + .06, y * .70 - .02) for x, y in ear], .05, 'paint:e6a9a4', fold=lambda x, y: -.42 * x * x).at(0, 0, .072)).at(.50, 2.22, .74, yaw=6, roll=-6).both()
    g += tube([(.30, 2.02, 1.18), (.42, 1.72, 1.46), (.40, 1.70, 1.74)], [.13, .115, .05], ivory, 7, 4 if not LESS[0] else 2, 'or').both() + ell(.09, .12, .08, 'gloss:2a2226', 7, 5).at(.47, 2.50, 1.27, yaw=30).both()
    return (g + tube([(0, 2.0, -1.50), (0, 1.62, -1.66), (0, 1.10, -1.60)], [.09, .07, .06], grey, 5, 4, 'ff') + ell(.12, .22, .12, INKY, 6, 4).at(0, 1.0, -1.58)).at(k=.94)


def bat():
    """A willow bat in a wooden stand, the red ball at its foot."""
    wood, dark, grip = 'paint:f8dca4', 'wood:8a4f2c', 'paint:d2362f'; R, H = [], [0, .10, .42, .95, 1.1, 1.38, 2.0, 2.36, 2.62, 2.80]; W = [.80, 1.06, 1.18, 1.18, 1.18, 1.18, 1.16, 1.10, .80, .36]; T = [.20, .34, .50, .56, .56, .52, .42, .36, .32, .30]
    for y, w, t in zip(H, W, T): h = w / 2; e = min(.10, w * .2); R.append([(-h, y, -.02), (-h + e, y, .16), (h - e, y, .16), (h, y, -.02), (h - e, y, -.10), (0, y, .10 - t), (-h + e, y, -.10)])
    b = loft(R, lambda i, j: 'paint:d9333f' if i == 3 else 'paint:2f6fc4' if i == 4 else wood, sharp=48); h = [(.17, 2.50, wood), (.18, 2.78, grip)]
    for i in range(4 if not LESS[0] else 1): y = 2.80 + i * .30; h += [(.215, y + .04), (.215, y + .22), (.185, y + .27)] if not LESS[0] else [(.20, 2.82), (.20, 3.95)]
    b += lathe(h + [(.21, 4.02), (.23, 4.10), (.19, 4.20), (0, 4.23)], grip, 10, 50).at(z=.02)
    g = b.at(-.16, .24, -.30, roll=-9, pitch=-9) + lathe([(1.30, 0), (1.30, .14), (1.20, .24), (1.08, .26, GOLD), (1.02, .33), (.94, .33, dark), (0, .33)], dark, 24, 45)
    s = ell(.50, .50, .50, 'gloss:d2222c', 14, 9)
    return g + (s + (ring(.49, .035, 'paint:fff3e0', 16, 5) if not LESS[0] else 0)).at(.46, .80, .60, roll=38, pitch=25)


def jewel():
    """A golden ring on a cushion; its crown holds a big red stone."""
    gold, velvet = GOLD, 'cloth:7d3aa8'; n = 34 if not LESS[0] else 16; P = []; Rr = 1.10; cy = 1.72; sec = [(-.09, -.27), (.06, -.30), (.17, -.17), (.20, 0), (.17, .17), (.06, .30), (-.09, .27)] if not LESS[0] else [(-.09, -.28), (.17, -.2), (.17, .2), (-.09, .28)]
    for i in range(n + 1): a = TAU * i / n; k = 1 + .22 * max(0, math.cos(a)) ** 3; P.append([(math.sin(a) * (Rr + r * 1.15), cy + math.cos(a) * (Rr + r * 1.15), z * k) for r, z in sec])
    g = loft(P, gold, (False, False), 42)
    q = lambda r, y, m=gold: (r, y, m); top = cy + Rr + .10; seg = 12
    g += lathe([(0, 0), (.34, 0), (.46, .16), (.52, .20), (.52, .32), (.46, .36), (0, .36)], gold, seg, 40).at(0, top, 0)
    for i in range(6): a = i * 60; g += (lathe([(.13, 0), (.10, .34), (.0, .52)], gold, 5, 60).at(0, 0, 0) + ell(.085, .085, .085, gold, 6, 4).at(0, .55, 0)).at(0, 0, 0, pitch=20).at(0, top + .28, .46).at(yaw=a + 30)
    g += lathe([(0, 0), (.36, .34), (.36, .42), (.22, .62), (0, .62)], 'gloss:e0202f', 8, 20).at(0, top + .30, 0)
    c = fjoin(.05, Field(lambda P: (np.sum((np.abs(P - A(0, .30, 0)) / A(1.26, .36, 1.26)) ** A(3.4, 2.2, 3.4), -1) ** (1 / 2.6) - 1) * .34, A(-1.3, -.1, -1.3), A(1.3, .7, 1.3))); c = fminus(c, fell((0, .74, 0), (.75, .20, .40)), Field(lambda P: P[..., 1], *ANY), k=.10)
    g += blob(c, velvet, 330, sym=True, res=44, less_=.4)
    if not LESS[0]:
        for x in (-1, 1):
            for z in (-1, 1): g += (ell(.11, .11, .11, gold, 6, 4) + lathe([(0, .08), (.09, .04), (.13, -.20), (0, -.22)], gold, 6, 50).at(0, 0, .02)).at(x * 1.13, .30, z * 1.13)
    return g


def kettle():
    """The brass kettle of a chai stall and a small clay cup."""
    brass, copper, wood, clay = 'metal:eeb23a', 'metal:c8743a', 'wood:7a4326', 'paint:c9693f'; seg = 18
    b = lathe([(0, 0), (.80, 0), (.90, .08, copper), (1.10, .30), (1.18, .52, brass), (1.20, .72, copper), (1.19, .86, brass), (1.12, 1.06), (.92, 1.34), (.66, 1.52), (.64, 1.60), (.70, 1.62), (.70, 1.70), (.58, 1.76), (.30, 1.92), (.10, 1.97), (.09, 2.05), (.16, 2.12), (.15, 2.22), (0, 2.28)], brass, seg, 42)
    b += tube([(0, .62, .96), (0, .84, 1.36), (0, 1.26, 1.52), (0, 1.62, 1.78)], [(.30, .30), (.22, .24), (.15, .17), (.13, .14)], brass, 9, 8, 'ff', sharp=60) + lathe([(.12, 0), (.20, .02), (.20, .10), (.14, .12, INKY), (0, .04)], brass, 9, 45).at(0, 1.60, 1.78, pitch=38)
    b += tube([(0, 1.36, .84), (0, 2.02, .98), (0, 2.62, .64), (0, 2.84, 0), (0, 2.62, -.64), (0, 2.02, -.98), (0, 1.36, -.84)], .085, brass, 6, 16, sharp=70, tiny=.05) + tube([(0, 2.66, .56), (0, 2.84, .22), (0, 2.84, -.22), (0, 2.66, -.56)], [.13, .17, .17, .13], wood, 7, 5, 'rr')
    for z in (.86, -.86): b += ell(.13, .13, .10, copper, 7, 4).at(0, 1.38, z)
    cup = lathe([(0, 0), (.26, 0), (.30, .06), (.38, .50), (.42, .56), (.42, .72), (.34, .72), (.32, .58, 'gloss:cf9a5e'), (0, .58)], clay, 12, 42)
    return b.at(-.34, 0, -.40, yaw=-14) + cup.at(.98, 0, .74)


# ---------------------------------------------------------------- coin and trophy
RUPEE = [(.31, .50), (-.31, .50), (-.31, .39), (.03, .39), (.09, .28), (-.31, .28), (-.31, .17), (.09, .17), (.01, .06), (-.31, .06), (-.31, -.06), (-.11, -.06), (.16, -.50), (.33, -.50), (.06, -.05), (.17, .04), (.22, .17), (.31, .17), (.31, .28), (.21, .28), (.16, .39), (.31, .39)]
def coin():
    """Lies on y = 0, 0.34 across, a raised rupee sign on top with its head towards -z."""
    r, h = 1.7, .34; sign = plate([(x * 2.1, y * 2.1) for x, y in RUPEE], .16, 'metal:fde08a').flat().at(0, h + .04, 0); sign.p = [Part(p.V, [f for f in p.F if p.V[list(f)][:, 1].max() > h + .05], p.M[0], p.sharp) for p in sign.p]
    return lathe([(0, 0), (r, 0), (r, h), (r * .82, h, 'metal:e09a1e'), (0, h)], GOLD, 12, 42, turn=15) + sign
def trophy():
    """A golden cup with two handles and a red ribbon on a wooden foot, a star on its belly."""
    gold, pale, wood, red = GOLD, 'metal:fbd35a', 'gloss:7a3b26', 'cloth:d5282f'; seg = 28 if not LESS[0] else 20
    foot = lathe([(0, 0), (3.0, 0), (3.0, .5), (2.8, .75), (2.45, .85), (2.45, 1.75), (2.3, 1.95, gold), (2.15, 1.95), (2.1, 2.15), (1.5, 2.35), (.75, 2.75), (.5, 3.3), (.5, 3.55), (.85, 3.75), (.85, 4.05), (.5, 4.25), (.62, 4.6), (1.4, 5.0), (2.3, 5.75), (2.85, 6.9), (3.05, 8.3), (3.1, 9.4), (3.35, 9.5), (3.4, 9.75), (3.2, 9.9), (2.9, 9.7), (2.75, 8.2, 'metal:c9861c'), (2.2, 7.0), (0, 6.6)], wood, seg, 38)
    h = tube([(2.95, 8.9, 0), (3.9, 9.35, 0), (4.75, 8.7, 0), (4.6, 7.4, 0), (3.6, 6.35, 0), (2.4, 5.95, 0)], [.20, .27, .32, .30, .24, .18], gold, 8, 14, 'rr', sharp=70)
    g = foot + h.both() + box(2.4, .72, .16, pale, .06).at(0, .98, 2.42)
    R = 1.28; star = [(math.sin(TAU * i / 10) * (R if i % 2 == 0 else R * .45), math.cos(TAU * i / 10) * (R if i % 2 == 0 else R * .45)) for i in range(10)]
    V = [A(x, y, 0) for x, y in star] + [A(0, 0, .42)] + [A(x, y, -.5) for x, y in star]; F = [((i + 1) % 10, i, 10) for i in range(10)] + [(i, (i + 1) % 10, 11 + (i + 1) % 10, 11 + i) for i in range(10)]; g += G(Part(V, F, 'gloss:e0202f', 20)).at(0, 7.75, 3.02, pitch=-6)
    for i in range(8 if not LESS[0] else 0): g += plate([(-.42, 0), (.42, 0), (.62, .75), (0, 1.75), (-.62, .75)], .22, pale, b=.06, fold=lambda x, y: .62 * y - .10 * y * y).at(0, 4.72, .95).at(yaw=i * 45 + 22.5)       # lotus leaves around the bottom of the cup
    g += lathe([(.55, 0), (1.02, .08), (1.05, .42), (.58, .52)], red, 16 if not LESS[0] else 10, 50).at(0, 3.68, 0)
    for k in (-1, 1): g += plate([(-.38, 0), (.38, 0), (.50, -2.0), (0, -1.55), (-.50, -2.0)], .16, red, fold=lambda x, y: .28 * -y + .10 * math.sin(y * 3)).at(k * .42, 3.95, .95, roll=k * 13)
    return g.at(k=1.21)


def low(fn): return simple(fn)
MODELS = dict(house_green=house_green, house_red=house_red, hotel=hotel, die=die, token_car=car, token_auto=auto, token_elephant=elephant, token_bat=bat, token_ring=jewel, token_kettle=kettle, coin=coin, trophy=trophy)
LOW = dict(die=die_low, token_car=low(car), token_auto=low(auto), token_elephant=low(elephant), token_bat=low(bat), token_ring=low(jewel), token_kettle=low(kettle), trophy=low(trophy))
WHOLE = ('die', 'coin')
