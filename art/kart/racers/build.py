"""blender -b --python art/kart/racers/build.py -- <set>/<id> ... [--shots <folder>] [--views a,b] [--noexport] [--simple]     (set: racers, karts, things)"""
import sys, os, time, importlib, traceback
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
for d in ('things', 'karts', 'racers'): sys.path.insert(0, os.path.join(HERE, '..', d))
import bpy, klib, numpy as np
args = sys.argv[sys.argv.index('--') + 1:]; opt = lambda k: args[args.index(k) + 1] if k in args else None
shots, views, px = opt('--shots'), opt('--views'), int(opt('--px') or 420); names = [a for a in args if '/' in a and a != shots and not a.startswith('--')]; bad = 0
for q in names:
    st, n = q.split('/'); t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
    if st == 'fit':      # fit/<racer>+<kart>: a picture of the racer in the kart
        r, k = (importlib.import_module(i).make() for i in n.split('+')); k.build(hide=False); r.build(hide=False); r.ob['hips'].parent = k.ob['seat']
        bpy.context.view_layer.update(); klib.picture(None, os.path.join(shots, 'fit_' + n.replace('+', '_') + '.png'), views.split(',') if views else ('threeq', 'rear', 'side', 'front'), px, span=2.4, mid=(0, 0, .74), tall=.85); print('DONE', q, f'{time.time() - t:.1f}s', flush=True); continue
    try:
        m = importlib.import_module(n if st != 'things' else 'things'); ch = m.make() if st != 'things' else m.MAKE[n](); ch.build()
    except Exception: traceback.print_exc(file=sys.stdout); print('Error in', n, flush=True); bad = 1; continue
    P = np.concatenate([p.V for ps in ch.P.values() for p in ps]); print('DONE', q, 'triangles', sum(ch.count.values()), ch.count, 'size', P.min(0).round(2), P.max(0).round(2), f'{time.time() - t:.1f}s', flush=True)
    if shots:
        kw = dict(span=1.25, mid=(-.05, 0, .37)) if st == 'racers' else dict(span=2.4, mid=(0, 0, .62), tall=.8) if st == 'karts' else dict(span=float(np.max(P.max(0) - P.min(0))) * 1.25, mid=(P.max(0) + P.min(0)) / 2)
        klib.picture(None, os.path.join(shots, n + ('~' if klib.SIMPLE else '') + '.png'), views.split(',') if views else ('front', 'side', 'back', 'threeq'), px, **kw); print('SHOT', f'{time.time() - t:.1f}s', flush=True)
    if '--noexport' not in args: ch.export(os.path.join(HERE, '..', '..', 'out', 'kart', st, n + ('~' if klib.SIMPLE else '') + '.glb'))
sys.stdout.flush()
if bad: sys.exit(3)
