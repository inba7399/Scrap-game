"""Hazel the squirrel: green flat cap with goggles, tartan waistcoat, a big bushy tail that curls up behind."""
from klib import *

O, OD, W = 'fur_a9562a', 'fur_7a3c1e', 'fur_eeddc2'


def tartan(i, j):
    """Dark green ground with navy, red and yellow lines."""
    a, b = i % 6, j % 5
    if a == 5: return 'cloth_c9a23c' if b != 4 else 'cloth_e2c768'
    if b == 4: return 'cloth_a8362c'
    if a in (2, 3) and b in (1, 2): return 'cloth_2c3350'
    if a in (2, 3) or b in (1, 2): return 'cloth_3b4a52'
    return 'cloth_4d6a48'


def make():
    c = Model('squirrel'); c.joint('hips', None, 0, 0, 0); c.joint('legs', 'hips', 0, 0, 0); c.joint('torso', 'hips', 0, 0, .06); c.joint('head', 'torso', -.01, 0, .41)
    for s, y in (('L', 1), ('R', -1)): c.joint('arm' + s, 'torso', *side(SHO, y)); c.joint('hand' + s, 'arm' + s, *side(WRI, y)); c.joint('ear' + s, 'head', -.075, y * .125, .77)
    c.joint('tail1', 'hips', -.17, 0, .04); c.joint('tail2', 'tail1', -.36, 0, .40)
    c.add('legs', legs(O, LEATHER, r=(.115, .10, .072)))
    body = join(.10, ell((-.01, 0, .05), (.225, .250, .18)), ell((.0, 0, .18), (.210, .230, .19)), ell((-.02, 0, .32), (.155, .195, .12)))
    c.add('torso', blob(body, O, 360, [(W, paint(lambda P: np.maximum(np.abs(P[..., 1]) - np.interp(P[..., 2], [-.1, .05, .2, .4], [.13, .14, .10, .10]), .02 - P[..., 0])))], sym=True))
    # ---- waistcoat in real checks: open V in front, two points below, buttons
    w = body.grow(.020); ang = list(np.linspace(4, 356, 41)); lo = lambda a: .085 - .055 * max(0, 1 - abs(min(a, 360 - a) - 14) / 14); hi = lambda a: np.interp(min(a, 360 - a), [4, 20, 40, 70, 90, 115, 180], [.245, .33, .395, .38, .335, .385, .40])
    c.add('torso', around(w, ang, lo, hi, 9, tartan, .03, sharp=60)); o = w.grow(.004)
    E1 = [w.onto(A(.3 * math.cos(math.radians(a)), .3 * math.sin(math.radians(a)), hi(a))[None], 5)[0] for a in ang]; c.add('torso', tube(even(E1, 30, False), .011, 'cloth_33413a', 5, ends='rr')); E2 = [w.onto(A(.3 * math.cos(math.radians(a)), .3 * math.sin(math.radians(a)), lo(a))[None], 5)[0] for a in ang]; c.add('torso', *[tube(even(E2, 26, False), .010, 'cloth_33413a', 4, ends='rr')] * (not SIMPLE))
    c.add('torso', *[button(*on(o, (.24, .012, z)), .018, BRASS, DARKBRASS, 7) for z in (.115, .165, .215)]); [c.add('torso', strap(o, [(.20, y * .08, .145), (.185, y * .125, .150), (.15, y * .165, .150)], .024, 'cloth_33413a', .008, 4)) for y in (1, -1)]
    for q, e, r in (((.15, .03, .36), (.235, .02, .30), .05), ((.15, -.03, .37), (.23, -.025, .33), .05), ((.13, 0, .39), (.235, 0, .345), .05)): c.add('torso', spike(q, e, r, W, 5, .7, n=2))
    # ---- head: small round snout, big eyes, cheeks
    hd = join(.08, ell((-.025, 0, .600), (.195, .215, .185)), pair(ell((.045, .105, .535), (.135, .112, .090))), cap((.12, 0, .555), (.215, 0, .550), .104, .072))
    c.add('head', blob(hd, O, 600, [(W, paint(lambda P: np.maximum(P[..., 2] - (.505 + .02 * np.sin(P[..., 1] * 60) + .20 * np.clip(P[..., 0] - .20, 0, .2)), .06 - P[..., 0]))), (W, paint(lambda P: np.maximum(np.hypot(P[..., 1] / .088, (P[..., 2] - .535) / .055) - 1, .16 - P[..., 0])))], sym=True).tint('8a4220', lambda V: .35 * ramp(V[:, 0], -.05, -.2)).tint('f0b080', lambda V: .4 * np.exp(-((np.abs(V[:, 1]) - .15) ** 2 + (V[:, 2] - .53) ** 2) / .0018) * (V[:, 0] > .05)))
    n = A(.284, 0, .585); c.add('head', ball(n, (.022, .032, .022), 'gloss_33201a', 8, 6), capcap(n, .022, (.5, .25, .8), 24, 'gloss_9a8078', 5, 1.12, rings=1))
    for y in (1, -1):
        c.add('head', strap(hd, [(.300, y * .003, .530), (.270, y * .032, .513), (.235, y * .062, .520)], .010, 'fur_4a2a1c', .003, 4, sink=.006), look_eye((.136, y * .108, .628), .060, (.84, y * .48, .08), iris='gloss_4a2a16', a=(50, 38)), ring((.136 - .004, y * .108, .628), (.84, y * .48, .08), .059, .011, 'fur_f0cfa4', 14, 5))
        c.add('ear' + 'LR'[y < 0], ear((-.075, y * .125, .765), (-.095, y * .190, .930), .070, .034, O, 'fur_e8bd94', (1, y * .35, 0), 7, '7a3418')); [c.add('ear' + 'LR'[y < 0], spike((-.093, y * .182, .900), (-.115 + dx, y * (.205 + dy), .975), .018, OD, 4, n=1)) for dx, dy in ((0, 0), (.035, .015))]
        c.add('head', spike(side((.0, .19, .53), y), side((-.08, .262, .485), y), .050, O, 5, .7, n=2), spike(side((-.04, .18, .49), y), side((-.12, .235, .435), y), .046, OD, 5, .7, n=2))
        for z0, z1 in ((.545, .560), (.530, .520)): c.add('head', tube([(.255, y * .055, z0), (.235, y * .165, z1 + .012), (.21, y * .25, z1)], [.0045, .004, .0025], 'gloss_4a3428', 3, 3, ends='oo'))
    for y in () if SIMPLE else (1, -1): c.add('head', ball((.262, y * .013, .500), (.010, .012, .020), 'gloss_f6f0e2', 5, 4))
    # ---- flat cap in green cord: eight panels, button, peak
    N = 'cloth_33593a'; cap_ = join(.05, ell((-.045, 0, .765), (.205, .222, .085)), ell((-.085, 0, .745), (.195, .215, .080)))
    ribs = Field(lambda P: cap_(P) + .006 * np.exp(-(np.minimum(np.mod(np.arctan2(P[..., 1], P[..., 0] + .05), math.pi / 4), math.pi / 4 - np.mod(np.arctan2(P[..., 1], P[..., 0] + .05), math.pi / 4)) * np.hypot(P[..., 1], P[..., 0] + .05) / .010) ** 2) * (P[..., 2] > .755), cap_.lo, cap_.hi)
    c.add('head', blob(ribs, N, 620, sym=True).tint('1c3522', lambda V: .4 * ramp(V[:, 2], .775, .70)).tint('5f8a58', lambda V: .30 * ramp(V[:, 2], .81, .85)), button((-.05, 0, .848), (0, 0, 1), .024, 'cloth_44704a', 'cloth_1c3522', 8), strap(hd.grow(.012), [(.17, 0, .735), (.10, .165, .72), (-.06, .215, .69), (-.20, .09, .67), (-.20, -.09, .67), (-.06, -.215, .69), (.10, -.165, .72)], .040, 'cloth_274530', .010, 18, closed=True))
    a = np.linspace(-62, 62, 9); up, dn = [], []
    for q in a: r = math.radians(q); up.append((.095 + .085 * math.cos(r), .175 * math.sin(r), .748)); dn.append((.115 + .165 * math.cos(r), .165 * math.sin(r), .712 + .012 * math.sin(r) ** 2))
    V = np.concatenate([up, dn, np.array(dn) - A(0, 0, .016), np.array(up) - A(0, 0, .022)]); k = 9; c.add('head', Part(V, [(i + r * k, i + 1 + r * k, i + 1 + ((r + 1) % 4) * k, i + ((r + 1) % 4) * k)[::-1] for i in range(8) for r in range(4)] + [(0, 9, 18, 27)[::-1], (8, 17, 26, 35)], 'cloth_2c4f33', 50))
    c.add('head', goggles(cap_, (.128, .076, .800), (.80, .26, .54), .054, [(.10, .13, .805), (.0, .20, .785), (-.14, .17, .765), (-.27, 0, .755), (-.14, -.17, .765), (.0, -.20, .785), (.10, -.13, .805)], w=.036))
    for s, y in (('L', 1), ('R', -1)): c.add('arm' + s, arm(y, O, (.085, .074, .054)), paw(y, OD, claws='quill_4a3024', tris=170)); c.add('arm' + s, spike(side((-.03, .22, .36), y), side((-.07, .31, .27), y), .05, O, 5, n=2))
    # ---- tail: thick, up behind the back, the tip rolled backwards; tufts give it a soft outline
    P1 = [(-.13, 0, .02), (-.22, 0, .06), (-.31, .0, .20), (-.36, 0, .40)]; P2 = [(-.355, 0, .37), (-.375, 0, .54), (-.42, 0, .70), (-.53, 0, .80), (-.65, 0, .77), (-.69, 0, .68)]
    def fluff(P, R, lo, hi):
        """A brush: a fat bent roll with rows of locks pressed into it, so the outline is ragged but soft."""
        q = curve(np.hstack([np.array(P), np.array(R)[:, None]]), 8); g = join(.05, *[cap(a[:3], b_[:3], a[3], b_[3]) for a, b_ in zip(q[:-1], q[1:])]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q[:, :3], axis=0), axis=1))]); mid = (q[:-1, :3] + q[1:, :3]) / 2
        def fn(X):
            d = np.linalg.norm(X[..., None, :] - mid, axis=-1); w = np.exp(-d * 30); u = (w * (s[:-1] + s[1:]) / 2).sum(-1) / w.sum(-1); a = np.arctan2(X[..., 1], (X - (w[..., None] * mid).sum(-2) / w.sum(-1)[..., None])[..., 0] + 1e-6); return g(X) - .034 * np.abs(np.sin(a * 2.5 + u * 5)) * (.45 + .55 * (1 - np.mod(u / .085 + .35 * np.sin(a * 5), 1)))
        return Field(fn, g.lo - .03, g.hi + .03)
    dark = lambda V: .55 * np.exp(-(V[:, 1] / .05) ** 2); c.add('tail1', blob(fluff(P1, (.055, .085, .110, .125), 0, 1), O, 260, res=34).tint('7a3c1e', dark)); c.add('tail2', blob(fluff(P2, (.125, .140, .145, .135, .105, .05), 0, 1), O, 620, res=44).tint('7a3c1e', lambda V: dark(V) * ramp(V[:, 2], .72, .5)).tint('dc9458', lambda V: .6 * ramp(V[:, 2] - V[:, 0] * .4, .80, 1.05)))
    for p, d, w in (((-.68, 0, .68), (-.05, .0, -.13), .05), ((-.70, .05, .74), (-.10, .03, -.05), .045), ((-.70, -.05, .74), (-.10, -.03, -.05), .045), ((-.44, .10, .83), (.02, .05, .09), .045), ((-.44, -.10, .83), (.02, -.05, .09), .045), ((-.56, .0, .92), (-.05, 0, .08), .045)): c.add('tail2', spike(A(p) - A(d) * .4, A(p) + A(d), w, 'fur_c87c44', 5, .8, n=2))
    c.grow(1.12, 'head'); return c
