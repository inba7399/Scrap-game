"""Quick pictures of models without a graphics card: python art/kart/common/look.py <out.png> <set>.<id> ... [--px 260] [--cols 5] [--yaw 30] [--pitch 18]
Reads the raw exports in art/out/kart. Flat colours, one light with shadow; the game's shader adds the material."""
import json, math, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.dont_write_bytecode = True
from common.kit import rot, unit, A

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'out', 'kart')
def load(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + n]); b = d[28 + n:]; P, N, C, K = [], [], [], []
    def acc(i): a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4'}[a['componentType']]; w = 3 if a['type'] == 'VEC3' else 1; return np.frombuffer(b, t, a['count'] * w, v['byteOffset']).reshape(-1, w)
    for nd in js['nodes']:
        off = A(nd.get('translation', (0, 0, 0)))
        for p in js['meshes'][nd['mesh']]['primitives']:
            m = js['materials'][p['material']]; I = acc(p['indices'])[:, 0]; at = p['attributes']; P.append((acc(at['POSITION']) + off)[I]); N.append(acc(at['NORMAL'])[I]); C.append(acc(at['COLOR_0'])[I] * A(m['pbrMetallicRoughness']['baseColorFactor'][:3])); K.append(np.full(len(I) // 3, {'glow': 1, 'amber': 1, 'metal': 2, 'gloss': 2, 'stone': 2, 'glass': 2}.get(m['name'].split('_')[0], 0)))
    return np.concatenate(P).reshape(-1, 3, 3), np.concatenate(N).reshape(-1, 3, 3), np.concatenate(C).reshape(-1, 3, 3), np.concatenate(K)
def raster(S, px, py=None, cull=False):
    """S: triangles in pixels (x, y, depth, small = near). Gives triangle number and weights for every pixel."""
    py = py or px; Z = np.full((py, px), 1e9); T = np.full((py, px), -1, int); W = np.zeros((py, px, 3)); lo = np.maximum(np.floor(S[:, :, :2].min(1)).astype(int), 0); hi = np.minimum(np.ceil(S[:, :, :2].max(1)).astype(int) + 1, (px, py))
    a, b, c = S[:, 0], S[:, 1], S[:, 2]; den = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1])
    for i in np.nonzero(((den < -1e-9) if cull else (np.abs(den) > 1e-9)) & (hi > lo).all(1))[0]:
        x0, y0 = lo[i]; x1, y1 = hi[i]; X = np.arange(x0, x1) + .5; Y = np.arange(y0, y1)[:, None] + .5; u = ((b[i, 1] - c[i, 1]) * (X - c[i, 0]) + (c[i, 0] - b[i, 0]) * (Y - c[i, 1])) / den[i]; v = ((c[i, 1] - a[i, 1]) * (X - c[i, 0]) + (a[i, 0] - c[i, 0]) * (Y - c[i, 1])) / den[i]; w = 1 - u - v
        z = u * a[i, 2] + v * b[i, 2] + w * c[i, 2]; s = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6) & (z < Z[y0:y1, x0:x1])
        if s.any(): Z[y0:y1, x0:x1][s] = z[s]; T[y0:y1, x0:x1][s] = i; W[y0:y1, x0:x1][s] = np.stack([u, v, w], -1)[s]
    return Z, T, W
def picture(tri, px=260, yaw=30, pitch=18, ground=True, zoom=1.):
    P, N, C, K = tri; n = len(P); lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); size = np.linalg.norm(hi - lo); mid = (lo + hi) / 2
    if ground: r = size * .9; y = lo[1] - .001 * size; q = A([[-r, y, -r], [-r, y, r], [r, y, r], [r, y, -r]]) * A(1, 1, 1) + A(mid[0], 0, mid[2]); P = np.concatenate([P, q[[[0, 1, 2], [0, 2, 3]]]]); N = np.concatenate([N, np.tile(A(0, 1, 0), (2, 3, 1))]); C = np.concatenate([C, np.full((2, 3, 3), .42)]); K = np.concatenate([K, [0, 0]])
    R = rot(-yaw) if not pitch else rot(0, pitch) @ rot(-yaw); f = 2.6; view = lambda Q: (Q - mid) @ R.T; q = view(P); D = size * f; s = px * 1.0 * f / (D - q[..., 2]) * 1.02 * zoom
    S = np.stack([px / 2 + q[..., 0] * s, px / 2 - q[..., 1] * s, -1 / np.maximum(1e-6, D - q[..., 2])], -1); front = q[..., 2].max(1) < D * .95; S[~front] = 0; Z, T, W = raster(S, px, cull=True); hit = T >= 0; t = T[hit]; w = W[hit][..., None]; pos, nor, col = (P[t] * w).sum(1), unit((N[t] * w).sum(1)), (C[t] * w).sum(1)
    L = unit(A(-.55, 1., .5) @ rot(-yaw * .0)); u = unit(np.cross(A(0, 1, 0), L)); v = np.cross(L, u); B = np.stack([u, v, L]); sp = (P[:n] - mid) @ B.T; m = 300; k = m * .48 / (size * .55); SS = np.stack([m / 2 + sp[..., 0] * k, m / 2 + sp[..., 1] * k, -sp[..., 2]], -1); Zs, _, _ = raster(SS, m); pp = (pos - mid) @ B.T; sh = np.zeros(len(pp)); c = 0
    for dx in (-1.5, 0, 1.5):
        for dy in (-1.5, 0, 1.5): X = np.clip((m / 2 + pp[:, 0] * k + dx).astype(int), 0, m - 1); Y = np.clip((m / 2 + pp[:, 1] * k + dy).astype(int), 0, m - 1); sh += Zs[Y, X] < -pp[:, 2] - size * .012; c += 1
    lam = np.clip(nor @ L, 0, 1) * (1 - sh / c); amb = .32 + .22 * nor[:, 1:2]; eye = unit(A(0, 0, D) @ R + mid - pos); H = unit(eye + L); shiny = (K[t] == 2)[:, None]; spec = np.clip((nor * H).sum(1), 0, 1)[:, None] ** 40 * lam[:, None] * .8 * shiny; out = col * (amb * A(.95, .95, 1.1) + lam[:, None] * A(1.25, 1.12, .92)) + spec; glow = K[t] == 1; out[glow] = col[glow] * 1.3; back = (nor * eye).sum(1) < -.15; out[back] = A(1, 0, 1)
    img = np.full((px, px, 3), .30); img[hit] = out; img = np.clip(img, 0, 1); return (np.where(img <= .0031308, img * 12.92, 1.055 * img ** (1 / 2.4) - .055) * 255).astype(np.uint8)
def main(a):
    opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d; px, cols, yaw, pitch, zoom = opt('--px', 260), opt('--cols', 5), opt('--yaw', 30.), opt('--pitch', 18.), opt('--zoom', 1.); names = [x for i, x in enumerate(a[1:], 1) if not x.startswith('--') and not a[i - 1].startswith('--')]
    full = []
    for x in names: s, m = x.split('.', 1); full += [f'{s}.{f[:-4]}' for f in sorted(os.listdir(os.path.join(ROOT, s)))] if m == '*' else [x]
    rows = math.ceil(len(full) / cols); sheet = Image.new('RGB', (cols * px, rows * px)); dr = ImageDraw.Draw(sheet)
    for i, x in enumerate(full):
        s, m = x.split('.', 1); t = load(os.path.join(ROOT, s, m + '.glb')); lo, hi = t[0].reshape(-1, 3).min(0), t[0].reshape(-1, 3).max(0); X, Y = i % cols * px, i // cols * px
        sheet.paste(Image.fromarray(picture(t, px, yaw, pitch, zoom=zoom)), (X, Y)); dr.text((X + 4, Y + 3), f'{x}  {len(t[0])}', fill='white'); dr.text((X + 4, Y + px - 14), '%.1f x %.1f x %.1f' % tuple(hi - lo), fill='#ddd')
    sheet.save(a[0])
if __name__ == '__main__': main(sys.argv[1:])
