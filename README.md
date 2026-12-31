# Scrapyard Stampede (working title)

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

The game is one Node web service: it serves the page and the WebSocket (`/ws`) from the same address, so nothing else is needed. `render.yaml` holds the settings.

1. Put this folder in a GitHub repository (a private one is fine). `node_modules` and `dist` stay out, see `.gitignore`.
2. On render.com: **New > Blueprint**, connect GitHub, pick the repository, **Apply**.
3. After the first build the game is at `https://<name>.onrender.com`. Every push to the main branch deploys again.

Without the blueprint: **New > Web Service**, build command `npm ci --include=dev && npm run build`, start command `npm start`, health check `/health`, variable `HOST` = `0.0.0.0`.

Good to know:
- Rooms live in memory. A deploy or restart ends the matches in progress, and the service must stay at **one** instance.
- The free plan sleeps after 15 minutes without players and needs about a minute to wake. It has 0.1 CPU: one full room uses 2 to 9% of a fast desktop core, so expect about one room. For more, use the 0.5 CPU plan (`plan: 0.5c-512mb`).
- A room with six players sends about 150 MB per hour.
- Choose the region nearest to the players: distance is what makes an online race feel slow.
