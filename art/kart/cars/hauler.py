"""Bone Hauler: hot-rod pickup with a cut-down roof. In front nothing but engine, behind the cab two chimneys, fat wheels stand free beside the small bed. Bones are painted on it."""
from carkit import *

BONE, RUST = 'gloss:f4ead0', 'chrome:d8a04a'
ZF, ZB, RF, RB = .72, -.60, .225, .290


def cab():
    k = lambda z, w, yb, belt, roof, r, top, dz=0: (z, [(0, yb, 0, dz), (w - .04, yb, .02, dz), (w, yb + .04, .03, dz), (w + .014, (yb + belt) / 2, .10, dz), (w, belt, .035, dz), (w - .012, belt + .020, .02, dz), (roof, top - .03, .05, dz * 1.5), (roof - .09, top, .08, dz * 1.5), (0, top + .018, 0, dz * 1.5)])
    return Shell([k(-.33, .385, .24, .545, .335, .05, .780), k(-.27, .400, .22, .550, .345, .05, .795), k(-.05, .408, .21, .552, .352, .05, .806), k(.13, .405, .21, .550, .348, .05, .802), k(.22, .398, .21, .548, .338, .05, .782, .02), k(.27, .385, .22, .545, .350, .05, .640, .02), k(.33, .350, .24, .540, .300, .05, .580, .02)], nz=90, ends=(.03, .03), crown=.015, fair=(1, 1))
def bed():
    k = lambda z, w, yb, top: (z, [(0, yb, 0), (w - .05, yb, .03), (w, yb + .04, .04), (w + .010, (yb + top) / 2, .08), (w + .006, top - .03, .02), (w + .020, top, .012), (w - .02, top + .012, .012), (w - .10, top + .012, .02), (0, top + .012, 0)])
    return Shell([k(-1.02, .385, .28, .550), k(-.95, .400, .26, .560), k(-.60, .408, .25, .562), k(-.36, .402, .25, .558)], nz=70, ends=(.009, .009), fair=(1, 1))
def bone(s, x, y, l, r, turn, view, lift=.006):
    """A painted bone: a bar with two knobs at each end."""
    c, q = math.cos(rad(turn)), math.sin(rad(turn)); M = lambda p: np.column_stack([x + p[:, 0] * c - p[:, 1] * q, y + p[:, 0] * q + p[:, 1] * c]); h = l / 2
    return [s.print(M(A([(-h, -r * .62), (h, -r * .62), (h, r * .62), (-h, r * .62)])), view, BONE, lift, .2), [s.print(M(circle((i * h, j * r * .78), r, 8)), view, BONE, lift + .001, .2) for i in (-1, 1) for j in (-1, 1)]]


def make():
    car = Car('hauler', (.625, ZF, RF, .175), (.582, ZB, RB, .285)); c, d = cab(), bed(); b = car.add
    # ---- glass: the letterbox of a cut-down roof
    b(c.window(rounded([(-.315, .600), (.315, .600), (.275, .738), (-.275, .738)], .035, 2), 'front', .014, trim=CHROME), c.window(rounded([(-.255, .610), (.255, .610), (.230, .735), (-.230, .735)], .035, 2), 'back', .014, trim=CHROME))
    b(both(c.window(rounded([(-.215, .590), (.185, .590), (.140, .745), (-.190, .745)], .03, 2), 'side', .014, trim=CHROME), c.line(soft([(.205, .55), (.215, .40), (.19, .255), (-.20, .255), (-.235, .32), (-.238, .56)], 2, False), 'side', .006, step=.14), c.line([(-.175, .515), (-.125, .517)], 'side', .016, CHROME, .010, step=.06)))
    # ---- bed: planks inside, a tank lies across it
    b(d.window(rounded([(-.345, -.955), (.345, -.955), (.345, -.395), (-.345, -.395)], .03, 2), 'top', .17, fill='wood:8a5a34', step=.3) if not LESS[0] else box(.69, .02, .56, 'wood:8a5a34', 0).at(0, .582, -.675)); b(fine([box(.014, .010, .54, CHROME, 0).at(x, .410, -.675) for x in (-.23, -.115, 0, .115, .23)]))
    tank = [lathe([(0, -.300), (.085, -.290), (.118, -.255), (.118, -.17, RUST), (.124, -.165), (.124, -.140, CHROME), (.118, -.135), (.118, .135, RUST), (.124, .140), (.124, .165, CHROME), (.118, .17), (.118, .255), (.085, .290), (0, .300)], CHROME, 14, 50, 'x')]; b(at(tank, 0, .535, -.50), fine(lathe([(.030, 0), (.034, .02), (.034, .035), (0, .045)], RUST, 8).at(.19, .648, -.50)))
    # ---- bones
    b(both(bone(c, -.01, .400, .24, .036, 12, 'side')), bone(d, 0, .415, .36, .040, 20, 'back'), bone(d, 0, .415, .36, .040, -20, 'back', .009))
    b(both(d.line([(-.97, .525), (-.40, .525)], 'side', .012, CHROME, .008, step=.2)))
    # ---- tail: lamps on stalks, a rolled bar
    b(both(rod((.34, .30, -1.02), (.395, .300, -1.055), .016, STEEL), lathe([(.030, 0), (.052, .016), (.056, .050), (.050, .056, RED), (.040, .064), (0, .070)], CHROME, 12, 50, 'z').at(ry=180).at(.420, .318, -1.020))); b(tube([(-.36, .235, -.98), (-.33, .235, -1.07), (0, .235, -1.085), (.33, .235, -1.07), (.36, .235, -.98)], .026, CHROME, 6, 8, 'rr'), fine(both(rod((.20, .25, -.95), (.20, .235, -1.07), .016, STEEL))))
    # ---- frame, axles
    b(both(tube([(.24, .22, -.95), (.24, .20, .30), (.19, .23, .93)], [(.026, .034)] * 3, DARK, 4, None)), rod((-.50, RB, ZB), (.50, RB, ZB), .045, STEEL), ball(.10, .095, .11, STEEL, 10, 6).at(0, RB, ZB), fine(both(tube([(.18, .24, -.10), (.30, .25, -.40), (.34, .28, -.58)], .020, CHROME, 5))))
    b(tube([(-.54, RF, ZF), (-.40, RF - .005, ZF), (-.24, .165, ZF), (.24, .165, ZF), (.40, RF - .005, ZF), (.54, RF, ZF)], [(.020, .026)] * 6, CHROME, 5, None), both(tube([(.20, .22, .30), (.38, .215, .55), (.43, .215, ZF)], .015, CHROME, 5)))
    # ---- radiator with its shell
    shield = [(-.150, .215), (.150, .215), (.185, .34), (.190, .50), (.150, .590), (0, .628), (-.150, .590), (-.190, .50), (-.185, .34)]; face = grow(A(shield), -.032)
    b(slab(rounded(shield, .05, 2), .100, PAINT, 'z', .018, 2).at(0, 0, .955), pill(rounded(face, .04, 1), 'front', .012, DARK, side=CHROME).at(0, 0, 1.000), [box(.010, .34 - abs(x) * .6, .012, SILVER if i % 2 else CHROME, 0).at(x, .410, 1.016) for i, x in enumerate((-.10, -.066, -.033, 0, .033, .066, .10))], lathe([(.026, 0), (.026, .018), (.012, .024), (.008, .06), (0, .065)], CHROME, 8).at(0, .622, .955))
    b(both(tube([(.17, .46, .93), (.245, .455, .93), (.262, .46, .94)], .014, CHROME, 5), lathe([(0, -.075), (.040, -.060), (.066, -.01), (.070, .018), (.060, .026, LIGHT), (0, .040)], CHROME, 12, 50, 'z').at(.285, .475, .965)))
    # ---- the engine, far too big; its pipes sweep under the cab and rise behind it
    still, top = mill(.34, .50, .40, 'stacks', 6, 4, .046, .150); b(at(still, 0, .225, .605)); car.blower((0, .42, .605), at(top, 0, .225, .605))
    for i in (0, 2) if LESS[0] else range(4): z = .775 - i * .112; b(both(tube([(.13, .41, z), (.245, .425, z), (.335, .370, z - .02), (.395, .265, z - .09), (.43, .19, z - .20)], .030, CHROME, 5, 4, 'of')))
    b(both(tube([(.435, .180, .50), (.440, .175, .20), (.440, .175, -.18), (.420, .190, -.34), (.345, .30, -.372), (.335, .50, -.372), (.335, .98, -.372), (.350, 1.045, -.400)], [.034, .046, .046, .046, .044, .044, .044, .046], CHROME, 8, 11, 'rh')))
    b(both(lathe([(.058, 0), (.061, .02, SILVER), (.061, .035, 'metal:c6ccd4'), (.061, .12, SILVER), (.061, .135, 'metal:c6ccd4'), (.061, .22, SILVER), (.061, .235, 'metal:c6ccd4'), (.058, .28)], 'metal:c6ccd4', 9).at(.335, .62, -.372)))
    car.exhaust((.350, 1.060, -.415)); b(c.low(less(900, .8)), d.low(480) if not LESS[0] else box(.80, .305, .655, PAINT, 0).at(0, .415, -.688)); car.wheels(wheel(RF, .175, 'metal:9aa1ab', spokes=5, style='bar', lip='gloss:e0281e', cap=CHROME, seg=18), wheel(RB, .285, 'metal:9aa1ab', spokes=5, style='bar', lip='gloss:e0281e', cap=CHROME, seg=20)); return car
