"""Pictures of the raw models roughly as the game draws them (camera 42 degrees from above, two-step light, ink outline), without a graphics card:
   python art/business/pieces/look.py <out.png> <set>.<id> ... [--px 300] [--cols 6] [--yaw 45,-45] [--pitch 42] [--unit 0] [--ink .011] [--tile 1] [--split: hull along the shading normals]
--unit n: true size, n pixels for one board unit (the game: 60 to 130); 0 fills the picture. Every yaw is a picture of its own."""
import json, math, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'out', 'business'); A = lambda *p: np.array(p, float); unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def rot(yaw, pitch=0): a, b = math.radians(yaw), math.radians(pitch); return A([1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]) @ A([math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)])
def load(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + n]); b = d[28 + n:]; P, N, C, K = [], [], [], []
    def acc(i): a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4'}[a['componentType']]; w = 3 if a['type'] == 'VEC3' else 1; return np.frombuffer(b, t, a['count'] * w, v['byteOffset']).reshape(-1, w)
    for nd in js['nodes']:
        off = A(*nd.get('translation', (0, 0, 0)))
        for p in js['meshes'][nd['mesh']]['primitives']:
            m = js['materials'][p['material']]; I = acc(p['indices'])[:, 0]; at = p['attributes']; P.append((acc(at['POSITION']) + off)[I]); N.append(acc(at['NORMAL'])[I]); C.append(acc(at['COLOR_0'])[I] * A(*m['pbrMetallicRoughness']['baseColorFactor'][:3])); K.append(np.full(len(I) // 3, {'glow': 1, 'amber': 1, 'metal': 2, 'gloss': 3, 'glass': 3}.get(m['name'].split('_')[0], 0)))
    return np.concatenate(P).reshape(-1, 3, 3), np.concatenate(N).reshape(-1, 3, 3), np.concatenate(C).reshape(-1, 3, 3), np.concatenate(K)
def raster(S, px, side):
    """S: triangles in pixels (x right, y down, depth: small = near). side 1: only those that look at us, -1: only those that look away, 0: all."""
    Z = np.full((px, px), 1e9); T = np.full((px, px), -1, int); W = np.zeros((px, px, 3)); lo = np.maximum(np.floor(S[:, :, :2].min(1)).astype(int), 0); hi = np.minimum(np.ceil(S[:, :, :2].max(1)).astype(int) + 1, px)
    a, b, c = S[:, 0], S[:, 1], S[:, 2]; den = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); ok = den < -1e-9 if side > 0 else den > 1e-9 if side < 0 else np.abs(den) > 1e-9
    for i in np.nonzero(ok & (hi > lo).all(1))[0]:
        x0, y0 = lo[i]; x1, y1 = hi[i]; X = np.arange(x0, x1) + .5; Y = np.arange(y0, y1)[:, None] + .5; u = ((b[i, 1] - c[i, 1]) * (X - c[i, 0]) + (c[i, 0] - b[i, 0]) * (Y - c[i, 1])) / den[i]; v = ((c[i, 1] - a[i, 1]) * (X - c[i, 0]) + (a[i, 0] - c[i, 0]) * (Y - c[i, 1])) / den[i]; w = 1 - u - v
        z = u * a[i, 2] + v * b[i, 2] + w * c[i, 2]; s = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6) & (z < Z[y0:y1, x0:x1])
        if s.any(): Z[y0:y1, x0:x1][s] = z[s]; T[y0:y1, x0:x1][s] = i; W[y0:y1, x0:x1][s] = np.stack([u, v, w], -1)[s]
    return Z, T, W
def weld(P, N):
    """Normals averaged per position, for an ink line without gaps."""
    _, i = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); i = i.reshape(-1); U, k = np.unique(np.hstack([i[:, None], np.round(N.reshape(-1, 3), 2)]), axis=0, return_index=True); S = np.zeros((i.max() + 1, 3)); np.add.at(S, i[k], N.reshape(-1, 3)[k]); return unit(S)[i].reshape(-1, 3, 3)
def picture(tri, px, yaw=45, pitch=42, upx=0, ink=.011, tile=1., ss=2):
    P, N, C, K = tri; n = len(P); Y = rot(yaw).T if yaw else np.eye(3); Y = rot(-yaw); P, N = P @ Y.T, N @ Y.T; lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); mid = (lo + hi) / 2; px *= ss
    R = rot(0, pitch); q = (P - mid) @ R.T; k = upx * ss if upx else px * .84 / max(np.ptp(q[..., 0]), np.ptp(q[..., 1])); c2 = (q.reshape(-1, 3).min(0) + q.reshape(-1, 3).max(0)) / 2
    h = tile / 2; g = A([-h, lo[1] - .002, -h], [-h, lo[1] - .002, h], [h, lo[1] - .002, h], [h, lo[1] - .002, -h]) @ Y.T; G = g[[[0, 1, 2], [0, 2, 3]]]; big = A([-9, -.004, -9], [-9, -.004, 9], [9, -.004, 9], [9, -.004, -9]) + A(0, lo[1], 0); G = np.concatenate([G, big[[[0, 1, 2], [0, 2, 3]]]])
    P2 = np.concatenate([P, G]); N2 = np.concatenate([N, np.tile(A(0, 1, 0), (4, 3, 1))]); C2 = np.concatenate([C, np.tile(A(.685, .855, .76), (2, 3, 1)), np.tile(A(.035, .06, .10) * 3, (2, 3, 1))]); K2 = np.concatenate([K, [0] * 4])
    def pix(Q): v = (Q - mid) @ R.T - c2; return np.stack([px / 2 + v[..., 0] * k, px / 2 - v[..., 1] * k, -v[..., 2]], -1)
    Z, T, W = raster(pix(P2), px, 1); Zh, Th, _ = raster(pix(P + (weld(P, N) if WELD else N) * ink), px, -1); hit = T >= 0; t = T[hit]; w = W[hit][..., None]; pos, nor, col = (P2[t] * w).sum(1), unit((N2[t] * w).sum(1)), (C2[t] * w).sum(1)
    L = unit(A(-.62, 1., .42)); u = unit(np.cross(A(0, 1, 0), L)); v = np.cross(L, u); B = np.stack([u, v, L]); sp = (P - mid) @ B.T; m = 400; kk = m * .47 / (np.linalg.norm(hi - lo) * .55); Zs, _, _ = raster(np.stack([m / 2 + sp[..., 0] * kk, m / 2 + sp[..., 1] * kk, -sp[..., 2]], -1), m, 0); pp = (pos - mid) @ B.T; sh = np.zeros(len(pp))
    for dx in (-1.6, 0, 1.6):
        for dy in (-1.6, 0, 1.6): X = np.clip((m / 2 + pp[:, 0] * kk + dx).astype(int), 0, m - 1); Yy = np.clip((m / 2 + pp[:, 1] * kk + dy).astype(int), 0, m - 1); sh += Zs[Yy, X] < -pp[:, 2] - .012
    lam = nor @ L; lit = np.clip((lam - .28) / .16, 0, 1); lit = lit * lit * (3 - 2 * lit) * (1 - sh / 9); eye = unit(A(0, math.sin(math.radians(pitch)), math.cos(math.radians(pitch)))); H = unit(eye + L); kd = K2[t]; sm = np.clip(nor @ H, 0, 1); spec = np.where(kd == 2, sm ** 18 * .55, np.where(kd == 3, sm ** 50 * .7, 0)) * (1 - sh / 9)
    out = col * (A(.50, .48, .58) + (.08 * nor[:, 1:2]) + lit[:, None] * A(.42, .40, .30) + .05 * lam[:, None]) + spec[:, None]; out[kd == 1] = col[kd == 1] * 1.05; img = np.full((px, px, 3), .1); img[hit] = out; o = (Th >= 0) & (Zh < Z + .0005); img[o] = A(.025, .0105, .006); img = np.clip(img, 0, 1); img = img.reshape(px // ss, ss, px // ss, ss, 3).mean((1, 3))
    return (np.where(img <= .0031308, img * 12.92, 1.055 * img ** (1 / 2.4) - .055) * 255).astype(np.uint8)
WELD = '--split' not in sys.argv
def main(a):
    opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d; px, cols, pitch, upx, ink, tile = opt('--px', 300), opt('--cols', 6), opt('--pitch', 42.), opt('--unit', 0.), opt('--ink', .011), opt('--tile', 1.); yaws = [float(y) for y in opt('--yaw', '45,-45').split(',')]; a = [x for x in a if x != '--split']; names = [x for i, x in enumerate(a[1:], 1) if not x.startswith('--') and not a[i - 1].startswith('--')]; full = []
    for x in names: s, m = x.split('.', 1); full += [f'{s}.{f[:-4]}' for f in sorted(os.listdir(os.path.join(ROOT, s))) if not f.endswith('~.glb')] if m == '*' else [x]
    jobs = [(x, y) for x in full for y in yaws]; cols = min(cols, len(jobs)); sheet = Image.new('RGB', (cols * px, math.ceil(len(jobs) / cols) * px)); dr = ImageDraw.Draw(sheet)
    for i, (x, y) in enumerate(jobs):
        s, m = x.split('.', 1); t = load(os.path.join(ROOT, s, m + '.glb')); sheet.paste(Image.fromarray(picture(t, px, y, pitch, upx, ink, tile, 2 if not upx else 2)), (i % cols * px, i // cols * px))
        if px >= 200: dr.text((i % cols * px + 4, i // cols * px + 3), f'{x}  {len(t[0])}', fill='white')
    sheet.save(a[0])
if __name__ == '__main__': main(sys.argv[1:])
