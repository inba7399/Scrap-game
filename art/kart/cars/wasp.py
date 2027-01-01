"""Night Wasp: an insect on wheels. A striped body stands up behind with a sting, six jointed legs hold four wheels, two pairs of wings, a head with huge eyes; its engine hangs under the body."""
from carkit import *

BLACK, EYE, WING, VEIN = 'gloss:16161b', 'gloss:c2141c', 'gloss:bfe6f2', 'gloss:22262e'
ZF, ZB, RF, RB = .60, -.58, .220, .285


def body():
    k = lambda z, w, yb, ym, ys, ws, top, r=.10: (z, [(0, yb, 0), (w - .07, yb, .05), (w, ym, .10), (w - .03, ys, .08), (ws, top - .03, r), (0, top, 0)])
    return Shell([k(-.36, .085, .33, .41, .47, .055, .510, .03), k(-.26, .170, .27, .39, .49, .105, .560, .06), k(-.08, .290, .20, .36, .50, .190, .640), k(.10, .325, .18, .34, .48, .215, .660), k(.28, .290, .17, .32, .44, .190, .560), k(.42, .215, .18, .30, .39, .135, .440, .07), k(.54, .215, .18, .30, .39, .135, .425, .07), k(.70, .265, .17, .29, .40, .170, .440), k(.86, .235, .17, .27, .355, .150, .390), k(.98, .140, .19, .25, .300, .090, .320, .05)], nz=130, ends=(.05, .07), fair=(4, 1))
def wing(mat, span, root, tip, back):
    """A leaf from the root outwards: (out, along z)."""
    return soft([(0, root * .5), (span * .45, tip * .55), (span * .92, tip * .30 - back * .6), (span, -back), (span * .78, -back - tip * .45), (span * .35, -tip * .42 - back * .3), (0, -root * .5)], 3)


def make():
    car = Car('wasp', (.605, ZF, RF, .190), (.580, ZB, RB, .255)); s = body(); b = car.add
    # ---- glass drop over the back, stripes over nose and shoulders
    b(s.window(soft([(0, .395), (.110, .335), (.190, .19), (.195, .05), (.130, -.08), (-.130, -.08), (-.195, .05), (-.190, .19), (-.110, .335)], 3), 'top', .010, trim=CHROME, step=.12, far=.014))
    band = lambda z, w, d, x: [(-x, z - d), (0, z), (x, z - d), (x, z - d - w), (0, z - w), (-x, z - d - w)]; b(s.print(band(-.125, .050, .03, .235), 'top', BLACK, .005, .14), s.print(band(-.215, .050, .03, .155), 'top', BLACK, .005, .14), s.print([(-.040, .955), (.040, .955), (.085, .60), (.030, .50), (-.030, .50), (-.085, .60)], 'top', BLACK, .005, .14))
    b(both(s.print(soft([(.30, .300, 1), (.06, .285), (-.20, .400, 1), (.04, .375)], 3), 'side', BLACK, .005, .15), s.line(soft([(.34, .345), (.06, .390), (-.24, .445)], 3, False), 'side', .012, CHROME, .008, step=.12)))
    # ---- the eyes, feelers, jaws
    eye = ball(.095, .135, .165, EYE, less(12, .55), less(7, .6)).at(rz=-24, ry=-14); b(both(eye.at(.205, .400, .735), fine(ball(.030, .034, .045, 'gloss:ffd9d2', 6, 4).at(.262, .475, .775))))
    b(both(tube([(.060, .410, .78), (.105, .600, .83), (.190, .720, .90), (.285, .735, 1.01)], [.016, .013, .012, .012], BLACK, 5, 6, 'or') if not LESS[0] else tube([(.060, .410, .78), (.190, .720, .90), (.285, .735, 1.01)], .025, BLACK, 3, None), ball(.030, .030, .030, PAINT, 7, 5).at(.290, .735, 1.015)))
    b(both(tube([(.120, .250, .93), (.175, .225, 1.03), (.130, .205, 1.095), (.050, .205, 1.10)], [.040, .036, .026, .008], CHROME, 7, less(7, .4), 'op'), s.mount(lathe([(.036, -.02), (.042, .010), (.034, .018, LIGHT), (0, .028)], CHROME, 10, 50, 'z'), (.105, .275), 'front', normal=.4)))
    # ---- hind body: a drop with stripes, bent upwards, and the sting
    pr = [(0, -1.060), (.040, -1.040, CHROME), (.062, -1.005, BLACK), (.120, -.955, PAINT), (.165, -.905), (.172, -.895, BLACK), (.215, -.835), (.221, -.823, PAINT), (.247, -.755), (.250, -.740, BLACK), (.258, -.670), (.257, -.655, PAINT), (.245, -.580), (.241, -.566, BLACK), (.212, -.495), (.205, -.482, PAINT), (.160, -.415), (.150, -.402, BLACK), (.095, -.345), (.070, -.300), (0, -.290)]
    rise = lambda V: V + np.column_stack([0 * V[:, 2], .470 + .245 * np.clip((-.30 - V[:, 2]) / .55, 0, 1.4) ** .8 - .05 * np.clip((-.85 - V[:, 2]) / .2, 0, 2) ** 2, 0 * V[:, 2]]); b(lathe(pr, CHROME, 18, 60, 'z').at(k=(1.06, .88, 1)).tf(rise))
    b(tube([(0, .700, -1.020), (0, .690, -1.070), (0, .650, -1.110), (0, .590, -1.125)], [.046, .036, .022, .004], CHROME, 8, 6, 'op'))
    b(both(lathe([(.030, -.03), (.046, .0), (.050, .018), (.042, .026, RED), (.024, .042), (0, .046)], CHROME, 10, 50, 'z').at(ry=180).at(rx=6, ry=-26).at(.135, .640, -.955)))
    # ---- wings: two pairs, frames with light panes, standing up in a V
    def leaf(span, root, tip, back, x, y, z, rz, rx):
        out = wing(0, span, root, tip, back); out = thin(out, .035) if LESS[0] else out; o = [slab(out, .016, VEIN, 'y')]; c = A(out).mean(0)
        for lo, hi in ((.07, .36), (.40, .66), (.70, .93)):
            q = A(out); q = c + (q - c) * (.84, .76); a = [p for p in dense(q, .12 if LESS[0] else .07) if lo * span < p[0] < hi * span]
            if len(a) > 2: m = sorted(a, key=lambda p: math.atan2(p[1] - np.mean([w[1] for w in a]), p[0] - np.mean([w[0] for w in a]))); V = np.column_stack([A(m)[:, 0], np.full(len(m), .0105), A(m)[:, 1]]); f = [tuple(range(len(m)))]; o += [facing(P(V, f, WING, 30), (0, 1, 0)), facing(P(V * A(1, -1, 1), f, WING, 30), (0, -1, 0))]
        return at(at(o, rx=rx), x, y, z, rz=rz)
    b(both(leaf(.640, .100, .270, .120, .120, .610, -.130, 40, 12), leaf(.500, .080, .210, .140, .130, .570, -.265, 14, 8))); b(fine(both(ball(.040, .035, .070, CHROME, 7, 5).at(.125, .615, -.130), ball(.034, .030, .055, CHROME, 7, 5).at(.130, .575, -.265))))
    # ---- six legs: thigh, knee, shin
    def leg(a, k, f, r=.040): a, k, f = A(a), A(k), A(f); return [rod(a, k, r, BLACK, 4), rod(k, f, r * .9, PAINT, 4)] if LESS[0] else [tube([a, a * .45 + k * .55 + A(0, .020, 0), k], [r * .75, r * 1.1, r * .7], BLACK, 6, None, 'oo'), ball(r * 1.05, r * 1.05, r * 1.05, CHROME, 7, 4).at(*k), tube([k, k * .45 + f * .55, f], [r * .75, r * .9, r * .6], PAINT, 6, None, 'oo')]
    b(both(leg((.190, .370, .400), (.415, .570, .555), (.480, RF, ZF)), leg((.270, .330, .060), (.500, .490, .010), (.610, .130, .030), .036), leg((.150, .400, -.250), (.395, .640, -.470), (.430, RB, ZB), .046), ball(.050, .026, .070, CHROME, 8, 4).at(.620, .115, .035)))
    b(rod((-.50, RB, ZB), (.50, RB, ZB), .036, STEEL), rod((-.50, RF, ZF), (.50, RF, ZF), .030, STEEL), fine(both(tube([(.20, .24, .46), (.34, .215, .56), (.49, .190, ZF)], .014, CHROME, 5), tube([(.12, .24, -.30), (.28, .20, -.46), (.44, .215, ZB)], .016, CHROME, 5))))
    # ---- the engine under the hind body, its pipes end beside it
    still, top = mill(.330, .400, .300, 'carbs', 5, 3, .036, .060, belt_=False); z = -.700; b(at(still, 0, .155, z)); car.blower((0, .30, z), at(top, 0, .155, z), at([lathe([(.088, -.02), (.092, .006, SILVER), (.080, .020), (.070, .012, DARK), (0, .004)], CHROME, 13, 50, 'z').at(ry=180), pill(circle((0, 0), .024, 7), 'back', .020, 'gloss:e8341c'), [facing(P([(.018, -.010, -.014), (.068, -.026, -.014), (.068, .016, -.024), (.018, .010, -.020)], [(0, 1, 2, 3)], SILVER, 30), (0, 0, -1)).at(rz=i * 72) for i in range(5)]], 0, .365, z - .205))
    b(box(.20, .09, .05, 'metal:c6ccd4', .010).at(0, .225, z - .215), fine(bolts([(x, .225, z - .242) for x in (-.07, 0, .07)], (0, 0, -1), .012, SILVER)))
    for i in range(3): q = z + .12 - i * .12; b(both(tube([(.130, .300, q), (.215, .315, q - .01), (.270, .275, q - .08)], .022, CHROME, 5, 3, 'of')))
    b(both(tube([(.255, .290, -.60), (.280, .265, -.80), (.285, .290, -.95), (.300, .350, -1.06)], [.030, .038, .042, .056], SILVER, 10, 7, 'rh'))); car.exhaust((.303, .365, -1.085)); b(box(.34, .035, 1.00, DARK, .010).at(0, .165, -.28))
    b(s.low(less(1000, .85))); kw = dict(style='blade', spokes=6, lip='gloss:ffcf1f', cap='gloss:ffcf1f', bore=.64, back=True); car.wheels(wheel(RF, .190, 'metal:5b606a', seg=18, **kw), wheel(RB, .255, 'metal:5b606a', seg=20, **kw)); return car
