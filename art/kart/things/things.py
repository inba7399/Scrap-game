"""The items as they fly or lie, item box, button, amber arrow and the crane that brings fallen karts back. +X is forward while modelling."""
from kparts import *
from mathutils.geometry import tessellate_polygon

CARD, CUT, CORK = 'card_c49a6c', 'card_a87c4f', 'cork_c8a06e'
MAKE = {}
def make(id):
    def d(fn): MAKE[id] = lambda: fn(id); return fn
    return d
def thing(id, z=0.):
    m = Model(id); m.joint('body', None, 0, 0, z); return m
def fin(o, d, n, root, tip, L, back, th, mat):
    """A fin on a tube along +X: o middle of the root, d outwards, n its flat side."""
    o, d = A(o), unit(d); x = A(1, 0, 0); out = [o + x * root / 2, o - x * root / 2, o - x * (root / 2 + back) + d * L, o - x * (root / 2 + back - tip) + d * L]; n = unit(np.cross(d, x)); c = np.mean(out, 0); V = [p + n * th / 2 for p in out] + [p - n * th / 2 for p in out] ; b = [c + (p - c) * .86 + n * th * .8 for p in out] + [c + (p - c) * .86 - n * th * .8 for p in out]
    V = np.array(V + b); F = [(8, 9, 10, 11), (15, 14, 13, 12)]
    for i in range(4): j = (i + 1) % 4; F += [(i, j, 8 + j, 8 + i), (4 + j, 4 + i, 12 + i, 12 + j), (j, i, 4 + i, 4 + j)]
    p = Part(V, F, mat, 30); fix(p); return p
def star(c, n, R, r, mat, th=.02, up=(0, 0, 1), k=5): return slab([((R if i % 2 == 0 else r) * math.sin(math.pi * i / k), (R if i % 2 == 0 else r) * math.cos(math.pi * i / k)) for i in range(2 * k)], th, A(c) + unit(n) * th * .5, n, mat, up, dome=R * .16 + th * .5)
def query(c, n, h, mat, up=(0, 0, 1), th=.03, w=.085, seg=6, n_=9):
    """A sewn-on question mark."""
    u, v, d = frame(n, up); c = A(c) + d * th * .5; P = [c + (u * x + v * y) * h for x, y in ((-.27, .20), (-.24, .36), (-.06, .49), (.14, .47), (.26, .32), (.22, .14), (.06, .01), (.0, -.10), (.0, -.20))]
    return tube(P, [(h * w, th)] * len(P), mat, seg, n_, up=d, ends='ff', sharp=50) + lathe([(h * .12, -th * .5), (h * .12, th * .7), (0, th)], c - v * h * .40, d, mat, 8, 40)


# ---- rockets: the long axis goes through the middle of the node 'body', so they can roll
@make('rocket')
def rocket(id):
    m = thing(id, .34); o = A(0, 0, .34); a = (1, 0, 0); b = lambda *p: m.add('body', *p)
    b(lathe([(0, -.36), (.150, -.36), (.168, -.33), (.160, .10), (.166, .20)], o, a, CORK, 12, 45).tint('7a5530', lambda V: .35 * ramp(V[:, 0], -.15, -.36)))
    b(lathe([(.166, .19), (.215, .215), (.225, .27), (.215, .32, 'paint_c23a2c'), (.195, .37), (.135, .47), (.06, .54), (0, .555)], o, a, CORK, 12, 40), ball(o + A(.565, 0, 0), .036, BRASS, 7, 5))
    b(lathe([(.163, -.04), (.176, -.03), (.176, .10), (.163, .11)], o, a, 'paper_f0e4cb', 12, 35), lathe([(.176, .02), (.181, .025), (.181, .055), (.176, .06)], o, a, 'paper_b8352c', 12, 35), ring(o + A(.155, 0, 0), a, .165, .018, 'rope_a98450', 12, 5), ring(o + A(.128, 0, 0), a, .165, .015, 'rope_a98450', 12, 5))
    for i in range(4): t = math.pi / 2 * i + math.pi / 4; d = A(0, math.cos(t), math.sin(t)); b(fin(o + d * .145 + A(-.24, 0, 0), d, None, .26, .15, .20, .13, .030, 'paint_c23a2c'), rivet(o + A(-.17, 0, 0) + d * .166, d, .016, BRASS, 5))
    b(lathe([(.085, -.35), (.10, -.38), (.125, -.46), (.105, -.46, 'glow_ffb238'), (0, -.40)][::-1], o, a, BRASS, 10, 35)); return m
@make('seeker')
def seeker(id):
    m = thing(id, .36); o = A(0, 0, .36); a = (1, 0, 0); b = lambda *p: m.add('body', *p)
    b(lathe([(0, -.40), (.14, -.40), (.165, -.36), (.170, .16)], o, a, 'paper_2b7f86', 12, 45), lathe([(.166, .15), (.190, .16), (.196, .30), (.18, .33)], o, a, CORK, 12, 40))
    for k in range(3): b(lathe([(.168, 0), (.178, .008), (.178, .042), (.168, .05)], o + A(-.30 + k * .13, 0, 0), a, 'paper_f0d9a0', 12, 35))
    # one big eye that looks ahead
    b(lathe([(.17, .32), (.205, .34), (.215, .40), (.19, .42), (.17, .40, 'gloss_f4f0e6'), (.12, .455), (.10, .465, 'gloss_c23a2c'), (.06, .485, BLACK), (0, .495)], o, a, BRASS, 14, 40), ball(o + A(.475, .05, .055), .022, WHITE, 5, 4))
    for i in range(3): t = 2 * math.pi * i / 3 + math.pi / 2; d = A(0, math.cos(t), math.sin(t)); b(fin(o + d * .15 + A(-.27, 0, 0), d, None, .26, .12, .25, .16, .030, BRASS), ball(o + d * .40 + A(-.48, 0, 0), .035, 'glow_ff6a3a', 6, 4))
    b(tube([o + A(.24, 0, .18), o + A(.20, 0, .29), o + A(.25, 0, .36)], .012, STEEL, 5, 3), ball(o + A(.26, 0, .375), .032, 'glow_ff6a3a', 6, 4), lathe([(.08, -.39), (.10, -.42), (.125, -.50), (.105, -.50, 'glow_ffb238'), (0, -.44)][::-1], o, a, BRASS, 10, 35)); return m
@make('comet')
def comet(id):
    m = thing(id, .42); o = A(0, 0, .42); a = (1, 0, 0); b = lambda *p: m.add('body', *p); P, G = 'paper_4b3a78', 'metal_d8a93e'
    b(lathe([(0, -.44), (.21, -.44), (.222, -.42), (.222, .24)], o, a, P, 14, 45), lathe([(.222, .22), (.27, .235, 'paper_b8352c'), (.255, .28), (.02, .70), (0, .71)], o, a, G, 14, 40), ball(o + A(.72, 0, 0), .05, G, 8, 5))
    for x in (-.40, .17): b(lathe([(.220, 0), (.236, .008), (.236, .062), (.220, .07)], o + A(x, 0, 0), a, G, 14, 35))
    for i in range(6): t = 2 * math.pi * i / 6 + .3; d = A(0, math.cos(t), math.sin(t)); x = -.20 if i % 2 else .03; b(star(o + d * .222 + A(x, 0, 0), d, .085, .038, G, .014, (1, 0, 0)))
    b(vary(tube([o + A(-.95, 0, -.245), o + A(.10, 0, -.245)], .026, 'wood_c8a468', 5, ends='ff'), 1), ring(o + A(-.30, 0, -.03), a, .238, .014, 'rope_c9a86a', 12, 4), ring(o + A(.06, 0, -.03), a, .238, .014, 'rope_c9a86a', 12, 4))
    b(tube([o + A(-.44, 0, .02), o + A(-.56, 0, .05), o + A(-.62, .03, .12)], .016, 'rope_6d5a48', 5, 4), ball(o + A(-.63, .03, .135), .045, 'glow_ffd060', 6, 4)); [b(tube([o + A(-.63, .03, .135), o + A(-.63, .03, .135) + A(-.5 * abs(math.cos(t)) - .2, math.sin(t), math.cos(t) * .8) * .13], [(.014, .014), (0, 0)], 'glow_ffb238', 4, ends='oo')) for t in np.linspace(0, 5, 5)]
    return m


# ---- jam
def splash(R, n, seed, lobes=7):
    r = np.random.RandomState(seed); ph = r.uniform(0, 6, 3); t = np.arange(n) * 2 * math.pi / n; return R * (1 + .10 * np.sin(lobes * t + ph[0]) + .07 * np.sin((lobes - 3) * t + ph[1]) + .04 * np.sin((lobes + 5) * t + ph[2])), t
@make('jam')
def jam(id):
    m = thing(id); J = 'gloss_a3152f'; r, t = splash(1.08, 42, 3); V, F = [A(0, 0, .085)], []; pr = [(.32, .088), (.66, .075), (.86, .070), (.96, .046), (1., .0)]
    for k, h in pr: V += [A(x * k * math.cos(q), x * k * math.sin(q), h * (1 + .12 * math.sin(3 * q + k * 5) * (h > .05))) for x, q in zip(r, t)]
    n = len(t); F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for k in range(len(pr) - 1): F += [(1 + k * n + i, 1 + (k + 1) * n + i, 1 + (k + 1) * n + (i + 1) % n, 1 + k * n + (i + 1) % n) for i in range(n)]
    m.add('body', Part(V, F, J, 80).tint('4d0716', lambda V: .55 * ramp(np.hypot(V[:, 0], V[:, 1]), 1.0, .3)).tint('e0455a', lambda V: .5 * ramp(np.hypot(V[:, 0], V[:, 1]), .85, 1.05)))
    rr = np.random.RandomState(5)
    for x, y, s in ((.35, .25, .17), (-.30, .42, .13), (-.15, -.45, .16), (.55, -.30, .12)): m.add('body', ball((x, y, .07), (s, s * .85, s * .55), 'gloss_c02038', 9, 5, (0, 0, x * 90)), capcap((x, y, .07), s * .55, (.2, .3, 1), 25, 'gloss_f2a0a8', 5, 1.12, rings=1))
    for i in range(16): a, q = rr.uniform(0, 6.28), rr.uniform(.15, .8); m.add('body', stitch((q * math.cos(a), q * math.sin(a), .086), (q * math.cos(a) + .05 * math.cos(a * 3), q * math.sin(a) + .05 * math.sin(a * 3), .086), (0, 0, 1), .016, 'gloss_e8c46a', .02))
    for a, q, s in ((.5, 1.28, .09), (2.2, 1.30, .07), (4.1, 1.26, .10), (5.4, 1.32, .06)): m.add('body', ball((q * math.cos(a), q * math.sin(a), .0), (s, s, .045), J, 8, 5))
    return m
def gingham(c, R, zc, mat=('cloth_c23a3a', 'cloth_e79a90', 'cloth_f6ece0'), seg=16, skirt=.12):
    """A little checked cloth over a lid."""
    R1 = lambda i: R * (1.0 + (.10 if i % 2 else -.02)); c = A(c); V = [c + A(0, 0, zc)]; F, M = [], []; rows = [(.36, zc), (.70, zc), (.98, zc - .012), (1.04, zc - .05), (1.02, zc - .09), (1.18, zc - .09 - skirt)]
    for j, (k, z) in enumerate(rows): V += [c + A(math.cos(2 * math.pi * i / seg), math.sin(2 * math.pi * i / seg), 0) * R * k * (1 + (.07 if i % 2 else -.04) * (j == 5)) + A(0, 0, z - (.015 if i % 2 and j == 5 else 0)) for i in range(seg)]
    pick = lambda i, j: mat[(i % 2) + (j % 2)] if (i % 2) + (j % 2) != 1 else mat[1]
    for i in range(seg): F.append((0, 1 + i, 1 + (i + 1) % seg)); M.append(pick(i, 0))
    for j in range(len(rows) - 1):
        for i in range(seg): F.append((1 + j * seg + i, 1 + (j + 1) * seg + i, 1 + (j + 1) * seg + (i + 1) % seg, 1 + j * seg + (i + 1) % seg)); M.append(pick(i, j + 1))
    return Part(V, F, M, 60)
@make('jamjar')
def jamjar(id):
    m = thing(id); b = lambda *p: m.add('body', *p)
    b(lathe([(0, .0), (.27, .0), (.32, .04), (.33, .12), (.33, .50), (.30, .58), (.255, .62), (.255, .68), (0, .68)], (0, 0, 0), (0, 0, 1), 'gloss_9c1630', 18, 45).tint('e0506a', lambda V: .4 * ramp(V[:, 2], .30, .02)).tint('f6d8dc', lambda V: .55 * ramp(V[:, 2], .565, .60)))
    b(gingham((0, 0, 0), .275, .74), ring((0, 0, .645), (0, 0, 1), .285, .020, 'rope_c9a86a', 16, 5)); f = Field(lambda P: np.hypot(P[..., 0], P[..., 1]) - .331, (-1,) * 3, (1,) * 3)
    b(sewn(f, (.33, 0, .30), .40, .30, 'paper_f3e8d0', 0, 1, (4, 3), nx=6, jit=.02, th=.012)); g = f.grow(.016); o = A(.351, 0, .29); b(slab([(0, -.105), (.05, -.06), (.082, .0), (.080, .045), (.05, .070), (0, .060), (-.05, .070), (-.080, .045), (-.082, .0), (-.05, -.06)], .03, o, (1, 0, 0), 'paint_c9283a', dome=.018), slab([(0, .04), (.03, .062), (.085, .055), (.05, .085), (.06, .115), (0, .10), (-.06, .115), (-.05, .085), (-.085, .055), (-.03, .062)], .03, o + A(.012, 0, 0), (1, 0, 0), 'paint_4d8a3a'), *[stitch(o + A(.016, y, z - .009), o + A(.016, y, z + .009), (1, 0, 0), .006, 'paint_f2d9a0', .006) for y, z in ((.03, .01), (-.03, .01), (0, -.03), (.0, .03), (.045, -.02), (-.045, -.02))])
    b(tube([(.20, .22, .62), (.32, .28, .58), (.34, .24, .50)], .014, 'rope_c9a86a', 4, 4), tube([(.20, .22, .62), (.24, .34, .60), (.22, .38, .52)], .014, 'rope_c9a86a', 4, 4)); return m


# ---- alarm clock: 'hammer' rattles between the bells
@make('bomb')
def bomb(id):
    m = thing(id); z = .56; b = lambda *p: m.add('body', *p); f = (1, 0, 0); c = A(0, 0, z); R = 'metal_b8352c'
    b(lathe([(0, -.22), (.30, -.22), (.38, -.16), (.40, -.10), (.40, .13), (.37, .17)], c, f, 'gloss_b8352c', 20, 40), lathe([(.36, .15), (.425, .15), (.43, .19), (.39, .215), (.355, .19, 'paper_f6ecd6'), (0, .19)], c, f, BRASS, 20, 35))
    for i in range(12): a = math.pi / 6 * i; d = A(0, math.sin(a), math.cos(a)); s = A(0, math.cos(a), -math.sin(a)); w, l = (.022, .075) if i % 3 == 0 else (.012, .05); q = c + A(.196, 0, 0); b(Part([q + d * .325 - s * w, q + d * .325 + s * w, q + d * (.325 - l) + s * w, q + d * (.325 - l) - s * w], [(0, 1, 2, 3)], 'paint_2c241f', 30))
    for p in m.P['body']: fix_front(p, f)
    for a, l, w in ((-50, .19, .022), (52, .27, .016)): r = math.radians(a); d = A(0, -math.sin(r), math.cos(r)); b(tube([c + A(.205, 0, 0) - d * .04, c + A(.205, 0, 0) + d * l * .8, c + A(.205, 0, 0) + d * l], [(w, .007), (w * 1.1, .007), (.004, .004)], 'paint_2c241f', 4, up=f, ends='ff'))
    b(rivet(c + A(.205, 0, 0), f, .035, BRASS, 8))
    for y in (-1, 1):
        d = unit((0, y * .62, 1)); p = c + d * .40; b(cyl(p, p + d * .07, .03, BRASS, seg=7), lathe([(.19, .055), (.195, .075), (.185, .12), (.14, .175), (.06, .205), (.03, .21), (.03, .235), (0, .24)], p, d, BRASS, 14, 40), lathe([(0, .10), (.17, .07), (.19, .055)], p, d, 'aged_5a3d1c', 14, 40).tf(lambda V: V, True), )
        b(tube([c + A(-.02, y * .24, -.30), c + A(.0, y * .33, -.52)], [.045, .030], BRASS, 7, ends='or'), ball((0, y * .335, .042), .045, BRASS, 7, 5))
    b(tube([c + A(-.03, -.17, .40), c + A(-.03, -.13, .66), c + A(-.03, 0, .72), c + A(-.03, .13, .66), c + A(-.03, .17, .40)], .020, BRASS, 6, 10))
    m.joint('hammer', 'body', .03, 0, z + .38); m.add('hammer', cyl((.03, 0, z + .38), (.03, 0, z + .54), .014, STEEL, seg=5), ball((.03, 0, z + .555), (.04, .055, .04), STEEL, 7, 5)); b(gear(c + A(-.225, 0, 0), f, .10, 8, .03, BRASS, .4, up=(0, 0, 1), hub=DARKBRASS)); return m


# ---- keys and gears
def windkey(c, h, mat=BRASS, dark=DARKBRASS, axis=(-1, 0, 0), wide=(0, 1, 0), lean=1.):
    """The key of a clockwork toy: a stem along the axis (from c outwards) and two loops."""
    c, a, w = A(c), unit(axis), unit(wide); n = unit(np.cross(a, w)); s = h; e = c + a * s * .52; out = [cyl(c, e, s * .055, mat, seg=8), lathe([(s * .05, 0), (s * .10, .02 * s), (s * .10, .07 * s), (s * .05, .09 * s)], c + a * s * .24, a, dark, 8, 35), ball(e + a * s * .02, (s * .09,) * 3, mat, 7, 5)]
    for k in (1, -1):
        o = e + w * k * s * .25 + a * s * .10; out.append(ring(o, n, s * .185, s * .062, mat, 14, 6, up=w, sx=1.12)); out.append(tube([e, e + w * k * s * .09 + a * s * .03], [(s * .075, s * .055)] * 2, mat, 6, up=n, ends='oo'))
    return group(*out)
@make('key')
def key(id): m = thing(id, .5); m.add('body', windkey((0, 0, .02), .95, axis=(0, 0, 1))); m.add('body', box((0, 0, .055), (.032, .032, .055), DARKBRASS, bev=.008)); return m
@make('gold')
def gold(id):
    m = thing(id, .62); c = (0, 0, .62); G, D = 'metal_f0b93a', 'metal_b9821f'; m.add('body', gear(c, (1, 0, 0), .60, 10, .17, G, .60, D, 0, .20), lathe([(.345, -.07), (.40, -.105), (.44, -.07)], c, (1, 0, 0), D, 20, 40), lathe([(.44, .07), (.40, .105), (.345, .07)], c, (1, 0, 0), D, 20, 40))
    for i in range(5): a = 2 * math.pi * i / 5 + math.pi / 2; d = A(0, math.cos(a), math.sin(a)); m.add('body', tube([A(c) + d * .10, A(c) + d * .38], [(.050, .050), (.042, .042)], G, 6, up=(1, 0, 0), ends='oo'))
    m.add('body', star(A(c) + A(.105, 0, 0), (1, 0, 0), .15, .07, 'metal_ffe08a', .03), star(A(c) - A(.105, 0, 0), (-1, 0, 0), .15, .07, 'metal_ffe08a', .03)); return m


# ---- shield: a glass thimble over the whole kart, light
@make('shield')
def shield(id):
    m = thing(id); G, k = 'glass_cfe9f2', A(1.30, 1.0, 1); prof = [(1.08, .02), (1.02, .55), (.95, 1.05), (.88, 1.42), (.74, 1.68), (.46, 1.84), (0, 1.90)]
    m.add('body', lathe(prof, (0, 0, 0), (0, 0, 1), G, 24, 80).scale(k), lathe([(1.06, .0), (1.12, .0), (1.13, .06), (1.09, .10), (1.05, .08)], (0, 0, 0), (0, 0, 1), BRASS, 24, 40).scale(k))
    for j, (r, z) in enumerate(((1.03, .50), (.985, .78), (.945, 1.06), (.90, 1.34))):
        for i in range(16): a = 2 * math.pi * (i + .5 * (j % 2)) / 16; d = unit(A(math.cos(a), math.sin(a), .16)); u, v, n = frame(d); p = A(math.cos(a), math.sin(a), 0) * (r + .012) + A(0, 0, z); q = [p + (u * math.cos(t) + v * math.sin(t)) * .062 for t in np.arange(5) * 2 * math.pi / 5]; g = Part(np.array(q) * k, [(0, 1, 2, 3, 4)], 'glass_ffffff', 30); fix_front(g, d); m.add('body', g)
    return m


@make('zap')
def zap(id):
    m = thing(id); b = lambda *p: m.add('body', *p); N = 'paint_2d3050'
    b(lathe([(0, 0), (.29, 0), (.32, .03), (.32, .10, N), (.325, .11), (.325, .66), (.32, .67, COPPER), (.32, .86), (.29, .90), (.13, .90, STEEL), (.13, .97), (.10, 1.0), (0, 1.0)], (0, 0, 0), (0, 0, 1), STEEL, 18, 35)); f = Field(lambda P: np.hypot(P[..., 0], P[..., 1]) - .327, (-1,) * 3, (1,) * 3)
    for s in (1, -1):
        out = [(.05, .27), (-.13, -.02), (-.02, -.02), (-.07, -.26), (.14, .06), (.03, .06), (.10, .27)]; b(slab([(x * 1.05, y) for x, y in out], .05, (s * .345, 0, .39), (s, 0, 0), 'glow_ffd23c', bev=.012))
    for z in (.115, .655): b(ring((0, 0, z), (0, 0, 1), .325, .016, BRASS, 18, 5))
    for y in (-1, 1): b(pipe([(0, y * .10, .97), (.02, y * .28, 1.05), (.0, y * .43, .90), (.0, y * .40, .66)], .022, 'rubber_b8352c' if y > 0 else 'rubber_2b2a2d', 6, (.95,), False, 7), ball((0, y * .395, .64), .045, COPPER, 6, 4))
    return m


@make('ink')
def ink(id):
    m = thing(id); b = lambda *p: m.add('body', *p); I = 'gloss_1d2a5e'; b(lathe([(0, 0), (.36, 0), (.41, .04), (.42, .13), (.40, .28), (.28, .42), (.16, .49), (.145, .52), (.145, .60), (.185, .615), (.185, .665), (0, .665)], (0, 0, 0), (0, 0, 1), I, 18, 45).tint('6f86d8', lambda V: .45 * ramp(V[:, 2], .26, .02)))
    b(lathe([(.13, .65), (.145, .80), (.14, .83), (0, .835)], (0, 0, 0), (0, 0, 1), CORK, 12, 40), lathe([(.15, .52), (.165, .53), (.165, .585), (.15, .595)], (0, 0, 0), (0, 0, 1), 'rope_c9a86a', 14, 40)); f = Field(lambda P: np.hypot(P[..., 0], P[..., 1]) - .418, (-1,) * 3, (1,) * 3)
    b(patch(f, (.42, 0, .185), .40, .19, 'paper_f3e8d0', 0, .016, 6, 1, jit=.02)); r, t = splash(.065, 14, 2, 6); g = f.grow(.020); P = g.onto([(.42, x * math.cos(q) * 1.4, .19 + x * math.sin(q)) for x, q in zip(r, t)]); b(slab([(-p[1], p[2]) for p in P], .02, (.446, 0, 0), (1, 0, 0), I))
    b(tube([(.165, .06, .62), (.215, .075, .54), (.30, .09, .44), (.36, .10, .38)], [(.045, .02), (.05, .03), (.045, .03), (.05, .035)], I, 6, 5, up=(1, 0, .6), ends='rr')); a = A(-.10, .12, .80); q = A(-.34, .42, 1.42); b(tube([a, (a + q) / 2 + A(.03, 0, .03), q], [(.014, .014), (.016, .016), (.008, .008)], 'quill_efe2c6', 5, 5))
    s = unit(q - a); w = unit(np.cross(s, (1, .2, 0))); pts = [a + (q - a) * t_ for t_ in np.linspace(.35, 1.08, 6)]; b(tube(pts, [(.02, .008), (.085, .012), (.11, .012), (.105, .012), (.07, .010), (0, 0)], 'quill_f2ead8', 4, up=np.cross(s, w), ends='oo', sharp=50).tint('5c74c4', lambda V: .7 * ramp(V[:, 2], 1.15, 1.5))); return m


# ---- item box: an open crate of cardboard strips, and a sewn parcel that turns inside
@make('box')
def crate(id):
    m = thing(id); h, w, z = .78, .08, .87; b = lambda *p: m.add('body', *p); m.joint('inner', 'body', 0, 0, z); r = np.random.RandomState(2); T, TH = 'cloth_b8352c', 'cloth_f2e2c0'
    for a in range(3):
        for s in (-1, 1):
            for t in (-1, 1): c = [0., 0., 0.]; e = [w, w, w]; c[(a + 1) % 3], c[(a + 2) % 3] = s * h, t * h; e[a] = h - w; b(vary(tile(A(c) + A(0, 0, z), e, CARD).rot(tuple(r.uniform(-.6, .6, 3)), (0, 0, z)), int(r.randint(99)), .16))
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):       # tape round the corners, sewn on
                o = A(sx * h, sy * h, z + sz * h); q = w + .022; b(box(o, (q, q, q), T, bev=.02))
                b(stitch(o + A(sx * q, .055 * sy * -1, -sz * .03), o + A(sx * q, -.055 * sy, -sz * .125), (sx, 0, 0), .014, TH, .014), stitch(o + A(sx * q, .02 * sy, -sz * .03), o + A(sx * q, .02 * sy, -sz * .125), (sx, 0, 0), .014, TH, .014), stitch(o + A(-.055 * sx, sy * q, -sz * .03), o + A(-.055 * sx, sy * q, -sz * .125), (0, sy, 0), .014, TH, .014), stitch(o + A(.02 * sx, sy * q, -sz * .03), o + A(.02 * sx, sy * q, -sz * .125), (0, sy, 0), .014, TH, .014))
    i = lambda *p: m.add('inner', *p); k = .54; i(box((0, 0, z), (k, k, k), 'card_d0a878', bev=.05)); F = ('felt_d9a326', 'felt_2fa39a')
    for n in range(4):
        a = n * math.pi / 2; d = A(math.cos(a), math.sin(a), 0); u, v, _ = frame(d); c = A(0, 0, z) + d * k; q = .41; i(slab([(x * q, y * q) for x, y in ((-1, -.8), (-.8, -1), (.8, -1), (1, -.8), (1, .8), (.8, 1), (-.8, 1), (-1, .8))], .03, c + d * .024, d, F[n % 2]))
        for s in range(4):
            e, g = [u, v, -u, -v][s], [v, -u, -v, u][s]
            for t in (-.17, .17): i(stitch(c + d * .024 + e * .455 + g * t, c + d * .024 + e * .345 + g * t, d, .018, 'cloth_fff4dc', .016))
        i(query(c + d * .024, d, .64, 'felt_fff4dc', th=.035, w=.11, seg=4, n_=7))
    i(tile((0, 0, z + k), (k + .012, .075, .014), T), tile((0, 0, z + k), (.075, k + .012, .014), T))
    for a in (45, 225): d = A(math.cos(math.radians(a)), math.sin(math.radians(a)), 0); o = A(0, 0, z + k + .02); i(tube([o, o + d * .16 + A(0, 0, .12), o + d * .27 + A(0, 0, .05), o + d * .13, o], [(.06, .014)] * 5, T, 4, 7, up=np.cross(d, (0, 0, 1)), ends='oo', sharp=60))
    return m


@make('button')
def sewbutton(id):
    m = thing(id, .5); c = A(0, 0, .5); K = 'gloss_2fa39a'; R, n = .45, 24; ring_ = lambda r, k, o=(0, 0), ph=0: [(o[0] + r * math.cos(2 * math.pi * i / k + ph), o[1] + r * math.sin(2 * math.pi * i / k + ph)) for i in range(k)]; hole = [ring_(.062, 8, (x * .105, y * .105), math.pi / 8) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    for s in (1, -1):
        P = lambda q, x: [c + A(s * x, -s * y, z) for y, z in q]; m.add('body', lathe([(R, 0), (R * .99, .045), (R * .93, .070), (R * .84, .062), (R * .74, .036)], c, (s, 0, 0), K, n, 60).tint('8fdcd2', lambda V: .45 * ramp(np.hypot(V[:, 1], V[:, 2] - .5), R * .86, R * .95)))
        o = ring_(R * .74, n); L = [o] + [h[::-1] for h in hole]; flat = [p for l in L for p in l]; T = tessellate_polygon([[Vector((x, y, 0)) for x, y in l] for l in L]); V = P(flat, .036); F = []
        for t in T: a, b_, d = (V[i] for i in t); F.append(t if np.cross(b_ - a, d - a) @ A(s, 0, 0) > 0 else t[::-1])
        m.add('body', Part(V, F, K, 40).tint('1d6b66', .25))
        if s > 0:
            for h in hole: a, b_ = P(h, .036), P(h, -.036); m.add('body', Part(a + b_, [(i, 8 + i, 8 + (i + 1) % 8, (i + 1) % 8) for i in range(8)], 'gloss_1d6b66', 60))
    return m


@make('arrow')
def arrow(id):
    """Amber glass chevron, flat on the road. Brighter in the middle, as if lit from inside."""
    m = thing(id); t = .13; V, F = [], []; ys = np.linspace(-1, 1, 13)       # across, one row for each y: back edge, bevels, middle, front edge
    for y in ys:
        q = abs(y); e = (1 - .05 * (q == 1)); x0, x1 = .06 - .86 * q, .80 - .92 * q; Y = 1.6 * y * (1 if q < 1 else .985); mid = (x0 + x1) / 2; h = t * (.62 if q == 1 else 1)
        V += [A(x0, Y, 0), A(x0 + .005, Y, h * .7), A(x0 + .075, Y, h), A(mid, Y, h * 1.04), A(x1 - .10, Y, h), A(x1 - .005, Y, h * .7), A(x1, Y, 0)]
    k = 7
    for i in range(len(ys) - 1): F += [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for j in range(k - 1)]
    F += [tuple(range(k))[::-1], tuple((len(ys) - 1) * k + j for j in range(k))]; p = Part(V, F, 'amber_f79a1c', 24)
    a, b, d = p.V[3], p.V[4], p.V[k + 3]
    if np.cross(b - a, d - a)[2] < 0: p.F = [f[::-1] for f in p.F]
    j = np.arange(len(p.V)) % k; q = np.abs(np.repeat(ys, k)); p.T = ((hexc('ffd86a'), np.where(j == 3, .95, np.where((j == 2) | (j == 4), .45, 0)) * (1 - .55 * q)), (hexc('b85a0c'), np.where((j < 1) | (j > 5), .7, np.where((j == 1) | (j == 5), .15, 0)))); m.add('body', p); return m


# ---- crane: hook, block and four ropes; its middle is the middle of the kart it carries
@make('crane')
def crane(id):
    m = thing(id); b = lambda *p: m.add('body', *p); z = 2.35; b(tube([(0, 0, z + .62), (0, 0, z + 5.6)], .060, 'rope_b8955c', 6, ends='of'))
    b(box((0, .10, z + .42), (.19, .035, .27), 'wood_c23a2c', bev=.02), box((0, -.10, z + .42), (.19, .035, .27), 'wood_c23a2c', bev=.02), lathe([(.15, -.05), (.17, -.05), (.14, 0), (.17, .05), (0, .05)], (0, 0, z + .46), (0, 1, 0), BRASS, 14, 35), cyl((0, -.16, z + .46), (0, .16, z + .46), .035, STEEL, seg=8, bev=.01))
    for y in (-1, 1): b(patch_flat((0, y * .137, z + .28), y))
    b(tube([(0, 0, z + .20), (0, 0, z + .06), (.12, 0, z - .04), (.13, 0, z - .20), (.0, 0, z - .29), (-.13, 0, z - .20), (-.12, 0, z - .10)], [.05, .05, .058, .062, .060, .048, .010], BRASS, 8, 14))
    for x in (-1, 1):
        for y in (-1, 1): e = A(x * .62, y * .42, .70); b(tube([(0, 0, z - .24), e], .032, 'rope_b8955c', 5, ends='oo'), ring(e, (x, -y, 0), .055, .018, BRASS, 8, 4), tube([e, A(x * .62, y * .44, .52)], [(.06, .012)] * 2, LEATHER, 4, up=(0, y, .2), ends='ff'))
    b(ring((0, 0, z - .21), (0, 1, 0), .07, .022, STEEL, 10, 5)); return m
def patch_flat(c, y): return star(c, (0, y, 0), .09, .04, 'paint_f0d9a0', .012)
