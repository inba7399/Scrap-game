"""Old Ratty: put together from leftovers. A narrow tall cabin that leans to one side, a stovepipe on the left, luggage and a tyre on the roof, no two wheels and no two mudguards alike."""
from carkit import *

RUST, TEAL, CREAM, YOLK, WOOD, ROPE = 'gloss:c4602a', 'gloss:2f9a92', 'gloss:ece0c4', 'gloss:f0b02c', 'wood:a06f3e', 'plastic:d9c08a'
ZF, ZB, RF, RB = .70, -.57, .225, .285


def body():
    k = lambda z, w, yb, belt, roof, top, r=.09: (z, [(0, yb, 0), (w - .05, yb, .03), (w, yb + .05, .05), (w + .020, (yb + belt) / 2, .12), (w, belt, .05), (roof, top - .07, .07), (roof - .10, top, r), (0, top + .022, 0)])
    return Shell([k(-.96, .320, .33, .580, .275, .855, .07), k(-.87, .355, .27, .590, .300, .885), k(-.50, .375, .24, .590, .318, .895), k(-.10, .380, .23, .585, .318, .890), k(.10, .372, .23, .580, .306, .872), k(.16, .362, .23, .575, .318, .720, .05), k(.22, .340, .24, .560, .290, .605, .05), k(.30, .310, .26, .545, .262, .585, .05)], nz=100, ends=(.035, .03), crown=.015, fair=(2, 1))
def guard(zc, yc, R, x0, x1, a0, a1, mat, n=7, th=.024):
    """A mudguard: a bent sheet over a wheel, a little lower at its outer edge."""
    n = less(n, .6); a = np.radians(np.linspace(a0, a1, n + 1)); o = [(zc + math.cos(t) * (R + th), yc + math.sin(t) * (R + th)) for t in a] + [(zc + math.cos(t) * R, yc + math.sin(t) * R) for t in a[::-1]]; c = A(0, yc, zc); w = abs(x1 - x0); m = (x0 + x1) / 2
    return slab(o, w, mat, 'x', .007).tf(lambda V: c * A(0, 1, 1) + (V - c) * (1 - .05 * np.clip(V[:, :1] / w + .2, 0, 1)) * A(0, 1, 1) + V * A(1, 0, 0) + A(m, 0, 0))
def case(w, h, d, mat, band):
    """A suitcase lying on its side."""
    return [box(w, h, d, mat, .018), *[box(.022, h + .008, d + .008, band, 0).at(x, 0, 0) for x in (-w * .28, w * .28)], *fine(box(.07, .020, .016, CHROME, .004).at(0, 0, -d / 2 - .010), *[box(.028, .030, .010, CHROME, 0).at(x, 0, -d / 2 - .006) for x in (-w * .28, w * .28)])]


def make():
    car = Car('ratty', (.600, ZF, RF, .165), (.580, ZB, RB, .260)); s = body(); b = car.add; L = lambda *p: flat(*p); R = lambda *p: mirror(flat(*p))
    # ---- windows; a strip of tape over the rear one
    b(s.window(rounded([(-.245, .620), (.245, .620), (.215, .800), (-.215, .800)], .04, 2), 'front', .014, trim=STEEL, far=.01), s.window(rounded([(-.175, .665), (.175, .665), (.155, .790), (-.155, .790)], .045, 2), 'back', .014, trim=CHROME, far=.01))
    b(both(s.window(rounded([(-.235, .620), (.065, .620), (.030, .790), (-.225, .800)], .035, 2), 'side', .014, trim=CHROME, far=.01), s.window(rounded([(-.700, .625), (-.330, .625), (-.330, .800), (-.660, .795)], .05, 2), 'side', .014, trim=CHROME, far=.01)))
    # ---- patches in the colours of other cars, riveted on
    def patch(q, view, mat, rivets=True):
        q = A(q); c = q.mean(0); p = s.print(rounded(q, .012, 1), view, mat, .010, .12); o = L(p, s.line(rounded(q, .012, 1), view, .008, SEAM, .004, step=.12, closed=True))
        return o + (fine([s.mount(lathe([(.010, 0), (.008, .006), (0, .008)], SILVER, 4, 30, 'z'), tuple(c + (v - c) * .84), view, .008) for v in q]) if rivets else [])
    door = [(-.285, .290), (.085, .290), (.090, .575), (-.290, .585)]; b(L(patch(door, 'side', TEAL, False), patch([(-.86, .46), (-.66, .44), (-.64, .585), (-.84, .595)], 'side', RUST, False)), R(s.line(rounded(door, .03, 2), 'side', .006, closed=True, step=.14), patch([(-.20, .300), (.06, .320), (.04, .445), (-.215, .430)], 'side', YOLK, False), patch([(-.80, .50), (-.64, .50), (-.64, .60), (-.80, .60)], 'side', CREAM, False)))
    b(both(s.line([(-.245, .545), (-.185, .547)], 'side', .018, CHROME, .012, step=.06))); b(patch([(.07, .585), (.255, .590), (.245, .700), (.110, .690)], 'back', RUST), patch([(-.275, .575), (-.120, .590), (-.130, .655), (-.262, .655)], 'back', CREAM))
    b(s.low(900))
    # ---- spare wheel, lamps that do not match, a plank for a bumper, a tow hook
    spare = at(wheel(.165, .095, YOLK, spokes=6, style='bar', lip=YOLK, cap=CHROME, seg=12), ry=90); b(at(spare, -.030, .445, -1.000))
    b(lathe([(.040, -.05), (.046, .0), (.066, .010), (.068, .030), (.056, .038, RED), (.032, .056), (0, .060)], CHROME, 12, 50, 'z').at(ry=180).at(.245, .400, -.985), rod((.245, .400, -.98), (.245, .37, -.86), .018, STEEL, 5), pill(rounded([(-.040, -.035), (.040, -.035), (.040, .035), (-.040, .035)], .008, 1), 'back', .030, RED, side=STEEL).at(-.245, .400, -.975))
    b(at([box(.96, .085, .034, WOOD, .008), fine([lathe([(.022, 0), (.016, .010), (0, .012)], SILVER, 6, 30, 'z').at(ry=180).at(x, y, -.018) for x in (-.42, -.24, .24, .42) for y in (0,)]), [box(.050, .095, .044, ROPE, .010).at(x, 0, 0) for x in (.345,)]], 0, .262, -1.040, rz=-3.5), fine(both(rod((.22, .25, -.88), (.22, .26, -1.03), .018, STEEL, 5)), tube([(-.08, .235, -1.03), (-.08, .205, -1.075), (-.08, .165, -1.060), (-.08, .170, -1.030)], .014, CHROME, 5, 5, 'rr')))
    # ---- roof rack: a crate, two suitcases, a tyre with rope round it
    yr = .945; b(tube([(.27, yr, -.78), (.27, yr, .00), (-.27, yr, .00), (-.27, yr, -.78)], .014 if not LESS[0] else .025, CHROME, 5, None, 'ff', closed=True), fine(both([rod((.27, yr, z), (.245, .84, z), .012, CHROME, 4) for z in (-.68, -.10)]), [rod((-.27, yr, z), (.27, yr, z), .010, CHROME, 4) for z in (-.56, -.38, -.20)]))
    b(at(case(.330, .105, .250, 'gloss:8f4a24', CREAM), -.085, yr + .066, -.600, ry=7), at(case(.240, .080, .190, TEAL, YOLK), -.110, yr + .160, -.590, ry=-12, rz=3), at([box(.215, .130, .200, WOOD, .010), fine([box(.225, .012, .210, DARK, 0).at(0, y, 0) for y in (-.020, .024)])], -.110, yr + .078, -.240, ry=-5))
    b(lathe([(.075, -.040, DARK), (.085, -.052, RUBBER), (.135, -.050), (.155, -.025), (.155, .025), (.135, .050), (.085, .052), (.075, .040, DARK), (.075, -.040)], RUBBER, 15, 50, 'z').at(rx=-14, ry=-10).at(.165, yr + .135, -.470))
    # ---- mudguards, frame
    b(guard(ZB, RB, RB + .030, .400, .700, 12, 158, RUST), R(guard(ZB, RB, RB + .030, .400, .700, 25, 172, PAINT)), R(guard(ZF, RF, RF + .030, .500, .690, 20, 165, TEAL)), fine(R(rod((.36, .42, ZF - .02), (.60, .475, ZF - .01), .012, CHROME, 4)), both(rod((.33, .36, ZB), (.42, .50, ZB - .1), .014, STEEL, 4))))
    b(both(box(.060, .060, 1.72, DARK, .010).at(.215, .215, 0)), rod((-.48, RB, ZB), (.48, RB, ZB), .040, STEEL), tube([(-.54, RF, ZF), (-.30, .185, ZF), (.30, .185, ZF), (.54, RF, ZF)], .024, RUST, 5, 6))
    # ---- radiator, one big lamp and one small one
    shield = [(-.155, .205), (.155, .205), (.170, .46), (.110, .555), (-.110, .555), (-.170, .46)]; b(slab(rounded(shield, .04, 2), .085, 'metal:c9973a', 'z', .014, 1).at(0, 0, .930), pill(rounded(grow(A(shield), -.030), .03, 1), 'front', .012, DARK, side=CHROME).at(0, 0, .970), fine([box(.009, .255, .010, SILVER, 0).at(x, .375, .986) for x in (-.09, -.045, 0, .045, .09)]), lathe([(.030, 0), (.030, .025), (.018, .030), (0, .050)], CHROME, 8).at(0, .550, .930))
    lamp = lambda r: lathe([(0, -r * 1.1), (r * .6, -r * .9), (r * .97, -r * .2), (r, r * .2), (r * .86, r * .32, LIGHT), (0, r * .52)], CHROME, 12, 50, 'z'); b(lamp(.100).at(.265, .480, .955, rx=3), lamp(.058).at(-.240, .430, .960, rx=-3, ry=-6), rod((.12, .44, .93), (.25, .45, .93), .018, STEEL, 4), rod((-.12, .42, .93), (-.23, .42, .94), .018, STEEL, 4)); b(at([box(.78, .065, .030, 'wood:8a5a34', .008)], 0, .215, 1.030, rz=4))
    # ---- engine with one pot of a filter; a stovepipe on the left, three stumps on the right
    still, top = mill(.300, .44, .33, 'filter', 5, 2, .155, .115, case='metal:d9dde3', covers=YOLK); b(at(still, 0, .215, .600)); car.blower((0, .38, .600), at(top, 0, .215, .600))
    b([tube([(.120, .385, z), (.215, .395, z), (.300, .345, z - .03), (.380, .300, z - .12)], .024, CHROME, 5, 4, 'of') for z in (.72, .60, .48)], tube([(.350, .315, .66), (.400, .290, .42), (.440, .285, .18), (.455, .330, .060), (.455, .480, .030), (.455, 1.020, .030)], [.036, .046, .048, .050, .050, .050], 'metal:b98a5a', 9, 10, 'fh'))
    b(at([lathe([(.054, 0), (.060, .005, SILVER), (.060, .028), (.054, .034)], SILVER, 9).at(0, y, 0) for y in (.0, .20, .40)], .455, .545, .030), lathe([(.050, 0, DARK), (.092, -.006, SILVER), (.090, .006), (0, .062)], SILVER, 9).at(.455, 1.055, .030), fine([rod((.455 + x, 1.00, .030 + z), (.455 + x * 1.2, 1.055, .030 + z * 1.2), .006, STEEL, 3) for x, z in ((.045, 0), (-.03, .04), (-.03, -.04))]), fine(rod((.455, .76, .03), (.31, .76, .02), .014, STEEL, 4)))
    b(R([tube([(.120, .385, z), (.220, .395, z), (.330, .345, z - .04), (.440, .300, z - .13)], [.026, .026, .030, .036], 'metal:a8603a' if i == 1 else CHROME, 7, 5, 'oh') for i, z in enumerate((.72, .60, .48))]))
    # ---- crooked on purpose: everything above the frame leans over
    lean = lambda V: V + np.column_stack([-.115 * np.clip(V[:, 1] - .34, 0, 2) * np.clip((.45 - V[:, 2]) / .3, 0, 1), np.zeros(len(V)), np.zeros(len(V))]); car.bend(lean); car.exhaust((.455 - .115 * .70, 1.090, .030), (-.450, .300, .440))
    kw = dict(cap=CHROME); car.wheels(wheel(RF, .165, 'gloss:e0281e', style='wire', spokes=7, lip=CHROME, seg=17, **kw), wheel(RB, .260, 'metal:c9ced6', style='fork', spokes=5, lip=YOLK, seg=19, back=True, **kw), wheel(RF, .165, style='disc', wall=CREAM, lip=TEAL, seg=17, bore=.60, **kw), wheel(RB, .260, RUST, style='bar', spokes=6, lip=CREAM, seg=19, back=True, **kw)); return car
