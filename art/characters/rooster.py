"""Captain Cluck: cream rooster, red comb, odd goggle lenses, backpack full of wires, hazard strap, metal left leg."""
from lib import *

C.update({'fur_cream': (.95, .89, .74), 'fur_cream2': (.86, .78, .60), 'skin_comb': (.88, .20, .15), 'skin_wattle': (.80, .15, .13), 'skin_beak': (.97, .68, .18), 'skin_beak2': (.86, .52, .13), 'skin_leg': (.95, .60, .16),
          'cloth_vest': (.55, .48, .37), 'cloth_green': (.42, .54, .43), 'cloth_blue': (.40, .54, .64), 'cloth_violet': (.50, .40, .46), 'cloth_yellow': (.88, .72, .32), 'glass_blue': (.45, .82, .95), 'glass_dark': (.17, .17, .20), 'glass_grey': (.50, .50, .54),
          'fur_tailred': (.68, .24, .17), 'fur_tailbrown': (.48, .31, .17), 'fur_tailteal': (.30, .45, .50), 'paint_pack': (.42, .53, .56), 'cloth_tape': (.80, .72, .50)})


def make():
    c = Char('rooster')
    c.joint('hips', None, 0, 0, .42); c.joint('torso', 'hips', 0, 0, .46); c.joint('head', 'torso', .04, 0, .82); c.joint('jaw', 'head', .24, 0, 1.03); c.joint('wattle', 'head', .22, 0, .99)
    for s, y in (('L', 1), ('R', -1)):
        c.joint('arm' + s, 'torso', .0, y * .25, .74); c.joint('fore' + s, 'arm' + s, -.06, y * .315, .56)
        c.joint('leg' + s, 'hips', .0, y * .125, .36); c.joint('shin' + s, 'leg' + s, .0, y * .13, .24); c.joint('foot' + s, 'shin' + s, .0, y * .13, .055)
    c.joint('tail1', 'torso', -.25, 0, .56); c.joint('tail2', 'tail1', -.30, 0, .60)
    # ---- body
    egg = join(.10, ell((.015, 0, .585), (.305, .30, .26)), ell((.0, 0, .76), (.22, .225, .16)), ell((-.21, 0, .58), (.14, .15, .13)))
    vest = lambda P: np.maximum(.455 + .03 * np.abs(np.sin(np.arctan2(P[..., 1], P[..., 0]) * 5)) - P[..., 2], -.16 - P[..., 0])
    c.add('torso', blob(egg, 'fur_cream', 620, [('cloth_vest', vest)], sym=True))
    c.add('torso', patch(egg, (.27, .15, .51), .18, .17, 'cloth_blue', 8, seed=1), patch(egg, (.25, .19, .69), .15, .14, 'cloth_violet', -10, nx=2, seed=2), patch(egg, (.26, -.14, .69), .17, .15, 'cloth_green', 14, seed=3))
    c.add('torso', strap(egg, [(-.02, -.34, .47), (.20, -.23, .50), (.32, 0, .59), (.23, .20, .73), (.05, .23, .85)], .072, 'paint_yellow', .022, 13, stripes='paint_black', skew=.026))
    c.add('torso', strap(egg, [(.08, -.18, .88), (.17, -.22, .74), (.12, -.29, .58), (-.02, -.31, .48)], .055, 'cloth_leatherdark', .016, 7), strap(egg, [(.08, .18, .88), (.17, .22, .74), (.12, .29, .58), (-.02, .31, .48)], .055, 'cloth_leatherdark', .016, 7))
    bel = join(.06, ell((-.01, 0, .43), (.275, .265, .16)), pair(ell((.0, .13, .35), (.12, .11, .10))))
    c.add('hips', blob(bel, 'fur_cream', 340, sym=True), strap(bel, [(.28 * math.cos(a), .27 * math.sin(a), .465) for a in np.arange(12) * math.pi / 6], .05, 'cloth_leatherdark', .024, 18, closed=True), box((.292, .0, .465), (.014, .038, .036), 'metal_brass'))
    # ---- backpack, tubes
    R = (0, -20, 0); o = A(-.255, 0, .80); pk = group(box(o, (.075, .135, .15), 'paint_pack', bev=.02), box(o + A(0, 0, -.135), (.082, .142, .03), 'rubber_black', bev=.01), box(o + A(-.07, 0, .03), (.014, .143, .022), 'cloth_tape', (10, 0, 0), .004), box(o + A(-.075, -.07, -.06), (.012, .022, .045), 'paint_red', bev=.006), box(o + A(0, -.133, .07), (.035, .012, .03), 'paint_red', bev=.006), box(o + A(-.075, .06, .095), (.012, .03, .022), 'paint_black', bev=.005), cyl(o + A(.0, -.06, .14), o + A(.0, -.06, .185), .034, 'metal_brass', seg=8), cyl(o + A(.0, .06, .14), o + A(.0, .06, .18), .034, 'rubber_red', seg=8)).rot(R, o)
    c.add('torso', pk)
    c.add('torso', tube([(-.31, -.06, .97), (-.33, -.07, 1.07), (-.27, -.12, 1.10), (-.19, -.17, 1.02), (-.13, -.18, .88)], .019, 'rubber_red', 6, 9), tube([(-.31, .06, .97), (-.33, .09, 1.05), (-.29, .17, 1.03), (-.20, .20, .90), (-.12, .19, .82)], .019, 'rubber_blue', 6, 9),
          tube([(-.33, 0, .97), (-.36, .0, 1.06), (-.41, .01, 1.12)], .015, 'metal_copper', 5, 4), tube([(-.31, -.02, .97), (-.30, -.02, 1.08), (-.33, -.03, 1.15)], .015, 'rubber_grey', 5, 4),
          tube([(-.24, -.15, .68), (-.29, -.24, .54), (-.24, -.29, .42), (-.12, -.29, .44), (-.06, -.29, .52)], .02, 'rubber_blue', 6, 10))
    # ---- head
    hd = join(.10, cap((.0, 0, .80), (.07, 0, 1.02), .262, .168), ell((.08, 0, 1.12), (.195, .195, .175)))
    c.add('head', blob(hd, 'fur_cream', 520, sym=True))
    N = 20; an = np.arange(N) * 2 * math.pi / N; top = hd.onto([(.01 + .24 * math.cos(a), .24 * math.sin(a), .80) for a in an]); d = lambda r, z: [np.array([.01 + r * 1.04 * math.cos(a), r * math.sin(a), z + .05 * abs(math.sin(a)) ** 3]) for a in an]
    c.add('head', zigzag([p + unit((p - A(.01, 0, 0)) * A(1, 1, 0)) * .004 for p in top], d(.296, .665), d(.283, .745), 'fur_cream', .03))
    comb = squash(join(.03, cap((.21, 0, 1.22), (.285, 0, 1.31), .07, .05), cap((.13, 0, 1.26), (.15, 0, 1.415), .075, .044), cap((.04, 0, 1.26), (.015, 0, 1.43), .075, .044), cap((-.05, 0, 1.23), (-.125, 0, 1.365), .07, .042), cap((-.09, 0, 1.15), (-.20, 0, 1.24), .06, .036), cap((.2, 0, 1.24), (-.07, 0, 1.2), .06, .06)), (0, 0, 0), (1, .62, 1))
    c.add('head', blob(comb, 'skin_comb', 380, sym=True))
    # beak: big hooked upper part, small lower part on the jaw
    c.add('head', tube([(.19, 0, 1.075), (.31, 0, 1.08), (.41, 0, 1.03), (.455, 0, .945)], [(.09, .062), (.072, .058), (.042, .040), (0, 0)], 'skin_beak', 8, 6, up=(0, 0, 1), ends='fr'))
    c.add('jaw', tube([(.21, 0, 1.01), (.30, 0, .995), (.375, 0, .97)], [(.066, .034), (.054, .030), (.0, .0)], 'skin_beak2', 8, 3, up=(0, 0, 1), ends='rr'))
    for y in (-1, 1): c.add('head', ball((.165, y * .135, .995), (.082, .055, .065), 'skin_wattle', 8, 5)); c.add('wattle', ball((.245, y * .042, .895), (.046, .044, .088), 'skin_comb', 8, 6))
    # goggles
    for y, lens, shine in ((-1, 'glass_blue', 'skin_white'), (1, 'glass_dark', 'glass_grey')):
        d = unit(A(.80, y * .62, .04)); p = A(.21, y * .118, 1.155); c.add('head', goggle(p + d * .03, d, .104, lens, 'metal_brass' if y < 0 else 'metal_mid', 'cloth_leatherdark', .12, 14, shine)); c.add('head', box(p + A(-.065, y * .045, .0), (.035, .035, .05), 'metal_brassdark', (0, 0, y * 40), .01))
    c.add('head', box((.27, 0, 1.16), (.02, .035, .026), 'metal_brassdark'), strap(hd, [(.12, -.19, 1.15), (.0, -.19, 1.16), (-.12, 0, 1.17), (.0, .19, 1.16), (.12, .19, 1.15)], .056, 'cloth_leather', .02, 10))
    c.add('head', patch(hd, (.02, -.12, 1.25), .10, .07, 'metal_mid', 20, .014, 2, 2), tube([(.04, -.10, 1.26), (.02, -.14, 1.33), (-.03, -.18, 1.32), (-.05, -.17, 1.37)], .010, 'metal_copper', 5, 5), tube([(.02, .11, 1.25), (.0, .16, 1.32), (-.04, .20, 1.31)], .010, 'metal_copper', 5, 4))
    # ---- wings
    for s, y in (('L', 1), ('R', -1)):
        w = squash(join(.06, ell((0, 0, 0), (.145, .145, .145)), cap((-.02, 0, -.03), (-.10, 0, -.18), .145, .115)), (0, 0, 0), (1, .48, 1)); W = Field(lambda P, w=w, y=y: w((P - A(-.01, y * .31, .73)) @ rotm((y * 22, 0, 0))), (-.32, -.52 if y < 0 else .14, .40), (.2, -.14 if y < 0 else .52, .95))
        c.add('arm' + s, blob(W, 'fur_cream', 220), patch(W, (.02, y * .41, .72), .14, .12, 'cloth_yellow' if y < 0 else 'cloth_blue', 20 * y, seed=5, nx=2, ny=2))
        for a, b, r, m in (((-.03, .36, .60), (-.04, .46, .32), .062, 'fur_cream'), ((-.085, .37, .60), (-.15, .475, .28), .066, 'fur_cream2'), ((-.135, .36, .61), (-.25, .465, .295), .066, 'fur_cream'), ((-.18, .35, .63), (-.335, .44, .345), .060, 'fur_cream2')):
            a, b = A(a) * A(1, y, 1), A(b) * A(1, y, 1); c.add('fore' + s, tube([a, a * .45 + b * .55 + A(.012, y * .010, 0), a * .15 + b * .85, b], [(r * .85, .040), (r, .034), (r * .78, .026), (.0, .0)], m, 7, up=(0, 1, 0), ends='rr'))
        c.add('fore' + s, ball((-.085, y * .365, .575), (.13, .058, .09), 'fur_cream', 10, 5))
    # ---- legs
    for s, y in (('L', 1), ('R', -1)):
        x, Y = 0., y * .13; met = s == 'L'; m = 'metal_mid' if met else 'skin_leg'
        N = 12; an = np.arange(N) * 2 * math.pi / N; q = lambda r, z: [np.array([x + r * math.cos(a), Y + r * math.sin(a), z]) for a in an]
        c.add('leg' + s, ball((x, Y, .355), (.098, .092, .085), 'fur_cream', 12, 7), zigzag(q(.085, .325), q(.066, .225), q(.075, .272), 'fur_cream2' if not met else 'fur_cream'), ball((x, Y, .245), .046, m, 8, 6))
        if met: c.add('shin' + s, cyl((x, Y, .265), (x, Y, .195), .058, 'metal_dark', seg=10, bev=.01), cyl((x, Y - .066, .23), (x, Y + .066, .23), .024, 'rust_orange', seg=8), lathe([(.026, .20), (.048, .18), (.03, .165), (.048, .15), (.03, .135), (.048, .12), (.03, .105), (.048, .09), (.03, .06)][::-1], (x, Y, 0), (0, 0, 1), 'metal_mid', 10, 80))
        else: c.add('shin' + s, ball((x, Y, .235), .044, m, 8, 6), tube([(x, Y, .235), (x - .005, Y, .14), (x, Y, .05)], [.042, .037, .044], m, 8))
        c.add('foot' + s, ball((x, Y, .05), (.052, .05, .046), m, 8, 6))
        for a, L in ((0, .19), (44, .155), (-44, .155), (180, .11)):
            e = A(math.cos(math.radians(a)), math.sin(math.radians(a)), 0); o = A(x, Y, .035); c.add('foot' + s, tube([o, o + e * L * .55 + A(0, 0, .012), o + e * L + A(0, 0, -.008), o + e * (L + .04) + A(0, 0, -.026)], [.038, .036, .030, 0], [m, m, 'metal_dark' if met else 'skin_beak2'], 6))
    # ---- tail feathers: a fan of bows
    for t, L in (('tail1', ((.02, .04, 'fur_tailteal', .74, 88, -78, .056), (-.05, .03, 'fur_tailred', .70, 72, -84, .056), (.06, .02, 'fur_tailred', .64, 56, -84, .054), (-.02, .0, 'fur_tailbrown', .54, 40, -88, .052), (.05, -.02, 'fur_tailred', .44, 20, -92, .050), (-.05, -.03, 'fur_tailbrown', .36, 4, -94, .046))), ('tail2', ((-.03, .05, 'fur_tailbrown', .60, 104, -40, .052), (.03, .05, 'fur_tailred', .46, 112, 10, .046)))):
        for y, z, m, l, a0, a1, w in L: c.add(t, feather((-.27, y * .7, .60 + z), a0, a1, l, w, m, y * 1.6))
    c.add('tail1', ball((-.27, 0, .585), (.10, .10, .09), 'fur_cream2', 10, 6))
    return c
