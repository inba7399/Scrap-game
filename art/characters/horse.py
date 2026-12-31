"""Dobbin Diesel: brown horse, steel plate over the right eye, bridle with cables, leather vest, hazard sash, metal left knee."""
from lib import *

C.update({'fur_horse': (.82, .50, .24), 'fur_mane': (.40, .24, .15), 'fur_mane2': (.52, .32, .20), 'fur_blaze': (.97, .88, .72), 'skin_muzzle': (.88, .60, .46), 'skin_nostril': (.30, .14, .12), 'skin_ear': (.90, .62, .46),
          'cloth_vest': (.50, .30, .21), 'cloth_vestedge': (.34, .20, .14), 'cloth_strap': (.26, .27, .30), 'rubber_hoof': (.24, .17, .14), 'skin_tooth': (.98, .96, .88), 'cloth_patchblue': (.42, .52, .60), 'cloth_patchyellow': (.84, .68, .24), 'cloth_patchred': (.70, .24, .24), 'rubber_cable': (.38, .48, .58)})


def make():
    c = Char('horse')
    c.joint('hips', None, 0, 0, .42); c.joint('torso', 'hips', 0, 0, .47); c.joint('head', 'torso', .0, 0, .84); c.joint('jaw', 'head', .17, 0, .96); c.joint('ears', 'head', .02, 0, 1.24)
    for s, y in (('L', 1), ('R', -1)):
        c.joint('arm' + s, 'torso', .01, y * .235, .76); c.joint('fore' + s, 'arm' + s, .015, y * .315, .60)
        c.joint('leg' + s, 'hips', .0, y * .12, .38); c.joint('shin' + s, 'leg' + s, .0, y * .125, .225); c.joint('foot' + s, 'shin' + s, .0, y * .125, .085)
    c.joint('tail1', 'hips', -.205, 0, .45); c.joint('tail2', 'tail1', -.315, 0, .31)
    F = 'fur_horse'
    # ---- hips and belly
    hip = join(.07, ell((-.01, 0, .435), (.225, .235, .135)), pair(cap((.0, .12, .39), (.0, .125, .30), .115, .10)))
    c.add('hips', blob(hip, F, 420, sym=True), strap(hip, [(.24 * math.cos(a), .24 * math.sin(a), .485) for a in np.arange(12) * math.pi / 6], .05, 'cloth_leatherdark', .02, 18, closed=True), box((.245, 0, .485), (.014, .042, .036), 'metal_light', bev=.01), box((.255, 0, .485), (.012, .022, .018), 'cloth_leatherdark', bev=.004))
    for k in range(2):
        c.add('hips', ring((-.02 + .025 * k, -.265 - .012 * k, .385), (.12, -1, .1 + .1 * k), .062, .014, 'rubber_black', 12, 5, .72), ring((-.0 + .025 * k, .265 + .012 * k, .375), (.12, 1, .1 + .1 * k), .068, .013, 'rubber_red', 12, 5, .7))
    # ---- torso, vest as its own shell with an open front
    body = join(.08, ell((.0, 0, .60), (.225, .235, .20)), ell((-.005, 0, .76), (.185, .215, .13)), cap((-.01, 0, .78), (-.01, 0, .90), .15, .14))
    c.add('torso', blob(body, F, 220, sym=True))
    gap = Field(lambda P: np.maximum(np.abs(P[..., 1]) - .052 - .10 * np.clip((P[..., 2] - .66) / .22, 0, 1) - .03 * np.clip((.55 - P[..., 2]) / .1, 0, 1), -P[..., 0]), (-1,) * 3, (1,) * 3)
    shell = minus(join(.03, body.grow(.022), ell((-.005, 0, .50), (.25, .262, .09))), gap, half((0, 0, .455), (0, 0, 1)), half((0, 0, .905), (0, 0, -1)), k=.012)
    edge = lambda P: np.minimum(P[..., 2] - .488, np.where(P[..., 0] > 0, np.abs(P[..., 1]) - .052 - .10 * np.clip((P[..., 2] - .66) / .22, 0, 1) - .03 * np.clip((.55 - P[..., 2]) / .1, 0, 1) - .026, 1))
    c.add('torso', blob(shell, 'cloth_vest', 700, [('cloth_vestedge', edge)], sym=True, res=60, sharp=48))
    out = join(.03, body.grow(.022), ell((-.005, 0, .50), (.25, .262, .09)))
    c.add('torso', tube([(-.015 + .185 * math.cos(a), .185 * math.sin(a), .845 + .045 * (1 - math.cos(a)) / 2) for a in np.linspace(.75, 2 * math.pi - .75, 11)], [(.026, .048)] * 11, 'cloth_vestedge', 6, up=(0, 0, 1)))
    for y in (-1, 1): c.add('torso', ring((.01, y * .222, .765), (0, y, -.12), .098, .024, 'cloth_vestedge', 12, 5))
    c.add('torso', strap(body, [(.16, -.15, .53), (.225, 0, .61), (.17, .13, .70)], .07, 'paint_yellow', .02, 7, stripes='paint_black', skew=.022))
    c.add('torso', strap(out, [(-.02, .27, .53), (-.17, .17, .57), (-.24, 0, .67), (-.17, -.15, .77), (-.07, -.19, .84)], .072, 'paint_yellow', .02, 13, stripes='paint_black', skew=.024))
    c.add('torso', patch(out, (.20, .15, .68), .11, .10, 'cloth_patchyellow', 15, seed=4, nx=2, ny=2), patch(out, (-.16, .14, .76), .14, .15, 'cloth_patchblue', -5, seed=2, nx=2, ny=2), patch(out, (.20, -.16, .67), .085, .03, 'cloth_bandage', 0, seed=6, nx=2, ny=1), patch(out, (.17, -.19, .56), .085, .032, 'cloth_patchred', 42, seed=7, nx=2, ny=1), patch(out, (.17, .19, .56), .085, .032, 'cloth_patchred', -42, seed=8, nx=2, ny=1), patch(out, (-.12, -.21, .60), .10, .10, 'cloth_patchred', 20, seed=9, nx=2, ny=2))
    # ---- head: big skull, long muzzle, thick neck
    hd = join(.075, cap((-.03, 0, .84), (-.005, 0, 1.06), .155, .135), ell((.055, 0, 1.125), (.18, .168, .172)), cap((.12, 0, 1.07), (.345, 0, .99), .135, .103), ell((.38, 0, .982), (.105, .132, .088)))
    muz = lambda P: .285 + .05 * (P[..., 2] - .98) / .1 - P[..., 0]
    blaze = lambda P: np.maximum(np.maximum(np.abs(P[..., 1]) - .048 + .05 * np.clip((P[..., 0] - .19) / .12, 0, 1), 1.10 - P[..., 2]), .06 - P[..., 0])
    c.add('head', blob(hd, F, 760, [('skin_muzzle', muz), ('fur_blaze', blaze, [F]), ('skin_mouth', lambda P: np.maximum(np.maximum(P[..., 2] - .925, .20 - P[..., 0]), P[..., 2] - 1.2))], sym=True))
    for y in (-1, 1): c.add('head', capcap((.38, y * .012, .988), .112, (.62, y * .72, .30), 17, 'skin_nostril', 8, 1.09))
    for y in (-1, 1): c.add('head', box((.432, y * .031, .903), (.022, .028, .036), 'skin_tooth', (0, 8, 0), .01), box((.408, y * .078, .910), (.028, .018, .024), 'skin_tooth', (0, 0, y * 40), .008))
    jaw = join(.05, cap((.16, 0, .935), (.345, 0, .862), .085, .076), ell((.368, 0, .860), (.075, .088, .045)))
    c.add('jaw', blob(jaw, F, 240, [('skin_muzzle', lambda P: .27 - P[..., 0]), ('skin_mouth', lambda P: np.maximum(.878 - P[..., 2] + .16 * np.clip(.3 - P[..., 0], -.1, .3), .12 - P[..., 0]))], sym=True))
    # eyes: a huge one on the left, a riveted plate on the right
    c.add('head', eye((.158, .112, 1.185), .080, (.78, .62, .02), 27))
    pl = on(hd, (.175, -.14, 1.18), .03); c.add('head', slab([(-.10, -.052), (-.02, -.082), (.085, -.055), (.10, .045), (.02, .078), (-.095, .055)], .05, pl[0] + A(.0, -.012, 0), unit(A(.62, -.78, .06)), 'metal_light', bev=.012))
    u, v, n = frame(A(.62, -.78, .06)); o = pl[0] + A(.0, -.012, 0)
    for x, z in ((-.075, .03), (.072, .03), (.062, -.038), (-.07, -.035)): c.add('head', rivet(o + u * x + v * z, n, .014, 'metal_dark', 5))
    c.add('head', slab([(-.03, -.02), (-.01, -.035), (.03, .025), (.012, .035)], .008, o + n * .005, n, 'metal_mid'))
    # bridle
    S = 'cloth_strap'; a = np.arange(10) * 2 * math.pi / 10
    c.add('head', strap(hd, [(.255 + .035 * math.sin(q), .14 * math.cos(q), 1.015 + .13 * math.sin(q)) for q in a], .034, S, .016, 14, closed=True))
    c.add('head', strap(hd, [(-.01, -.17, 1.19), (.10, -.15, 1.24), (.17, 0, 1.25), (.10, .15, 1.24), (-.01, .17, 1.19)], .034, S, .016, 9))
    for y in (-1, 1):
        c.add('head', strap(hd, [(.25, y * .13, 1.005), (.13, y * .16, 1.045), (.0, y * .17, 1.12)], .032, S, .016, 5), strap(hd, [(-.01, y * .17, 1.19), (-.01, y * .17, 1.10), (.03, y * .13, .99)], .032, S, .016, 5))
        p, n = on(hd, (.25, y * .14, 1.005), .018); q, m = on(hd, (-.005, y * .17, 1.12), .018); c.add('head', ring(p, n, .031, .011, 'metal_light', 9, 4), ring(q, m, .033, .011, 'metal_light', 9, 4))
        c.add('head', tube([p + n * .01, p + A(-.03, y * .06, -.10), p + A(-.15, y * .10, -.17), A(-.10, y * .20, .90), A(-.175, y * .08, .945)], .015, 'rubber_cable', 5, 9))
    c.add('head', ring((-.215, 0, .945), (0, 1, .5), .042, .013, 'rubber_red', 10, 5))
    # ears
    for y in (-1, 1):
        b = A(.0, y * .098, 1.225); t = A(-.005, y * .135, 1.435); d = unit(A(.80, y * .55, 0))
        c.add('ears', tube([b, b * .55 + t * .45 + A(0, y * .008, 0), t], [(.052, .042), (.056, .036), (0, 0)], F, 8, 4, up=d), tube([b * .9 + t * .1 + d * .026, b * .55 + t * .45 + A(0, y * .008, 0) + d * .024, b * .12 + t * .88 + d * .008], [(.026, .016), (.032, .018), (0, 0)], 'skin_ear', 6, 3, up=d))
    # mane: locks from the forehead over the neck
    locks = [((.05, .0, 1.25), (.235, -.045, 1.245), .062, (.03, 0, .06)), ((.04, .03, 1.255), (.20, .10, 1.215), .058, (.03, .01, .06)), ((.04, -.03, 1.255), (.165, -.125, 1.225), .055, (.02, -.02, .055)), ((.03, 0, 1.25), (.12, .02, 1.36), .055, (-.03, 0, .02)), ((-.01, 0, 1.24), (-.145, .02, 1.315), .070, (.01, 0, .04)), ((-.06, 0, 1.21), (-.235, -.02, 1.175), .080, (-.01, 0, .05)), ((-.09, 0, 1.14), (-.27, .03, 1.045), .084, (-.03, 0, .045)), ((-.11, 0, 1.05), (-.275, -.03, .915), .084, (-.035, 0, .04)), ((-.12, 0, .96), (-.255, .02, .79), .076, (-.045, 0, .03))]
    core = join(.05, *[cap(p, q, .055, .05) for p, q in (((.06, 0, 1.24), (-.04, 0, 1.235)), ((-.04, 0, 1.235), (-.115, 0, 1.13)), ((-.115, 0, 1.13), (-.15, 0, .93)))]); c.add('head', blob(core, 'fur_mane', 160, sym=True))
    for i, (p, q, r, b) in enumerate(locks): c.add('head', spike(p, q, r, 'fur_mane' if i % 2 else 'fur_mane2', 6, .75, bend=b, n=4))
    for y in (-1, 1):
        for i, (p, q) in enumerate((((-.06, .06, 1.19), (-.17, .165, 1.02)), ((-.09, .055, 1.06), (-.19, .16, .87)))): c.add('head', spike(A(p) * A(1, y, 1), A(q) * A(1, y, 1), .06, 'fur_mane2' if i else 'fur_mane', 6, .7, bend=(-.02, y * .03, .02), n=3))
    # ---- arms with hooves
    for s, y in (('L', 1), ('R', -1)):
        sh, el, wr = A(.01, y * .235, .76), A(.015, y * .315, .60), A(.045, y * .37, .445)
        c.add('arm' + s, tube([sh, (sh + el) / 2, el], [.094, .086, .076], F, 9))
        c.add('fore' + s, ball(el, .076, F, 9, 6), tube([el, (el + wr) / 2, wr], [.075, .068, .072], F, 9, ends='oo'), lathe([(0, -.03), (.070, -.03), (.080, .03), (.088, .105), (.070, .122), (0, .122)], wr, unit(wr - el + A(.02, 0, 0)), 'rubber_hoof', 10, 45))
        up = join(.03, cap(sh, el, .095, .076)); lo = cap(el, wr, .074, .070)
        if s == 'R': c.add('arm' + s, patch(up, (.03, -.40, .67), .10, .085, 'metal_mid', 8, .016, 2, 2, seed=3))
        else: c.add('arm' + s, patch(up, (.02, .42, .665), .13, .12, 'metal_light', -10, .024, 3, 2, seed=5)); [c.add('fore' + s, ring(el + (wr - el) * k, wr - el, .070, .017, 'cloth_bandage', 10, 5)) for k in (.55, .78)]
    # ---- legs
    for s, y in (('L', 1), ('R', -1)):
        Y = y * .12; k = A(.0, y * .125, .225); an_ = A(.0, y * .125, .085)
        c.add('leg' + s, tube([(.0, Y, .38), (.005, Y, .30), k], [.112, .095, .077], F, 10))
        if s == 'L':
            c.add('leg' + s, patch(cap((.0, Y, .38), k, .112, .076), (.05, .26, .33), .11, .10, 'cloth_patchblue', 12, .014, 2, 2, seed=2))
            c.add('shin' + s, ball(k, (.086, .082, .078), 'metal_mid', 10, 7), cyl(k + A(.0, -.098, 0), k + A(0, .102, 0), .046, 'metal_light', seg=10, bev=.01), cyl(k + A(.0, .095, 0), k + A(0, .114, 0), .022, 'rust_orange', seg=6), lathe([(0, .19), (.050, .19), (.050, .165), (.066, .155), (.066, .14), (.046, .132), (.066, .124), (.066, .108), (.046, .10), (.05, .06), (0, .06)][::-1], (0, y * .125, 0), (0, 0, 1), 'metal_mid', 10, 50), tube([k + A(-.05, .02, -.02), an_ + A(-.055, .02, .02)], .016, 'metal_copper', 6))
        else: c.add('shin' + s, ball(k, .077, F, 10, 6), tube([k, (k + an_) / 2, an_], [.0765, .064, .066], F, 10, ends='oo'))
        hoof = 'metal_light' if s == 'L' else 'rubber_hoof'; c.add('foot' + s, ball(an_, .066, 'metal_dark' if s == 'L' else F, 10, 5), lathe([(0, .10), (.066, .098), (.082, .06), (.098, .012), (.094, .0), (0, .0)][::-1], (.012, y * .125, 0), (0, 0, 1), hoof, 12, 45).scale((1.12, 1, 1), (.0, y * .125, 0)))
        if s == 'L': c.add('foot' + s, cyl((.012, y * .125 - .11, .055), (.012, y * .125 + .11, .055), .024, 'rust_orange', seg=6))
    # ---- tail
    c.add('tail1', tube([(-.17, 0, .47), (-.25, 0, .485), (-.305, 0, .42), (-.325, 0, .30)], [.045, .060, .076, .080], 'fur_mane', 8, 5))
    c.add('tail2', tube([(-.318, 0, .33), (-.33, 0, .24), (-.365, 0, .15), (-.47, 0, .07)], [(.080, .082), (.082, .092), (.062, .070), (0, 0)], 'fur_mane', 8, 6), spike((-.31, .035, .27), (-.33, .07, .06), .055, 'fur_mane2', 6, n=4), spike((-.33, -.045, .29), (-.41, -.06, .10), .055, 'fur_mane2', 6, n=4))
    return c
