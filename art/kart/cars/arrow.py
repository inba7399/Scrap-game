"""Violet Arrow: a needle between four free wheels, gold floor and front wing, a V engine in the open behind the driver and one very wide wing high above everything."""
from carkit import *

GOLD, GOLDM, WHITE = 'metal:e0ac30', 'chrome:e8b23c', 'gloss:f6f2ff'
ZF, ZB, RF, RB = .645, -.60, .215, .285


def body():
    k = lambda z, w, yb, ym, ys, valley, yv, wc, yc, wt, yt, top: (z, [(0, yb, 0), (w - .05, yb, .03), (w - .01, yb + .04, .03), (w, ym, .06), (w - .035, ys, .05), (valley, yv, .03), (wc, yc, .04), (wt, yt, .05), (0, top, 0)])
    return Shell([k(-.98, .135, .20, .28, .375, .09, .385, .07, .388, .04, .390, .392), k(-.72, .165, .16, .28, .385, .11, .395, .09, .398, .05, .400, .402), k(-.44, .200, .14, .28, .385, .14, .395, .11, .398, .06, .400, .402), k(-.22, .370, .13, .27, .385, .22, .395, .155, .440, .09, .600, .630),
                  k(-.06, .425, .13, .27, .392, .25, .395, .185, .440, .12, .610, .645), k(.12, .410, .13, .26, .375, .25, .375, .185, .415, .12, .565, .595), k(.32, .250, .14, .25, .345, .19, .365, .15, .395, .09, .445, .460), k(.55, .175, .15, .24, .320, .13, .345, .10, .360, .06, .370, .376), k(.82, .125, .15, .21, .262, .09, .285, .07, .296, .04, .302, .305), k(1.06, .075, .15, .18, .205, .055, .215, .04, .220, .02, .223, .225)],
                 nz=130, ends=(.02, .010), fair=(4, 1))
def wing(l, c, th, mat, tilt, camber=.018, seg=9):
    """A wing across the car, middle at 0; tilt: how steep."""
    t = (1 - np.cos(np.linspace(0, math.pi, seg))) / 2; z = c * (.5 - t); up = th * 2.2 * (np.sqrt(t) * (1 - t)) - camber * 4 * t * (1 - t); dn = -th * .8 * (np.sqrt(t) * (1 - t)) - camber * 4 * t * (1 - t); q = np.vstack([np.column_stack([z, up]), np.column_stack([z, dn])[-2:0:-1]]); return slab(q, l, mat, 'x').at(rx=tilt)


def make():
    car = Car('arrow', (.600, ZF, RF, .20), (.575, ZB, RB, .295)); s = body(); b = car.add
    # ---- glass, air mouths, painted arrows
    b(s.window(soft([(0, .395), (.120, .335), (.172, .16), (.160, -.02), (.080, -.115), (-.080, -.115), (-.160, -.02), (-.172, .16), (-.120, .335)], 3), 'top', .010, trim=GOLDM, step=.10, far=.016))
    b(both(s.print(rounded([(.225, .185), (.375, .185), (.370, .335), (.225, .350)], .03, 2), 'front', DARK, .005, .10)))
    chev = lambda z, w, d, t: [(0, z + d), (w, z), (w, z - t), (0, z + d - t), (-w, z - t), (-w, z)]; b([s.print(chev(.52 + i * .125, .105 - i * .016, .07, .050), 'top', WHITE, .005, .2) for i in range(4)])
    b(both([s.print([(z + .075, .262), (z, .335), (z - .05, .335), (z + .025, .262), (z - .05, .190), (z, .190)], 'side', WHITE, .005, .2) for z in (.03, -.07, -.17)], s.line([(.18, .372), (-.24, .372)], 'side', .012, GOLDM, .008, step=.12)))
    # ---- gold floor with turned-up edges, front wing
    floor = [(-.13, 1.00), (.13, 1.00), (.155, .60), (.30, .40), (.475, .32), (.500, .20), (.485, -.22), (.38, -.30), (.38, -.98), (-.38, -.98), (-.38, -.30), (-.485, -.22), (-.500, .20), (-.475, .32), (-.30, .40), (-.155, .60)]; b(slab(floor, .032, GOLD, 'y', .010).at(0, .120, 0), both(box(.018, .070, .52, GOLD, .006).at(.492, .150, 0)))
    nw = lambda V: np.column_stack([V[:, 0], V[:, 1] + .030 * np.clip((abs(V[:, 0]) - .1) / .5, 0, 1) ** 2, V[:, 2] - .22 * np.clip((abs(V[:, 0]) - .1) / .6, 0, 1)]); blade = [(-.66, .06), (-.30, .075), (-.1, .085), (.1, .085), (.30, .075), (.66, .06), (.66, -.06), (.30, -.085), (.1, -.10), (-.1, -.10), (-.30, -.085), (-.66, -.06)]
    b(slab(blade, .024, GOLD, 'y', .008).tf(nw).at(0, .120, 1.02), both(slab(rounded([(-.15, 0), (.12, 0), (.13, .05), (.05, .115), (-.13, .115)], .02, 1), .020, PAINT, 'x', .006).at(.665, .100, .865), box(.34, .016, .065, PAINT, .005, lean=-.02).at(.44, .190, .885, ry=17)))
    # ---- engine in the open, pipes round both sides to the tail
    still, top = mill(.250, .40, .27, 'stacks', 6, 4, .036, .120, belt_=False); b(at(still, 0, .345, -.47)); car.blower((0, .47, -.47), at(top, 0, .345, -.47))
    for i in range(4): z = -.345 - i * .085; b(both(tube([(.105, .455, z), (.190, .445, z - .01), (.215, .385, z - .08), (.195, .350, min(z - .20, -.60 - i * .03))], .020, CHROME, 5, 4, 'of')))
    b(both(tube([(.197, .345, -.58), (.190, .345, -.82), (.165, .375, -.96), (.155, .395, -1.06)], [.030, .038, .040, .046], CHROME, 9, 6, 'rh'))); car.exhaust((.153, .400, -1.08))
    b(bevel(box(.20, .17, .20, 'metal:b9bfc7', 0, taper=(.8, .8)).at(0, .30, -.98), .02), fine(bolts([(x, y, -1.085) for x in (-.07, .07) for y in (.25, .35)], (0, 0, -1), .012, SILVER)), pill(rounded([(-.040, .255), (.040, .255), (.040, .335), (-.040, .335)], .01, 1), 'back', .022, RED).at(0, 0, -1.08))
    # ---- the great wing
    y = .850; b(wing(1.26, .230, .030, PAINT, 10).at(0, y, -.885)); flap = [wing(1.25, .165, .018, WHITE, 62, .010, 7)]       # the flap stands so steep that its back looks at the player
    flap += both([pill(A([(x + .058, 0), (x, .046), (x - .046, .046), (x + .012, 0), (x - .046, -.046), (x, -.046)]), 'back', .005, PAINT).at(0, 0, .0, rx=-28) for x in (.16, .30, .44)]); b(at(flap[:1], 0, y + .062, -1.030), at(flap[1:], 0, y + .060, -1.045))
    b(both(slab(rounded([(-1.095, .775), (-.800, .760), (-.745, .840), (-.800, .945), (-1.095, .985)], .03, 2), .022, PAINT, 'x', .007).at(.640, 0, 0), pill(rounded([(-.007, 0), (.007, 0), (.007, .150), (-.007, .150)], .002, 1), 'back', .010, RED).at(.640, .806, -1.092), slab([(-.985, .36), (-.86, .36), (-.82, .62), (-.86, .855), (-.98, .880), (-.94, .62)], .020, PAINT, 'x', .006).at(.105, 0, 0)))
    # ---- arms to the wheels, axles
    arm = lambda a, c, r=.014, m=CHROME: tube([a, c], r, m, 4); hf, hb = (.50, RF, ZF), (.44, RB, ZB)
    b(both(arm((.14, .285, ZF + .12), (.52, .265, ZF)), arm((.15, .300, ZF - .14), (.52, .265, ZF)), arm((.13, .18, ZF + .10), (.52, .165, ZF)), arm((.15, .18, ZF - .13), (.52, .165, ZF)), fine(arm((.13, .31, ZF), (.50, .18, ZF), .018, 'gloss:e8341c')), rod((.48, RF, ZF), (.56, RF, ZF), .05, STEEL, 6)))
    b(both(arm((.16, .335, -.74), (.46, .355, ZB)), arm((.17, .335, -.46), (.46, .355, ZB)), arm((.15, .20, -.74), (.46, .215, ZB)), arm((.19, .20, -.42), (.46, .215, ZB)), rod((.14, RB, ZB), (.47, RB, ZB), .030, STEEL, 6)))
    b(s.low(1250)); car.wheels(wheel(RF, .20, 'metal:5f646e', style='fork', spokes=5, lip='gloss:f0b428', cap='gloss:f0b428', seg=18, bore=.62, back=True), wheel(RB, .295, 'metal:5f646e', style='fork', spokes=5, lip='gloss:f0b428', cap='gloss:f0b428', seg=20, bore=.62, back=True)); return car
