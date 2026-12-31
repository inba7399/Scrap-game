"""Patch Wagon: a round old car of yellow boards, more patch than car, with a wooden grille."""
from kparts import *

Y1, Y2, Y3 = 'paint_d39a2c', 'paint_dba63c', 'paint_c78c22'


def make():
    k = Kart('patch', -.26, .52, front=(.62, .60, .255, .21), back=(-.62, .60, .28, .22)); S = k.S; b = lambda *p: k.add('body', *p)
    X = [-.94, -.84, -.62, -.30, .05, .40, .70, .90]; hw = lambda x: np.interp(x, X, [.24, .33, .385, .40, .395, .365, .325, .27]); hh = lambda x: np.interp(x, X, [.12, .19, .235, .245, .245, .225, .205, .17]); zc = lambda x: np.interp(x, X, [.50, .505, .51, .515, .515, .515, .505, .495]); at = oval(hw, hh, zc, .74); f = tubefield(hw, hh, zc, .74, -.94, .90)
    n = 14; se = [(i / n - .5 / n, (i + 1) / n - .5 / n) for i in range(n)]; mid = lambda q: sum(q) / 2; op = [q for q in se if abs(mid(q) - .5) < .11]; low = [q for q in se if min(mid(q), 1 - mid(q)) < .06 or mid(q) < .01]; full = [q for q in se if q not in op and q not in low]
    b(planks(at, [-.94, -.84, -.62, -.10, .40, .70, .90], full, [Y1, Y2, Y3], seed=21, amt=.20), planks(at, [-.94, .90], low, WALNUT, ends=False), planks(at, [-.94, -.84, -.62, -.555], op, [Y2, Y1], seed=31), planks(at, [.13, .40, .70, .90], op, [Y1, Y2, Y3], seed=41))
    b(front_plate(at, -.925, -1, 'paint_a8741c', .03, 17, 0, 1, .96), box((-.955, 0, .50), (.02, .15, .055), OAK, bev=.012), *[bulb((-.955, y * .20, .50), (-1, 0, 0), .036, 'glow_ff5a30', STEEL) for y in (1, -1)])
    # ---- grille: an oval of light wood with upright slats
    g = oval(lambda x: .235, lambda x: .145, .505, .74); E = [g(.925, s) for s in np.linspace(0, 1, 21)[:-1]]; b(front_plate(g, .915, 1, 'aged_2a1c14', .03, 17, 0, 1, .97), closed(even(E, 22)[:-1], .030, PINE, 6))
    for y in np.linspace(-.16, .16, 7): z = .125 * (1 - (abs(y) / .235) ** 2.7) ** .37; b(tile((.925, y, .505), (.012, .013, z), PINE))
    b(vary(loft([[(x + .02, y, z - .055), (x + .045, y, z - .035), (x + .045, y, z + .035), (x + .02, y, z + .055), (x - .03, y, z + .055), (x - .03, y, z - .055)] for x, y, z in ((.89, -.56, .315), (.955, -.38, .30), (.98, 0, .295), (.955, .38, .30), (.89, .56, .315))], OAK, sharp=35), 5))
    for y in (-.36, .36): b(rivet((1.005, y, .30), (1, 0, .0), .020, STEEL, 6))
    for y in (1, -1): b(lamp((.82, y * .245, .690), (1, y * .10, .05), .084, 'glow_ffe2a0', PINE, 12), cyl((.75, y * .235, .56), (.77, y * .24, .65), .034, OAK, seg=6))
    # ---- patches everywhere
    B1, B2, R1, G1, OG = 'felt_4a7690', 'cloth_5f8fa8', 'felt_b0402e', 'felt_6e8a44', 'cloth_c8662c'
    for p, w, h, m, r, s, c in (((.52, .13, .75), .24, .19, B1, 14, 1, (4, 3)), ((.32, -.12, .78), .20, .17, OG, -12, 2, (3, 3)), ((.62, -.16, .72), .15, .13, R1, 22, 3, (3, 2)), ((-.05, .42, .56), .24, .19, R1, 6, 4, (4, 3)), ((.28, .40, .47), .17, .15, B2, -10, 5, (3, 3)), ((-.42, .40, .60), .19, .17, G1, 12, 6, (3, 3)), ((-.02, -.42, .54), .22, .20, B1, -8, 7, (4, 3)), ((-.36, -.42, .60), .18, .15, OG, 14, 8, (3, 3)), ((.34, -.40, .56), .16, .15, G1, 4, 9, (3, 3)), ((-.76, .15, .74), .20, .17, B2, 10, 10, (3, 3)), ((-.78, -.12, .74), .17, .16, R1, -16, 11, (3, 3))): b(sewn(f, p, w, h, m, r, s, c, .012, (1, 0, 0) if p[2] > .7 else (0, 0, 1), 'cloth_f0dcae', .008, .034))
    # ---- cockpit
    xs = [-.555, -.40, -.20, 0., .13]; s0, s1 = op[0][0], op[-1][1]; E = [at(x, s0) for x in xs] + [at(.13, s) for s in np.linspace(s0, s1, 7)[1:-1]] + [at(x, s1) for x in xs[::-1]] + [at(-.555, s) for s in np.linspace(s1, s0, 7)[1:-1]]
    b(tub(E, .33, 'wood_7a5230', .94, WALNUT), tube(even(E, 34), .030, 'leather_7a4a2c', 6, up=(0, 0, 1), ends='oo'), bench(S, 'cloth_7f5a3a', .50, .20))
    # ---- running boards, two tin exhausts at the back
    for y in (1, -1): b(vary(box((.0, y * .43, .335), (.33, .075, .018), OAK, bev=.008), 7 + y)); b(pipe([(-.70, y * .22, .66), (-.80, y * .27, .76), (-.90, y * .31, .84), (-1.0, y * .335, .90)], .052, STEEL, 8, (.35,), n=4))
    for x in (.62, -.62): b(tile((x, 0, .28), (.05, .30, .03), DARKWOOD))
    k.pipes((-1.02, .34, .91), (-1.02, -.34, .91)); k.steering('wood_6b4226', OAK, STEEL); k.flag((-.86, .0, .66), .52, OAK, r=.013, knob='wood_b8352c')
    W2 = 'wood_b5702f'; k.wheels(lambda r, w, front: disc_wheel(r, w, [(.97, .42, W2), (.84, .42, W2), (.80, .28, 'wood_9a5a26'), (.40, .24, W2), (.36, .42, STEEL), (.22, .50, STEEL)], hub=None if SIMPLE else lambda i, w_: group(*[lathe([(i * .10, .26 * w_), (i * .10, .285 * w_), (0, .285 * w_)], (math.cos(a) * i * .60, 0, math.sin(a) * i * .60), (0, 1, 0), 'aged_3a2416', 6, 35) for a in np.arange(5) * 2 * math.pi / 5]))); return k
