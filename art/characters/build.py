"""blender -b --python art/characters/build.py -- <names or all> [--preview <folder>] [--pose] [--noexport]"""
import sys, os, time, importlib, traceback
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import bpy, lib, numpy as np
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
shots = args[args.index('--preview') + 1] if '--preview' in args else None
names = [a for a in args if not a.startswith('--') and a != shots]; names = ['rooster', 'horse', 'raccoon', 'frog', 'pangolin', 'badger'] if names in ([], ['all']) else names
bad = 0
for n in names:
    t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
    try: ch = importlib.import_module(n).make(); ch.build()
    except Exception: traceback.print_exc(file=sys.stdout); print('Error in', n, flush=True); bad = 1; continue
    if '--noexport' not in args: ch.export(os.path.join(HERE, '..', 'out', 'characters', n + '.glb'))
    P = np.concatenate([p.V for ps in ch.P.values() for p in ps]); print('DONE', n, 'triangles', sum(ch.count.values()), ch.count, 'size', P.min(0).round(2), P.max(0).round(2), f'{time.time() - t:.1f}s', flush=True)
    if shots:
        lib.preview(ch, shots)
        if '--pose' in args: ch.pose(**lib.RUN); lib.preview(ch, shots, '_run', ['side', 'left', 'threeq'])
        print('SHOTS', n, f'{time.time() - t:.1f}s', flush=True)
sys.stdout.flush()
if bad: sys.exit(3)
