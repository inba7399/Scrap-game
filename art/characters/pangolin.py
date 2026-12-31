"""Tin Lizzie: stout pangolin in a coat of scales, a third of them brass and rusty steel plates, brass monocle, harness with toolbox, metal right forearm."""
from lib import *

C.update({'skin_tan': (.93, .74, .52), 'skin_tandark': (.80, .57, .38), 'skin_scale': (.66, .48, .24), 'skin_scale2': (.80, .61, .32), 'metal_plate': (.94, .73, .27), 'rust_plate': (.66, .36, .20), 'metal_steelplate': (.55, .58, .60), 'skin_nose': (.36, .20, .18), 'skin_claw': (.95, .90, .76),
          'cloth_harness': (.42, .25, .16), 'paint_box': (.78, .25, .18), 'paint_boxdark': (.56, .16, .13), 'glass_teal': (.50, .90, .88), 'metal_weld': (.68, .70, .72)})


def scale(f, p, down, w, h, mat, lift=.042, studs=True):
    """One overlapping shield: the root is tucked in, the pointed tip stands off the body."""
    o, n = on(f, p); d = A(down); d = unit(d - n * (d @ n)); s = np.cross(d, n); L = [(-.34, -.44, -.006), (-.50, .06, .3 * lift), (-.33, .42, .8 * lift), (.0, .66, lift), (.33, .42, .8 * lift), (.50, .06, .3 * lift), (.34, -.44, -.006)]
    g = f.onto([o + s * a * w + d * b * h for a, b, _ in L] + [o + d * .08 * h], 3); N = f.normal(g); V = [g[i] + N[i] * L[i][2] for i in range(7)] + [g[7] + N[7] * (lift * .75 + .006)]; V += [V[i] - N[i] * .030 for i in range(1, 6)]
    F = [(i, i + 1, 7) for i in range(6)] + [(6, 0, 7)] + [(i, i + 7, i + 8, i + 1) for i in range(1, 5)]; V = np.array(V); a, b, e = F[2]
    if np.cross(V[b] - V[a], V[e] - V[a]) @ n < 0: F = [q[::-1] for q in F]
    q = Part(V, F, mat, 58)
    if studs and mat.split('_')[0] in ('metal', 'rust'):
        for x in (-.25, .25): i = o + s * x * w + d * .16 * h; q = q + rivet(i + n * lift * .55, n, .015, 'metal_dark' if mat != 'metal_steelplate' else 'rust_dark', 5)
    return q


def coat(f, rows, seed, lift=.042):
    """rows: list of (list of points, down, width, height). About a third are scrap metal."""
    rnd = np.random.RandomState(seed); out = []; metal = ['metal_plate', 'rust_plate', 'metal_plate', 'metal_steelplate']; k = seed
    for r, (pts, down, w, h) in enumerate(rows):
        for i, p in enumerate(pts):
            m = (i * 2 + r + seed) % 5 in (1, 4); k += m; out.append(scale(f, p, down, w * rnd.uniform(.97, 1.05), h * rnd.uniform(.97, 1.06), metal[k % 4] if m else ('skin_scale', 'skin_scale2')[(i + r) % 2], lift))
    return out


def make():
    c = Char('pangolin')
    c.joint('hips', None, 0, 0, .42); c.joint('torso', 'hips', 0, 0, .46); c.joint('head', 'torso', .03, 0, .82)
    for s, y in (('L', 1), ('R', -1)):
        c.joint('arm' + s, 'torso', .03, y * .235, .73); c.joint('fore' + s, 'arm' + s, .05, y * .335, .575)
        c.joint('leg' + s, 'hips', .0, y * .135, .36); c.joint('shin' + s, 'leg' + s, .015, y * .145, .215); c.joint('foot' + s, 'shin' + s, .0, y * .145, .07)
    c.joint('tail1', 'hips', -.20, 0, .38); c.joint('tail2', 'tail1', -.43, 0, .23)
    T, TD = 'skin_tan', 'skin_tandark'
    ang = lambda L: [math.radians(q) for q in L]
    # ---- hips
    hip = join(.07, ell((-.01, 0, .43), (.245, .265, .14)), pair(ell((.0, .14, .36), (.13, .12, .11)))); front = Field(lambda P: np.maximum(.03 - P[..., 0] + .55 * np.abs(P[..., 1]), -1), (-1,) * 3, (1,) * 3)
    c.add('hips', blob(hip, TD, 340, [(T, front)], sym=True))
    ring_ = lambda r, z, L, x0=-.01: [(x0 + r * math.cos(a), r * math.sin(a), z) for a in ang(L)]
    c.add('hips', *coat(hip, [(ring_(.27, .415, (98, 138, 222, 262)), (0, 0, -1), .205, .21)], 1))
    c.add('hips', strap(hip, [(.27 * math.cos(a), .28 * math.sin(a), .485) for a in np.arange(12) * math.pi / 6], .056, 'cloth_harness', .040, 18, closed=True), box((.275, 0, .485), (.018, .045, .038), 'metal_brass', bev=.01))
    # toolbox on the right hip
    c.add('hips', box((.06, -.345, .40), (.090, .050, .058), 'paint_box', (0, 0, 8), .012), box((.06, -.345, .455), (.096, .056, .018), 'paint_boxdark', (0, 0, 8), .008), tube([(.01, -.35, .465), (.02, -.35, .505), (.10, -.34, .505), (.11, -.34, .465)], .013, 'metal_dark', 5, ends='oo'), box((.065, -.402, .435), (.022, .008, .022), 'metal_brass', (0, 0, 8), .004))
    # ---- torso
    body = join(.09, ell((.0, 0, .60), (.265, .275, .205)), ell((-.02, 0, .75), (.20, .23, .13)))
    c.add('torso', blob(body, TD, 420, [(T, front)], sym=True))
    c.add('torso', *coat(body, [(ring_(.27, .545, (98, 139, 180, 221, 262)), (0, 0, -1), .215, .215), (ring_(.27, .665, (118, 159, 201, 242)), (0, 0, -1), .215, .215), (ring_(.23, .785, (98, 140, 180, 220, 262)), (-.3, 0, -1), .190, .205)], 2))
    c.add('torso', strap(body, [(.10, -.17, .85), (.20, -.13, .74), (.265, .0, .60), (.22, .15, .50)], .056, 'cloth_harness', .020, 9), strap(body, [(.08, .19, .84), (.18, .17, .72), (.20, .18, .58), (.17, .20, .49)], .050, 'cloth_harness', .018, 7)); p, n = on(body, (.24, -.05, .665), .022); c.add('torso', box(p, (.012, .040, .036), 'metal_brass', (0, -8, -12), .008))
    c.add('torso', patch(body, (.23, .08, .67), .085, .075, 'metal_weld', 12, .014, 2, 2, seed=2))
    # ---- head: round skull, narrow snout, scales from the brow to the neck
    hd = join(.085, ell((.03, 0, 1.03), (.215, .215, .19)), cap((.13, 0, .985), (.40, 0, .925), .125, .050), ell((-.01, 0, .88), (.17, .18, .12)))
    face = Field(lambda P: np.maximum(.045 + .22 * np.maximum(P[..., 2] - 1.0, 0) + .10 * np.sin(np.clip((P[..., 2] - .8) * 9, 0, 3)) * .2 - P[..., 0], P[..., 2] - 1.125 - .3 * np.abs(P[..., 1])), (-1,) * 3, (1,) * 3)
    c.add('head', blob(hd, TD, 620, [(T, face)], sym=True))
    up = lambda x, L, r: [(x, r * math.sin(a), 1.03 + r * math.cos(a)) for a in ang(L)]
    c.add('head', *coat(hd, [(up(-.19, (-128, -60, 0, 60, 128), .16), (-.6, 0, -1), .195, .20), (up(-.10, (-98, -31, 31, 98), .21), (-1, 0, -.6), .200, .215), (up(.01, (-62, 0, 62), .215), (-1, 0, -.15), .195, .215), (up(.115, (-30, 30), .20), (-1, 0, .12), .175, .19)], 5))
    c.add('head', ball((.442, 0, .930), (.036, .044, .036), 'skin_nose', 8, 6))
    for y in (-1, 1): c.add('head', strap(hd, [(.40, y * .025, .895), (.32, y * .068, .893), (.24, y * .098, .915), (.19, y * .125, .955)], .013, 'skin_mouth', .004, 5, sink=.006), ball((-.0, y * .222, 1.02), (.030, .024, .046), 'skin_nose', 8, 5))
    c.add('head', eye((.190, .108, 1.045), .066, (.80, .60, .02), 32))
    d = unit(A(.78, -.62, .04)); p = A(.195, -.125, 1.045); u, v, n = frame(d); c.add('head', goggle(p + d * .035, d, .104, 'glass_teal', 'metal_brass', 'metal_brassdark', .10, 16), lathe([(.050, 0), (.048, .010), (0, .014)], p + d * .053, d, 'skin_pupil', 12), lathe([(.018, 0), (.016, .006), (0, .008)], p + d * .064 - u * .016 + v * .020, d, 'skin_white', 6), tube([p + d * .02 - v * .115, p + A(-.03, -.06, -.17), A(.13, -.21, .80)], .010, 'metal_brass', 5, 5))
    for k in range(4): a = math.radians(45 + 90 * k); c.add('head', rivet(p + d * .052 + (u * math.cos(a) + v * math.sin(a)) * .109, d, .013, 'metal_brassdark', 5))
    c.add('head', strap(hd, [(.13, -.19, 1.06), (.02, -.24, 1.075), (-.10, -.20, 1.09)], .046, 'cloth_harness', .036, 5), strap(hd, [(.225, -.03, 1.10), (.20, .05, 1.155), (.13, .13, 1.175), (.02, .20, 1.14)], .040, 'cloth_harness', .030, 7))
    # ---- arms
    for s, y in (('L', 1), ('R', -1)):
        sh, el, wr = A(.03, y * .235, .73), A(.05, y * .335, .575), A(.095, y * .375, .45); d = unit(wr - el); up_ = cap(sh, el, .096, .076)
        c.add('arm' + s, tube([sh, (sh + el) / 2, el], [.095, .086, .076], T, 9)); mm = ['skin_scale2', 'metal_plate', 'skin_scale'] if s == 'R' else ['rust_plate', 'skin_scale', 'metal_plate']
        for i, (k, o) in enumerate(((.62, .02), (.02, .0))): q = sh + (el - sh) * k + A(-.03 - o, y * .10, .035); c.add('arm' + s, scale(up_, q, el - sh, .19, .185, mm[i], .034))
        if s == 'L':
            c.add('foreL', ball(el, .076, T, 9, 6), tube([el, wr], [.075, .064], T, 9)); lo = cap(el, wr, .076, .064); c.add('foreL', scale(lo, el + d * .05 + A(-.03, .08, .02), d, .13, .13, 'skin_scale2', .022)); h = wr + d * .035; c.add('foreL', ball(h, (.062, .052, .056), T, 9, 6))
        else:
            c.add('foreR', ball(el, .074, 'metal_dark', 9, 6), cyl(el + A(0, -.085, 0), el + A(0, .085, 0), .036, 'metal_brass', seg=8, bev=.008), lathe([(0, .02), (.060, .02), (.076, .045), (.080, .115), (.066, .135), (.066, .15), (0, .15)], el, d, 'metal_light', 10, 40), ring(el + d * .082, d, .078, .014, 'metal_brass', 10, 5), tube([el + A(.03, -.07, -.01), el + d * .06 + A(.05, -.095, 0), el + d * .13 + A(.02, -.075, 0)], .013, 'rubber_red', 5, 5)); h = wr + d * .04; c.add('foreR', ball(h, (.060, .050, .052), 'metal_mid', 9, 6))
        m, cl = (T, 'skin_claw') if s == 'L' else ('metal_mid', 'metal_brass')
        for x in (-.036, .004, .044): c.add('fore' + s, tube([h + A(x * .8, 0, -.015), h + A(x + .012, y * .008, -.062), h + A(x + .026, -y * .002, -.105)], [.024, .021, 0], [m, cl], 6, ends='or'))
        c.add('fore' + s, tube([h + A(.04, -y * .02, .0), h + A(.088, -y * .025, -.025), h + A(.108, -y * .025, -.058)], [.022, .019, 0], [m, cl], 6, ends='or'))
    # ---- legs
    for s, y in (('L', 1), ('R', -1)):
        a, k = A(.0, y * .135, .36), A(.015, y * .145, .215); th = cap(a, k, .128, .098); c.add('leg' + s, tube([a, (a + k) / 2, k], [.127, .114, .098], T, 10)); mm = ('skin_scale', 'metal_plate') if s == 'R' else ('metal_steelplate', 'skin_scale2')
        for i, (x, yy, z) in enumerate(((-.03, .28, .285),)): c.add('leg' + s, scale(th, (x, y * yy, z), (0, 0, -1), .20, .20, mm[i], .034))
        c.add('shin' + s, ball(k, .098, T, 10, 6), tube([k, k - A(.01, 0, .12)], [.097, .088], T, 10)); c.add('foot' + s, blob(join(.03, ell((.0, y * .145, .066), (.090, .082, .066)), ell((.075, y * .147, .042), (.085, .078, .042))), T, 130, res=28))
        for z in (-.048, 0, .048): c.add('foot' + s, tube([(.115, y * .147 + z * .9, .036), (.155, y * .147 + z, .032), (.198, y * .147 + z * 1.1, .010)], [.026, .024, 0], [T, 'skin_claw'], 6, ends='or'))
    # ---- tail: thick, all scales
    t1, t2 = join(.05, cap((-.15, 0, .38), (-.30, 0, .30), .145, .135), cap((-.30, 0, .30), (-.44, 0, .225), .135, .120)), join(.05, cap((-.43, 0, .23), (-.58, 0, .175), .120, .098), cap((-.58, 0, .175), (-.76, 0, .20), .098, .042))
    c.add('tail1', blob(t1, TD, 170, sym=True, res=30)); c.add('tail2', blob(t2, TD, 170, sym=True, res=30))
    sec = lambda x, z, r, L: [(x, r * math.sin(a), z + r * math.cos(a)) for a in ang(L)]
    c.add('tail1', *coat(t1, [(sec(-.385, .26, .14, (-128, -64, 0, 64, 128)), (-1, 0, -.45), .185, .205), (sec(-.27, .32, .15, (-94, -32, 32, 94)), (-1, 0, -.45), .185, .205)], 8))
    c.add('tail2', *coat(t2, [([(-.715, 0, .25)], (-1, 0, .25), .12, .15), (sec(-.62, .18, .10, (-105, -36, 36, 105)), (-1, 0, .1), .145, .195), (sec(-.50, .205, .12, (-128, -64, 0, 64, 128)), (-1, 0, -.25), .165, .20)], 4))
    c.grow(1.12, 'head')
    return c
