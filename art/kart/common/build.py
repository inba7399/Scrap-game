"""Household scenery: python art/kart/common/build.py <set> [model ...] writes art/out/kart/<set>/<id>.glb; then node tools/build-kart-models.mjs <set>.
Each set is art/kart/<set>/models.py with a table MODELS = {id: function without arguments that gives a G}."""
import importlib, os, sys, time
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from common.kit import export
set_, only = sys.argv[1], sys.argv[2:]; mod = importlib.import_module(f'{set_}.models'); out = os.path.join(HERE, '..', 'out', 'kart', set_); total = 0
os.makedirs(out, exist_ok=True)
if not only:
    for f in os.listdir(out):
        if f.endswith('.glb') and f[:-4] not in mod.MODELS: os.remove(os.path.join(out, f))
for name, fn in mod.MODELS.items():
    if only and name not in only: continue
    t = time.time(); g = fn(); export(g, os.path.join(out, name + '.glb')); lo, hi = g.box(); total += g.tris(); print(f'{name:14} {g.tris():6} tris  {hi[0] - lo[0]:6.1f} x {hi[1] - lo[1]:5.1f} x {hi[2] - lo[2]:6.1f}   {time.time() - t:.1f}s' + (f'  moving {list(g.moving)}' if g.moving else ''))
print(f'{total} triangles')
