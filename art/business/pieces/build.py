"""Pieces and company figures of Indian Business, in Blender:
   blender -b --python art/business/pieces/build.py -- <pieces|works> [model ...]    writes art/out/business/<set>/<id>.glb (and <id>~.glb); then GAME=business node tools/build-kart-models.mjs <set>
Each set is art/business/<set>/models.py with MODELS = {id: function that gives a G}, LOW = {id: function} for simple versions made by hand, WHOLE = ids that are seen from below too."""
import importlib.util, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from kit import export, cull, check, simple, SCALE
a = sys.argv[sys.argv.index('--') + 1:]; set_, only = a[0], a[1:]; out = os.path.join(HERE, '..', '..', 'out', 'business', set_); os.makedirs(out, exist_ok=True)
sp = importlib.util.spec_from_file_location(set_ + '_models', os.path.join(HERE, '..', set_, 'models.py')); mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod); total = 0; whole = getattr(mod, 'WHOLE', ())
if not only:
    for f in os.listdir(out):
        if f.endswith('.glb') and f[:-4].rstrip('~') not in mod.MODELS: os.remove(os.path.join(out, f))
def write(name, fn, id):
    t = time.time(); g = fn(); check(g, name); full = g.tris(); cull(g, id not in whole)
    for _, q in g.moving.values(): check(q, name); cull(q, id not in whole)
    g.p = [p for p in g.p if p.F]; export(g, os.path.join(out, name + '.glb')); lo, hi = g.box(); s = (hi - lo) * SCALE; print(f'{name:16} {g.tris():5} tris (of {full:5})  {s[0]:.3f} x {s[1]:.3f} x {s[2]:.3f}  y from {lo[1] * SCALE:.3f}   {time.time() - t:.1f}s' + (f'  moving {list(g.moving)}' if g.moving else ''), flush=True); return g.tris()
for name, fn in mod.MODELS.items():
    if only and name not in only: continue
    total += write(name, fn, name); low = getattr(mod, 'LOW', {}).get(name)
    if low: write(name + '~', low, name)
print(f'{total} triangles')
