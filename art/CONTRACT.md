# Asset contract

The game is an original party platformer, **Scrapyard Stampede**. Look: inked comic-book scrapyard at night. References made for this project: `ref/parts.jpg`, `ref/level.jpg`, `ref/characters.jpg`.
Chunky shapes, a little crooked and hand-made, big readable silhouettes. The game's shader adds the ink lines, paint strokes and rust, so **models carry shape and flat colour only: no textures, no UVs**.

## Space
- 1 unit = 1 grid cell (a player is 0.72 wide and 1.2 tall).
- In the game: +X right, +Y up, +Z towards the camera. The camera looks from the front and a little from above, so tops and fronts matter most. Backs can stay plain.
- Sculta and Blender are Z-up: right = +X, up = +Z, **towards the camera = -Y**. The GLB export turns this into the game's axes.
- Sculta exports: `--scene --pivot origin`, metres, no transforms on nodes.

## Colour and kind
Name every material `<kind>_<anything>`; its base colour becomes the vertex colour and the kind picks the shader pattern.
Kinds: `paint metal rust wood rubber cloth fur skin glow glass stone`. `glow_*` is drawn bright and blooms (lamps, screens, fire, lasers).

Palette (sRGB 0-1):
| use | colour | use | colour |
|---|---|---|---|
| wood light / dark | .66,.43,.24 / .45,.28,.16 | rust orange / dark | .66,.33,.16 / .40,.21,.13 |
| steel light / mid / dark | .60,.63,.66 / .40,.43,.47 / .22,.24,.28 | rubber | .15,.15,.17 |
| hazard yellow / black | .96,.72,.16 / .13,.12,.13 | red paint | .80,.22,.17 |
| teal paint (old metal) | .36,.52,.50 | tan deck plate | .62,.55,.42 |
| brass | .80,.62,.24 | glow warm / teal / red / green | 1,.72,.28 / .35,.95,.95 / 1,.22,.16 / .35,1,.42 |

Hazard stripes are geometry: slanted yellow and black slabs, 0.02 proud of the surface.

## Moving pieces
Anything that moves is its own node named `m_<name>`, **modelled around its own pivot at (0,0,0)**. The game places and turns it. Everything else is merged into one mesh.

## Budget
Phones must run this. Triangles: part <= 2500 (typical 1200), level piece <= 1500 (big hero pieces 3500), character <= 9000. Use 8-16 segments on small cylinders, 20-28 on big ones. Bevel only edges that show; one segment is enough because the look is faceted ink.

## Files
Sources in `art/<set>/`, raw exports in `art/out/<set>/<id>.glb`, then `node tools/build-models.mjs <set>` writes `client/public/models/<set>.glb` (one root node per file, named by the file).
