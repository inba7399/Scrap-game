"""THE SHARK. One drives in at its teeth (-z) and out at the open back (+z). y = 0 is the road in its mouth, the ground lies 4.2 below; the passage is 15 wide.
base: lower jaw, neck with gills, fins, the water it lies in, two signal boxes. m_top: everything above the mouth; it turns about the corner of the mouth. m_on: the bright signals, shown while it bites."""
from gkit import *

HINGE, GROUND = A(0, 3.2, 5.5), -4.2
SKIN, TEETH, GUM = 'plastic:ffffff', 'gloss:f1ead6', 'gloss:c2444e'
EYE = A(8.9, 12.5, -5.9)      # the left one; radius 1.95
def side(V): q = V.copy(); q[:, 0] = np.abs(q[:, 0]); return q
def lip(x, z): """Height of the upper mouth line."""; return 3.1 + (5 - z) * .47 + .9 * np.clip(1 - (x / 9.4) ** 2, 0, 1) * smooth(-3, -10, z)
def low_lip(z): return 2.0 + (z - 5) * .09
def arch(V, rx, ry, y0): """Distance to a tunnel along z with the half width rx and the height ry above y0; straight below."""; x, y = V[:, 0] / rx, np.maximum(V[:, 1] - y0, 0) / ry; k0 = np.hypot(x, y); k1 = np.hypot(x / rx, y / ry) + 1e-9; return k0 * (k0 - 1) / k1
def mouth(V, more=0.): z = V[:, 2]; roof = np.interp(z, [-16, -10, 0, 6, 14], [12.6, 11.2, 9.6, 8.8, 8.8]) + .22 * np.sin(z * 1.9) * smooth(6, 2, z); return arch(V, 7.9 + more, roof - 1 + more, 1.)
def skull(V):
    q = side(V); d = egg(V, (0, 6.2, 1.5), (11.7, 11.4, 13.4)); d = mix(d, egg(V, (0, 13.6, -6.6), (7.4, 4.5, 8.4), rotm(rx=10)), 3.2); d = mix(d, egg(q, (8.6, 7.4, -2), (3.2, 5, 8.4)), 1.6); d = mix(d, stick(q, (6.2, 13.5, -9.2), (9.3, 14.5, -5.2), .9, 1.1), .8); d = mix(d, stick(q, (9.3, 14.5, -5.2), (9.5, 12.6, 1.5), 1.1, .8), 1.2)
    return cut(d, np.linalg.norm(q - EYE - A(.9, -.3, -1.3), axis=1) - 2.1, .5)
def upper(V): d = cut(skull(V), mouth(V), .7); d = -mix(-d, V[:, 1] - lip(V[:, 0], V[:, 2]) - .2, .5); return -mix(-d, 7.2 - V[:, 2] + .1 * (V[:, 1] - 8), .5)
def below(V):
    z = V[:, 2]; neck = arch(V, np.interp(z, [-2, 7, 12.5], [10.7, 10.7, 10.1]), np.interp(z, [-2, 7, 12.5], [14.0, 14.0, 12.6]), 1.6); neck = -mix(-neck, z + 1.5, .6); neck = -mix(-neck, 12.2 - z, .9)
    jaw = egg(V, (0, 4, .6), (11.9, 10.5, 13.6)); jaw = -mix(-jaw, low_lip(z) - V[:, 1], .6); d = mix(neck, jaw, 1.2); d = cut(d, mouth(V, .28), .5); d = cut(d, np.maximum(np.abs(V[:, 0]) - 7.25, -1.15 - V[:, 1]), .2); return -mix(-d, V[:, 1] - GROUND - .3, .2)
def paint(V, top):
    """Dark above, white below, as sharks are; red inside."""
    n, x, y, z = noise(V, .55, 3), np.abs(V[:, 0]), V[:, 1], V[:, 2]; q = side(V)
    if top: belly = smooth(.9, -.9, y - np.interp(z, [-15, -9, 0, 12], [13.2, 9.4, 6.0, 4.2]) - .9 * n - 1.5 * smooth(7, 2, x) * smooth(-8, -12, z)); shade = smooth(3.3, 2.3, np.linalg.norm(q - EYE, axis=1)) * .75
    else: belly = smooth(1.0, -.8, y - np.interp(z, [-2, 4, 12], [4.6, 4.8, 4.2]) - .9 * n); shade = 0 * y
    dark = lin('527388') * ((.80 + .30 * smooth(6, 17, y)) * (1 + .10 * noise(V, 1.3, 8)) * (1 - .30 * smooth(.35, .8, np.sin(z * .95 + .1 * y + .6 * n)) * smooth(9, 14, y)))[:, None]; c = (dark + (lin('dfe3dc') - dark) * belly[:, None]) * (1 - shade)[:, None]
    i = smooth(1.5, .5, mouth(V, 0 if top else .28)) * (1 if top else smooth(-2, -.4, y)); red = lin('a8323c') * ((.62 + .38 * smooth(8, -9, z)) * (1 + .32 * np.sin(z * 1.9) * smooth(6, 2, z) * smooth(5, 9, y)))[:, None]; return c + (red - c) * i[:, None]
def tooth(w, h, t, bend=.25):
    """Points down, root at y = 0."""
    n = low(8, 4); a = np.arange(n) * TAU / n; R = low([(0, 1.), (.42, .74), (.78, .36)], [(0, 1.), (.5, .66)]); V = np.vstack([np.column_stack([np.cos(a) * w / 2 * k, np.full(n, -h * y), np.sin(a) * t / 2 * k + bend * h * y * y]) for y, k in R] + [[0, -h, bend * h]]); m = len(R)
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)] + [((m - 1) * n + j, (m - 1) * n + (j + 1) % n, m * n) for j in range(n)]; return P(V, F, TEETH, 50).paint(lambda V: .78 + .22 * smooth(0, -h * .45, V[:, 1]))
def jawline(R, back, rz, mid=-2.2):
    """The line of a jaw from the left corner round the front to the right: u 0..1 -> x, z, angle outwards."""
    t = np.linspace(0, math.pi, 200); p = np.vstack([np.column_stack([np.full(39, R), np.linspace(back, mid, 40)[:-1]]), np.column_stack([np.cos(t) * R, mid - np.sin(t) ** .9 * rz]), np.column_stack([np.full(39, -R), np.linspace(mid, back, 40)[1:]])]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; at_ = lambda u: A(np.interp(u * s[-1], s, p[:, 0]), np.interp(u * s[-1], s, p[:, 1]))
    def f(u): x, z = at_(u); d = at_(min(1, u + .01)) - at_(max(0, u - .01)); return x, z, math.degrees(math.atan2(d[1], -d[0]))
    return f
def fin(secs, mat=SKIN, n=10):
    """A fin through sections (front edge, length along +z, thickness), from root to tip."""
    n = low(n, 8); a = np.arange(n) * TAU / n; u = .5 - .5 * np.cos(a); V = np.vstack([np.column_stack([c[0] + np.sin(a) * w / 2 * (1 - .55 * u), np.full(n, c[1]), c[2] + u * L]) for c, L, w in secs]); m = len(secs); return P(V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)] + [tuple((m - 1) * n + j for j in range(n))], mat, 65)
@model
def shark():
    lo, hi, st = (-14, -5.2, -16.5), (14, 20.5, 13.5), .42; top, still, on = [Body(upper, lo, hi, st).mesh(low(4200, 1400), SKIN, lambda V: paint(V, True), sym=True)], [Body(below, lo, hi, st).mesh(low(2600, 800), SKIN, lambda V: paint(V, False), sym=True)], []
    line = lambda x, z: float(lip(np.array([x]), np.array([z]))[0]); gum = lambda p, r: tube(p, r, GUM, low(8, 5), up=(0, 1, 0), sharp=80, ends='rr'); n = low(44, 24); us = np.linspace(0, 1, n)
    # Upper jaw: gums and two rows of teeth.
    f, f2 = jawline(9.5, 4.2, 8.3), jawline(8.35, 3.4, 7.2); top.append(gum([(x, line(x, z) + .15, z) for x, z, _ in map(f, us)], (1.75, .95)))
    for i in range(21): u = (i + .5) / 21; x, z, a = f(u); top.append(tooth(2.15, 2.1 + 1.5 * math.sin(u * math.pi) ** 1.5, .9, -.16).at(x, line(x, z) - .35, z, ry=a))
    for i in range(20): u = (i + .5) / 20; x, z, a = f2(u); top.append(tooth(1.55, 1.3 + .8 * math.sin(u * math.pi), .7, .1).at(x, line(x, z) - .2, z, ry=a))
    # Lower jaw: the same beside the road; in front it runs below the road.
    g = jawline(9.7, 3.6, 8.9); q = [(x, float(np.interp(abs(x), [6.9, 8.2], [-1.75, low_lip(z) - .05])), z) for x, z, _ in map(g, us)]; still.append(gum(q, [(1.6, .9) if abs(p[0]) > 7.4 else (1.3, .55) for p in q]))
    for i in range(22):
        u = (i + .5) / 22; x, z, a = g(u)
        if abs(x) > 8.1: still.append(tooth(1.9, 1.9 + 1.3 * math.sin(u * math.pi), .85, -.12).at(rz=180).at(x, low_lip(z) + .25, z, ry=a))
    # Eyes that look to the front and to the side, under angry lids.
    for s in (-1, 1):
        d = unit(A(s * .26, -.03, -.96)); u = unit(np.cross((0, 1, 0), d)); R = np.column_stack([u, np.cross(d, u), d]); turn = lambda p: p.tf(lambda V: V @ R.T + EYE * A(s, 1, 1))
        top += [turn(ball(1.95, 1.95, 1.95, 'gloss:f4e9a8', low(18, 12), low(10, 7))), turn(lathe([(1.22, 1.60), (1.05, 1.70), (0, 1.98)], 'plastic:d9780a', low(18, 20), 70, 'z')), turn(lathe([(.62, 1.89), (.5, 1.96), (0, 2.05)], 'dark:030304', low(14, 16), 70, 'z').at(k=(.55, 1.45, 1)))]
        n_ = unit(A(-s * .52, .84, -.12)); e1 = unit(np.cross((0, 0, 1), n_)); L = np.column_stack([e1, n_, np.cross(e1, n_)]); top.append(ball(2.14, 2.14, 2.14, 'plastic:46606f', low(18, 12), low(7, 5), .40).tf(lambda V: V @ L.T + EYE * A(s, 1, 1)))   # the lid, lower towards the nose
        top.append(ball(.8, .42, .5, 'dark:16222a', low(10, 7), low(6, 4)).at(s * 2.6, 14.9, -14.35, rx=-25, ry=-s * 22, rz=s * 14))
    # Gills: four dark slits on each side of the neck; a rim round the open back.
    nx = lambda y, z: np.interp(z, [-2, 7, 12.5], [10.7, 10.7, 10.1]) * math.sqrt(max(0, 1 - (max(y - 1.6, 0) / np.interp(z, [-2, 7, 12.5], [14.0, 14.0, 12.6])) ** 2))
    still += [tube([(s * (nx(y, z) - .12), y, z) for y, z in ((1.2 + .3 * i + e, 8.0 + 1.25 * i + .1 * e + .5 * math.sin(e * .45)) for e in np.linspace(0, 6.6, low(8, 5)))], [(.3, .22)] * low(8, 5), 'dark:1b2a33', low(6, 4), ends='pp', up=(0, 0, 1)) for s in (-1, 1) for i in range(3)]
    still.append(tube([(9.0 * math.cos(t), 1.6 + 10.6 * math.sin(t), 12.1) for t in np.linspace(0, math.pi, low(24, 14))], (1.25, .7), 'dark:2b3a44', low(6, 4), up=(0, 0, 1), sharp=70)); still += [box('dark:2b3a44', s * 9 - 1.25, GROUND + .4, 11.4, s * 9 + 1.25, 1.7, 12.8, .2) for s in (-1, 1)]
    # Fins.
    still.append(fin([((0, 14.2, 1.8), 10.5, 2.6), ((0, 17.4, 3.9), 8.2, 1.9), ((0, 20.6, 6.6), 5.6, 1.2), ((0, 22.8, 9.2), 3.3, .6), ((0, 23.5, 10.6), 1.6, .25)]).paint(lambda V: lin('4b6b80') * (.85 + .25 * smooth(14, 24, V[:, 1]))[:, None]))
    for s in (-1, 1): still.append(fin([((0, 0, 0), 7.4, 2.2), ((0, 3.4, 1.4), 6.2, 1.6), ((0, 6.6, 3.6), 4.2, 1.0), ((0, 8.9, 6.2), 2.2, .5), ((0, 9.4, 7.2), 1., .2)]).paint(lambda V: lin('4b6b80') * (1.1 - .2 * smooth(0, 9, V[:, 1]))[:, None]).at(rz=-s * 112).at(s * 10., -.1, 3.2))
    # The water it lies in, as toys have it: blue plastic in steps, foam where it comes out.
    pw = lambda v, e: math.copysign(abs(v) ** e, v); wav = lambda r0, r1, a0, k, h: [((r0 + h * math.sin(k * t + a0)) * pw(math.cos(t), .75), (r1 + h * math.cos(k * t + a0 * 2)) * pw(math.sin(t), .75) - .6) for t in np.linspace(0, TAU, low(72, 48), endpoint=False)]
    still += [slab(wav(18.2, 14.6, 0, 9, .7), .7, 'plastic:1d5fa8', 'y').at(0, GROUND + .35, 0), slab(wav(15.6, 13.2, 1.3, 8, .6), .7, 'plastic:2f86cc', 'y').at(0, GROUND + 1.0, 0), slab(wav(12.9, 13.6, 2.1, 11, .4), .55, 'gloss:e4eff2', 'y').at(0, GROUND + 1.55, .2)]
    # Signals at both sides of the way in.
    for s in (-1, 1):
        D, x, z = 'dark:33373d', s * 14.6, -11.2; still += [box(D, x - 2.6, GROUND + .6, z - 1.6, x + 2.6, GROUND + 1.8, z + 1.8, .2), box(D, x - .8, GROUND + 1.6, z - .5, x + .8, 0, z + .7, 0), box(D, x - 2.3, -.4, z - .9, x + 2.3, 8.4, z + .9, .3), box('dark:1a1c20', x - 2.6, 8.2, z - 1.5, x + 2.6, 8.8, z + .9, .15)]
        ar = lambda m, dz: [P([(x - 1.7, 1. + 2.2 * i, z - dz), (x, 2.2 + 2.2 * i, z - dz), (x + 1.7, 1. + 2.2 * i, z - dz), (x + 1.7, 2.1 + 2.2 * i, z - dz), (x, 3.3 + 2.2 * i, z - dz), (x - 1.7, 2.1 + 2.2 * i, z - dz)], [(0, 5, 4, 1), (1, 4, 3, 2)], m, 20) for i in range(3)]
        still += [box('gloss:3a0c0c', x - 1.95, .1, z - 1.0, x + 1.95, 8., z - .8, 0), *ar('glow:8c140c', 1.06)]; on += ar('glow:e8240e', 1.1)
    return {'base': still, 'm_top': (HINGE, top), 'm_on': ((0, 4, -12), on)}
@model
def stripes():
    """Black and yellow bars across the road before the teeth, 12 wide, 2.4 long, flat."""
    return [poly('gloss:f5bd14' if i % 2 else 'dark:17181c', [(max(-6, -6.6 + 1.2 * i), .045, 1.2), (min(6, -5.4 + 1.2 * i), .045, 1.2), (min(6, -4.2 + 1.2 * i), .045, -1.2), (max(-6, -5.4 + 1.2 * i), .045, -1.2)]) for i in range(10)]
