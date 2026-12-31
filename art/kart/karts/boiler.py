"""Boiler Baron: steam roadster with a red panelled bonnet, brass grille, cogs, copper pipes and a small boiler behind the seat."""
from kparts import *

RP, DK = 'paint_9a3032', 'aged_5e4d45'


def make():
    k = Kart('boiler', -.24, .52, back=(-.66, .585, .33, .26)); S = k.S; b = lambda *p: k.add('body', *p)
    # ---- frame
    for y in (-1, 1): b(box((.0, y * .215, .275), (.95, .035, .045), DARKWOOD, bev=.012), *[] if SIMPLE else [box((-.68, y * .215, .335), (.08, .05, .035), 'metal_6f6a66', bev=.01), box((.66, y * .215, .325), (.07, .05, .03), 'metal_6f6a66', bev=.01)])
    b(box((-.08, 0, .315), (.44, .33, .018), WALNUT, bev=.006))
    # ---- bonnet: red boards on an arched body, brass bands with rivets
    hw = lambda x: np.interp(x, [.28, .60, .90], [.335, .300, .245]); zt = lambda x: np.interp(x, [.28, .60, .90], [.755, .735, .69]); at = arch(hw, .30, zt, .72)
    b(planks(at, [.28, .60, .90], np.linspace(0, 1, 8), RP, seed=3), lining(at, [.29, .60, .89], 0, 1, 'paint_3a1414'))
    for x in (.30, .60, .885): b(band(at, x, .040, BRASS if x != .60 else 'metal_a97f36'))
    for x in (.30, .885):
        for s in np.linspace(.08, .92, 7): p = at(x, s); d = unit(p - A(x, 0, .42)); b(rivet(p + d * .010, d, .013, DARKBRASS, 5))
    # ---- grille: brass arch, dark inside, upright bars
    g = arch(.262, .24, .725, .72); path = [g(.945, s) for s in np.linspace(0, 1, 15)]; b(tube([A(.945, -.262, .245)] + path[1:-1] + [A(.945, .262, .245)], [(.040, .030)] * 15, BRASS, 5, up=(1, 0, 0), ends='ff', sharp=50), box((.945, 0, .250), (.040, .285, .028), BRASS, bev=.012))
    b(front_plate(g, .945, 1, 'aged_191514', s0=.02, s1=.98))
    for y in np.linspace(-.17, .17, 5): z = g(0, .5 + math.asin(np.clip(abs(y) / .262, 0, 1) ** 1.39) / math.pi)[2] - .02; b(tube([(.958, y, .27), (.964, y, z)], [(.013, .016)] * 2, DARKBRASS, 5, ends='oo'))
    b(tube([(.970, 0, .30), (.99, 0, .50), (.970, 0, .66)], [.024, .040, .010], COPPER, 6, 4), lathe([(.05, 0), (.028, .05), (0, .085)] if SIMPLE else [(.045, 0), (.05, .02), (.030, .05), (.018, .05), (.018, .075), (0, .085)], (.945, 0, .735), (0, 0, 1), BRASS, 8))
    # ---- filler cap: a brass cog on a copper neck, and the big pipe hoop behind the grille
    b(lathe([(.075, 0), (.075, .02), (.050, .035), (.050, .085), (.062, .09), (.062, .105), (0, .105)], (.60, 0, .728), (0, 0, 1), COPPER, 10), gear((.60, 0, .855), (0, 0, 1), .105, 7, .030, BRASS, .30, up=(1, 0, 0), back=False))
    b(pipe([(.80, -.12, .69), (.80, -.12, .80), (.80, -.04, .845), (.80, .06, .82), (.80, .10, .70)], .030, COPPER, 6, (.06, .5, .96), False, 8))
    # ---- lamps and bumper
    for y in (-1, 1): b(lamp((.90, y * .345, .545), (1, y * .06, 0), .088, seg=11), tube([(.86, y * .23, .43), (.86, y * .30, .43), (.87, y * .345, .47)], .016, DARKBRASS, 5, 3))
    b(vary(loft([[(x + .02, y, z - .062), (x + .045, y, z - .045), (x + .045, y, z + .045), (x + .02, y, z + .062), (x - .03, y, z + .062), (x - .03, y, z - .062)] for x, y, z in ((.93, -.56, .30), (.985, -.40, .285), (1.0, -.13, .28), (1.0, .13, .28), (.985, .40, .285), (.93, .56, .30))], 'wood_8a4a2c', sharp=35), 4))
    for y in (-.42, -.2, .2, .42): b(rivet((1.028 - (abs(y) > .3) * .018, y, .285), (1, 0, 0), .022, BRASS, 6))
    # ---- cockpit: dark panels with brass edges, seat, dashboard
    out = [(-.55, .30), (.30, .30), (.30, .745), (.20, .735), (.08, .665), (-.12, .655), (-.30, .72), (-.42, .815), (-.55, .83)]
    for y in (-1, 1):
        b(panel(out, y * .345, .035, DK), rail([(.29, y * .328, .755), (.20, y * .328, .742), (.08, y * .328, .672), (-.12, y * .328, .662), (-.30, y * .328, .727), (-.42, y * .328, .822), (-.56, y * .328, .838)], .024, BRASS, 12, 5))
        for x, z in ((-.50, .36), (-.50, .76), (.25, .36), (.25, .68), (-.13, .61)): b(rivet((x, y * .345, z), (0, y, 0), .013, BRASS, 5))
        b(gear((-.05, y * .372, .47), (0, y, 0), .125, 8, .030, BRASS, .62, DARKBRASS, 4, back=False), gear((.125, y * .366, .555), (0, y, 0), .078, 6, .026, COPPER, .30, back=False), gear((-.215, y * .366, .60), (0, y, 0), .070, 6, .026, DARKBRASS, .30, back=False))
        b(pipe([(-.44, y * .40, .375), (-.10, y * .405, .335), (.18, y * .405, .335), (.36, y * .38, .36), (.42, y * .37, .46), (.42, y * .31, .52)], .033, COPPER, 6, (.12, .70), False, 7))
        if not SIMPLE: b(pipe([(-.50, y * .37, .53), (-.42, y * .40, .50), (-.36, y * .40, .42), (-.44, y * .40, .375)], .026, COPPER, 6, (.3,), False, 6))
    b(front_plate(arch(.325, .34, .745, .72), .262, -1, WALNUT), bench(S))
    # ---- the boiler behind the seat: a riveted drum with a pressure gauge
    c = A(0, 0, .585); X = (-1, 0, 0); b(lathe([(0, .545), (.262, .545), (.268, .56), (.268, .875), (.235, .935), (.12, .965), (0, .97)], c, X, 'aged_94634a', 16, 40))
    for x in (.60, .845): b(lathe([(.262, -.024), (.286, 0), (.262, .024)] if SIMPLE else [(.262, -.022), (.284, -.022), (.284, .022), (.262, .022)], c - A(x, 0, 0), X, BRASS, 16, 35), *[rivet(c + A(-x, math.cos(a) * .282, math.sin(a) * .282), (0, math.cos(a), math.sin(a)), .013, DARKBRASS, 5) for a in np.linspace(.2, 2.94, 5)])
    b(gauge(c + A(-.975, 0, .035), X, .115, 55, seg=16), lathe([(.05, 0), (.055, .03), (.035, .05), (.035, .09), (.05, .10), (.02, .13), (0, .135)], (-.72, 0, .845), (0, 0, 1), BRASS, 9))
    for a in (210, 250, 290, 330): a = math.radians(a); b(rivet(c + A(-.945, math.cos(a) * .19, math.sin(a) * .19), X, .018, BRASS, 6))
    # ---- exhausts
    for y in (-1, 1):
        b(pipe([(-.56, y * .19, .62), (-.60, y * .27, .72), (-.70, y * .32, .86), (-.82, y * .355, .98)], .050, COPPER, 7, (.5,), n=4), pipe([(-.62, y * .24, .56), (-.70, y * .34, .66), (-.81, y * .375, .76), (-.92, y * .40, .85)], .042, 'metal_b96c3c', 7, (.55,), n=4), pipe([(-.58, y * .08, .72), (-.62, y * .13, .86), (-.70, y * .175, .985), (-.79, y * .20, 1.07)], .038, COPPER, 6, (.4,), n=4), bulb((-.93, y * .30, .47), X, .042, 'glow_ff5a30', BRASS))
    k.pipes((-.84, .36, 1.0), (-.84, -.36, 1.0)); k.steering(); k.flag((-.90, .16, .72), .58); k.wheels(lambda r, w, f: spoked(r, w, DARKBRASS, 'metal_b0863a', BRASS, 8)); return k
