"""Clog Hopper: one big wooden shoe with painted tulips, a sock as upholstery and a little windmill on the heel (node 'key', it turns)."""
from kparts import *

WO, RE, GR, WI = 'wood_d2a05c', 'paint_b8352c', 'paint_4f7f46', 'paint_f3ecdc'


def make():
    k = Kart('clog', -.26, .52, front=(.58, .605, .255, .21), back=(-.62, .60, .28, .23), wheel_node=False); S = k.S; b = lambda *p: k.add('body', *p)
    f = minus(join(.16, ell((-.42, 0, .52), (.50, .395, .285)), ell((.18, 0, .49), (.58, .365, .265)), cap((.55, 0, .47), (.90, 0, .58), .185, .085), cap((.88, 0, .58), (1.0, 0, .74), .080, .035)), half((0, 0, .29), (0, 0, 1)), k=.05); cx, rx, ry = -.22, .395, .315; hole = opening(cx, rx, ry, .60)
    toe = lambda P: P[..., 0] - .50 - 1.1 * P[..., 1] ** 2 + .12 * (P[..., 2] - .6)
    b(shell(f, paint(lambda P: -hole(P)), WO, 1150, .035, 56, [(RE, paint(lambda P: -toe(P))), (WI, paint(lambda P: .085 - toe(P)), (RE,)), ('wood_d2a05d', paint(lambda P: .115 - toe(P)), (WI,)), ('wood_8a5a30', paint(lambda P: P[..., 2] - .335))], sym=True, sharp=70).tint('8a5a28', lambda V: .45 * ramp(V[:, 2], .40, .30)).tint('f0cf94', lambda V: .35 * ramp(V[:, 2], .62, .78)))
    for z, m in ((.665, 'paint_3f6fa8'), (.648, WI)): b(strap(f, [(-.88, 0, z), (-.70, .30, z), (-.30, .40, z), (.10, .36, z), (.24, .33, z)], .012, m, .003, 14, sink=.004), strap(f, [(-.88, 0, z), (-.70, -.30, z), (-.30, -.40, z), (.10, -.36, z), (.24, -.33, z)][::-1], .012, m, .003, 14, sink=.004))
    # ---- tulips on the toe and on both sides
    def tulip(o, up, s, m, lean=0):
        p, d = on(f, o, .003); u, v, _ = frame(d, up); g = lambda x, y: on(f, p + (u * x + v * y) * s, .004); out = []
        P = [g(x, y)[0] for x, y in ((-.5, .25), (-.42, .95), (-.2, .62), (0, 1.02), (.2, .62), (.42, .95), (.5, .25), (.25, -.05), (-.25, -.05))]; c0 = g(0, .35)[0] + d * .012; q = Part(P + [c0], [(9, i, (i + 1) % 9) for i in range(9)], m, 80); w = np.cross(q.V[0] - c0, q.V[1] - c0)
        if w @ d < 0: q.F = [t[::-1] for t in q.F]
        out.append(q); a, b_ = g(0, -.05)[0], g(lean, -1.1)[0]; out.append(stitch(b_, a, d, .06 * s, GR, .10 * s))
        for t in (-1, 1): e0, e1 = g(lean * .8, -1.0)[0], g(t * .62, -.15)[0]; out.append(stitch(e0, e1, d, .11 * s, GR, .09 * s))
        return group(*out)
    b(tulip((.40, 0, .80), (-1, 0, 0), .105, RE), tulip((.43, .17, .74), (-1, .3, 0), .080, 'paint_e0a02c', .1), tulip((.43, -.17, .74), (-1, -.3, 0), .080, 'paint_e0a02c', -.1))
    for y in (1, -1): b(tulip((-.10, y * .42, .565), (0, 0, 1), .105, RE), tulip((-.29, y * .42, .555), (0, 0, 1), .080, 'paint_3f6fa8', .1), tulip((.09, y * .42, .550), (0, 0, 1), .080, 'paint_e0a02c', -.1))
    # ---- the sock: a striped knitted roll round the opening
    R = rim_points(f, cx, rx, ry, 32); q = closed(R + A(0, 0, .012), .046, 'knit_ede0c8', 7); recolor(q, 7, lambda i, j: ('knit_ede0c8', 'knit_b8352c')[(i // 2) % 2]); b(q, tub(R, .34, 'knit_cdbd9c', .86, 'wood_8a5a30'), bench(S, 'knit_b8352c', .50, .20, -.28))
    # ---- leather strap over the instep, lanterns, wooden bumper, axles
    st = strap(f, [(.27, .38, .50), (.27, .30, .70), (.27, 0, .80), (.27, -.30, .70), (.27, -.38, .50)], .085, LEATHER, .014, 12); b(st, *[rivet(*on(f, (.27, y * .38, z), .014), .017) for y in (1, -1) for z in (.52, .60)], button(*on(f, (.27, 0, .80), .014), .040, BRASS, DARKBRASS, 10))
    for y in (1, -1): b(tube([(.66, y * .20, .56), (.68, y * .30, .60), (.70, y * .32, .66)], .015, DARKBRASS, 5, 3), lamp((.70, y * .32, .69), (1, y * .06, 0), .068, 'glow_ffe2a0', BRASS, 11), pipe([(-.66, y * .28, .40), (-.82, y * .30, .42), (-.93, y * .32, .50), (-1.0, y * .33, .60)], .044, BRASS, 7, (.3, .55), n=5), bulb((-.905, y * .17, .50), (-1, y * .2, 0), .036, 'glow_ff5a30', BRASS))
    b(vary(loft([[(x + .02, y, z - .045), (x + .035, y, z), (x + .02, y, z + .045), (x - .025, y, z + .045), (x - .025, y, z - .045)] for x, y, z in ((.86, -.52, .31), (.93, -.30, .30), (.95, 0, .295), (.93, .30, .30), (.86, .52, .31))], 'wood_8a5a30', sharp=35), 5), *[tile((.83, y * .16, .30), (.10, .022, .022), DARKWOOD) for y in (1, -1)])
    for x in (.58, -.62): b(tile((x, 0, .29), (.05, .34, .03), DARKWOOD))
    # ---- windmill on the heel
    z = .93; b(tube([(-.80, 0, .66), (-.86, 0, .80), (-.86, 0, z)], [.030, .024, .022], 'wood_8a5a30', 6, 4), cyl((-.83, 0, z), (-.93, 0, z), .028, 'wood_8a5a30', seg=7)); k.joint('key', 'body', -.93, 0, z); c = A(-.935, 0, z); k.add('key', lathe([(.036, 0), (.030, .02), (0, .032)], c, (-1, 0, 0), BRASS, 8, 60))
    for i in range(4):
        a = math.pi / 2 * i + .35; d = A(0, math.cos(a), math.sin(a)); s = A(0, -math.sin(a), math.cos(a)); k.add('key', tube([c, c + d * .235], [(.010, .010)] * 2, 'wood_6b4226', 4, ends='ff')); o = [c + d * .06 - A(.008, 0, 0), c + d * .235 - A(.008, 0, 0), c + d * .235 + s * .085 + A(.014, 0, 0), c + d * .06 + s * .070 + A(.014, 0, 0)]
        for t in (1, -1): q = Part([p + A(-.004 * t, 0, 0) for p in o], [(0, 1, 2, 3)], RE if i % 2 else WI, 30); fix_front(q, (-t, 0, 0)); k.add('key', q)
    k.pipes((-1.01, .33, .62), (-1.01, -.33, .62)); k.steering('wood_8a5a30', BRASS, BRASS, 4); k.flag((-.70, -.26, .66), .60, 'wood_8a5a30', r=.013, knob='wood_b8352c')
    k.wheels(lambda r, w, front: spoked(r, w, 'wood_b5803c', 'wood_c8965a', 'wood_8a5a30', 8, 17, .034, cap_=BRASS)); return k
