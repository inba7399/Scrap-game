# Patchwork Prix: how it is built

The second game on this site: a 3D kart racer for up to six people online, in the browser, on PC and phones. Toy karts race through a **miniature world inside a house**. It is an **original game**: no names, characters, items, sounds, tunes or track layouts from existing kart games.
`/` is the shelf where a game is chosen; `/stampede` (Scrapyard Stampede) and `/kart` are the games.

## The look (the owner's art sheets stay out of the repo)
- **The art style of everything:** a handmade diorama, photographed: corrugated cardboard, felt, wool, tweed, real wood, brass, leather, buttons, stitches, cotton-wool smoke, glowing amber glass. Warm key light, soft shadows, shallow depth of field.
- Six racers after the owner's drawings: badger, fox, hedgehog, owl, frog, squirrel.
- Seven worlds: cardboard meadow, playroom, piano parlor, kitchen, clockmaker's bench, tinkerer's lab, attic. All tracks are big.

## Space
- Game axes: x, **y up**, z. 1 unit is about half a kart: a kart is 2.1 long, 1.45 wide, 1.5 high with driver (`BODY` in types.ts). Roads are 10 to 14 wide. A lap is 900 to 1300 units (about 40 to 55 s).
- yaw 0 looks along +z, forward = (sin yaw, 0, cos yaw), **a growing yaw turns left**. Right of a driver = (-cos yaw, 0, sin yaw).
- Models: forward = **+z**, up = +y, standing on y = 0, middle at x = z = 0. In Blender and Sculta (z up) that is: **forward = -y, up = +z, the driver's left = +x**. The GLB export (`export_yup`) turns this into game axes.
- Places along a track: `u` = number of the control point with fractions; `d` = units to the right of the middle line.

## Materials
Models carry **shape, flat colour and a kind; no textures, no UVs**. The game's shader draws fibre, weave, knit, grain, corrugation, scratches and stitches from the kind. Name every material `<kind>_<anything>`, base colour = the colour. Kinds:
`card felt knit fur wood paint(ed wood, a little chipped) gloss(lacquer, plastic, eyes) metal(polished: brass, copper, steel by colour) aged(dull, patina) leather cloth(tweed, denim, tartan) paper rubber amber(glowing resin) glass glow cotton(wool, smoke) stone(ceramic, porcelain, tile) quill cork rope floor(boards, very large scale)`.
Good colours (sRGB hex): cardboard c49a6c / its cut edge a87c4f, felt greens 5d7f3a 3f6233 7d9a48, oak b98a54, walnut 6b4226, brass c89b3c, copper b86b3a, steel 9aa0a4, red kerb b8352c, cream ede0c8, teal 2fa39a, mustard d9a326, amber ffae2e, night-blue 2d3050.
Real shapes for real detail: bevels, seams, rivets, stitches that show, slightly crooked and handmade, soft round edges with smooth normals. Smooth shading with sharp edges split (35 to 40 degrees).

## Models: files and budgets
- Sources in `art/kart/<set>/` (Blender Python or `.sculta`), raw exports in `art/out/kart/<set>/<id>.glb`, then `node tools/turn.mjs node tools/build-kart-models.mjs <set>` writes `client/public/kart/<set>.glb` and prints sizes. In the game a model is called `<set>.<id>`. The packer bakes soft corner shadows into the colours, so give big flat faces a few extra cuts where something touches them.
- Moving pieces: own node `m_<name>` with its pivot as the node's origin. The sets `racers`, `karts`, `things` are packed with `--rig` (the whole node tree is kept).
- `--err=0.05` (default) says how far the packer's own simple versions may differ from the full model, as a part of the size of each piece; it drops small loose pieces first (eyes, lamps), so look before you raise it. Every racer and kart has a hand-made `<id>~.glb` instead (`build.py -- <set>/<id> --simple`; build both after a change), which `--rig` matches by node name: a node missing there is not drawn in the simple version.
- Triangles: racer 9 000, kart 8 000, item 1 500, small prop 300 to 1 200, big hero piece 6 000 (at most a few per track). A whole dressed track: 250 000 at most, everything counted. Download per track set under 1.2 MB, racers + karts + things + common under 3 MB together.
- Build a model with `blender -b --python art/kart/<set>/<file>.py -- <args>` (Blender 5.2; every script says at its top which arguments it takes). `art/characters/lib.py` has tested helpers for soft shapes from fields, hard parts, export and preview pictures.

## Where is what
| files | what |
|---|---|
| `shared/kart/{types,track,world}.ts` | the race: state, roads, one tick |
| `shared/kart/{drive,bot}.ts` | driving and drifting, bots and steering help |
| `shared/kart/{collide,items}.ts` | walls, contact between karts, power-ups |
| `shared/kart/tracks/**`, `docs/kart-levels.md` | the seven tracks and how they are planned |
| `shared/kart/{protocol,room}.ts`, `server/**`, `client/src/kart/net/**` | rooms and online races |
| `client/src/kart/view/**` | picture: materials, roads, scenery, karts, effects, camera |
| `client/src/kart/themes/**`, `art/kart/**` | the dress of each world, models |
| `client/src/kart/{ui,input}/**`, `client/src/hub/**` | screens, tilt and touch, the shelf |
| `client/src/kart/audio.ts` and the files beside it | sound and tunes, made in code |

Tests: `node node_modules/vitest/vitest.mjs run tests/kart-drive.test.ts` for one part, `npm test` for all. `node tools/turn.mjs <command>` runs heavy programs one after the other when several are wanted at the same time.

## How the race works
- `World.step()` runs 60 times a second, the same code on the server and in each browser. Order in a tick: `drive` and `walls` per kart, `pickups` and `useItem`, then `karts`, `hazards`, `things`, then laps and places. Everything the next tick depends on must be in `KartState` / `Thing` (they are sent). Random numbers only from `w.random()`. No `Date`, no `Math.random` in the simulation.
- The browser runs a few ticks ahead of the server, repeats the last known input of the others, and replays from each snapshot. So a step must be **cheap** (six karts under 60 microseconds on a PC: a snapshot can mean 20 steps on a phone) and must not create garbage in quantity.
- Events (`w.emit`) are for sound and pictures only.

## Scenery (theme) files
`client/src/kart/themes/<track>.ts` exports `theme: Theme` (see `client/src/kart/view/api.ts`). The road itself, kerbs, barriers, pillars, start arch, item boxes, pads and buttons on the road are drawn by `view/road.ts` and `view/build.ts` from `RoadStyle` (tiles, carpets and leather on a stretch of road belong in its `paint`; never lay a flat covering on top, the road pokes through where it twists); the theme gives their style and places everything else with the `Builder`. The page to look at a track: `http://localhost:5180/kartlab.html?track=<id>&u=<place>&cam=chase|top|side|far`.

## Phones
Goal: a middle-class phone of about 2021 holds 60 pictures a second in a race for ten minutes without getting hot; a 120/144 Hz phone may show more.
- The packer makes a simpler version of every model by itself. Where that is not simple enough (hard edges, blocks), put a hand-made one beside it: `<id>~.glb`, from the same Python without bevels and with fewer sides.
- **Seen at once on a phone: under 90 000 triangles and under 70 draw calls**, karts included. Scenery is merged into pieces of road length and only what is near and in view is drawn, so spread detail along the lap, and put nothing expensive where three parts of the track are visible together. Every model with more than 800 triangles gets a simpler version made by the packer; shapes must survive losing 60% of their triangles (no detail that only exists as thin slivers).
- At most 6 moving scenery pieces near any place of the track. At most 2 lamps that matter at any place. Nothing see-through in large areas (glass domes, dust sheets, webs: small or thin).
- Downloads: 5 MB for the first race all together (gzip), a further track under 1.2 MB.
- Simulation: under 2 ms of phone CPU per drawn picture including replays (a phone core is about 4 times slower than a PC). No garbage per tick.
- Screens: the HUD changes only transform and opacity, no blur filters, no box-shadow animation, no big see-through layers over the 3D picture, canvas map at most 30 times a second and at most 200 x 200 real pixels. Menus on phones: no endless CSS animations.
- Sound: under 40 nodes alive, engines of at most 3 karts on phones, no ScriptProcessor.
- The loop draws menus at 30 pictures a second on phones (client/src/pace.ts), the race at the screen's rate; everything must look right at any rate.
