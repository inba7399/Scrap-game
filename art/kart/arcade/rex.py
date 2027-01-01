"""The dinosaur that snaps at the track. It strides over the way between its legs and looks to -x; its middle is the middle of the pedestal (-45, -90 in the room), y = 0 the floor.
m_body (tail, trunk, neck, arms) is one soft skin: the room file bends it along SPINE, so these points stand there as well. m_head and m_jaw turn around HEAD and JAW; base is what stands still."""
from arckit import *
from machines import BLACK, DARK

SPINE = A([(5, 30, 0), (-3.5, 34.5, .4), (-9.5, 42, 1.4), (-9, 49.5, 2.4), (-6, 55, 3)]); HEAD = SPINE[-1]; BALL = A(-19, 53, 6); JAW_ = A(0, -1.6, 1.2); YAW = math.degrees(math.atan2(*(BALL - HEAD)[[0, 2]]))
GREEN, BACK, BELLY, MOUTH, TOOTH = lin('6ea838'), lin('1f4a20'), lin('f6e6a6'), 'gloss:a82430', 'stone:f6eeda'
def track_(V):
    """For each point: how far along the spine (0..1), and how much it lies on the belly side (-1 back .. 1 belly)."""
    c = curve(SPINE, 60); t = unit(np.gradient(c, axis=0)); d = np.linalg.norm(V[:, None] - c[None], axis=2); i = d.argmin(1); v = unit(V - c[i]); b = unit(np.cross(t[i], np.tile(A(0, 0, 1), (len(V), 1)))); return i / 60, -(v * b).sum(1)
def skin(V, N, belly, along, seed=0):
    """Airbrushed: dark stripes over the back, a light belly, small spots."""
    s = .5 + .5 * np.sin(along * 1.0 + 1.6 * noise(V, .16, seed)); up = step(.15, -.55, belly); c = mix(GREEN, BACK, up * (.40 + .60 * step(.45, .78, s)) + .24 * step(.3, -.2, belly) * step(.60, .85, s)); c = mix(c, BELLY, step(.30, .62, belly)); n = noise(V, 1.1, seed + 3) * .6 + noise(V, 2.3, seed + 4) * .4; return c * (.80 + .42 * n)[:, None]
def lumps(k=.16, f=.95): """Skin of knobs: pushes the fine skin in and out."""; return lambda V, N: V + N * ((noise(V, f, 9) - .5) * 2 * k)[:, None]

def trunk():
    tail = [(12, 31.5, .5, 7), (20, 31, 3, 4.9), (26.5, 32.5, 8.5, 3.5), (29.5, 36.5, 15.5, 2.4), (29, 42, 21.5, 1.4), (26.5, 47, 25, .35)]; bones = []
    p = A([(7, 30.5, 0, 8.6), (3, 32, .1, 9.4), (-3.5, 34.5, .4, 9.2), (-7.4, 38.5, .9, 8.4), (-9.5, 42.5, 1.4, 7.2), (-9.6, 46.5, 1.9, 6.1), (-8.8, 50, 2.4, 5.6), (-6.4, 54.4, 2.9, 5.3), (-5, 56.5, 3.1, 4.8)]); bones += bone(p[:, :3], p[:, 3], 20, 26)
    t = A([(4, 31, 0, 8.4), *tail]); bones += bone(t[:, :3], t[:, 3], 18, 26); bones += [blob(-10.5, 39.5, 1 + s * 3.6, 5.2, 5.6, 4.2) for s in (-1, 1)]
    s = Skin(bones, .6, 6, lumps(.15))
    def colour(V, N):
        t, b = track_(V); tail_ = step(7, 13, V[:, 0]); b = np.where(V[:, 0] > 9, b * (1 - tail_) + -N[:, 1] * tail_, b); return skin(V, N, b, np.where(V[:, 0] > 6, V[:, 0] * .62 + V[:, 2] * .55, 3.7 - t * 21))
    o = [s.get(lo(4200, 900), 'plastic:ffffff', colour)]
    # a comb of soft spikes from the neck to the end of the tail
    c = np.vstack([curve(SPINE, 30)[::-1], curve(A(tail)[:, :3], 20)]); t = unit(np.gradient(c, axis=0)); n = lo(23, 12)
    for k in range(n):
        f = .1 + .9 * (k + .5) / n; i = int(f * (len(c) - 1)); up = unit(A(0, 1, 0) * .01 + (np.cross(A(0, 0, 1), t[i]) if c[i][0] < 8 else A(0, 1, 0) - t[i] * t[i][1])); up = up if up[1] > 0 or c[i][0] < -2 and up[0] > 0 else -up; h = s.drop(c[i] + up * 16, -up, 16)
        if h is None: continue
        z = (2.5 if k % 2 else 1.9) * (1 - .62 * max(0, f - .55) / .45) * (.75 + .25 * step(0, .15, f)); a = t[i]; w = unit(np.cross(up, a)); b = h[0] - up * .5; V = [b + a * z * .85, b + w * z * .36, b - a * z * .85, b - w * z * .36, b + up * (z * 1.15 + .5) + a * z * .45]; q = P(V, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'plastic:b8401c', 50); m = A(V).mean(0); T = np.array(q.T); nn = np.cross(q.V[T[:, 1]] - q.V[T[:, 0]], q.V[T[:, 2]] - q.V[T[:, 0]]); q.T = [tuple(e) if nn[j] @ (q.V[list(e)].mean(0) - m) > 0 else tuple(e[::-1]) for j, e in enumerate(q.T)]; o.append(q)
    # two short arms with two claws each
    for sd in (-1, 1):
        r = bone([(-14.5, 40.5, 1.2 + sd * 6.2), (-17.6, 37.8, 1.2 + sd * 7.6), (-20.8, 38.4, 1.4 + sd * 6.4), (-21.8, 37.4, 1.4 + sd * 5.8)], [1.9, 1.35, 1.05, 1.0], 8, lo(8, 4)); a = Skin(r, .4, 4).get(lo(260, 70), 'plastic:ffffff', lambda V, N: skin(V, N, -N[:, 1] * .3, V[:, 0] * 1.5)); o.append(a)
        o += [tube([(-21.9, 37.2, 1.4 + sd * 5.8 + k), (-23.0, 36.2, 1.4 + sd * 5.7 + k * 1.3), (-23.0, 34.9, 1.4 + sd * 5.6 + k * 1.3)], [.44, .32, .05], TOOTH, lo(5, 3), ends='oo') for k in (-.6, .6)]
    return o
def leg(hip, knee, ankle, ball_, sd):
    """Thigh, shin, foot with three toes; the foot stands on y = 3.6."""
    h, k, a, b = A(hip), A(knee), A(ankle), A(ball_); r = bone([h + A(0, 2.5, -sd * 1.5), h + (k - h) * .45 + A(0, .4, sd * .8), k, k + (a - k) * .45 + A(1.0, 0, 0), a, b], [7.2, 6.6, 4.3, 3.7, 2.3, 2.7], 14, 22); toes = []
    for i, d in enumerate((-26, 0, 26)):
        v = A(-math.cos(rad(d)), 0, math.sin(rad(d))) * (6.2 if d == 0 else 5.3); r += bone([b + A(0, -.4, 0), b + v * .55 + A(0, -.1, 0), b + v + A(0, -1.0, 0)], [2.1, 1.75, 1.35], 10, 8); e = b + v + A(0, -1.0, 0); u = unit(v); toes.append(tube([e + u * .6 + A(0, .35, 0), e + u * 2.0 + A(0, .1, 0), e + u * 3.1 + A(0, -1.3, 0)], [1.05, .75, .08], TOOTH, lo(7, 4), ends='oo'))
    def flat_(V, N): V = lumps(.12)(V, N); V[:, 1] = np.maximum(V[:, 1], 3.6); return V
    s = Skin(r, .55, 5, flat_); return [s.get(lo(1150, 260), 'plastic:ffffff', lambda V, N: skin(V, N, np.clip(-N[:, 1] * .2 - sd * N[:, 2] * .5 + .1 * (V[:, 1] < 12), -1, .3), V[:, 1] * .62, 5)), *toes]
def stand():
    """Two plates with striped edges and red lamps; the way goes between them (14 wide)."""
    o = []
    for s in (-1, 1):
        o += [bx(s * 14, 0, 0, 14, 3, 30, 'dark:22202c', .35), bx(s * 14, 2.9, 0, 12.4, .7, 28.4, 'stone:6a5848', .3)]
        for a, w, d in ((0, 14, 15), (180, 14, 15), (90, 30, 7), (270, 30, 7)):
            n = int(w / 2.5); o += each([face([(-w / 2 + .5 + k * (w - 1) / n, .5), (-w / 2 + .5 + (k + .5) * (w - 1) / n, .5), (-w / 2 + .5 + (k + 1) * (w - 1) / n, 2.5), (-w / 2 + .5 + (k + .5) * (w - 1) / n, 2.5)], 'gloss:f4b81c', .03) for k in range(n)], lambda p: p.at(0, 0, d).at(ry=a).at(s * 14, 0, 0))
        for x in (-5.6, 5.6):
            for z in (-13.4, 13.4): o += [lathe([(1, 0), (1, 1), (.8, 1.1)], DARK, lo(8, 4)).at(s * 14 + x, 3, z), lathe([(.75, 0), (.75, .9), (.4, 1.5), (0, 1.6)], 'glow:d02010', lo(8, 4), 60).at(s * 14 + x, 4, z)]
    return o
def skull():
    """Made looking to +z around the joint with the neck; the middle of what hits is at (0, -2, 13.8)."""
    b = [*bone([(0, 1.2, -2.5), (0, 1.8, 2), (0, 2.0, 6)], [5.0, 5.7, 4.7], 18, 10), *bone([(0, 1.9, 5), (0, 1.5, 10), (0, .9, 15.0)], [4.4, 3.7, 3.0], 16, 12)]
    for s in (-1, 1): b += [blob(s * 3.3, .3, 1.8, 3.3, 3.6, 4.4), *bone([(s * 2.9, 5.6, 3.4), (s * 3.3, 5.5, 6), (s * 2.2, 4.6, 9.4)], [1.5, 1.75, .8], 10, 8), blob(s * 1.5, 3.1, 15.4, 1.25, 1.1, 1.5), *bone([(s * 3.4, -.4, 4), (s * 2.9, -.5, 10), (s * 1.9, -.5, 15.6)], [1.5, 1.3, 1.25], 10, 8)]
    def flat_(V, N): V = lumps(.10, 1.2)(V, N); k = V[:, 2] > 2.6; V[k, 1] = np.maximum(V[k, 1], -1.5 + .2 * np.minimum(V[k, 1] + 1.5, 0)); return V
    s = Skin(b, .36, 4, flat_)
    def colour(V, N): up = np.clip(-N[:, 1] * .7 - .1, -1, .28); c = skin(V, N, np.where(V[:, 1] < .4, .1, up), V[:, 2] * .85 + 1, 8); c = mix(c, lin('0e1a0c'), step(1.15, .55, np.minimum(np.linalg.norm(V - A(1.65, 3.5, 16.5), axis=1), np.linalg.norm(V - A(-1.65, 3.5, 16.5), axis=1)))); return mix(c, lin('16260f'), .8 * step(2.5, 1.5, np.minimum(np.linalg.norm(V - A(4.1, 3.5, 6.3), axis=1), np.linalg.norm(V - A(-4.1, 3.5, 6.3), axis=1))))
    o = [s.get(lo(1900, 460), 'plastic:ffffff', colour)]; lip = A([(-4.0, 3), (-3.8, 7), (-3.3, 11), (-2.5, 15), (-1.2, 17.0), (1.2, 17.0), (2.5, 15), (3.3, 11), (3.8, 7), (4.0, 3)]); o += [face(lip, MOUTH).at(rx=90).at(0, -1.62, 0)]
    o += [q for x, z, h in teeth(lo(8, 5), 3.5, 2.05) for q in fang(x, -1.3, z, -h)]
    for s in (-1, 1):      # eyes of light below heavy brows
        e = A(s * 4.05, 3.45, 6.5); o += [ball(1.25, 1.2, 1.35, 'glow:d83010', lo(10, 6), lo(7, 4)).at(*e), ball(.32, .95, .5, 'gloss:140404', lo(7, 4), lo(5, 3)).at(*(e + A(s * 1.05, 0, .35))), ball(1.55, .7, 2.1, 'plastic:24481c', lo(10, 6), lo(6, 4)).at(rz=-s * 14, rx=20).at(s * 3.95, 4.55, 6.7)]
    return o
def teeth(n, x0, big):
    """Places along both sides of a jaw: x, z, length."""
    o = []
    for k in range(n): f = k / (n - 1); z = 4.6 + f * 11.4; w = np.interp(z, [4, 8, 12, 15, 16.2], [x0, x0 * .97, x0 * .84, x0 * .62, x0 * .36]); o += [(s * w, z, big * (1.25 if k in (n // 3, n - 2) else .85)) for s in (-1, 1)]
    return o
def fang(x, y, z, h, r=.58): return [tube([(x, y, z), (x * .99, y + h * .55, z + .05), (x * .95, y + h, z - .25)], [r, r * .72, .04], TOOTH, lo(6, 3), ends='oo')]
def chin():
    b = [*bone([(0, -3.6, 1.0), (0, -4.0, 6), (0, -3.7, 11), (0, -3.3, 14.6)], [3.1, 2.7, 2.3, 2.0], 14, 14), blob(0, -3.3, 15.0, 2.1, 1.9, 1.9)]
    for s in (-1, 1): b += bone([(s * 3.3, -2.4, 1.0), (s * 3.0, -2.9, 7), (s * 1.7, -2.9, 14.6)], [1.8, 1.25, 1.2], 10, 10)
    def flat_(V, N): V = lumps(.08, 1.2)(V, N); V[:, 1] = np.minimum(V[:, 1], -2.25 + .15 * np.maximum(V[:, 1] + 2.25, 0)); return V
    o = [Skin(b, .36, 4, flat_).get(lo(700, 170), 'plastic:ffffff', lambda V, N: skin(V, N, np.clip(-N[:, 1] + .1, -.2, 1), V[:, 2] * .8, 12))]; lip = A([(-3.4, 2), (-3.1, 7), (-2.5, 12), (-1.5, 15.6), (1.5, 15.6), (2.5, 12), (3.1, 7), (3.4, 2)]); o += [face(lip, MOUTH).at(rx=-90).at(0, -2.06, 0)]
    o += [q for x, z, h in teeth(lo(7, 4), 2.95, 1.6) for q in fang(x, -2.3, z - .8, h, .5)]; tg = curve([(0, -1.9, 2.5), (0, -1.1, 6), (0, -1.0, 9.5), (0, -1.7, 12.6)], lo(8, 4)); return o + [tube(tg, np.column_stack([np.interp(np.linspace(0, 1, len(tg)), [0, .4, .8, 1], [1.7, 1.9, 1.6, .5]), np.full(len(tg), .55)]), 'gloss:e8607a', lo(8, 4), ends='ff', up=(0, 1, 0))]
def rex():
    down = 15      # the mouth stands open a little at rest
    place_ = lambda ps: each(ps, lambda p: p.at(ry=YAW, rx=0).at(*HEAD)); turn = lambda p: p.at(0, -JAW_[1], -JAW_[2]).at(rx=down).at(*JAW_); j = A(0, 0, 0) + rot(0, YAW, 0) @ JAW_ + HEAD
    return [*stand(), *leg((-1, 29, -6.5), (-14, 22.5, -9), (-11.8, 11, -9.2), (-13.6, 6, -9.4), -1), *leg((6, 29, 6.5), (8.6, 21.5, 9), (17.6, 12.4, 9.2), (15.6, 6, 9.2), 1)], {'body': ((0, 0, 0), trunk()), 'head': (HEAD, place_(skull())), 'jaw': (j, place_(each(chin(), turn))), 'far': ((0, 0, 0), [P([(x, 0, 0), (x + .002, 0, 0), (x, .002, 0)], [(0, 1, 2)], DARK) for x in (-130, 130)])}
MODELS = {'rex': rex}
