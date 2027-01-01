# Pictures for the screens
All are WebP, transparent, without a shadow of their own (give them a soft one in CSS: `filter: drop-shadow(0 2px 2px rgb(20 50 90 / .3))`), in the same light as the board. Made by `tools/business-pictures.mjs` from `icons.ts` and the figures of the game.

## `/business/<name>.webp`, 160 x 160, for sizes up to 80 px
| name | for |
|---|---|
| door | leave |
| book | rules |
| note, noteoff | music on, off |
| globe | language |
| bubble | chat |
| handshake | trade |
| house | build |
| shop | sell |
| lock, unlock | mortgage, redeem |
| dice | throw, your turn |
| scroll | game log |
| coin | money |
| trophy | winner |
| hammer | auction |
| jail | jail |
| moneybag | wealth tax, bank |
| bell | reminder |
| gear | settings |
| home | all games |
| people | friends |
| phone | this device |
| gift | City Fund |
| question | Fortune |

## `/business/faces.webp`, 768 x 512: everybody, head and shoulders
Six columns in the order of TOKENS (boy, cap, girl, glasses, auto, elephant), four rows in the order of the seats (green, orange, yellow, blue), 128 x 128 each. As a background: `background-size: 600% 400%; background-position: ${token * 20}% ${(seat - 1) * 100 / 3}%`. The people are cut off at the lower edge, so let them stand on the edge of a round or square frame.

## Big pictures
- `/business/hero.webp`: the title picture, transparent.
- `/business/logo.svg`: BUSINESS, GAME ONLINE, transparent (the same as `/hub/business-logo.svg`).
- `/hub/business.webp`, 880 x 528: the shelf; its upper left is calm for the logo.
