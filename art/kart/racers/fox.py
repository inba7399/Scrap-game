"""Saffron the fox: goggles on the forehead, teal scarf, khaki jacket with patches, a big white-tipped tail."""
from klib import *

O, OD, W = 'fur_d2662a', 'fur_a8481c', 'fur_f7eee0'
K, KD, P1 = 'cloth_b1925f', 'cloth_85683d', 'cloth_80512f'
T = ['knit_1f7d86', 'knit_35a39c', 'knit_2a90a0', 'knit_1b6a78']


def make():
    c = Model('fox'); c.joint('hips', None, 0, 0, 0); c.joint('legs', 'hips', 0, 0, 0); c.joint('torso', 'hips', 0, 0, .06); c.joint('head', 'torso', -.01, 0, .43)
    for s, y in (('L', 1), ('R', -1)): c.joint('arm' + s, 'torso', *side(SHO, y)); c.joint('hand' + s, 'arm' + s, *side(WRI, y)); c.joint('ear' + s, 'head', -.045, y * .135, .755)
    c.joint('scarf1', 'torso', -.17, .10, .425); c.joint('tail1', 'hips', -.17, 0, .05); c.joint('tail2', 'tail1', -.31, 0, .27)
    c.add('legs', legs(O, LEATHER, r=(.105, .092, .078)))
    # ---- jacket: hem, back seam, pockets, patches, buttons
    body = join(.09, ell((-.01, 0, .07), (.225, .250, .17)), ell((-.005, 0, .20), (.20, .225, .17)), ell((-.02, 0, .32), (.165, .205, .12)))
    c.add('torso', shell(body, paint(lambda P: np.maximum(.0 + .10 * (P[..., 0] > .12) * np.maximum(0, .055 - np.abs(P[..., 1])) / .055 - P[..., 2], P[..., 2] - .425)), K, 460, .03, trim=(KD, .010, 40), sym=True).tint('6d5532', lambda V: .35 * ramp(V[:, 2], .10, -.02)))
    c.add('torso', blob(ell((-.01, 0, .0), (.20, .225, .14)), O, 120)); o = body.grow(.004)
    c.add('torso', strap(body, [(.21, 0, .40), (.23, 0, .20), (.23, 0, .06)], .050, K, .012, 7), stitches(o.grow(.010), [(.21, .030, .36), (.23, .030, .20), (.23, .030, .05)], 8), *[button(*on(o.grow(.010), (.24, -.004, z)), .019, LEATHER2, seg=7) for z in (.10, .19, .28)])
    for y in (1, -1): c.add('torso', sewn(o, (.20, y * .125, .10), .115, .10, 'cloth_a58553', 0, 3, (3, 3)), strap(o.grow(.008), [(.20, y * .07, .152), (.195, y * .125, .154), (.17, y * .175, .152)], .034, K, .008, 4))
    c.add('torso', strap(o, [(-.13, .19, .325), (-.185, .08, .31), (-.19, 0, .305), (-.185, -.08, .31), (-.13, -.19, .325)], .016, KD, .006, 12), stitches(o, [(-.21, 0, .29), (-.232, 0, .15), (-.235, 0, .02)], 9), sewn(o, (-.14, .16, .21), .095, .115, P1, 6, 5), sewn(o, (-.17, -.14, .08), .11, .09, '%s' % 'cloth_6e7a4c', -8, 9))
    c.add('torso', tube([(.02 + .165 * math.cos(a), .185 * math.sin(a), .405 - .05 * math.cos(a)) for a in np.linspace(.35, 2 * math.pi - .35, 14)], [(.030, .040)] * 14, K, 5, up=(0, 0, 1)))
    # ---- scarf
    c.add('torso', scarf_ring(.435, .180, .195, -.012, (.062, .054), T, 22, 7), scarf_ring(.393, .190, .21, .005, (.052, .045), T[::-1], 20, 6, 14), scarf_end([(.16, .12, .40), (.222, .125, .33), (.240, .13, .24), (.243, .133, .155)], .062, .020, T, 7, 6, up=(1, .3, .1), fringe=4, fl=.05))
    c.add('scarf1', ball((-.17, .10, .43), (.055, .06, .05), T[0], 8, 5), scarf_end([(-.16, .10, .435), (-.25, .125, .45), (-.36, .15, .40), (-.48, .17, .375), (-.58, .185, .40)], .068, .020, T, 11, 6, up=(.2, 0, 1), fringe=5, fl=.06))
    # ---- head
    hd = join(.08, ell((-.03, 0, .635), (.200, .222, .175)), pair(ell((.0, .125, .565), (.155, .125, .092))), cap((.10, 0, .570), (.305, 0, .530), .110, .048))
    wv = lambda P: .010 * np.sin(P[..., 1] * 70 + P[..., 0] * 30)
    white = paint(lambda P: np.maximum(P[..., 2] - (.535 + .34 * np.clip(np.abs(P[..., 1]) - .02, 0, .17) + .05 * np.clip(P[..., 0] - .2, 0, 1)) + wv(P), .005 - P[..., 0] + .5 * (P[..., 2] - .55)))
    c.add('head', blob(hd, O, 640, [(W, white)], sym=True).tint('e8894a', lambda V: .5 * ramp(V[:, 0], .12, .30) * (V[:, 2] > .54)).tint('9c4218', lambda V: .35 * ramp(V[:, 0], -.10, -.24)))
    n = A(.352, 0, .551); c.add('head', ball(n, (.028, .038, .028), 'gloss_151214', 8, 6), capcap(n, .030, (.5, .25, .8), 24, 'gloss_8d868a', 5, 1.05, rings=1))
    for y in (1, -1):
        c.add('head', strap(hd, [(.352, y * .003, .505), (.31, y * .036, .487), (.255, y * .072, .492), (.215, y * .112, .522)], .012, 'fur_3a2018', .003, 5, sink=.006), look_eye((.152, y * .096, .640), .046, (.86, y * .42, .08), iris='gloss_8a4416'))
        for p, q, r, m in (((.03, .19, .575), (-.05, .305, .525), .056, W), ((.05, .165, .52), (-.02, .255, .455), .050, W), ((-.03, .19, .62), (-.13, .30, .585), .056, O), ((-.05, .16, .54), (-.13, .25, .475), .05, O)): c.add('head', spike(side(p, y), side(q, y), r, m, 5, .7, n=2))
        c.add('head', strap(hd, [(.205, y * .072, .712), (.165, y * .115, .712), (.13, y * .15, .690)], .018, OD, .003, 3, sink=.004))
        c.add('ear' + 'LR'[y < 0], ear((-.045, y * .135, .765), (-.055, y * .205, .975), .098, .046, O, 'fur_5a3322', (1, y * .25, 0), 8, '2a1712', 'fur_f0e2cc'))
    for a, b_ in (((-.02, 0, .80), (-.12, .03, .86)), ((.02, .03, .795), (-.05, .07, .855))): c.add('head', spike(a, b_, .04, O, 5, .7, n=2))
    c.add('head', goggles(hd, (.135, .080, .770), (.86, .28, .42), .056, [(.10, .15, .765), (-.0, .215, .70), (-.13, .19, .66), (-.24, 0, .645), (-.13, -.19, .66), (-.0, -.215, .70), (.10, -.15, .765)]))
    # ---- arms: sleeves with patches, brown wool gloves
    for s, y in (('L', 1), ('R', -1)):
        c.add('arm' + s, arm(y, K, (.092, .085, .066), end=.18).tint('7d6238', lambda V: .25 * ramp(V[:, 2], .30, .18)), cuff(y, .060, KD, .016, .16), paw(y, 'knit_4a3226', tris=170), cap_patch(y))
    # ---- tail
    c.add('tail1', tube([(-.14, 0, .02), (-.21, 0, .06), (-.27, 0, .15), (-.31, 0, .27)], [.055, .080, .100, .110], O, 9, 5)); t2 = tube([(-.305, 0, .255), (-.35, .01, .36), (-.44, .02, .47), (-.56, .03, .54), (-.66, .035, .60)], [.110, .118, .110, .080, .0], O, 9, 8); c.add('tail2', t2.tint('fbf4e8', lambda V: ramp(V[:, 0] * -.8 + V[:, 2] * .6, .60, .645)))
    for a, b_, m in (((-.40, .07, .42), (-.52, .13, .47), O), ((-.36, -.07, .38), (-.46, -.14, .45), O), ((-.53, -.04, .53), (-.66, -.09, .54), 'fur_fbf4e8'), ((-.42, 0, .37), (-.54, .0, .38), OD)): c.add('tail2', spike(a, b_, .05, m, 5, .8, n=2))
    c.grow(1.10, 'head'); return c


def cap_patch(y):
    """The brown patch on the elbow."""
    f = join(.02, cap(side(SHO, y), side(ELB, y), .092, .086), cap(side(ELB, y), side(WRI, y), .086, .066)); return sewn(f, side((.10, .42, .24), y), .10, .11, P1, 0, 4)
