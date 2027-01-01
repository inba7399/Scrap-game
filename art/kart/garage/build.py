"""The garage: node tools/turn.mjs blender -b --factory-startup --python art/kart/garage/build.py -- [id ...]   writes art/out/kart/garage/<id>.glb and the simple version <id>~.glb
Each model is a function marked @model in one of the files below. Then: node tools/turn.mjs node tools/build-kart-models.mjs garage"""
import importlib, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import gkit
for f in ('room', 'furniture', 'small', 'yard', 'things', 'shark'):
    if os.path.exists(os.path.join(HERE, f + '.py')): importlib.import_module(f)
only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; OUT = os.path.join(HERE, '..', '..', 'out', 'kart', 'garage'); sums = [0, 0]
for id, fn in gkit.MAKE.items():
    if only and not any(id == o or o.endswith('*') and id.startswith(o[:-1]) for o in only): continue
    t = time.time(); n = []
    for simple in (False, True): gkit.LESS[0] = simple; gkit.rng = __import__('numpy').random.default_rng(5); n.append(gkit.export(os.path.join(OUT, id + '~' * simple + '.glb'), fn())); sums[simple] += n[-1]
    print(f'{id:12} {n[0]:6} triangles, simple {n[1]:5}   {time.time() - t:.1f} s')
print('all', sums)
