"""The arcade hall: node tools/turn.mjs blender -b --factory-startup --python art/kart/arcade/build.py -- [id or file ...]   writes art/out/kart/arcade/<id>.glb and the simple version <id>~.glb
Then: node tools/turn.mjs node tools/build-kart-models.mjs arcade. What a model is, is said in the files beside this one."""
import importlib, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import arckit
OUT = os.path.join(HERE, '..', '..', 'out', 'kart', 'arcade'); only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for file in ('machines', 'hall', 'small', 'rex'):
    if not os.path.exists(os.path.join(HERE, file + '.py')): continue
    for id, make in importlib.import_module(file).MODELS.items():
        if only and id not in only and file not in only: continue
        n, t = [], time.time()
        for simple in (False, True):
            arckit.LOW[0] = simple; r = make(); still, parts = r if isinstance(r, tuple) else (r, None); n.append(arckit.export(os.path.join(OUT, id + '~' * simple + '.glb'), still, parts))
        print(f'MODEL {id:9} {n[0]:6} {n[1]:6}  {time.time() - t:.1f} s')
