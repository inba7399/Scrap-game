"""Professor Hoot the owl: leather cap with goggles, small brass glasses, mustard knitted jumper with a rolled collar."""
from klib import *

B, BD, CR = 'fur_7a5236', 'fur_523423', 'fur_ecdcc0'
J, JD = 'knit_cf972a', 'knit_a87420'


def make():
    c = Model('owl'); c.joint('hips', None, 0, 0, 0); c.joint('legs', 'hips', 0, 0, 0); c.joint('torso', 'hips', 0, 0, .06); c.joint('head', 'torso', -.01, 0, .42)
    for s, y in (('L', 1), ('R', -1)): c.joint('arm' + s, 'torso', *side(SHO, y)); c.joint('hand' + s, 'arm' + s, *side(WRI, y)); c.joint('ear' + s, 'head', -.04, y * .20, .78)
    c.joint('tail1', 'hips', -.18, 0, .04)
    # ---- short feathered legs, orange feet with claws
    for y in (1, -1):
        h, k, a = A(-.02, y * .10, .0), A(.27, y * .145, .04), A(.44, y * .140, -.075); c.add('legs', tube([h, (h + k) / 2, k, (k + a) / 2], [.12, .12, .092, .045], CR, 9, 6), tube([(k + a) / 2, a, a + A(.05, 0, -.03)], [.036, .034, .040], 'leather_b8682a', 7))
        for q in (0,) if SIMPLE else (-1, 0, 1): e = a + A(.19 - .03 * abs(q), q * .070, -.045); m = a + A(.09, q * .035, -.022); c.add('legs', tube([a + A(.02, 0, -.02), m, e], [.032, .032, .026], 'leather_b8682a', 6, 4), tube([e, e + A(.055, q * .012, -.012)], [.020, .0], 'gloss_2a2220', 5, ends='oo'))
    # ---- belly and jumper
    body = join(.10, ell((-.01, 0, .06), (.222, .252, .18)), ell((-.0, 0, .20), (.225, .250, .19)), ell((-.02, 0, .33), (.170, .210, .12)))
    c.add('torso', blob(ell((-.01, 0, .02), (.205, .235, .16)), CR, 200, sym=True)); rib = Field(lambda P: body(P) - .018 - .006 * np.cos(np.arctan2(P[..., 1], P[..., 0]) * 12) * np.clip(1 - np.abs(P[..., 2] - .22) / .16, 0, 1), body.lo - .03, body.hi + .03)
    c.add('torso', shell(rib, paint(lambda P: .045 + .085 * ramp(-P[..., 0], .08, .20) - P[..., 2]), J, 560, .04, sym=True).tint('8a5a14', lambda V: .35 * np.clip(np.cos(np.arctan2(V[:, 1], V[:, 0]) * 12 + math.pi), 0, 1) * np.clip(1 - np.abs(V[:, 2] - .22) / .18, 0, 1)))
    hem = lambda z, r, m, th: tube([body.grow(.014).onto(A(math.cos(a) * .25, math.sin(a) * .27, z + .085 * float(ramp(-.25 * math.cos(a), .08, .20)))[None], 6)[0] for a in np.linspace(0, 2 * math.pi, 31)], [(th, .034)] * 31, m, 6, up=(0, 0, 1), ends='oo')
    p = hem(.040, 0, J, .026); c.add('torso', recolor(p, 6, lambda i, j: J if i % 2 else JD))
    col = scarf_ring(.425, .185, .20, -.010, (.056, .058), [J], 32, 7, 6, .0); c.add('torso', recolor(col, 7, lambda i, j: J if i % 2 else JD)); col2 = scarf_ring(.385, .180, .20, -.006, (.045, .040), [JD], 20, 6, 8, .0); c.add('torso', col2)
    # belly feathers under the hem, in rows
    for r, (z, n) in enumerate(((-.035, 9),) if SIMPLE else ((-.035, 9), (-.10, 7))):
        for i in range(n): a = (i - (n - 1) / 2) * .36; p, d = on(ell((-.01, 0, .02), (.205, .235, .16)), (.25 * math.cos(a), .27 * math.sin(a), z + .05)); c.add('torso', spike(p, p + A(d[0] * .02, d[1] * .02, -.085), .036, CR if (i + r) % 2 else 'fur_d9c3a0', 5, .4, tuple(d), n=2))
    # ---- head: round, a heart-shaped pale face
    hd = join(.06, ell((-.03, 0, .630), (.205, .235, .195)), pair(ell((.075, .095, .625), (.110, .115, .125)))); disc = paint(lambda P: np.maximum(np.hypot((np.abs(P[..., 1]) - .095) / 1.02, (P[..., 2] - .620)) - .115, .04 - P[..., 0]))
    c.add('head', blob(hd, B, 620, [(CR, disc)], sym=True).tint('a87a52', lambda V: .5 * np.clip(np.sin(V[:, 2] * 90) * np.sin(V[:, 1] * 80), 0, 1) * (V[:, 0] > 0)))
    for y in (1, -1):
        e = A(.150, y * .092, .632); d = unit(A(.94, y * .22, .02)); c.add('head', lathe([(.075, -.02), (.080, .004), (.062, .018)], e - d * .012, d, BD, 12, 60), look_eye(e, .062, d, ball_='gloss_201612', iris='gloss_f0a51e', a=(58, 34), seg=12, hi=(.8, .6), big=.40))
        c.add('head', ring(e + d * .050 + A(0, y * .003, -.012), d, .072, .0095, BRASS, 16, 5), tube([e + d * .05 + A(-.01, y * .070, .0), A(.10, y * .222, .640), A(.0, y * .245, .635)], .008, BRASS, 4, 4), strap(hd, [(.205, y * .035, .715), (.19, y * .095, .755), (.14, y * .165, .745)], .040, BD, .016, 5))
        for i in range(5): a = math.radians(-75 + i * 30); p, dn = on(hd, (.14, y * (.095 + .115 * math.cos(a)), .62 + .115 * math.sin(a))); c.add('head', spike(p - dn * .01, p + dn * .012 + A(-.02, y * math.cos(a) * .055, math.sin(a) * .055), .026, BD if i % 2 else B, 4, .5, n=1))
    c.add('head', tube([(.200, -.022, .628), (.222, 0, .642), (.200, .022, .628)], .0085, BRASS, 4, 4), tube([(.165, 0, .640), (.215, 0, .610), (.225, 0, .555)], [(.030, .024), (.028, .026), (.0, .0)], 'gloss_4a3a2c', 7, 5, up=(1, 0, 0)))
    # ---- leather cap like the badger's, ear tufts at the sides
    cp = join(.05, hd.grow(.018), ell((-.045, 0, .660), (.212, .236, .185)))
    reg = paint(lambda P: np.maximum(P[..., 0] - np.interp(P[..., 2], [.36, .50, .58, .66, .74, .80], [.02, .015, .0, .03, .085, .13]), np.interp(np.abs(P[..., 1]) + np.maximum(0, P[..., 0] + .05) * 3, [0, .12, .2, .3], [.50, .49, .45, .43]) - P[..., 2]))
    c.add('head', shell(cp, reg, LEATHER, 520, .03, trim=(LEATHER2, .013, 54), sym=True).tint('3a2216', lambda P: .35 * ramp(P[:, 2], .62, .46)).tint('a8683f', lambda P: .30 * ramp(P[:, 2], .74, .86)))
    for y0 in (0, .115, -.115): c.add('head', strap(cp, [(.10, y0 * .9, .79), (.0, y0, .84), (-.14, y0 * 1.02, .80), (-.24, y0 * .95, .66), (-.24, y0 * .85, .55)], .026, LEATHER3, .007, 9))
    for y0 in (.018, -.018): c.add('head', stitches(cp, [(.08, y0, .81), (.0, y0, .84), (-.14, y0, .80), (-.24, y0, .66), (-.24, y0, .55)], 11, .028, .005))
    c.add('head', strap(cp, [(.03, .24, .60), (-.12, .22, .60), (-.25, 0, .605), (-.12, -.22, .60), (.03, -.24, .60)], .040, LEATHER2, .010, 12))
    for y in (1, -1):
        p, d = on(cp, (-.02, y * .25, .585)); c.add('head', lathe([(.050, -.01), (.050, .012), (.038, .020), (.012, .018), (0, .020)], p, d, BRASS, 10, 40), tube([(.0, y * .225, .47), (.02, y * .245, .425), (.02, y * .25, .375)], [(.026, .008), (.022, .008), (.018, .007)], LEATHER2, 5, up=(0, 1, 0), ends='ff'))
        for i, (q, l, m) in enumerate((((-.02, .20, .775), (-.05, .300, .885), B), ((-.05, .19, .775), (-.12, .275, .880), BD), ((.0, .205, .755), (-.0, .315, .820), 'fur_a47a50'), ((-.03, .21, .745), (-.06, .325, .785), B))): c.add('head', spike(side(q, y), side(l, y), .044, m, 5, .5, (1, 0, 0), n=2))
    c.add('head', goggles(cp, (.140, .082, .785), (.86, .30, .40), .057, [(.12, .15, .785), (.0, .222, .735), (-.13, .20, .70), (-.26, 0, .69), (-.13, -.20, .70), (.0, -.222, .735), (.12, -.15, .785)]))
    # ---- arms: knitted sleeves, wing feathers as fingers
    for s, y in (('L', 1), ('R', -1)):
        c.add('arm' + s, arm(y, J, (.098, .092, .074), end=.05), recolor(cuff(y, .066, J, .022, .06, 14, 6), 6, lambda i, j: J if i % 2 else JD), paw(y, B, r=.050, fingers=4, fat=.024, long=1.1, spread=.030, tris=190).tint('523423', lambda V: .7 * ramp(V[:, 0], .42, .46)))
        for i in range(4): p = side(GRIP, y) + A(-.045, y * .020, -.045 + i * .028); c.add('arm' + s, spike(p, p + A(-.05 - .015 * i, y * .105, -.055 + .035 * i), .032, (BD, B)[i % 2], 4, .45, (1, 0, 0), n=2))
    for i, (y, l) in enumerate(((0, .30), (.045, .27), (-.045, .27), (.085, .22), (-.085, .22))): c.add('tail1', feather((-.17, y, .075 - abs(y) * .2), 22, 58, l, .050, BD if i % 2 else B, y * .5, .012, 5, 5))
    c.grow(1.13, 'head'); return c
