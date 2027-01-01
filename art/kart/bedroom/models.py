"""Everything that stands, hangs and lies in the bedroom. Sizes and places: docs/kart-tracks.md and shared/kart/tracks/rooms.ts (there the floor is at y = -3, here at 0).
Pictures, patterns and toys are our own. Front = +z."""
from kit import *
import random

BED, BEDD, DESK, DESKD, CASE, WARD = 'wood:9a6238', 'wood:86532e', 'wood:a87344', 'wood:8f5f38', 'wood:8a5b3c', 'wood:a67748'
WHITE, CREAM, SHEET, PAGE, CARD, CARDD = 'gloss:e9e6de', 'gloss:efe6d2', 'cloth:e6e6e4', 'paper:ece2cb', 'card:bd8f5e', 'card:a07344'
NAVY, YEL, ORA, SKYB, RED, TEAL, GREEN = '23406b', 'f4bd27', 'e8712a', '86bdea', 'cf2f27', '1f9c94', '3f9a45'
STEEL, DARK, BLACK = 'metal:9aa0a6', 'metal:4a4d52', 'dark:1d1e22'
low = lambda: LESS[0]
def rnd(seed): return random.Random(seed)
def pillow(w, h, d, mat): return ell(1, 1, 1, mat, 20, 10).tf(lambda V: np.sign(V) * np.abs(V) ** A(.55, .9, .55) * A(w / 2, h / 2, d / 2)).at(0, h / 2, 0)
def rounded(w, h, r, n=4):
    """Outline of a rectangle with round corners, middle at 0, 0."""
    n = 1 if low() else n; return [(sx * (w / 2 - r) + math.cos(a) * r, sy * (h / 2 - r) + math.sin(a) * r) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + 90 * i / n) for i in range(n + 1)]]


# ---------------------------------------------------------------- bed
def drape(W, top, amp=.25, fold=.5, r=1.2):
    """A blanket over something 2 W wide: u across (past the edge it hangs down), v = -z along."""
    if low(): amp = fold = 0
    def fn(u, v):
        a, s = abs(u), 1 if u >= 0 else -1; q = a - (W - r); w = amp * (math.sin(v * .31 + u * .17) + math.sin(u * .23 - v * .12 + 2)) * .5 - amp
        if q <= 0: return u, top + w, -v
        if q < r * math.pi / 2: return s * (W - r + r * math.sin(q / r)), top + w - r * (1 - math.cos(q / r)), -v
        d = q - r * math.pi / 2; return s * (W + fold * (math.sin(v * .62 + s) * .7 + math.sin(v * 1.1) * .3) * min(1, d / 5)), top + w - r - d, -v
    return fn
def stars(seed, u0, u1, v0, v1, n, size):
    R, at, o = rnd(seed), [], []
    for _ in range(4000):
        if len(at) >= n: break
        r = R.uniform(*size); u, v = R.uniform(u0 + r, u1 - r), R.uniform(v0 + r, v1 - r)
        if all(math.hypot(u - a, v - b) > r + c + 1 for a, b, c in at): at.append((u, v, r)); o.append((star(u, v, r, 5, .45, R.uniform(0, 72)), 'cloth:' + R.choice([YEL, YEL, ORA, SKYB, 'e9e4d4'])))
    return o
def across(W, left, right):
    e = [0, .9, 1.9] if not low() else [.9]; hang = lambda h: [W + h * t for t in ((.35, .7, 1) if not low() else (1,))]; mid = np.linspace(-(W - 1.2), W - 1.2, 9 if not low() else 2)
    return [-x for x in hang(left)[::-1]] + [-(W - 1.2 + x) for x in e[:0:-1]] + list(mid) + [W - 1.2 + x for x in e[1:]] + hang(right)
def bed():
    g = G()
    for x in (-25, 25):
        for z in (-46.5, 46.5): g += bx(x - 2, x + 2, 0, 69, z - 2, z + 2, BED, .4, 'd') + lathe([(1.5, 69), (1.75, 69.6), (1.15, 70.4), (2.1, 71.4), (2.5, 72.9), (2.1, 74.5), (1.1, 75.4), (0, 75.7)], BED, 14, 70).at(x, 0, z)
    for z, top, s in ((-47, 66, 'b'), (47, 25, '')):
        for i in range(9): x = -22.9 + i * 5.1; g += bx(x, x + 4.9, 13, top, z - .6, z + .6, BED if i % 2 else BEDD, .18, 'ud' + s)
        for y in ((10.5, 36, 66) if z < 0 else (10.5, 25)): g += bx(-23.2, 23.2, y, y + 3, z - 1.3, z + 1.3, BEDD if y < 60 else BED, .3, s)
    for i in range(7): g += bx(-20 + i * 6.3, -18 + i * 6.3, 56, 62.2, 46.3, 47.7, BED, .2, 'ud')
    g += bx(-23.2, 23.2, 62, 65, 45.9, 48.1, BED, .35) + bx(-23.2, 23.2, 50, 56, 46, 48, BEDD, .25)
    for y in (10.5, 50):
        for s in (-1, 1): g += bx(*sorted((s * 24.6, s * 26.2)), y, y + 6, -44.6, 44.6, BED, .25)
        g += bx(-24.6, 24.6, y + 1, y + 1.5, -45, 45, 'cloth:b9b2a4', 0, 'lrbf')
        for i in range(9): z = -42 + i * 10.3; g += bx(-24.6, 24.6, y + .1, y + .95, z, z + 3.4, BEDD, 0, 'lru')
        g += bx(-24.6, 24.6, y + 1.5, y + 8.9, -45, 45, SHEET, 1.0, 'd')
    vs = lambda a, b, k: list(np.linspace(a, b, k if not low() else 3))
    W = 26.5; f = drape(W, 20, .25, .25); g += cloth(f, across(W, 7, 7), vs(-44, -4, 14), 'cloth:' + NAVY, stars(3, -W - 6, W + 6, -43, -5, 30, (1.5, 2.9))) + cloth(f, across(W, 7, 7), vs(-4.05, 1, 3), 'cloth:dfe4ea')
    W = 27.3; f = drape(W, 60, .5, .9); g += cloth(f, across(W, 7, 14), vs(-44, 14, 30), 'cloth:' + NAVY, stars(5, -W - 6, W + 13, -43, 13, 46, (1.8, 3.6)), 'cloth:3f5f8c') + cloth(f, across(W, 7, 14), vs(13.95, 19, 3), 'cloth:dfe4ea')
    g += pillow(36, 5.4, 12.5, 'cloth:dfe6ee').at(1, 19.3, -36, yaw=4) + pillow(36, 6, 13, 'cloth:f0ede4').at(-2, 58.6, -35, yaw=-5)
    for x in (8, 20): g += bx(x - .8, x + .8, 0, 67, 48.9, 50.5, BED, .3, 'd')                  # the ladder at the foot end
    for i in range(7): g += bx(8.8, 19.2, 6.5 + i * 8.8, 8.3 + i * 8.8, 49.1, 50.3, BEDD, .25, 'lr')
    return g


# ---------------------------------------------------------------- furniture
def handle(w=5): return bx(-w / 2, w / 2, -.35, .35, .5, .95, DARK, .15) + join(bx(x - .3, x + .3, -.3, .3, 0, .6, DARK, 0, 'bf') for x in (-w / 2 + .5, w / 2 - .5))
def desk():
    g = bx(-38, 38, 27, 30, -15, 15, DESK, .45) + bx(-37.5, -20.2, .8, 27, -14.4, 12.6, DESKD, .2, 'ud') + bx(-37, -20.7, 0, .9, -14, 12, BLACK, 0, 'ud') + bx(36, 38, 0, 27, -14.5, 14.5, DESKD, .25, 'ud') + bx(-20, 36, 15, 27, -14.4, -13.4, DESKD, .2, 'lru')
    for y0, y1 in ((1.4, 9.7), (10.1, 18.4), (18.8, 26.6)): g += bx(-37.2, -20.5, y0, y1, 12.5, 13.5, DESK, .22, 'b') + handle(5.4).at(-28.9, (y0 + y1) / 2, 13.5)
    return g
def chair():
    g = G(); blue = 'plastic:3e78b4'
    for x in (-1, 1):
        g += tube([(x * 6.9, 0, 6.6), (x * 5.7, 17.3, 5.2)], [.55, .85], DESK, 8, ends='ff') + tube([(x * 6.9, 0, -7.2), (x * 5.9, 17, -5.6), (x * 5.7, 25, -6.2), (x * 5.5, 33, -8)], [.55, .85, .75, .6], DESK, 8, n=7)
        g += tube([(x * 6.5, 6, 6.2), (x * 6.6, 6, -6.7)], .42, DESK, 6)
    g += tube([(-6.5, 6, 0), (6.5, 6, 0)], .42, DESK, 6); q = plate(rounded(15, 14.4, 2.6), 1.1, blue, b=.3); g += q.flat().at(0, 17.6, 0)
    n = 5 if low() else 13; ends = [6.1, 6.9, 7.2]; X = sorted({round(float(x), 2) for x in np.linspace(-6, 6, n - 4)} | ({x * s for x in ends for s in (-1, 1)} if not low() else {-7.2, 7.2})); top = lambda x: 4.75 - max(0, abs(x) - 5.2) ** 2 * .6; z = lambda x: .035 * x * x
    g += loft([[A(x, -top(x), z(x) - .45), A(x, -top(x), z(x) + .45), A(x, top(x), z(x) + .45), A(x, top(x), z(x) - .45)] for x in X], blue, 40).at(0, 30, -7.9, pitch=-9); return g
def bookcase():
    g = G()
    for i in range(4): x = -32.25 + i * 21.5; g += bx(x - .75, x + .75, 0, 78, -7, 7, CASE, .22, 'd')
    for k in range(1, 5):
        for i in range(3): x = -31.5 + i * 21.5; g += bx(x, x + 20, 19.5 * k - 1.5, 19.5 * k, -6.95, 6.95, CASE, .2, 'lr')
    return g
def bin_(w, h, d, mat, rim=True):
    g = bx(-w / 2, w / 2, 0, h, -d / 2, d / 2, mat, .35, 'd'); return g + (quad([(x, h * .62 + y, d / 2 + .05) for x, y in rounded(w * .26, h * .14, h * .06, 3)], BLACK) if rim else G())
def lowshelf():
    M = 'gloss:ddd2bd'; g = bx(-30, 30, 23.6, 25, -9, 9, M, .25) + bx(-28.8, 28.8, 0, 1.6, -9, 8.4, M, .2, 'd') + bx(-28.8, 28.8, 1.6, 23.6, -9, -8.5, 'gloss:cbbfa8', 0, 'lrudb')
    for i in range(4): x = -29.4 + i * 19.6; g += bx(x - .6, x + .6, 0, 23.6, -9, 9, M, .2, 'ud')
    for i in range(3): x = -28.8 + i * 19.6; g += bx(x, x + 18.4, 12, 13.1, -8.6, 8.8, M, .2, 'lrb')
    return g + bin_(17.4, 9.6, 15, 'cloth:3d6ea8').at(-19.6, 1.6, .6) + bin_(17.4, 9.4, 15, 'cloth:cf7a35').at(19.6, 13.1, .6) + bin_(17.4, 9.6, 15, 'cloth:4f9a5a').at(0, 1.6, .6)
def wardrobe():
    g = bx(-29.2, 29.2, 3, 82, -14, 12, WARD, .3, 'bud') + bx(-28.6, 28.6, 0, 3, -13.5, 11.4, 'wood:5f3f28', .1, 'bud') + bx(-30, 30, 82, 85, -14, 14, WARD, .6, 'b')
    for s in (-1, 1):
        x0, x1 = sorted((s * .25, s * 28.6)); n = 4; w = (x1 - x0) / n
        for i in range(n): g += bx(x0 + i * w + .05, x0 + (i + 1) * w - .05, 4, 81, 12, 12.6, WARD if (i + s) % 2 else 'wood:9c6e42', .15, 'bud')
        for y0, y1 in ((3.6, 9), (41, 46), (76, 81.5)): g += bx(x0, x1, y0, y1, 12.5, 13.5, WARD, .25, 'b')
        for a, b in ((x0, x0 + 4), (x1 - 4, x1)): g += bx(a, b, 9, 76, 12.5, 13.4, WARD, .2, 'bud')
        g += lathe([(0, 0), (.5, 0), (.4, .5), (.9, .9), (.8, 1.3), (0, 1.5)], DARK, 10, 60).at(pitch=90).at(s * 2.3, 40, 13.3, k=(1, 1, .42))
    return g
def night():
    g = bx(-8, 8, 14.6, 16, -8, 8, BED, .3) + bx(-7.4, 7.4, 1, 2.2, -7.6, 7.2, BEDD, .15) + bx(-7.4, 7.4, 8.4, 9.2, -7.6, 7.2, BEDD, .1, 'lr') + bx(-7.4, 7.4, 2, 15, -7.8, -7.3, BEDD, 0, 'lrudb')
    for s in (-1, 1): g += bx(*sorted((s * 6.6, s * 7.8)), 0, 14.6, -7.8, 7.8, BED, .2, 'ud')
    return g + bx(-6.5, 6.5, 9.4, 14.4, 6.4, 7.4, BED, .25, 'b') + lathe([(0, 0), (.45, 0), (.35, .3), (.7, .6), (0, .8)], DARK, 8, 60).at(pitch=90).at(0, 12, 7.3, k=(1, 1, .7))
def nightlamp():
    return lathe([(0, 0), (2.5, 0), (2.6, .5), (1.2, 1.1), (1.9, 2.6), (2.1, 4), (1.3, 5.6), (.5, 6.3), (.5, 7.4), (0, 7.4)], 'stone:2f6f8f', 16, 60) + lathe([(3.9, 6.9), (2.7, 12)], 'glow:80602f', 18, 80) + lathe([(2.6, 12), (3.8, 6.9)], 'glow:a07a40', 18, 80) + lathe([(0, 7.4), (.9, 8), (1, 9), (0, 10)], 'glow:ffdf9c', 8, 80)
def chest():
    B, T = 'gloss:2b62b4', 'gloss:efb82a'; g = bx(-21.4, 21.4, 1, 13.6, -6.1, 6.1, B, .25, 'ud') + bx(-22, 22, 0, 1.6, -6.5, 6.5, T, .2) + bx(-22, 22, 13.4, 17.2, -6.5, 6.5, B, .7, 'd') + bx(-20, 20, 17.1, 18, -5, 5, 'gloss:2455a0', .25, 'd')
    for x in (-21, 21):
        for z in (-5.6, 5.6): g += bx(x - 1, x + 1, 1.4, 13.5, z - .85, z + .85, T, .2, 'ud')
    for x in (-12, 12): g += quad([(x + a, 7.4 + b, 6.16) for a, b in star(0, 0, 3.6)], T)
    return g + bx(-2, 2, 10.6, 15, 6.1, 6.5, STEEL, .1, 'b') + quad([(a, 7.2 + b, 6.17) for a, b in star(0, 0, 2.6)], 'gloss:e9e4d4')
def window():
    """Around a hole of 70 x 60 in the wall, its lower edge at y = 0, the wall's face at z = 0."""
    M = 'gloss:f1efe9'; g = bx(-39.5, 39.5, 60, 64.6, 0, 1.5, M, .3, 'b') + bx(-41, 41, 64.4, 66, 0, 2.2, M, .3, 'b') + bx(-41.5, 41.5, -2, 0, -3, 4.6, M, .5) + bx(-38.5, 38.5, -6, -2, 0, 1.2, M, .3, 'b')
    for s in (-1, 1): g += bx(*sorted((s * 35, s * 39.5)), 0, 60, 0, 1.5, M, .3, 'bud') + bx(*sorted((s * 34.3, s * 35.1)), 0, 60, -3, .2, M, 0, 'bud')
    g += bx(-35, 35, 59.3, 60.1, -3, .2, M, 0, 'blr') + bx(-1.7, 1.7, 0, 60, -3, .9, M, .3, 'bud')
    for a in (-34.4, 1.6):
        for y0, y1, z in ((0, 31, -1.1), (29, 59.4, -2.3)):
            b = a + 32.8; g += bx(a, b, y0, y0 + 2.6, z - .5, z + .5, M, .15, 'lr') + bx(a, b, y1 - 2.2, y1, z - .5, z + .5, M, .15, 'lr') + bx(a, a + 2.1, y0 + 2.6, y1 - 2.2, z - .5, z + .5, M, .15, 'ud') + bx(b - 2.1, b, y0 + 2.6, y1 - 2.2, z - .5, z + .5, M, .15, 'ud')
        g += bx(a + 15, a + 17.8, 31, 32, -1.2, .1, STEEL, .15)
    return g
def door():
    M = 'gloss:e6e2d8'; g = bx(-17.4, 17.4, .4, 80, 0, .8, 'gloss:d8d3c7', 0, 'blrud')
    for s in (-1, 1): g += bx(*sorted((s * 17.5, s * 21.5)), 0, 80, 0, 1.7, M, .3, 'bud') + bx(*sorted((s * 12.4, s * 17.3)), .4, 79.8, .6, 1.4, M, .2, 'bud')
    g += bx(-21.5, 21.5, 80, 84, 0, 1.7, M, .3, 'b') + bx(-2.4, 2.4, 8, 73, .6, 1.4, M, .2, 'bud')
    for y0, y1 in ((.4, 8), (34, 40), (73, 79.8)): g += bx(-12.4, 12.4, y0, y1, .6, 1.4, M, .2, 'blr')
    return g + bx(13.6, 16, 35.5, 42, 1.4, 1.7, STEEL, .1, 'b') + tube([(14.8, 40, 1.6), (14.8, 40, 3.1), (11.2, 40, 3.2)], .42, STEEL, 8, ends='fr')


# ---------------------------------------------------------------- our own pictures
def art_planet(w, h):
    R = rnd(4); L = [('paper:141d3f', rect(-w, -h, w, h)), ('paper:243a72', turned(disc(0, 0, h * .5, 20), 0, w * .1, h * .05)), ('paper:2f5597', disc(w * .1, h * .08, h * .36, 20))]
    L += [('paper:f6efd2', star(R.uniform(-w / 2, w / 2), R.uniform(-h / 2, h / 2), R.uniform(.25, .7), 4, .35)) for _ in range(9 if low() else 26)]
    c = (w * .02, h * .08); ring = [(math.cos(t) * w * .47, math.sin(t) * w * .15) for t in np.linspace(math.pi, TAU, 7 if low() else 15)]; inner = [(math.cos(t) * w * .37, math.sin(t) * w * .095) for t in np.linspace(TAU, math.pi, 7 if low() else 15)]
    back = [(x, -y) for x, y in ring + inner]; L += [('paper:f2b544', turned(back, 18, *c)), ('paper:e4673a', disc(*c, w * .29, 28)), ('paper:f0924a', turned(clip(disc(0, 0, w * .285, 28), 99, w * .14), 18, c[0] + w * .02, c[1] + w * .06)), ('paper:c24a33', turned(clip(disc(0, 0, w * .25, 24), 99, w * .07), 18, c[0] + w * .05, c[1] - w * .14)), ('paper:ffd36b', turned(ring + inner, 18, *c))]
    return L + [('paper:b9d6ea', disc(-w * .3, -h * .32, w * .1, 18)), ('paper:93b4cf', disc(-w * .32, -h * .3, w * .03, 10)), ('paper:93b4cf', disc(-w * .26, -h * .35, w * .02, 8)), ('paper:2fa79c', disc(w * .34, h * .4, w * .065, 14))]
def rocket(k=1., x=0., y=0., deg=0.):
    T = lambda P: turned(P, deg, x, y, k); return [('paper:ff8a2a', T([(-1, -5), (0, -9), (1, -5)])), ('paper:ffd84a', T([(-.55, -5), (0, -7.4), (.55, -5)])), ('paper:' + RED, T([(-1.3, -2), (-3.2, -5.4), (-1.1, -4.4)])), ('paper:' + RED, T([(1.1, -4.4), (3.2, -5.4), (1.3, -2)])),
        ('paper:f1ede2', T([(-1.1, -5), (1.1, -5), (1.8, -2), (1.7, 1.6), (1, 4.2), (0, 6), (-1, 4.2), (-1.7, 1.6), (-1.8, -2)])), ('paper:' + RED, T([(1.35, 3), (1, 4.2), (0, 6), (-1, 4.2), (-1.35, 3)])), ('paper:2b62b4', T(disc(0, .6, .95, 16))), ('paper:a9dcf2', T(disc(0, .6, .6, 14)))]
def art_rocket(w, h):
    R = rnd(9); k = h * .062; L = [('paper:2b7fb0', rect(-w, -h, w, h)), ('paper:49a5c6', disc(0, -h * .55, h * .62, 24)), ('paper:8fd0d8', disc(0, -h * .62, h * .46, 24))] + [('paper:fff3c8', star(R.uniform(-w / 2, w / 2), R.uniform(0, h / 2), R.uniform(.3, .8), 5)) for _ in range(5 if low() else 12)]
    L += [('paper:f3f0e6', disc(x, y, r, 14)) for x, y, r in ((-w * .36, -h * .43, w * .2), (-w * .1, -h * .48, w * .17), (w * .2, -h * .45, w * .22), (w * .44, -h * .42, w * .15))]; return L + rocket(k, w * .02, h * .06, -14)
def rays(w, h, a, b, n=11, x=0., y=0.): r = w + h; return [(a, rect(-w, -h, w, h))] + [(b, [(x, y), (x + math.cos(t) * r, y + math.sin(t) * r), (x + math.cos(t + math.pi / n) * r, y + math.sin(t + math.pi / n) * r)]) for t in [i * TAU / n for i in range(n)]]
def art_racer(w, h):
    k = w / 30; T = lambda P: turned(P, 6, 0, -h * .06, k); L = rays(w, h, 'paper:f0a51f', 'paper:f7c445', 9 if low() else 13, -w * .2, -h * .1) + [('paper:23252c', [(-w, -h * .33), (w, -h * .2), (w, -h), (-w, -h)]), ('paper:f3efe4', [(-w, -h * .4), (w, -h * .27), (w, -h * .295), (-w, -h * .425)])]
    body = [(-12.2, -2.4), (-12.8, .3), (-11.8, 2.7), (-8.6, 2.9), (-6.4, 4.9), (-2.6, 5.3), (1, 2.9), (9, 1.9), (12.2, .7), (13, -1.2), (12.8, -2.4)]
    L += [('paper:fbe9b4', T(rect(-24, y, -14.5 - i * 1.5, y + .55))) for i, y in enumerate((-1.5, .3, 2.1, 3.9))] + [('paper:d9dde2', T(rect(2.6, 2, 6.6, 4.2))), ('paper:8d949d', T(rect(3, 4.2, 6.2, 5))), ('paper:d9dde2', T([(3, 5), (3.4, 6.5), (5.8, 6.5), (6.2, 5)])), ('paper:' + RED, T(body)), ('paper:8f1a17', T([(-12.2, -2.4), (-12.5, -1.1), (12.9, -1.1), (12.8, -2.4)])), ('paper:bfe6f2', T([(-6.2, 2.9), (-5.3, 4.4), (-2.9, 4.6), (-.7, 2.9)])),
        ('paper:' + YEL, T([(12.4, .3), (8, 1.5), (4.4, 1.1), (6.2, .7), (1.4, .6), (4.6, 0), (-1, -.5), (4.4, -.9), (12.9, -.9)])), ('paper:' + ORA, T([(12.5, 0), (8.6, .9), (6.4, .5), (7.4, .2), (4.6, -.1), (7, -.5), (12.9, -.8)]))]
    for x, r in ((-7.6, 3.5), (8.4, 2.7)): L += [('paper:17181c', T(disc(x, -5.9 + r, r, 22))), ('paper:d9dde2', T(disc(x, -5.9 + r, r * .6, 16))), ('paper:' + ORA, T(disc(x, -5.9 + r, r * .27, 10)))]
    return L
def art_loop(w, h):
    """An orange loop with a small green car in it."""
    R, k, O, D = w * .33, w / 30, 'paper:ef6a1f', 'paper:b8430f'; n = 14 if low() else 28; c = (0, h * .05); arc = lambda r, a, b: [(c[0] + math.sin(t) * r, c[1] - math.cos(t) * r) for t in np.linspace(a, b, n)]
    L = rays(w, h, 'paper:2a66a8', 'paper:3878bd', 9 if low() else 13, *c) + [('paper:f6efd2', star(x * w, y * h, q * k, 5)) for x, y, q in ((-.38, .4, 1.5), (.36, .42, 1.1), (-.1, .45, .8), (.42, .12, .9), (-.43, .1, .8))] + [('paper:f4bd27', disc(*c, R * .5, 24)), ('paper:f6dc7a', star(*c, R * .42, 5))]
    L += [(D, [(w * .02, c[1] - R * 1.02), (w, c[1] - R * 1.32), (w, c[1] - R * 1.62), (-w * .02, c[1] - R * 1.3)])]
    for a, b in ((0, TAU / 3), (TAU / 3, 2 * TAU / 3), (2 * TAU / 3, TAU)): L += [(O if a else D, arc(R * 1.16, a, b) + arc(R * .9, a, b)[::-1]), ('paper:ffe9c9', arc(R * 1.04, a + .2, b - .2) + arc(R * 1.01, a + .2, b - .2)[::-1])]
    L += [(O, [(-w, c[1] - R * 1.32), (w * .08, c[1] - R * .9), (w * .1, c[1] - R * 1.18), (-w, c[1] - R * 1.64)]), ('paper:1f5fd0', rect(c[0] - w * .09, c[1] - R * 1.5, c[0] + w * .09, c[1] - R * 1.14)), ('paper:1f5fd0', [(-w * .07, c[1] - R * 1.45), (w * .07, c[1] - R * 1.45), (w * .13, -h), (-w * .13, -h)])]
    T = lambda P: turned(P, 108, c[0] + R * .87, c[1] + R * .27, k * .5); return L + [('paper:3f9a45', T([(-6, 1), (-6, 3), (-3, 3.4), (-1, 5), (2, 5), (4, 3.2), (6.4, 2.6), (6.6, 1)])), ('paper:bfe6f2', T([(-.8, 3.3), (-.3, 4.4), (1.6, 4.4), (2.8, 3.2)]))] + [('paper:17181c', T(disc(x, 1, 1.5, 12))) for x in (-3.6, 4)]
def art_dino(w, h):
    k = w / 24; T = lambda P: turned(P, 0, 0, -h * .03, k); d = [(-11, 1.5), (-8, .2), (-5, -.6), (-3.4, -3.4), (-4.6, -6.4), (-3.9, -8.4), (-1, -8.4), (-1.9, -7.4), (-1.1, -4.8), (.4, -3.4), (1, -5.4), (.5, -8.4), (3.3, -8.4), (2.6, -7.3), (3, -3), (4.3, -.6), (5.9, -1.4), (6.2, -.7), (5, .8), (5.2, 3.3), (6.6, 4), (9.8, 4.1), (10, 4.9), (7.4, 5.4), (10.4, 5.9), (10.2, 7.6), (8.2, 8.9), (5.4, 9), (3.4, 7.4), (2.2, 4.4), (-.6, 3), (-4.6, 2.1)]
    L = rays(w, h, 'paper:1f8f86', 'paper:2fa79c', 9 if low() else 13, 0, -h * .1) + [('paper:f2b544', disc(0, h * .03, w * .4, 28)), ('paper:145a58', [(-w, -h * .27), (-w * .2, -h * .22), (w * .2, -h * .25), (w, -h * .2), (w, -h), (-w, -h)])]
    return L + [('paper:4f8f35', T(d)), ('paper:8fbf4f', T([(-5, -.6), (-3.4, -3.4), (-.4, -3.3), (3, -2.6), (4.3, -.6), (3.4, 2.6), (0, .6)])), ('paper:f6efd2', T(disc(6.6, 7.4, .75, 10))), ('paper:17181c', T(disc(6.8, 7.4, .36, 8)))] + [('paper:2d6b2a', T([(x - .7, y), (x + .7, y - .1), (x, y + 1.3)])) for x, y in ((-7.5, .9), (-5, 1.9), (-2.4, 2.5), (0, 3.2), (1.9, 4.5), (3, 6.4))]
def art_hills(w, h):
    L = [('paper:f08a4b', rect(-w, -h, w, h)), ('paper:f6b25a', rect(-w, -h, w, h * .18)), ('paper:fbd98a', rect(-w, -h, w, -h * .02)), ('paper:f9efc9', disc(w * .08, h * .05, w * .24, 26))] + [('paper:f6b25a' if y > -.02 else 'paper:fbd98a', rect(-w, h * y, w, h * (y + t))) for y, t in ((.07, .012), (.01, .018), (-.05, .024))]
    return L + [('paper:b0506a', [(-w, -h), (-w, -h * .1), (-w * .3, h * .1), (w * .05, -h * .12), (w * .3, h * .02), (w, -h * .16), (w, -h)]), ('paper:6a3d73', [(-w, -h), (-w, -h * .22), (-w * .1, -h * .12), (w * .25, -h * .26), (w, -h * .12), (w, -h)]), ('paper:33305a', [(-w, -h), (-w, -h * .36), (w * .1, -h * .26), (w, -h * .34), (w, -h)]), ('paper:f3e3bd', [(-w * .16, -h * .5), (w * .2, -h * .5), (w * .1, -h * .37), (w * .17, -h * .3), (w * .14, -h * .3), (w * .05, -h * .37)])]
def poster(fn, w, h, edge='paper:efe9da'):
    g = bx(-w / 2, w / 2, -h / 2, h / 2, 0, .12, edge, 0, 'b') + picture(w - 1.6, h - 1.6, fn(w - 1.6, h - 1.6)).at(z=.19)
    return g + (G() if low() else join(quad([(x + math.cos(a) * .45, y + math.sin(a) * .45, .2) for a in [i * TAU / 8 for i in range(8)]], 'gloss:' + c) for x, y, c in ((-w / 2 + .7, h / 2 - .7, RED), (w / 2 - .7, h / 2 - .7, YEL))))
def pins():
    """A cork board with notes and drawings."""
    g = bx(-24, 24, -13.5, 13.5, 0, .5, 'card:b98a58', 0, 'b') + bx(-24.8, 24.8, 13, 14.4, 0, 1.1, DESK, .2, 'b') + bx(-24.8, 24.8, -14.4, -13, 0, 1.1, DESK, .2, 'b') + bx(-24.8, -23.4, -13, 13, 0, 1.1, DESK, .2, 'bud') + bx(23.4, 24.8, -13, 13, 0, 1.1, DESK, .2, 'bud')
    N = [(-17, 5, 9, 11, -4, 'f2ead2', 'kid'), (-6, 7, 8, 8, 5, 'a9d86e', 'lines'), (4.5, 5, 9.5, 12, -2, 'f4efe2', 'car'), (15.5, 6.5, 8, 7.5, 6, 'f6d65a', 'lines'), (-15.5, -7, 11, 8, 3, 'f4efe2', 'plan'), (-3, -6.5, 7.5, 9, -6, '8ccbe6', 'lines'), (7, -8, 7, 6.5, 4, 'f4a25e', 'lines'), (17, -6, 9.5, 12, -3, 'f2ead2', 'rocket')]
    for i, (x, y, w, h, a, c, what) in enumerate(N):
        L = [('paper:' + c, rect(-w, -h, w, h))]
        if what == 'lines': L += [('paper:5a6070', rect(-w * .36, h * q, w * (.36 if k < 2 else .1), h * q + .28)) for k, q in enumerate((.22, .02, -.18))]
        if what == 'rocket': L += rocket(h * .055, 0, 0, 12)
        if what == 'kid': L += [('paper:f2b544', disc(w * .28, h * .3, 1.1, 10)), ('paper:58a84c', rect(-w, -h, w, -h * .24)), ('paper:cf5a3c', rect(-w * .3, -h * .26, w * .08, h * .06)), ('paper:7a3b2a', [(-w * .38, h * .05), (w * .16, h * .05), (-w * .11, h * .24)])]
        if what == 'car': L += [('paper:2b62b4', [(-3.6, -1.2), (-3.6, .4), (-1.8, .8), (-.9, 2), (1.5, 2), (2.4, .7), (3.7, .3), (3.7, -1.2)]), ('paper:22242a', disc(-2, -1.3, .9, 10)), ('paper:22242a', disc(2, -1.3, .9, 10)), ('paper:' + ORA, rect(-w, -h * .25, w, -h * .21))]
        if what == 'plan': L += [('paper:' + ORA, [(-4, -2.4), (4, -2.4), (4, 2.4), (-4, 2.4)]), ('paper:' + c, [(-2.8, -1.3), (2.8, -1.3), (2.8, 1.3), (-2.8, 1.3)])]
        g += picture(w, h, L, .05).at(roll=a).at(x, y, .6) + (G() if low() else lathe([(.45, 0), (.5, .3), (.3, .6), (0, .65)], 'gloss:' + [RED, '2b62b4', YEL][i % 3], 8, 60).at(pitch=90).at(x, y + h * .42, .75))
    return g


# ---------------------------------------------------------------- books
def book(w, d, t, cover, band, seed=0, art=None, c=.16, title=True):
    """Lies flat: w from the spine (at -x) to the edge, d along the spine, t thick."""
    c = min(c, t * .18); x0, x1, r = -w / 2, w / 2, min(.28, t * .2); P = [(x1, t), (x0 + r, t), (x0, t - r), (x0, r), (x0 + r, 0), (x1, 0), (x1, c), (x0 + .5, c), (x0 + .5, t - c), (x1, t - c)]
    if low(): P = [(x1, t), (x0, t), (x0, 0), (x1, 0), (x1, c), (x0 + .5, c), (x0 + .5, t - c), (x1, t - c)]
    g = plate(P[::-1], d, cover); g += bx(x0 + .5, x1 - .38, c, t - c, -d / 2 + .34, d / 2 - .34, PAGE, 0, 'lud'); X = x0 - .035; R = rnd(seed)
    if title:
        L = d * R.uniform(.34, .5); z = R.uniform(-.06, .1) * d; f = lambda a, b, y0, y1, m: quad([(X, y0, a), (X, y0, b), (X, y1, b), (X, y1, a)], m); g += f(z - L / 2, z + L / 2, t * .28, t * .72, band)
        for q in (-.44, .4): g += f(d * q, d * (q + .035), r, t - r, band)
    if art: g += picture(w - 1, d - 1, art(w - 1, d - 1), .03).flat().at(.2, t + .03, 0)
    return g
def mag(w, d, t, top, side, spine, seed=0):
    """A thin magazine: glossy cover, pages on three sides."""
    g = bx(-w / 2, w / 2, 0, t, -d / 2, d / 2, top, 0); g.p[0].M = ['gloss:' + spine, 'paper:' + side, top, top, 'paper:' + side, 'paper:' + side]; R = rnd(seed)
    if low(): return g
    a = R.uniform(-.3, .1) * d; X = -w / 2 - .03; return g + quad([(X, t * .25, a), (X, t * .25, a + d * .3), (X, t * .78, a + d * .3), (X, t * .78, a)], 'gloss:f4efe0')
COVERS = [('gloss:213f6e', 'gloss:d9b45a', 2.4), ('gloss:a82a28', 'gloss:efdcae', 1.9), ('gloss:2c6b47', 'gloss:e3c677', 2.2), ('gloss:dccdb0', 'gloss:7a4a33', 2.7), ('gloss:d98a24', 'gloss:5a2c1a', 1.6), ('gloss:1f7f86', 'gloss:f0e6c8', 1.8), ('gloss:5d3b78', 'gloss:d8b9e0', 2.0), ('gloss:8c7a68', 'gloss:2e2a28', 2.6)]
MAGS = [('c8362c', 'e9e2d2', 'c8362c'), ('2d6fb0', 'dfdccf', '2d6fb0'), ('e3b02c', 'e9e2d2', 'd89c1e'), ('3d9457', 'dcd8ca', '2f7a46'), ('e7e1d2', 'd9d2c0', '33363d'), ('7b3f8c', 'e4dccb', '6a3379')]
def lying(i): c, b, t = COVERS[i]; return book(12, 15, t, c, b, i)
def magazine(i): a, b, c = MAGS[i]; return mag(12, 15, .8, 'gloss:' + a, b, c, i)
def row(seed, W=18.9):
    """Books side by side, spines to the front, the last one leans."""
    R = rnd(seed); g = G(); x = -W / 2; k = seed; last = W / 2 - 3.2
    while True:
        k += R.randint(1, 3); c, b, _ = COVERS[k % 8]; t = R.uniform(1.1, 2.5); h = R.uniform(10.5, 15.6); d = R.uniform(8.6, 10.5); lean = x + t > last
        if lean: t, h = 1.3, min(h, 13)
        q = book(d, h, t, c, b, seed * 9 + k) if not low() else None
        if low():                                                          # a box: spine in front, pages on top and behind
            q = bx(-d / 2, d / 2, 0, t, -h / 2, h / 2, c, 0); q.p[0].M = [c, PAGE, c, c, PAGE, PAGE]; q += quad([(-d / 2 - .04, t * .25, -h * .2), (-d / 2 - .04, t * .25, h * .22), (-d / 2 - .04, t * .75, h * .22), (-d / 2 - .04, t * .75, -h * .2)], b)
        q = q.tf(lambda V: np.stack([V[:, 1], V[:, 2] + h / 2, -V[:, 0] - d / 2], 1), False)   # spine to +z
        if lean: a = math.degrees(math.asin(min(.9, (W / 2 - x - t) / h * .8))); g += q.at(roll=-a).at(x + .1, t * math.sin(math.radians(a)) * 0 + .02, 4.6); break
        g += q.at(x, 0, 4.6 + R.uniform(-.5, .3)); x += t + .06
    return g
def openbook():
    """Lies open: two curved pages with coloured pictures, our own comic."""
    g = bx(-9.4, 9.4, 0, .16, -6.5, 6.5, 'gloss:b8342b', 0); n = 3 if low() else 7
    page = lambda u, v: (u, .2 + .5 * math.sin(min(1, abs(u) / 9) * math.pi) ** .8 * (1 - .25 * abs(u) / 9), -v)
    P = [(rect(.8, .6, 4.4, 5.7), '3a8fc2'), (rect(4.9, .6, 8.6, 5.7), 'f0a63a'), (rect(.8, -5.7, 8.6, 0), '4c9a55'), (star(2.6, 3.2, 1.5, 9, .6), 'f6e27a'), (disc(6.7, 3, 1.3, 12), 'cf3a2c'), (disc(3, -3, 1.9, 12), 'f4efe0'), (star(6.4, -2.9, 2, 8, .55), 'e4562e')]
    for s in (-1, 1): g += cloth(page, list(np.linspace(0, 9, n) * s)[::s], list(np.linspace(-6.1, 6.1, 2 if low() else 4)), 'paper:f1ead8', [([(u * s, v) for u, v in o][::s], 'paper:' + c) for o, c in (P if s > 0 else [(rect(.8, -5.7, 4.4, 5.7), 'd9543a'), (rect(4.9, .9, 8.6, 5.7), '2f9f95'), (rect(4.9, -5.7, 8.6, .4), '3b4f8f'), (star(2.6, 2.6, 1.7, 7, .5), 'f6d04a'), (disc(2.6, -2.9, 1.5, 12), 'f4efe0'), (disc(6.7, 3.3, 1.5, 12), 'f6e27a'), (star(6.7, -2.6, 1.8, 5), 'f4efe0')])])
    return g
def hidebook():
    """The big book on its edge that hides the way behind it: 15 wide, 18 high, 2 thick."""
    g = book(15, 18, 1.5, 'gloss:1d3f78', 'gloss:f4bd27', 2, None, .22).tf(lambda V: np.stack([V[:, 0], V[:, 2] + 9, V[:, 1] - .75], 1), True)
    g += bx(-6.6, 6.9, 1, 17, .75, .79, 'gloss:f4bd27', 0, 'b') + picture(12.7, 15.2, art_planet(12.7, 15.2), .012).at(.15, 9, .81); return g + bx(-6.6, 6.9, 1, 17, -.79, -.75, 'gloss:f4bd27', 0, 'f') + picture(12.7, 15.2, art_rocket(12.7, 15.2), .012).at(yaw=180).at(.15, 9, -.81)


# ---------------------------------------------------------------- toys and small things
def brick(nx, nz):
    p = 1.05; g = bx(-nx * p / 2 + .02, nx * p / 2 - .02, 0, 1.3, -nz * p / 2 + .02, nz * p / 2 - .02, 'plastic:ffffff', .07, 'd')
    for i in range(nx):
        for j in range(nz): x, z = (i - (nx - 1) / 2) * p, (j - (nz - 1) / 2) * p; g += bx(x - .29, x + .29, 1.3, 1.56, z - .29, z + .29, 'plastic:ffffff', 0, 'd') if low() else lathe([(.34, 1.3), (.34, 1.58), (0, 1.58)], 'plastic:ffffff', 10, 40).at(x, 0, z)
    return g
def sneaker():
    """Canvas shoe, toe towards +z, about 11 long. Left and right are mirrored in the game."""
    L, n = 11., 14 if low() else 28; th = np.arange(n) * TAU / n                                # 0 = toe, then to the left (+x)
    def sole(a, k=1.):
        z = math.cos(a); x = math.sin(a); t = (z + 1) / 2; w = np.interp(t, [0, .12, .35, .62, .8, 1], [1.35, 1.55, 1.45, 1.95, 2.0, 1.75]); return np.array([x * w * k + .35 * math.sin(t * 2.4) - .2, 0, math.copysign(abs(z) ** .92, z) * L / 2 * (k if k < 1 else 1 + (k - 1) * .35)])
    def ankle(a): return np.array([math.sin(a) * 1.25, 0, -2.5 + math.cos(a) * 1.75])
    canvas, white, line, inner = 'cloth:2f4a74', 'rubber:ece8dc', 'rubber:' + RED, 'cloth:d6d2c8'
    up = lambda P, y: P + A(0, y, 0); g = loft([[up(sole(a, .97), 0) for a in th], [up(sole(a, 1.05), .15) for a in th], [up(sole(a, 1.05), 1.25) for a in th], [up(sole(a, 1.), 1.35) for a in th]], white, 50)
    if not low(): g += loft([[up(sole(a, 1.062), .78) for a in th], [up(sole(a, 1.062), 1.0) for a in th]], line, 60, ends='oo')
    K = [0, .12, .26, .45, .65, .85, 1] if not low() else [0, .2, .55, 1]; H = 6.3
    def wall(a, s):
        f = max(0., math.cos(a)) ** 1.3; p = sole(a, .97) * (1 - s) + ankle(a) * s; y = (1.3 + (H - 1.3) * s) * (1 - f) + f * (1.3 + (H + .5 - 1.3) * (.42 * min(1, s / .16) ** .6 + .58 * max(0, (s - .1) / .9) ** 1.5)); b = .35 * math.sin(math.pi * s) * (1 - f); return p + A(math.sin(a) * b, y, -b * .2 if math.cos(a) < 0 else 0)
    rings = [[wall(a, s) for a in th] for s in K]; toe = lambda i, j: 'rubber:e4e0d4' if math.cos(th[j] + TAU / n / 2) > .55 and K[i] < .2 else canvas
    g += loft(rings, canvas, 75, ends='oo', mats=toe) + loft([rings[-1], [p * A(.86, 1, 1) + A(0, .12, -.35 * .0) for p in rings[-1]], [A(p[0] * .8, 3.4, -2.5 + (p[2] + 2.5) * .8) for p in rings[-1]]], inner, 60, ends='of')
    # tongue, laces over it, a loop of the bow on each side
    g += tube([(0, 4.2, 1.1), (0, 5.9, -.35), (0, 7.5, -.75)], [(1.0, .18), (1.05, .2), (.95, .14)], inner, 6, n=4, up=(0, 0, 1), ends='rr')
    for i, s in enumerate((.34, .48, .62, .76, .9)):
        if low() and i % 2: continue
        a, b = wall(-.62, s), wall(.62, s); m = wall(0, s) + A(0, .32, .1); e = A(0, .16, .05); g += G(*tube([a + e, (a + m) / 2 + A(0, .22, 0), m, (b + m) / 2 + A(0, .22, 0), b + e], .15, 'cloth:f4f1e8', 5 if not low() else 3, sharp=80).p)
    k = wall(0, .93) + A(0, .45, .25)
    for s in (-1, 1): g += tube([k, k + A(s * 1.3, .5, .5), k + A(s * 2.1, -.2, 1), k + A(s * 1.3, -.35, .7), k], .13, 'cloth:f4f1e8', 4, n=8) if not low() else G()
    return g
def teddy():
    F, B, N = 'plush:b27a45', 'plush:d9b27c', 'dark:241a16'; g = ell(3.6, 4, 3.2, F, 14, 9).at(0, 3.8, 0) + ell(2.5, 2.9, 1, B, 12, 7).at(0, 3.7, 2.5) + ell(3.1, 2.8, 2.8, F, 14, 9).at(0, 9.3, .4) + ell(1.5, 1.15, 1.1, B, 10, 6).at(0, 8.6, 2.9) + ell(.5, .38, .35, N, 8, 5).at(0, 9.1, 3.9)
    for s in (-1, 1): g += ell(1.15, 1.15, .7, F, 10, 6).at(s * 2.3, 11.6, .1) + ell(.7, .7, .4, B, 8, 5).at(s * 2.3, 11.6, .6) + ell(.34, .38, .25, N, 7, 5).at(s * 1.15, 9.8, 2.95) + ell(1.2, 2.7, 1.25, F, 10, 7).at(s * 3.7, 5.3, 1.1, roll=s * 32, pitch=-30) + ell(1.5, 1.5, 3.1, F, 10, 7).at(s * 2.4, 1.5, 3.4, yaw=s * 18) + ell(1.05, 1.1, .35, B, 8, 5).at(s * 3.3, 1.55, 6.3, yaw=s * 18)
    return g + bx(-1.5, 1.5, 6.3, 7.3, 2.6, 3.1, 'cloth:' + RED, .2)
def guitar():
    half = curve([(0, 0), (4.2, .25), (7, 3), (7.1, 7), (5.2, 10.6), (5, 13), (5.7, 16), (4.7, 18.9), (2, 19.9), (0, 19.9)], 9 if low() else 16); out = [(x, y) for x, y in half[:-1]] + [(-x, y) for x, y in half[::-1][:-1]]
    g = plate(out, 3.6, 'gloss:d99a4c', 'gloss:7a451f', .25, 'gloss:8f5526') + quad([(x, y + 13, 1.84) for x, y in disc(0, 0, 2.5, 18)], 'gloss:5a2f18') + quad([(x, y + 13, 1.88) for x, y in disc(0, 0, 2.05, 18)], BLACK)
    g += bx(-2.6, 2.6, 5, 6, 1.7, 2.3, 'wood:4a2b1a', .12) + bx(-.95, .95, 15.6, 36, 1.6, 2.5, 'wood:5a3722', .15) + plate([(-1, 36), (1, 36), (1.5, 37), (1.35, 41.4), (-1.35, 41.4), (-1.5, 37)], .8, 'wood:6b4228', b=.1).at(0, 0, 1.7)
    if not low(): g += join(bx(-.95, .95, y, y + .14, 2.45, 2.56, STEEL, 0, 'bud') for y in np.linspace(17.5, 35, 10)) + join(tube([(s * 1.3, y, 1.7), (s * 2.2, y, 1.7)], .32, 'metal:d8d2c0', 6) for s in (-1, 1) for y in (37.6, 39, 40.4))
    return g + join(bx(x - .035, x + .035, 5.5, 36.4, 2.58, 2.62, 'metal:d9d6c8', 0, 'bud') for x in (-.66, -.22, .22, .66))
def rug():
    """Round, lies under the tracks: rings of colour, 86 across."""
    bands = [(42.8, NAVY), (38.5, 'd9c9a4'), (36.5, '4f83a6'), (29, 'd9c9a4'), (27.4, 'b9503a'), (19, 'd9c9a4'), (17.2, NAVY), (9, 'dba63a')]; n = 26 if low() else 56; a = np.arange(n) * TAU / n; at = lambda r, y: np.stack([np.sin(a) * r, np.full(n, y), np.cos(a) * r], 1); M = ['cloth:' + NAVY] * 2 + ['cloth:' + c for _, c in bands]
    return loft([at(43, 0), at(43, .3)] + [at(r, .38) for r, _ in bands], '', 40, ends='oo', mats=lambda i, j: M[i]) + quad([(x, .38, -z) for x, z in disc(0, 0, 9, n if not low() else 2 * n)], M[-1])
def pencil(c='f4bd27', L=8.5, r=.3): return lathe([(0, 0), (r * .8, 0), (r * .9, .5, 'metal:c9b27a'), (r, .9, 'gloss:' + c), (r, L - 1.4, 'wood:e0b888'), (r * .28, L - .35, 'dark:2a2a2e'), (0, L)], 'rubber:d98a8a', 6, 30)
def crayon(c): return lathe([(0, 0), (.42, 0), (.42, 3.6), (.2, 4.5), (.14, 4.6), (0, 4.6)], 'plastic:' + c, 10, 40) + lathe([(.445, .8), (.445, 3.1)], 'paper:f2ead6', 10, 60)
def mug():
    g = lathe([(0, 0), (2, 0), (2.15, .3), (2.15, 5), (1.9, 5), (1.9, 1), (0, 1)], 'stone:f0ede4', 16, 40) + lathe([(2.17, 1.6), (2.17, 3.4)], 'gloss:' + TEAL, 16, 60) + tube([(2.1, 4, 0), (3.5, 3.9, 0), (3.6, 1.8, 0), (2.1, 1.3, 0)], .3, 'stone:f0ede4', 6, n=6)
    for i, (c, L) in enumerate((('f4bd27', 8.2), (RED, 7.6), ('2b62b4', 8.6), (GREEN, 7.2), (ORA, 8))): a = i * TAU / 5; g += pencil(c, L).at(roll=-9 * math.cos(a), pitch=9 * math.sin(a)).at(math.cos(a) * .7, .8, math.sin(a) * .7)
    return g
def globe():
    n, m = (12, 7) if low() else (26, 15); w = [np.array([math.sin(i * 1.7 + 1), math.cos(i * 2.3), math.sin(i * 3.1 + 2)]) * (1.6 + i * .5) for i in range(4)]; r = 4.4; rings = [[A(math.sin(math.pi * (i + .02) / (m + .04)) * math.sin(j * TAU / n), -math.cos(math.pi * (i + .02) / (m + .04)), math.sin(math.pi * (i + .02) / (m + .04)) * math.cos(j * TAU / n)) * r for j in range(n)] for i in range(m + 1)]
    def land(i, j): p = (rings[i][j] + rings[i + 1][(j + 1) % n]) / 2 / r; v = sum(math.sin(p @ q * 1.5 + k) for k, q in enumerate(w)); return 'gloss:f2efe6' if abs(p[1]) > .93 else 'gloss:2f7fb5' if v < .35 else 'gloss:6f9f4a' if v < 1.3 else 'gloss:c9a760'
    return loft(rings, '', 80, mats=land).at(roll=20).at(0, 6.9, 0) + lathe([(0, 0), (2.9, 0), (2.7, .6), (.7, 1), (.5, 2.1), (0, 2.1)], DESKD, 14, 50) + tube([(math.sin(a) * 5, 6.9 - math.cos(a) * 5, 0) for a in np.linspace(-.35, math.pi - .35, 11)], .22, 'metal:c9a14a', 5)
def torch():
    """A lantern like a small torch: the upper part shines."""
    return lathe([(0, 0), (.62, 0), (.68, .25), (.55, .8), (.5, 6), (.66, 6.7), (.7, 7.1), (0, 7.1)], 'gloss:' + RED, 12, 40) + lathe([(.52, 2.6), (.56, 2.7), (.56, 3.6), (.52, 3.7)], BLACK, 12, 40) + lathe([(.6, 7.1), (.62, 9.4)], 'glow:ffd84a', 12, 80) + lathe([(.7, 9.4), (.7, 9.7), (.4, 10), (0, 10)], BLACK, 12, 40)
def curtain():
    """Hangs in an opening 20 wide: two halves, parted a little in the middle. One drives through it. Its top is y = 0, it is 18 long."""
    g = G(); n = 9 if low() else 23
    for s in (-1, 1):
        def fn(u, v, s=s): k = v / 18; x = u * (1 - .17 * k ** 1.5); return s * (9.9 - x), -v, (.62 * math.sin(u * 2.2 + s) + .2 * math.sin(u * 4.3)) * (.45 + .55 * k) + .15 * math.sin(k * 4)
        us = np.linspace(0, 9.9, n); q = lambda v0, v1, m, k=2: (lambda c: c if s > 0 else G(*[Part(p.V, [f[::-1] for f in p.F], p.M, p.sharp) for p in c.p]))(cloth(fn, us, np.linspace(v0, v1, k), m, sharp=80))
        for v0, v1, c in ((.2, 12.8, 'c23a30'), (12.8, 14, 'f2e6c6'), (14, 15.2, 'c23a30'), (15.2, 16.4, 'f2e6c6'), (16.4, 17.8, 'c23a30')):
            f = q(v0, v1, 'cloth:' + c, 3 if v1 - v0 > 5 and not low() else 2); g += f + G(*[Part(p.V - A(0, 0, .03), [k[::-1] for k in p.F], p.M, p.sharp) for p in f.p])
    return G().move('m_cloth', (0, 0, 0), g) + tube([(-10, 0, 0), (10, 0, 0)], .3, STEEL, 8)
def cardbox():
    """A long box without ends, the way goes through it: 15 wide, 28 long, inside 13 wide."""
    g = G(); side = 'gloss:3a2c22'
    for s in (-1, 1):
        g += bx(*sorted((s * 6.5, s * 7.36)), 0, 12, -13.96, 13.96, CARD, .1, 'du')
        f = lambda L, s=s: picture(26, 11, L, .02).at(yaw=90 * s).at(s * 7.38, 6.4, 0); g += f([(side, turned([(-1, -2), (1, -2), (1, .6), (2, .6), (0, 3), (-2, .6), (-1, .6)], 0, x, .2, .8)) for x in (-10.5, -7)] + [('gloss:2b62b4', star(0, .6, 3.2)), ('gloss:' + YEL, star(0, .6, 2)), ('gloss:' + RED, [(4.4, -3.6), (5.6, .8), (6.6, -1), (7.8, 3), (9, -.6), (10.2, 1.4), (11.6, -3.6)]), ('gloss:' + YEL, [(5.6, -3.6), (6.4, -1.4), (7.1, -2.2), (7.9, .6), (8.8, -2), (9.8, -1), (10.6, -3.6)])])
    g += bx(-7.5, 7.5, 12, 13, -13.96, 13.96, CARD, .1, 'd') + bx(-6.5, 6.5, 11.98, 12, -14, 14, CARDD, 0, 'lrubf') + quad([(-1.3, 13.03, 14), (1.3, 13.03, 14), (1.3, 13.03, -14), (-1.3, 13.03, -14)], 'gloss:cfa863')
    for s in (-1, 1):                                                        # a marker line around each mouth
        for x0, x1, y0, y1 in ((-7.5, -6.5, 0, 13), (6.5, 7.5, 0, 13), (-6.5, 6.5, 12, 13)): q = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; g += quad([(x, y, s * 13.99) for x, y in (q if s > 0 else q[::-1])], CARDD)
    return g
def ball():
    n, m, r = (12, 7, 1.9) if low() else (24, 13, 1.9); C = ['gloss:' + RED, 'gloss:f4f0e4', 'gloss:2b62b4', 'gloss:f4bd27', 'gloss:f4f0e4', 'gloss:2f9a4a']; f = lambda i: math.pi * (i + .03) / (m + .06); rings = [[A(-math.cos(f(i)), math.sin(f(i)) * math.sin(j * TAU / n), math.sin(f(i)) * math.cos(j * TAU / n)) * r for j in range(n)] for i in range(m + 1)]
    return loft([q[::-1] for q in rings], '', 80, mats=lambda i, j: 'gloss:f4f0e4' if i in (0, m - 1) else C[j * 6 // n])
def shade(c):
    """The head of a desk lamp, its light looks down, middle of the bell at y = 0."""
    return lathe([(1.62, -1.25), (1.7, -1.2), (1.5, -.3), (.95, .6), (.62, 1), (.6, 1.7), (.3, 1.95), (0, 1.95)], c, 18, 50) + lathe([(0, -.1), (1.45, -.35), (1.6, -1.24)], 'gloss:f6ecd0', 18, 60) + lathe([(0, -1.28), (.7, -1.1), (.85, -.6), (.5, -.1)], 'glow:ffe3a0', 12, 80)
def lamp():
    """Hangs on its arm and swings across the road: the head is the origin, the arm goes up to y = 13."""
    C = 'gloss:e8e2d2'; return shade(C) + lathe([(1.71, -1.22), (1.75, -1.05), (1.68, -.85)], 'gloss:' + RED, 18, 50) + join(tube([(x, 1.4, 0), (x, 13, 0)], .15, STEEL, 6) for x in (-.42, .42)) + tube([(-.8, 7, 0), (.8, 7, 0)], .3, DARK, 8) + tube([(-.9, 13, 0), (.9, 13, 0)], .45, DARK, 10) + tube([(-.7, 1.7, 0), (.7, 1.7, 0)], .34, DARK, 8)
def desklamp():
    C = 'gloss:e8e2d2'; a, b, c = A(0, 1.1, 0), A(-5.5, 12, 0), A(4.5, 20.5, 0); g = lathe([(0, 0), (3.3, 0), (3.4, .5), (3, .95), (.8, 1.2), (0, 1.2)], C, 20, 45)
    for p, q in ((a, b), (b, c)): g += join(tube([p + A(0, 0, z), q + A(0, 0, z)], .2, STEEL, 6) for z in (-.5, .5))
    for p in (b, c, a + A(0, .4, 0)): g += tube([p - A(0, 0, .95), p + A(0, 0, .95)], .55, DARK, 10)
    return g + shade(C).at(k=1.75).at(roll=32).at(6.4, 17.9, 0) + tube([c, c + A(.9, -1.2, 0)], .35, DARK, 6)
def ruler():
    """A plank for the ball: 22 long from z = -11 to 11, its top at y = 0."""
    g = bx(-1.7, 1.7, -.3, 0, -11, 11, 'wood:d8a85a', .06)
    for i in range(21 if not low() else 0): z = -10 + i; g += quad([(-1.68, .03, z + .07), (-1.68 + (1.1 if i % 5 == 0 else .6), .03, z + .07), (-1.68 + (1.1 if i % 5 == 0 else .6), .03, z - .07), (-1.68, .03, z - .07)], BLACK)
    return g
def backpack():
    C, D = 'cloth:d2452f', 'cloth:2f3b57'; sq = lambda w, d, y, z=0, n=16: (lambda k: [A(math.copysign(abs(math.cos(a)) ** .55, math.cos(a)) * w / 2, y, z - math.copysign(abs(math.sin(a)) ** .55, math.sin(a)) * d / 2) for a in np.arange(k) * TAU / k])(less(n, .5, 8))[::1]
    g = loft([sq(11, 6.6, 0), sq(12.2, 7.6, 1), sq(12.4, 7.8, 7), sq(11.8, 7.2, 12.5), sq(10, 5.8, 15.6), sq(6, 3.4, 17)], C, 60) + loft([sq(8.6, 2.6, 1.4, 4.2), sq(9.4, 3.4, 2.4, 4.4), sq(9.3, 3.4, 7, 4.3), sq(8.2, 2.4, 8.6, 3.9)], D, 60)
    return g + tube([(-1.8, 16.6, -1), (-1.5, 18.4, -1), (1.5, 18.4, -1), (1.8, 16.6, -1)], .38, D, 6, n=6) + bx(-3.6, 3.6, 7.3, 7.7, 5.9, 6.15, 'metal:d8d2c0', 0) + join(tube([(s * 3.6, 15.4, -2.6), (s * 5.2, 12, -5.2), (s * 5, 6, -5.4), (s * 4.6, 1.4, -3.4)], [(.9, .25)] * 4, D, 4, n=6) for s in (-1, 1)) + bx(-4.9, 4.9, 12.9, 13.3, 3.3, 3.75, 'metal:d8d2c0', 0)
def board():
    """A skateboard standing on its tail, its underside to the front: 31 high."""
    half = [(0, 0), (2.4, .4), (3.7, 2.4), (4, 6), (4, 25), (3.7, 28.6), (2.4, 30.6), (0, 31)]; out = half + [(-x, y) for x, y in half[::-1][1:-1]]; bend = lambda x, y: -.055 * max(0, 7 - y) ** 1.55 - .055 * max(0, y - 24) ** 1.55
    g = plate(out, .55, 'gloss:1f9c94', 'wood:d2a469', 0, 'rubber:26262a', bend if not low() else None)
    z = .33; g += picture(7.4, 24, [('gloss:f4bd27', [(-4, -7), (4, 1), (4, 5), (-4, -3)]), ('gloss:f4efe0', [(-4, -2), (4, 6), (4, 7.4), (-4, -.6)]), ('gloss:' + RED, star(0, 1.5, 3, 5, .45, 10))], .03).at(0, 15.5, z)
    for y in (7, 24): g += bx(-1.1, 1.1, y - 1, y + 1, z, 1.2, STEEL, .1, 'b') + tube([(-3.5, y, 1.5), (3.5, y, 1.5)], .3, STEEL, 6) + join(tube([(s * 2.4, y, 1.5), (s * 3.9, y, 1.5)], 1.05, 'rubber:f0e6c8', 12) for s in (-1, 1))
    return g
def cube(seed):
    """Wooden play block with painted shapes."""
    C = [RED, '2b62b4', YEL, GREEN]; g = bx(-1.7, 1.7, 0, 3.4, -1.7, 1.7, 'wood:dcb27c', .2)
    for i, (yaw, pitch) in enumerate(((0, 0), (90, 0), (180, 0), (270, 0), (0, -90))):
        c, q = C[(i + seed) % 4], [disc(0, 0, .95, 16), star(0, 0, 1.15), [(-1, -.8), (1, -.8), (0, 1)], rect(-.8, -.8, .8, .8)][(i * 3 + seed) % 4]; g += picture(3, 3, [('gloss:' + c, rect(-1.35, -1.35, 1.35, 1.35)), ('wood:e6c08c', rect(-1.12, -1.12, 1.12, 1.12)), ('gloss:' + c, q)], .015).at(z=1.715).at(yaw=yaw, pitch=pitch).at(0, 1.7, 0)
    return g
def spare():
    """A left over piece of track, 22 long, with a blue connector in one end."""
    h = [(5.1, 0), (5.25, .5), (5.2, 1.5), (4.95, 1.62), (4.7, 1.5), (4.55, .55), (4.2, .32)]; P = [(x, y) for x, y in h] + [(-x, y) for x, y in h[::-1]]; return plate(P, 22, 'track:f26a1b').at(0, 0, 0) + bx(-2.2, 2.2, .1, .26, 9, 14, 'track:1f5fd0', .05) + bx(-4.8, 4.8, -.25, .0, 9.6, 11.4, 'track:1f5fd0', .05)
def robot():
    B, D, Y = 'gloss:2fa0a8', 'metal:8d9299', 'glow:ffb63a'; g = bx(-2.5, 2.5, 3, 7.6, -1.7, 1.7, B, .35) + bx(-1.9, 1.9, 8.1, 11, -1.6, 1.6, 'gloss:e8e2d2', .4) + bx(-.7, .7, 7.5, 8.2, -.7, .7, D, 0, 'ud') + tube([(0, 11, 0), (0, 12.4, 0)], .14, D, 5) + ell(.42, .42, .42, 'gloss:' + RED, 8, 5).at(0, 12.6, 0) + bx(-1.5, 1.5, 4.2, 6.6, 1.65, 1.85, 'dark:22242a', .1, 'b')
    for s in (-1, 1): g += quad([(s * .85 + x, 9.8 + y, 1.63) for x, y in disc(0, 0, .48, 12)], Y) + bx(*sorted((s * .5, s * 2.2)), 0, 1.2, -1.6, 2, D, .25) + bx(s * 1.35 - .5, s * 1.35 + .5, 1.2, 3, -.6, .6, 'dark:2e3036', .1, 'ud') + tube([(s * 2.5, 6.9, 0), (s * 3.6, 6.2, .2), (s * 3.7, 4.4, .9), (s * 3.3, 3.6, 2)], .46, 'dark:2e3036', 7, n=6) + ell(.75, .75, .75, D, 8, 6).at(s * 3.3, 3.5, 2.2)
    return g + join(quad([(-.9 + i * .9 + x, 5.4 + y, 1.88) for x, y in disc(0, 0, .3, 8)], 'glow:' + c) for i, c in enumerate((RED, YEL, '3fbf4f'))) + quad([(x, 9 + y, 1.63) for x, y in rect(-.9, -.3, .9, .05)], 'dark:22242a')
def pendant():
    """Paper lamp under the ceiling, its top at y = 0."""
    return tube([(0, 0, 0), (0, -14, 0)], .2, WHITE, 5) + lathe([(0, -31), (4, -30.4), (7.4, -27), (8.6, -22.5), (7.4, -18), (4, -14.6), (0, -14)], 'paper:f4efe2', 20, 80) + lathe([(0, 0), (2, 0), (2, -.9), (0, -1)], WHITE, 12)
def truck():
    """A toy tipper, front towards +z, 15 long."""
    R_, Y_, W_ = 'gloss:' + RED, 'gloss:f2b21c', 'rubber:1f1f22'; g = bx(-2.3, 2.3, 1.7, 2.9, -7, 7, 'dark:2b2d33', .15) + bx(-3, 3, 2.6, 5, 2.4, 7.4, R_, .4) + bx(-2.8, 2.8, 5, 8, 2.4, 6.1, R_, .55, 'd') + bx(-2.3, 2.3, 5.5, 7.4, 6, 6.2, 'glass:20303c', .05, 'b') + bx(-3.3, 3.3, 1.8, 2.8, 7, 7.7, 'metal:c9ccd2', .2)
    for s in (-1, 1): g += quad([(s * 2.83, 5.5, 5.7), (s * 2.83, 5.5, 3.2), (s * 2.83, 7.3, 3.2), (s * 2.83, 7.3, 5.3)][::s], 'glass:20303c') + quad([(s * 2.1 + x, 4.1 + y, 7.44) for x, y in disc(0, 0, .55, 10)], 'glow:8f8566')
    g += bx(-3.4, 3.4, 3.1, 3.7, -7.6, 1.9, Y_, .15) + bx(-3.4, 3.4, 3.7, 7.6, 1.2, 1.9, Y_, .2) + join(bx(*sorted((s * 2.8, s * 3.4)), 3.7, 6.9, -7.6, 1.2, Y_, .2) for s in (-1, 1)) + bx(-3.4, 3.4, 3.7, 6.9, -7.6, -7, Y_, .2) + bx(-3.2, 3.2, 7.4, 8.2, .9, 3.6, Y_, .2)
    for z in (5, -2, -5.4):
        for s in (-1, 1): g += lathe([(0, 0), (1.55, 0), (1.9, .25), (1.9, 1.05), (1.55, 1.3), (1, 1.3), (.95, 1.15, 'gloss:efe6d2'), (0, 1.25)], W_, 14, 40).at(roll=-90 * s).at(s * 2, 1.9, z)
    return g
def crate():
    """An open wooden box full of toys."""
    W_, D_ = 'wood:c08f58', 'wood:a87845'; g = bx(-9, 9, .3, .9, -5.6, 5.6, D_, 0, 'lrbf') + bx(-9, 9, 5, 5.2, -5.6, 5.6, 'cloth:3a3f4c', 0, 'lrbfd')
    for i in range(3):
        y = .3 + i * 3.1
        for s in (-1, 1): g += bx(-9.5, 9.5, y, y + 2.7, *sorted((s * 5.6, s * 6.1)), W_ if i % 2 else D_, .12) + bx(*sorted((s * 9, s * 9.5)), y, y + 2.7, -5.6, 5.6, W_ if i % 2 else D_, .12, 'bf')
    for x in (-8.6, 8.6):
        for z in (-5.2, 5.2): g += bx(x - .4, x + .4, 0, 9.2, z - .4, z + .4, D_, .1, 'd')
    g += ball().at(k=1.75).at(-5, 8.3, .6, yaw=30, roll=25) + robot().at(k=.85).at(5.2, 4.6, -1.2, yaw=-20, roll=-16) + ell(2.3, 2.3, 2.3, 'rubber:2f9f95', 14, 9).at(.6, 7.2, 2.4) + ell(1.8, 1.8, 1.8, 'rubber:' + ORA, 12, 8).at(1.4, 7.6, -2.6) + G(*brick(4, 2).mat('plastic:f4bd27').p).at(-.6, 9, -.2, yaw=40, roll=20) + board().at(k=.5).at(-3, 3.2, -3.4, roll=-22)
    return g
def plane(): return G(Part([(0, 0, 3.4), (0, .9, -2.6), (-2.6, 1.1, -2.6), (2.6, 1.1, -2.6), (-.3, 1.05, -2.6), (.3, 1.05, -2.6)], [(0, 2, 4), (4, 2, 0), (0, 4, 1), (1, 4, 0), (0, 5, 3), (3, 5, 0), (0, 1, 5), (5, 1, 0)], 'paper:f2f0ea', 10))
def socket(): return bx(-1.7, 1.7, -1.7, 1.7, 0, .35, WHITE, .1, 'b') + quad([(x, y, .38) for x, y in disc(0, 0, 1.1, 14)], 'gloss:d2cec4')
def clock():
    g = lathe([(0, 0), (6, 0), (6.2, .5), (5.9, 1.2), (5.5, 1.2), (5.4, .7), (0, .7)], 'gloss:' + RED, 26, 40).at(pitch=90); F = [('dark:22242a', turned(rect(-.14, 4, .14, 4.8), i * 30)) for i in range(12)] + [('dark:22242a', turned([(-.3, -.5), (.3, -.5), (.12, 2.9), (-.12, 2.9)], 52)), ('dark:22242a', turned([(-.25, -.6), (.25, -.6), (.1, 4.2), (-.1, 4.2)], -62)), ('gloss:' + RED, disc(0, 0, .45, 8))]
    return g + picture(11, 11, [('paper:f6f2e6', disc(0, 0, 5.4, 26))] + F, .03).at(z=.75)
def wallstar(): return G(Part([(x, y, 0) for x, y in star(0, 0, 2, 5, .45)] + [(0, 0, .5)], [(i, (i + 1) % 10, 10) for i in range(10)], 'glow:5c5a2c', 10))

MODELS = {'bed': bed, 'desk': desk, 'chair': chair, 'bookcase': bookcase, 'lowshelf': lowshelf, 'wardrobe': wardrobe, 'night': night, 'nightlamp': nightlamp, 'chest': chest, 'window': window, 'door': door, 'rug': rug, 'guitar': guitar,
    'planet': lambda: poster(art_planet, 30, 42), 'racer': lambda: poster(art_racer, 44, 31), 'dino': lambda: poster(art_dino, 30, 40), 'loop': lambda: poster(art_loop, 32, 42), 'hills': lambda: poster(art_hills, 32, 42), 'rocket': lambda: poster(art_rocket, 24, 34), 'pins': pins, 'clock': clock, 'socket': socket, 'wallstar': wallstar, 'pendant': pendant,
    **{f'book{i}': (lambda i=i: lying(i)) for i in range(8)}, **{f'mag{i}': (lambda i=i: magazine(i)) for i in range(6)}, **{f'row{i}': (lambda i=i: row(i + 2)) for i in range(4)}, 'openbook': openbook, 'hidebook': hidebook, 'cardbox': cardbox, 'curtain': curtain, 'torch': torch, 'ball': ball, 'lamp': lamp, 'desklamp': desklamp, 'ruler': ruler,
    'brick24': lambda: brick(4, 2), 'brick22': lambda: brick(2, 2), 'brick23': lambda: brick(3, 2), 'sneaker': sneaker, 'teddy': teddy, 'pencil': pencil, 'crayon': lambda: crayon(ORA), 'crayon2': lambda: crayon('2b62b4'), 'crayon3': lambda: crayon(GREEN), 'mug': mug, 'globe': globe, 'bin': lambda: bin_(24, 11, 20, 'plastic:ffffff') + bx(-12.5, 12.5, 11, 12, -10.5, 10.5, 'plastic:e6e6e6', .3),
    'backpack': backpack, 'board': board, 'cube0': lambda: cube(0), 'cube1': lambda: cube(1), 'cube2': lambda: cube(2), 'spare': spare, 'robot': robot, 'truck': truck, 'crate': crate, 'plane': plane}
# width, height, depth of the boxes the tracks are planned with. The bed's knobs and its ladder may stand out, no road comes near them.
FITS = {'bed': (56.4, 75.7, 99.5), 'desk': (76, 30, 30), 'bookcase': (66, 78, 14), 'lowshelf': (60, 25, 18), 'wardrobe': (60, 85, 28), 'night': (16, 16, 16), 'chest': (44, 18, 13), 'hidebook': (15, 18, 2), 'cardbox': (15, 13, 28), 'torch': (1.4, 10, 1.4)}
