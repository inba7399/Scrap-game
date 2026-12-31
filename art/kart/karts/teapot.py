"""Tea Express: a blue enamel teapot on wheels. Spout in front, handle behind, wooden spoon as bumper, saucers as hubs."""
from kparts import *

BL, BD, WH, GO = 'gloss_4a78a8', 'gloss_2c4a74', 'gloss_f3ecdc', 'metal_c9a24a'


def make():
    k = Kart('teapot', -.24, .52, front=(.60, .60, .26, .21), back=(-.62, .59, .30, .24)); S = k.S; b = lambda *p: k.add('body', *p)
    f = minus(join(.10, ell((-.10, 0, .555), (.72, .425, .325)), ell((-.10, 0, .44), (.60, .38, .20))), half((0, 0, .275), (0, 0, 1)), k=.05); cx, rx, ry = -.17, .375, .315; hole = opening(cx, rx, ry, .60)
    wave = lambda P: .012 * np.sin(np.arctan2(P[..., 1], P[..., 0] + .1) * 12); cream = paint(lambda P: np.maximum(P[..., 2] - .62 + wave(P), .44 - P[..., 2] - wave(P)))
    b(shell(f, paint(lambda P: -hole(P)), BL, 900, .03, 50, [(WH, cream), (BD, paint(lambda P: P[..., 2] - .335))], sym=True, sharp=70).tint('8fb4d4', lambda V: .35 * ramp(V[:, 2], .70, .86) * (V[:, 2] > .63)).tint('4a2e20', lambda V: .5 * ramp(V[:, 2], .33, .27)))
    # ---- painted flowers on the cream band
    for y in (1, -1):
        for x in (-.52, -.16, .22):
            p, d = on(f, (x, y * .45, .53), .003); u, v, _ = frame(d); C0 = ('paint_c23a34', 'paint_d9853a', 'paint_c23a34')[int((x + .6) * 3) % 3]
            for i in range(5): a = 2 * math.pi * i / 5 + .3; q, dn = on(f, p + (u * math.cos(a) + v * math.sin(a)) * .038, .004); b(lathe([(.024, 0), (0, .006)], q, dn, C0, 6, 80))
            b(lathe([(.018, 0), (0, .010)], p + d * .004, d, 'paint_e8b83a', 6, 80))
            for s in (-1, 1): q, dn = on(f, p + (u * .085 * s - v * .028), .003); t = unit(u * s + v * .5); b(stitch(q - t * .042, q + t * .042, dn, .020, 'paint_4f7f46', .007))
    # ---- cockpit
    R = rim_points(f, cx, rx, ry, 30); b(tub(R, .33, WH, .86, 'gloss_d9ceb8'), closed(R + A(0, 0, .004), .026, BD, 6), bench(S, 'leather_8a4634', .50, .18, -.28))
    # ---- spout and its collar
    b(tube([(.42, 0, .50), (.62, 0, .50), (.78, 0, .57), (.88, 0, .70), (.98, 0, .82)], [(.19, .17), (.145, .135), (.105, .10), (.078, .075), (.066, .064)], BL, 10, 9, ends='fo', sharp=60).tint('8fb4d4', lambda V: .3 * ramp(V[:, 2], .6, .85))); d = unit((.10, 0, .12)); b(lathe([(.060, -.03), (.078, .0), (.076, .025), (.052, .022, 'aged_1a1513'), (0, -.02)], (.985, 0, .826), d, BD, 10, 40), lathe([(.200, -.02), (.215, 0), (.190, .03)], (.50, 0, .50), (1, 0, .02), GO, 14, 50))
    # ---- handle behind, with a wrapped grip
    H = [(-.70, 0, .74), (-.86, 0, .86), (-1.01, 0, .80), (-1.04, 0, .62), (-.95, 0, .46), (-.76, 0, .40)]; q = curve(H, 14); b(tube(q, [(.050, .038)] * 15, BL, 7, up=(0, 1, 0))); b(tube(q[4:10], [(.060, .048)] * 6, LEATHER3, 7, up=(0, 1, 0), ends='ff', sharp=50))
    for i in range(4, 4 if SIMPLE else 10): b(ring(q[i], unit(q[min(i + 1, 14)] - q[i - 1]), .054, .010, LEATHER2, 8, 4))
    # ---- lid, laid open on the back
    c, n = A(-.655, 0, .835), unit((-.52, 0, .85)); 
    b(lathe([(0, -.012), (.215, -.012), (.232, .0), (.222, .016), (.16, .052, BL), (.09, .078), (.03, .088, GO), (.022, .105), (.042, .125), (.036, .155), (0, .168)], c, n, BD, 16, 50))
    # ---- wooden spoon as a bumper, small lamps, teaspoons along the sides, teabag label
    w = spoonshape((.90, -.56, .315), (.90, .60, .315), .085, .030, OAK, 7); b(vary(w, 3)); [b(tile((.80, y * .20, .315), (.10, .02, .02), DARKBRASS)) for y in (1, -1)]
    for y in (1, -1): b(lamp((.60, y * .30, .60), (1, y * .12, 0), .070, 'glow_ffe2a0', GO, 11), spoonshape((-.42, y * .435, .345), (.34, y * .435, .345), .050, .014, STEEL, 6)); b(pipe([(-.66, y * .22, .42), (-.80, y * .25, .43), (-.93, y * .29, .50), (-1.0, y * .30, .59)], .044, GO, 7, (.5,), n=5), bulb((-.80, y * .16, .56), (-1, y * .3, 0), .036, 'glow_ff5a30', GO))
    b(tube([(.10, .30, .81), (.16, .40, .74), (.17, .445, .66)], .007, 'rope_e8dcc0', 4, 4)); p, dn = on(f, (.17, .45, .60), .010); b(slab([(-.045, -.055), (.045, -.055), (.045, .035), (.02, .06), (-.02, .06), (-.045, .035)], .008, p, dn, 'paper_f3e8d0'), lathe([(.022, 0), (0, .004)], p, dn, 'paper_b8352c', 6, 80))
    for x in (.60, -.62): b(tile((x, 0, .285), (.05, .34, .03), 'aged_3a3432'))
    k.pipes((-1.01, .30, .61), (-1.01, -.30, .61)); k.steering('gloss_2c4a74', GO, GO); k.flag((-.62, -.24, .72), .60, GO)
    k.wheels(lambda r, w, front: disc_wheel(r, w, [(.98, .44, WH), (.86, .40, BL), (.76, .33, WH), (.46, .24, GO), (.42, .26, WH), (.34, .46, BD), (.26, .50, WH)], 17, .72)); return k
