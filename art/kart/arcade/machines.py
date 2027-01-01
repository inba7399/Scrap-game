"""The arcade machines, each 30 wide, 30 deep, 72 high, front to +z. One machine is put together from a few models, so that few models give many machines:
cab<k> is the coloured body (white here, the room gives it a colour), cab<k>t its bright edges (white too), cab<k>x all the rest. name0..7 is the lit sign with the name of
the game, scr0..5 the running picture, art0..2 what is printed on the sides."""
from arckit import *

W = 30.
DARK, BLACK, GREY, STEEL, CHROME = 'dark:1b1a24', 'dark:0d0c13', 'gloss:3a3a4c', 'metal:9aa0aa', 'chrome:cfd6de'
BODY, EDGE = 'gloss:ffffff', 'plastic:ffffff'
# the outline of a machine from the side: (z, y). K: kick plate, panel, screen ... are found by these points
CLASSIC = [(-15, 0), (11, 0), (12.6, 5), (12.6, 27), (15, 30), (15, 33.6), (6.6, 37.4), (4.2, 40.5), (-1.6, 57.6), (-.6, 60.4), (9.5, 62.4), (11.8, 65), (10.6, 70.6), (9, 72), (-12, 72), (-15, 69.5)]
ROUND = [(-15, 0), (8, 0), (9.6, 5), (10.4, 16), (12, 27), (14.6, 30.5), (15, 33), (13.4, 34.8), (6.6, 37.4), (4.2, 40.5), (-1.6, 57.6), (1, 61), (8, 62), (11.8, 65), (12, 68.5), (9.4, 71.4), (4, 72), (-9, 72), (-13.6, 69.6), (-15, 64)]
def side(out): return slab(out, 1.6, BODY, 'x')
def edge(out, x, w=1.7, mat=EDGE, d=.22):
    """A bright rim around the outline."""
    q = A(out); g = grow(q, d); n = len(q); s = 1 if area_(q) > 0 else -1; V = np.vstack([np.column_stack([np.full(n, x - w / 2), g[:, 1], g[:, 0]]), np.column_stack([np.full(n, x + w / 2), g[:, 1], g[:, 0]])])
    p = P(V, [((i + 1) % n, i, i + n, (i + 1) % n + n)[::-s] for i in range(n)], mat, 50); f = lambda a: P(np.column_stack([np.full(2 * n, a), np.r_[g[:, 1], q[:, 1] * 1 - 0], np.r_[g[:, 0], q[:, 0]]]), [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], mat, 30); return [p]
def area_(q): return .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])
def cut_(out): """Fewer points for the simple version."""; return [out[i] for i in ((0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 14) if out is CLASSIC else (0, 1, 3, 4, 6, 9, 10, 12, 13, 15, 17, 19))] if LOW[0] else out
def sheet_(a, b, w, mat, look=(0, .3, 1)): """A board across the machine from (z, y) a to b."""; x = w / 2; return quad((-x, a[1], a[0]), (x, a[1], a[0]), (x, b[1], b[0]), (-x, b[1], b[0]), mat, look)
def on(a, b, ps, t=.5, x=0., lift=.05):
    """Lays flat things (in the x-y plane, looking to +z) onto the board from a to b; t: how far up their middle is."""
    a, b = A(a), A(b); d = b - a; an = math.degrees(math.atan2(d[1], d[0])); m = a + d * t; n = A(d[1], -d[0]) / np.linalg.norm(d); return each(ps, lambda p: p.at(rx=90 - an).at(x, m[1] + n[1] * lift, m[0] + n[0] * lift))

def cab(out, glow=False):
    """Body: two sides and the boards between them."""
    c = cut_(out); s = [side(c).at(x=14.1), side(c).at(x=-14.1)]; w = W - 3
    if LOW[0]: s = [drop(s[0], (-1, 0, 0), (0, -1, 0), (0, 0, -1)), drop(s[1], (1, 0, 0), (0, -1, 0), (0, 0, -1))]
    i = out.index((6.6, 37.4)); f = [q for q in out[1:i] if q[1] < 31]; b = [sheet_((a[0] - 1.1, a[1]), (b[0] - 1.1, b[1]), w, 'gloss:d2d2d8') for a, b in zip(f[1:], f[2:])]
    top = [sheet_((9, 71.8), (-12, 71.8), w, BODY, (0, 1, 0))]; return s + b + top
def trim(out, mat=EDGE):
    c = cut_(out); z = 12.0 if out is CLASSIC else 9.9; a = ((-11.8, 7), (-11.8, 25), (11.8, 25), (11.8, 7)); return [edge(c, 14.1, mat=mat), edge(c, -14.1, mat=mat)] + ([strip(a, .5, mat).at(z=z)] if out is CLASSIC else [*hi(*[strip([(s * 12.4, 27 - k * 3), (s * 8.6, 27 - k * 3 - 6)], .7, mat).at(z=z + .7) for s in (-1, 1) for k in range(3)])])
def stick(x, c, h=3.4): return [rod((x, 0, 0), (x * 1.02, h, .5), .28, CHROME, lo(6, 3)), ball(.95, .95, .95, c, lo(10, 6), lo(7, 4)).at(x * 1.02, h + .5, .5), *hi(lathe([(1.5, 0), (1.4, .25), (.5, .5)], BLACK, 12).at(x))]
def knob(x, z, c, r=.72): return lathe([(r, 0), (r, .34), (r * .7, .55), (0, .6)], c, lo(10, 5), 50).at(x, 0, z) if not LOW[0] else rect(0, 0, r * 1.7, r * 1.7, c).at(rx=-90).at(x, .12, z)
def doors(z, y0=6, tall=17):
    """The door with the slots for coins."""
    if LOW[0]: return [rect(0, y0 + tall / 2, 12, tall, 'metal:565a66', z + .3), rect(-2.6, y0 + tall * .7, 2, 2.6, 'glow:c83418', z + .42), rect(2.6, y0 + tall * .7, 2, 2.6, 'glow:c83418', z + .42)]
    o = [bx(0, y0, z, 12.6, tall, .8, 'metal:4a4d58', .25), bx(0, y0 + .8, z + .35, 11, tall - 1.6, .5, 'metal:6a6e7a', .2)]
    for x in (-2.6, 2.6): o += [bx(x, y0 + tall * .58, z + .75, 3, 4.4, .5, 'dark:14141a', .15), rect(x, y0 + tall * .74, 2.1, 2.6, 'glow:c83418', z + 1.02), rect(x, y0 + tall * .74, .34, 1.7, BLACK, z + 1.05), bx(x, y0 + tall * .2, z + .7, 2.6, 2.6, .3, 'dark:121218', .1)]
    return o + [lathe([(.5, 0), (.45, .4), (0, .5)], CHROME, 8).at(rx=90).at(4.4, y0 + 2.4, z + .6)]
def inner(out, glow):
    """Everything between the sides: control panel, frame of the screen, loudspeaker under the sign, coin door."""
    w = W - 3; i = out.index((6.6, 37.4)); a, b, c, d = out[i - 1], out[i], out[i + 1], out[i + 2]; lip = out[i + 3]; o = []
    a = max(out[:i], key=lambda q: q[0] + q[1]); o += [sheet_(a, b, w, 'gloss:22202e'), sheet_(b, c, w, BLACK), sheet_(c, d, w, 'dark:15141d'), sheet_(d, out[i + 4], w, 'dark:121119', (0, -1, .2)), sheet_((a[0], a[1] - 3.6), a, w, GREY), sheet_((a[0] - 3.2, a[1] - 3.7), (a[0], a[1] - 3.6), w, BLACK, (0, -1, 0))]
    # the panel: two sticks, rows of buttons, a printed line of light
    p = []
    for s, col in ((-1, 'gloss:e03a2c'), (1, 'gloss:2c6ae0')):
        p += stick(s * 9.6, col); p += [knob(s * 9.6 + 3.4 + k * 2.1, z, q) for k, (z, q) in enumerate(((.7, 'glow:c8a018'), (.1, 'glow:28a05c'), (.3, 'glow:c83470'))) if s < 0] + [knob(s * 9.6 - 3.4 - k * 2.1, z, q) for k, (z, q) in enumerate(((.7, 'glow:c8a018'), (.1, 'glow:2878c8'), (.3, 'glow:c83470'))) if s > 0]
    an = math.degrees(math.atan2(b[1] - a[1], a[0] - b[0])); o += each(p, lambda q: q.at(rx=an).at(0, (a[1] + b[1]) / 2 + .1, (a[0] + b[0]) / 2))
    o += on(a, b, [strip([(-13, 0), (13, 0)], .5, glow)], .08)
    # the frame around the screen, and lights under the sign
    o += on(c, d, hi(strip([(-12.4, -8.6), (12.4, -8.6), (12.4, 8.6), (-12.4, 8.6)], .45, glow, True)), .5, 0, .12); o += on(d, out[i + 4], [rect(-7, 0, 9, 2.2, 'glow:b8a890'), rect(7, 0, 9, 2.2, 'glow:b8a890')], .55)
    f = [q for q in out[1:i] if q[1] < 31]; o += [sheet_(f[0], (f[1][0] - .6, f[1][1]), w, BLACK)]; z = f[1][0] - 1.1 + (.35 if out is ROUND else 0); return o + doors(z + (.5 if out is ROUND else 0), 6.5, 15)
def cab0(): return cab(CLASSIC)
def cab0t(): return trim(CLASSIC)
def cab0x(): return inner(CLASSIC, 'glow:c83090')
def cab1(): return cab(ROUND)
def cab1t(): return trim(ROUND, 'glow:b0b0b0')
def cab1x(): return inner(ROUND, 'glow:28a0c0')

# ---- a racer with a seat
HOOD = [(-15, 0), (-2, 0), (-1, 22), (5, 27), (5, 31), (-2, 34.5), (-4.5, 57), (-3, 60), (3, 61), (4.6, 64), (3.4, 71), (1, 72), (-13, 72), (-15, 70)]
SEAT = [(3.5, 0), (15, 0), (15, 8), (14.2, 40), (12.4, 44.5), (9.6, 44.5), (9, 41), (8.2, 21), (3, 19), (2.4, 12)]
def cab2(): s = slab(HOOD, 1.6, BODY, 'x'); t = slab(SEAT, 2, BODY, 'x'); return [s.at(x=13.6), s.at(x=-13.6), t.at(x=9), t.at(x=-9), sheet_((-2.8, 1), (-1.8, 22), 26, 'gloss:d2d2d8'), sheet_((-1.8, 22), (4, 27), 26, 'gloss:d2d2d8', (0, -.2, 1)), sheet_((1, 71.8), (-13, 71.8), 26, BODY, (0, 1, 0))]
def cab2t(): return [edge(HOOD, 13.6, mat=EDGE), edge(HOOD, -13.6, mat=EDGE), edge(SEAT, 9, 2.1), edge(SEAT, -9, 2.1)]
def cab2x():
    g = 'glow:c87818'; o = [sheet_((4, 27), (4, 31), 26, GREY), sheet_((4, 31), (-2, 34.5), 26, 'gloss:22202e'), sheet_((-2, 34.5), (-4.5, 57), 26, 'dark:15141d'), sheet_((-4.5, 57), (-3, 60), 26, BLACK), sheet_((-3, 60), (3, 61), 26, 'dark:121119', (0, -1, .2)), rect(0, 60.3, 20, 3, 'glow:b8a890').at(rx=90).at(0, 60.2, -60.3 + .2) if 0 else None]
    o = [p for p in o if p is not None]; o += [ring(3.6, .55, 'rubber:15151a', lo(18, 8), lo(6, 4), 'z').at(rx=-28).at(0, 33.4, 7), rod((0, 31.5, 3), (0, 33.4, 7), .8, DARK, lo(8, 4)), lathe([(1.3, 0), (1.1, .7), (0, .8)], 'gloss:d8a818', lo(10, 5)).at(rx=62).at(0, 33.2, 6.8), *hi(*[rod((0, 33.4, 7), (3.5 * math.sin(a), 33.4 + 3.1 * math.cos(a), 7 - 1.6 * math.cos(a)), .42, STEEL, 5) for a in (1.6, 3.14, 4.7)])]
    c = 'cloth:3a3a48'; o += [bx(0, 9, 8.6, 16, 9, 11, c, 1.6), bx(0, 18, 12, 16, 23, 4, c, 1.6), *hi(bx(0, 18.2, 10.6, 9, 15, 1.6, 'cloth:b8402c', .7), bx(0, 17.6, 7.4, 9, 1.2, 8, 'cloth:b8402c', .5), bx(-4, 2, .5, 3.4, 5, 1, STEEL, .2).at(0, 0, 0), bx(4, 2, .5, 3.4, 5, 1, STEEL, .2)), bx(0, 0, 5, 12, 2, 14, BLACK, .2), *on((-2, 34.5), (-4.5, 57), [strip([(-12.2, -10), (12.2, -10), (12.2, 10), (-12.2, 10)], .5, g, True)], .5, 0, .1)]
    return o + [bx(x, 62.5, 4.2, 1.6, 7, .8, g, .2) for x in (-12.6, 12.6)]

# ---- a small claw machine
def toy(kind, c, k=1., d=None, few=False, **p):
    """A plush toy that sits, about 8 high. Its belly has the colour d. few: for a heap of them."""
    d = d or 'plush:f4e6d2'; c = 'plush:' + c; hi = (lambda *q: []) if LOW[0] else (lambda *q: [x for x in flat(*q) if not few or len(x.T) < 60]); B = lambda *r, m=c, s=(9, 6): ball(*r[3:], m, lo(7 if few else s[0], 5), lo(4 if few else s[1], 3)).at(*r[:3]); E = lambda y, z, x=.95, r=.34: [ball(r, r * 1.15, r, 'gloss:101018', 5, 3).at(i * x, y, z) for i in (-1, 1)]
    o = [B(0, 2.4, 0, 2.7, 2.6, 2.3)]
    if kind == 'bear': o += [B(0, 5.9, .2, 2.5, 2.25, 2.1), B(-1.8, 7.7, 0, .85, .85, .5, s=(6, 4)), B(1.8, 7.7, 0, .85, .85, .5, s=(6, 4)), *hi(B(0, 2.3, .7, 1.9, 1.9, 1.9, m=d), B(0, 5.3, 1.7, 1.15, .9, .9, m=d, s=(6, 4)), ball(.38, .28, .3, 'gloss:241820', 5, 3).at(0, 5.7, 2.55), *E(6.4, 2.0))]
    if kind == 'bunny': o += [B(0, 5.9, .2, 2.3, 2.2, 2.0), B(-1.0, 9.0, -.2, .65, 2.2, .45, s=(8, 6)), B(1.0, 9.0, -.2, .65, 2.2, .45, s=(8, 6)), *hi(B(0, 2.3, .7, 1.9, 1.9, 1.9, m=d), B(-1.0, 9.0, .05, .35, 1.6, .35, m='plush:f0a0b8', s=(6, 4)), B(1.0, 9.0, .05, .35, 1.6, .35, m='plush:f0a0b8', s=(6, 4)), ball(.3, .24, .3, 'plush:e86a8a', 6, 4).at(0, 5.6, 2.2), *E(6.2, 1.9, .85))]
    if kind == 'chick': o += [B(0, 5.7, .3, 2.2, 2.1, 2.0), lathe([(.95, 0), (.5, .8), (0, 1.5)], 'plush:f08a1c', lo(8, 4)).at(k=(1, 1, .55)).at(rx=90).at(0, 5.3, 2.1), *hi(B(-2.5, 2.9, 0, .6, 1.6, 1.4, s=(6, 4)), B(2.5, 2.9, 0, .6, 1.6, 1.4, s=(6, 4)), *E(6.2, 2.05, .9))]
    if kind == 'blob': o = [B(0, 3.2, 0, 3.1, 3.3, 2.8), *[B(math.sin(a) * 2.5, .9, math.cos(a) * 2.5, 1.1, .9, 1.1, s=(6, 4)) for a in np.arange(lo(6, 4)) * TAU / lo(6, 4)], *hi(ball(.8, .95, .5, 'gloss:f6f6f6', 8, 5).at(-.95, 4.2, 2.35), ball(.8, .95, .5, 'gloss:f6f6f6', 8, 5).at(.95, 4.2, 2.35), *E(4.2, 2.85, .9, .42))]
    if kind != 'blob': o += [B(-1.5, .8, 1.9, 1.05, .95, 1.3, s=(6, 4)), B(1.5, .8, 1.9, 1.05, .95, 1.3, s=(6, 4)), *hi(B(-2.4, 3.3, .8, .75, 1.5, .8, s=(6, 4)), B(2.4, 3.3, .8, .75, 1.5, .8, s=(6, 4)))]
    return each(o, lambda q: q.at(k=k).at(**p))
KINDS_, COLS = ['bear', 'bunny', 'chick', 'blob'], ['f0a6c0', 'f6d860', '9ad4f0', 'f4f0ea', 'c8a0e8', 'f0905a', '8ce0a8', 'e8607a', 'b98a5a']
def heap(x0, x1, z0, z1, y, rows, k=1., seed=1, step_=5.4):
    """Toys in a heap: rows of them, each higher row further back (towards z0)."""
    s = [seed]; R = lambda: (s.__setitem__(0, s[0] * 16807 % 2147483647), s[0] / 2147483647)[1]; o = []
    for r in range(rows):
        f = r / max(1, rows - 1) if rows > 1 else 0; n = max(1, int((x1 - x0) / (step_ * k)))
        for i in range(n): o += toy(KINDS_[int(R() * 3.99)], COLS[int(R() * 8.99)], k * (.85 + R() * .25), few=True, x=x0 + (x1 - x0) * (i + .5 + (.25 if r % 2 else -.1)) / n, z=z1 + (z0 - z1) * f + (R() - .5), y=y + f * (rows - 1) * 3.0 * k, ry=(R() - .5) * 70, rz=(R() - .5) * 24, rx=(R() - .5) * 14)
    return o
def grab(y, l=6., r=2.6, mat=CHROME):
    """The claw: a cable, a drum and three fingers. y: height of its middle, the cable goes l up."""
    o = [rod((0, y, 0), (0, y + l, 0), .22, 'dark:22222a', 4), lathe([(0, -.9), (.9, -.8), (1.0, .5), (.6, 1.1), (0, 1.2)], mat, lo(10, 6)).at(0, y, 0)]
    for a in range(3): o += each([tube([(0, -.4, .8), (0, -1.0, r * .95), (0, -2.6, r), (0, -3.7, r * .35)], (.34, .22), mat, 4, lo(6, 3))], lambda q: q.at(ry=a * 120 + 30).at(0, y, 0))
    return o
def crane0(): """Body, white: base and roof."""; return [bx(0, 0, 0, 30, 27, 30, BODY, .5), bx(0, 62, 0, 30, 10, 30, BODY, .5)] if not LOW[0] else [drop(bx(0, 0, 0, 30, 27, 30, BODY), (0, -1, 0), (0, 0, -1)), drop(bx(0, 62, 0, 30, 10, 30, BODY), (0, 0, -1))]
def crane0t(): g = 'glow:b0b0b0'; return [glowline([(x * 14.4, 27), (x * 14.4, 62)], g, .55).at(0, 0, 14.4) for x in (-1, 1)] + [glowline([(-14.6, y), (14.6, y)], g, .5).at(0, 0, 14.7) for y in (27, 62)]
def crane0x():
    o = [bx(0, 27, 0, 29, .6, 29, 'plush:7a4a8c', 0), quad((-14, 27, -14), (14, 27, -14), (14, 62, -14), (-14, 62, -14), 'glow:5c3418', (0, 0, 1)), quad((-14, 61.9, -14), (14, 61.9, -14), (14, 61.9, 14), (-14, 61.9, 14), 'glow:8c7450', (0, -1, 0)), *[bx(x * 14.3, 27, -14.3, 1.2, 35, 1.2, CHROME, 0) for x in (-1, 1)]]
    o += heap(-13, 13, -10, 9, 27.6, 3, lo(1.3, 1.5), 5); o += each(grab(49, 8, 2.8), lambda p: p.at(-3, 0, 2)) + [bx(-3, 57, 2, 4, 3, 4, DARK, .2), bx(0, 59.6, 2, 28, .8, 1, STEEL, 0)]
    # glass is only hinted at: two thin streaks of light
    o += [quad((a, 32, 14.5), (a + .7, 32, 14.5), (a + 9.7, 58, 14.5), (a + 9, 58, 14.5), 'glow:3c4656', (0, 0, 1)) for a in hi_((-9, -6.6))]
    o += [bx(-7, 8, 14.7, 11, 11, 1, BLACK, .2), rect(-7, 13.5, 8.6, 8, 'glow:30204c', 15.3), bx(6.5, 17, 15, 13, 7, 2.4, GREY, .4), *each(stick(3.6, 'gloss:e03a2c', 2.6), lambda p: p.at(0, 24, 15)), knob(9, 0, 'glow:c83418', 1.1).at(0, 24, 15), rect(6.5, 9, 6, 5, 'metal:6a6e7a', 15.1), rect(6.5, 9.6, 1.6, 2, 'glow:c83418', 15.2)]
    o += [rect(0, 67, 27, 7.4, 'glow:481848', 15.1), *at(printed('GRABBO', 4.6, 'glow:d8b030'), 0, 64.7, 15.2)]; return [p for p in o if p is not None]
def hi_(x): return () if LOW[0] else x

# ---- the names of the games: a lit sign, standing at y 63 to 71 in front of z 11
NAMES = [('FLOOMP', '3a1050', 'd8b428'), ('KRUMBO', '601420', 'd8c8a0'), ('ZIGZOO', '0c3050', '40c0d8'), ('BOINKO', '143c20', 'd8d048'), ('GLURP', '4c2c08', '58c840'), ('MOPSTAR', '101c58', 'd86090'), ('VROOMY', '50200a', 'd8a830'), ('WOBBA', '440c40', '50c8c0')]
def name(i):
    def make():
        w, back, ink = NAMES[i]; a, b = (11.9, 64.0), (10.7, 71.0); o = [sheet_(a, b, 26.8, f'glow:{back}', (0, 0, 1))]; h = 4.6 if len(w) < 7 else 4.1
        o += on(a, b, at(printed(w, h, f'glow:{ink}', .2), 0, -h / 2), .5, 0, .14); o += on(a, b, hi(*at(printed(w, h, 'dark:08060e', .3), .25, -h / 2 - .25)), .5, 0, .07)
        deco = [star(1.7), bolt(4.6), [(p[0], p[1]) for p in circle((0, 0), 1.5, 10)]][i % 3]; m = width(w, h) / 2 + 2.6
        if m < 12.4: o += on(a, b, [face(deco, f'glow:{ink}').at(x=s * m) for s in (-1, 1)], .5, 0, .14)
        return o
    return make
# ---- the running pictures: the number of the piece in the mesh picks the game, so each one gets some lost specks before it
def scr(i):
    def make():
        o = [P([(0, 0, -1 - j * .1), (.001, 0, -1 - j * .1), (0, .001, -1 - j * .1)], [(0, 1, 2)], 'dark:000000') for j in range(i)]; nx, ny = lo(6, 1), lo(4, 1); V = [(x * 11, y * 8.2, lo(.9, 0) * (1 - x * x) * (1 - y * y)) for y in np.linspace(-1, 1, ny + 1) for x in np.linspace(-1, 1, nx + 1)]; m = nx + 1
        return o + [P(V, [(r * m + c, r * m + c + 1, (r + 1) * m + c + 1, (r + 1) * m + c) for r in range(ny) for c in range(nx)], 'screen:ffffff', 80)]
    return make
# ---- printed on both sides
def both_(ps): return each(ps, lambda p: p.at(k=(-1, 1, 1)).at(ry=90).at(15.0)) + each(ps, lambda p: p.at(ry=-90).at(-15.0))
def art0():
    """A rocket flies up out of a ring of stars."""
    c = lambda h, z=0.: f'glow:{h}'; o = [face(circle((1, 20), 9.5, lo(22, 10)), 'gloss:2a1a5c', .02), face(circle((1, 20), 7, lo(18, 8)), 'gloss:e0507a', .05), face([(-9, 2), (-5, 2), (9, 46), (6, 50)], 'gloss:f0b428', .08), face([(-3, 2), (-1, 2), (10, 40), (8.6, 44)], 'gloss:28b4c8', .08)]
    r = [(0, 9), (2.6, 4), (2.6, -4), (5, -8), (1.6, -6), (-1.6, -6), (-5, -8), (-2.6, -4), (-2.6, 4)]; o += [q.at(rz=-16).at(0, 24) for q in (face(r, 'gloss:f4f0e6', .12), face(circle((0, 2), 1.3, lo(10, 6)), 'gloss:2878c8', .16), face([(-1.5, -6.4), (1.5, -6.4), (0, -12)], 'gloss:f07818', .12))]
    return both_(o + [face(star(s), 'gloss:f6e070', .1).at(x, y) for x, y, s in ((-9, 34, 1.8), (-7, 58, 2.2), (-2, 64, 1.3), (-10, 48, 1.2), (8, 10, 1.6))])
def art1():
    """Waves in three colours and a big bolt."""
    w = lambda y, h, c, z: face([(x, y + math.sin(x * .28 + y) * 2.4) for x in np.linspace(-14.4, 9.6, lo(11, 6))] + [(x, y + h + math.sin(x * .28 + y + .5) * 2.4) for x in np.linspace(9.6, -14.4, lo(11, 6))], c, z); return both_([w(4, 5, 'gloss:28b4c8', .03), w(10, 5, 'gloss:f0b428', .03), w(16, 5, 'gloss:e0507a', .03), face([(x * 1.2, y * 1.06) for x, y in bolt(34)], 'gloss:241448', .06).at(-3, 41), face(bolt(32), 'gloss:fae048', .1).at(-3, 41)])
def art2():
    """A round monster with one eye that we made up."""
    b = [(math.cos(a) * 8.4 * (1 + .07 * math.cos(a * 9)), math.sin(a) * 9 * (1 + .07 * math.cos(a * 9))) for a in np.arange(lo(36, 18)) * TAU / lo(36, 18)]; o = [face([(-14.4, 3), (10, 3), (10, 26), (-14.4, 50)], 'gloss:3a1a70', .02), face(b, 'gloss:58c850', .06), face(circle((0, 2), 4, lo(16, 8)), 'gloss:f6f6ee', .1), face(circle((.8, 1.6), 1.9, lo(12, 6)), 'gloss:181420', .13), face([(-4.5, -3.6), (4.5, -3.6), (2.6, -6.4), (-2.6, -6.4)], 'gloss:701828', .1), face([(-2.6, -3.6), (-.8, -3.6), (-1.7, -5)], 'gloss:f6f6ee', .13), face([(1.0, -3.6), (2.8, -3.6), (1.9, -5)], 'gloss:f6f6ee', .13)]
    return both_([o[0], *at(o[1:], -2, 27), *[face(circle((x, y), r, lo(10, 6)), c, .05) for x, y, r, c in ((-10, 52, 2.4, 'gloss:f0b428'), (-5, 60, 1.6, 'gloss:e0507a'), (-11, 64, 1.1, 'gloss:28b4c8'))]])

def booth():
    """The photo booth: 44 wide, 32 deep. A curtain hangs half open, strips of small pictures stick beside it."""
    R, C = 'gloss:b8305c', 'gloss:f0e4d0'; o = [bx(-20.5, 0, 0, 3, 72, 32, C), bx(20.5, 0, 0, 3, 72, 32, C), bx(0, 0, -15, 41, 72, 2, 'gloss:3a2a5c', 0), bx(0, 56, 0, 41, 16, 31.6, R), bx(-11, 0, 12.5, 16.4, 56, 5, R), bx(8, 0, 2, 23, 1.6, 26, BLACK, 0)]
    o += [bx(8, 1, -6, 12, 15, 12, 'plastic:f0a818', .6)]; n = lo(26, 9); x = np.linspace(-2.6, 11, n); V = [(a, y, 13.6 + (1.0 if i % 2 else -.9) * (1 if y < 50 else .6)) for y in (9, 53) for i, a in enumerate(x)]; o += [P(V, [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], 'cloth:6a2aa0', 80), P(V, [(i, i + 1, i + 1 + n, i + n)[::-1] for i in range(n - 1)], 'cloth:6a2aa0', 80), rod((-3, 53.4, 13.6), (19, 53.4, 13.6), .6, CHROME, lo(8, 4))]
    faces = ['f2c49a', '9ad4f0', 'b8e08a', 'f0a6c0']
    for i, (px, c) in enumerate(((-16, 'f4f0ea'), (-11.3, 'f4f0ea'), (-6.6, 'f4f0ea'))):
        o += [rect(px, 29 + i * 1.5, 4, 17, f'paper:{c}', 15.1)] + [q for k in range(4) for q in (rect(px, 23 + i * 1.5 + k * 4, 3.3, 3.5, f'gloss:{("28406a", "6a2850", "286048")[(i + k) % 3]}', 15.15), face(circle((px + (k % 2 - .5) * .6, 22.8 + i * 1.5 + k * 4), 1.15, lo(10, 5)), f'gloss:{faces[(i * 2 + k) % 4]}', 15.2), *hi(rect(px - .4 + (k % 2 - .5) * .6, 23.1 + i * 1.5 + k * 4, .25, .35, 'gloss:181420', 15.23), rect(px + .4 + (k % 2 - .5) * .6, 23.1 + i * 1.5 + k * 4, .25, .35, 'gloss:181420', 15.23)))]
    o += [rect(-11, 12, 10, 8, BLACK, 15.1), rect(-11, 12, 8, 2, 'glow:c8a018', 15.2), rect(0, 64, 37, 11, 'glow:d0a8b8', 15.95), *at(printed('SNAPPY', 6.4, 'glow:901c50', .2), 0, 60.8, 16.1), *hi(*[lathe([(.9, 0), (.8, .6), (0, 1)], 'glow:d8b050', 6).at(rx=90).at(x, y, 15.9) for x in np.linspace(-18, 18, 10) for y in (57.4, 70.6)])]; return o
MODELS = {'cab0': cab0, 'cab0t': cab0t, 'cab0x': cab0x, 'cab1': cab1, 'cab1t': cab1t, 'cab1x': cab1x, 'cab2': cab2, 'cab2t': cab2t, 'cab2x': cab2x, 'crane0': crane0, 'crane0t': crane0t, 'crane0x': crane0x, 'booth': booth, 'art0': art0, 'art1': art1, 'art2': art2, **{f'name{i}': name(i) for i in range(len(NAMES))}, **{f'scr{i}': scr(i) for i in range(6)}}
