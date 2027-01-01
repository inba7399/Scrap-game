"""Gecko GT: small and round as a ball, two big eyes on the roof, spots down its back, the little engine hangs out behind with two pipes that point upwards."""
from carkit import *

LIME, NIGHT = 'gloss:e2f53a', 'gloss:12351c'
ZF, ZB, RF, RB = .53, -.52, .240, .262


def body():
    k = lambda z, w, yb, ym, ys, wv, yv, wr, yr, top, dz=0: (z, [(0, yb, 0, dz), (w - .12, yb, .05, dz), (w - .03, yb + .05, .07, dz), (w, ym, .12, dz), (w - .045, ys, .10, dz), (wv, yv, .08, dz), (wr, yr, .14, dz), (wr * .55, top - .02, .14, dz), (0, top, 0, dz)])
    st = [k(-.955, .320, .30, .42, .480, .25, .540, .18, .590, .625), k(-.90, .400, .27, .42, .520, .30, .585, .22, .640, .680), k(-.78, .520, .22, .43, .590, .375, .660, .29, .750, .800), k(-.52, .590, .18, .42, .610, .430, .680, .355, .845, .905), k(-.20, .590, .16, .40, .570, .455, .645, .390, .900, .965), k(.06, .585, .16, .39, .550, .455, .625, .380, .885, .955),
          k(.28, .585, .16, .38, .545, .440, .595, .340, .735, .800), k(.53, .585, .17, .37, .545, .410, .575, .280, .610, .635), k(.76, .520, .20, .35, .485, .360, .505, .230, .525, .540), k(.90, .400, .24, .34, .405, .280, .420, .180, .430, .440)]
    def shape(V):
        x, y, z = V.T.copy(); up = np.clip((y - .15) / .1, 0, 1)
        for zc, yc, r in ((ZB, RB, RB + .024), (ZF, RF, RF + .024)): d = np.hypot(z - zc, y - yc) / r; x += .050 * np.exp(-((d - 1.0) / .24) ** 2) * np.clip((x - .36) / .14, 0, 1) * up
        return np.column_stack([x, y, z])
    return Shell(st, deform=shape, ends=(.05, .030), fair=(5, 2), crown=.04)


def make():
    car = Car('gecko', (.580, ZF, RF, .215), (.578, ZB, RB, .250)); s = body(); b = car.add; seen = lambda f: (lambda q: np.tile(lin(f), (len(q), 1)))
    b(both(*s.arch(ZB, RB, RB + .024, .36, seg=13), *s.arch(ZF, RF, RF + .024, .40, seg=12)))
    # ---- glass
    b(s.window(rounded([(-.385, .645), (.385, .645), (.300, .860), (-.300, .860)], [.10, .10, .09, .09], 3), 'front', .012, trim=CHROME, step=.13, far=.010), s.window(rounded([(-.270, .690), (.270, .690), (.215, .850), (-.215, .850)], .07, 3), 'back', .012, trim=CHROME, step=.13, far=.010))
    b(both(s.window(rounded([(-.315, .650), (.225, .640), (.060, .845), (-.235, .850)], [.06, .05, .07, .07], 3), 'side', .014, trim=CHROME, far=.010)))
    # ---- spots down the back and over the bonnet, a hand on the door
    def spot(x, y, r, view, r2=None, lift=.004): o = circle((x, y), r, 7 if LESS[0] else 11, r2); return s.print(o, view, LIME, lift, .3) if LESS[0] else s.print(o, view, NIGHT, lift, .15, heart=grow(o, -r * .28), HM=LIME)
    b(spot(0, -.02, .062, 'top'), spot(0, -.18, .078, 'top'), spot(0, -.36, .066, 'top', .074), both(spot(.145, -.10, .046, 'top'), spot(.165, -.29, .056, 'top'), spot(.29, .565, .048, 'top'), spot(.14, .52, .040, 'top')), spot(0, .66, .050, 'top'), both(spot(.400, .585, .044, 'back'), spot(.43, .48, .034, 'back')))
    c, hand = A(-.02, .345), [s.print(circle((-.02, .345), .040, 8), 'side', LIME, .004, .2)]
    for a in (-8, 36, 80, 124, 168): d = A(math.cos(rad(a)), math.sin(rad(a))); n = A(-d[1], d[0]) * .013; e = c + d * .122; hand += [s.print(A([c - n, e - n, e + n, c + n]), 'side', LIME, .005, .2), s.print(circle(e, .030, 7), 'side', LIME, .006, .2)]
    b(both(hand))
    # ---- seams
    b(both(s.line(soft([(.265, .60), (.262, .42), (.23, .235), (-.20, .225), (-.262, .33), (-.268, .45)], 2, False), 'side', .006, step=.12), s.line([(-.17, .545), (-.10, .548)], 'side', .018, CHROME, .011, step=.05)))
    # ---- eyes on the roof: lid, chrome ring, yellow eye with a slit
    eye = [lathe([(0, -.130), (.060, -.118), (.100, -.085), (.124, -.035), (.126, .015), (.118, .040, CHROME), (.126, .048), (.112, .062, 'glow:b8a400'), (.070, .096), (0, .110)], PAINT, 13, 60, 'z'), pill([(-.016, -.066), (0, -.084), (.016, -.066), (.016, .066), (0, .084), (-.016, .066)], 'front', .030, 'dark:08090a').at(0, 0, .086)]
    b(both(at(eye, .250, .965, .075, rx=-4, ry=8)), fine(both(lathe([(.108, -.01), (.130, 0), (.108, .012)], CHROME, 12).at(.250, .895, .060))))
    # ---- engine at the back: a dark bay, a fan, ribbed cylinders, pipes that point up
    b(s.window(rounded([(-.275, .315), (.275, .315), (.225, .535), (-.225, .535)], .06, 2), 'back', .09, fill=DARK, trim=CHROME, step=.3)); z = -.955
    cyl = lathe([(.052, 0), (.066, .006, SILVER), (.066, .016, DARK), (.054, .020, SILVER), (.066, .026), (.066, .036, DARK), (.054, .040, SILVER), (.066, .046), (.066, .056, DARK), (.054, .060, SILVER), (.066, .066), (.066, .080, CHROME), (.050, .096), (0, .100)], CHROME, 9, 40, 'x'); b(both(at(cyl, .100, .375, z - .010)))
    hub = [lathe([(.118, -.06), (.118, .010, SILVER), (.110, .020), (.100, .010, DARK), (.096, -.03), (0, -.03)], CHROME, 14, 50, 'z').at(ry=180), pill(circle((0, 0), .030, 8), 'back', .030, 'gloss:e8341c').at(0, 0, .0), [facing(P([(.022, -.014, -.006), (.094, -.036, -.004), (.094, .022, .012), (.022, .012, .006)], [(0, 1, 2, 3)], SILVER, 30), (0, 0, -1)).at(rz=i * 60) for i in range(6)]]
    car.blower((0, .455, z), at(hub, 0, .470, z - .030), box(.16, .06, .09, 'metal:d8dce2', .012).at(0, .345, z))
    b(both(tube([(.17, .330, -.90), (.20, .285, -.99), (.245, .300, -1.055), (.285, .395, -1.075), (.315, .510, -1.095)], [.026, .030, .034, .042, .054], SILVER, 9, 9, 'oh'))); car.exhaust((.320, .530, -1.10))
    # ---- lamps, bumpers, a grin
    b(both(s.mount(lathe([(.046, -.01), (.050, .012), (.040, .022, RED), (.024, .032), (0, .036)], CHROME, 11, 50, 'z'), (.415, .385), 'back', normal=.6), s.mount(lathe([(.066, -.02), (.072, .016), (.058, .026, LIGHT), (.034, .038), (0, .042)], CHROME, 12, 50, 'z'), (.385, .415), 'front', normal=.45)))
    b(s.print(soft([(-.29, .345, 1), (-.15, .318), (0, .310), (.15, .318), (.29, .345, 1), (.15, .285), (0, .272), (-.15, .285)], 3), 'front', DARK, .005, .2)); bar = [(-.012, -.026), (.016, -.024), (.024, 0), (.016, .024), (-.012, .026)]
    path = [(.53, .255, -.84), (.42, .250, -.955), (.20, .247, -1.015), (0, .246, -1.025)]; b(sweep(path + [(-x, y, k) for x, y, k in path[-2::-1]], bar, CHROME, 12)); path = [(.53, .235, .84), (.42, .232, .945), (.20, .230, 1.005), (0, .230, 1.02)]; b(sweep((path + [(-x, y, k) for x, y, k in path[-2::-1]])[::-1], bar, CHROME, 12))
    b(box(.74, .06, 1.60, DARK, .015).at(0, .175, 0), fine(rod((-.48, RB, ZB), (.48, RB, ZB), .035, STEEL), rod((-.48, RF, ZF), (.48, RF, ZF), .030, STEEL)))
    b(s.low(1750)); kw = dict(style='bar', spokes=6, lip='gloss:d8ee30', cap=CHROME); car.wheels(wheel(RF, .215, 'metal:c9ced6', seg=18, **kw), wheel(RB, .250, 'metal:c9ced6', seg=20, **kw)); return car
