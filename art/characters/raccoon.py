"""Rusty Fingers: grey raccoon mechanic, brass goggles on the forehead, steel right arm, blue overalls, belt full of tools, striped tail."""
from lib import *

C.update({'fur_rac': (.62, .58, .54), 'fur_racdark': (.31, .26, .25), 'fur_raclight': (.93, .88, .80), 'fur_mask': (.20, .17, .18), 'skin_nose': (.10, .09, .10), 'skin_earin': (.36, .29, .27), 'fur_paw': (.33, .26, .23),
          'cloth_denim': (.31, .47, .66), 'cloth_denimdark': (.22, .34, .50), 'cloth_denimlight': (.46, .62, .78), 'cloth_patch': (.74, .50, .30), 'cloth_belt': (.52, .31, .17), 'cloth_pouch': (.62, .38, .20), 'cloth_glove': (.42, .27, .19), 'glass_teal': (.45, .84, .84), 'paint_orange': (.92, .42, .20)})


def make():
    c = Char('raccoon')
    c.joint('hips', None, 0, 0, .40); c.joint('torso', 'hips', 0, 0, .45); c.joint('head', 'torso', .01, 0, .80); c.joint('ears', 'head', -.01, 0, 1.17)
    for s, y in (('L', 1), ('R', -1)):
        c.joint('arm' + s, 'torso', .0, y * .225, .72); c.joint('fore' + s, 'arm' + s, .01, y * .325, .56)
        c.joint('leg' + s, 'hips', .0, y * .112, .34); c.joint('shin' + s, 'leg' + s, .0, y * .118, .20); c.joint('foot' + s, 'shin' + s, .0, y * .118, .07)
    c.joint('tail1', 'hips', -.19, 0, .37); c.joint('tail2', 'tail1', -.43, 0, .27)
    D, DD = 'cloth_denim', 'cloth_denimdark'
    # ---- hips, belt, tools
    hip = join(.06, ell((.0, 0, .405), (.225, .235, .125)), pair(cap((.0, .115, .35), (.0, .118, .27), .125, .118)))
    c.add('hips', blob(hip, D, 340, sym=True)); bl = [(.25 * math.cos(a), .25 * math.sin(a), .455) for a in np.arange(12) * math.pi / 6]
    c.add('hips', strap(hip, bl, .062, 'cloth_belt', .026, 18, closed=True), box((.250, 0, .455), (.014, .052, .042), 'metal_light', bev=.012), box((.262, 0, .455), (.010, .030, .022), 'cloth_belt', bev=.004))
    for ang, w in ((-68, .058), (-112, .052), (68, .058), (118, .052), (165, .05)):
        a = math.radians(ang); p = A(.265 * math.cos(a), .265 * math.sin(a), .425); c.add('hips', box(p, (.036, w, .055), 'cloth_pouch', (0, 0, ang), .016), box(p + A(.012 * math.cos(a), .012 * math.sin(a), .035), (.036, w + .006, .026), 'cloth_belt', (0, 0, ang), .010))
    for ang in (-34, 34, -146):
        a = math.radians(ang); p = A(.268 * math.cos(a), .268 * math.sin(a), .405); c.add('hips', wrench(p + A(0, 0, .02 if abs(ang) < 90 else .06), .17, n=(math.cos(a), math.sin(a), 0), w=.017))
    c.add('hips', ring((-.02, -.285, .315), (.15, -1, .15), .040, .012, 'cloth_bandage', 10, 5, .7))
    # ---- shirt
    body = join(.08, ell((.0, 0, .585), (.215, .23, .19)), ell((-.005, 0, .715), (.17, .20, .12)))
    vee = Field(lambda P: np.maximum(np.abs(P[..., 1]) - .75 * (P[..., 2] - .695), .02 - P[..., 0]), (-1,) * 3, (1,) * 3)
    c.add('torso', blob(body, D, 460, [('fur_raclight', vee)], sym=True))
    c.add('torso', strap(body, [(.21, 0, .70), (.24, 0, .60), (.23, 0, .50)], .030, DD, .010, 4), tube([(-.02 + .165 * math.cos(a), .165 * math.sin(a), .79 + .02 * (1 - math.cos(a))) for a in np.linspace(.9, 2 * math.pi - .9, 10)], [(.026, .040)] * 10, 'cloth_denimlight', 6, up=(0, 0, 1)))
    for y in (-1, 1):
        c.add('torso', patch(body, (.18, y * .115, .775), .10, .085, 'cloth_denimlight', y * 38, .022, 2, 2, jit=.05), patch(body, (.20, y * .115, .60), .105, .10, DD, 0, .014, 2, 2, jit=.02), patch(body, (.20, y * .115, .642), .115, .035, 'cloth_denimlight', 0, .024, 2, 1, jit=.02))
        c.add('torso', box((.198, y * .125, .685), (.012, .014, .035), 'paint_orange' if y < 0 else 'paint_red', (y * 14, -14, 0), .005))
    c.add('torso', patch(body, (-.18, .12, .70), .12, .11, 'cloth_patch', 20, nx=2, ny=2, seed=1), patch(body, (-.19, -.12, .69), .10, .10, 'cloth_bandage', -12, nx=2, ny=2, seed=2), patch(body, (-.05, -.24, .58), .10, .09, 'cloth_patch', 10, nx=2, ny=2, seed=3), patch(body, (-.05, .24, .57), .09, .09, 'cloth_patch', -14, nx=2, ny=2, seed=4))
    # ---- head
    hd = join(.07, ell((.01, 0, 1.025), (.225, .272, .19)), pair(ell((.045, .155, .945), (.15, .145, .105))), cap((.15, 0, .965), (.335, 0, .945), .118, .056))
    W = lambda P: np.sin(np.abs(P[..., 1]) * 62 - P[..., 0] * 62) * np.clip((np.abs(P[..., 1]) - .16) * 12, 0, 1)      # ragged fur edge at the cheeks
    low, brow = trail(hd, [(.36, .0, .90), (.27, .06, .87), (.14, .19, .875), (.0, .25, .885), (-.05, .26, .90)], [.06, .085, .085, .080, .06]), trail(hd, [(.27, .035, 1.075), (.215, .12, 1.105), (.10, .22, 1.10), (.0, .26, 1.05), (-.055, .27, .99)], [.022, .034, .044, .052, .046])
    dark = trail(hd, [(.255, .060, 1.030), (.20, .125, 1.015), (.12, .20, .985), (.045, .25, .945)], [.040, .066, .070, .054])
    cream, mask = paint(lambda P: np.minimum(low(P), brow(P)) + .009 * W(P)), paint(lambda P: dark(P) + .008 * W(P))
    stripe = ell((.20, 0, 1.12), (.14, .030, .115)); bridge = ell((.27, 0, 1.005), (.12, .034, .045))
    c.add('head', blob(hd, 'fur_rac', 760, [('fur_raclight', cream), ('fur_mask', mask), ('fur_mask', stripe), ('fur_rac', bridge)], sym=True))
    c.add('head', ball((.388, 0, .965), (.036, .044, .034), 'skin_nose', 8, 6), capcap((.388, 0, .965), .036, (.4, -.3, .85), 24, 'skin_white', 5, 1.1, rings=1))
    for y in (-1, 1):
        c.add('head', strap(hd, [(.385, y * .004, .915), (.345, y * .045, .895), (.29, y * .088, .905), (.25, y * .125, .935)], .013, 'skin_mouth', .004, 5, sink=.006))
        c.add('head', eye((.186, y * .122, 1.022), .064, (.76, y * .65, .02), 36))
        for p, q, r, m in (((-.02, .22, .985), (-.15, .355, .955), .066, 'fur_rac'), ((.01, .22, .935), (-.10, .345, .885), .060, 'fur_raclight'), ((-.09, .19, 1.02), (-.235, .265, 1.00), .064, 'fur_rac'), ((-.02, .16, .895), (-.12, .255, .83), .058, 'fur_raclight'), ((-.13, .11, .97), (-.265, .14, .90), .064, 'fur_rac')): c.add('head', spike(A(p) * A(1, y, 1), A(q) * A(1, y, 1), r, m, 6, .75, n=3))
        d = unit(A(.80, y * .34, .46)); p = A(.165, y * .108, 1.182); c.add('head', goggle(p + d * .025, d, .078, 'glass_teal', 'metal_brass', 'metal_brassdark', .075, 14, 'skin_white'))
        b, t = A(-.01, y * .165, 1.155), A(-.02, y * .225, 1.365); e = unit(A(.66, y * .75, 0)); c.add('ears', tube([b, b * .5 + t * .5, b * .15 + t * .85, t], [(.092, .062), (.082, .052), (.044, .032), (.012, .012)], 'fur_rac', 8, up=e), tube([b + e * .046, b * .5 + t * .5 + e * .038, b * .14 + t * .86 + e * .018], [(.060, .016), (.050, .018), (.006, .006)], 'skin_earin', 6, up=e))
    c.add('head', box((.205, 0, 1.195), (.018, .034, .018), 'metal_brassdark', (0, -28, 0)), strap(hd, [(.12, -.20, 1.165), (-.02, -.26, 1.12), (-.16, -.16, 1.085), (-.21, 0, 1.075), (-.16, .16, 1.085), (-.02, .26, 1.12), (.12, .20, 1.165)], .046, 'cloth_belt', .018, 14), box((.0, -.268, 1.13), (.028, .012, .030), 'metal_light', (12, 0, 0), .006))
    for p, q in (((.02, .0, 1.19), (.05, .02, 1.275)), ((-.01, .02, 1.19), (-.03, .05, 1.27)), ((-.02, -.02, 1.19), (-.05, -.03, 1.26))): c.add('head', spike(p, q, .036, 'fur_rac', 5, n=2))
    # ---- right arm: machine
    sh, el, wr = A(.0, -.225, .72), A(.01, -.325, .56), A(.05, -.372, .43); d = unit(wr - el)
    c.add('armR', ball(sh, (.098, .092, .095), 'metal_mid', 10, 7), tube([sh, sh * .45 + el * .55], [.092, .080], 'metal_mid', 9, ends='of'), box(sh + A(.0, -.075, .03), (.055, .016, .035), 'metal_light', (30, 0, 0), .008), cyl(sh, el, .040, 'metal_dark', seg=8), ball(el, .058, 'metal_dark', 8, 6))
    for k in range(3): a = k * 2.1 - .8; o = A(math.cos(a), math.sin(a) * .8, math.sin(a) * .5) * .044; c.add('armR', tube([sh * .55 + el * .45 + o * 1.2, sh * .2 + el * .8 + o * 1.35, el + o * .6], .015, 'metal_copper', 5))
    c.add('foreR', ball(el, .056, 'metal_dark', 8, 6), lathe([(0, -.005), (.058, -.005), (.082, .03), (.086, .085), (.066, .125), (.058, .13), (.058, .15), (0, .15)], el, d, 'metal_light', 10, 40), patch(cap(el, wr, .086, .080), el + d * .065 + A(.03, -.09, 0), .035, .075, 'paint_orange', 0, .010, 1, 2, jit=.02), ring(el + d * .138, d, .058, .014, 'metal_mid', 10, 5))
    h = el + d * .175; c.add('foreR', box(h, (.050, .034, .034), 'metal_mid', (-18, 0, 0), .012))
    for x in (-.032, .0, .032): c.add('foreR', tube([h + A(x, -.008, -.02), h + A(x * 1.25 + .008, -.022, -.062), h + A(x * 1.2 + .006, -.004, -.10)], .0165, 'metal_light', 6))
    c.add('foreR', tube([h + A(.045, .01, .0), h + A(.075, .015, -.035), h + A(.070, .012, -.070)], .0165, 'metal_light', 6))
    # ---- left arm: rolled sleeve, fur, glove
    m = A(1, -1, 1); sh, el, wr = sh * m, el * m, wr * m; d = unit(wr - el)
    c.add('armL', tube([sh, (sh + el) / 2, el], [.096, .092, .082], D, 10), patch(cap(sh, el, .096, .082), (.03, .40, .66), .09, .09, 'cloth_patch', 10, .012, 2, 2))
    c.add('foreL', ball(el, .083, D, 10, 6), ring(el + d * .035, d, .066, .026, 'cloth_denimlight', 12, 6), tube([el, el + d * .12], [.060, .056], 'fur_rac', 8), lathe([(0, .085), (.060, .085), (.076, .095), (.070, .128), (0, .128)], el, d, 'cloth_glove', 10, 45))
    h = el + d * .172; c.add('foreL', ball(h, (.060, .046, .056), 'cloth_glove', 9, 6))
    for x in (-.034, .0, .034): c.add('foreL', tube([h + A(x, .0, -.02), h + A(x * 1.2 + .008, .008, -.066), h + A(x * 1.15 + .008, -.006, -.092)], .021, 'cloth_glove', 6))
    c.add('foreL', tube([h + A(.045, -.008, .01), h + A(.082, -.012, -.022), h + A(.084, -.012, -.05)], .021, 'cloth_glove', 6))
    # ---- legs
    for s, y in (('L', 1), ('R', -1)):
        Y = y * .115; k = A(.0, y * .118, .20)
        c.add('leg' + s, tube([(0, Y, .34), k], [.124, .108], D, 10)); c.add('leg' + s, patch(cap((0, Y, .34), k, .124, .108), (.10, y * .15, .25), .095, .09, 'cloth_patch', 12 * y, .012, 2, 2, seed=3 + y))
        c.add('shin' + s, ball(k, .108, D, 10, 6), tube([k, k - A(0, 0, .085)], [.107, .098], D, 10, ends='oo'), ring(k - A(0, 0, .092), (0, 0, 1), .080, .024, DD, 12, 5))
        c.add('foot' + s, blob(join(.03, ell((.0, y * .118, .062), (.082, .074, .060)), ell((.075, y * .120, .040), (.085, .072, .040)), *[ell((.135, y * .120 + z, .030), (.038, .026, .029)) for z in (-.045, 0, .045)]), 'fur_paw', 170, res=30))
    # ---- striped tail
    def tail(P, r, mats, n, e='rr'): return tube(P, r, mats, 10, n, ends=e)
    A1, B1 = 'fur_rac', 'fur_racdark'
    c.add('tail1', tail([(-.16, 0, .38), (-.26, 0, .335), (-.36, 0, .285), (-.44, 0, .265)], [.050, .085, .110, .120], [A1, B1, A1], 3, 'rf'))
    c.add('tail2', tail([(-.415, 0, .268), (-.52, 0, .265), (-.62, 0, .30), (-.70, 0, .355), (-.79, 0, .43)], [.124, .134, .120, .086, .0], [B1, A1, B1, A1, B1, A1, B1], 7))
    for y, z in ((.05, .03), (-.05, .02), (0, .06)): c.add('tail2', spike((-.64, y, .32), (-.76, y * 1.9, .37 + z), .05, B1, 5, n=2))
    c.grow(1.05, 'head')
    return c
