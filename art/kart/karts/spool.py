"""Spool Racer: a sewing box on wheels. A reel of thread as the engine, a thimble nose, a safety pin bumper, a tomato pincushion behind the seat."""
from kparts import *

TH1, TH2 = 'rope_a23e78', 'rope_c25a92'; TAPE = 'cloth_e8c23c'; BOX = 'paint_e9dcc2'


def make():
    k = Kart('spool', -.24, .52, front=(.60, .605, .25, .20), back=(-.62, .595, .29, .24)); S = k.S; b = lambda *p: k.add('body', *p)
    # ---- chassis: a wooden ruler with marks along both edges
    b(vary(box((-.02, 0, .305), (.93, .30, .030), 'wood_e0b566', bev=.010), 1))
    for y in (1, -1):
        for i in range(11): x = -.44 + i * .085; b(Part([(x, y * .3005, .325), (x + .012, y * .3005, .325), (x + .012, y * .3005, .30 if i % 5 else .285), (x, y * .3005, .30 if i % 5 else .285)], [(0, 1, 2, 3)], 'paint_3a2a1e', 30)); fix_front(k.P['body'][-1], (0, y, 0))
    # ---- the reel lies across, wound with thread
    c, Y = A(.52, 0, .575), (0, 1, 0); prof = [(0, -.335), (.215, -.335), (.232, -.32), (.232, -.285), (.15, -.235), (.15, .235), (.232, .285), (.232, .32), (.215, .335), (0, .335)]; b(vary(lathe(prof, c, Y, 'wood_c8965a', 18, 35), 2)); n = 5 if SIMPLE else 11; w = [(.15, -.24)]
    for i in range(n): y0, y1 = -.235 + .47 * i / n, -.235 + .47 * (i + 1) / n; w += [(.196, y0 + .004, TH1 if i % 2 else TH2), (.212, (y0 + y1) / 2)]
    b(lathe(w + [(.196, .235), (.15, .24)], c, Y, TH1, 16, 89)); [b(lathe([(.075, 0), (.075, .010), (.045, .010, 'aged_2a1c14'), (0, -.0)], c + A(0, y * .335, 0), (0, y, 0), 'wood_8a5a30', 12)) for y in (1, -1)]
    b(tube([(.50, .10, .785), (.34, .16, .80), (.20, .30, .74), (.02, .385, .60), (-.12, .395, .50)], .012, TH2, 5, 10))
    # ---- thimble nose with a glowing mouth, dimples all round
    c, X = A(.78, 0, .485), (1, 0, 0); b(lathe([(.170, -.02), (.178, .0), (.165, .02), (.150, .12), (.132, .19), (.095, .235), (0, .25)], c, X, STEEL, 16, 50))
    for j, (x, r) in enumerate(((.055, .163), (.105, .155), (.155, .144))):
        for i in range(0, 12, 2 if SIMPLE else 1): a = 2 * math.pi * (i + .5 * (j % 2)) / 12; d = unit(A(.18, math.cos(a), math.sin(a))); b(lathe([(.017, -.002), (0, .004)], c + A(x, 0, 0) + A(0, math.cos(a), math.sin(a)) * r, d, 'aged_5a5e62', 5, 80))
    # ---- safety pin bumper
    P = [(.90, -.50, .33), (.95, -.25, .31), (.965, 0, .305), (.95, .25, .31), (.90, .50, .33)]; b(tube(P, .020, STEEL, 6, 8), tube([(p[0] - .005, p[1], p[2] - .085) for p in P], .020, STEEL, 6, 8), ring((.885, .545, .288), (1, -.4, 0), .045, .018, STEEL, 10, 5)); b(box((.892, -.52, .288), (.038, .055, .075), BRASS, (0, 0, 12), .025)); [b(tile((.86, y * .16, .30), (.08, .02, .02), DARKWOOD)) for y in (1, -1)]
    # ---- sewing box: pale painted sides, finger joints, brass corners, measuring tape with marks
    out = [(-.56, .325), (.24, .325), (.24, .73), (.10, .70), (-.10, .655), (-.32, .665), (-.46, .72), (-.56, .74)]
    for y in (1, -1):
        b(panel(out, y * .375, .04, BOX), rail([(.235, y * .357, .738), (.10, y * .357, .708), (-.10, y * .357, .663), (-.32, y * .357, .673), (-.46, y * .357, .728), (-.555, y * .357, .748)], .024, 'cloth_a23e4a', 10, 6))
        b(tile((-.16, y * .379, .435), (.40, .008, .042), TAPE)); [b(tile((-.53 + i * .067, y * .388, .452 - (.008 if i % 3 == 0 else 0)), (.005, .003, .025 if i % 3 else .034), 'cloth_2c241f')) for i in range(0, 12, 2 if SIMPLE else 1)]
        b(button((.13, y * .378, .60), (0, y, 0), .055, 'gloss_2fa39a', seg=12, th=.024), button((-.02, y * .378, .56), (0, y, 0), .042, 'gloss_d9a326', seg=11, th=.022), button((-.44, y * .378, .60), (0, y, 0), .050, 'gloss_b8352c', seg=12, th=.024)); b(*[rivet((x, y * .377, z), (0, y, 0), .012) for x, z in ((.21, .36), (-.53, .36), (.21, .69), (-.53, .70))])
    b(box((.235, 0, .56), (.022, .365, .235), 'wood_b98a54', bev=.012), box((.30, 0, .745), (.085, .24, .012), 'wood_c8965a', bev=.008)); b(gauge((.208, 0, .72), (-1, 0, .3), .055, 20, seg=10)); b(tile((-.16, 0, .345), (.39, .335, .012), 'felt_7a2e3e'), bench(S, 'felt_7f3f6a', .54, .20, -.28))
    # ---- tomato pincushion with pins
    tc = A(-.745, 0, .60); tom = Field(lambda P: ell(tc, (.235, .31, .225))(P) + .020 * np.exp(-(np.mod(np.arctan2(P[..., 1], P[..., 0] - tc[0]), math.pi / 4) - math.pi / 8) ** 2 / .02), tc - A(.25, .33, .24), tc + A(.25, .33, .24)); b(blob(tom, 'cloth_c2382c', 420).tint('7a1a18', lambda V: .5 * np.exp(-(np.mod(np.arctan2(V[:, 1], V[:, 0] - tc[0]), math.pi / 4) - math.pi / 8) ** 2 / .015)))
    b(*[spike(tc + A(0, 0, .19), tc + A(math.cos(a) * .15, math.sin(a) * .17, .20 - .02), .045, 'felt_4f7a3a', 4, .3, (0, 0, .045), n=3) for a in np.arange(5) * 2 * math.pi / 5 + .3])
    for d, m, l in (((-.9, .25, .35), 'gloss_f2ead8', .10), ((-.9, -.30, .15), 'gloss_2fa39a', .09), ((-.75, -.1, .75), 'gloss_d9a326', .11), ((-.85, .55, .05), 'gloss_3f6fa8', .09), ((-.7, -.65, .5), 'gloss_f2ead8', .08), ((-.95, .02, -.1), 'gloss_d86a9a', .08)): d = unit(d); p = tc + d * A(.225, .30, .215); b(cyl(p - d * .02, p + d * l, .008, STEEL, seg=4), ball(p + d * l, .030, m, 7, 5))
    # ---- needle cases as exhausts, a needle as mast
    for y in (1, -1): b(pipe([(-.52, y * .335, .42), (-.72, y * .345, .43), (-.90, y * .35, .50), (-.99, y * .355, .58)], .045, 'metal_b86b3a', 7, (.4,), n=5), bulb((-.945, y * .20, .36), (-1, 0, 0), .036, 'glow_ff5a30', BRASS), lamp((.735, y * .29, .40), (1, 0, 0), .055, 'glow_ffe2a0', BRASS, 10))
    k.pipes((-1.0, .355, .60), (-1.0, -.355, .60)); k.steering('wood_b5702f', STEEL, 'gloss_b8352c', 4); k.flag((-.62, -.30, .60), .72, STEEL, r=.011, knob=STEEL)
    def btn(m, m2): return lambda i, w: group(*[lathe([(i * .15, .31 * w), (0, .33 * w)] if SIMPLE else [(i * .13, .30 * w), (i * .13, .33 * w), (0, .33 * w)], (math.cos(a) * i * .30, 0, math.sin(a) * i * .30), (0, 1, 0), m2, 7, 35) for a in np.arange(4) * math.pi / 2 + math.pi / 4], stitch(A(-.21 * i, .33 * w, -.21 * i), A(.21 * i, .33 * w, .21 * i), (0, 1, 0), i * .06, 'cloth_f0dcae', .02), stitch(A(-.21 * i, .33 * w, .21 * i), A(.21 * i, .33 * w, -.21 * i), (0, 1, 0), i * .06, 'cloth_f0dcae', .02))
    fr, ba = ('gloss_2fa39a', 'gloss_17605b'), ('gloss_d9a326', 'gloss_80580c'); k.wheels(lambda r, w, front: (lambda q: disc_wheel(r, w, [(.98, .44, q[0]), (.84, .48, q[0]), (.74, .32, q[0]), (.60, .29, q[0])], hub=btn(*q)))(fr if front else ba)); return k
