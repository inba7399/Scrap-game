"""Weldon Stripe: broad badger welder, black and white face, welding mask flipped up, violet scarf, thick apron, big gloves, rocket burners on the calves."""
from lib import *

C.update({'fur_badger': (.45, .43, .47), 'fur_badgerdark': (.24, .22, .27), 'fur_white': (.97, .95, .91), 'fur_black': (.15, .14, .17), 'skin_nose': (.10, .09, .11), 'cloth_scarfviolet': (.52, .44, .82), 'cloth_scarfviolet2': (.40, .33, .66), 'cloth_apron': (.72, .47, .26), 'cloth_apronedge': (.48, .29, .16), 'cloth_glove': (.86, .58, .24), 'cloth_glovedark': (.64, .39, .16), 'cloth_boot': (.33, .23, .19),
          'metal_mask': (.36, .40, .46), 'metal_maskedge': (.56, .60, .65), 'glass_weld': (.24, .62, .44), 'paint_gas': (.80, .24, .18), 'skin_earpink': (.80, .58, .56)})


def make():
    c = Char('badger')
    c.joint('hips', None, 0, 0, .42); c.joint('torso', 'hips', 0, 0, .46); c.joint('head', 'torso', .03, 0, .82); c.joint('ears', 'head', -.03, 0, 1.15)
    for s, y in (('L', 1), ('R', -1)):
        c.joint('arm' + s, 'torso', .0, y * .265, .73); c.joint('fore' + s, 'arm' + s, .015, y * .365, .575)
        c.joint('leg' + s, 'hips', .0, y * .135, .36); c.joint('shin' + s, 'leg' + s, .0, y * .145, .215); c.joint('foot' + s, 'shin' + s, .0, y * .145, .075)
    c.joint('tail1', 'hips', -.22, 0, .40); c.joint('tail2', 'tail1', -.35, 0, .35)
    F, FD = 'fur_badger', 'fur_badgerdark'
    # ---- hips
    hip = join(.07, ell((-.01, 0, .43), (.245, .275, .135)), pair(ell((.0, .14, .36), (.125, .12, .11)))); c.add('hips', blob(hip, F, 340, sym=True))
    c.add('hips', strap(hip, [(.27 * math.cos(a), .29 * math.sin(a), .475) for a in np.arange(12) * math.pi / 6], .056, 'cloth_apronedge', .034, 18, closed=True), box((-.265, 0, .475), (.016, .045, .038), 'metal_brass', bev=.01))
    c.add('hips', patch(hip.grow(.022), (.27, 0, .375), .36, .24, 'cloth_apron', 0, .018, 4, 3, jit=.0, sink=.03), patch(hip.grow(.038), (.27, .10, .385), .11, .10, 'cloth_apronedge', 6, .012, 2, 2, seed=1), patch(hip.grow(.038), (.27, -.09, .395), .10, .035, 'fur_black', -14, .008, 2, 1, seed=2))
    # gas bottle on the right hip
    o = A(-.03, -.335, .27); c.add('hips', lathe([(0, 0), (.058, .0), (.070, .02), (.070, .20), (.052, .245), (.024, .262, 'metal_brass'), (.024, .295), (.038, .295), (.038, .32), (0, .32)], o, (0, -.06, 1), 'paint_gas', 12, 40), ring(o + A(0, -.004, .075), (0, -.06, 1), .070, .014, 'metal_mid', 12, 5), ring(o + A(0, -.009, .165), (0, -.06, 1), .070, .014, 'metal_mid', 12, 5), tube([o + A(.0, -.02, .31), o + A(.07, -.05, .36), o + A(.13, -.0, .33), o + A(.14, .05, .27)], .015, 'rubber_black', 5, 7))
    # ---- torso
    body = join(.09, ell((.0, 0, .60), (.255, .285, .205)), ell((-.02, 0, .755), (.205, .26, .13))); c.add('torso', blob(body, F, 420, [(FD, Field(lambda P: P[..., 0] + .10 + .06 * np.abs(np.sin(P[..., 1] * 22)), (-1,) * 3, (1,) * 3))], sym=True))
    ap = body.grow(.014); bib = Field(lambda P: np.maximum(np.abs(P[..., 1]) - np.interp(P[..., 2], [.42, .56, .70, .80], [.23, .21, .135, .125]), .04 - P[..., 0]), (-1,) * 3, (1,) * 3)
    V = []; zs = np.linspace(.47, .795, 6); F2 = []
    for z in zs:
        w = float(np.interp(z, [.47, .56, .69, .80], [.235, .215, .145, .125]))
        for t in np.linspace(-1, 1, 7): V.append((.30 * math.cos(t * w / .27), w * t * 1.05, z))
    V = ap.onto(V, 6); N = ap.normal(V); top = V + N * .016; low = V - N * .02; per = [i for i in range(7)] + [7 * r + 6 for r in range(1, 6)] + [35 + i for i in range(5, -1, -1)] + [7 * r for r in range(4, 0, -1)]
    F2 = [(r * 7 + i, r * 7 + i + 1, r * 7 + i + 8, r * 7 + i + 7) for r in range(5) for i in range(6)]; L = len(per); F2 += [(per[(i + 1) % L], per[i], 42 + per[i], 42 + per[(i + 1) % L]) for i in range(L)]; c.add('torso', Part(np.concatenate([top, low]), F2, ['cloth_apron'] * 30 + ['cloth_apronedge'] * L, 40))
    out = body.grow(.030); c.add('torso', patch(out, (.27, .0, .60), .17, .11, 'cloth_apronedge', 0, .012, 3, 2, jit=.02), patch(out, (.24, .10, .73), .07, .07, 'cloth_scarfviolet2', 14, .010, 1, 1, seed=4), patch(out, (.26, -.13, .56), .08, .03, 'fur_black', 30, .008, 2, 1, seed=5), box((.292, .035, .665), (.012, .012, .050), 'metal_light', (6, 0, 0), .004), box((.294, -.03, .660), (.012, .014, .040), 'paint_yellow', (-8, 0, 0), .004))
    for y in (-1, 1): c.add('torso', strap(body, [(.19, y * .115, .79), (.08, y * .16, .87), (-.08, y * .15, .86), (-.20, y * .08, .72), (-.25, y * .02, .56)], .048, 'cloth_apronedge', .020, 9))
    # scarf
    c.add('torso', tube([(.02 + .205 * math.cos(a), .215 * math.sin(a), .835 - .045 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 15)], [(.058, .050)] * 15, 'cloth_scarfviolet', 6, up=(0, 0, 1), ends='oo'), ring((.03, 0, .872), (.2, 0, 1), .185, .036, 'cloth_scarfviolet2', 14, 5))
    k = A(-.12, -.205, .845); c.add('torso', ball(k, (.055, .050, .055), 'cloth_scarfviolet2', 7, 5)); [c.add('torso', tube([k, k + e * .5 + A(0, 0, .02), k + e], [(.022, .016), (.058, .016), (.050, .010)], m, 6, up=(.2, 1, .3))) for e, m in ((A(-.20, -.05, .03), 'cloth_scarfviolet'), (A(-.16, -.055, -.10), 'cloth_scarfviolet2'))]
    # ---- head: broad wedge, white with two black bands through the eyes
    hd = join(.08, ell((.02, 0, 1.015), (.225, .265, .175)), pair(ell((.03, .15, .945), (.17, .13, .105))), cap((.15, 0, .965), (.345, 0, .935), .125, .070))
    wave = lambda P: np.sin(P[..., 0] * 60 + P[..., 2] * 40) * np.clip((.16 - P[..., 0]) * 9, 0, 1)
    b0 = trail(hd, [(.345, .038, 1.005), (.25, .082, 1.055), (.17, .122, 1.120), (.04, .185, 1.130), (-.12, .19, 1.09)], [.018, .046, .056, .064, .070], 18); band = paint(lambda P: b0(P) + .007 * wave(P))
    rear = paint(lambda P: np.minimum(P[..., 0] + .125 + .02 * np.sin(P[..., 1] * 40), np.maximum(P[..., 2] - .885 + .25 * P[..., 0], P[..., 0] - .13)) + .006 * wave(P))
    c.add('head', blob(hd, 'fur_white', 760, [('fur_black', band), (F, rear)], sym=True))
    c.add('head', ball((.405, 0, .968), (.040, .056, .038), 'skin_nose', 8, 6), capcap((.405, 0, .968), .040, (.4, -.3, .85), 24, 'fur_white', 5, 1.1, rings=1))
    for y in (-1, 1):
        c.add('head', strap(hd, [(.405, y * .004, .905), (.35, y * .058, .888), (.28, y * .10, .900), (.225, y * .155, .945)], .015, 'skin_mouth', .004, 5, sink=.006), eye((.222, y * .105, 1.032), .058, (.80, y * .60, .0), 34))
        c.add('head', box((.355, y * .035, .868), (.012, .014, .020), 'skin_white', bev=.004))
        for p, q, r, m in (((.0, .225, .975), (-.14, .350, .945), .064, 'fur_white'), ((.02, .20, .915), (-.10, .325, .865), .060, 'fur_white'), ((-.08, .19, 1.0), (-.235, .275, .975), .064, F), ((-.09, .16, .93), (-.215, .225, .865), .060, F)): c.add('head', spike(A(p) * A(1, y, 1), A(q) * A(1, y, 1), r, m, 6, .75, n=3))
        b = A(-.035, y * .19, 1.165); c.add('ears', ball(b, (.045, .070, .070), 'fur_black', 9, 6, (y * -24, 0, 0)), ball(b + A(.026, y * .003, .002), (.030, .046, .046), 'fur_white', 8, 5, (y * -24, 0, 0)))
    # welding mask, flipped up: a bent shield with a window, on two hinges
    def shield():
        U, W = np.linspace(-1, 1, 9), np.linspace(0, 1, 6); P, Q, F3 = [], [], []
        for w in W:
            for u in U:
                t = u * math.radians(74); r = .245 - .02 * w; half_ = 1 - .22 * w ** 2; y = r * math.sin(t * half_); x = r * math.cos(t * half_) - .10; z = w * .30; P.append((x * (1 - .10 * w), y, z)); Q.append((x * (1 - .10 * w) - .022, y * .92, z))
        n = len(P); id = lambda i, j: i * 9 + j; F3 = [(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)) for i in range(5) for j in range(8)]; F3 += [tuple(n + k for k in f[::-1]) for f in F3]
        per = [id(0, j) for j in range(9)] + [id(i, 8) for i in range(1, 6)] + [id(5, j) for j in range(7, -1, -1)] + [id(i, 0) for i in range(4, 0, -1)]; L = len(per); F3 += [(per[(i + 1) % L], per[i], per[i] + n, per[(i + 1) % L] + n) for i in range(L)]
        return Part(np.concatenate([P, Q]), F3, ['metal_mask'] * 40 + ['fur_black'] * 40 + ['metal_maskedge'] * L, 34)
    m = shield() + box((.140, 0, .155), (.020, .115, .058), 'metal_maskedge', bev=.012) + box((.156, 0, .155), (.012, .092, .038), 'glass_weld', bev=.006) + rivet((.072, -.168, .06), (.72, -.70, 0), .017, 'metal_brass', 6) + rivet((.072, .168, .06), (.72, .70, 0), .017, 'metal_brass', 6) + box((.095, .105, .245), (.020, .040, .012), 'rust_orange', (20, 0, 30), .005)
    c.add('head', m.rot((0, -58, 0)).move(.135, 0, 1.135)); c.add('head', strap(hd, [(.14, -.18, 1.13), (.03, -.25, 1.085), (-.10, -.22, 1.06), (-.21, 0, 1.05), (-.10, .22, 1.06), (.03, .25, 1.085), (.14, .18, 1.13)], .046, 'cloth_apronedge', .018, 14))
    for y in (-1, 1): c.add('head', cyl((.075, y * .205, 1.13), (.075, y * .270, 1.13), .044, 'metal_brass', seg=9, bev=.01))
    # ---- arms with big gloves
    for s, y in (('L', 1), ('R', -1)):
        sh, el, wr = A(.0, y * .265, .73), A(.015, y * .365, .575), A(.06, y * .405, .44); d = unit(wr - el)
        c.add('arm' + s, tube([sh, (sh + el) / 2, el], [.106, .096, .084], F, 10), spike(sh + A(-.03, y * .05, .03), sh + A(-.09, y * .13, -.07), .055, FD, 6), spike(sh + A(.0, y * .06, .0), sh + A(-.02, y * .15, -.10), .05, FD, 6))
        c.add('fore' + s, ball(el, .084, F, 10, 6), tube([el, el + d * .10], [.083, .074], F, 9, ends='oo'), lathe([(0, .055), (.088, .050), (.100, .058), (.092, .125), (.074, .140), (0, .140)], el, d, 'cloth_glove', 11, 40), ring(el + d * .068, d, .094, .014, 'cloth_glovedark', 11, 5)); h = el + d * .175
        c.add('fore' + s, blob(join(.022, ell(h, (.080, .060, .066)), *[cap(h + A(x, 0, -.03), h + A(x * 1.15 + .012, -y * .006, -.088), .033, .030) for x in (-.044, .004, .050)], cap(h + A(.05, -y * .01, .01), h + A(.105, -y * .02, -.030), .031, .028)), 'cloth_glove', 200, res=34))
    # ---- legs, boots, burners
    for s, y in (('L', 1), ('R', -1)):
        a, k, f = A(.0, y * .135, .36), A(.0, y * .145, .215), A(.0, y * .145, .075)
        c.add('leg' + s, tube([a, (a + k) / 2, k], [.127, .116, .100], F, 10)); c.add('shin' + s, ball(k, .100, F, 10, 6), tube([k, k - A(0, 0, .13)], [.094, .092], 'cloth_boot', 10), ring(k - A(0, 0, .045), (0, 0, 1), .096, .022, 'cloth_apronedge', 12, 6))
        b = A(-.125, y * .215, .195); ax = unit(A(-.30, y * .12, -1)); c.add('shin' + s, lathe([(0, -.135), (.030, -.120), (.056, -.075), (.062, -.020, 'rust_orange'), (.062, .040, 'metal_dark'), (.038, .055, 'metal_mid'), (.064, .100, 'glow_warm'), (.068, .118), (.048, .118), (.030, .085), (0, .080)], b, ax, 'metal_light', 9, 35), ring(b, ax, .062, .012, 'metal_mid', 9, 4), box(A(-.075, y * .185, .19), (.045, .028, .022), 'metal_dark', (0, 0, -y * 36), .006), tube([b - ax * .12, b - ax * .145 + A(.05, 0, .02), k + A(-.02, y * .085, .0)], .013, 'metal_copper', 5, 4))
        c.add('foot' + s, blob(join(.035, ell((-.005, y * .145, .085), (.096, .088, .075)), ell((.085, y * .147, .060), (.100, .086, .058))), 'cloth_boot', 150, res=28), box((.045, y * .146, .014), (.145, .090, .014), 'rubber_black', bev=.010), patch(ell((.085, y * .147, .060), (.100, .086, .058)), (.17, y * .147, .08), .13, .10, 'metal_mid', 0, .012, 3, 2, jit=.0))
    # ---- short brush tail
    c.add('tail1', tube([(-.19, 0, .41), (-.28, 0, .385), (-.355, 0, .35)], [.060, .078, .080], F, 8)); c.add('tail2', tube([(-.345, 0, .355), (-.42, 0, .33), (-.52, 0, .33)], [.079, .066, .0], [F, 'fur_white'], 8, ends='rr'), spike((-.37, .03, .36), (-.48, .07, .39), .042, 'fur_white', 5, n=2), spike((-.37, -.03, .34), (-.48, -.07, .28), .042, 'fur_white', 5, n=2))
    return c
