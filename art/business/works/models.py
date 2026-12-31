"""The six companies and the jail. 1 unit = a tenth of a board unit; at most 8.4 wide (x), 5.6 deep (z), 6.2 high.
A company always stands on the same space, and there the camera sees +z and one end: the engine shows its +x end, bus, airliner and boat their -x end, so that is where their noses are."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pieces'))
from kit import *

INKY, TYRE = 'paint:33292b', 'rubber:3a3438'


def side_window(x, y, w, h, z, mat=WINDOW, r=.12, t=.12, frame=None):
    """A pane on a flat side that looks to +z."""
    p = lambda a, b, k: plate([(q[0], q[2]) for q in rrect(a, b, min(r, a / 2, b / 2), 0, 1)], k, mat if k > t or not frame else frame).at(x, y, z)
    return p(w, h, t) if not frame else p(w + .16, h + .16, t) + p(w, h, t + .10)
def wheelz(r, w, hub=CHROME, seg=12):
    """Looks to +z, middle at the origin."""
    return lathe([(0, -w / 2), (r, -w / 2), (r, w * .3), (r * .84, w / 2), (r * .55, w / 2, hub), (r * .42, w * .72), (0, w * .8)], TYRE, seg, 50).at(pitch=90)


def railways():
    """A blunt electric engine, red with a cream band, on a piece of track. Nose to +x."""
    red, cream, dark, roof = 'gloss:d23b2e', 'gloss:fff0c9', 'paint:4a4146', 'paint:8d99a3'
    g = plate([(-4.1, 0), (4.1, 0), (3.75, .42), (-3.75, .42)], 3.5, 'stone:b9ab95', b=.10)
    for x in np.linspace(-3.4, 3.4, 6): g += box(.52, .26, 3.1, 'wood:8a5a36', 0).at(x, .36, 0)
    for z in (-.92, .92): g += box(8.0, .24, .24, STEEL, 0).at(0, .60, z)
    # body: slices along x, the nose leans back
    def slice_(x, h0, h1, w, r=.30):
        y = (h0 + h1) / 2; return [(x, y + a, b) for a, _, b in rrect(h1 - h0, w, r, 0, 2)]
    xs = [(-3.62, 1.30, 3.30, 2.30), (-3.45, 1.15, 3.75, 2.62), (-2.9, 1.10, 3.95, 2.70), (2.7, 1.10, 3.95, 2.70), (3.35, 1.12, 3.40, 2.62), (3.62, 1.15, 2.55, 2.50), (3.74, 1.30, 2.30, 2.20)]
    n = 12; R = [slice_(*q) for q in xs]
    band = lambda i, j: red
    g += loft(R, band, sharp=50)
    g += box(6.3, .42, 2.86, cream, .10).at(-.15, 1.78, 0) + box(6.6, .55, 2.2, dark, .10).at(-.05, .92, 0)
    g += box(5.2, .26, 1.9, roof, .10).at(-.3, 3.9, 0)
    for s in (1, -1):
        for x, w in ((-2.45, .62), (-1.35, .82), (-.25, .82), (.85, .82), (2.05, .78)): g += side_window(x, 2.92, w, .72, 1.36, WINDOW, .12, .10).at(yaw=0 if s > 0 else 180)
    # windscreen: two panes on the leaning nose
    for z in (-.60, .60): g += plate([(-.50, -.36), (.50, -.36), (.46, .36), (-.46, .36)], .14, WINDOW).at(pitch=-32).at(yaw=90).at(3.22, 3.36, z)
    for z in (-.74, .74): g += lathe([(.27, 0), (.27, .14), (.19, .16, LAMP), (0, .22)], CHROME, 10, 45).at(pitch=90).at(yaw=90).at(3.62, 2.02, z)
    g += box(.30, .55, 2.5, 'paint:fbc02d', .08).at(3.72, .92, 0)
    for x in (-2.35, -1.25, 1.25, 2.35):
        for s in (1, -1): g += (wheelz(.44, .30, 'metal:93a1ab', 10).at(x, 1.02 - .0, 1.02)).at(yaw=0 if s > 0 else 180)
    # the arm to the wire
    for z in (-.55, .55): g += tube([(-1.5, 4.12, z), (-.55, 4.72, z), (-1.35, 5.28, z)], .085, INKY, 5, sharp=30)
    return g + box(.26, .16, 2.3, INKY, 0).at(-1.35, 5.24, 0) + box(1.3, .14, 1.4, INKY, 0).at(-1.35, 4.10, 0)


def airways():
    """A plump airliner above a small cloud. Nose to -x."""
    white, blue, orange = 'gloss:fdfdfb', 'gloss:2f7fd0', 'gloss:f08a24'
    puffs = fjoin(.12, *[fell(c, r) for c, r in (((0, .80, -.1), (1.35, 1.05, 1.15)), ((-1.75, .55, .1), (1.05, .78, .95)), ((1.75, .60, -.1), (1.10, .85, 1.0)), ((-.85, .48, .95), (.95, .66, .80)), ((.95, .50, .95), (1.0, .70, .80)), ((-2.65, .30, .3), (.70, .46, .66)), ((2.75, .32, .2), (.75, .50, .72)), ((-.8, .45, -1.1), (.95, .6, .8)), ((1.1, .45, -1.1), (.95, .6, .8)))])
    g = blob(fminus(puffs, Field(lambda P: P[..., 1], *ANY), k=.05), 'cotton:f4fbff', 460, res=44)
    # fuselage along x
    prof = [(-3.95, .12, -.06), (-3.78, .44, -.04), (-3.48, .68, 0), (-2.98, .88, .03), (-2.5, .98, .05), (-1.6, 1.0, .05), (1.2, 1.0, .05), (2.2, .86, .14), (3.1, .56, .32), (3.8, .24, .48), (4.0, .08, .52)]; n = 16; R = []
    for x, r, dy in prof: a = np.arange(n) * TAU / n + math.pi / n; R.append([(x, dy + math.sin(q) * r, math.cos(q) * r) for q in a])
    body = loft(R, lambda i, j: blue if math.sin((j + 1) * TAU / n) < -.50 else 'gloss:33475e' if i == 2 and math.sin((j + 1) * TAU / n) > .30 else white, sharp=60)
    wing = lambda s: loft([[(x, y, z * s) for x, y in ((x0, .0), (x0 + .18, t), (x1 - .5, t * .8), (x1, 0), (x1 - .5, -t * .4), (x0 + .18, -t * .5))] for x0, x1, t, z in ((-1.35, 1.25, .17, .7), (.10, 1.45, .13, 2.35), (.62, 1.45, .09, 2.72))], lambda i, j: white if i == 0 else orange, sharp=45)
    p = body
    for s in (1, -1):
        w = wing(s); p += w.at(0, -.28, 0, pitch=-6 * s)
        p += loft([[(x, y, z * s) for x, y in ((x0, 0), ((x0 + x1) / 2, .09), (x1, 0), ((x0 + x1) / 2, -.09))] for x0, x1, z in ((2.75, 3.75, .2), (3.35, 3.95, 1.35))], blue, sharp=40).at(0, .45, 0)
        e = lathe([(0, 0), (.26, .0), (.36, .10), (.38, .55), (.24, 1.15), (0, 1.2)], blue, 10, 50); p += e.at(roll=-90).at(-.95, -.72, 1.5 * s)
        for i in range(6): x = -2.05 + i * .62; p += side_window(x * s, .34, .30, .32, .98, 'glass:3f6f9e', .10, .10).at(yaw=0 if s > 0 else 180)
    p += plate([(2.35, .75), (3.05, 2.35), (3.75, 2.35), (3.72, .5)], .20, blue, b=.05) + plate([(2.80, 1.72), (3.06, 2.36), (3.76, 2.36), (3.75, 1.72)], .26, orange)
    return g + p.at(.1, 2.98, .1, roll=-9)


def bus():
    """A red double-decker. Front to -x."""
    red, cream, dark = 'gloss:d8322a', 'paint:fff0c9', 'paint:4a4146'; L, W = 7.0, 2.9
    def deck(y0, y1, l, w, r=.42): return loft([[(x, y, z) for x, y, z in rrect(l - 2 * i, w - 2 * i, r, y, 2)] for y, i in ((y0, .10), (y0 + .12, 0), (y1 - .14, 0), (y1, .12))], red, sharp=50)
    g = deck(.55, 2.72, L, W) + deck(2.66, 5.0, L, W) + box(L + .10, .30, W + .10, cream, .08).at(0, 2.56, 0) + loft([rrect(L - .3, W - .3, .4, 4.96, 2), rrect(L - .9, W - .9, .3, 5.18, 2)], cream, sharp=30)
    z = W / 2
    for s in (1, -1):
        k = lambda q: q.at(yaw=0 if s > 0 else 180)
        for i in range(5): g += k(side_window(-2.56 + i * 1.28, 3.80, 1.04, .92, z, WINDOW, .14, .12))
        for i in range(4) if s < 0 else (1, 2, 3): g += k(side_window(-1.86 + i * 1.28, 1.86, 1.04, .84, z, WINDOW, .14, .12))
    g += side_window(-2.38, 1.52, 1.04, 1.66, z, dark, .12, .12)                                                     # the door
    for y, h in ((3.82, .96), (1.92, .92)): g += side_window(0, y, 2.2, h, L / 2, WINDOW, .18, .12).at(yaw=-90) + side_window(0, y, 1.9, h * .8, L / 2, WINDOW, .18, .12).at(yaw=90)
    g += side_window(0, 2.98, 1.5, .34, L / 2 + .02, 'glow:ffd75e', .08, .14).at(yaw=-90)
    for q in (-.95, .95): g += lathe([(.25, 0), (.25, .10), (.18, .13, LAMP), (0, .20)], CHROME, 10, 45).at(pitch=90).at(q, 1.02, L / 2 - .02).at(yaw=-90)
    g += box(W - .2, .24, .26, CHROME, .07).at(0, .52, L / 2 + .02).at(yaw=-90)
    for x in (-2.2, 2.15):
        for s in (1, -1): g += wheelz(.62, .42).at(x if s > 0 else -x, .62, z - .12).at(yaw=0 if s > 0 else 180)
        g += box(1.62, .84, W + .04, dark, 0).at(x, .5, 0)
    return g


def boat():
    """A white and blue motor boat jumping a wave. Bow to -x."""
    white, blue, wood, sea, foam = 'gloss:fdfaf2', 'gloss:2b6fc2', 'wood:b9793f', 'gloss:36a9c9', 'cotton:ffffff'
    f = fjoin(.30, fell((0, .05, 0), (3.95, .95, 2.35)), fell((-1.6, .55, -.1), (1.7, .70, 1.8)), fell((1.9, .40, .3), (1.5, .6, 1.7)))
    g = blob(fminus(f, Field(lambda P: P[..., 1], *ANY), k=.04), sea, 260, res=40)
    for x, z, a, b, y in ((-3.05, .85, .72, .42, .45), (-2.55, 1.35, .62, .36, .42), (-3.05, -.85, .72, .42, .45), (2.9, .55, .8, .4, .42), (2.9, -.55, .8, .4, .42), (-1.5, 1.70, .7, .34, .40), (.2, 1.95, .6, .28, .30)): g += ell(a, b, b * 1.1, foam, 9, 6).at(x, y, z)
    # hull: sections along x, pointed bow
    R = []; T = []
    for x, w, d, y in ((-3.75, .05, 1.35, .55), (-3.1, .62, 1.05, .22), (-2.1, 1.12, .80, .04), (-.8, 1.36, .66, 0), (1.0, 1.36, .62, 0), (2.7, 1.22, .62, 0)): R.append([(x, y + (.0 if w > .1 else .5), 0), (x, y + .42, w * .78), (x, 1.02 + d * .35, w), (x, 1.02 + d * .35 + .22, w * 1.06), (x, 1.02 + d * .35 + .22, -w * 1.06), (x, 1.02 + d * .35, -w), (x, y + .42, -w * .78)])
    h = loft(R, lambda i, j: blue if j in (0, 1, 5, 6) else white if j in (2, 4) else wood, sharp=42)
    h += box(1.9, .85, 1.75, white, .16).at(-.35, 1.38, 0) + box(2.35, .20, 2.05, blue, .09).at(-.15, 2.86, 0)
    for s in (1, -1):
        for x in (-1.05, .72): h += tube([(x, 2.15, .82 * s), (x + .06, 2.90, .82 * s)], .085, CHROME, 5)
    h += plate([(-.80, 0), (.80, 0), (.72, .62), (-.72, .62)], .12, WINDOW).at(pitch=-24).at(yaw=-90).at(-1.22, 2.20, 0)
    for s in (1, -1): h += side_window(-.35, 1.86, 1.1, .36, .88, WINDOW, .10, .12).at(yaw=0) if s > 0 else side_window(.35, 1.86, 1.1, .36, .88, WINDOW, .10, .12).at(yaw=180)
    h += box(.75, 1.05, .72, INKY, .14).at(2.95, .95, 0) + box(.72, .20, .74, 'gloss:d8322a', .07).at(2.95, 1.88, 0)
    h += tube([(1.9, 1.40, 0), (1.95, 3.55, 0)], .07, CHROME, 5) + plate([(0, 0), (1.05, -.32), (0, -.70)], .12, 'cloth:f08a24').at(1.98, 3.52, 0)
    h += ring(.40, .13, 'paint:f08a24', 12, 6).at(pitch=90).at(1.35, 1.50, 1.42)
    return g + h.at(0, .72, 0, roll=-7)


def electric():
    """A big glowing bulb on a small pylon."""
    steel, dark, base = 'paint:e9eef2', 'paint:b4c3cf', 'stone:e2d9c6'
    g = box(4.4, .34, 4.2, base, .10); b, t, y0, y1 = 1.55, .66, .34, 3.05; at = lambda q: (b + (t - b) * q, y0 + (y1 - y0) * q)
    for k in range(4):                                                    # legs and two rings, no lattice: from the camera's distance that is only a dark tangle
        (c, h1), (m, hm) = at(.68), at(.34)
        g += (rod((-b, y0, b), (-t, y1, t), .24, steel, 4, .20) + rod((-m, hm, m), (m, hm, m), .15, dark, 4) + rod((-c, h1, c), (c, h1, c), .14, dark, 4)).at(yaw=90 * k)
    # arms with insulators and lightning signs
    for s in (-1, 1): g += rod((t * .6 * s, 2.92, 0), (3.1 * s, 2.72, 0), .15, steel, 4, .10) + lathe([(0, 0), (.17, .04), (.22, .16), (.12, .24), (.20, .36), (.10, .46), (0, .48)], 'gloss:c65a3a', 8, 50).at(2.85 * s, 2.24, 0)
    g += box(1.7, .22, 1.7, dark, .06).at(0, 3.0, 0)
    g += lathe([(0, 0), (.50, 0), (.62, .10), (.56, .20), (.66, .30), (.58, .40), (.66, .50), (.60, .62), (.70, .68, 'glow:f79a1c'), (.86, 1.02), (1.10, 1.34, 'glow:ffbe2b'), (1.32, 1.72), (1.38, 2.05, 'glow:ffd84a'), (1.27, 2.50), (.96, 2.86), (.50, 3.06), (0, 3.12)], GOLD, 16, 50).at(0, 3.16, 0)
    g += drape(fell((0, 5.2, 0), (1.40, 1.12, 1.40)), [(0, 0)] + [(math.cos(q) * .24, math.sin(q) * .40) for q in np.arange(8) * TAU / 8], [(0, 1 + i, 1 + (i + 1) % 8) for i in range(8)], ['glow:fffbe6'] * 8, ((-.95, 5.75, .55), (-.9, .5, .45)), th=.05)
    z = [(-.10, 1.05), (.50, 1.05), (.22, .42), (.55, .42), (-.28, -.75), (-.02, .10), (-.42, .10)]
    return g + plate(z, .26, 'glow:ffa81f', b=.05).at(0, 0, 0, k=1.25).at(-.10, 1.36, 2.02).at(yaw=-45)


def water():
    """A blue tank on four legs, a brass tap and a drop."""
    tank, band, leg, base = 'gloss:55b4ea', 'gloss:f6f8f4', 'paint:c9573f', 'stone:cfc6b4'
    g = lathe([(0, 0), (2.45, 0), (2.45, .26), (2.3, .36), (0, .36)], base, 18, 45)
    for k in range(4): a = math.radians(45 + 90 * k); d = A(math.sin(a), 0, math.cos(a)); g += rod(d * 1.95 + A(0, .3, 0), d * 1.45 + A(0, 2.75, 0), .17, leg, 6, .15); e = A(math.cos(a), 0, -math.sin(a)); g += rod(d * 1.72 + A(0, 1.5, 0), e * 1.72 + A(0, 1.5, 0), .10, leg, 4)
    g += tube([(0, .3, 0), (0, 2.8, 0)], .24, STEEL, 8)
    g += lathe([(0, 2.45), (1.0, 2.55), (1.72, 2.85), (1.86, 3.05, band), (1.86, 3.28, tank), (1.86, 4.72, band), (1.86, 4.92), (2.0, 4.92, leg), (2.0, 5.06), (1.1, 5.52), (.34, 5.78), (.30, 5.92), (0, 6.0)], tank, 18, 40)
    tap = tube([(0, 0, 0), (0, 0, .75), (0, -.10, 1.05), (0, -.45, 1.15)], .20, BRASS, 8, 7, 'ff', sharp=60) + lathe([(.20, 0), (.28, .02), (.28, .14), (.16, .18), (0, .18)], BRASS, 8, 45).at(0, -.62, 1.15) + tube([(0, .1, .55), (0, .50, .55)], .09, BRASS, 6) + box(.80, .16, .18, 'gloss:d8322a', .06).at(0, .46, .55)
    tap = tap.at(k=1.15); g += tap.at(0, 2.92, 1.70).at(yaw=0)
    drop = lathe([(0, 0), (.24, .06), (.38, .26), (.36, .48), (.18, .80), (0, 1.12)], 'gloss:7fd3f2', 10, 60); g += drop.at(0, .62, 3.02 - .0)
    return g + lathe([(0, .0), (.75, .0), (.70, .10), (0, .12)], 'gloss:7fd3f2', 12, 50).at(0, .0, 3.0).at(k=(1, 1, .92))


def jail():
    """The back of a cell with one big barred window and two short side walls, open in front and above. It is seen straight from +z. Its middle is x = 0.9, the prisoners stand in front of it at 1.5;
    the lower left stays free for the word on the board, and it is low so that it does not hide the writing of the Rest House behind it."""
    stone, coping, dark, iron = 'paint:fdf1d8', 'paint:93abc2', 'paint:2a2833', 'metal:dfe6ec'; g = box(6.6, 2.75, .8, stone, .08).at(0, 0, -1.2)
    g += box(4.1, .75, .92, stone, .08).at(0, 2.6, -1.2) + box(4.4, .26, 1.14, coping, .08).at(0, 3.3, -1.2)
    for k in (-1, 1):
        g += box(1.3, .24, 1.04, coping, .08).at(k * 2.55, 2.70, -1.2)
        g += box(.95, 3.1, .95, stone, .10).at(k * 3.4, 0, -1.2) + box(1.18, .22, 1.18, coping, .07).at(k * 3.4, 3.05, -1.2) + lathe([(.62, 0), (0, .50)], coping, 4, 20, turn=45).at(k * 3.4, 3.26, -1.2)
        d = 2.5 if k > 0 else 1.7; g += box(.60, 1.45, d, stone, .08).at(k * 3.4, 0, -.75 + d / 2) + box(.80, .22, d + .08, coping, .07).at(k * 3.4, 1.40, -.75 + d / 2)
    # a dark arched opening with a stone rim and iron bars
    w, h = 3.0, 2.72; a = [math.radians(q) for q in np.linspace(0, 180, 9 if not LESS[0] else 5)]; o = lambda e: [(-w / 2 - e, 0), (w / 2 + e, 0)] + [(math.cos(q) * (w / 2 + e), h - w * .3 + math.sin(q) * (w * .3 + e)) for q in a]
    g += plate(o(.24), .16, coping).at(0, .12, -.74) + plate(o(0), .12, dark).at(0, .12, -.68) + box(w + .7, .20, .46, coping, .06).at(0, 0, -.62) + box(w, .20, .18, iron, 0).at(0, 1.42, -.52)
    for i in range(5): u = (i - 2) * w / 5; top = h - w * .3 + w * .3 * math.sqrt(1 - (2 * u / w) ** 2); g += rod((u, .15, -.52), (u, .12 + top, -.52), .125, iron, 6)
    # the iron ball and its chain
    g += ell(.56, .56, .56, 'gloss:3a3d46', 12, 8).at(2.55, .54, .50)
    for i, (x, z) in enumerate(((1.90, .95), (1.48, 1.20), (1.04, 1.30))): g += ring(.23, .075, 'metal:7b8592', 8, 5).at(x, .10 + .10 * (i % 2), z, yaw=20 * i, pitch=35 * (i % 2))
    return g.at(.9, 0, 0, k=(.88, .90, .9))


MODELS = dict(railways=railways, airways=airways, bus=bus, boat=boat, electric=electric, water=water, jail=jail)
