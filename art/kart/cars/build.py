"""The eight die-cast cars: node tools/turn.mjs blender -b --factory-startup --python art/kart/cars/build.py -- [id ...]   writes art/out/kart/cars/<id>.glb and the simple version <id>~.glb
Each car is a file <id>.py with make() that gives a Car. Then: node tools/turn.mjs node tools/build-kart-models.mjs cars"""
import importlib, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
IDS = ['blaze', 'twin', 'hauler', 'arrow', 'gecko', 'ratty', 'wasp', 'fin']
only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.join(HERE, '..', '..', 'out', 'kart', 'cars')
import carkit
for id in only or [i for i in IDS if os.path.exists(os.path.join(HERE, i + '.py'))]:
    for simple in (False, True):
        t = time.time(); carkit.LESS[0] = simple; car = importlib.import_module(id).make(); car.export(os.path.join(OUT, id + '~' * simple + '.glb'))
        print(f'{id + "~" * simple:8} {car.count()} triangles ({", ".join(f"{n[2:]} {sum(len(p.T) for p in q[2])}" for n, q in car.nodes.items())})  {time.time() - t:.1f} s')
