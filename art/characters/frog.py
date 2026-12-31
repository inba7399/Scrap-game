"""Sir Ribbolt: green frog, one yellow and one violet goggle eye, neck scarf, leather straps, gas bottle on the back, spring for a left leg."""
from lib import *

C.update({'skin_frog': (.45, .74, .25), 'skin_frogdark': (.30, .55, .20), 'skin_frogpale': (.88, .90, .56), 'glass_yellow': (1.0, .82, .16), 'glass_violet': (.72, .36, .66), 'glass_pink': (.96, .80, .90), 'cloth_scarf': (.52, .37, .25), 'cloth_scarfdark': (.40, .27, .18), 'cloth_strap': (.58, .33, .18), 'metal_bottle': (.55, .60, .66), 'paint_orange': (.90, .45, .18)})
G, GD, GP = 'skin_frog', 'skin_frogdark', 'skin_frogpale'


def spots(f, L): return Field(lambda P: np.min([np.linalg.norm(P - p, axis=-1) - r for p, r in L], 0), (-1,) * 3, (1,) * 3)


def make():
    c = Char('frog')
    c.joint('hips', None, -.01, 0, .41); c.joint('torso', 'hips', -.01, 0, .46); c.joint('head', 'torso', .02, 0, .80)
    for s, y in (('L', 1), ('R', -1)):
        c.joint('arm' + s, 'torso', .0, y * .225, .72); c.joint('fore' + s, 'arm' + s, .01, y * .335, .565)
        c.joint('leg' + s, 'hips', -.01, y * .145, .37); c.joint('shin' + s, 'leg' + s, .025, y * .185, .235); c.joint('foot' + s, 'shin' + s, -.01, y * .185, .06)
    # ---- hips
    hip = join(.07, ell((-.01, 0, .43), (.225, .245, .135)), pair(ell((-.0, .15, .365), (.115, .105, .105))))
    belly = Field(lambda P: np.maximum(ell((.17, 0, .56), (.22, .185, .24))(P), .0 - P[..., 0]), (-1,) * 3, (1,) * 3)
    c.add('hips', blob(hip, G, 380, [(GP, belly)], sym=True))
    # ---- torso
    body = join(.08, ell((.0, 0, .60), (.235, .25, .20)), ell((-.01, 0, .74), (.18, .205, .12)))
    pts = [((-.13, -.22, .66), .046), ((-.20, -.13, .76), .038), ((-.04, -.25, .61), .032), ((-.13, .22, .66), .046), ((-.20, .13, .76), .038), ((-.04, .25, .61), .032)]
    c.add('torso', blob(body, G, 480, [(GP, belly), (GD, spots(body, [(on(body, p)[0], r) for p, r in pts]))], sym=True))
    c.add('torso', strap(body, [(.20, -.10, .63), (.15, -.19, .575), (.0, -.26, .545), (-.17, -.18, .53), (-.25, 0, .525), (-.17, .18, .53), (.0, .26, .545), (.15, .19, .575), (.20, .10, .63)], .058, 'cloth_strap', .020, 16))
    for y in (-1, 1): c.add('torso', strap(body, [(.02, y * .17, .85), (-.12, y * .16, .80), (-.20, y * .12, .68)], .050, 'cloth_strap', .020, 4)); p, n = on(body, (.17, y * .175, .59), .026); c.add('torso', box(p, (.012, .032, .040), 'metal_light', (0, 0, y * 46), .008))
    # scarf: a thick roll, a pointed bib and a knot on the right
    c.add('torso', tube([(.02 + .195 * math.cos(a), .205 * math.sin(a), .825 - .04 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 15)], [(.050, .040)] * 15, 'cloth_scarf', 6, up=(0, 0, 1), ends='oo'))
    bib = body.grow(.020); g = lambda x, y, z: on(bib, (x, y, z), .008)[0]
    top = [g(.08, -.23, .79), g(.18, -.13, .78), g(.22, 0, .775), g(.18, .13, .78), g(.08, .23, .79)]; mid = [g(.15, -.18, .70), g(.22, -.08, .67), g(.24, .0, .66), g(.22, .08, .67), g(.15, .18, .70)]; low = [g(.22, -.075, .60), g(.24, -.03, .565), g(.25, 0, .515), g(.24, .03, .565), g(.22, .075, .60)]
    V = top + mid + low; V = np.array(V + [v - f * .03 for v, f in zip(V, bib.normal(np.array(V)))]); F = []; q = lambda a, b, d, e, m: F.append((a, b, d, e))
    for r in range(2):
        for i in range(4): k = r * 5 + i; F += [(k + 5, k + 6, k + 1, k)]
    per = [0, 5, 10, 11, 12, 13, 14, 9, 4]; F += [(per[i], per[i] + 15, per[i + 1] + 15, per[i + 1]) for i in range(8)]; c.add('torso', Part(V, F, ['cloth_scarf'] * 4 + ['cloth_scarfdark'] * 4 + ['cloth_scarfdark'] * 8, 40))
    k = A(.04, -.235, .83); c.add('torso', ball(k, (.045, .040, .045), 'cloth_scarfdark', 7, 5)); [c.add('torso', tube([k, k + e * .5, k + e], [(.018, .014), (.046, .014), (.012, .010)], 'cloth_scarf', 6, up=(1, .3, 0))) for e in (A(-.07, -.10, .055), A(-.03, -.115, -.05))]
    # ---- bottle and hoses
    o, ax = A(-.315, 0, .48), unit(A(-.10, 0, 1)); B = lathe([(0, -.0), (.075, .0, 'metal_mid'), (.092, .03), (.092, .05), (.116, .055, 'metal_bottle'), (.116, .095), (.124, .095, 'cloth_strap'), (.124, .145), (.116, .145, 'metal_bottle'), (.116, .27), (.124, .27, 'cloth_strap'), (.124, .32), (.116, .32, 'metal_bottle'), (.108, .37), (.075, .415), (.040, .435, 'metal_light'), (.040, .475), (.050, .475), (.050, .50), (0, .505)], o, ax, 'metal_mid', 14, 40)
    c.add('torso', B); P = lambda h, a, r=.118: o + ax * h + (A(-1, 0, 0) * math.cos(a) + A(0, 1, 0) * math.sin(a)) * r
    cy = cap(o, o + ax * .4, .116); c.add('torso', patch(cy, P(.205, 1.25), .11, .055, 'cloth_bandage', 28, .010, 2, 1), patch(cy, P(.205, -1.25), .075, .10, 'paint_orange', 0, .010, 2, 1), patch(cy, P(.205, 0), .11, .05, 'cloth_bandage', -24, .010, 2, 1), box(P(.12, 1.3, .126), (.02, .008, .022), 'metal_light', bev=.004), box(P(.295, -1.3, .126), (.02, .008, .022), 'metal_light', bev=.004))
    t = o + ax * .49; c.add('torso', tube([t, t + A(.01, 0, .07), t + A(.07, -.02, .115), t + A(.14, -.06, .06), A(-.13, -.12, .86)], .022, 'rubber_red', 6, 9), tube([o + A(.0, -.06, .03), o + A(-.02, -.08, -.06), o + A(.05, -.12, -.10), o + A(.13, -.16, -.03), o + A(.17, -.17, .06)], .017, 'rust_dark', 6, 8))
    # ---- head: wide mouth, pale throat
    hd = join(.075, ell((.045, 0, .965), (.265, .30, .145)), ell((.20, 0, .955), (.175, .215, .095)), ell((.06, 0, .875), (.20, .225, .10)), pair(ell((.045, .165, 1.095), (.110, .105, .100))))
    line = lambda P: .945 - .16 * np.maximum(P[..., 0] - .20, 0) + 1.6 * np.maximum(np.abs(P[..., 1]) - .20, 0) ** 1.6 - P[..., 2]
    pale = Field(lambda P: np.maximum(-line(P), .055 - P[..., 0] - .25 * (P[..., 2] - .86)), (-1,) * 3, (1,) * 3)
    hp = [((-.09, -.25, 1.00), .050), ((-.02, -.29, .93), .036), ((-.17, -.16, .97), .040), ((.03, -.28, .995), .028), ((-.20, -.05, .93), .044), ((-.03, -.04, 1.12), .036), ((.23, .06, 1.05), .030)]; hp += [((x, -y, z), r) for (x, y, z), r in hp[:5]]
    c.add('head', blob(hd, G, 860, [(GP, pale), (GD, spots(hd, [(on(hd, p)[0], r) for p, r in hp]), [G])]))
    lip = lambda y, x: (x, y, float(.945 - .16 * max(x - .20, 0) + 1.6 * max(abs(y) - .20, 0) ** 1.6)); c.add('head', strap(hd, [lip(-.285, .055), lip(-.265, .12), lip(-.22, .22), lip(-.12, .33), lip(0, .38), lip(.12, .33), lip(.22, .22), lip(.265, .12), lip(.285, .055)], .017, 'skin_mouth', .005, 18, sink=.006))
    for y in (-1, 1): c.add('head', patch(hd, (.325, y * .055, 1.01), .026, .020, 'skin_pupil', 0, .004, 1, 1))
    c.add('head', strap(hd, [(.12, -.25, 1.09), (-.02, -.27, 1.07), (-.17, -.16, 1.06), (-.21, 0, 1.055), (-.17, .16, 1.06), (-.02, .27, 1.07), (.12, .25, 1.09)], .046, 'cloth_strap', .018, 14), strap(hd, [(.16, -.08, 1.12), (.17, 0, 1.09), (.16, .08, 1.12)], .046, 'cloth_strap', .02, 4))
    d = unit(A(.82, -.55, .08)); p = A(.130, -.205, 1.135); u, v, n = frame(d); c.add('head', goggle(p + d * .035, d, .108, 'glass_yellow', 'metal_light', 'metal_mid', .13, 16), slab([(-.066, .004), (-.03, .022), (.0, .014), (.03, .022), (.066, .004), (.03, -.018), (.0, -.012), (-.03, -.018)], .02, p + d * .064, d, 'skin_pupil'), slab([(-.05, .035), (-.025, .062), (-.005, .062), (-.03, .032)], .02, p + d * .060, d, 'skin_white'))
    d = unit(A(.82, .55, .08)); p = A(.130, .205, 1.135); u, v, n = frame(d); c.add('head', goggle(p + d * .035, d, .108, 'glass_violet', 'metal_mid', 'metal_dark', .13, 16), lathe([(.042, 0), (.040, .012), (0, .014)], p + d * .052, d, 'glass_pink', 10), slab([(-.05, .035), (-.025, .062), (-.005, .062), (-.03, .032)], .02, p + d * .060, d, 'skin_white'), tube([p + A(-.02, .10, .02), p + A(-.03, .15, .0), p + A(-.02, .17, .03), p + A(-.02, .21, .015)], .009, 'metal_copper', 5))
    for y in (-1, 1): c.add('head', cyl((.0, y * .245, 1.10), (.0, y * .300, 1.10), .036, 'metal_dark', seg=8, bev=.008))
    # ---- arms
    for s, y in (('L', 1), ('R', -1)):
        sh, el, wr = A(.0, y * .225, .72), A(.01, y * .335, .565), A(.05, y * .385, .435); d = unit(wr - el); up = cap(sh, el, .090, .068)
        q = lambda p, r: (on(up, A(p) * A(1, y, 1))[0], r); c.add('arm' + s, blob(up, G, 130, [(GD, spots(up, [q((.02, .34, .70), .032), q((-.05, .32, .62), .022)]))], res=26))
        c.add('fore' + s, ball(el, .068, G, 9, 6), tube([el, wr], [.067, .058], G, 9, ends='oo'), bumps(el + d * .035, el + d * .125, (.070, .070), 'cloth_bandage', 3, .012, 9)); h = wr + d * .02; c.add('fore' + s, ball(h, (.060, .046, .050), G, 9, 6))
        for x, z, w in ((-.060, -.060, .0), (-.018, -.088, .012), (.032, -.086, .012), (.078, -.050, .0)): e = h + A(x + .008, y * (.012 + w), z); c.add('fore' + s, tube([h + A(x * .4, 0, -.01), h * .4 + e * .6 + A(0, y * .008, 0), e], [.020, .015, .015], G, 6, ends='oo'), ball(e, .024, G, 7, 5))
    # ---- legs
    for s, y in (('L', 1), ('R', -1)):
        hp_, k, an_ = A(-.01, y * .145, .37), A(.025, y * .185, .235), A(-.01, y * .185, .06); th = join(.03, cap(hp_, k + A(0, 0, .03 if s == 'L' else 0), .120, .078)); c.add('leg' + s, blob(th, G, 170, [(GD, spots(th, [(on(th, (.03, y * .28, .33))[0], .034), (on(th, (.10, y * .20, .29))[0], .024)]))], res=26))
        if s == 'L': c.add('shin' + s, ball(k, (.090, .086, .072), 'metal_light', 10, 7), cyl(k + A(.0, -.095, 0), k + A(0, .104, 0), .046, 'metal_mid', seg=10, bev=.01), cyl(k + A(0, .09, 0), k + A(0, .116, 0), .024, 'rust_orange', seg=6), coil(k - A(.005, 0, .055), an_ + A(0, 0, .012), .058, .0175, 2.4, 'metal_light', 9, 5), cyl(k, an_, .020, 'metal_dark', seg=6))
        else: c.add('shin' + s, ball(k, .082, G, 9, 6), bumps(k - A(.003, 0, .035), an_ + A(0, 0, .0), (.066, .054), 'cloth_bandage', 4, .012, 10))
        b = 'metal_mid' if s == 'L' else G; c.add('foot' + s, ball(an_ - A(0, 0, .008), (.062, .058, .046), b, 9, 6), ball(an_ + A(.045, 0, -.018), (.075, .068, .036), G, 10, 6))
        for a, L in ((-34, .17), (0, .21), (34, .17)): e = A(math.cos(math.radians(a)), math.sin(math.radians(a)), 0); o2 = A(.02, y * .185, .034); t = o2 + e * L + A(0, 0, -.008); c.add('foot' + s, tube([o2, o2 + e * L * .5 + A(0, 0, .004), t], [(.034, .026), (.024, .020), (.022, .018)], G, 6, up=(0, 0, 1), ends='oo'), ball(t, (.034, .032, .024), G, 7, 5))
    c.grow(1.09, 'head')
    return c
