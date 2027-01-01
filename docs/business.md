# Business Game: how it is built

The third game on the shelf (`/business`): the Indian trading board game for **1 to 4 people** with bots, online or on one device. A bright blue phone game: the board lies flat and sharp like a printed card, and on it live small 3D people. They walk from space to space, sit in a real jail, houses grow on the cards, and when somebody pays, coins fly and "-₹500" rises over the player.

## The rules (after the owner's rule book; `shared/business/game.ts` is the only place that decides them)
1. **Aim:** the last player who is not bankrupt wins.
2. **Money:** everybody starts with the same: ₹30,000, 35,000 (normal), 40,000 or 50,000. The computer is the bank and never runs out.
3. **Who begins:** everybody throws once, the highest total begins (equal highest again), then clockwise.
4. **A turn:** throw two dice, walk clockwise, do what the space says. Passing or reaching "Collect Salary" brings ₹2,000.
5. **Doubles:** the space counts as usual, then the same player throws again. The third double in a row is not walked: straight to jail.
6. **Buying:** who stops on a free city or company may buy it at the printed price. If they do not want it or cannot pay, the bank auctions it at once to everybody, the one who declined included, from ₹100. Nobody bids: it stays with the bank. The bank sells only to those the dice brought: whoever is carried to a free deed by a card cannot buy it, and it is not auctioned.
7. **Rent:** who stops on somebody's deed pays the rent on the card, by itself. Every colour has **three cities**; whoever owns **all three** gets double rent on those of them without buildings. A mortgaged deed brings no rent. An owner in jail gets half.
8. **Building:** only who owns **all three cities of a colour** may build there (the owner's wish; the rule book lets three of five or six do). Evenly, up to three houses each. **Hotel:** needs three houses on all three; the three houses go back to the bank. One hotel per city. In the own turn, before throwing or before ending it. Not on a mortgaged city, and not while one of the colour is mortgaged.
9. **Shortage:** the bank has 32 houses and 12 hotels. When they are gone, one waits until somebody gives some back.
10. **Giving back buildings** (Sell): to the bank for half of what they cost, evenly. A hotel turns back into three houses; if the bank has not enough houses, more goes back at once, in that city only.
11. **Fortune and City Fund** (Chance and Community Chest of the rule book): no lucky draw, the total of the dice that brought you there decides, 2 to 12. On Fortune odd is good and even is bad, on City Fund the other way round. Lists: `shared/business/cards.ts`.
12. **Income tax:** ₹100 for each city or company you own, at most ₹500. **Wealth tax:** ₹100 for each house and each hotel, at most ₹500.
13. **Jail:** you go in by **stopping on the Jail corner**, by a card, or by the third double. Three ways out: pay ₹500 at the start of your turn and throw as usual; or throw up to three times in your turn, a double frees you and you walk that number (no extra throw for it); or, after three turns in jail, walk free. In jail you may still build, sell, mortgage, trade, bid and collect (half) rent. Walking past the jail does nothing.
14. **Rest House:** every other player gives you ₹100. **Club:** you give every other player ₹100.
15. **Mortgage:** only with the bank, only a deed without buildings, half the printed price. Lifting it (Redeem) costs that amount plus 10%. If a mortgaged deed changes hands, the new owner pays the bank 10% at once; until the end of the new owner's next own turn it can be redeemed for the bare amount, later 10% are due again.
16. **Companies** come in pairs: Railways and Roadways, Airways and Waterways, Electricity and Internet. Who owns both gets the higher rent on both. Nothing is built there.
17. **Trading:** in your own turn you may offer any player deeds and money for deeds and money. A city goes with its buildings. At most five offers a turn; the game waits while one is open.
18. **Debt:** who cannot pay must sell buildings, mortgage or trade until it is enough. If all of it is not enough, or by giving up, the player is **bankrupt**: buildings go back to the bank for half, everything else goes to the creditor (10% on mortgaged deeds at once). If the bank is the creditor, it auctions the deeds, free of their mortgage. Whoever owes money and has no deed at all is bankrupt at once. The figure leaves the board.
19. **Shorter game:** 30, 45, 60 or 90 minutes. Everybody is dealt two deeds and pays their price. When the time is over the running turn is finished, then the richest wins: cash, deeds at the printed price (mortgaged ones at half), houses at cost, a hotel at the cost of four houses.

## The look (the owner's picture; it stays out of the repo)
- **Look:** like the owner's video of a phone game: deep blue page (`#0c4c8c` to `#07386b`), a green lawn with bushes in the middle of the board, white cards, thick glossy buttons (green, red for trading, blue for the menu), orange and cream windows. Seven city colours with three neighbours each: see GROUPS in types.ts; companies have a small sign instead, two that belong together in the same colour. Colour on a card always means its group; who owns it is shown by a small flag on the lawn in the colour of the player, and the words on the card get paler.
- **Shapes:** round, soft, a little thick like real buttons; thin light edge on top, soft shadow below. No dark outlines.
- **Letters:** `Roboto, "Segoe UI Variable Text", "Segoe UI", system-ui, "Noto Sans Devanagari", "Nirmala UI", sans-serif`, bold. No downloads.
- **3D:** soft plastic toys: big heads, small bodies, clean colours, soft light from the upper left, soft round shadows.

## The board
36 spaces, `SQUARES` and `DEEDS` in `shared/business/board.ts`. Collect Salary is the lower right corner, the way goes left along the bottom to Jail (lower left), up to Club (upper left), right to Rest House (upper right), down again. A space shows price and name, turned by a quarter in the upper and lower row; the strip at its inner edge has the colour of the group, and the houses (cream with green roofs, one to three of them, then a red hotel) stand on it. Figures and houses are small: a figure is about as tall as a space of the lower row is wide, and walks over the cards, round the jail. In the middle the word BUSINESS across the lawn, and the dice; nothing else. Before the game a card in the middle shows who throws what, who begins and in which order it goes round; a double shows a sign that the same player rolls again. The player boxes stand clockwise in the order of the turns.
The board is not a fixed square: on upright phones it may be taller than wide (up to 1.25 : 1), so that the side spaces and the letters get room.

## How it is drawn
Three layers in one element (`Stage.element`): a **flat canvas** with the printed board at the full sharpness of the screen, painted again only when size, language or owners change; a **WebGL canvas** with a clear background over it for everything 3D, a bit larger than the board so that roofs may stick out; a layer of HTML for the flying amounts. The 3D camera has no perspective (orthographic) and looks down at an angle; the ground is stretched so that it fits the flat board exactly.
- **A board on which nothing moves is not drawn again.** A phone may not get warm.
- On phones under 60,000 triangles and 40 draw calls; device pixel ratio at most 2.
- All figures are built by code (`view/models.ts`), no model files. Icons of the screens are pictures of the same figures, made once: `client/public/business/`.

## Files
| files | what |
|---|---|
| `shared/business/types.ts`, `client/src/business/store.ts`, `client/src/business/view/api.ts`, this file | what everybody agrees on |
| `shared/business/{board,cards,game,bot,room,protocol,pace,sentences}.ts`, `server/main.ts`, `tests/business-*.test.ts` | rules, numbers, bots, rooms |
| `client/src/business/view/stage.ts` and what it needs beside it | board, camera, walking, dice, coins |
| `client/src/business/view/models.ts`, `view/models/**`, `client/modelslab.html`, `client/src/business/lab.ts`, `client/public/business/*`, `client/public/hub/business*` | figures, buildings, icons, pictures for the shelf |
| `client/src/business/ui/**`, `client/src/business/{session,main}.ts*`, `client/src/hub/**`, `client/src/boot.ts` | screens, shelf |
| `client/src/business/{audio,noises}*.ts`, `net/**` | sound, connection |
