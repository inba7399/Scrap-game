# The seven tracks: what the world around them is

For whoever builds the scenery. Tracks are in `shared/kart/tracks/<id>.ts`. Order in the menu: meadow, play, piano, kitchen, clock, lab, attic.

## How to find a place
- Every lap is made of named pieces. **Use the names, not the u numbers:** numbers move when a layout is tuned, names stay.
  `import { LAPS } from 'shared/kart/tracks/index.ts'`, then `LAPS.piano.at('strings', 20)` = u of the place 20 units into the strings (negative = before its end), `LAPS.piano.span('strings', 'bells2')` = `{ from, to }`, `LAPS.piano.place('strings', 20, -8, 1)` = [x, y, z] 8 to the left of the middle and 1 above the road.
- Coordinates below are x, y, z in units, rounded. L and R are the driver's left and right. Heading 0 = +z.
- **The ground (table, bench, floor) lies at y -3**, except where something else is said. The lowest road is at y 0 and its inner edge dips to about -2 in banked bends, so nothing solid may be higher than -2.3 beside or below a road at y 0. A kart that falls is lifted back at y -7.

## Checked by `tests/kart-tracks.test.ts`
Laps close, nothing crosses at the same height, every jump lands with room at the slowest speed, a free lane beside every hazard, branches join without a step.

## What must stay free
- Nothing solid within 4 units outside the barrier line (road edge, or outer edge of the verge) up to 6 above the road.
- Things one drives through or under: opening at least road width + 3 and 7 high above the road. Below a crossing road there are at least 6 units.
- Outside of every bend: keep the view over the barrier low (under 2.5) for the first 15 units, so that the next piece of road can be seen.
- Behind each jump: the landing must be visible from 40 units before the ramp.
- To save phones: put the tall things (T below) between stretches of road that lie side by side. They hide the far one.

## Hazards
The point of a hazard is the **middle of the ball that hits** (radius r). Balls: origin in the middle of the ball. Things that hang: the point is the middle of the bob, and the arm reaches up `len` to the pivot (draw the arm in the model, or as a second piece). Things that walk or turn (robot, dancer, engine): origin at the feet would be r below the point, so model them with the origin at height r. A model must look about as big as its r and never much bigger.

---
## 1. meadow, "Cardboard Meadow" (easiest)
A craft table diorama, exactly the scene in `style.jpg`. Lap 1130. Table: middle (125, -3, -18), 400 x 430, felt over cardboard layers.
- Road: corrugated cardboard sheets with taped joints, red and white kerbs in the bends, cardboard walls with arrows outside the bends; verge = green felt, rope fence with buttons behind it. No open edges.
- `start` (0,0,0) going +z: cardboard arch with lights and pennants, stands with felt animals on both sides at x +-20, z 0 to 45.
- `pond`: long left bend around (46, -3, 90). The free disc inside has radius 30 (verge 7 wide): a pond of blue buttons and glass beads, reeds of pipe cleaners.
- `brook`: small hump jump at 34 (102, 1, 101); blue paper brook runs under it, across. Low cardboard bridge.
- `ess1`, `ess2`: the climb between layered cardboard hills, y 2 to 9. Terraces rise with the road up to 1 below it. T: felt trees inside both bends.
- `hill`: straight on the ridge, y 9, felt slopes down to -3 on both sides. **Set piece: a pair of open scissors stuck in the hill at 40 (241, 9, 54), one drives under the crossing blades** (opening 17 wide, 8 high).
- `drift`: big left bend downhill around (245, 6, 6). The branch cuts through on the inside: a 7 wide path of rough brown felt through a hedge. Hedge island between branch and road: low (under 1.2).
- `hedge`: tartan cloth fields, y 4 to 3. `patch1`, `patch2`: a quick right-left between them. `fold`: right bend, folded-paper fir wood, T around (129, 0, -55).
- `tape`: **set piece: a giant roll of masking tape stands on the road at 28 (88, 0, -84), axis along the road**; inner radius 11, middle of the ring 4 above the road, 14 long. Warm light through the paper.
- `ess3`, `wool`: left bend around balls of wool (82, -3, -163), free radius 18; knitting needles as tall poles, T.
- `camp`: hazard `meadow.woolball` (r 1.9) rolls across at 38 (47, 0, -196), on a knitted stripe laid over the road. Tents of felt.
- `home`, `wave1`, `wave2`, `last`: gentle, stands again, view of the arch.
- Light: warm key from the front left, painted dark blue and violet paper sky with folded clouds on threads.

## 2. play, "Playroom Railway"
Wooden toy railway on a braided round rug on floorboards. Lap 1164, a figure of eight. The road lies in x -212 to 88, z -294 to 140; rug around it, floor beyond.
- Road: light wood with two grooves and puzzle joints every 15; low wooden rims as barriers, painted blocks at the bends; verge = braided rug pushed up. No open edges.
- `start` (0,0,0) going +z. The bridge passes over the straight before the line, at (0, 8, -28): bottom of the bridge at y 7.
- `jack`: wide left bend around (40, -3, 92). **The box of the jack-in-the-box** (free radius 28 inside, box 24 x 24 at (40,-3,92)); hazard `play.jack` (r 1.8): the clown's head pops up through a round hole of the road at 63, d -4 (40, 0, 128). Hole r 2.2, yellow and black ring around it. The spring goes down to the box below.
- `castle`: **set piece: castle of blocks, gate at 30 (80, 1, 62)**, 24 long, inside 18 wide and 9 high, towers with red cones, T.
- `climb`, `bridge`: 168 long, small jump 6 before its end, arches of light wood as pillars, y 8.
- `domino`: right bend around (-56, -3, -114), a row of big dominoes stands along the outside, 5 outside the edge.
- `wedge`, `robot1`, `robot`: **the tin robot** `play.robot` (r 1.8) marches across at 26 (-146, 2, -183), from edge to edge in 4 s, waits a moment. Big static robot beside the road, T.
- `robot2`, `drum`: toy drum. `marbles`: right bend around (-164, -3, -247), free radius 29: marble run tower, T. `blocks1..3`: left-right-left between towers of blocks.
- `tunnel` (35 long): cardboard tunnel, inner 18 wide, 9 high, black and yellow edge. No ramp in it.
- `home`, `swing1`, `swing2`, `last`: fast part home. Hazard `play.ball` (r 1.7) rolls across at 86 (0, 0, -65) and comes back below the road through a chute.
- Light: bright afternoon from the window at the right, warm floor bounce.

## 3. piano, "Piano Parlor"
A grand piano with the lid up, a music box beside it. Lap 1229. The road lies in x -116 to 222, z -346 to 8. Keys along the front. Soundboard (gold, wood) at y -3 inside; the music box stands at its right end, its top at y -3 as well.
- Road: planks of polished walnut with brass rims; `start` and `last`: the keys themselves (white keys 4 wide across the road, black ones stand beside it on the L side only, 4 outside the edge, top at y 1.5).
- `start` (0,0,0) going +x, 160 long: fastest piece of all tracks. Two pads side by side at 100.
- `cheek`: around the block at the end of the keyboard, y 0 to 3. `felts`, `hammer1..3` (a long right-left-right), `rest`: climb between red felt hammers and brass agraffes, y 3 to 5.
- `turn` R around (187, 5, -233), then `dancers`: **set piece: the music box**, left bend around (176, -3, -300), free radius 28: the brass cylinder with pins stands there (r 16, 14 high, T). Outside half of the road is a round mother-of-pearl table with two porcelain dancers, hazards `piano.dancer` (r 1.4) circling around (217, 7, -312), radius 4.6. The inside line is always free.
- `sheet`: **set piece: a long sheet of music is the road**, y 8 to 12, 11 wide, OPEN edges, held by two brass music stands. `leap`: the paper ends at 12, gap 8 wide, landing 2 lower on wood. Below: strings, deep red felt.
- `plate1`, `plate2`, `forks`: gold iron plate; big tuning forks around (-74, 5, -250), free radius 24, T.
- `strings` (0 heading, 149 long): fast downhill beside copper-wound bass strings, y 8 to 2; hazard `piano.bell` (r 1.8, arm 14) swings across at 92 (-108, 5, -158), hung from a brass arch (opening 17 wide, 16 high).
- `bells1`, `bells2`, `rim`: S-bend between glass and brass bells. `home`: bass end block, back on the keys.
- Light: evening lamp gold from the left, deep walnut shadows, dust. Lid as background at z -310.

## 4. kitchen, "Kitchen Counter"
Lap 1295, the longest. Two levels: **counter top at y 17** (x -140 to 290, z -25 to 62, front edge at z 62; tiled wall behind it at z -28) and **kitchen table at y -3** (x -150 to 370, z 95 to 275). Between them one looks down past the counter's front with drawers.
- Road: counter = small stone tiles with grout; `board` = cutting board; table = scrubbed wooden boards with a tea-towel pattern in the bends; `books` = book covers. Verge = flour or sugar, soft and white; on the counter spilled salt. 
- `start` (0,20,0) going +x under a rail with hanging ladles. Hazard `kitchen.ladle` (r 1.7, arm 14) swings at `last` 20, before the line.
- `sink1..3`: the road goes round the steel **sink** (hole x 98 to 172, z 4 to 30, bottom at y 5, water, tap at (134, 20, -14) reaching over, T). The branch goes straight over it: **a wooden spoon, 6.5 wide, open edges.** Fall = splash.
- `drain`: wet, slippery tiles (slick) with drops and foam. `edge`: right bend to the counter's edge.
- `board`: **set piece: jump off the counter onto a cutting board** that leans from the counter (248, 17, 45) down to the table (248, 0, 112). Gap 7 wide at 14.
- `plates1` left around a sugar bowl (282, -3, 113); `jug`; `plates2`: 190 degrees around **a stack of plates** (306, -3, 177), free radius 26, T.
- `crumbs`: bread, crumbs, knife. `bowl1..3`: around the fruit bowl (141, -3, 216), free radius 24, T; napkins at (205, -3, 247).
- `fruit`: two `kitchen.tomato` (r 1.9) roll to and fro at 54 (22,0,211) and 76 (0,0,211), small ramp left of the middle at 30 jumps nothing but gives a trick.
- `flour`: right bend in spilled flour around (-74, -3, 179): sieve and rolling pin (static, along the outside).
- `books`, `spice1`, `spice2`, `stove`: climb over a stack of cookbooks and spice tins, y 2 to 19, beside the counter's left end; stove with pan and glowing ring inside `home` (-50, 17, 36). `home`, `last`: back on the counter.
- Light: morning sun from the window over the sink, white and yellow, soft steam at the stove.

## 5. clock, "Clockmaker's Workbench"
Lap 1216. An open tool chest on a bench: the road lies in x -182 to 151, z -253 to 24, bottom at y -3 (green felt with gears), wooden rim 8 high, the lid stands open behind z -262, 90 high, with a big clock face, chimes and a gear train.
- Road: planks of oak with brass edge rails and screws; bridges of steel spring. Verge = felt with tiny screws.
- `start` (18,0,0) going +x along the front rim, compartments with keys, jewels and dials between road and rim.
- `corner`, `pendulum`: hazard `clock.pendulum` (r 2.1, arm 18, slow) swings across at 58 (137, 0, -82) from a brass gallows (opening 18 wide, 21 high).
- `coil1` to `coil4`: **set piece: up the watch spring**, a full turn to the left that gets narrower (radius 46 to 28), y 0 to 9; blue steel band as outer wall. Middle (91, -3, -119): the spring's arbor, brass, r 12, up to y 12, T.
- `bridge`: leaves over its own coil at (130, 10, -152), 11 wide, OPEN edges, y 9 to 11.
- `lid`: left bend at the foot of the lid around (110, -3, -212). `shelf` (170 long): tray of drawers, OPEN edges, y 10 to 7, gap 7.5 wide at 50 (51, 9, -227) over an **open drawer**; hazard `clock.plumb` (r 1.4, arm 12) at 112 (-7, 8, -205).
- `tweezer`, `drop`: tweezers and loupe lie around (-77,-3,-223); left around a pocket watch (-113, -3, -160), free radius 22, T (standing half open).
- `gear1` to `gear3`: S-bend around big turning gears: (-148, -3, -96) is the biggest, its top 1 below the road. The branch: **the hand of a tower clock, 6 wide, straight over the gears,** with a rim on its first half and open edges on the second.
- `jewels`: ruby and amber stones. `home`, then `rim` and `key1..3`: right-left-right around the keyholes. `last`.
- Light: brass and amber, one strong lamp with magnifier from the right, blue daylight behind.

## 6. lab, "Tinkerer's Lab"
Lap 1183, eight-shaped. Board, glass, copper and too many ideas.
- Built: `client/src/kart/themes/lab.ts`, models `art/kart/lab/models.py`. Bench x -268 to 152, z -124 to 236; board with tools behind +z, shelf behind -x, windows far behind -z.
- Road: oak planks on copper pillars, copper rail on the boards, red and white boards at the bends; `planks` and `cans` with OPEN edges. Verge = sawdust.
- `start` (0,0,0) going +z between the lane `ess/gears` (x 56) and the big free middle. Between the lanes at x 28: battery, spools, plan (low, 14 wide at most).
- `valve`, `pipes`: **drive through a big copper pipe** at 30 to 60 (inner 17 wide, 10 high); the bridge `planks` crosses above at (-123, 11, 122), its bottom at y 10.
- `elbow`: right around the pressure boiler (-151, -3, 86), 33 high, T. `bulbs`: climb y 5 to 11 under **a row of six caged light bulbs** on copper brackets, one every 16, lowest point 7 above the road.
- `crane`: right bend around the **crane** (-154, -3, -2), T. Its arm reaches to (-123, 29, 50): hazard `lab.magnet` (r 1.8, arm 15) swings across `planks` at 52.
- `planks`: high, narrow, y 12 to 11, open. `vice` left around a bench vice (-88, -3, 145). The branch cuts this corner: **a wooden ruler, 6 wide, open edges,** with its scale printed on it.
- `cans`: from one row of **tin cans** to the next: gaps 7.5 wide at 38 (-53, 9, 173) and 80 (-11, 8, 173), y 10 to 7.
- `lamp`: left around a desk lamp (17, -3, 128), T, shining on the road. `alley`, `ess1..3`: S-bend down, y 7 to 2.
- `gears`: two `lab.marble` (r 1.5) roll across at 40 (56, 0, -35) from one little house beside the road to the other and go back underneath (y -3). The rails are `paint` in the road, 38 to 42; nothing lies on top.
- `home`: left hairpin around a running motor (28, -3, -43), free radius 18.
- The middle (x -110 to -10, z -60 to 115): the rocket, a sparking coil, a big magnet, plans, wires, glass.
- Light: cool daylight from the windows, warm lamps over the bench, glowing bulbs.

## 7. attic, "Attic Express" (hardest)
Late afternoon under the roof. Lap 1281. Floorboards at y -3: x -45 to 360, z -215 to 230. Beams and rafters above (over y 28), **round window with the afternoon sun** in the wall behind x 362 at z 166, 60 across.
- Road: worn floor planks with nails and a runner carpet in the bends; trunks and suitcases as road from `cases` to `window`; books on `stairs`. Verge = dust and wool.
- `start` (0,0,0) going +z. `horse`: left around the **rocking horse** (40, -3, 66), free radius 26, rocking slowly, T.
- `toys`, `web`: right around a spinning wheel (119, -3, 98), cobwebs between chair legs (thin, not over the road).
- `cases`: steep climb over **a staircase of suitcases**, y 1 to 10; hazard `attic.lamp` (r 1.6, arm 14), a swinging lantern that really lights, at 50 (151, 9, 148).
- `trunk1`, `trunks`: along z 187 from trunk to trunk, OPEN edges, gaps at 24 (7 wide) and 64 (7.5 wide), y 10 to 11. Sunlight on the metal.
- `window`: **set piece: the long left bend in front of the round window with the low sun**, y 11 to 13, inside edge OPEN (drop to the floor), outside a brass bed rail. Nothing higher than 2 outside of it: the window must be seen.
- `stairs`: 172 long, down **four giant books** (their tops are the four ramps; each ends with a step of 1.3), y 13 to 6. Spines at the sides show titles.
- `hats`: right around hat boxes (184, 1, -14). `dollhouse`: **drive through a dollhouse** at 35 to 65 (173, 1, -71): opening 17 wide, 8 high, lit rooms above and beside, T.
- `ess`: left around a globe (170, -3, -143), free radius 18. `rails`: **a toy train on a round track** (middle (118, 0, -171), radius 23) crosses the road twice, at 29 and 75: `attic.engine`, one `attic.wagon` (r 1.7, 3.9 long, 4.1 apart). Rails are flush with the road. Signals with red lamps blink before both crossings.
- `home`, `beam`, `trunk2..4`: around **a big open trunk** (0, -3, -78); the branch goes straight through it (6.5 wide, walls, lid as roof 7 high). `last`.
- Light: low golden sun from +x, warm lantern spots, much dust in the beams.
