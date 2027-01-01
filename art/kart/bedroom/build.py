"""The bedroom's furniture and toys: python art/kart/bedroom/build.py [model ...], then node tools/build-kart-models.mjs bedroom.
Writes every model twice: in full, and its simple version for phones and far away (<id>~.glb)."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from kit import LESS, export
from models import FITS, MODELS
out, only, total = os.path.join(HERE, '..', '..', 'out', 'kart', 'bedroom'), sys.argv[1:], [0, 0]; os.makedirs(out, exist_ok=True)
if not only:
    for f in os.listdir(out):
        if f.endswith('.glb'): os.remove(os.path.join(out, f))
for name, fn in MODELS.items():
    if only and name not in only: continue
    t = time.time(); g = fn(); export(g, os.path.join(out, name + '.glb')); LESS[0] = True
    try: q = fn(); export(q, os.path.join(out, name + '~.glb'))
    finally: LESS[0] = False
    lo, hi = g.box(); a, b = g.tris(), q.tris(); total[0] += a; total[1] += b; say = ''
    if name in FITS:                                                       # the box the tracks are planned with: full, and nothing stands out of it
        w, h, d = FITS[name]; s = hi - lo; say = '' if s[0] <= w + .1 and s[2] <= d + .1 and hi[1] <= h + .05 and s[0] > w - 1.2 and s[2] > d - 1.2 and hi[1] > h - 1.2 else f'   DOES NOT FIT {w} x {h} x {d}'
    print(f'{name:10} {a:6} / {b:5} tris  {hi[0] - lo[0]:6.1f} x {hi[1] - lo[1]:5.1f} x {hi[2] - lo[2]:6.1f}   {time.time() - t:.1f}s' + (f'  moving {list(g.moving)}' if g.moving else '') + say)
print(f'{total[0]} triangles, simple {total[1]}')
