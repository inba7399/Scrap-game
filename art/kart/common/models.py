"""Things that stand around in every room. 1 unit is about 6 mm of the real house: a pencil is 30 long, a cup 15 wide."""
from .kit import *

WOOL = dict(blue='7d8ba0', gold='c69a4a', white='e6dfd0', brown='8a5a3c', pink='d58aa0', orange='d8863a', teal='4aa3a8', plum='8a7396', tan='c9a184', olive='8f8b50', red='b5473c', grey='8c8a88')
FELT3 = ['felt:b8352c', 'felt:ede0c8', 'felt:d9a326', 'felt:5d7f3a', 'felt:c86a3a', 'felt:2fa39a']


def critter(col, ears_='round', seed=0, up=0., fine=False, dark=None):
    """A small woollen animal, sitting, looking to +z; about 1.4 high. up: 0 arms down .. 1 waving. fine=False: about 150 triangles, for crowds."""
    m, r = f'knit:{col}', np.random.RandomState(seed); pale = f'knit:{WOOL["white"]}' if col != WOOL['white'] else 'knit:cdbfa8'; dot = lambda R, x, y, z, c, p=0: lathe([(R, 0), (0, R * .5)], c, 4, 20, turn=45).at(x, y, z, pitch=90 - p, yaw=x * 60)
    if fine:
        g = lathe([(0, 0), (.34, .02), (.40, .24), (.33, .52), (.20, .72), (0, .74)], m, 9, 90); h = ell(.36, .32, .33, m, 10, 6) + ell(.17, .13, .13, pale, 7, 4).at(0, -.08, .27) + ell(.055, .042, .04, 'gloss:2a1d1a', 5, 3).at(0, -.03, .40) + tube([(0, -.07, .40), (0, -.12, .395)], .012, 'gloss:2a1d1a', 3)
    else: g = lathe([(.33, 0), (.40, .24), (.30, .56), (.14, .74)], m, 6, 90); h = ell(.36, .32, .33, m, 7, 4) + ell(.17, .13, .13, pale, 5, 3).at(0, -.08, .27) + dot(.06, 0, -.03, .38, 'gloss:2a1d1a')
    for x in (-1, 1):
        if fine: h += ell(.052, .06, .04, 'gloss:1c1614', 6, 4).at(x * .135, .07, .29) + ell(.085, .09, .04, 'gloss:f0e8d8', 8, 3).at(x * .135, .07, .268)
        else: h += dot(.062, x * .14, .08, .285, 'gloss:1c1614', 8)
        n = (6, 4) if fine else (5, 2); E = dict(round=lambda: ell(.14, .14, .08, m, *n).at(x * .26, .27, 0), long=lambda: ell(.09, .30, .07, m, *n).at(x * .15, .50, -.03, roll=-x * 12), point=lambda: lathe([(.13, 0), (0, .27)], m, 4, 60, turn=45).at(x * .20, .22, 0, roll=-x * 14, k=(1, 1, .6)), frog=lambda: ell(.13, .13, .13, m, *n).at(x * .2, .30, .1))[ears_](); h += E
        a = A(x * .27, .52, .04); w = (1 - up) * .9; b = A(x * (.46 + .10 * up), .30 + .62 * up, .20 - .12 * up); mid = (a + b) / 2 + A(x * .05, .03, 0)
        if fine: g += tube([a, mid, b], [.10, .10, .115], m, 5, ends='or', sharp=90) + tube([A(x * .17, .10, .22), A(x * .22, .09, .50)], [.13, .12], m, 5, ends='or', sharp=90)
        else: g += tube([a, b], [.10, .12], m, 4, ends='or', sharp=90) + tube([A(x * .17, .10, .22), A(x * .22, .09, .50)], [.13, .12], m, 3, ends='or', sharp=90)
    g += h.at(0, .98, 0, yaw=r.uniform(-22, 22), roll=r.uniform(-8, 8), pitch=r.uniform(-6, 8))
    return g.shade(lambda V: .80 + .2 * np.clip(V[:, 1] / 1.1, 0, 1))
def scarf(c, c2):
    r = ring(.24, .085, f'knit:{c}', 10, 5).at(0, .72, .02, k=(1, 1.1, 1)); return r + sheet(.17, .5, 1, 4, f'knit:{c}', .05, cell=lambda i, j: f'knit:{c if j % 2 else c2}').at(.12, .48, .34, pitch=72)
def fan(col, e, seed, up, sc=None, hat=None):
    g = critter(col, e, seed, up, True)
    if sc: g += scarf(*sc)
    if hat == 'cap': g += lathe([(.30, 0), (.31, .07), (.26, .20), (.12, .30), (0, .31)], f'felt:{RED}', 9, 60).at(0, 1.20, -.02, roll=6) + ell(.07, .07, .07, 'cotton:f2eee4', 5, 4).at(-.03, 1.53, -.02)
    if hat == 'party': g += lathe([(.17, 0), (0, .5)], 'paper:d9a326', 8, 70).at(.06, 1.22, 0, roll=-9)
    return g.at(k=1.12)


def crate(w, d, h0, h1, seed=0):
    """Stepped wooden crate, low in front."""
    r = np.random.RandomState(seed); side = lambda: plate([(-d / 2, 0), (d / 2, 0), (d / 2, h0), (-d / 2, h1)], .22, OAK, 'wood:a47a48').at(yaw=-90).vary(.15, 2, seed)
    g = side().at(-w / 2, 0, 0) + side().at(w / 2, 0, 0)
    for i, (y, h) in enumerate(((0, h0 * .5), (h0 * .5 + .04, h0 * .5))): g += box(w + .3, h, .22, 'wood:a5703c', .04).at(0, y, d / 2).vary(.14, 2.5, i)
    g += box(w + .3, h1, .22, 'wood:7a5230', 0).at(0, 0, -d / 2)
    for x in (-1, 1):
        for y in (.3, h0 - .3): g += rivet(.10, STEEL, 5).at(x * (w / 2 - .02), y, d / 2 + .11, pitch=90)
    return g
def stand(seed=1):
    W, D = 8.6, 4.4; g = crate(W, D, 1.7, 4.3, seed); r = np.random.RandomState(seed); cs = list(WOOL.values()); r.shuffle(cs); n = 0
    for row in range(3):
        y, z = .8 + row * 1.12, D / 2 - .95 - row * 1.32; g += box(W, .16, 1.34, 'wood:8a5f36', 0).at(0, y - .16, z - .1); c = (5, 5, 5)[row]
        for i in range(c): x = (i - (c - 1) / 2) * W / (c + .15) + r.uniform(-.14, .14); g += critter(cs[n % len(cs)], ('round', 'round', 'long', 'point', 'round', 'frog')[r.randint(6)], seed * 50 + n, r.choice([0, .15, 1, .8])).at(x, y + .10, z, k=r.uniform(1.22, 1.42)); n += 1
    return g


def arch():
    """Clear opening 15 wide and 9 high, built around z = 0. Safe to scale in x."""
    N = 22; t = np.linspace(0, math.pi, N + 1); rx0, ry0, rx1, ry1 = 7.6, 5.6, 9.9, 7.9; y0 = 3.6
    inn = np.column_stack([np.cos(t) * rx0, y0 + np.sin(t) * ry0]); outr = np.column_stack([np.cos(t) * rx1 * (1 + .012 * np.sin(5 * t)), y0 + np.sin(t) * ry1]); shape = np.vstack([[[10.3, 0]], outr, [[-10.3, 0], [-7.75, 0]], inn[::-1], [[7.75, 0]]]); D = 2.3; T = .42
    g = G()
    for z in (-1, 1): g += board(shape, T, wave=.62).at(z=z * (D / 2 - T / 2))
    for P, s in ((np.vstack([[[10.3, 0]], outr, [[-10.3, 0]]]), .22), (np.vstack([[[-7.75, 0]], inn[::-1], [[7.75, 0]]]), .22)):      # the bands between the two faces, a little set back
        n = len(P); e = unit(np.gradient(P, axis=0)); q = P + np.stack([-e[:, 1], e[:, 0]], 1) * s; w = D / 2 - T; V = [A(x, y, z) for z in (w, -w) for x, y in q]; g += G(Part(V, [(i, i + n, i + 1 + n, i + 1) for i in range(n - 1)], 'card:b88d5e', 50))
    for z, ph in ((1, 0), (-1, .35)):                                                                     # fairy lights wound around the front and the back
        L = []; f = z * (D / 2 + .12)
        for i in range(8):
            a, b = math.pi * (i + .1 + ph * .4) / 8.2, math.pi * (i + 1.1 + ph * .4) / 8.2; ra, rb = (.93, .20) if i % 2 else (.20, .93); p = lambda q, r: A(math.cos(q) * (rx0 + (rx1 - rx0) * r), y0 + math.sin(q) * (ry0 + (ry1 - ry0) * r), f); L.append(sag(p(a, ra), p(b, rb), .55, 5)[:-1 if i < 7 else None])
        L = np.vstack(L); g += tube(L, .045, 'aged:4a3524', 3) + bulbs(L[1:], .27, every=2 if z > 0 else 3)
    g += flags(sag((-8.3, 8.1, 1.25), (8.3, 8.1, 1.25), 1.5, 10), 1.02, FELT3[:4], seed=4)
    for x in (-8.9, 8.9):                                                                                  # feet: stitched felt bags that hold the arch down
        for z in (-1.55, 1.55): g += lathe([(0, 0), (.75, 0), (.95, .3), (.8, .65), (.35, .85), (0, .86)], f'cloth:{"7a5a3a" if z > 0 else "8c3a34"}', 9, 70, .08, 3).at(x, 0, z, k=(1.35, 1, .8))
    return g.vary(.07, 6, 2)


def chevron(d):
    W, H = 5.2, 2.3; g = board([(-W / 2, 0), (W / 2, .06), (W / 2 - .05, H), (-W / 2 + .06, H - .05)], .26); w = W * .94; h = H * .84; y0 = (H - h) / 2; f = .135
    g += plate([(-w / 2, y0), (w / 2, y0 + .04), (w / 2 - .03, y0 + h), (-w / 2, y0 + h)], .03, 'paint:efe6d2').at(z=f + .01)
    for i in range(3): c = (i - 1) * w / 3.2 - .44 * d; g += plate([(c + d * x, y0 + .06 + y * (h - .12)) for x, y in ((-.35, 0), (.36, 0), (1.14, .5), (.36, 1), (-.35, 1), (.43, .5))], .04, f'paint:{RED}').at(z=f + .045)
    for x in (-W * .38, W * .38): g += rod((x, -.9, -.30), (x, H * .8, -.26), .17, 'wood:8a5f36', 6)
    return g.at(y=.9).vary(.08, 3, 5)
def post():
    """Fence post, 2.7 high: ropes go through at 1.15 and 2.05 (sweep them), a button on the side of the road (+z)."""
    g = lathe([(.40, -.6), (.35, 2.5), (.26, 2.70, 'wood:c89c68'), (0, 2.73)], 'wood:7b4f2d', 6, 45, .08, 3).at(roll=2.5).vary(.2, 1.2, 1); r, V, F = .58, [], []; b = lathe([(r, 0), (r * .92, r * .24), (r * .60, r * .12), (0, r * .13)], 'wood:6a4125', 7, 50)
    for x, z in ((1, 1), (1, -1), (-1, 1), (-1, -1)): k = len(V); V += [A((x * .24 + a) * r, r * .17, (z * .24 + c) * r) for a, c in ((-.1, 0), (0, .1), (.1, 0), (0, -.1))]; F.append((k, k + 1, k + 2, k + 3))
    return g + (b + G(Part(V, F, 'gloss:2a1d16'))).at(0, 1.6, .32, pitch=90) + lathe([(.42, -.10), (.42, .10)], ROPE, 6, 80).at(0, 1.15, 0) + lathe([(.40, -.10), (.40, .10)], ROPE, 6, 80).at(0, 2.05, 0)
def stake():
    """Plain short post for barriers, 2.2 high."""
    return lathe([(.34, -.9), (.30, 1.9), (.24, 2.12, 'wood:c89c68'), (0, 2.16)], 'wood:7b4f2d', 6, 45, .08, 5).at(roll=2).vary(.2, 1.4, 4)
def bunting(w=14., n=10, drop=1.7): return flags(sag((-w / 2, 0, 0), (w / 2, 0, 0), drop, n), 1.05, FELT3, seed=7)
def lights(w=14., drop=1.5): L = sag((-w / 2, 0, 0), (w / 2, 0, 0), drop, 12); return tube(L, .05, 'aged:4a3524', 3) + bulbs(L[1:-1], .30)
def cloud_a():
    """Folded white paper on a thread."""
    g = G()
    for x, y, z, r, s in ((0, 0, 0, 1.9, 1), (-2.1, -.35, .2, 1.35, 2), (2.0, -.3, -.1, 1.45, 3), (-.9, .9, -.1, 1.35, 4), (1.0, .85, .15, 1.2, 5), (3.2, -.65, .1, .85, 6), (-3.2, -.7, 0, .8, 7)): g += lump(r * 1.15, r * .85, r * .85, 'paper:f1ece2', 7, 5, .16, 2.4, s).soft(8).at(x, y, z, yaw=s * 37)
    return g.tf(lambda V: V * A(1, 1, 1) + A(0, 2.2, 0)).tf(lambda V: np.column_stack([V[:, 0], np.maximum(V[:, 1], .75), V[:, 2]])).shade(lambda V: .84 + .16 * np.clip(V[:, 1] / 3, 0, 1)) + rod((.2, 3.8, 0), (.2, 40, 0), .035, 'rope:e8dfcc', 3, ends='oo')
def cloud_b():
    """Two layers of white-painted card and a cotton rim."""
    g = G()
    for i, (r, z) in enumerate(((3.6, 0), (2.6, .8))): g += board(blob2(26, r, .20, 3 + i, 7) * A(1.45, .72) + A(.5 * i, -.35 * i), .3, 'paper:f3efe6', CUT).at(0, 2.6, z)
    return g + rod((-1.6, 4.4, 0), (-1.9, 40, 0), .035, 'rope:e8dfcc', 3, ends='oo') + rod((1.7, 4.4, 0), (1.9, 40, 0), .035, 'rope:e8dfcc', 3, ends='oo') + rod((0, 2.4, 0), (0, 2.4, .8), .3, CUT, 5)


def reel(col, h=2.0, r=1.05, seg=11, wood='wood:c99a62'):
    c = f'knit:{col}'; e = .3 * h; return lathe([(0, 0), (r, 0), (r, e * .45), (r * .72, e, c), (r * .84, e * 1.12), (r * .9, h / 2), (r * .84, h - e * 1.12), (r * .72, h - e, wood), (r, h - e * .45), (r, h), (r * .34, h, 'wood:4a2f1a'), (0, h * .97)], wood, seg, 35)
def reels(): return reel('b8352c', seg=9).at(roll=0) + reel('2f7f8a', seg=9).at(.12, 2.0, -.08, yaw=20) + reel('d9a326', seg=9).at(-.10, 4.0, .06, yaw=50)
def tyre(r=1.25, w=.62): return lathe([(r * .9, 0), (r, w * .22), (r, w * .78), (r * .9, w), (r * .55, w)], 'rubber:34302e', 12, 30)
def tyres(): return sum((tyre().at(dx, i * .62, dz, yaw=i * 17) for i, (dx, dz) in enumerate(((0, 0), (.08, .05), (-.07, .09), (.05, -.08)))), G()) + lathe([(1.27, 0), (1.27, .2)], 'paint:efe6d2', 12).at(.08, .83, .05) + lathe([(.7, 0), (0, .0)], 'rubber:1d1a19', 8).at(.05, 2.42, -.08)
def patch(c, c2, w=5.2, d=4.6, seed=0):
    r = np.random.RandomState(seed); q = [(-w / 2 + r.uniform(-.2, .2), -d / 2 + r.uniform(-.2, .2)), (w / 2 + r.uniform(-.2, .2), -d / 2 + r.uniform(-.2, .2)), (w / 2 + r.uniform(-.2, .2), d / 2 + r.uniform(-.2, .2)), (-w / 2 + r.uniform(-.2, .2), d / 2 + r.uniform(-.2, .2))]; g = plate(q, .10, c, b=.04).flat().at(y=.05).vary(.12, 2, seed)
    p = [A(x * .90, .10, -y * .89) for x, y in q]; return g + stitches(p + p[:1], c2, .42, .34, .10)
def seam(L=10.): return stitches([(0, 0, -L / 2), (0, 0, L / 2)], 'knit:ede0c8', .8, .55, .16, across=68)
def pencil(L=30., col='d9a326', r=.68):
    """Lies along z on a flat side, point towards +z."""
    a = np.arange(6) * TAU / 6 + TAU / 12; H = np.stack([np.cos(a), np.sin(a)], 1) * r; tip = L / 2; V, F, M = [], [], []; zs = [-L / 2 + 2.2, tip - 4.2]
    for z in zs: V += [A(x, y, z) for x, y in H]
    F += [(j, (j + 1) % 6, 6 + (j + 1) % 6, 6 + j) for j in range(6)]; M += [f'paint:{col}'] * 6; g = G(Part(V, F, M, 20))
    # The sharpened cone cuts the six sides in bows: twelve points, the middles of the sides reach further back.
    c = [A(*(H[j // 2] if j % 2 == 0 else (H[j // 2] + H[(j // 2 + 1) % 6]) / 2), tip - 4.2 + (.75 if j % 2 == 0 else 0)) for j in range(12)]; e = [A(math.cos(j * TAU / 12 + TAU / 12) * .17, math.sin(j * TAU / 12 + TAU / 12) * .17, tip - .95) for j in range(12)]
    g += G(Part([*c, *e], [(j, (j + 1) % 12, 12 + (j + 1) % 12, 12 + j) for j in range(12)], 'wood:e0bd8a', 60)) + lathe([(.17, 0), (.03, .95), (0, .97)], 'aged:33302f', 6, 60).at(0, 0, tip - .95, pitch=90)
    g += G(Part([A(*H[j], tip - 4.2) for j in range(6)] + [A(*H[j], tip - 3.45) for j in range(6)] + [A(*((H[j] + H[(j + 1) % 6]) / 2), tip - 4.2) for j in range(6)], [(j, 12 + j, 6 + j) for j in range(6)] + [(12 + j, (j + 1) % 6, 6 + (j + 1) % 6) for j in range(6)], f'paint:{col}', 20))
    g += lathe([(r * .98, 0), (r * 1.04, .1), (r * .96, .5), (r * 1.04, .9), (r * .96, 1.2), (r * 1.02, 1.5)], BRASS, 10, 30).at(0, 0, -L / 2 + .8, pitch=90) + lathe([(0, 0), (r * .8, .05), (r * .95, .3), (r * .95, 1.0)], 'rubber:c9767a', 10, 60).at(0, 0, -L / 2 - .1, pitch=90)
    return g.at(y=r * .866)
def pin(c='b8352c'):
    """Pushpin, stuck in: 3.4 high."""
    return lathe([(0, 1.3), (.95, 1.3), (1.05, 1.42), (.95, 1.6), (.52, 1.75), (.44, 2.5), (.62, 2.75), (.98, 2.85), (1.02, 3.1), (.9, 3.3), (0, 3.36)], f'gloss:{c}', 12, 50).at(roll=7) + rod((0, -.4, 0), (-.16, 1.34, 0), .09, STEEL, 5)
def clip(c='9aa0a4', L=8., k='metal'):
    w = 1.0; p = []
    for a, b, r in ((-w, L * .92, 0),): pass
    arcp = lambda cx, cz, r, a0, a1, n=6: [A(cx + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, 0, cz + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]; h = L / 2
    p = [A(1.0, 0, -h * .45)] + arcp(0, h - 1.0, 1.0, 0, 180) + arcp(-.12, -h + 1.0, .88, 180, 360) + arcp(.10, h - 1.95, .66, 0, 180) + [A(-.56, 0, -h * .35)]; q = np.array(p); q[:, 1] = .16 + .30 * np.clip((np.arange(len(q)) - 16) / 6, 0, 1); return tube(q, .16, f'{k}:{c}', 5, sharp=80)
def coin(): return lathe([(0, 0), (1.95, 0), (2.05, .08), (2.05, .28), (1.95, .36), (1.76, .36), (1.70, .28), (0, .28)], COPPER, 18, 35) + plate(np.array([(math.sin(i * TAU / 10) * (1.05 if i % 2 == 0 else .45), math.cos(i * TAU / 10) * (1.05 if i % 2 == 0 else .45)) for i in range(10)]), .06, 'metal:cf8a52').flat().at(y=.30)
def safetypin():
    p = [A(-.75, .3, 3.2), A(-.8, .3, 0), A(-.75, .3, -2.9), A(-.35, .3, -3.6), A(.25, .3, -3.6), A(.6, .3, -3.0), A(.9, .3, 0), A(.7, .32, 3.0)]; return tube(p, .13, STEEL, 5, 18) + lathe([(0, -.2), (.45, -.2), (.62, 0), (.62, .9), (.4, 1.35), (0, 1.4)], 'metal:b4b9bc', 8, 50).at(0, .3, 2.9, pitch=90, k=(1.75, .42, 1)) + ring(.42, .13, STEEL, 9, 5).at(-.02, .32, -3.45)
def thread(c='b8352c'):
    """A loose end of yarn on the floor, about 9 across."""
    a = np.linspace(0, 1, 30); q = a * 11; p = np.stack([np.sin(q) * (1.0 + 2.6 * a) + a * 2, .16 + .22 * np.abs(np.sin(q * 1.5)), np.cos(q) * (1.0 + 1.6 * a) - a * 2.2], 1); return tube(p, .16, f'knit:{c}', 4, sharp=80)
def playing(suit, seed=0):
    """Playing card, 10.5 x 15, lies flat and is a little bent. Front upwards."""
    w, h = 10.5, 15.; bend = lambda x, z: .55 * ((x / w * 2) ** 2) * .6 + .25 * (z / h * 2) ** 2; g = sheet(w, h, 4, 5, 'paper:f3ecdb', .10, bend).at(yaw=0); red = suit in 'hd'; m = f'paint:{RED if red else "2b2a2c"}'
    sh = dict(h=[(0, -1), (1, .15), (.95, .7), (.5, .95), (0, .55), (-.5, .95), (-.95, .7), (-1, .15)], d=[(0, -1.1), (.8, 0), (0, 1.1), (-.8, 0)], s=[(-.3, -1), (.3, -1), (.12, -.35), (.7, -.6), (1, -.1), (0, 1.1), (-1, -.1), (-.7, -.6), (-.12, -.35)], c=[(-.3, -1), (.3, -1), (.12, -.2), (.7, -.45), (1.05, .05), (.65, .4), (.45, .35), (.55, .85), (0, 1.15), (-.55, .85), (-.45, .35), (-.65, .4), (-1.05, .05), (-.7, -.45), (-.12, -.2)])[suit]
    for x, z, k, r in ((0, 0, 2.3, 0), (-4.2, -6.2, .55, 0), (4.2, 6.2, .55, 180)): g += plate(A(sh) * k, .03, m).flat().at(x, bend(x, z) + .125 + (.02 if k > 1 else .03), z, yaw=r)
    return g
def book(w, h, d, cover, seed=0, kind='cloth', gold=True):
    """Lies flat, spine towards +z, w along x."""
    t = min(.55, h * .13); g = box(w, t, d, f'{kind}:{cover}', .1) + box(w, t, d, f'{kind}:{cover}', .1).at(y=h - t); n = 5; a = np.linspace(-1, 1, n + 1); V = [A(x, h / 2 + math.sin(q * 1.35) / math.sin(1.35) * h / 2, d / 2 + math.cos(q * 1.35) * h * .22 - h * .05) for x in (-w / 2, w / 2) for q in a]; m = n + 1
    g += G(Part(V, [(i, i + m, i + m + 1, i + 1) for i in range(n)] + [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))], f'{kind}:{cover}', 60)); pw = w - .9
    g += box(pw, h - 2 * t, d - .6, 'paper:e6d8b8', 0).at(0, t, -.15).shade(lambda V: np.where(np.abs(V[:, 0]) < pw * .49, 1, .93))
    if gold:
        for x in (-w * .36, w * .36): g += tube([A(x, h / 2 + math.sin(q * 1.35) / math.sin(1.35) * h * .505, d / 2 + math.cos(q * 1.35) * h * .225 - h * .035) for q in a], (.16, .10), 'metal:c7a04a', 4)
        g += plate([(-w * .18, 0), (w * .18, 0), (w * .18, h * .34), (-w * .18, h * .34)], .06, 'paper:d8c08a').at(0, h * .33, d / 2 + h * .18)
    return g.vary(.10, 12, seed)
def books(v):
    S = [[(44, 5.5, 31, '7c2f2b', 0), (38, 7, 28, '2f4a5e', 4), (34, 4.4, 25, 'c08a3a', -6)], [(50, 7.5, 34, '3f5a3a', 0), (41, 4.2, 30, '9a5a34', -5), (45, 6, 30, 'd8c9a4', 3), (32, 4, 22, '6a3a55', 9)], [(36, 5, 27, 'b07a34', 0), (40, 6.5, 27, '394a6a', 7)]][v]; y, g = 0, G()
    for i, (w, h, d, c, q) in enumerate(S): g += book(w, h, d, c, v * 5 + i, 'leather' if (i + v) % 2 else 'cloth').at(i * .8 - .6, y, i * -.7, yaw=q); y += h
    return g
def cup(c='e9dfcd', band='5b7f8e', tea='6a3518'):
    g = lathe([(0, .3), (2.9, .3), (3.3, 0), (3.6, .3), (3.7, .9), (5.6, 2.2), (6.9, 4.8), (7.35, 8.2, f'stone:{band}'), (7.45, 9.4, f'stone:{c}'), (7.6, 11.3), (7.45, 11.6), (7.2, 11.4), (6.95, 9.7, f'gloss:{tea}'), (0, 9.7)], f'stone:{c}', 20, 50)
    return g + tube([(6.9, 9.6, 0), (9.6, 10.0, 0), (11.2, 7.9, 0), (10.0, 5.2, 0), (6.5, 4.2, 0)], [(.62, .8), (.55, .75), (.55, .7), (.55, .75), (.62, .8)], f'stone:{c}', 7, 12, 'oo', up=(0, 0, 1), sharp=80)
def lamp(c='3f5a52', lit=True):
    """Work lamp, 62 high; its light falls towards +z."""
    m = f'paint:{c}'; g = lathe([(0, 0), (9.5, 0), (9.6, 1.0), (8.6, 1.9), (3, 2.6), (1.6, 3.4), (0, 3.5)], m, 20, 40); J = A(0, 4.4, 0); K = A(0, 33, -15); H = A(0, 57, 8)
    for a, b in ((J, K), (K, H)):
        for x in (-1.0, 1.0): g += rod(a + A(x, 0, 0), b + A(x, 0, 0), .42, BRASS, 6)
        d = unit(b - a); g += coil(.62, .13, float(np.linalg.norm(b - a)) * .32, 9, STEEL, 6, 3).at(*(a + d * 5), pitch=math.degrees(math.atan2(d[2], d[1])))
    for p in (J, K, H): g += cyl(1.5, 3.2, IRON, 10).at(p[0] - 1.6 + 3.2, p[1], p[2], roll=90)
    s = lathe([(1.5, 5.6), (2.1, 5.4), (2.5, 3.6), (4.2, 1.8), (6.8, -2.6), (7.4, -5.4), (7.1, -5.4, 'paint:efe3c4'), (6.5, -2.6), (3.9, 1.5), (0, 2.2)], m, 18, 45) + lathe([(1.5, 5.6), (1.0, 6.6), (0, 6.7)], BRASS, 10)
    s += ell(2.3, 2.7, 2.3, 'glow:ffd98c' if lit else 'glass:e8e4d8', 10, 7).at(y=-1.6); return g + s.at(0, 55, 11.5, pitch=-28)


MODELS = dict(arch=arch, chevron_l=lambda: chevron(-1), chevron_r=lambda: chevron(1), post=post, stake=stake, stand=stand, stand_b=lambda: stand(4),
    fan_a=lambda: fan(WOOL['gold'], 'round', 1, .9, ('b8352c', 'd9a326')), fan_b=lambda: fan(WOOL['blue'], 'long', 2, .2, None, 'party'), fan_c=lambda: fan(WOOL['pink'], 'round', 3, 1., ('2fa39a', 'ede0c8')), fan_d=lambda: fan(WOOL['brown'], 'round', 4, .7, None, 'cap'), fan_e=lambda: fan(WOOL['teal'], 'frog', 5, 1.), fan_f=lambda: fan(WOOL['orange'], 'point', 6, .5, ('5d7f3a', 'ede0c8')),
    bunting=bunting, lights=lights, cloud_a=cloud_a, cloud_b=cloud_b, reels=reels, tyres=tyres, patch_a=lambda: patch('cloth:8c3a34', 'knit:ede0c8', seed=1), patch_b=lambda: patch('cloth:3d5a74', 'knit:e2b04a', 4.2, 5.0, 2), seam=seam,
    pencil=pencil, pencil_b=lambda: pencil(22, 'b8352c'), pin=pin, pin_b=lambda: pin('2f7f8a'), clip=clip, clip_b=lambda: clip('c0453a', 7., 'gloss'), spool=lambda: reel('4f7f5a', 6.6, 2.9, 14), spool_b=lambda: reel('c0563a', 6.6, 2.9, 14), coin=coin, safetypin=safetypin, thread=thread, thread_b=lambda: thread('3f7f86'), button=lambda: button(1.35, 'gloss:c9553c', 14), button_b=lambda: button(1.1, 'wood:7a4a2a', 12),
    card_a=lambda: playing('h'), card_b=lambda: playing('s'), card_c=lambda: playing('d'), books_a=lambda: books(0), books_b=lambda: books(1), books_c=lambda: books(2), cup=cup, lamp=lamp)
# Simple versions for phones and for far away, where they are clearly smaller than what the packer makes by itself.
MODELS |= {n + '~': simple(MODELS[n]) for n in 'chevron_l chevron_r stake fan_a fan_c fan_e fan_f cloud_b reels tyres patch_a patch_b pin pin_b clip clip_b spool spool_b coin safetypin button button_b cup'.split()}
