# Game Shelf

Party games for 1 to 6 players in the browser, on PC and phones. The first page is a shelf: pick a game, play, come back.

| Address | Game | What it is |
|---|---|---|
| `/stampede` | Scrapyard Stampede | build the course together, then race it (3D platformer) |
| `/kart` | Die-Cast Dash | toy cars with rockets and shields race on orange track through a house (3D racing) |
| `/business` | Business Game | buy cities, build hotels, trade; the richest one wins (3D board game, 1 to 4 players) |

Old invite links (`/#ABCD`) still open the first game. One server and one port run all three.

# Business Game

The Indian trading board game on a green board with small 3D figures that walk from space to space: 36 spaces, 21 cities in seven colours (three each), six companies, houses, hotels, auctions, mortgages, trades, jail, club and rest house. For 1 to 4 people; bots fill the free seats. Whoever owns all three cities of a colour may build there. English and Hindi.

- **Online:** one player opens a room, the others type the 4-letter code or open the invite link. Whoever loses the connection gets the seat back; a bot plays on meanwhile.
- **On this device:** alone against the computer, or 2 to 4 people who pass the device round. A game that was left can be continued.
- **Length:** until one player is left (about an hour with four), or 30, 45, 60 or 90 minutes, then the richest wins.
- **PC:** Space does the next step, T trade, B build, S sell, M mortgage, R redeem, L history, arrows and Enter choose, Esc back. **Phone:** upright or sideways, tap a space to see its card.

How it is made: `docs/business.md` (rules, board, look, budgets, where is what). Prices, rents and cards: `shared/business/board.ts` and `cards.ts`; `tests/business-numbers.test.ts` measures how long games take with them. Test bench while `npm run dev` runs: `http://localhost:5180/stagelab.html?state=mid` (also `?play=bots`).

# Die-Cast Dash

Small die-cast cars on bright orange track, one to six players. Six tracks in three rooms: Bunk Bed Bolt and Bookstack Run in the bedroom, Garage Spiral and Shark Bite Alley in the garage, Neon Loop and Dino Strike in the arcade. Loops, jumps, spirals, things that bite, and ways that no sign shows: some are short, some take you a long way round. Eight cars with their own strengths in eight colours, thirteen power-ups in six kinds of bubbles. Drift through a bend, let go when the sparks change colour and you get a boost; press the drift button on a jump for a trick.

| | Steer | Gas / brake | Drift, hop, trick | Use power-up | Look back |
|---|---|---|---|---|---|
| Keyboard | A D or left, right | W S or up, down | Space or Shift | E or Enter | Q or C |
| Controller | left stick or D-pad | right / left trigger, or bottom / right button | shoulder buttons | left button | top button |
| Phone | tilt it like a steering wheel, or stick, or arrows | by itself | big button | bubble button | small button |

- The bubble shows what is in it. Who is further behind gets the stronger one of its kind.
- Look back while using a power-up to send it the other way: rockets backwards, slime forwards.
- Press gas just when the third start light comes on for a flying start; much earlier and the wheels spin. On phones hold the drift button instead.
- Tilt steering needs an `https` address (Render has one). iPhones ask for permission once, with the first tap. If it is refused or missing, the stick takes over. Sensitivity and direction are in the settings.
- "Practice" plays against bots without a connection. Rooms: one player creates, the others type the 4-letter code or open the invite link. Bots fill free places.

Cups of 1, 3 or 5 races, three speeds, power-ups on or off, bots from easy to hard.

How it is made: `docs/kart.md` (rules for everybody who works on it) and `docs/kart-tracks.md` (rooms and tracks).

| Folder | What |
|---|---|
| `shared/kart/` | driving, loops, contact, power-ups, bots, tracks, rooms; the same code on the server and in the browser |
| `client/src/kart/view/` | picture: materials, track, light, cars, effects, camera |
| `client/src/kart/worlds/`, `art/kart/` | the three rooms, and the models (built by scripts, no downloads) |
| `client/src/kart/{ui,input,net}/` | screens, tilt and touch, connection |
| `client/src/kart/audio.ts` and the files beside it | sound and music, made in code, no recordings |
| `client/src/hub/`, `client/src/boot.ts` | the shelf |

Test benches while `npm run dev` runs: `http://localhost:5180/kartlab.html?track=bunk&u=3&cam=chase` for a track, `?model=cars.blaze` for a model, `?race=spiral` for a race of bots, `/kart?demo=lobby` for a screen with made-up data (list in `ui/demo.ts`), `/kart?auto` lets a bot drive for you. `node tools/kart-pictures.mjs` renews the pictures of the cars and tracks in the menus.

# Scrapyard Stampede

A 3D party platformer for 1 to 6 players in the browser. Everybody adds one part to the course, then everybody races it. Make it too easy and nobody scores. Make it too hard and nobody gets home.

The game is original: its own name, rules for scoring, courses, characters, interface, sound and code. The characters, parts and look follow the owner's own drawings in `art/ref`.

## Play

Double-click `Start Game.bat`, or:

```
npm install        (once)
npm run build      (after changes)
npm start          -> http://localhost:8787
```

`npm start` also prints the address for phones and other computers on the same Wi-Fi, for example `http://192.168.x.x:8787`. Windows may ask once whether Node may use the network: choose "Private networks".

One player creates a room, the others type the 4-letter code or open the invite link. Up to 6 players, bots can fill empty seats, and several people can share one screen.

| | Move | Sprint (hold) | Jump | Gadget | Place / turn a part |
|---|---|---|---|---|---|
| Keyboard 1 | A D, W S on ladders | left Shift or K | Space | E or F | mouse, click, wheel or R |
| Keyboard 2 | arrow keys | right Shift or right Ctrl | Enter | full stop or X | comma to turn |
| Controller | left stick or D-pad | either trigger | bottom button | left button | stick, bottom button, shoulder buttons |
| Phone | on-screen stick | push the stick to the edge of its ring | big button | small button | drag, turn, OK |

Controllers: pair a PlayStation, Xbox or other Bluetooth controller with the phone or PC first, then press any button in the game. Some browsers only allow controllers on `localhost` or on an `https` address, so on a phone that opens the plain Wi-Fi address a controller may stay silent. A hosted `https` address solves that.

Phones and tablets are recognised and get a lighter picture: the race runs at the full rate of the screen (up to 144 a second), menus and building at 30, and only the lamps and shadows that are in view are worked out. If a phone cannot keep up, the game goes to 60, then to a simpler picture, then to 30. Settings > Picture > Frame rate sets a limit by hand. On a PC nothing of this applies. The code: `client/src/device.ts`, `client/src/pace.ts`, `HAND` in `client/src/view/gl.ts`.

## Put it on the internet

It is one Node program with one port, for pages and for the game connection (`/ws`):

```
npm ci && npm run build && PORT=8787 npm start
```

Any host that runs Node 22 with WebSockets will do. Hosts for static pages only (or serverless functions) can not run the rooms. To keep pages and rooms apart, build with `VITE_SERVER_URL=wss://your-server/ws`.

## Develop

- `npm run dev`: server on 8787, page with live reload on http://localhost:5180
- `npm test`, `npm run typecheck`
- http://localhost:5180/lab.html?set=0 (or `1`, `people`): all models on a test bench
- `node tools/balance.ts <course>`: how many parts each character needs on a course

| Folder | What |
|---|---|
| `shared/` | rules and physics; exactly the same code runs on the server and in the browser |
| `server/` | rooms, connections, files |
| `client/src/view/` | renderer: ink shader, courses, moving parts, characters, effects, camera |
| `client/src/ui/`, `audio.ts` | screens, touch controls, sound (made in code, no recordings) |
| `client/src/net/`, `input/` | prediction and clock; keyboard, controllers, touch |
| `art/` | model sources: `parts` and `kit` (Sculta), `characters` (Blender), see `art/CONTRACT.md` |

Models: `bash art/build-parts.sh`, `bash art/build-kit.sh`, Blender for `art/characters/build.py`, then `node tools/build-models.mjs parts|kit|characters` (characters with `--keep-nodes`). After that, with the game running, `node tools/build-pictures.mjs` renews the menu pictures that phones load.

How the network play works: 60 steps per second on both sides. Every trap is a function of time, so all players see the same saw at the same moment. Your own runner reacts at once and the server checks it; the others are shown a moment later, smoothly.

## Put it online (Render)

Both games are one Node web service: it serves the pages and the WebSockets (`/ws`, `/ws/kart`) from the same address, so nothing else is needed. `render.yaml` holds the settings.

1. Put this folder in a GitHub repository (a private one is fine). `node_modules` and `dist` stay out, see `.gitignore`.
2. On render.com: **New > Blueprint**, connect GitHub, pick the repository, **Apply**.
3. After the first build the game is at `https://<name>.onrender.com`. Every push to the main branch deploys again.

Without the blueprint: **New > Web Service**, build command `npm ci --include=dev && npm run build`, start command `npm start`, health check `/health`, variable `HOST` = `0.0.0.0`.

Good to know:
- Rooms live in memory. A deploy or restart ends the matches in progress, and the service must stay at **one** instance.
- The free plan sleeps after 15 minutes without players and needs about a minute to wake. It has 0.1 CPU: one full room uses 2 to 9% of a fast desktop core, so expect about one room. For more, use the 0.5 CPU plan (`plan: 0.5c-512mb`).
- A room with six players sends about 150 MB per hour.
- Choose the region nearest to the players: distance is what makes an online race feel slow.
