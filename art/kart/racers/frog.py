"""Lily the frog: red and white striped helmet with goggles, white scarf, knitted green skin with darker spots, canvas shoes."""
from klib import *

G, GD, GL = 'knit_5f9132', 'knit_2f5c26', 'knit_b4c67c'
R, W, S = 'gloss_b5261f', 'gloss_f1e8d6', 'cloth_f1ece0'


def make():
    c = Model('frog'); c.joint('hips', None, 0, 0, 0); c.joint('legs', 'hips', 0, 0, 0); c.joint('torso', 'hips', 0, 0, .06); c.joint('head', 'torso', -.01, 0, .42)
    for s, y in (('L', 1), ('R', -1)): c.joint('arm' + s, 'torso', *side(SHO, y)); c.joint('hand' + s, 'arm' + s, *side(WRI, y)); c.joint('ear' + s, 'head', 0, y * .2, .70)
    c.joint('scarf1', 'torso', -.17, .08, .425); c.joint('scarf2', 'scarf1', -.36, .13, .39)
    # ---- legs, shoes with white caps and laces
    c.add('legs', legs(G, 'cloth_7a4c2e', sole='rubber_efe6d4', r=(.105, .088, .062), foot=(.120, .062, .062)))
    for y in (1, -1): c.add('legs', ball((.650, y * .148, -.110), (.038, .050, .040), 'rubber_efe6d4', 8, 5), *[stitch((.560 + i * .032, y * .148 - .028, -.040 - i * .014), (.560 + i * .032, y * .148 + .028, -.040 - i * .014), (.4, 0, 1), .009, 'cloth_f4eee0', .012) for i in range(3)])
    body = join(.10, ell((-.01, 0, .04), (.222, .248, .175)), ell((-.0, 0, .18), (.225, .245, .20)), ell((-.02, 0, .32), (.160, .200, .12)))
    c.add('torso', *[dot(body, p, r, GD, wob=.06) for p, r in (((-.2, .10, .27), .046), ((-.22, -.02, .19), .052), ((-.2, -.13, .27), .042), ((-.2, .15, .13), .042), ((-.2, -.13, .10), .050), ((-.23, .04, .07), .038), ((-.05, .24, .18), .042), ((-.05, -.24, .20), .046), ((-.18, 0, .33), .032), ((-.12, .22, .02), .040), ((.06, -.25, .09), .036), ((.08, .24, .10), .034))])
    c.add('torso', blob(body, G, 420, [(GL, paint(lambda P: np.maximum(np.hypot(P[..., 1] / .175, (P[..., 2] - .17) / .24) - 1, .03 - P[..., 0])))], sym=True))
    # ---- white scarf, knotted at the side, ends flying
    c.add('torso', scarf_ring(.425, .175, .190, -.010, (.046, .040), [S], 20, 6, 8, .14), scarf_ring(.392, .180, .198, .004, (.040, .034), ['cloth_ddd5c4'], 18, 6, 14, .12))
    c.add('torso', ball((.165, .10, .375), (.040, .046, .042), S, 8, 5), scarf_end([(.175, .10, .365), (.225, .115, .29), (.240, .12, .19)], .046, .013, [S], 4, 5, up=(1, .3, .1), fringe=3, fl=.03))
    c.add('scarf1', scarf_end([(-.14, .08, .43), (-.22, .10, .445), (-.30, .12, .42), (-.375, .132, .385)], .056, .014, [S], 4, 6, up=(.2, 0, 1), fringe=0)); c.add('scarf2', scarf_end([(-.355, .130, .395), (-.45, .15, .36), (-.55, .165, .355), (-.64, .175, .33)], .062, .014, [S], 5, 6, up=(.2, 0, 1), fringe=4, fl=.04, fm='cloth_ddd5c4'))
    # ---- head: wide, with a broad smile and eyes on top of the snout
    hd = join(.07, ell((-.02, 0, .600), (.205, .230, .165)), ell((.120, 0, .550), (.200, .190, .100)), pair(ell((.125, .112, .670), (.080, .074, .066))))
    lip = lambda P: .530 + .32 * np.clip(np.abs(P[..., 1]) - .02, 0, .3) ** 1.4 - .02 * np.clip(P[..., 0] - .2, 0, 1)
    c.add('head', blob(hd, G, 620, [(GL, paint(lambda P: np.maximum(P[..., 2] - lip(P), .0 - P[..., 0])))], sym=True), *[dot(hd, p, r, GD, 9) for p, r in (((.24, .0, .655), .022), ((.20, .19, .595), .026), ((.19, -.19, .59), .028), ((.13, .22, .62), .018), ((.265, .10, .610), .014), ((.265, -.10, .612), .016))])
    M = [(.02, .215, .600)] + [(.05 + .28 * math.cos(math.radians(a)), .185 * math.sin(math.radians(a)), 0) for a in (68, 45, 22, 0, -22, -45, -68)] + [(.02, -.215, .600)]; M = [(x, y, float(lip(A(x, y, 0)))) for x, y, z in M]; c.add('head', strap(hd, M, .013, 'knit_2c4a20', .004, 14, sink=.006))
    for y in (1, -1):
        c.add('head', look_eye((.168, y * .114, .678), .060, (.90, y * .36, .06), ball_='gloss_2a2412', iris='gloss_d0a42e', a=(56, 33), seg=12, hi=(.8, .6)), ring((.162, y * .114, .678), (.90, y * .36, .06), .059, .014, G, 14, 5).tint('2f5c26', .45), dot(hd, (.33, y * .036, .590), .010, 'knit_2c4a20', 7))
    # ---- helmet: open in front, white stripe, leather edge with rivets
    hl = join(.03, ell((-.045, 0, .680), (.248, .262, .230)), ell((-.050, 0, .545), (.225, .255, .150))); face = paint(lambda P: np.maximum(P[..., 0] - np.interp(P[..., 2], [.38, .48, .60, .72, .78, .84, .92], [.02, .03, .030, .055, .10, .15, .2]), .455 - .10 * np.clip(-P[..., 0], 0, .2) - P[..., 2]))
    c.add('head', shell(hl, face, R, 620, .035, trim=('leather_5a3420', .017, 56), sym=True, lined='cloth_5a3a2a', paint=[(W, paint(lambda P: np.maximum(np.abs(P[..., 1]) - .055, .50 - P[..., 2])))], sharp=50))
    for y in (1, -1): c.add('head', *[rivet(*on(hl, (x, y * .27, z)), .013, BRASS, 6) for x, z in ((.0, .50), (-.12, .47), (.02, .62))])
    c.add('head', goggles(hl, (.172, .080, .842), (.82, .28, .50), .057, [(.14, .15, .838), (.0, .245, .755), (-.15, .22, .70), (-.29, 0, .68), (-.15, -.22, .70), (.0, -.245, .755), (.14, -.15, .815)], w=.040))
    # ---- arms with spots and long round fingers
    for s, y in (('L', 1), ('R', -1)):
        f = join(.03, cap(side(SHO, y), side(ELB, y), .083, .076), cap(side(ELB, y), side(WRI, y), .076, .056)); c.add('arm' + s, arm(y, G, (.080, .072, .052)), *[dot(f, side(p, y), r, GD, 9, .003) for p, r in (((.03, .34, .32), .036), ((.12, .40, .25), .030), ((.09, .28, .33), .024), ((.24, .30, .30), .023), ((-.02, .30, .25), .026))])
        c.add('arm' + s, paw(y, G, r=.048, fingers=3, fat=.025, long=1.25, spread=.040, tris=190), *[ball(side(GRIP, y) + UP_RIM * (i * .044) - A(-UP_RIM[2], 0, UP_RIM[0]) * .046 - A(0, y * .014, 0), .031, G, 7, 5) for i in (-1, 0, 1)])
    c.grow(1.07, 'head'); return c
