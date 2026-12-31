"""The 24 cities of the board as little toys. Sizes in hundredths of a board space; the front looks to +z, x to the right.
With the whole board on the screen a city is 50 to 90 pixels wide and the ink about 2 hundredths: whatever is thinner than 4 or stands out by less than 2 turns into a black line.
So windows, bands and beams are colours in the wall, and what stands out is few and plump."""
from kit import *

GOLD = 'metal:ffcf52'
IVORY, IVORY2, SHADE = 'stone:f8ecd8', 'stone:e3cfb0', 'stone:7a6355'
LAWN, LAWN2, SAND, SAND2, WATER, PATH = 'paint:9cc45a', 'paint:6f9c40', 'paint:f0d596', 'paint:cfa35c', 'gloss:3f9fcf', 'paint:efd9a8'
LEAF, LEAF2, TRUNK = 'paint:4f9a48', 'paint:3b7d3f', 'wood:8a5a34'
quarter = lambda f, z=0.: sum((f(i).at(0, 0, z).at(yaw=i * 90) for i in range(4)), G())       # the same on all four sides


def kiosk(r, h, mat, dark=SHADE, seg=7, top=None):
    """A little pavilion with a dome; its openings are a dark band."""
    return lathe([(0, 0), (r * .84, 0), (r * .84, h * .10, dark), (r * .84, h * .36, mat), (r * .92, h * .42, top or mat), (r * 1.06, h * .54), (r * .92, h * .72), (r * .42, h * .90), (0, h)], mat, seg, 50)
def cypress(h, r): return lathe([(0, 0), (r, h * .12), (r * .9, h * .45), (0, h)], LEAF2, 5, 60)
def bush(r, seed=0, mat=LEAF): return lump(r, r * .92, r, mat, 8, 5, .16, seed=seed).at(y=r * .72)


def tree(h, r, mat=LEAF, seed=0): return cyl(r * .28, h * .5, TRUNK, 6) + lump(r, r * .95, r, mat, 9, 6, .14, seed=seed).at(y=h - r * .9)
def roof(w, d, h, mat, y=0., out=1.4, ridge=1.): return tier(w, d, [(out, 0), (out, 1.2), (ridge - min(w, d) / 2, h)], mat).at(y=y)          # hipped


# ---------------------------------------------------------------- agra, hyderabad, mumbai, delhi, jaipur, kolkata
def agra():
    g = ground(84, 56, LAWN, LAWN2, p=3.2) + tier(58, 48, [(0, 0), (0, 3.6, IVORY), (0, 6)], IVORY2)
    g += stack(rect(35, 35, c=8), [(17.4, IVORY2), (19.6, IVORY)], IVORY).at(y=5.6)
    g += quarter(lambda i: wall(17, 21.6, 2.6, [(0, 10.4, 16)], IVORY).at(0, 5.6) + hole(11, 16.6, SHADE, 0, 5.6, 3).at(z=-1.3), 18.6)
    g += sum(((hole(5.2, 6, SHADE, 0, 7.4) + hole(5.2, 6, SHADE, 0, 15)).at(0, 0, 19.1).at(yaw=45 + 90 * i) for i in range(4)), G())
    g += lathe([(0, 0), (11, 0, IVORY2), (11, 4.6), (0, 4.6)], IVORY, 12).at(y=25) + dome(12.6, 26, IVORY, 12).at(y=29)
    g += kiosk(4.6, 11, IVORY, seg=6).four(12, 12).at(y=25)
    g += lathe([(0, 0), (3.3, 0), (3, 14, IVORY2), (2.95, 16, IVORY), (2.7, 26, SHADE), (2.65, 28.6, IVORY), (3.5, 30), (0, 37)], IVORY, 6).four(25.4, 20.4).at(y=5.8)
    return g + (cypress(11, 3.4).at(z=9) + cypress(11, 3.4).at(z=-9)).pair(36, 1.2)
def hyderabad():
    S, S2, D = 'stone:f4cd90', 'stone:dcab69', 'stone:7d5133'
    g = ground(76, 56, 'paint:e9b98a', 'paint:c98a5c', p=2.4, seed=2) + lathe([(0, 0), (27, 0), (27, 1), (26, 1.8), (0, 1.8)], S2, 14).at(y=1.2)
    g += quarter(lambda i: wall(33, 25, 4, [(0, 18.5, 21)], S, 4, inner=D).at(0, 2.6), 14.7)
    g += tier(33, 33, [(-3, 26), (1.3, 26, S2), (1.3, 29.4, S), (-.6, 29.4), (-.6, 37.4), (-2.6, 37.4), (-2.6, 35, S2)], S)
    g += quarter(lambda i: sum((hole(5, 5.4, D, x, 30.6) for x in (-8, 0, 8)), G()), 15.9)
    g += lathe([(0, 0), (5, 0), (4.5, 22), (5.8, 24.4), (5.8, 27), (4.2, 28.4, S2), (4.15, 31, S), (3.9, 45, D), (3.9, 49, S), (5, 51), (4.6, 55), (2.2, 59.6), (0, 61.2)], S, 7, 42).four(16.6, 16.6).at(y=2.4) + lathe([(0, 0), (1.5, 1.6), (0, 7)], GOLD, 5, 60).four(16.6, 16.6).at(y=62)
    return g
def mumbai():
    S, S2, T, D = 'stone:edbb74', 'stone:d49a54', 'stone:f7d8a2', 'stone:70462a'
    g = ground(84, 56, WATER, 'gloss:2f82b8', p=3.4) + prism(rect(80, 45, z=-3, c=5), 2.6, 'stone:f0dab0', 'stone:c29a66', .7).at(y=1)
    g += wall(33, 38, 25, [(0, 18.5, 28)], S, 4, inner=D).at(0, 3, -4)
    g += tier(33, 25, [(-1, 34), (.35, 34, S2), (.35, 38, S), (2, 41), (2, 46), (-2.4, 46, T), (-2.4, 43.6)], S).at(z=-4)
    for x in (-1, 1):
        g += tier(21, 21, [(0, 3), (0, 23, S2), (0, 26, S), (1.8, 28.4), (1.8, 33), (-2.4, 33, T), (-2.4, 30.6)], S).at(x * 26.6, 0, -4)
        g += hole(9.4, 15.4, D, x * 26.8, 3, 3).at(z=6.5) + hole(9.8, 15.4, D, 0, 3, 3).at(yaw=90 * x).at(x * 37.1, 0, -4)
    g += lathe([(0, 0), (4.4, 0), (4.4, 34, S2), (4.4, 37, S), (4.3, 44), (5.6, 46.4, T), (5, 50.4), (2.4, 54.4), (0, 56)], S, 8, 42).four(16.6, 12.6).at(0, 3, -4)
    return g
def delhi():
    S, S2, D = 'stone:f3c37c', 'stone:dba65c', 'stone:8a5a30'
    g = ground(82, 54, LAWN, LAWN2, p=2.5, seed=1) + pad(rect(26, 50, c=5), PATH, 2.3)
    for x in (-1, 1): g += tier(13.75, 20, [(1.8, 1.6), (1.8, 6.6), (0, 8.4), (0, 25), (1.3, 26), (1.3, 28.6), (0, 29.6), (0, 42)], S).at(x * 16.1) + (hole(8.6, 14, D, 0, 9.6, 3, False) + hole(6.6, 6.6, D, 0, 31.4, 3, False)).at(yaw=90 * x).at(x * 23)
    g += plate([(9.3, 42), (-9.3, 42)] + bow(18.5, 9.3, 0, 26.6, 8, False, False)[::-1], 20, S, S2) + hole(5.4, 5.4, D, -16.1, 32, 3, False).at(z=10) + hole(5.4, 5.4, D, 16.1, 32, 3, False).at(z=10)
    g += tier(46, 20, [(-1, 40), (.3, 40), (3.2, 43), (3.2, 46.4), (0, 46.4), (0, 51.4, S2), (-3.4, 51.4, S), (-3.4, 55.4)], S) + tier(17, 8.5, [(-1, 55), (-1, 57), (1.6, 58), (1.6, 61.4, S2)], S)
    return g + (tree(17, 6.4, seed=1).at(z=-7) + bush(5, 4, LEAF2).at(1.4, 0, 8)).at(32.6, 1) + (tree(17, 6.4, seed=2).at(z=7) + bush(5, 5, LEAF2).at(-1.4, 0, -8)).at(-32.6, 1)
def jaipur():
    P, P2, W, D = 'stone:f79c7a', 'stone:e58363', 'paint:fff0d8', 'stone:a34a3a'
    g = ground(84, 50, 'paint:f6d59d', 'paint:cf9a5c', p=2.7, seed=3) + tier(76, 23, [(0, 1), (0, 4)], 'stone:fbe0b8').at(z=-4) + tier(16, 31, [(0, 1), (0, 2.8)], 'stone:fbe0b8').at(z=-1)
    # five storeys of bays with little domes, high in the middle; the white bands lie in the wall
    top = [2, 3, 4, 5, 4, 3, 2]; H = 9.6; w = 10.4
    g += plate([(7 * w / 2, 0)] + [q for i, n in enumerate(top) for q in (((3.5 - i) * w, n * H + 2), ((2.5 - i) * w, n * H + 2))] + [(-7 * w / 2, 0)], 10, P, P2, back=P2).at(0, 4, -6)
    for i, n in enumerate(top):
        b = stack([(5.1, -1), (3.4, 5.2), (-3.4, 5.2), (-5.1, -1)], [q for k in range(n) for q in ((k * H + 8, W), (k * H + H, P))] + [(n * H + 2.4, W), (n * H + 4, P)], P, P) + lathe([(0, 0), (5.7, 0), (5.2, 3.4), (2.8, 6.2), (.9, 7.2), (0, 9.8)], P, 7, 60).at(0, n * H + 3.6, .8)
        b += sum((hole(4.2, 5.4, D, 0, k * H + 1.8).at(z=5.2) + (hole(3, 5.4, D, 0, k * H + 1.8, 0).at(yaw=75).at(4.3, 0, 2.2) + hole(3, 5.4, D, 0, k * H + 1.8, 0).at(yaw=-75).at(-4.3, 0, 2.2)) for k in range(n)), G()); g += b.at((i - 3) * w, 4, -1.4)
    return g + bush(4.4, 1).pair(29, 1, 15)
def kolkata():
    W, W2, D = 'stone:faf0de', 'stone:e2cfae', 'stone:80675a'
    g = ground(84, 56, LAWN, LAWN2, p=3.2, seed=4) + tier(75, 39, [(0, 1), (0, 3, W2), (0, 4.8)], W).at(z=-3)
    g += tier(70, 22, [(0, 4), (0, 17), (0, 20), (-1.8, 20, W), (-1.8, 19.6)], W).at(z=-4) + tier(33, 31, [(0, 4), (0, 20, W2), (0, 22, W), (0, 24.6), (-1.8, 24.6, W), (-1.8, 24.2)], W).at(z=-3.4)
    g += wall(17, 24, 3, [(0, 10.4, 17)], W, 3, False, top=[(8.5, 21.6), (5, 24.6), (0, 27), (-5, 24.6), (-8.5, 21.6)]).at(0, 4, 13) + hole(11, 17.4, D, 0, 4.4, 3, False).at(z=12) + sum((hole(4.8, 10, D, x, 7, 2, False) for x in (-12.6, 12.6)), G()).at(z=12.1)
    for x in (-1, 1):
        for z in (-1, 1): g += stack(rect(15, 14), [(17, W2), (19, W), (22.6, W2)], W).at(x * 29.4, 4, z * 10.6 - 3.8) + kiosk(6.4, 16, W, D, 7).at(x * 29.4, 26.4, z * 10.6 - 3.8)
        g += sum((hole(5.6, 5.6, D, 0, y, 2, False) for y in (6.4, 14.2)), G()).at(x * 29.4, 0, 13.8) + sum((hole(5.6, 5.6, D, z, y, 2, False) for y in (6.4, 14.2) for z in (-10.6, 10.6)), G()).at(yaw=90 * x).at(x * 36.9, 0, -3.8) + hole(4.4, 9, D, x * 19.4, 6.6, 2, False).at(z=7)
    g += lathe([(0, 0), (11, 0, D), (11, 5, W), (12.4, 7), (12.4, 9.4, W2), (0, 9.4)], W, 12).at(0, 24, -3.4) + dome(12, 20, W, 12, spike=.34).at(0, 33, -3.4)
    return g


# ---------------------------------------------------------------- lucknow, ahmedabad, pune, bengaluru, mysuru, chennai
def lucknow():
    S, S2, W, D = 'stone:f6d590', 'stone:e0b066', 'stone:fff4da', 'stone:7f5230'
    g = ground(84, 52, 'paint:dccb84', 'paint:a98f4a', p=2.7, seed=5) + pad(oval(26, 22, 10, 0, 14), PATH, 2.4)
    # the great half dome: arches one behind the other, each smaller and darker; the first one with a crown of petals
    a = bow(41, 45, n=6)[1:-1]; crown = [(20.5, 0)] + [(x * (1 if i % 2 else 1.17), y * (1 if i % 2 else 1.09)) for i, (x, y) in enumerate(a)] + [(-20.5, 0)]
    gate = lambda out, gw, gh, th, m, inner: plate([(-gw / 2, 0)] + bow(gw, gh, n=5)[::-1][1:-1] + [(gw / 2, 0)] + out, th, m, inner).at(y=1.6)
    g += gate(crown, 30, 37, 7, W, S2).at(z=5) + gate(bow(36, 42, n=5), 22, 29, 6, S, S2) + gate(bow(33, 40, n=5), 14, 20.5, 6, 'stone:c98c45', S2).at(z=-4.4) + plate(bow(30, 38, n=4), 4, 'stone:a8683a', S2).at(0, 1.6, -8) + hole(9, 15.5, D, 0, 1.6, 3).at(z=-6)
    for x in (-1, 1):
        g += tier(14, 16, [(0, 1.6), (0, 24, S2), (0, 26.6, S), (0, 29.4), (-1.8, 29.4, S2), (-1.8, 29)], S).at(x * 25.6, 0, -2) + hole(8, 12, D, x * 25, 3, 3).at(z=6) + hole(8, 6.6, W, x * 25, 16.6).at(z=6)
        g += lathe([(0, 0), (5.6, 0), (5, 25), (6.4, 27.4), (6.4, 30, D), (4.6, 30, D), (4.5, 35, S), (5.6, 37), (0, 37.4)], S, 8).at(x * 34, 1.6, -1) + dome(5.8, 12, W, 8, neck=.8).at(x * 34, 38.6, -1)
    return g + kiosk(6, 14, W, D, 8).at(0, 43.6, -3.4)
def ahmedabad():
    S, S2, D, R, Y = 'stone:f6cb84', 'stone:dda257', 'stone:80502c', 'cloth:ea4a3d', 'cloth:ffd24a'
    g = ground(84, 52, 'paint:efcf96', 'paint:c08e52', p=2.8, seed=6) + pad(rect(74, 24, c=4), 'stone:f8e4ba', 2.6)
    g += wall(70, 30, 13, [(0, 16.5, 24.5), (-22.8, 13, 20.5), (22.8, 13, 20.5)], S, 4, inner=S2).at(y=2.6)
    g += tier(70, 13, [(-1, 32), (.4, 32, S2), (1.6, 33.6), (1.6, 36.4, S)], S) + plate([(-35, 0), (35, 0)] + merlons(70, 1.8, 7, 4, .62), 12.6, S).at(y=36)
    g += lathe([(0, 0), (4.2, 0), (4.2, 5, S), (3.7, 6), (3.7, 17, S), (3.7, 20, S2), (3.7, 30), (4.9, 32.4), (4.9, 35.6), (3.8, 37), (3.6, 41), (0, 47)], S2, 7, 42).four(11.8, 6.8).at(y=2)
    for x in (-1, 1): g += hole(6.4, 11, D, 0, 6, 3).at(yaw=90 * x).at(x * 35)
    # the kite is held from the roof
    kite = G(Part([(0, 13, .8), (10.5, 1, .8), (0, -12, .8), (-10.5, 1, .8), (0, 1, 2.2), (0, 13, -.8), (10.5, 1, -.8), (0, -12, -.8), (-10.5, 1, -.8)], [(0, 3, 4), (1, 0, 4), (2, 1, 4), (3, 2, 4), (5, 6, 7, 8), (0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (3, 0, 5, 8)], [R, Y, R, Y, R, R, R, R, R], 20)) + plate([(-4.6, -17.6), (4.6, -17.6), (0, -11)], 1.6, Y)
    return g + kite.at(pitch=-32, roll=12, k=1.14).at(-8, 57.4, 5) + tube([(-7, 56, 5), (6, 48, 7), (19, 41, 2)], .95, 'cloth:fff3dc', 4, 5) + cyl(3.4, 5, R, 8).at(19.4, 37.4, 1)
def pune():
    B, B2, K, W, D, T, C = 'stone:d8b490', 'stone:bb9068', 'stone:ea9a62', 'wood:9a5a32', 'wood:5b3320', 'paint:d9573c', 'stone:fbe6bf'
    g = ground(84, 54, LAWN, LAWN2, p=2.9, seed=7) + pad(rect(20, 26, 0, 13, 3), PATH, 2.4)
    for x in (-1, 1):
        g += box(19, 25, 13, B, 0).at(x * 31, 1.4, -5) + plate([(-9.5, 0), (9.5, 0)] + merlons(19, 3, 3, 4.4, .6), 13.8, K).at(x * 31, 24.4, -5)
        g += lathe([(0, 0), (11.4, 0), (10, 20, B2), (10, 22.6, K), (9.8, 27), (11.2, 29.4), (11.2, 33.4), (8.2, 33.4), (8.2, 31.6), (0, 31.6)], B, 11, 35).at(x * 17.4, 1.4, 1) + sum((box(4.6, 4, 3.4, K, 0).at(0, 34, 9.2).at(yaw=q) for q in range(0, 360, 60)), G()).at(x * 17.4, 0, 1)
        g += sum((hole(3.6, 6, D, 0, 13).at(0, 0, 10.6).at(yaw=x * q) for q in (15, 75)), G()).at(x * 17.4, 0, 1)
    g += wall(20, 31, 14, [(0, 14, 23.6)], B, 4, inner=B2).at(0, 1.4, -2) + plate(bow(14, 23.6, n=4), 2.4, W).at(0, 1.4, 1.4) + (hole(1.4, 22.4, D, 0, 1.6, 0) + sum((hole(2, 2, 'metal:ffcf52', x, y, 0) for x in (-3.8, 3.8) for y in (5, 10.6, 16.2)), G())).at(z=2.6)
    # the hall above the gate
    g += stack(rect(23, 15), [(4, C), (13.4, C)], W).at(0, 32, -1) + sum((hole(5.4, 7, D, x, 36.6, 2).at(z=6.5) for x in (-7, 0, 7)), G()) + sum((hole(5, 7, D, z, 36.6, 2).at(yaw=90 * x).at(x * 11.5, 0, -1) for x in (-1, 1) for z in (-3.6, 3.6)), G()) + tier(23, 15, [(1.4, 0), (1.4, 1.6), (-6, 9)], T).at(0, 45, -1)
    return g + rod((0, 52, -1), (0, 69, -1), 1.1, W, 5) + plate([(0, 0), (14, 3.6), (9.6, 5.2), (14, 8.4), (0, 9.8)], 1.6, 'cloth:ff9a2e').at(.6, 58.6, -1)
def bengaluru():
    S, S2, D, C = 'stone:f8e7c0', 'stone:e4cd9a', 'stone:86808a', 'stone:fff6e0'
    g = ground(84, 56, LAWN, LAWN2, p=3.2, seed=8) + tier(76, 31, [(0, 1), (0, 6)], S2).at(z=-7)
    g += tier(72, 24, [(0, 5), (0, 23, S2), (0, 25, S), (0, 27), (-1.8, 27, S), (-1.8, 26.6)], S).at(z=-8) + tier(30, 26, [(0, 5), (0, 29, S), (1.4, 31), (1.4, 34), (-1.4, 34, S), (-1.4, 33.6)], S).at(z=-5)
    # wide stairs and four thick columns
    g += ribbon([[(x, 0, 26), (x, 2.6, 26), (x, 2.6, 23), (x, 4.6, 23), (x, 4.6, 20), (x, 6.6, 20), (x, 6.6, 6), (x, 0, 6)] for x in (-14.5, 14.5)], [[C, S2, C, S2, C, S2, C, S2]])
    g += hole(27, 21, D, 0, 7, 0).at(z=8) + sum((lathe([(0, 0), (2.3, 0), (2, 2), (1.9, 18.6), (2.8, 22), (0, 22)], C, 7).at(x, 6.4, 13) for x in (-11, -3.7, 3.7, 11)), G()) + tier(28, 9, [(0, 28), (1, 29.4), (1, 33.6), (0, 34)], S).at(z=11.4)
    for x in (-1, 1):
        g += sum((hole(6.4, 6, D, x * u, y, 0) for u in (20.8, 30) for y in (7.6, 15.6)), G()).at(z=4) + sum((hole(5.2, 6, D, u, y, 0) for u in (-7, 0, 7) for y in (7.6, 15.6)), G()).at(yaw=90 * x).at(x * 36, 0, -8)
        g += sum((kiosk(5.8, 15, S, D, 7, C).at(x * 28.6, 26.8, z) for z in (-14, -1.8)), G()) + bush(3.8, 2 + x, 'paint:e2553f').at(x * 26, .8, 14.6) + bush(4, 5 + x).at(x * 33.6, .8, 13)
    return g + lathe([(0, 0), (9.6, 0, D), (9.6, 5, C), (11, 7), (0, 7.4)], S, 12).at(0, 33.4, -5) + dome(10.6, 15.6, C, 12, spike=.4).at(0, 40, -5)
def mysuru():
    S, S2, R, D, W = 'stone:fbe0a8', 'stone:e8bf76', 'paint:d8475c', 'stone:9a5a3e', 'stone:fff4d8'
    g = ground(84, 54, 'paint:efcf94', 'paint:c49a58', p=3, seed=9) + pad(rect(62, 11, 0, 17.6, 3), LAWN, 2.4) + tier(77, 33, [(0, 1), (0, 4.6)], W).at(z=-5)
    g += tier(74, 26, [(0, 4), (0, 23, W), (0, 25.4, S), (0, 27.6), (-1.8, 27.6, S), (-1.8, 27.2)], S).at(z=-6) + tier(54, 5, [(0, 4), (0, 20, W), (1.4, 21.4), (1.4, 24.6)], S).at(z=8.6)
    g += sum((hole(6, 12.6, D, x, 5, 2) for x in (-22, -14, 14, 22)), G()).at(z=11.1) + hole(13, 14.6, W, 0, 5, 3).at(z=11.1) + hole(9.4, 12.4, D, 0, 5, 3).at(z=11.5)
    # middle tower with the golden dome
    g += tier(20, 18, [(0, 25), (0, 38, W), (1.4, 39.4), (1.4, 42, S)], S).at(z=-3) + sum((hole(4.8, 8, D, x, 28.6) for x in (-6, 0, 6)), G()).at(z=6) + sum((hole(5, 8, D, u, 28.6).at(yaw=90 * x).at(x * 10, 0, -3) for x in (-1, 1) for u in (-4, 4)), G())
    g += lathe([(0, 0), (6.8, 0, D), (6.8, 4, S), (7.8, 5.4), (0, 5.8)], S, 10).at(0, 41.6, -3) + dome(7.8, 13, 'metal:ffc845', 10, spike=.36).at(0, 46.4, -3)
    for x in (-1, 1):
        for z in (-1, 1): g += lathe([(0, 0), (7.2, 0), (7.2, 22, W), (7.2, 24.4, D), (7.2, 30, S), (8.2, 32.4), (0, 33)], S, 7, 40).at(x * 32, 3.6, z * 9.4 - 5.6) + dome(7.6, 13, R, 8, spike=.4).at(x * 32, 36, z * 9.4 - 5.6)
        g += kiosk(5, 12, S, D, 6, R).at(x * 17, 24, 8.4) + hole(5, 8, D, x * 32, 9).at(z=11) + sum((hole(5, 8, D, u, 9) for u in (-9.4, 9.4)), G()).at(yaw=90 * x).at(x * 39.1, 0, -5.6)
    return g
def chennai():
    R, R2, W, D, T = 'stone:e2553d', 'stone:c94431', 'paint:fff3dc', 'stone:6a2a22', 'paint:6f939a'
    g = ground(84, 52, 'paint:ecd7ac', 'paint:b9996a', p=3.1, seed=10) + pad(rect(60, 9, 0, 18, 3), LAWN, 2.4)
    g += tier(72, 21, [(0, 1), (0, 4, R), (0, 14, W), (0, 16.4, R), (0, 25, W), (0, 27.6)], W).at(z=-5) + tier(72, 21, [(.6, 27), (.6, 28.4), (-9.6, 36.6)], T).at(z=-5)
    for x in (-1, 1):
        g += tier(15, 28, [(0, 1), (0, 4, R), (0, 15, W), (0, 17.4, R), (0, 30, W), (0, 33)], W).at(x * 31.5, 0, -4) + tier(15, 28, [(1.4, 32.6), (1.4, 34.4), (-6.6, 45)], T).at(x * 31.5, 0, -4)
        g += sum((hole(8, 10, W, x * 31.5, y) for y in (4.4, 18.6)), G()).at(z=10) + sum((hole(5, 7.6, D, x * 31.5, y) for y in (4.6, 18.8)), G()).at(z=10.4) + sum((hole(5.2, 8, D, u, y) for y in (5, 19.4) for u in (-8.4, 0, 8.4)), G()).at(yaw=90 * x).at(x * 39, 0, -4) + sum((hole(5.6, 7.6, D, x * u, y) for y in (5, 17.2) for u in (12.6, 20)), G()).at(z=5.5)
    g += bush(3.8, 1).pair(17.5, 1, 18) + bush(3, 2, 'cloth:ffc93c').pair(10.6, 1, 18.6)
    # the clock tower
    g += tier(16, 16, [(0, 1), (0, 4, R), (0, 25, W), (0, 27.6, R), (0, 39, W), (1.4, 41, R), (0, 41), (0, 53, W), (1.8, 55), (1.8, 57, T), (-6.6, 68)], W).at(z=4) + lathe([(0, 0), (1.6, 1.4), (0, 5)], GOLD, 5, 60).at(0, 66.4, 4)
    g += hole(12, 18, W, 0, 2.4, 3).at(z=12) + hole(7.6, 13.6, D, 0, 2.4, 3).at(z=12.4) + sum((hole(6, 8, D, 0, 29.4).at(0, 0, 8).at(yaw=q) for q in (0, 90, -90)), G()).at(z=4)
    disc = lambda r, m, z: G(Part([(math.cos(q) * r, math.sin(q) * r, z) for q in np.arange(12) * TAU / 12], [tuple(range(12))], m)); clock = disc(5.6, D, .3) + disc(4.6, W, .6) + (hole(1.5, 3.8, D, 0, 0, 0, out=.9).at(roll=-55) + hole(1.5, 3.2, D, 0, 0, 0, out=.9).at(roll=35)).at(0, -.6)
    return g + sum((clock.at(0, 47, 8).at(yaw=q) for q in (0, 90, -90)), G()).at(z=4)


# ---------------------------------------------------------------- patna, amritsar, chandigarh, nagpur, goa, kochi
def palm(h, lean, n=7, L=19, seed=0):
    """Bent trunk and drooping leaves."""
    g = tube([(0, 0, 0), (lean * .25, h * .38, 0), (lean * .62, h * .72, 0), (lean, h, 0)], [3.1, 2.4, 2.1, 2.2], 'wood:bd8850', 6, 5)
    leaf = tube([(0, 0, 0), (0, 3.4, L * .4), (0, 1.4, L * .78), (0, -6.4, L)], [(2.6, 1.3), (5.8, 1.3), (4.8, 1.2), (.8, 1)], LEAF, 4, up=(0, 1, 0), sharp=45)
    return g + sum((leaf.swap(**{LEAF.split(':')[1]: (LEAF, LEAF2)[i % 2]}).at(yaw=i * 360 / n + seed * 20, k=(1, 1, 1 - .12 * (i % 2))) for i in range(n)), G()).at(lean, h, 0) + ell(2.8, 2.8, 2.8, 'wood:7a4c28', 6, 4).at(lean + 1.6, h - 2, 2)
def hull(L, W, H, mat, inner, rim=None, rise=.7, sharp=1.7, m=8, y0=.5):
    """An open boat along x: round belly, raised ends. y0: height of its floor as a part of H."""
    t = np.linspace(-1, 1, m + 1); w = W / 2 * np.maximum(0, 1 - np.abs(t) ** 2.2) ** (1 / sharp) + .35; up = H * (1 + rise * np.abs(t) ** 3); idx = [(i, 1) for i in range(m + 1)] + [(i, -1) for i in range(m, -1, -1)]; N = len(idx); V = []
    for kx, kz, y in ((.74, .42, lambda i: 0 * up[i] + H * rise * .5 * abs(t[i]) ** 3), (1, 1, lambda i: up[i]), (.95, .78, lambda i: up[i]), (.86, .62, lambda i: H * y0 + H * rise * .4 * abs(t[i]) ** 3)): V += [(t[i] * L / 2 * kx, y(i), s * w[i] * kz) for i, s in idx]
    F, M = [], []
    for l in range(3):
        for i in range(N): F.append((i + l * N, (i + 1) % N + l * N, (i + 1) % N + l * N + N, i + l * N + N)); M.append((mat, rim or mat, inner)[l])
    for l, m2 in ((0, mat), (3, inner)):
        for i in range(m): a, b, c, d = i, i + 1, N - 2 - i, N - 1 - i; q = tuple(e + l * N for e in (a, b, c, d)); F.append(q[::-1] if l == 0 else q); M.append(m2)
    return G(Part(V, F, M, 50))
def patna():
    S, S2, B, D = 'stone:fdeccb', 'stone:e6ca98', 'stone:dd8a56', 'stone:7d4a30'
    g = ground(82, 56, LAWN, LAWN2, p=2.4, seed=11) + lathe([(0, 0), (26.8, 0), (26.8, 3), (0, 3.4)], S2, 16).at(-3, .8, -1) + pad(rect(11, 8, -3, 23), PATH, 2.4)
    P = [(24.6, 0), (25, 5), (24.4, 12), (22.4, 20), (18.8, 27.4), (13.4, 33.4), (7.2, 37), (4.6, 38)]; g += lathe([(0, 0)] + P + [(4.6, 40.6, S2), (5, 42.4, S), (3, 45), (0, 46)], S, 18, 60).at(-3, 4, -1)
    r = lambda y: float(np.interp(y, [p[1] for p in P], [p[0] for p in P]))
    # two stairs that climb round the house, one on each side, light and dark steps
    n = 16
    for s in (-1, 1):
        cut = []
        for i in range(n + 1): y = 1.6 + i * 2.2; a = math.radians(s * (25 + i * 9.6)); u = A(math.sin(a), 0, math.cos(a)); R = r(y); w = 4.4 - 1.6 * i / n; cut.append([u * (R - 2.4) + A(0, y - 3.4, 0), u * (R + w) + A(0, y - 3.4, 0), u * (R + w) + A(0, y + 1.6, 0), u * (r(y + 1.6) - 1) + A(0, y + 1.6, 0)])
        g += ribbon(cut, [[B, B, ('stone:f6b67e', 'stone:e08a52')[i % 2], B] for i in range(n)]).soft(25).at(-3, 3.6, -1)
    g += wall(13, 17, 4, [(0, 8, 12.5)], S2, 3).at(-3, 3.4, 23.4) + hole(9, 13.2, D, -3, 3.4, 3).at(z=22.6)
    return g + tree(21, 7.4, seed=4).at(31.6, 1, -7) + bush(5, 6, LEAF2).at(31, 1, 7) + bush(4, 3).at(-33, 1, 12)
def sheaf(k=1., seed=0):
    """A bundle of wheat, tied in the middle, with a few fat ears."""
    Y, Y2, R = 'cloth:ffdc74', 'cloth:f0bb4c', 'cloth:e2483d'; g = lathe([(0, 0), (7.4, 0), (4.4, 13, R), (4.4, 17, Y2), (7.6, 26), (0, 29)], Y2, 8, 60)
    ear = lathe([(0, 0), (3, 4), (2.4, 10), (0, 15)], Y, 5, 60)
    return (g + sum((ear.at(pitch=30).at(0, 22, 4.4).at(yaw=i * 72 + seed * 9) for i in range(5)), G()) + ear.at(0, 25, 0)).at(k=k)
def amritsar():
    R, W, K, C = 'gloss:e2432f', 'gloss:fff0cf', 'wood:7a4526', 'cloth:fff6e0'
    g = ground(84, 54, 'paint:f0c964', 'paint:b98a36', p=2.5, seed=12) + pad(oval(52, 34, 14, 0, 4), LAWN, 2.4)
    # the drum lies on two wooden blocks, its skins look left and right; the ropes are a pattern in the barrel
    d = lathe([(0, 0), (11, 0, K), (12.6, 1), (12.6, 4.4, GOLD), (12.9, 6.6)], C, 16, 40) + lathe([(12.9, 29.4, GOLD), (12.9, 29.4), (12.6, 31.6, K), (12.6, 35), (11, 36, C), (6.6, 36.2, 'wood:3b2620'), (0, 36.3)], GOLD, 16, 40)
    n = few(16); ring_ = lambda q, y, o: [A(math.sin((i + o) * TAU / n) * q, y, math.cos((i + o) * TAU / n) * q) for i in range(n)]; L = [ring_(12.9, 6.6, 0), ring_(15.2, 14, .5), ring_(15.2, 22, 0), ring_(12.9, 29.4, .5)]; V, F, M = [q for l in L for q in l], [], []
    for l in range(3):
        for i in range(n):
            j = (i + 1) % n; a, b, c, e = l * n + i, l * n + j, (l + 1) * n + i, (l + 1) * n + j
            F += [(a, b, c), (b, e, c)] if l % 2 == 0 else [(a, b, e), (a, e, c)]; M += [(W, R), (R, W), (W, R)][l]
    d += G(Part(V, F, M, 60)).at(yaw=0)
    g += (d.at(0, -18, 0).at(roll=-90).at(0, 20, 0) + box(7, 6.8, 20, K, 0).pair(10, 1.6)).at(yaw=14).at(-1, 0, 3)
    g += tube([(-14, 3.6, 23), (2, 3.9, 24), (9, 4.8, 22.4), (12, 7, 20)], [1.5, 1.4, 1.6, 1.8], 'wood:d99a55', 5, 5)
    return g + sheaf(1.12, 1).at(28.6, 1.4, -6) + sheaf(1.2, 2).at(-28, 1.4, -8) + sheaf(.84, 3).at(-30.6, 1.4, 11)
def chandigarh():
    R, R2, R3, W, D = 'cloth:ee4668', 'cloth:d92b52', 'cloth:b81e45', 'stone:f7efe0', 'stone:7d8790'
    g = ground(84, 56, LAWN, LAWN2, p=2.4, seed=13) + pad(oval(40, 38, 14, -16, 0), PATH, 2.4) + lathe([(0, 0), (15.6, 0), (15.6, 2.4), (14.4, 3.4, 'paint:8a5a3a'), (0, 3.8)], W, 14).at(-16, 1, 0)
    def leafs(w, h, th, tilt, r, y, n, m, start): return sum((ell(w, h, th, m, 8, 4).tf(lambda V: V + np.stack([0 * V[:, 0], 0 * V[:, 0], -V[:, 0] ** 2 / w * .55 + np.clip(V[:, 1] / h, 0, 1) ** 2 * w * .24], 1)).at(0, h * .8, 0).at(pitch=tilt).at(0, y, r).at(yaw=start + i * 360 / n) for i in range(n)), G())
    rose = lathe([(0, 0), (3, 1), (7.6, 6), (8, 12), (0, 13)], R3, 8, 70) + leafs(9.6, 8.4, 1.9, 52, 5.4, 1.4, 5, R, 0) + leafs(7.8, 8, 1.8, 28, 4.6, 4.4, 5, R2, 36) + leafs(5.4, 6.4, 1.6, 10, 3.3, 8.4, 3, R, 10) + lathe([(0, 0), (3, 2), (2.8, 7), (1, 10), (0, 10.4)], R3, 6, 70).at(y=9.6)
    g += tube([(0, 3, 0), (1, 14, .6), (0, 25, 0)], [2, 1.7, 2], LEAF2, 6).at(-16) + rose.at(pitch=8).at(-16, 24, 0)
    leaf = tube([(0, 0, 0), (0, 4, 6), (0, 4.4, 12), (0, 1, 18)], [(1, 1), (5.4, 1.2), (4.8, 1.1), (.5, .9)], LEAF, 4, up=(0, 1, 0), sharp=45); g += leaf.at(0, 9, 0, yaw=60).at(-16) + leaf.at(0, 11, 0, yaw=190).at(-16) + leaf.at(0, 8, 0, yaw=-55).at(-16)
    # low pavilion of concrete with an upswept roof
    g += tier(27, 30, [(0, 1), (0, 3.4), (-1, 3.4)], W).at(24.6, 0, -4) + box(12, 11, 18, D, 0).at(26, 3, -5) + sum((hole(6, 11, c, z, 3.4, 0).at(yaw=90).at(32.1, 0, -4) for c, z in (('paint:f4b23a', -4), ('paint:3f8fca', 3.4))), G()) + sum((hole(5.4, 11, c, x, 3.4, 0).at(z=4.1) for c, x in (('paint:f4b23a', 29), ('paint:e2553f', 23))), G()) + sum((box(3.4, 13, 3.4, W, 0).at(24.6 + x, 3, -4 + z) for x in (-11, 11) for z in (-12.4, 12.4)), G())
    g += plate([(-15.4, 4.6), (-12, 1.4), (-6, 0), (6, 0), (12, 1.4), (15.4, 4.6), (15.4, 7.2), (11.6, 4), (6, 2.6), (-6, 2.6), (-11.6, 4), (-15.4, 7.2)], 33, W).at(24.6, 15, -4)
    return g + sum((bush(3.9, i, m).at(x, 1, z) for i, (x, z, m) in enumerate(((9, 20.6, 'cloth:ffc93c'), (19, 21, R), (29, 18.6, 'cloth:ffffff')))), G())
def nagpur():
    O, O2, W, W2 = 'gloss:ff8f1f', 'gloss:ffab3c', 'wood:e2ae6e', 'wood:8a5630'; ball = lambda r, m=O, s=8, q=5: ell(r, r * .94, r, m, s, q)
    g = ground(84, 54, 'paint:c0d763', 'paint:86a03c', p=2.5, seed=14) + pad(oval(56, 32, 14, 8, 6), 'paint:f2d79a', 2.4)
    c = stack(rect(40, 26), [(5.6, W2), (7.2, W), (13, W)], W, 'wood:6b4226') + box(4, 14.6, 4, W, 0).four(18.6, 11.6)
    r = 6.6; heap = [(x * 12 - 12, 13.6, z * 11 - 5.5, r) for x in range(3) for z in range(2)] + [(-6, 22, -.4, r), (6, 22.4, .6, r)] + [(.3, 30, 0, 6)]
    c += sum((ball(q, (O, O2)[i % 2]).at(x, y, z) for i, (x, y, z, q) in enumerate(heap)), G()) + tube([(0, 35, 0), (3.6, 38, 1.4), (8.6, 36, 2.6)], [(.8, 1), (3.4, 1), (.6, .9)], LEAF, 4, up=(0, 1, 0))
    t = tube([(0, 0, 0), (.8, 10, 0), (0, 22, 0)], [3.4, 2.5, 2.8], TRUNK, 6) + lump(14, 12.6, 13, LEAF, 9, 6, .13, seed=3).at(0, 32, 0) + sum((ball(3.6, O, 6, 4).at(*unit(A(v)) * A(13, 11.8, 12.2) + A(0, 32, 0)) for v in ((.9, .2, .6), (.1, .45, 1), (-.8, .5, .7), (.6, .9, .1), (.2, -.4, 1), (-.4, 1, .1))), G())
    return g + c.at(9, 1.6, 3, yaw=-8) + t.at(-26, 1, -11) + sum((ball(5.6, m).at(x, 6.6, z) for x, z, m in ((-15, 18, O), (-25.4, 13, O2), (36, 13.4, O))), G())
def goa():
    R, W = 'cloth:f2503f', 'cloth:fff6e2'
    g = ground(84, 56, WATER, 'gloss:2f82b8', p=2.5, seed=15) + prism([(-40, 2), (-34, 7), (-24, 10), (-12, 9), (0, 12), (12, 17), (24, 18), (33, 15), (38.6, 7), (40, -4), (36, -16), (24, -24), (6, -26.6), (-14, -26), (-30, -21), (-39, -11)], 2.6, 'paint:fde3a6', 'paint:fff3d6', 1.2).at(y=1)
    g += palm(50, -7, 7, 21).at(-15.6, 3, -6.4)
    # umbrella with stripes
    n = 10; u = lathe([(0, -1.6), (16.4, -1.2), (16.6, 0), (13.4, 4.4), (7, 7.8), (0, 9.2)], R, n, 30); p = u.p[0]; n = few(n); p.M = [('cloth:c9372c' if i < n else (R, W)[i % n % 2]) for i in range(len(p.F))]
    g += (rod((0, 0, 0), (0, 30, 0), 1.4, W, 5) + u.at(y=27)).at(roll=-9).at(18.6, 2.4, -6)
    g += box(11, 2, 19, 'cloth:3fa7d6', 0).at(yaw=16).at(11, 2.8, 5) + hole(11, 4, W, 0, 0, 0, out=0).at(pitch=-90).at(0, 5.1, -4.4).at(yaw=16).at(11, 0, 5) + ell(4.8, 4.8, 4.8, 'cloth:ffc93c', 8, 5).at(28, 7.8, 8)
    return g + (hull(34, 13, 6, 'paint:2f78c4', 'wood:d9a262', 'cloth:ffd24a', .55) + box(4, 1.4, 9.4, 'wood:a8703a', 0).pair(5.4, 4.4)).at(-18.6, 1.2, 18, yaw=6)
def kochi():
    P, P2, N1, N2 = 'wood:b57a48', 'wood:d9a262', 'cloth:fffaea', 'cloth:b5e2dc'
    g = ground(84, 56, WATER, 'gloss:2f82b8', p=2.6, seed=16) + prism([(-40.6, 6), (-37, 16), (-28, 22), (-17, 20), (-12, 10), (-13, -2), (-9, -12), (-12, -21), (-24, -25), (-36, -18), (-40.6, -6)], 3, 'paint:f8dc9c', 'paint:c99d5a', 1.2).at(y=1)
    # platform on posts, on it the beam that carries the net; stones hang at its other end
    g += box(20, 3, 18, P2, 0).at(-12, 7, 1) + sum((rod((-4, .5, z), (-4, 8, z), 1.7, P, 5) for z in (-5, 7)), G())
    ax, ay = 18, 60
    for z in (-1, 1): g += rod((-9, 8, z * 7), (-9, 26, z * 1.6), 1.8, P, 5)
    g += tube([(-33, 15, 1), (-9, 25.6, .5), (ax, ay, 0)], [2.3, 2.2, 1.7], P2, 6) + lump(5.4, 5, 5.4, 'stone:b5a596', 7, 5, .2, seed=2).at(-32, 9.6, 1)
    w, n = 20, 4; q = np.linspace(-1, 1, n + 1); dip = lambda x, z: 23 - 13.5 * (1 - x * x) * (1 - z * z) - 3 * (1 - (x * z) ** 2); W = n + 1; V = [(x * w, dip(x, z) + d, z * w) for d in (0, -1.6) for z in q for x in q]; F, M = [], []
    for j in range(n):
        for i in range(n): a = j * W + i; f = (a, a + W, a + W + 1, a + 1); F += [f, tuple(e + W * W for e in f[::-1])]; M += [(N1, N2)[(i + j) % 2]] * 2
    per = [i for i in range(n)] + [j * W + n for j in range(n)] + [n * W + i for i in range(n, 0, -1)] + [j * W for j in range(n, 0, -1)]; F += [(per[i], per[(i + 1) % len(per)], per[(i + 1) % len(per)] + W * W, per[i] + W * W) for i in range(len(per))]; M += [P2] * len(per)
    g += G(Part(V, F, M, 60)).at(ax) + sum((tube([(ax, ay, 0), (ax + x * 9.4, 52, z * 9.4), (ax + x * 17, 37, z * 17), (ax + x * w, 23, z * w)], [1.6, 1.6, 1.5, 1.5], P, 5) for x in (-1, 1) for z in (-1, 1)), G())
    return g + palm(31, 2, 6, 13.6, 2).at(-29, 3.4, -13)


# ---------------------------------------------------------------- ooty, darjeeling, guwahati, shimla, srinagar, leh
SNOW = 'paint:ffffff'
def pine(h, r, snow=False, seg=7):
    """Three skirts of branches on a short trunk."""
    a, b = (LEAF2, SNOW) if snow else (LEAF2, LEAF2); k = .14; p = [(0, 0)]
    for y0, y1, q in ((0, .44, 1), (.30, .72, .78), (.58, 1., .54)): p += [(q, y0, a), (q * .80, y0 + (y1 - y0) * .22, b), (q * .42 if y1 < 1 else 0, y1 if y1 == 1 else y1 - k, a)]
    return cyl(r * .24, h * .2, TRUNK, 5) + lathe([(q[0] * r, q[1] * h, *q[2:]) for q in p], a, seg, 40).at(y=h * .14)
def house(w, h, d, rh, wall_, roof_, beam=None, snow=False):
    """A cottage; the ridge runs along x, the gables look left and right, the door to the front. Beams, windows and the edge of the snow are colours in the surface."""
    D = 'glass:5b86a5'; g = plate([(-d / 2, 0), (d / 2, 0), (d / 2, h), (0, h + rh * .86), (-d / 2, h)], w, wall_).at(yaw=90); e = d / 2 + 2; k = lambda x, up=0: h + rh * (1 - x / (d / 2)) + up; s = e * .62; R, W = roof_, SNOW if snow else roof_
    g += plate([(e, k(e)), (e, k(e, 2.6)), (s, k(s, 2.6)), (0, k(0, 2.8)), (-s, k(s, 2.6)), (-e, k(e, 2.6)), (-e, k(e)), (0, k(0))], w + 4, W if snow else R, [R, R, W, W, R, R, R, R]).at(yaw=90)
    f = G(); n = max(1, round(w / 9)); X = [(i - (n - 1) / 2) * w / n for i in range(n)]
    if beam: f += hole(w, 1.8, beam, 0, h * .47, 0) + hole(2, h, beam, -w / 2 + 1, 0, 0) + hole(2, h, beam, w / 2 - 1, 0, 0)
    for i, x in enumerate(X):
        if h > 13: f += hole(4.4, 4.6, D, x, h * .62, 0)
        f += hole(4.8, h * .40 if h > 13 else h * .66, 'wood:8a4f2b', x, 0, 0) if i == n // 2 else hole(4.4, 4.4, D, x, h * (.12 if h > 13 else .32), 0)
    g += f.at(z=d / 2)
    for x in (-1, 1): g += ((hole(d, 1.8, beam, 0, h * .47, 0) + hole(2, h, beam, 1 - d / 2, 0, 0) + hole(2, h, beam, d / 2 - 1, 0, 0) if beam else G()) + hole(4.8, 4.8, D, 0, h * .62, 0)).at(yaw=90 * x).at(x * w / 2)
    return g
def ooty():
    T, T2 = 'paint:86c447', 'paint:4c8f38'
    g = ground(84, 56, LAWN, LAWN2, p=2.4, seed=17)
    def hill(r, h, n):
        """Round hill with rows of tea bushes."""
        p = [(0, 0)]; at = lambda q: (r * math.cos(q * math.pi / 2) ** .8, h * math.sin(q * math.pi / 2))
        for k in range(n): (r0, y0), (r1, y1) = at(k / n), at((k + .72) / n); p += [(r0 + .5, y0 + .3, T), (r1 + .5, y1 + .9, T2)]
        return lathe(p + [(0, h + .8)], T2, 13, 50)
    g += hill(24, 27, 6).at(-15, 1, -9, k=(1.05, 1, .74)) + hill(17, 18, 5).at(19, 1, -12, k=(1.2, 1, .8)) + hill(13, 11, 4).at(-24, 1, 12, k=(1.1, 1, .8))
    g += pad([(6, 26), (13, 26), (13.6, 16), (16, 9), (10, 9), (7.4, 16)], PATH, 2.4) + (house(19, 10.5, 13, 8.5, 'paint:fff3da', 'paint:e0523c') + box(4.4, 9, 4.4, 'stone:d99a70', 0, 'stone:7a4a35').at(5, 14.6, -2.6)).at(15, 1.6, 5, yaw=-6)
    for x, z, h in ((34, 3, 27), (30.6, -10, 32)): g += pine(h, h * .26).at(x, 1.4, z)
    return g + sum((bush(3.8, i, T2).at(x, .8, z) for i, (x, z) in enumerate(((25.6, 16), (1, 19)))), G())
def darjeeling():
    B, C, K, R, D = 'gloss:3a86dc', 'paint:fff3d8', 'gloss:3a414d', 'gloss:ea4d41', 'glass:4d6f86'
    g = ground(84, 56, LAWN, LAWN2, p=2.3, seed=18); rx, rz, n = 33, 19, 22
    # the loop: one flat ring, the rails are stripes in it
    V, F, M = [], [], []
    for o, y in ((5.4, 1.4), (4.6, 3.2), (3, 3.2), (1.9, 3.2), (-1.9, 3.2), (-3, 3.2), (-4.6, 3.2), (-5.4, 1.4)): V += [(math.sin(t) * (rx + o), y, math.cos(t) * (rz + o)) for t in np.arange(n) * TAU / n]
    for l, m in enumerate(('stone:cdb48f', 'stone:e0c79f', 'metal:6f5f55', 'stone:b9875a', 'metal:6f5f55', 'stone:e0c79f', 'stone:cdb48f')): F += [(l * n + i, l * n + (i + 1) % n, l * n + n + (i + 1) % n, l * n + n + i) for i in range(n)]; M += [m] * n
    g += G(Part(V, F, M, 40)) + lathe([(0, 0), (25, 0), (24, 5, 'paint:8cc653'), (18.6, 11), (17.6, 15, LAWN), (10, 21), (0, 23)], LAWN2, 11, 60).at(-1, 1, -3, k=(1, 1, .46)) + sum((pine(h, h * .27, seg=6).at(x, y, z) for x, y, z, h in ((-11, 14, -4, 27), (4, 18, -6, 32))), G())
    def on(a, q): t = math.radians(a); return q.at(yaw=-math.degrees(math.atan2(-math.sin(t) * rz, math.cos(t) * rx))).at(math.sin(t) * rx, 3.2, math.cos(t) * rz)          # a: degrees from the front, to the right
    wheels = lambda X, r: sum((lathe([(0, 0), (r, 0), (r, 9.6), (0, 9.6)], K, 7, 40).at(pitch=90).at(x, r, -4.8) for x in X), G())
    loco = box(23, 3.6, 8, R, 0).at(1, 3) + lathe([(0, 0), (5, 0), (5, 12, GOLD), (5, 14.4, K), (4, 15), (0, 15)], B, 10, 40).at(roll=-90).at(-3.4, 11.4) + stack(rect(9.4, 9.6), [(7.4, D), (12.4, B), (14, B)], B).at(-7, 5) + box(12.4, 2.6, 12, R, 0).at(-7, 18.6) + lathe([(0, 0), (1.9, 0), (1.9, 5, GOLD), (3.2, 7.4), (3.2, 9, K), (0, 9)], K, 7).at(7.4, 15) + wheels((-7, 1, 8.4), 3.2) + plate([(-4.6, 0), (4.6, 0), (3, 4.4), (-3, 4.4)], 3, K).at(yaw=90).at(13.4, .8)
    car = lambda c: stack(rect(17, 9), [(5.6, D), (10.4, c), (11.4, c)], c).at(0, 3.4) + box(18.6, 2.8, 10.8, C, 0).at(0, 14) + wheels((-5, 5), 2.6) + sum((hole(2.4, 5, C, x, 8.9, 0).at(0, 0, 4.5).at(yaw=q) for x in (-2.8, 2.8) for q in (0, 180)), G())
    g += on(20, loco) + on(-17, car(B)) + on(-51, car(R))
    return g + lump(4.4, 3.8, 4.2, SNOW, 7, 5, .14, seed=1).at(17.6, 31.4, 15) + lump(6.4, 5.4, 6, SNOW, 8, 5, .14, seed=2).at(11.6, 40, 12)
def guwahati():
    K, K2, H, D = 'paint:c9bdbf', 'paint:ada0a6', 'paint:fff2d8', 'paint:2f2730'
    g = ground(84, 55, 'paint:b4d355', 'paint:7d9c33', p=2.4, seed=19) + pad(oval(24, 17, 11, 25, 15), WATER, 2.4)
    b = ell(18.6, 13.4, 12.4, K, 12, 7).at(-1, 20.4) + ell(10.2, 13.6, 13, K2, 11, 6).at(-13.4, 20.4) + ell(9.8, 14.4, 12.6, K2, 11, 6).at(9.4, 21.4, 0, roll=-8)       # belly and the two thick plates of skin
    b += tube([(13, 23.6, 0), (20, 22.6, 0), (26.6, 18.6, 0), (33, 14.8, 0), (36.6, 13.4, 0)], [(8.6, 10), (8.4, 8.8), (7.2, 8), (5.6, 5.8), (4.2, 4.2)], K, 9, 7, 'rr') + tube([(15.6, 23.6, 0), (18.6, 23.2, 0)], [(10, 11.4), (9.4, 10.4)], K2, 9, sharp=60)
    b += tube([(33.6, 17.6, 0), (37, 23.4, 0), (36.4, 32, 0)], [3.8, 2.9, .4], H, 7, 4)
    for s in (-1, 1): b += tube([(23, 25.6, s * 5), (22, 31, s * 7.4), (21.6, 36, s * 7.8)], [(2, 1.6), (4, 1.7), (1.2, 1)], K2, 5, 4) + ell(1.8, 2, 1.2, D, 7, 4).at(28.6, 21, s * 6.6)
    for x, s, dx in ((-13.6, 1, -1), (-12, -1, 1.6), (9.4, 1, 1.4), (11.2, -1, -1)): b += tube([(x, 15, s * 6.6), (x + dx * .4, 8, s * 7), (x + dx, .8, s * 7)], [6.4, 5.2, 5.8], K, 8)
    b += tube([(-22.6, 26, 0), (-26.4, 21, .6), (-26.4, 13, 1)], [1.9, 1.5, 2.2], K2, 5, 4)
    g += b.at(-4, 1.4, -1, yaw=-14)
    def tuft(h, n, seed): rs = np.random.RandomState(seed); return sum((lathe([(0, 0), (2.9, h * .34), (0, h * rs.uniform(.8, 1.1))], ('paint:86c94e', 'paint:62ad45')[i % 2], 5, 60).at(pitch=rs.uniform(12, 26)).at(0, 0, 2.2).at(yaw=i * 360 / n + rs.uniform(-15, 15)) for i in range(n)), G())
    for i, (x, z, h, n) in enumerate(((-32.6, 2, 17, 4), (-26, -15, 25, 4), (-17, 19, 11, 3), (3, -18.6, 27, 4), (21, -16, 22, 4), (32, -4, 14, 3), (4, 21, 9, 3))): g += tuft(h, n, i).at(x, 1, z)
    return g + lathe([(0, 0), (3.4, .3), (3.2, 1.2), (0, 1.3)], LEAF, 7, 40).at(20, 2.2, 16) + lotus(.9).at(28.6, 2.2, 14)
def shimla():
    W, B, R, V, S = 'paint:fff4dc', 'wood:8f5531', 'paint:e4503f', 'paint:479c69', 'stone:c9b59b'
    g = ground(84, 56, SNOW, 'paint:bcd6e6', p=2.5, seed=20)
    g += prism([(-37, 3), (-20, 6), (0, 4), (20, 6), (37, 2), (37, -20), (18, -26), (-16, -26), (-36, -19)], 12, SNOW, S, 0).at(y=1)
    g += house(24, 21, 15, 10.4, W, R, B, True).at(-13.4, 13, -11, yaw=5) + house(21, 18, 15, 10, 'paint:ffdf9c', V, B, True).at(20.6, 13, -9.4, yaw=-9) + house(25, 17.4, 14.4, 10, W, R, B, True).at(-1.4, 1.6, 14.6, yaw=-2)
    for x, y, z, h in ((-31.6, 1.4, 13, 25), (-20, 1.4, 20, 17), (21, 1.4, 15, 27), (30.6, 1.4, 10, 18), (4, 13, -18.6, 34)): g += pine(h, h * .27, True, 6).at(x, y, z)
    return g
def lotus(k=1., m='cloth:ff8db2'):
    """An open flower: a star of petals round a pale heart."""
    n = 14; q = lambda r0, r1, y0, y1: [A(math.sin(i * TAU / n) * (r1 if i % 2 else r0), y1 if i % 2 else y0, math.cos(i * TAU / n) * (r1 if i % 2 else r0)) for i in range(n)]; V = [A(0, 0, 0)] + q(2.2, 2.8, .4, 1) + q(2.8, 5.2, 1.6, 3.4) + [A(0, 1.8, 0)]; F = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + i, 1 + (i + 1) % n, 1 + n + (i + 1) % n, 1 + n + i) for i in range(n)] + [(1 + n + i, 1 + n + (i + 1) % n, 1 + 2 * n) for i in range(n)]
    return (G(Part(V, F, m, 20)) + lathe([(0, 0), (2.2, 1.4), (1.9, 3.6), (0, 5.6)], 'cloth:ffe0ea', 6, 60).at(y=1)).at(k=k)
def srinagar():
    W, W2, R, Y, C, B = 'wood:d9954f', 'wood:9a5f38', 'cloth:ee5146', 'cloth:ffd04a', 'cloth:fff7e4', 'cloth:4a9bd8'
    g = ground(84, 56, 'gloss:58bde2', 'gloss:2f86b8', p=2.3, seed=21)
    b = hull(76, 19, 6, W, W2, Y, 1.5, 1.5, 10, .5) + box(27, 3.4, 11, R, 0).at(-2, 2.8) + box(3.4, 9, 11, R, 0).at(-14, 3, 0, roll=12)
    n = 7; t = [(-10.6, 21), (-10.6, 25), (0, 32), (10.6, 25), (10.6, 21), (0, 28)]; L = 40          # roof with stripes and scallops
    b += sum((plate(t, L / n, (R, C)[i % 2]).at(yaw=90).at(-2 + (i - (n - 1) / 2) * L / n) for i in range(n)), G()) + sum((plate([(-L / 2, 0), (L / 2, 0)] + [(L / 2 - L * i / 10, -4.4 if i % 2 else -1) for i in range(11)], 1.7, Y).at(-2, 22.6, s * 10) for s in (-1, 1)), G())
    b += sum((plate([(-2.6, 0), (2.6, 0), (1.6, 8), (3.4, 17), (-3.4, 17), (-1.6, 8)], 2.2, B).at(x - 2, 5, z * 7) for x in (-15.6, 15.6) for z in (-1, 1)), G())
    b += rod((24, 7, 5), (33, 1, 15), 1.3, W2, 5) + plate([(0, -3.4), (3, 0), (0, 6), (-3, 0)], 1.8, R).at(yaw=40).at(33.4, 2.4, 15.4)
    g += b.at(0, 1.2, -1.6, yaw=6)
    pads = [(-25, 16.6, 5.6), (-10, 21, 4.6), (16, 20, 5.4), (30, -13, 5.4), (16, -20, 4.6), (-24, -17, 5.6)]
    g += sum((lathe([(0, 0), (r, 0), (r, 1.4), (0, 1.2)], (LEAF, 'paint:7fbf4d')[i % 2], 9, 40).at(x, 1.4, z) for i, (x, z, r) in enumerate(pads)), G())
    return g + lotus(1.1).at(-25, 2.4, 16.6) + lotus(1., 'cloth:ffffff').at(16, 2.4, 20) + lotus(1.).at(30, 2.4, -13) + lotus(1.).at(-24, 2.4, -17)
def leh():
    S, S2, W, C = 'stone:c79a72', 'stone:a67850', 'paint:ffffff', ('cloth:3f86d6', 'cloth:ffffff', 'cloth:ea4a3d', 'cloth:43a85a', 'cloth:ffce3d')
    g = ground(84, 56, 'stone:e6c79a', 'stone:b98f62', p=2.4, seed=22)
    def peak(r, h, seed, seg=8):
        """Bare rock with a jagged cap of snow."""
        rs = np.random.RandomState(seed); a = np.arange(seg) * TAU / seg + rs.uniform(-.18, .18, seg); o = lambda k, j: 1 + k * ((-1) ** j) + rs.uniform(-.06, .06); V = [A(math.sin(q) * r * o(.10, j), 0, math.cos(q) * r * o(.10, j)) for j, q in enumerate(a)]
        for y, k in ((.42, .62), (.66, .37)): V += [A(math.sin(q) * r * k * o(.15, j), h * (y + (.10 if j % 2 else -.07)), math.cos(q) * r * k * o(.15, j)) for j, q in enumerate(a)]
        V.append(A(r * .03, h, 0)); F, M = [], []
        for l in range(2):
            for j in range(seg): k = (j + 1) % seg; F += [(l * seg + j, l * seg + k, l * seg + seg + k), (l * seg + j, l * seg + seg + k, l * seg + seg + j)]; M += [(S, W)[l]] * 2 if l or j % 2 else [S, S2]
        F += [(2 * seg + j, 2 * seg + (j + 1) % seg, 3 * seg) for j in range(seg)] + [tuple(range(seg))[::-1]]; M += [W] * seg + [S]; return G(Part(V, F, M, 24))
    g += peak(24, 56, 3, 12).at(-12, 1, -8, k=(1.06, 1, .70)) + peak(19, 41, 5, 10).at(17, 1, -11.4, k=(1.1, 1, .70)) + peak(13, 25, 8, 8).at(-29, 1, 2, k=(.92, 1, .9)) + lump(5, 4, 5, S2, 9, 6, .16, seed=4).at(33, 3, -2) + lump(4.6, 3.4, 4.2, S, 9, 6, .16, seed=6).at(-26, 2.6, 20)
    # white cairn with a golden point
    g += tier(17, 17, [(0, 0), (0, 4), (-1.8, 4), (-1.8, 8), (-3.6, 8), (-3.6, 9.4, 'cloth:ea4a3d'), (-3.6, 11.4)], W).at(15, 1.6, 12) + lathe([(0, 0), (4.8, 0), (6.4, 5), (5.8, 8.6), (3.4, 10.4), (0, 10.8)], W, 10, 60).at(15, 12, 12) + tier(4.6, 4.6, [(0, 0), (0, 2.4)], W).at(15, 22, 12) + lathe([(0, 0), (2.8, 0), (2.2, 6), (0, 11)], GOLD, 7).at(15, 24.4, 12)
    # two strings of prayer flags
    pole = lambda x, z, h: rod((x, 1, z), (x, h, z), 1.5, TRUNK, 5); g += pole(-33, 17, 31) + pole(36, 6, 27)
    def flags(a, b, drop, n, off=0):
        t = np.linspace(0, 1, n * 2 + 1)[:, None]; L = A(a) + (A(b) - A(a)) * t - A(0, 1, 0) * (4 * drop * t * (1 - t)); g = tube(L[::2], 1, 'cloth:fff3dc', 4)
        for i in range(n): p, q = L[i * 2] * .86 + L[i * 2 + 2] * .14, L[i * 2] * .14 + L[i * 2 + 2] * .86; s = unit(np.cross(q - p, A(0, 1, 0))) * .9; d = A(0, 8.4, 0); f = s * (1.6 if i % 2 else -1.6); V = [p + s, q + s, q + s - d + f, p + s - d + f, p - s, q - s, q - s - d + f, p - s - d + f]; g += G(Part(V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], C[(i + off) % 5], 20))
        return g
    return g + flags((-33, 30, 17), (13.6, 33, 12), 6, 5) + flags((16.4, 33, 12), (36, 26, 6), 2, 2, 2)


MODELS = dict(agra=agra, hyderabad=hyderabad, mumbai=mumbai, delhi=delhi, jaipur=jaipur, kolkata=kolkata, lucknow=lucknow, ahmedabad=ahmedabad, pune=pune, bengaluru=bengaluru, mysuru=mysuru, chennai=chennai, patna=patna, amritsar=amritsar, chandigarh=chandigarh, nagpur=nagpur, goa=goa, kochi=kochi, ooty=ooty, darjeeling=darjeeling, guwahati=guwahati, shimla=shimla, srinagar=srinagar, leh=leh)
