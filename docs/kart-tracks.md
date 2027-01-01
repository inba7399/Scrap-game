# The three rooms and the six tracks

For whoever builds the rooms, the signs and the bots. Tracks: `shared/kart/tracks/<id>.ts`. The furniture as numbers: `shared/kart/tracks/rooms.ts` (`ROOMS`, and `PROPS` for what belongs to one track only), made so that scenery can be placed straight from it. Pictures with everything in it: `npx tsx tools/kart-plan.ts [id ...] --out <folder>`.

## How to read it
- 40 units = 1 m. Middle of each room: x 0, z 0. On the plan x goes to the right and z goes down. Floor at y -3. **Back wall: smallest z. Front wall: largest z. Left wall: smallest x. Right wall: largest x.**
- x, z: middle of a thing. width: along x, depth: along z. top: height of its upper side (y, not the distance to the floor). "turn" is 0 everywhere where nothing is said.
- **Both tracks of a world use the same room.** What only one of them needs (stacks of books below the track, the shark, cardboard tunnels) is listed with that track and comes and goes with it.
- The tests keep the road, 0.9 below it and 6.5 above it, out of these boxes. So a model must fill its box and not stand out of it where a track passes (within 10 units of a road). Elsewhere knobs, cables and the like may stand out.

## What must stay free everywhere
- Nothing solid within 2 units beside a rim up to 6.5 above the road, and nothing in a loop or in front of it.
- Outside of each bend keep everything within 12 units of the rim lower than 3 above the road: one must see where it goes on.
- Behind each jump the landing must be seen from 40 units before the ramp.
- Small loose things on the floor (bricks, pencils, tools) belong into the wide free places between the roads, at least 3 from a rim.

---
# Bedroom (`bunk`, `books`)
320 x 260, ceiling at 105. Back wall (z -130): window over x -50 to 20, y 35 to 95; posters. Left wall: x -160. Door in the front wall at x -150 to -115. Day, sun from the window.

| id | what | x, z | width x depth | top | what the tracks do |
|---|---|---|---|---|---|
| `bed` | Bunk bed, wood, head at the back wall, 48 away from the left wall | -85, -78.5 | 54 x 97 | 66 (upper guard rail 62) | `bunk` runs across the lower mattress at z -86 and comes back under the bed at z -43 |
| | its parts: four legs 4 x 4 in the corners; frame and lower mattress y 7.5 to 17 (**below it free**, no boxes under the bed between z -60 and -32); upper bed y 47 to 56; headboard to 66; footboard to 25; **no ladder and no rail on the long sides** (the ladder hangs at the foot end, z -29) | | | | |
| `desk` | Desk, chair pulled away | 104, -113 | 76 x 30 | 27 (board 24 to 27) | `books` runs over it at z -113 (the lamp stands behind, z under -122); `bunk` has a way under it, between the drawers (x 66 to 84, full height) and the right side (x 140 to 142) |
| `bookcase` | Open bookcase, stands across the room as a divider, its side at the right wall | 125.75, 10 | 66 x 14 | 75 | driven **through**: 3 columns (middle x 104.25, 125.75, 147.25, each 20 wide inside), 4 rows (floor at y -3, 16.5, 36, 55.5, each 18 high inside), boards 1.5 thick. Lowest row without a bottom board. Books only in openings that no track uses |
| `lowshelf` | Low white shelf with boxes | 26, -119 | 60 x 18 | 22 | `books` runs over it |
| `wardrobe` | Wardrobe | -145, 40 | 28 x 60 | 82 | past it |
| `night` | Bedside table with lamp | -48, -119 | 16 x 16 | 13 | past it |
| `chest` | Toy chest | 40, 122 | 44 x 13 | 15 | past it |

Free for small things in both tracks: x 0 to 55 and z 45 to 64 (round rug, sneakers, bricks), x 25 to 90 and z -25 to 0. The guitar leans at the back wall at x -25.

# Garage (`spiral`, `shark`)
360 x 320, ceiling at 117 (beams and the rail of the gate above y 92). **The right wall (x 180) has the open gate: z -118 to 48, up to y 88.** Outside is the garden: patio and lawn, x 180 to 340, z -160 to 90, ground at y -3, fence around it. Back wall (z -160): window over the workbench, x -130 to -40, y 50 to 95; pegboard on the left wall over the tool chest. Day.

| id | what | x, z | width x depth | top | what the tracks do |
|---|---|---|---|---|---|
| `bench` | Workbench | -85, -140 | 130 x 36 | 34 (board 30 to 34, lower shelf 8 to 10, four legs) | both run **along the top at z -138** (road x -145 to -20). Vise, tins and tools only behind z -147 |
| `chest` | Red tool chest, its front looks to +x | -164, 37 | 26 x 54 | 46 | past it |
| `drawer` | its biggest drawer, pulled out 26 | -138, 37 | 26 x 54 | 12 (bottom y 2.5 to 4) | `shark` runs **lengthwise through it** (along z at x -138). Both ends are open, the front panel (x -126.5 to -125) stays. Drawers above it only 6 out, and not below y 20 |
| `tyres` | Five tyres on top of each other | 48, -62 | round, 28 | 47 | both run **around it**: `spiral` two and a half times with radius 28 from y 60 down, `shark` once with radius 30 |
| `drill` | Drill press | -165, -140 | 20 x 28 | 70 | past it |
| `boxes` | Cardboard boxes, two below, one on top | 155, -139 | 40 x 34 | 50 | past it |
| `paints` | Shelf with paint tins | -168, 118 | 20 x 60 | 64 | past it |

Free for things: along the front wall z 132 to 158 over the whole width (bicycle, lawn mower, brooms, a bin; up to y 70), front right corner x 140 to 176, z 95 to 156 (big box, plants, hose), x -35 to 10 and z -15 to 25 (floor: tools, a jack).

# Arcade (`neon`, `dino`)
560 x 440, ceiling at 125. Night, no windows, neon on all walls.

| id | what | x, z | width x depth | top | what the tracks do |
|---|---|---|---|---|---|
| `hockey` | Air hockey table | -145, 80 | 110 x 56 | 31 (ice at 29, 2 thick rims only on the long sides; **short sides open**) | `dino` runs over it lengthwise at z 80; `neon` runs under it at x -118 (along z). Legs: two blocks 12 x 36 at x -191 and -99, the board begins at y 20 |
| `claw` | Big claw machine | -66, 80 | 40 x 40 | 80 | `dino` drives **through the glass cabin** along x (cabin floor at y 31, cabin 31 to 66, openings 16 wide in the left and right glass); `neon` has a secret **tunnel through the base** along z (16 wide, y -3 to 13). Plush toys only at z under 70 and over 90 |
| `lanes` | Three bowling lanes, pins at the far end | 170, -35 | 102 x 330 | -2 | both run along them; middles at x 136, 170, 204, each 26 wide with gutters. **Pins only on the middle lane (x 170, z -170), and the pit stays open back to z -202: `neon` has a way through the pins of lane 3 (x 191) and around through the pit (z -192) to lane 1.** Over the far end (z under -185, y over 16) the board with the big pins and the neon sign |
| `island` | Two rows of three machines, back to back | 62, 95 | 90 x 60 | 72 | past it on all sides |
| `row` | Six machines, fronts to +z | -15, -201 | 190 x 34 | 72 | `dino`: past it |
| `left` | Five machines, fronts to +x | -261, -80 | 34 x 156 | 72 | past it |
| `rex` | T-rex on a low pedestal | -45, -90 | 46 x 40 | 48 | `dino` goes around it (lanes at x 1, z -38, x -100 and z -136) and has a way **between its legs** (along z at x -45, 14 wide, y -3 to 14 free) |
| `bar` | Bar with stools in front (x 226 to 238) | 256, 110 | 36 x 130 | 42 | past it |
| `booth` | Machines and a photo booth, fronts to -z | 0, 202 | 260 x 32 | 72 | past it |

Free for things: the back left corner, x -240 to -130 and z -215 to -148 (more claw machines), the front left corner (x under -180, z over 185), x 15 to 104 and z -124 to -40 (giant pins on the floor, up to 40 high).

---
# The tracks
`LAPS.<id>.place(piece, units, d, dy)` gives the place of a piece of road, `WAYS.<id>.<way>.spot(units, d, dy)` a place on a way (d to the right, dy up). Seconds: measured with the real driving against the main road, by a careful driver in the middle class without power-ups. "s" = units behind the start line.

**Every hidden way gives itself away by eye**, in three ways that the tests watch: the gap in the rim behind the thing that covers it, four discs that turn off the road into it, and a small light in its mouth (`light` in `PROPS`, with `glow` = its colour: please let it really shine, and keep the thing that covers the gap from covering the light as well once one is past it). Hidden ways get no sign. The short and the long ways that are not hidden may have one, but a sign must not say which is which.

**The long ways** must feel long, not wrong: discs lead along them, two rows of three bubbles lie on them, each bend shows the next one. Keep their ends in sight and never put a wall straight ahead of them.

`PROPS.<id>` lists what belongs to one track only. `pile`s (ids with a number) carry the road and end just below it. `parts: []` = nothing solid, one drives through it.

## `bunk` Bunk Bed Bolt (bedroom, 1178 long, 3 laps, easiest)
Start at z 100 to the right, bend at the right wall, through the middle opening of the bookcase, turning wheels, one loop (radius 12), past the desk, up over stacks of books, across the lower mattress (y 18), down around the head end and back under the bed, bends around the bricks, a small jump on the rug, home.
- Moving: `bedroom.ball`, a ball of radius 1.9, rolls out from under the bed across the lane at x -44, z -43 and back to the floor beyond it (every 6 s).

| way | leaves | comes back | what it is | brings |
|---|---|---|---|---|
| `curtain` short, **hidden** | s 62 (76, 100), left | s 405 (48, -70) | Behind the big open book (`hide`) the rim has a gap. Through the left opening of the bookcase, behind a cloth, past the loop | +4.3 s |
| `box` short | s 936 (-25, 27), left | s 1136 (-28, 100) | Through a long cardboard box without ends, arrows in the middle | +3.1 s |
| `under` long | s 315 (113, -41), straight on | s 381 (72, -77) | Under the desk, dark, bubbles | -3.6 s |

## `books` Bookstack Run (bedroom, 1163 long, 3 laps)
Start at z 106 to the left, around at the wardrobe, up over stacks of books, over the low shelf and the desk (y 30), up again into the third row of the bookcase (y 38.6), **jump out of it**, a wide spiral down, home on the floor. Open edges only in the bookcase and at the landing.
- Moving: `bedroom.lamp`, the desk lamp on its arm (13 long), swings across the road behind the desk, lowest 1.9 above it.

| way | leaves | comes back | what it is | brings |
|---|---|---|---|---|
| `slide` short, **hidden** | s 807 (20, 84), right | s 988 (15, 24) | Behind a tall stack (`hide`) straight down from the upper to the lower road | +2.8 s |
| `flap` short | s 558 (126, -69), right | s 791 (35, 84) | The left opening of the third row, behind a cloth. No jump | +1.8 s |
| `corner` long | s 1002 (28, 24), straight on | s 1131 (42, 106) | Below the bookcase and around the corner of the room, two arrows | -5.2 s |

## `spiral` Garage Spiral (garage, 1397 long, 2 laps)
Start at z 112 to the left, up along the left wall, over the workbench (y 37), up to y 60, **two and a half turns down around the tyres**, two bends over the floor, turning wheels, jump, hairpin, home.
- Moving: `garage.hook` (radius 1.7) on a 24 long cable swings across the climb at (-88, 48). `garage.tyre` (radius 1.7): two small tyres roll down the whole spiral one behind the other, in the middle of the road, and hop over the rim at the bottom.

| way | leaves | comes back | what it is | brings |
|---|---|---|---|---|
| `ladder` short, **hidden** | s 260 (-112, -51), right | s 516 (48, -90) | Behind a dust sheet: a narrow bridge straight to the top of the spiral, past the workbench | +2.3 s |
| `steps` short | s 1202 (48, 44), right | s 1367 (46, 112) | Between the feet of a stepladder, past the hairpin | +2.4 s |
| `rail` long | s 408 (-40, -138), straight on | s 561 (76, -62) | Over the end of the workbench and around under the rail of the gate, fine view, two arrows | -4.5 s |

## `shark` Shark Bite Alley (garage, 1349 long, 3 laps)
Start at z 118 to the right, out through the gate, around in the garden, back in **through the shark's mouth** in the gate, turning wheels, once around the tyres, up, along the workbench (y 37), down the long hill, through the drawer, home.
- Moving: `garage.shark` (bite) at (178, -92): the mouth is 11 wide and 9 long, the road goes through it in the direction of -x. It trembles, snaps and opens every 5.5 s. The head may reach from x 166 to 190; the back of it must be open. `garage.tin` (radius 1.8) rolls over the workbench from the back to the front edge at x -92 and falls down.

| way | leaves | comes back | what it is | brings |
|---|---|---|---|---|
| `blanket` short, **hidden** | s 237 (134, -6), left | s 510 (106, -92) | Under a blanket on a line, along inside the wall: no garden, no shark | +4.0 s |
| `leap` short | s 852 (0, -138), left | s 1118 (-138, 1) | Off the front of the workbench, arrows, a jump of 10, down to the hill. Carries at any speed | +2.9 s |
| `bed` long | s 297 (194, -6), straight on | s 422 (194, -92) | Around the flower bed, two arrows | -3.8 s |

## `neon` Neon Loop (arcade, 1367 long, 3 laps)
Start at z 155 to the right, down lane 3, turning wheels, loop, around in front of the pins, back on lane 1 up a hill (y 13), down it over turning wheels into **two loops one behind the other**, under the hockey table, in front of the claw machine, home.
- Moving: `arcade.bowl` (radius 1.9): bowling balls come down the hill on lane 1 against the cars, one on the left, one on the right, 6 s apart, and roll on into the pit. `arcade.disco` (radius 1.8) on a 26 long cable swings across the road at (-74, 122). `arcade.pins`: ten pins on the way through the pit, only for the eye.

| way | leaves | comes back | what it is | brings |
|---|---|---|---|---|
| `balls` short, **hidden** | s 416 (191, -70), left | s 588 (136, -65) | Behind a rack with balls into the hood of the ball return, across to lane 1 | +2.7 s |
| `claw` short | s 999 (-39, 5), left | s 1245 (-39, 122) | Through the tunnel in the foot of the claw machine | +3.4 s |
| `pit` long | s 456 (191, -110), straight on | s 543 (136, -110) | Strike! Through the pins, rubber strips and the pit | -4.1 s |

## `dino` Dino Strike (arcade, 1417 long, 2 laps, hardest)
Start at z 155 to the left, up a ramp, hairpin, over the hockey table (y 33) and **through the cabin of the claw machine**, jump, around the T-rex, out over the bowling lanes and back, home. Narrow (11), open edges at the jump and on a piece of the lane behind the dinosaur.
- Moving: `arcade.rex` (head, radius 2.4) strikes from (-64, 50, -84) down at the road at (-98, -88) every 5.2 s. `arcade.claw` (radius 1.8, cable 27) swings in the cabin. `arcade.bowl` (radius 2.2) rolls across the road at x 174, z -12. `arcade.pins` on the landing of `leap`, only for the eye.

| way | leaves | comes back | what it is | brings |
|---|---|---|---|---|
| `legs` short, **hidden** | s 651 (-27, -38), right | s 885 (-13, -136) | Past plastic ferns and between the legs of the T-rex | +3.6 s |
| `leap` short, **boost only** | s 1055 (118, -84), straight on | s 1281 (118, 75) | A hole of 17, and arrows in the middle of the way right before the ramp. Who hits them gets across in every class; who misses them and has no other boost falls in the slow and the middle class (the fastest class makes it), and the crane puts the car back on the main road | +3.5 s, or about -5 s |
| `flee` long | s 696 (-72, -38), straight on | s 828 (-70, -136) | Away from the T-rex, around the old machines, two arrows | -3.4 s |
