"""Pip the hedgehog: goggles, red gingham neckerchief, blue denim dungarees and a coat of real quills."""
from klib import *

F, FL, FD = 'fur_a98a6c', 'fur_d9c2a2', 'fur_6b4f3a'
D, DD, Q = 'cloth_44637f', 'cloth_31495f', 'quill_8a6a4a'


def make():
    c = Model('hedgehog'); c.joint('hips', None, 0, 0, 0); c.joint('legs', 'hips', 0, 0, 0); c.joint('torso', 'hips', 0, 0, .06); c.joint('head', 'torso', -.01, 0, .40)
    for s, y in (('L', 1), ('R', -1)): c.joint('arm' + s, 'torso', *side(SHO, y)); c.joint('hand' + s, 'arm' + s, *side(WRI, y)); c.joint('ear' + s, 'head', .03, y * .20, .73)
    c.joint('scarf1', 'torso', .205, 0, .375)
    c.add('legs', legs(D, LEATHER, cuffs='cloth_6d8ba6', r=(.12, .105, .092)))
    body = join(.10, ell((-.01, 0, .05), (.225, .255, .18)), ell((.0, 0, .19), (.215, .240, .18)), ell((-.02, 0, .32), (.165, .205, .12)))
    c.add('torso', blob(body, F, 300, sym=True).tint('e2cfb4', lambda V: .65 * ramp(V[:, 0], .08, .2)))
    # ---- dungarees: low front with two straps
    w = body.grow(.018); top = paint(lambda P: P[..., 2] - np.where(P[..., 0] > 0, np.interp(np.abs(P[..., 1]), [0, .13, .17, .3], [.235, .235, .175, .165]), .165)); c.add('torso', shell(w, top, D, 360, .03, trim=(DD, .010, 40), sym=True).tint('6f93b4', lambda V: .35 * ramp(V[:, 0], .10, .24))); o = body.grow(.022)
    for y in (1, -1): c.add('torso', strap(body.grow(.010), [(.215, y * .105, .20), (.195, y * .125, .30), (.10, y * .15, .39), (-.02, y * .13, .42)], .042, D, .013, 7), button(*on(o, (.225, y * .108, .205), .006), .020, BRASS, DARKBRASS, 7), strap(o, [(.21, y * .14, .10), (.23, y * .09, .085), (.235, y * .05, .10)], .012, THREAD, .004, 4))
    c.add('torso', sewn(o, (.215, .10, .055), .085, .085, 'cloth_7fa0ba', 12, 1), sewn(o, (.215, -.10, .06), .08, .08, 'cloth_a5673a', -10, 2), stitches(o, [(.23, .10, .215), (.24, 0, .218), (.23, -.10, .215)], 9))
    # ---- quill coat on the back
    bk = join(.06, ell((-.075, 0, .22), (.175, .245, .235)), ell((-.06, 0, .06), (.18, .235, .15))); c.add('torso', shell(bk, paint(lambda P: np.maximum(P[..., 0] + .035, -.06 - P[..., 2])), 'quill_3a281c', 170, .02, sym=True))
    pt = spread((-.075, 0, .185), (.18, .245, .275), 300, lambda p: p[0] < -.045 and p[2] > -.03 and p[2] < .44); c.add('torso', quill_coat(bk, pt, lambda p: A(-.25, p[1] * .8, -1), .115, .026, 1))
    # ---- gingham neckerchief: a checked roll, a knot and two corners in front
    G = ('cloth_b52a2c', 'cloth_dc8a84', 'cloth_f4e9dc'); pick = lambda i, j: G[(i % 2) + (j % 2)]
    r = scarf_ring(.385, .195, .215, .0, (.048, .046), [G[0]], 26, 8, 12, .05, True); c.add('torso', recolor(r, 8, pick)); k = A(.215, 0, .362); c.add('torso', ball(k, (.036, .042, .036), G[0], 8, 5))
    for y, l in ((1, .13), (-1, .15)): e = k + A(.02, y * .085, -l); q = tube([k + A(.0, y * .015, -.01), (k + e) / 2 + A(.022, y * .01, 0), e], [(.020, .014), (.058, .016), (.012, .008)], G[0], 6, 5, up=(1, 0, .2), ends='rr'); c.add('scarf1', recolor(q, 6, pick))
    # ---- head
    hd = join(.08, ell((-.03, 0, .600), (.205, .228, .185)), pair(ell((.02, .115, .535), (.155, .120, .095))), cap((.12, 0, .545), (.285, 0, .535), .112, .050))
    c.add('head', blob(hd, F, 560, [(FL, paint(lambda P: np.maximum(P[..., 2] - (.60 + .10 * np.abs(P[..., 1]) - .15 * np.clip(P[..., 0] - .2, 0, 1)) + .008 * np.sin(P[..., 1] * 60), .035 + .35 * (P[..., 2] - .54) + .012 * np.sin(P[..., 2] * 90) - P[..., 0])))], sym=True).tint('6b4f3a', lambda V: .35 * ramp(V[:, 2], .64, .74)).tint('e8a08a', lambda V: .35 * np.exp(-((np.abs(V[:, 1]) - .155) ** 2 + (V[:, 2] - .555) ** 2) / .0016) * (V[:, 0] > .05)))
    n = A(.338, 0, .558); c.add('head', ball(n, (.032, .042, .033), 'gloss_151214', 9, 6), capcap(n, .034, (.5, .25, .8), 24, 'gloss_8d868a', 5, 1.05, rings=1))
    for y in (1, -1):
        c.add('head', strap(hd, [(.335, y * .003, .508), (.295, y * .040, .490), (.245, y * .085, .498), (.215, y * .125, .528)], .012, 'fur_3a2820', .003, 5, sink=.006), look_eye((.160, y * .098, .618), .043, (.88, y * .40, .08)), strap(hd, [(.205, y * .066, .694), (.180, y * .105, .696), (.145, y * .140, .676)], .014, FD, .003, 3, sink=.004))
        b = A(.035, y * .205, .725); c.add('head', ball(b, (.032, .056, .056), F, 9, 6, (y * -28, 0, y * 20)), ball(b + A(.018, y * .004, .0), (.022, .036, .036), 'fur_6e4a38', 7, 5, (y * -28, 0, y * 20)))
    dome = join(.06, ell((-.065, 0, .625), (.205, .238, .205)), ell((-.085, 0, .50), (.18, .235, .16))); edge = lambda p: p[0] - np.interp(p[2], [.40, .56, .70, .80, .84], [-.06, -.055, .0, .075, .09])
    c.add('head', shell(dome, paint(lambda P: np.maximum(P[..., 0] - np.interp(P[..., 2], [.40, .56, .70, .80, .84], [-.06, -.055, .0, .075, .09]), .40 - P[..., 2])), 'quill_3a281c', 200, .02, sym=True))
    pt = spread((-.065, 0, .60), (.21, .243, .235), 370, lambda p: edge(p) < -.0 and p[2] > .40); c.add('head', quill_coat(dome, pt, lambda p: A(-1, p[1] * 1.2, -.55 if p[0] < 0 else .5), .115, .026, 2))
    c.add('head', goggles(hd.grow(.005), (.148, .080, .752), (.90, .30, .34), .056, [(.12, .15, .745), (.0, .235, .68), (-.05, .24, .66), (-.05, -.24, .66), (.0, -.235, .68), (.12, -.15, .745)][:0] or None))
    for y in (1, -1): c.add('head', strap(hd.grow(.004), [(.125, y * .135, .745), (.07, y * .20, .705), (.0, y * .235, .665)], .040, LEATHER2, .014, 5))
    for s, y in (('L', 1), ('R', -1)): c.add('arm' + s, arm(y, F, (.084, .074, .054)).tint('6b4f3a', lambda V: .4 * ramp(V[:, 0], .2, .4)), paw(y, 'fur_7a5c46', claws='quill_d8c6ae', tris=180))
    c.grow(1.11, 'head'); return c
