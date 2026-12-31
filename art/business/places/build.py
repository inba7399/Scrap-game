"""Pieces for the board's 24 cities: python art/business/places/build.py [city ...] [--fast: hidden faces stay] writes art/out/business/places/<id>.glb and its simple version <id>~.glb; then GAME=business node tools/build-kart-models.mjs places.
Plain Python + numpy (kit.py is a small copy of the kit of the kart game): quick, and no Blender has to run."""
import os, sys, time
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")          # small sums: more threads only get in each other's way
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit
from kit import cull, export
from models import MODELS
fast = "--fast" in sys.argv; only = [a for a in sys.argv[1:] if a != "--fast"]; out = os.path.join(HERE, '..', '..', 'out', 'business', 'places'); os.makedirs(out, exist_ok=True); total = 0
if not only:
    for f in os.listdir(out):
        if f.endswith('.glb') and f[:-4].rstrip('~') not in MODELS: os.remove(os.path.join(out, f))
for name, fn in MODELS.items():
    if only and name not in only: continue
    t = time.time(); n = []
    for easy in (True, False):          # <id>~.glb is the simple version for phones: the packer's own way to thin a model out loses windows and stripes
        kit.EASY[0] = easy; g = fn(); g = g if fast else cull(g); export(g, os.path.join(out, name + '~' * easy + '.glb')); n.append(g.tris())
    lo, hi = g.box(); w, h, d = hi - lo; total += n[1]
    bad = [q for q, b in (('WIDE', max(-lo[0], hi[0]) > 42.01), ('DEEP', max(-lo[2], hi[2]) > 28.01), ('HIGH', h > 72.01), ('TRIS', not 700 <= n[1] <= 1800)) if b]
    print(f'{name:11} {n[1]:5} tris, simple {n[0]:5}  {w:5.1f} x {h:5.1f} x {d:5.1f}  {len({m for p in g.p for m in p.M})} colours  {time.time() - t:.1f}s  {" ".join(bad)}', flush=True)
print(f'{total} triangles')
