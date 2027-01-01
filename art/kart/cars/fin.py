"""Silver Fin: a long low cruiser with two tail fins as high as a house, a jet turbine lies between them; white-wall tyres with smooth covers."""
from carkit import *

CREAM = 'gloss:f6f1e2'
ZF, ZB, RF, RB = .68, -.56, .215, .250


def body():
    k = lambda z, w, yb, ym, ys, xs, xv, yv, wc, yc, wt, yt, top, dz=0: (z, [(0, yb, 0, dz), (w - .14, yb, .03, dz), (w - .03, yb + .045, .05, dz), (w, ym, .09, dz), (xs, ys, .06, dz), (xv, yv, .05, dz), (wc, yc, .05, dz), (wt, yt, .07, dz), (0, top, 0, dz)])
    st = [k(-1.04, .600, .26, .40, .560, .530, .36, .470, .22, .470, .12, .472, .474), k(-.90, .640, .20, .40, .575, .545, .37, .475, .22, .475, .12, .478, .480), k(-.56, .670, .17, .40, .570, .555, .38, .485, .24, .490, .14, .495, .498), k(-.28, .650, .16, .37, .530, .545, .42, .480, .31, .500, .18, .590, .620),
          k(-.06, .635, .15, .35, .505, .535, .45, .475, .355, .510, .235, .665, .705), k(.16, .635, .15, .35, .495, .535, .45, .470, .345, .500, .225, .650, .695), k(.38, .645, .15, .35, .495, .535, .42, .465, .30, .475, .18, .515, .535), k(.68, .655, .16, .35, .500, .530, .38, .445, .24, .440, .13, .450, .458), k(.94, .620, .19, .34, .470, .500, .36, .405, .22, .395, .12, .400, .405), k(1.06, .560, .23, .33, .430, .460, .34, .375, .20, .365, .11, .368, .370)]
    def shape(V):
        x, y, z = V.T.copy(); up = np.clip((y - .15) / .1, 0, 1)
        for zc, yc, r in ((ZB, RB, RB + .022), (ZF, RF, RF + .024)): d = np.hypot(z - zc, y - yc) / r; x += .014 * np.exp(-((d - 1.0) / .22) ** 2) * np.clip((x - .42) / .12, 0, 1) * up
        return np.column_stack([x, y, z])
    return Shell(st, deform=shape, ends=(.012, .05), fair=(4, 1))


def make():
    car = Car('fin', (.610, ZF, RF, .19), (.600, ZB, RB, .235)); s = body(); b = car.add
    b(both(*s.arch(ZB, RB, (RB + .030, RB + .012), .46, seg=12), *s.arch(ZF, RF, RF + .024, .49, seg=11)))
    # ---- a glass bubble with a chrome band across
    b(s.window(soft([(0, .440), (.190, .400), (.300, .24), (.325, .05), (.290, -.15), (.170, -.300), (-.170, -.300), (-.290, -.15), (-.325, .05), (-.300, .24), (-.190, .400)], 3), 'top', .010, trim=CHROME, step=.13, far=.014))
    b(fine(s.print([(-.33, .015), (.33, .015), (.33, -.025), (-.33, -.025)], 'top', PAINT, .006, .08)))
    # ---- a cream spear along the side with a chrome edge
    spear = soft([(.36, .405, 1), (.10, .425), (-.20, .445), (-.36, .470), (-.60, .535, 1), (-.335, .400), (-.27, .285), (-.10, .290), (.12, .345)], 4); b(both(s.print(spear, 'side', CREAM, .006, .14), s.line(spear, 'side', .016, CHROME, .012, step=.10, closed=True)))
    # ---- the fins: thick at the foot, sharp at the top, leaning out a little
    out = soft([(.22, .490, 1), (-.20, .600), (-.60, .775), (-.92, .965), (-1.085, 1.055, 1), (-1.092, 1.010, 1), (-1.045, .80), (-1.000, .62), (-1.050, .46, 1), (-.40, .46, 1)], 3); lean = lambda V: np.column_stack([V[:, 0] * (1 - .72 * np.clip((V[:, 1] - .5) / .5, 0, 1)) * np.clip((.25 - V[:, 2]) / .7, .15, 1) + .560 + .14 * np.clip(V[:, 1] - .5, 0, 1), V[:, 1:]])
    fin = slab(out, .110, PAINT, 'x', .016, 1).tf(lean); edge = soft([(.18, .506), (-.20, .606), (-.60, .781), (-.92, .972), (-1.087, 1.063)], 3, False); rim = tube([(0, y, z) for z, y in edge], [(.007 + .010 * i / 12, .012) for i in range(len(edge))], CHROME, 5, None).tf(lean)
    panel = soft([(-.30, .585, 1), (-.60, .720), (-.90, .895, 1), (-.950, .870, 1), (-.930, .75), (-.62, .630)], 3); skin = lambda k: P(np.column_stack([np.full(len(panel), .060 * k), panel[:, 1], panel[:, 0]]), [tuple(range(len(panel)))[::k]], CREAM, 30)
    def side(k): p = skin(k); g = np.cross(p.V[p.T[0][1]] - p.V[p.T[0][0]], p.V[p.T[0][2]] - p.V[p.T[0][0]]); p = p if g[0] * k > 0 else P(p.V, [t[::-1] for t in p.T], CREAM, 30); return p.tf(lean)
    b(both(fin, rim, side(1), side(-1)))
    # ---- rocket lamps in the fins, one above the other
    lamp = lambda r: [lathe([(r * .5, -.10), (r, -.03), (r * 1.12, .0), (r * 1.12, .018), (r * .9, .024, RED), (r * .62, .060), (0, .088)], CHROME, 11, 50, 'z').at(ry=180)]; b(both(at(lamp(.046), .605, .700, -1.035), at(lamp(.058), .585, .560, -1.045)))
    # ---- the turbine
    y = .590; jet = [lathe([(0, .34), (.030, .30), (.060, .26, CHROME), (.130, .245), (.142, .22, SILVER), (.142, .20, 'metal:d5dae1'), (.128, .19), (.128, .06, SILVER), (.136, .055), (.136, .035, CHROME), (.128, .03), (.128, -.10, SILVER), (.136, -.105), (.136, -.125, 'metal:d5dae1'), (.126, -.13), (.116, -.26, SILVER), (.136, -.27), (.136, -.295, CHROME), (.118, -.38, SILVER), (.110, -.385, DARK), (.098, -.28), (.05, -.20), (0, -.20)][::-1], CHROME, 14, 42, 'z')]
    jet += fine([box(.010, .012, .12, SILVER, 0).at(0, .133, -.035).at(rz=a) for a in range(-90, 91, 30)], lathe([(.050, 0), (.040, .03, 'glow:c86a10'), (0, .11)], STEEL, 9, 50, 'z').at(0, 0, -.20, ry=180)); car.blower((0, y, -.66), at(jet, 0, y, -.66)); car.exhaust((.045, y, -1.06), (-.045, y, -1.06))
    b(both(box(.030, .12, .10, 'metal:b9bfc7', .008).at(.085, .500, -.50, rz=-24), box(.030, .12, .10, 'metal:b9bfc7', .008).at(.085, .500, -.82, rz=-24), fine(tube([(.10, .60, -.52), (.20, .56, -.46), (.24, .49, -.42)], .018, CHROME, 5, 4, 'oo'))))
    # ---- tail: a broad chrome bumper with two bullets, a grille of bars above it
    b(s.window(rounded([(-.44, .350), (.44, .350), (.42, .440), (-.42, .440)], .02, 1), 'back', .030, fill=DARK, trim=CHROME, step=.3), fine([box(.016, .084, .016, SILVER, 0).at(x, .395, -1.040) for x in np.linspace(-.36, .36, 9)])); sec = [(-.02, -.050), (.022, -.050), (.038, -.030), (.040, .008), (.026, .034), (-.02, .040)]
    path = [(.655, .295, -.86), (.650, .295, -.96), (.620, .295, -1.03), (.55, .295, -1.065), (.30, .295, -1.085), (0, .295, -1.095)]; b(sweep(path + [(-x, yy, q) for x, yy, q in path[-2::-1]], sec, CHROME, 18, k=[.7, 1, 1, 1, .7])); bullet = lathe([(.052, -.02), (.056, .02), (.042, .045), (0, .062)], CHROME, 11, 60, 'z'); b(both(bullet.at(.33, .300, -1.070, ry=180)))
    # ---- nose: wide mouth with a spike, lamps under lids
    b(s.window(rounded([(-.40, .245), (.40, .245), (.34, .345), (-.34, .345)], .045, 2), 'front', .04, fill=DARK, trim=CHROME, step=.4), [box(.66 - abs(i - 1.5) * .06, .009, .02, SILVER, 0).at(0, .264 + i * .021, 1.085) for i in range(4)], lathe([(.070, -.06), (.064, .01, 'gloss:e8341c'), (.040, .05), (0, .09)], CHROME, 12, 60, 'z').at(0, .295, 1.045))
    b(both(s.mount(lathe([(.062, -.03), (.070, .030), (.056, .038, LIGHT), (.030, .048), (0, .050)], CHROME, 12, 50, 'z'), (.470, .360), 'front', -.01, normal=.3))); path = [(.640, .215, .88), (.630, .215, .98), (.58, .213, 1.045), (.42, .212, 1.080), (0, .212, 1.095)]; b(sweep((path + [(-x, yy, q) for x, yy, q in path[-2::-1]])[::-1], [(q[0] * .8, q[1] * .7) for q in sec], CHROME, 16, k=[.7, 1, 1, 1, .7]), both(bullet.at(.22, .222, 1.065)))
    # ---- seams, floor
    b(both(s.line(soft([(.335, .475), (.35, .36), (.32, .205), (-.18, .205), (-.235, .30), (-.25, .47)], 2, False), 'side', .006, step=.13), s.line([(.40, .95), (.43, .70), (.455, .42)], 'top', .006, step=.13))); b(box(.90, .06, 1.90, DARK, .015).at(0, .175, 0), fine(rod((-.50, RB, ZB), (.50, RB, ZB), .035, STEEL), rod((-.50, RF, ZF), (.50, RF, ZF), .028, STEEL)))
    b(s.low(1500)); kw = dict(style='disc', wall=CREAM, lip='gloss:3fb6c8', cap=CHROME, bore=.60); car.wheels(wheel(RF, .19, seg=18, **kw), wheel(RB, .235, seg=20, **kw)); return car
