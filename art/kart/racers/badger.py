"""Bramwell the badger: brown leather flying cap with brass goggles, red and yellow scarf, tweed dungarees with patches."""
from klib import *

F, FD, W, B = 'fur_57525a', 'fur_34303a', 'fur_f2ede2', 'fur_1f1b20'
TW, TWD = 'cloth_7a6850', 'cloth_56483a'


def make():
    c = Model('badger'); c.joint('hips', None, 0, 0, 0); c.joint('legs', 'hips', 0, 0, 0); c.joint('torso', 'hips', 0, 0, .06); c.joint('head', 'torso', -.01, 0, .43)
    for s, y in (('L', 1), ('R', -1)): c.joint('arm' + s, 'torso', *side(SHO, y)); c.joint('hand' + s, 'arm' + s, *side(WRI, y)); c.joint('ear' + s, 'head', -.03, y * .19, .80)
    c.joint('scarf1', 'torso', -.17, .10, .43); c.joint('scarf2', 'scarf1', -.36, .15, .37); c.joint('tail1', 'hips', -.19, 0, .06)
    # ---- dungarees and body
    body = join(.10, ell((-.015, 0, .03), (.215, .245, .17)), ell((.0, 0, .17), (.215, .235, .19)), ell((-.02, 0, .32), (.165, .205, .13)))
    c.add('legs', legs(TW, LEATHER, cuffs='cloth_8f7d62'))
    c.add('torso', blob(body, F, 300, sym=True))
    bib = paint(lambda P: P[..., 2] - np.where(P[..., 0] > 0, np.interp(np.abs(P[..., 1]), [0, .125, .15, .20, .3], [.345, .345, .235, .185, .17]), np.interp(np.abs(P[..., 1]), [0, .07, .10, .17, .3], [.335, .335, .29, .185, .17])))
    c.add('torso', shell(body.grow(.018), bib, TW, 420, .03, trim=(TWD, .009, 44), sym=True))
    o = body.grow(.022)
    for y in (1, -1):
        c.add('torso', strap(body.grow(.012), [(.19, y * .105, .31), (.13, y * .125, .385), (.0, y * .125, .425), (-.12, y * .085, .39), (-.185, y * .045, .31)], .046, TW, .014, 9), button(*on(o, (.20, y * .105, .312), .006), .021, BRASS, LEATHER2, 8))
    c.add('torso', sewn(o, (.22, .02, .24), .15, .10, TWD, 0, 2, (4, 3), nx=4), strap(o.grow(.006), [(.20, .10, .285), (.225, .02, .288), (.21, -.055, .285)], .016, 'cloth_9a8769', .006, 5), sewn(o, (.20, -.13, .10), .10, .10, 'cloth_4f6f86', 12, 3), sewn(o, (-.21, .10, .12), .11, .10, 'cloth_a5673a', 8, 5), sewn(o, (-.20, -.11, .17), .10, .11, 'cloth_63523f', -4, 6), sewn(o, (.17, .16, .05), .08, .09, 'cloth_a5673a', -14, 7, (2, 3)))
    c.add('torso', stitches(o, [(-.20, 0, .02), (-.235, 0, .15), (-.215, 0, .30)], 9))
    # ---- scarf: a thick roll, one end on the chest, the long one flies behind
    S = [RED, YEL]
    c.add('torso', scarf_ring(.425, .185, .20, -.012, (.062, .052), S, 24, 7), scarf_ring(.385, .195, .215, .005, (.052, .045), S[::-1], 20, 6, 14))
    c.add('torso', scarf_end([(.155, .135, .395), (.215, .145, .33), (.232, .15, .25), (.235, .152, .17)], .062, .020, S, 7, 6, up=(1, .3, .1), fringe=4, fl=.05))
    c.add('scarf1', ball((-.17, .10, .43), (.055, .06, .05), RED, 8, 5), scarf_end([(-.16, .10, .43), (-.23, .12, .435), (-.30, .14, .405), (-.375, .152, .365)], .062, .020, S, 5, 6, up=(.2, 0, 1), fringe=0))
    c.add('scarf2', scarf_end([(-.355, .150, .376), (-.44, .165, .335), (-.53, .175, .325), (-.62, .185, .30)], .070, .019, S[::-1], 6, 6, up=(.2, 0, 1), fringe=5, fl=.065))
    # ---- head: white wedge with two black bands
    hd = join(.08, ell((-.03, 0, .635), (.215, .232, .185)), pair(ell((.0, .12, .565), (.16, .125, .10))), cap((.12, 0, .575), (.300, 0, .540), .118, .070))
    band = trail(hd, [(.345, .036, .585), (.24, .072, .645), (.17, .108, .70), (.04, .17, .76), (-.12, .18, .74)], [.014, .036, .050, .060, .066], 18)
    rear = paint(lambda P: np.minimum(P[..., 0] + .055 + .012 * np.sin(P[..., 1] * 50), np.maximum(P[..., 2] - .505 + .30 * P[..., 0], P[..., 0] - .10)))
    c.add('head', blob(hd, W, 620, [(B, band), (F, rear)], sym=True).tint('c9b9a6', lambda P: .5 * ramp(P[:, 0], .2, .34) * ramp(P[:, 2], .60, .50)))
    n = A(.362, 0, .572); c.add('head', ball(n, (.034, .046, .034), 'gloss_151214', 9, 6), capcap(n, .036, (.5, .25, .8), 24, 'gloss_8d868a', 5, 1.05, rings=1))
    for y in (1, -1):
        c.add('head', strap(hd, [(.365, y * .003, .520), (.325, y * .045, .497), (.265, y * .085, .498), (.215, y * .125, .525)], .013, B, .003, 5, sink=.006), look_eye((.178, y * .094, .645), .044, (.86, y * .42, .10)))
        for p, q, r, m in (((.03, .205, .575), (-.05, .275, .525), .05, W), ((.05, .175, .52), (-.02, .245, .465), .046, W)): c.add('head', spike(side(p, y), side(q, y), r, m, 5, .7, n=2))
    # ---- flying cap
    top = lambda y: np.interp(np.abs(y), [0, .10, .16, .20, .3], [.752, .748, .715, .66, .60])
    front = lambda z: np.interp(z, [.36, .46, .54, .62, .70, .80], [.045, .04, .005, .02, .085, .13])
    reg = paint(lambda P: np.maximum(np.maximum(P[..., 0] - front(P[..., 2]), np.where(P[..., 0] > -.02, -1, -1.)), np.interp(np.abs(P[..., 1]) + np.maximum(0, P[..., 0] + .05) * 3, [0, .12, .2, .3], [.50, .49, .44, .42]) - P[..., 2]))
    cp = join(.05, hd.grow(.020), ell((-.045, 0, .665), (.215, .235, .185)))
    c.add('head', shell(cp, reg, LEATHER, 560, .03, trim=(LEATHER2, .013, 60), sym=True).tint('3a2216', lambda P: .35 * ramp(P[:, 2], .62, .46)).tint('a8683f', lambda P: .30 * ramp(P[:, 2], .74, .86)))
    for y0 in (0, .115, -.115): c.add('head', strap(cp, [(.10, y0 * .9, .79), (.0, y0, .84), (-.14, y0 * 1.02, .80), (-.24, y0 * .95, .66), (-.24, y0 * .85, .55)], .026, LEATHER3, .007, 11))
    for y0 in (.018, -.018): c.add('head', stitches(cp, [(.08, y0, .81), (.0, y0, .84), (-.14, y0, .80), (-.24, y0, .66), (-.24, y0, .55)], 13, .026, .005))
    c.add('head', strap(cp, [(.03, .24, .60), (-.12, .22, .60), (-.25, 0, .605), (-.12, -.22, .60), (.03, -.24, .60)], .040, LEATHER2, .010, 14))
    for y in (1, -1):
        p, d = on(cp, (-.02, y * .24, .585)); c.add('head', lathe([(.050, -.01), (.050, .012), (.040, .020), (.030, .014), (.012, .020), (0, .020)], p, d, BRASS, 10, 40)); c.add('head', tube([(.02, y * .205, .47), (.045, y * .225, .425), (.04, y * .235, .375)], [(.026, .008), (.022, .008), (.018, .007)], LEATHER2, 5, up=(0, 1, 0), ends='ff'))
        b = A(-.03, y * .205, .815); c.add('head', ball(b, (.040, .062, .062), F, 9, 6, (y * -30, 0, 0)), ball(b + A(.024, y * .004, .002), (.026, .040, .040), 'fur_d9cfc6', 8, 5, (y * -30, 0, 0)), ring(b - A(.004, y * .02, .042), (0, y * .5, 1), .050, .013, LEATHER2, 9, 5))
    c.add('head', goggles(cp, (.140, .082, .778), (.88, .30, .34), .058, [(.12, .15, .775), (.0, .222, .735), (-.13, .20, .70), (-.26, 0, .69), (-.13, -.20, .70), (.0, -.222, .735), (.12, -.15, .775)]))
    # ---- arms
    for s, y in (('L', 1), ('R', -1)):
        c.add('arm' + s, arm(y, F).tint('2c2830', lambda P: .75 * ramp(P[:, 0], .16, .36)), paw(y, 'fur_2c2830', claws='quill_cdbfae'))
        c.add('arm' + s, spike(side((-.03, .22, .36), y), side((-.07, .31, .27), y), .05, F, 5, n=2))
    # ---- tail
    c.add('tail1', tube([(-.17, 0, .05), (-.24, 0, .12), (-.30, 0, .25)], [.052, .062, .066], F, 8)); c.add('tail1', tube([(-.295, 0, .235), (-.33, 0, .34), (-.40, 0, .43), (-.47, 0, .47)], [.066, .064, .045, .0], F, 8, 6).tint('e6e0d6', lambda P: ramp(P[:, 2], .34, .40)))
    c.grow(1.13, 'head'); return c
