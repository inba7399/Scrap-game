# Indian Business: how it is built

The third game on the shelf (`/business`): the Indian trading board game for **2 to 4 players**, online, against bots, or passed around on one device, on PC and phones. A board on a wooden table, seen from above at an angle, with real 3D pieces ("semi 3D").

## The rules (after the owner's rule book; `shared/business/game.ts` is the only place that decides them)
1. **Aim:** become the richest; the last player who is not bankrupt wins.
2. **Money:** everybody starts with the same: ₹30,000, 40,000 or 50,000, chosen in the lobby. The computer is the bank and never runs out of notes.
3. **Who begins:** everybody throws both dice once, the highest total begins (equal highest throw again), then clockwise round the table.
4. **A turn:** throw two dice, walk clockwise, do what the space says. Walking past GO or stopping on it brings ₹2,000.
5. **Doubles:** the space counts as usual, then the same player throws again. The third double in a row is not walked: straight to jail.
6. **Buying:** who stops on a free city or company may buy it at the printed price. If they do not want it or cannot pay, the bank auctions it at once to everybody still in the game, the one who declined included. Bids start at ₹100. Nobody bids: it stays with the bank. The bank sells only to those the dice brought: whoever is carried to a free deed by a card cannot buy it, and it is not auctioned (rent to an owner is due as always).
7. **Rent:** who stops on somebody's deed pays the rent on the card, by itself. Whoever owns all three cities of a colour gets double rent on those without buildings. A mortgaged deed brings no rent. An owner in jail gets only half the rent, buildings or not.
8. **Building:** the first building in a colour needs all three of its cities. After that the owner may go on building there even with one or two of them left. Evenly: a second house only when every city of that colour you own has one, and so on, up to three. **Hotel:** needs three houses on every city of the complete colour; the three houses go back to the bank. One hotel per city. You build in your own turn, before throwing or before ending it. Not on a mortgaged city, and not while you have a mortgaged city in that colour.
   On the board: a green house is one, a red house is two, a blue one is the hotel (three = red + green).
9. **Shortage:** the bank has 32 houses and 12 hotels. When they are gone, one must wait until somebody gives some back.
10. **Giving back buildings:** to the bank for half of what they cost, evenly. A hotel turns back into three houses; if the bank has not enough houses, more goes back at once. Only that city drops lower then, so it may be more than one step below the others.
11. **Chance and Community:** there are no lucky draws: the total of the dice that brought you there decides, 2 to 12. On Chance odd is good and even is bad, on Community the other way round. The lists are in `shared/business/cards.ts`.
12. **Income tax:** ₹100 for each city or company you own, at most ₹500. **Wealth tax:** ₹100 for each house and each hotel, at most ₹500.
13. **Jail:** you get there by stopping on "Go to Jail", by a card, or by the third double. No money for GO. Three ways out: pay ₹500 at the start of your turn and throw as usual; or throw up to three times in your turn, a double frees you and you walk that number (no extra throw for it); or, after three turns in jail, walk free without paying. In jail you may still build, sell, mortgage, trade, bid and collect (half) rent.
14. **Rest House:** the corner of the jail, when you stop there by an ordinary throw: every other player gives you ₹100. **Club:** you give every other player ₹100.
15. **Mortgage:** only with the bank, only a deed without buildings, half the printed price. Lifting it costs that amount plus 10%. If a mortgaged deed changes hands, the new owner pays the bank 10% at once; until the end of the new owner's next own turn it can be lifted for the bare amount, later 10% are due again.
16. **Companies** come in pairs: Railways and City Bus, Airways and Motor Boat, Electric Company and Water Works. Who owns both gets the higher rent on both. Nothing is built there.
17. **Trading:** in your own turn you may offer any player deeds and money for deeds and money, at any price both like. A city goes with its buildings. At most five offers a turn; the game waits while one is open.
18. **Debt:** who cannot pay must give back buildings, mortgage or trade until it is enough. If all of it is not enough, or by giving up, the player is **bankrupt**: buildings go back to the bank for half, everything else goes to the creditor (10% on mortgaged deeds at once). If the bank is the creditor, it auctions the deeds one after the other. The token leaves the board. Deeds that go back to the bank are free of their mortgage before the auction. Whoever owes money and has no deed at all is bankrupt at once.
19. **Shorter game:** 30, 45, 60 or 90 minutes. Everybody is dealt two deeds and pays their price. When the time is over the running turn is finished, then the richest wins: cash, deeds at the printed price (mortgaged ones at half), houses at cost, a hotel at the cost of four houses.

## The board
40 spaces, `SQUARES` and `DEEDS` in `shared/business/board.ts`; 24 cities in eight colours of three, six companies, two Chance, two Community, two taxes, four corners.
**World axes:** x, **y up**, z; the board's top is y = 0, its middle x = z = 0. **1 unit = the width of a normal space.** Spaces are 1 wide and 1.7 deep, corners 1.7 x 1.7, so the ring is 12.4 x 12.4; a dark-blue frame of 0.25 with a gold line runs around it, the board is 0.22 thick.
**The camera** stands at (+a, +b, +a) and looks at the middle: GO (0) is the lower corner of the picture at (+x, +z), Jail / Rest House (10) the left one at (-x, +z), Club (20) the top one at (-x, -z), Go to Jail (30) the right one at (+x, -z). Side 1 runs along z = +max with falling x, side 2 along x = -max with falling z, side 3 along z = -max with rising x, side 4 along x = +max with rising z.
**On a space**, all writing stands upright for the camera and is never covered by a figure in front of it, so there are two layouts, measured from the outer edge (0) to the inner one (1.7):
- near sides (1 and 4): name 0.05-0.27, price 0.27-0.44, tokens 0.44-0.74, landmark 0.74-1.32, colour strip with the houses 1.38-1.70;
- far sides (2 and 3): landmark 0.03-0.62, tokens 0.64-0.94, price 0.96-1.12, name 1.12-1.34, colour strip 1.38-1.70.
Middle: cream field with a gold ornament border, the maroon and gold name plate, three card decks on dashed places, the dice.
**Around it:** a warm brown table; four player mats (blue, red, green, yellow = seats 1 to 4) with money and deeds along the two far sides, two each; the bank with its stacks of notes ("Bharat Bank") along side 4; title deeds of the bank along side 1.
Shared numbers for all this: `client/src/business/view/place.ts`.

## The look
The owner's picture (stays out of the repo): a clean, warm illustration of a board game. Soft light from the upper left, gentle two-step shading, thin dark-brown ink outlines around every figure, slightly rounded toy-like shapes, matte paint, gold and lacquer that shine a little, soft contact shadows. Colours: spaces mint `#d8efe2`, lines `#1f3448`, frame navy `#22384f` with gold `#d9a441`, middle cream `#f7e6bf`, plate maroon `#9c1c3f` with gold letters, table `#a8683a` to `#7a4526`, ink `#2c1a12`.
**No hands** and no people's faces anywhere: not on the notes, cards or icons. Notes are our own design (spinning wheel, lotus, monuments), never a copy of real money. No real brands, no company logos.

## Models
Blender Python in `art/business/<set>/`, raw exports in `art/out/business/<set>/<id>.glb`, then `GAME=business node tools/build-kart-models.mjs <set>` writes `client/public/business/<set>.glb`. In the game a model is called `<set>.<id>`.
- Colours in materials named `<kind>_<anything>` (kinds as in `client/src/kart/view/kinds.ts`; here mostly `paint`, `gloss`, `metal`, `stone`, `wood`, `glass`, `glow`, `cloth`), no textures, no UVs. The outline is drawn by the game (a hull pushed out along the normals): closed shapes, no loose single-sided sheets, no details thinner than 0.012.
- Forward = +z in the game (-y in Blender), standing on y = 0, middle at x = z = 0, in board units.
- Sets: `places` (24 cities, id = name in small letters), `works` (six companies: `railways`, `electric`, `bus`, `airways`, `water`, `boat`; and `jail`), `pieces` (`token_car`, `token_auto`, `token_elephant`, `token_bat`, `token_ring`, `token_kettle`, `house_green`, `house_red`, `hotel`, `die`, `coin`, `trophy`). Chance, Community, taxes, GO, Club, Go to Jail and Rest House are flat painted icons. The discs under the tokens, owner's marks, notes, cards and jail bars are made by the table.
- Size: landmark within 0.84 wide, 0.56 deep, 0.62 high (thin towers 0.72); token within 0.34 x 0.34 and 0.5 high, without a base; house 0.2 wide; die 0.42.
- Axes: die 1 on +y, 2 on +z, 3 on +x, opposite sides add up to 7; houses have the ridge along x and the door to +z. A company figure is turned for its own side of the board: if it moves to another side, turn the model.
- Triangles: landmark 700 to 1,800, token 2,500, house 120, hotel 250. The packer makes a simpler version of each; `<id>~.glb` beside it is a hand-made one.
- Downloads: all three sets together under 1.5 MB (gzip), the whole game under 3 MB.

## Smooth and cool on phones
- **A still table is not drawn again.** A picture is made only when something moves (token, dice, camera, card) or a finger moves the view. While it moves: the screen's rate, up to the limit in the settings.
- On a phone under 90,000 triangles and 60 draw calls at once, one shadow map that is only redrawn when something moved, no effect over the whole picture that needs a second pass on "low".
- Board texture: 4096 on PCs, 2048 to 3072 on phones, drawn once at the start.
- Portrait and landscape both work. Everything can be done with one thumb. Text on screens at least 12 px, buttons at least 44 px.

## Files
| files | what |
|---|---|
| `shared/business/types.ts`, `client/src/business/store.ts`, this file | what everybody agrees on |
| `shared/business/{board,cards,game,bot}.ts`, `tests/business-{rules,bot,numbers}.test.ts` | rules, numbers, bots |
| `shared/business/{protocol,room,pace}.ts`, `server/main.ts`, `client/src/business/{net/**,session.ts,main.tsx,audio.ts}` | rooms, this device, sound |
| `client/src/business/view/**` (without `paint/`), `client/businesslab.html`, `client/src/business/lab.ts` | table, camera, light, animations |
| `client/src/business/view/paint/**`, `client/public/hub/business*.svg` | everything drawn flat: board, deeds, notes, mats, cards, name plate |
| `art/business/{places,works,pieces}/` | models |
| `client/src/business/ui/**`, `client/src/hub/**`, `client/src/boot.ts` | screens, shelf |
