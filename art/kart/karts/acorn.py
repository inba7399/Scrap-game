"""Acorn Arrow: a barrel of teal boards with an acorn as its nose and a big wind-up key at the back."""
from kparts import *
import things

TE, TED, OR = 'paint_2c8f8a', 'paint_1f6b68', 'paint_c9642c'


def make():
    k = Kart('acorn', -.24, .52, front=(.60, .605, .26, .21), back=(-.62, .595, .29, .24), wheel_node=False); S = k.S; b = lambda *p: k.add('body', *p)
    hw = lambda x: np.interp(x, [-.86, -.60, -.20, .20, .42], [.27, .345, .385, .375, .345]); hh = lambda x: np.interp(x, [-.86, -.60, -.20, .20, .42], [.215, .27, .295, .29, .27]); zc = .515; at = oval(hw, hh, zc, .92); f = tubefield(hw, hh, zc, .92, -.86, .42)
    n = 12; se = [(i / n - .5 / n, (i + 1) / n - .5 / n) for i in range(n)]; op = [q for q in se if abs(sum(q) / 2 - .5) < .11]; full = [q for q in se if q not in op]
    low = [q for q in full if min(abs(sum(q) / 2), abs(1 - sum(q) / 2)) < .05]; full = [q for q in full if q not in low]
    b(planks(at, [-.86, -.60, -.20, .20, .42], full, [TE, 'paint_2f9791', TE, 'paint_27827e'], seed=11, amt=.22), planks(at, [-.86, .42], low, WALNUT, ends=False), planks(at, [-.86, -.70, -.535], op, TE, seed=4), planks(at, [.15, .28, .42], op, 'paint_2f9791', seed=9)); b(lining(at, [-.84, -.2, .41], .24, 1.76, 'aged_16302e').tf(lambda V: V) if False else front_plate(at, -.84, -1, TED, .03, 17, 0, 1, .95))
    # ---- worn boards, sewn felt, brass nails
    b(sewn(f, (-.02, .40, .58), .17, .13, 'felt_c9642c', 6, 1, (4, 3)), sewn(f, (-.42, -.38, .52), .16, .15, 'felt_d9a326', -8, 2, (3, 3)), sewn(f, (.24, -.38, .60), .12, .10, 'felt_c9642c', 10, 3))
    for x in (-.56, .17):
        b(band(at, x, .036, BRASS, .19 if x < 0 else .19, .36), band(at, x, .036, BRASS, .64, .81))
        for s in (.22, .28, .34, .66, .72, .78): p, d = on(f, at(x, s), .012); b(rivet(p, d, .013, DARKBRASS))
    # ---- cockpit: inside of dark leather, thick rolled edge
    xs = [-.535, -.45, -.30, -.10, .06, .15]; s0, s1 = op[0][0], op[-1][1]; E = [at(x, s0) for x in xs] + [at(.15, s) for s in np.linspace(s0, s1, 7)[1:-1]] + [at(x, s1) for x in xs[::-1]] + [at(-.535, s) for s in np.linspace(s1, s0, 7)[1:-1]]
    b(tub(E, .33, LEATHER2, .94, WALNUT), tube(even(E, 34), .030, 'leather_5a3420', 6, up=(0, 0, 1), ends='oo')); b(bench(S, 'leather_8a4a2a', .50, .20))
    # ---- the acorn: cup with scales, polished nut with a pale base and a tip
    c, X = A(0, 0, zc), (1, 0, 0); b(lathe([(.30, .36), (.365, .375), (.392, .43), (.385, .50), (.350, .555), (.30, .555)], c, X, 'wood_6b4226', 18, 45).scale((1, 1, .92), c))
    for j, (x, r) in enumerate(((.392, .374), (.446, .394), (.502, .388))):
        for i in range(16): a = 2 * math.pi * (i + .5 * (j % 2)) / 16; d = A(0, math.cos(a), math.sin(a)); t = A(0, -math.sin(a), math.cos(a)); p = d * r; w = .066; b(Part((c + np.array([p + A(x - .030, 0, 0) - d * .02, p + A(x + .010, 0, 0) - t * w - d * .004, p + A(x + .060, 0, 0) - d * .012, p + A(x + .010, 0, 0) + t * w - d * .004, p + A(x + .014, 0, 0) + d * .020]) - c) * A(1, 1, .92) + c, [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)], ('wood_7a4c2c', 'wood_8a5a34')[i % 2], 30))
    nut = lathe([(.30, .54), (.322, .56), (.332, .64), (.318, .74), (.268, .85), (.185, .93), (.085, .975), (.045, .985), (.034, 1.03), (.0, 1.05)], c, X, 'wood_c8702a', 20, 60).scale((1, 1, .95), c); b(nut.tint('8a4316', lambda V: .55 * ramp(V[:, 0], .84, 1.0)).tint('f0a85c', lambda V: .5 * ramp(V[:, 0], .62, .55)).tint('a4521c', lambda V: .30 * (np.sin(np.arctan2(V[:, 2] - zc, V[:, 1]) * 5) > .3)))
    # ---- axles, exhausts, key
    for x in (.60, -.62): b(tile((x, 0, .27), (.05, .30, .03), DARKWOOD))
    for y in (1, -1): b(pipe([(-.60, y * .20, .30), (-.80, y * .22, .31), (-.93, y * .235, .37), (-1.0, y * .24, .44)], .042, BRASS, 7, (.55,), n=5), bulb((-.875, y * .165, .56), (-1, 0, 0), .036, 'glow_ff5a30', BRASS), lamp((.36, y * .37, .70), (1, y * .05, 0), .062, 'glow_ffcf7a', BRASS, 10), tube([(.33, y * .30, .66), (.33, y * .37, .68)], .016, DARKBRASS, 5, ends='ff'))
    b(lathe([(.10, .84), (.10, .87), (.055, .885), (.055, .90)], (0, 0, zc + .02), (-1, 0, 0), BRASS, 10)); k.joint('key', 'body', -.90, 0, zc + .02); k.add('key', things.windkey((-.88, 0, zc + .02), .56))
    k.pipes((-1.01, .24, .45), (-1.01, -.24, .45)); k.steering('leather_51301f', BRASS); k.flag((-.66, .24, .70), .56)
    k.wheels(lambda r, w, front: spoked(r, w, OR, 'paint_b8562a', BRASS, 6, 16, .040)); return k
