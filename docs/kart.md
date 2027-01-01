# Die-Cast Dash: how it is built

The second game on the shelf (`/kart`): small **die-cast toy cars** race on **bright orange plastic track** through a child's bedroom, a garage and an arcade hall. Up to six people online, in the browser, on PC and phones. Loops, jumps, spirals, things that bite, and **ways nobody tells you about: some are short cuts, some are long ways round**.
It is an **original game**: our own cars, tracks, names, signs and sounds. No real brand, logo, car make or character appears anywhere, in pictures, models, texts or code.

## The look (the owner's three pictures; they stay out of the repo)
Realistic toys, photographed from close by, a little bigger than life: glossy, clean, saturated, with real shadows and reflections.
- **Cars:** metal body with deep metallic lacquer, chrome engine with blower standing out of the bonnet, side pipes, big rear wheels and smaller front wheels with thin coloured rims, dark glass, flames and stripes printed on. Wheels stand a little outside the body. Blue-orange flames from the exhausts when boosting, sparks and smoke when drifting, glow under the car.
- **Track:** orange plastic `#f26a1b`, shiny along the driving direction with fine scratches, rounded rims on both sides about 1 unit high with white light dashes in them, a seam every 24 units, blue round discs pressed into the floor, **blue connectors and blue lattice supports** `#1f5fd0`, dark signs with yellow arrows outside the bends, arrow pads that glow in yellow, blue and pink, black-yellow striped edges at jumps.
- **Bubbles:** glass balls with a glowing picture inside: bolt yellow, bolt blue, rocket, fireball, shield, slime.
- **Bedroom** (day): blue wall, window with sun and dust in the light, wooden bed with star blanket, desk with lamp, shelves, posters (our own), wooden floor, stacks of books that carry the track, sneakers, toy bricks, guitar.
- **Garage** (day): concrete floor with stains, red tool chest with open drawers and a big spanner, workbench, pegboard, drill press, stacks of tyres, cardboard boxes, paint tins, open gate with the garden outside, plants, hose. A track spiral as high as the room, **a shark's mouth one drives through**, two car wheels that shoot cars forward.
- **Arcade** (night): dark violet hall with neon signs, rows of arcade machines with glowing screens, claw machines with plush toys, air hockey table, bowling lanes with pins, bar stools, carpet with bright shapes. **A T-rex that snaps at the track**, giant pins on the floor.

## Space
- Axes: x, **y up**, z. A car is 2.1 long, 1.45 wide, about 1 high (`BODY` in types.ts). Tracks are 9 to 14 wide, 8 to 9 in loops. A lap is 900 to 1400 units (40 to 60 s).
- **The rooms: 1 metre = 40 units.** The floor lies at y = -3, the lowest track at y = 0. Sizes and furniture of each room: `docs/kart-tracks.md`.
- yaw 0 looks along +z, forward = (sin yaw, 0, cos yaw), **a growing yaw turns left**. Right of a driver = (-cos yaw, 0, sin yaw).
- Models: forward = **+z**, up = +y, standing on y = 0, middle at x = z = 0. In Blender (z up): forward = -y, up = +z, the driver's left = +x; the GLB export (`export_yup`) turns this into game axes.
- Places along a track: `u` = number of the control point with fractions; `d` = units to the right of the middle line.

## Loops
`PathDef.loops` (track.ts). Inside a loop a car is **held by the track**: it cannot fall off and cannot turn round, steering moves it sideways between the rims, gravity makes it slower on the way up and faster on the way down, but never so slow that it stops (an arrow pad or two turning wheels stand before every loop). Its place there is distance along the path and d; x, y, z and the normal follow from them, upside down included. `frameOf` in drive.ts gives forward, up and right of a car anywhere, for the picture and the camera.

## Ways (`BranchDef`)
Every track has **at least two short cuts and one long way round**, and at least one of the short cuts is `hidden`: behind a flap, under the bed, through an open drawer, a jump that only works with a boost. `kind` is a promise that a test checks: `short` saves a good driver 1.5 to 5 s, `long` costs 2 to 6 s (but something nice lies there: bubbles, discs), `even` is within 1 s. No sign tells which is which; who knows the track, wins.

## Power-ups
A bubble shows what is in it: `bubbleAt(w, i)`, a plain function of place and time (it changes every 10 s, each at another moment). How strong the thing is depends on the place in the race: the leader gets the weak one of the group, the last the strong one (`ITEMS`, types.ts).
turbo: one burst, three bursts, Overdrive. zap: lightning to the nearest car ahead within 60 units of the way, or a storm on everybody else. rocket: one, three, a hunter. fire: a fireball that rolls down the track and blows up at the first thing it meets, or a comet for the leader. shield: takes one hit. slime: one or three puddles.

## Files
| files | what |
|---|---|
| `shared/kart/types.ts`, `client/src/kart/view/api.ts`, this file | what everybody agrees on |
| `shared/kart/{track,drive,collide,world}.ts` | the road, driving, loops, contact, one tick |
| `shared/kart/{items,bot}.ts` | power-ups, bots and steering help |
| `shared/kart/tracks/**`, `docs/kart-tracks.md`, `tools/kart-plan.ts` | the six tracks and the plan of the rooms |
| `shared/kart/{protocol,room}.ts`, `server/**`, `client/src/kart/net/**` | rooms and online races |
| `client/src/kart/view/**`, `client/kartlab.html` | picture: materials, track, light, cars, effects, camera |
| `client/src/kart/worlds/**`, `art/kart/{bedroom,garage,arcade,track}/**` | the three rooms |
| `art/kart/cars/**` | the eight cars |
| `client/src/kart/{ui,input}/**`, `client/src/hub/**` | screens, tilt and touch, the shelf |
| `client/src/kart/audio.ts` and the files beside it | sound and tunes, made in code |

## Models
- Sources in `art/kart/<set>/` (Blender Python), raw exports in `art/out/kart/<set>/<id>.glb`, then `node tools/turn.mjs node tools/build-kart-models.mjs <set>` writes `client/public/kart/<set>.glb`. In the game a model is called `<set>.<id>`.
- Shape, flat colour and a **kind**; no textures, no UVs: the shader draws brushed plastic, flakes, wood grain and so on from the kind. Name every material `<kind>_<anything>`. Kinds (`view/kinds.ts`): `track` (orange plastic, also in blue), `plastic` (smooth toy plastic), `lacquer` (metallic car paint: **takes the player's colour**), `gloss` (printed or painted, does not change), `chrome`, `metal` (steel, tools), `dark` (black plastic, tyres' sides), `rubber`, `glass`, `glow` (lights, neon: as bright as its colour), `screen` (arcade screen, moves), `wood`, `floor` (boards), `carpet` (arcade pattern), `concrete`, `wall`, `card` (cardboard), `paper` (book pages, posters), `cloth`, `plush`, `leaf`, `stone` (ceramic, pins).
- Moving pieces: own node `m_<name>` with its pivot as the node's origin. The sets `cars` and `track` are packed with `--rig` (the whole node tree is kept).
- A simple version of every model is made by the packer; where it is not good enough put a hand-made `<id>~.glb` beside it.
- Triangles: car 6 000 to 9 000 (simple one under 1 900), small thing 300 to 1 200, big piece 6 000. A whole room: 200 000 at most. Downloads (packed with gzip, as the server sends them): cars under 1.2 MB, track under 0.5 MB, each room under 1.5 MB.

## How the race works
- `World.step()` runs 60 times a second, the same code on the server and in each browser. Order in a tick: `drive` and `walls` per car, `pickups` and `useItem`, then `karts`, `hazards`, `things`, then laps and places. Everything the next tick depends on must be in `KartState` / `Thing` (they are sent). Random numbers only from `w.random()`. No `Date`, no `Math.random` in the simulation.
- The browser runs a few ticks ahead of the server, repeats the last known input of the others, and replays from each snapshot. So a step must be **cheap** (six cars under 60 microseconds on a PC) and must not create garbage.
- Events (`w.emit`) are for sound and pictures only.

## Phones
Goal: a middle-class phone of about 2021 holds 60 pictures a second in a race for ten minutes without getting hot; a 120/144 Hz phone may show more.
- **Seen at once on a phone: under 90 000 triangles and under 70 draw calls**, cars included. In a room one sees far: far things must be simple, and large pieces of furniture hide what is behind them.
- Nothing see-through in large areas. At most 2 lamps that matter at any place. Reflections come from one small picture of the room, never from drawing it twice.
- Downloads: 4 MB for the first race all together (gzip).
- Screens: only transform and opacity move, no blur, no endless CSS animations in menus.
- **Turning the phone steers** (`input/tilt.ts`) and is the normal way on phones. Chrome has the same permission question as iPhones since 2026 but gives the numbers without it: always listen, ask with any tap.

Tests: `node tools/turn.mjs node node_modules/vitest/vitest.mjs run tests/kart-drive.test.ts` for one part, `npm test` for all.
